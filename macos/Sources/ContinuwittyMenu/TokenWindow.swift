import AppKit
import MenuCore

@MainActor
final class TokenWindow: NSWindowController {
    private let binary: String
    private let client: String
    private let onCreated: (String) -> Void
    private let projects = NSPopUpButton()
    private let access = NSPopUpButton()
    private let scope = NSPopUpButton()
    private let expiryDays = [7, 30, 90, 180, 365]
    private let expiry = NSPopUpButton()
    private let create = NSButton(title: "Create token", target: nil, action: nil)
    private let status = NSTextField(wrappingLabelWithString: "Loading projects…")
    private var records: [Project] = []
    private var busy = false

    init(binary: String, client: String, onCreated: @escaping (String) -> Void) {
        self.binary = binary; self.client = client; self.onCreated = onCreated
        super.init(window: makePanel(title: "Create token for \(client)", height: 580))
        access.addItems(withTitles: ["Read memories", "Read and write memories"])
        scope.addItems(withTitles: ["Selected project", "Global read and write"])
        scope.target = self; scope.action = #selector(scopeChanged)
        expiry.addItems(withTitles: ["7 days", "30 days", "90 days", "180 days", "1 year (365 days)"]); expiry.selectItem(at: 1)
        create.target = self; create.action = #selector(submit); create.isEnabled = false
        let explanation = NSTextField(wrappingLabelWithString: "Choose a project or global read/write access. Global tokens cover all current and future projects your account can access. Account permissions still apply.")
        layout([explanation, labeled("Token scope", scope), labeled("Project", projects), labeled("Access", access), labeled("Expires after", expiry), status, create], in: window!)
        Task {
            do {
                let data = try await CommandRunner.run(binary, arguments: ["memory", "projects"])
                records = try JSONDecoder().decode([Project]?.self, from: data) ?? []
                projects.addItems(withTitles: records.map(\.name))
                scopeChanged()
            } catch { scopeChanged(); status.stringValue = "Could not load projects. Start the server and reopen this window, or choose global access. \(error.localizedDescription)" }
        }
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }
    private var isGlobal: Bool { scope.indexOfSelectedItem == 1 }
    @objc private func scopeChanged() {
        projects.isEnabled = !busy && !isGlobal
        access.isEnabled = !busy && !isGlobal
        if isGlobal { access.selectItem(at: 1) }
        create.isEnabled = !busy && (isGlobal || !records.isEmpty)
        status.stringValue = isGlobal
            ? "Global read/write includes all tools allowed by your account, without a project restriction. The secret is saved in a private local file."
            : "Choose a project and access level. The secret is saved in a private local file."
    }
    @objc private func submit() {
        guard !busy, isGlobal || records.indices.contains(projects.indexOfSelectedItem) else { return }
        let request = AgentTokenRequest(client: client, project: isGlobal ? "" : records[projects.indexOfSelectedItem].project_id,
                                        write: access.indexOfSelectedItem == 1, days: expiryDays[expiry.indexOfSelectedItem], global: isGlobal)
        busy = true; scope.isEnabled = false; create.isEnabled = false; projects.isEnabled = false; access.isEnabled = false; expiry.isEnabled = false
        window?.standardWindowButton(.closeButton)?.isEnabled = false
        status.stringValue = "Creating a private token…"
        Task {
            defer {
                busy = false; scope.isEnabled = true; expiry.isEnabled = true
                let message = status.stringValue
                scopeChanged(); status.stringValue = message
                window?.standardWindowButton(.closeButton)?.isEnabled = true
            }
            do {
                let dir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/continuwitty/tokens")
                try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
                let path = dir.appendingPathComponent("\(client)-\(UUID().uuidString).token").path
                _ = try await CommandRunner.run(binary, arguments: request.arguments(output: path))
                onCreated(path)
                close()
            } catch { status.stringValue = "Token not created: \(error.localizedDescription)" }
        }
    }
}
