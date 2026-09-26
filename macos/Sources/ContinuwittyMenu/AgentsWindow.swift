import AppKit
import MenuCore

private struct AgentInstallation: Decodable {
    let id: String
    let name: String
    let available: Bool
}

/// Configuration registration is deliberately distinguished from a live MCP connection.
@MainActor
final class AgentsWindow: NSWindowController {
    private let binary: String
    private let clients = NSPopUpButton()
    private let choose = NSButton(title: "Choose token file…", target: nil, action: nil)
    private let previewButton = NSButton(title: "Preview setup", target: nil, action: nil)
    private let connect = NSButton(title: "Apply configuration", target: nil, action: nil)
    private let preview = NSTextView()
    private let status = NSTextField(wrappingLabelWithString: "Choose a client and its own token file. Create scoped tokens with continuwitty token create --help.")
    private var installations: [AgentInstallation] = []
    private var tokenPath: String?
    private var busy = false
    private var previewedArguments: [String]?

    init(binary: String) {
        self.binary = binary
        super.init(window: makePanel(title: "Connect agents", height: 540))
        clients.target = self; clients.action = #selector(selectionChanged)
        choose.target = self; choose.action = #selector(chooseToken)
        previewButton.target = self; previewButton.action = #selector(previewSetup)
        connect.target = self; connect.action = #selector(applySetup)
        preview.isEditable = false
        connect.isEnabled = false; previewButton.isEnabled = false
        layout([clients, choose, textArea(preview), status, previewButton, connect], in: window!)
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
        choose.title = url.lastPathComponent
        selectionChanged()
    }
    @objc private func selectionChanged() {
        previewedArguments = nil; connect.isEnabled = false; preview.string = ""
        previewButton.isEnabled = selectedArguments() != nil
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
                status.stringValue = "Review the configuration above. Applying it registers MCP; client restart and trust approval may still be required."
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
    private func setBusy(_ value: Bool) {
        busy = value; clients.isEnabled = !value; choose.isEnabled = !value
        previewButton.isEnabled = !value && selectedArguments() != nil
        connect.isEnabled = !value && previewedArguments != nil
    }
}
