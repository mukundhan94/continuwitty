import AppKit
import MenuCore

@MainActor
final class SearchWindow: NSWindowController, NSWindowDelegate {
    private let binary: String
    private let query = NSSearchField()
    private let modes = NSSegmentedControl(labels: ["Search", "Recent", "Pinned"], trackingMode: .selectOne, target: nil, action: nil)
    private let results = MemoryList()
    private let preview = NSTextView()
    private let status = NSTextField(wrappingLabelWithString: "Search by topic or browse your recent and pinned memories.")
    private let searchButton = NSButton(title: "Search", target: nil, action: nil)
    private let pinButton = NSButton(title: "Pin memory", target: nil, action: nil)
    private let copyButton = NSButton(title: "Copy context", target: nil, action: nil)
    private let pins = PinnedMemories()
    private var memories: [Memory] = []
    private var selected: Memory?
    private var revision = UUID()
    private var selectionRevision = UUID()
    private var loading: Task<Void, Never>?

    init(binary: String, mode: MemoryViewMode) {
        self.binary = binary
        super.init(window: makePanel(title: "Your memories", width: 640, height: 640))
        window?.delegate = self
        query.placeholderString = "Search by topic, decision, or keyword"
        query.setAccessibilityLabel("Search memories")
        query.target = self; query.action = #selector(search)
        searchButton.target = self; searchButton.action = #selector(search)
        modes.target = self; modes.action = #selector(switchMemoryMode)
        pinButton.target = self; pinButton.action = #selector(togglePin)
        copyButton.target = self; copyButton.action = #selector(copyMemory)
        results.onSelection = { [weak self] _ in self?.selectMemory() }
        preview.isEditable = false; preview.setAccessibilityLabel("Memory context")
        let searchRow = NSStackView(views: [query, searchButton])
        searchRow.orientation = .horizontal; searchRow.spacing = 8
        searchButton.widthAnchor.constraint(equalToConstant: 90).isActive = true
        layout([modes, searchRow, results, textArea(preview), status, actionRow([pinButton, copyButton])], in: window!)
        clearSelection()
        switch mode { case .search: modes.selectedSegment = 0; case .recent: modes.selectedSegment = 1; case .pinned: modes.selectedSegment = 2 }
        switchMemoryMode()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true); window?.makeFirstResponder(query) }
    @objc private func switchMemoryMode() {
        query.isHidden = modes.selectedSegment != 0
        searchButton.title = modes.selectedSegment == 0 ? "Search" : "Refresh"
        if modes.selectedSegment == 0 && query.stringValue.isEmpty { reset(); status.stringValue = "Search by topic or choose Recent to browse." }
        else { search() }
    }
    private func reset() {
        loading?.cancel(); revision = UUID(); clearSelection(); memories = []; results.update([])
    }
    private func clearSelection() {
        selectionRevision = UUID(); selected = nil; preview.string = ""
        pinButton.isEnabled = false; copyButton.isEnabled = false
    }
    @objc private func search() {
        reset()
        let current = revision
        let mode = modes.selectedSegment
        let text = query.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        status.stringValue = "Loading memories…"
        loading = Task {
            do {
                let loaded: [Memory]
                if mode == 2 {
                    // Titles and content are fetched with current permissions, never cached locally.
                    var records: [Memory] = []
                    for id in pins.ids {
                        if Task.isCancelled { return }
                        do { records.append(try await fetch(id)) }
                        catch { records.append(Memory(id: id, title: "Unavailable · \(id.prefix(8))")) }
                    }
                    loaded = records
                } else {
                    let action = mode == 1 || text.isEmpty ? "recent" : "search"
                    let data = try await CommandRunner.run(binary, arguments: ["memory", action], input: JSONEncoder().encode(["query": text]))
                    loaded = try JSONDecoder().decode([Memory]?.self, from: data) ?? []
                }
                guard current == revision, !Task.isCancelled else { return }
                memories = loaded
                status.stringValue = loaded.isEmpty ? (mode == 2 ? "No pins yet. Select a memory in Search or Recent, then choose Pin memory." : "No memories found. Try a different topic or save a new memory.") : "\(loaded.count) \(loaded.count == 1 ? "memory" : "memories") · select a row to load full context."
                results.update(loaded)
            } catch {
                guard current == revision else { return }
                status.stringValue = "Could not load memories. Check the server and try again. \(error.localizedDescription)"
            }
        }
    }
    private func fetch(_ id: String) async throws -> Memory {
        let data = try await CommandRunner.run(binary, arguments: ["memory", "get"], input: JSONEncoder().encode(["engram_id": id]))
        return try JSONDecoder().decode(Memory.self, from: data)
    }
    private func selectMemory() {
        clearSelection()
        guard memories.indices.contains(results.selectedIndex) else { return }
        let id = memories[results.selectedIndex].engram_id
        let current = selectionRevision
        pinButton.isEnabled = true; pinButton.title = pins.contains(id) ? "Unpin memory" : "Pin memory"
        preview.string = "Loading full context…"
        Task {
            do {
                let memory = try await fetch(id)
                guard current == selectionRevision else { return }
                selected = memory; preview.string = memory.preview; copyButton.isEnabled = !memory.preview.isEmpty
            } catch {
                guard current == selectionRevision else { return }
                preview.string = "This memory is unavailable. It may have been removed, access may have changed, or the server may be offline. Refresh to retry; pinned references can still be unpinned."
            }
        }
    }
    @objc private func togglePin() {
        guard memories.indices.contains(results.selectedIndex) else { return }
        let id = memories[results.selectedIndex].engram_id
        do {
            try pins.toggle(id)
            if modes.selectedSegment == 2 { search() }
            else { pinButton.title = pins.contains(id) ? "Unpin memory" : "Pin memory"; status.stringValue = pins.contains(id) ? "Pinned for quick access." : "Pin removed." }
        } catch { status.stringValue = error.localizedDescription }
    }
    @objc private func copyMemory() {
        guard let selected, copyButton.isEnabled else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString("# \(selected.title)\n\n\(selected.preview)", forType: .string)
        status.stringValue = "Full context copied to clipboard."
    }
    func windowWillClose(_ notification: Notification) { reset() }
    override func close() { reset(); super.close() }
}
