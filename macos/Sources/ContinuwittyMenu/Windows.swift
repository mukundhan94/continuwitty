import AppKit
import MenuCore

@MainActor
func makePanel(title: String, width: CGFloat = 560, height: CGFloat = 480) -> NSWindow {
    let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: width, height: height),
                          styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
    window.title = title; window.center(); window.isReleasedWhenClosed = false
    return window
}

@MainActor
func layout(_ views: [NSView], in window: NSWindow) {
    let stack = NSStackView(views: views)
    stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 12
    stack.translatesAutoresizingMaskIntoConstraints = false
    window.contentView!.addSubview(stack)
    NSLayoutConstraint.activate([
        stack.leadingAnchor.constraint(equalTo: window.contentView!.leadingAnchor, constant: 20),
        stack.trailingAnchor.constraint(equalTo: window.contentView!.trailingAnchor, constant: -20),
        stack.topAnchor.constraint(equalTo: window.contentView!.topAnchor, constant: 20),
        stack.bottomAnchor.constraint(equalTo: window.contentView!.bottomAnchor, constant: -20)
    ])
    for view in views { view.widthAnchor.constraint(equalTo: stack.widthAnchor).isActive = true }
}

@MainActor
func textArea(_ text: NSTextView) -> NSScrollView {
    text.isRichText = false; text.font = .systemFont(ofSize: 14)
    text.autoresizingMask = [.width]; text.textContainer?.widthTracksTextView = true
    let scroll = NSScrollView(); scroll.hasVerticalScroller = true; scroll.borderType = .bezelBorder
    scroll.documentView = text
    scroll.heightAnchor.constraint(greaterThanOrEqualToConstant: 160).isActive = true
    return scroll
}

@MainActor
final class CaptureWindow: NSWindowController {
    let binary: String
    let titleField = NSTextField(string: "")
    let bodyField = NSTextView()
    let projects = NSPopUpButton()
    let status = NSTextField(wrappingLabelWithString: "Private memory · visible only to your account")
    let save = NSButton(title: "Save engram", target: nil, action: nil)
    var projectRecords: [Project] = []

    init(binary: String, body: String) {
        self.binary = binary
        super.init(window: makePanel(title: "Save an engram"))
        titleField.placeholderString = "Title"
        bodyField.string = body
        projects.addItem(withTitle: "Default project")
        save.target = self; save.action = #selector(submit)
        layout([titleField, projects, textArea(bodyField), status, save], in: window!)
        loadProjects()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }

    private func loadProjects() {
        Task {
            do {
                let data = try await CommandRunner.run(binary, arguments: ["memory", "projects"])
                projectRecords = try JSONDecoder().decode([Project].self, from: data)
                projects.addItems(withTitles: projectRecords.map(\.name))
                let previous = UserDefaults.standard.string(forKey: "captureProject")
                if let index = projectRecords.firstIndex(where: { $0.project_id == previous }) { projects.selectItem(at: index + 1) }
            } catch { status.stringValue = "Could not load projects: \(error.localizedDescription)" }
        }
    }
    @objc private func submit() {
        guard save.isEnabled else { return }
        let index = projects.indexOfSelectedItem - 1
        let project = projectRecords.indices.contains(index) ? projectRecords[index].project_id : ""
        let capture = Capture(title: titleField.stringValue, body: bodyField.string, project: project)
        guard capture.isValid else { status.stringValue = "Enter a title and some content."; return }
        save.isEnabled = false; status.stringValue = "Saving…"
        Task {
            defer { save.isEnabled = true }
            do {
                _ = try await CommandRunner.run(binary, arguments: ["memory", "create"], input: JSONEncoder().encode(capture))
                UserDefaults.standard.set(project, forKey: "captureProject")
                close()
            } catch { status.stringValue = "Not saved: \(error.localizedDescription)" }
        }
    }
}

