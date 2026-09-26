import AppKit
import MenuCore

@MainActor
final class AgentStatusWindow: NSWindowController {
    private let binary: String
    private let results = NSTextView()
    private let summary = NSTextField(wrappingLabelWithString: "Reading agent configurations…")
    private let refresh = NSButton(title: "Refresh status", target: nil, action: nil)
    private var busy = false

    init(binary: String) {
        self.binary = binary
        super.init(window: makePanel(title: "Agent setup status", width: 660, height: 620))
        results.isEditable = false; results.setAccessibilityLabel("Agent configuration status")
        let scroll = textArea(results); scroll.heightAnchor.constraint(equalToConstant: 440).isActive = true
        refresh.target = self; refresh.action = #selector(reload)
        layout([summary, scroll, refresh], in: window!)
        reload()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }
    @objc private func reload() {
        guard !busy else { return }
        busy = true; refresh.isEnabled = false; results.string = ""
        summary.stringValue = "Reading user-level configurations…"
        Task {
            defer { busy = false; refresh.isEnabled = true }
            do {
                let data = try await CommandRunner.run(binary, arguments: ["integrate", "status", "--json"])
                let agents = try JSONDecoder().decode([AgentStatus].self, from: data)
                let configured = agents.filter { $0.registration == "configured" }.count
                summary.stringValue = "\(configured) configured in user settings. Live connections are not yet tracked. Workspace and profile overrides are not inspected."
                results.string = agents.map(\.displayText).joined(separator: "\n\n")
            } catch { summary.stringValue = "Could not read agent status. Check the CLI version and retry." }
        }
    }
}
