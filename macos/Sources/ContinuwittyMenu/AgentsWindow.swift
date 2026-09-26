import AppKit
import MenuCore

private struct AgentInstallation: Decodable {
    let id: String
    let name: String
    let available: Bool
}

private struct ConnectionVerification: Decodable {
    let message: String
}

/// Configuration registration is deliberately distinguished from a live MCP connection.
@MainActor
final class AgentsWindow: NSWindowController {
    private let binary: String
    private let clients = NSPopUpButton()
    private var tokenWindow: TokenWindow?
    private let createToken = NSButton(title: "Create access token…", target: nil, action: nil)
    private let details = NSButton(checkboxWithTitle: "Show technical configuration", target: nil, action: nil)
    private var previewScroll: NSScrollView!
    private let tokenLabel = NSTextField(wrappingLabelWithString: "No token selected. Create one for this agent or choose an existing file.")
    private let choose = NSButton(title: "Choose token file…", target: nil, action: nil)
    private let previewButton = NSButton(title: "Preview setup", target: nil, action: nil)
    private let connect = NSButton(title: "Apply configuration", target: nil, action: nil)
    private let verifyButton = NSButton(title: "Verify MCP connection", target: nil, action: nil)
    private let preview = NSTextView()
    private let status = NSTextField(wrappingLabelWithString: "Choose an installed agent to get started. The local server must be running to create tokens.")
    private var installations: [AgentInstallation] = []
    private var tokenPath: String?
    private var busy = false
    private var previewedArguments: [String]?

    init(binary: String) {
        self.binary = binary
        super.init(window: makePanel(title: "Connect agents", height: 700))
        clients.target = self; clients.action = #selector(selectionChanged)
        createToken.target = self; createToken.action = #selector(newToken)
        details.target = self; details.action = #selector(toggleDetails)
        choose.target = self; choose.action = #selector(chooseToken)
        previewButton.target = self; previewButton.action = #selector(previewSetup)
        connect.target = self; connect.action = #selector(applySetup)
        verifyButton.target = self; verifyButton.action = #selector(verifyConnection)
        verifyButton.isEnabled = false
        preview.isEditable = false
        connect.isEnabled = false; previewButton.isEnabled = false
        previewScroll = textArea(preview); previewScroll.isHidden = true
        layout([labeled("1. Choose an agent", clients), labeled("2. Choose its access token", actionRow([createToken, choose])),
                tokenLabel, labeled("3. Review and register", status), details, previewScroll, actionRow([previewButton, connect]), verifyButton], in: window!)
        discover()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }

    private func discover() {
        Task {
            do {
                let data = try await CommandRunner.run(binary, arguments: ["integrate", "list"])
                installations = try JSONDecoder().decode([AgentInstallation].self, from: data)
                clients.addItems(withTitles: installations.map { "\($0.name) · \($0.available ? "Detected" : "Not found")" })
                selectionChanged()
            } catch { status.stringValue = error.localizedDescription }
        }
    }
    @objc private func chooseToken() {
        let chooser = NSOpenPanel()
        chooser.canChooseDirectories = false; chooser.allowsMultipleSelection = false
        chooser.message = "Choose the private token file created for this client. Its secret will not be copied into client settings."
        guard chooser.runModal() == .OK, let url = chooser.url else { return }
        tokenPath = url.path
        tokenLabel.stringValue = url.path
        selectionChanged()
    }
    @objc private func selectionChanged() {
        previewedArguments = nil; connect.isEnabled = false; preview.string = ""
        previewButton.isEnabled = selectedArguments() != nil
        verifyButton.isEnabled = tokenPath != nil
        let index = clients.indexOfSelectedItem
        let detected = installations.indices.contains(index) && installations[index].available
        createToken.isEnabled = detected
        status.stringValue = detected ? "Preview setup, then apply it. Existing token permissions are retained." : "Install this client, then reopen Connect agents to detect it."
    }
    @objc private func toggleDetails() { previewScroll.isHidden = details.state != .on }
    @objc private func newToken() {
        let index = clients.indexOfSelectedItem
        guard !busy, installations.indices.contains(index), installations[index].available else { return }
        if let tokenWindow, tokenWindow.window?.isVisible == true { tokenWindow.show(); return }
        let client = installations[index].id
        tokenWindow = TokenWindow(binary: binary, client: client) { [weak self] path in
            guard let self else { return }
            self.clients.selectItem(at: index)
            self.tokenPath = path; self.tokenLabel.stringValue = path
            self.selectionChanged()
            self.status.stringValue = "Token created for \(client). Preview setup to register it. Unused tokens can be revoked in the web UI."
        }
        tokenWindow?.show()
    }
    private func selectedArguments() -> [String]? {
        let index = clients.indexOfSelectedItem
        guard installations.indices.contains(index), installations[index].available, let tokenPath else { return nil }
        return ["integrate", installations[index].id, "--token-file", tokenPath]
    }
    @objc private func previewSetup() {
        guard !busy, let arguments = selectedArguments() else { return }
        setBusy(true)
        Task {
            defer { setBusy(false) }
            do {
                let data = try await CommandRunner.run(binary, arguments: arguments + ["--dry-run"])
                preview.string = String(data: data, encoding: .utf8) ?? ""
                previewedArguments = arguments
                status.stringValue = "Ready to register this agent with the selected token file. The secret stays in that file. Applying may require a client restart and trust approval. Expand technical configuration for details."
            } catch { previewedArguments = nil; status.stringValue = error.localizedDescription }
        }
    }
    @objc private func applySetup() {
        guard !busy, let arguments = previewedArguments, arguments == selectedArguments() else { return }
        setBusy(true)
        Task {
            defer { setBusy(false) }
            do {
                _ = try await CommandRunner.run(binary, arguments: arguments)
                previewedArguments = nil
                status.stringValue = "Configured. Restart or reconnect the client and approve its MCP tools. Live client connection has not yet been verified."
            } catch { status.stringValue = error.localizedDescription }
        }
    }
    @objc private func verifyConnection() {
        guard !busy, let tokenPath else { return }
        setBusy(true)
        status.stringValue = "Checking MCP initialization and tool discovery…"
        Task {
            defer { setBusy(false) }
            do {
                let data = try await CommandRunner.run(binary, arguments: ["integrate", "verify", "--token-file", tokenPath])
                let result = try JSONDecoder().decode(ConnectionVerification.self, from: data)
                status.stringValue = result.message
            } catch { status.stringValue = error.localizedDescription }
        }
    }
    private func setBusy(_ value: Bool) {
        busy = value; clients.isEnabled = !value; choose.isEnabled = !value
        let index = clients.indexOfSelectedItem
        createToken.isEnabled = !value && installations.indices.contains(index) && installations[index].available
        previewButton.isEnabled = !value && selectedArguments() != nil
        connect.isEnabled = !value && previewedArguments != nil
        verifyButton.isEnabled = !value && tokenPath != nil
    }
}