@MainActor
final class SearchWindow: NSWindowController, NSWindowDelegate {
    let binary: String
    let query = NSSearchField()
    let results = NSPopUpButton()
    let preview = NSTextView()
    let status = NSTextField(wrappingLabelWithString: "Search shared context or browse recent memories.")
    let searchButton = NSButton(title: "Search", target: nil, action: nil)
    let pinButton = NSButton(title: "Pin memory", target: nil, action: nil)
    let pins = PinnedMemories()
    let copyButton = NSButton(title: "Copy preview", target: nil, action: nil)
    var memories: [Memory] = []
    var busy = false
    private var pinTask: Task<Void, Never>?

    init(binary: String, mode: MemoryViewMode) {
        self.binary = binary
        super.init(window: makePanel(title: "Find an engram"))
        window?.delegate = self
        query.placeholderString = "What do you want to recall?"
        query.target = self; query.action = #selector(search)
        searchButton.target = self; searchButton.action = #selector(search)
        results.target = self; results.action = #selector(selectMemory)
        copyButton.target = self; copyButton.action = #selector(copyMemory); copyButton.isEnabled = false
        pinButton.target = self; pinButton.action = #selector(togglePin); pinButton.isEnabled = false
        preview.isEditable = false
        layout([query, searchButton, results, textArea(preview), status, pinButton, copyButton], in: window!)
        switch mode {
        case .recent: load(action: "recent", payload: [:])
        case .pinned: loadPinned()
        case .search: break
        }
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }
    @objc private func search() {
        let text = query.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        load(action: text.isEmpty ? "recent" : "search", payload: ["query": text])
    }
    private func load(action: String, payload: [String: String]) {
        guard !busy else { return }
        busy = true; searchButton.isEnabled = false; status.stringValue = "Loading…"
        Task {
            defer { busy = false; searchButton.isEnabled = true }
            do {
                let data = try await CommandRunner.run(binary, arguments: ["memory", action], input: JSONEncoder().encode(payload))
                memories = try JSONDecoder().decode([Memory]?.self, from: data) ?? []
                results.removeAllItems(); results.addItems(withTitles: memories.map(\.title))
                status.stringValue = memories.isEmpty ? "No memories found." : "\(memories.count) memories"
                selectMemory()
            } catch { status.stringValue = error.localizedDescription }
        }
    }
    @objc private func selectMemory() {
        let index = results.indexOfSelectedItem
        pinButton.isEnabled = memories.indices.contains(index)
        preview.string = pinButton.isEnabled ? memories[index].preview : ""
        copyButton.isEnabled = !preview.string.isEmpty
        pinButton.title = pinButton.isEnabled && pins.contains(memories[index].engram_id) ? "Unpin memory" : "Pin memory"
    }
    @objc private func togglePin() {
        guard memories.indices.contains(results.indexOfSelectedItem) else { return }
        do {
            try pins.toggle(memories[results.indexOfSelectedItem].engram_id)
            selectMemory()
        } catch { status.stringValue = error.localizedDescription }
    }
    private func loadPinned() {
        busy = true; searchButton.isEnabled = false; status.stringValue = "Loading pinned context…"
        pinTask = Task {
            defer { busy = false; searchButton.isEnabled = true }
            var loaded: [Memory] = []
            var unavailable = 0
            for id in pins.ids {
                if Task.isCancelled { return }
                do {
                    let data = try await CommandRunner.run(binary, arguments: ["memory", "get"], input: JSONEncoder().encode(["engram_id": id]))
                    loaded.append(try JSONDecoder().decode(Memory.self, from: data))
                } catch {
                    unavailable += 1
                    loaded.append(Memory(id: id, title: "Unavailable · \(id.prefix(8))"))
                }
            }
            memories = loaded
            results.removeAllItems(); results.addItems(withTitles: memories.map(\.title))
            status.stringValue = "\(loaded.count) pinned · \(unavailable) unavailable. Unpin unavailable references if no longer needed."
            selectMemory()
        }
    }
    func windowWillClose(_ notification: Notification) { pinTask?.cancel() }
    override func close() { pinTask?.cancel(); super.close() }
    @objc private func copyMemory() {
        guard memories.indices.contains(results.indexOfSelectedItem) else { return }
        let memory = memories[results.indexOfSelectedItem]
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString("# \(memory.title)\n\n\(memory.preview)", forType: .string)
        status.stringValue = "Copied to clipboard."
    }
}
