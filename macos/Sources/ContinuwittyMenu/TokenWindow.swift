import AppKit
import MenuCore

@MainActor
final class TokenWindow: NSWindowController {
    private let binary: String
    private let client: String
    private let onCreated: (String) -> Void
    private let projects = NSPopUpButton()
    private let access = NSPopUpButton()
    private let expiry = NSPopUpButton()
    private let create = NSButton(title: "Create token", target: nil, action: nil)
    private let status = NSTextField(wrappingLabelWithString: "Loading projects…")
    private var records: [Project] = []
    private var busy = false

    init(binary: String, client: String, onCreated: @escaping (String) -> Void) {
        self.binary = binary; self.client = client; self.onCreated = onCreated
        super.init(window: makePanel(title: "Create token for \(client)", height: 480))
        access.addItems(withTitles: ["Read memories", "Read and write memories"])
        expiry.addItems(withTitles: ["7 days", "30 days", "90 days"]); expiry.selectItem(at: 1)
        create.target = self; create.action = #selector(submit); create.isEnabled = false
        let explanation = NSTextField(wrappingLabelWithString: "This token is for one agent and one project. Read access is the default. Write access allows changes within that project.")
        layout([explanation, labeled("Project", projects), labeled("Access", access), labeled("Expires after", expiry), status, create], in: window!)
        Task {
            do {
                let data = try await CommandRunner.run(binary, arguments: ["memory", "projects"])
                records = try JSONDecoder().decode([Project]?.self, from: data) ?? []
                projects.addItems(withTitles: records.map(\.name))
                create.isEnabled = !records.isEmpty
                status.stringValue = records.isEmpty ? "Create a project in the web UI first." : "The secret is saved in a private local file. Client settings reference only its path."
            } catch { status.stringValue = "Start the server, then reopen this window. \(error.localizedDescription)" }
        }
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }
    @objc private func submit() {
        guard !busy, records.indices.contains(projects.indexOfSelectedItem) else { return }
        let request = AgentTokenRequest(client: client, project: records[projects.indexOfSelectedItem].project_id,
                                        write: access.indexOfSelectedItem == 1, days: [7, 30, 90][expiry.indexOfSelectedItem])
        busy = true; create.isEnabled = false; projects.isEnabled = false; access.isEnabled = false; expiry.isEnabled = false
        window?.standardWindowButton(.closeButton)?.isEnabled = false
        status.stringValue = "Creating a private token…"
        Task {
            defer {
                busy = false; create.isEnabled = true; projects.isEnabled = true; access.isEnabled = true; expiry.isEnabled = true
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
