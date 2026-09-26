import AppKit
import MenuCore

@MainActor
final class AgentMenuController: NSObject, NSMenuDelegate {
    let menu = NSMenu(title: "Connect agents")
    private let binary: String
    private let setup: () -> Void
    private var busy = false
    private var rows: [String: NSMenuItem] = [:]
    private var windows: [String: VerificationWindow] = [:]
    private var tests: [String: String] = [:]
    private let refreshItem = NSMenuItem(title: "Checking registrations…", action: nil, keyEquivalent: "")

    init(binary: String, setup: @escaping () -> Void) {
        self.binary = binary; self.setup = setup
        super.init()
        menu.autoenablesItems = false; menu.delegate = self
        refreshItem.isEnabled = false; menu.addItem(refreshItem)
        menu.addItem(.separator())
        let item = NSMenuItem(title: "Set up agents…", action: #selector(openSetup), keyEquivalent: "")
        item.target = self; menu.addItem(item)
        refresh()
    }

    func menuWillOpen(_ menu: NSMenu) { refresh() }

    private func refresh() {
        guard !busy else { return }
        busy = true
        Task {
            defer { busy = false }
            do {
                let data = try await CommandRunner.run(binary, arguments: ["integrate", "status", "--json"])
                let agents = try JSONDecoder().decode([AgentStatus].self, from: data)
                for agent in agents { update(agent) }
                refreshItem.title = "User settings checked · \(Date().formatted(date: .omitted, time: .shortened))"
            } catch {
                refreshItem.title = "Refresh failed · status may be outdated"
            }
        }
    }

    private func update(_ agent: AgentStatus) {
        let row = rows[agent.id] ?? makeRow(agent)
        row.title = "\(agent.name) · \(agent.setupLabel)"
        guard let submenu = row.submenu else { return }
        submenu.items[0].title = "Setup: \(agent.setupLabel)"
        submenu.items[0].toolTip = agent.detail
        submenu.items[1].title = agent.available ? "Application installed" : "Application not found"
        submenu.items[2].title = tests[agent.id] ?? "MCP: not tested"
        submenu.items[3].title = "Live agent activity: not observed"
    }

    private func makeRow(_ agent: AgentStatus) -> NSMenuItem {
        let row = NSMenuItem(title: agent.name, action: nil, keyEquivalent: "")
        let submenu = NSMenu(title: agent.name); submenu.autoenablesItems = false
        for _ in 0..<4 {
            let info = NSMenuItem(title: "Checking…", action: nil, keyEquivalent: "")
            info.isEnabled = false; submenu.addItem(info)
        }
        submenu.addItem(.separator())
        let verify = NSMenuItem(title: "Verify MCP connection…", action: #selector(verifyAgent(_:)), keyEquivalent: "")
        verify.target = self; verify.representedObject = agent.id; submenu.addItem(verify)
        row.submenu = submenu; rows[agent.id] = row
        menu.insertItem(row, at: menu.numberOfItems - 2)
        return row
    }

    @objc private func verifyAgent(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        if let window = windows[id], window.window?.isVisible == true { window.show(); return }
        let window = VerificationWindow(binary: binary, arguments: ["--agent", id])
        window.window?.title = "MCP connection test · \(id)"
        window.onResult = { [weak self] passed in
            let time = Date().formatted(date: .omitted, time: .shortened)
            let text = "MCP test \(passed ? "passed" : "failed") · \(time)"
            self?.tests[id] = text
            self?.rows[id]?.submenu?.items[2].title = text
        }
        tests[id] = "MCP: checking…"; rows[id]?.submenu?.items[2].title = "MCP: checking…"
        windows[id] = window; window.show()
    }

    @objc private func openSetup() { setup() }
}
