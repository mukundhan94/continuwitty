import AppKit
import ServiceManagement
import MenuCore

@MainActor
final class MenuDelegate: NSObject, NSApplicationDelegate {
    private var statusItem: NSStatusItem!
    private let status = NSMenuItem(title: "Checking service…", action: nil, keyEquivalent: "")
    private var timer: Timer?
    private let shortcuts = GlobalShortcuts()
    private let shortcutItem = NSMenuItem(title: "Enable global shortcuts", action: nil, keyEquivalent: "")
    private var capture: CaptureWindow?
    private var search: SearchWindow?
    private var agents: AgentsWindow?
    private var agentStatus: AgentStatusWindow?
    private var agentMenu: AgentMenuController?
    private var serviceBusy = false
    private var serviceItems: [NSMenuItem] = []
    private let loginItem = NSMenuItem(title: "Launch menu bar at login", action: nil, keyEquivalent: "")
    var binary: String? {
        Locations.executableCandidates(bundle: Bundle.main.bundleURL).first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem.button?.image = NSImage(systemSymbolName: "brain", accessibilityDescription: "Continuwitty")
        let menu = NSMenu()
        menu.autoenablesItems = false; status.isEnabled = false
        menu.addItem(status); menu.addItem(.separator())
        add("Search memories…  ⌃⌥⌘K", #selector(openSearch), to: menu)
        add("Recent memories…", #selector(openRecent), to: menu)
        add("Pinned context…", #selector(openPinned), to: menu)
        add("Save clipboard…", #selector(saveClipboard), to: menu)
        add("New engram…  ⌃⌥⌘N", #selector(newMemory), to: menu)
        menu.addItem(.separator())
        add("Agent setup status…", #selector(openAgentStatus), to: menu)
        let connect = add("Connect agents", #selector(openAgents), to: menu)
        if let binary {
            agentMenu = AgentMenuController(binary: binary) { [weak self] in self?.openAgents() }
            connect.submenu = agentMenu?.menu
        }
        add("Open Web UI", #selector(openWorkspace), to: menu)
        for action in ServiceAction.allCases {
            let item = add(action.rawValue.capitalized + " server", #selector(serviceAction(_:)), to: menu)
            item.representedObject = action.rawValue; serviceItems.append(item)
        }
        menu.addItem(.separator())
        loginItem.target = self; loginItem.action = #selector(toggleLogin)
        menu.addItem(loginItem)
        shortcutItem.target = self; shortcutItem.action = #selector(toggleShortcuts)
        menu.addItem(shortcutItem)
        shortcuts.onSearch = { [weak self] in self?.openSearch() }
        shortcuts.onCapture = { [weak self] in self?.newMemory() }
        configureShortcuts()
        add("Open data folder", #selector(openLogs), to: menu)
        add("Quit menu bar", #selector(quit), to: menu)
        statusItem.menu = menu
        refreshLogin(); refreshHealth()
        openInitialView()
        timer = Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in
            Task { @MainActor in self?.refreshHealth() }
        }
    }

    private func openInitialView() {
        let args = CommandLine.arguments
        if let index = args.firstIndex(of: "--view"), args.indices.contains(index + 1) {
            switch args[index + 1] {
            case "agents": openAgents()
            case "status": openAgentStatus()
            case "capture": newMemory()
            case "recent": openRecent()
            case "pinned": openPinned()
            case "search": openSearch()
            default: break
            }
        }
    }

    @discardableResult
    private func add(_ title: String, _ action: Selector, to menu: NSMenu) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
        item.target = self; menu.addItem(item); return item
    }

    private func refreshHealth() {
        Task {
            var request = URLRequest(url: URL(string: "http://127.0.0.1:8000/healthz")!)
            request.timeoutInterval = 3
            do {
                let (_, response) = try await URLSession.shared.data(for: request)
                let healthy = (response as? HTTPURLResponse)?.statusCode == 200
                status.title = healthy ? "Server running · localhost:8000" : "Server needs attention"
            } catch { status.title = "Server offline — choose Start server" }
        }
    }

    @objc private func serviceAction(_ sender: NSMenuItem) {
        guard !serviceBusy, let value = sender.representedObject as? String,
              let action = ServiceAction(rawValue: value) else { return }
        guard let brew = ["/opt/homebrew/bin/brew", "/usr/local/bin/brew"].first(where: { FileManager.default.isExecutableFile(atPath: $0) }) else {
            showError("Homebrew is required for service controls. You can also run continuwitty serve in Terminal."); return
        }
        serviceBusy = true
        serviceItems.forEach { $0.isEnabled = false }
        Task {
            defer { serviceBusy = false; serviceItems.forEach { $0.isEnabled = true }; refreshHealth() }
            do { _ = try await CommandRunner.run(brew, arguments: action.arguments) }
            catch { showError(error.localizedDescription) }
        }
    }

    @objc private func newMemory() { showCapture("") }
    @objc private func saveClipboard() { showCapture(NSPasteboard.general.string(forType: .string) ?? "") }
    private func showCapture(_ text: String) {
        guard let binary else { showError("CLI not found. Install Continuwitty with Homebrew or build the CLI first."); return }
        if let capture, capture.window?.isVisible == true { capture.show(); return }
        capture = CaptureWindow(binary: binary, body: text); capture?.show()
    }
    @objc private func openSearch() { showSearch(mode: .search) }
    @objc private func openRecent() { showSearch(mode: .recent) }
    @objc private func openPinned() { showSearch(mode: .pinned) }
    private func showSearch(mode: MemoryViewMode) {
        guard let binary else { showError("CLI not found. Build or install Continuwitty first."); return }
        search?.close()
        search = SearchWindow(binary: binary, mode: mode); search?.show()
    }
    @objc private func openAgentStatus() {
        guard let binary else { showError("CLI not found. Build or install Continuwitty first."); return }
        if let agentStatus, agentStatus.window?.isVisible == true { agentStatus.show(); return }
        agentStatus = AgentStatusWindow(binary: binary); agentStatus?.show()
    }
    @objc private func openAgents() {
        guard let binary else { showError("CLI not found. Build or install Continuwitty first."); return }
        if let agents, agents.window?.isVisible == true { agents.show(); return }
        agents = AgentsWindow(binary: binary); agents?.show()
    }
    @objc private func openWorkspace() { NSWorkspace.shared.open(URL(string: "http://127.0.0.1:8000/app/workspace")!) }
    @objc private func openLogs() {
        let path = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/continuwitty")
        NSWorkspace.shared.open(path)
    }
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
            refreshLogin()
            if SMAppService.mainApp.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
        } catch { showError("Could not change login startup: \(error.localizedDescription)") }
    }
    private func refreshLogin() { loginItem.state = SMAppService.mainApp.status == .enabled ? .on : .off }
    func applicationWillTerminate(_ notification: Notification) { shortcuts.disable() }
    @objc private func toggleShortcuts() {
        UserDefaults.standard.set(shortcutItem.state != .on, forKey: "globalShortcutsEnabled")
        configureShortcuts()
    }
    private func configureShortcuts() {
        let enabled = UserDefaults.standard.object(forKey: "globalShortcutsEnabled") as? Bool ?? true
        shortcuts.disable()
        shortcutItem.state = .off
        shortcutItem.title = "Enable global shortcuts"
        guard enabled else { return }
        if shortcuts.enable() { shortcutItem.state = .on }
        else { shortcutItem.title = "Retry global shortcuts (shortcut unavailable)" }
    }
    @objc private func quit() { NSApp.terminate(nil) }
    private func showError(_ text: String) { let alert = NSAlert(); alert.messageText = "Continuwitty"; alert.informativeText = text; alert.runModal() }
}
