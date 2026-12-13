import AppKit
import MenuCore

@MainActor
func makePanel(title: String, width: CGFloat = 560, height: CGFloat = 480) -> NSWindow {
    let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: width, height: height),
                          styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
    window.title = title; window.center(); window.isReleasedWhenClosed = false
    window.minSize = NSSize(width: width, height: height)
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
        stack.bottomAnchor.constraint(lessThanOrEqualTo: window.contentView!.bottomAnchor, constant: -20)
    ])
    for view in views { view.widthAnchor.constraint(equalTo: stack.widthAnchor).isActive = true }
}

@MainActor
func labeled(_ title: String, _ view: NSView) -> NSStackView {
    view.setAccessibilityLabel(title)
    let label = NSTextField(labelWithString: title)
    label.font = .systemFont(ofSize: 12, weight: .semibold)
    label.textColor = .secondaryLabelColor
    let stack = NSStackView(views: [label, view])
    stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 5
    stack.setContentHuggingPriority(.required, for: .vertical)
    view.widthAnchor.constraint(equalTo: stack.widthAnchor).isActive = true
    return stack
}

@MainActor
func actionRow(_ views: [NSView]) -> NSStackView {
    let stack = NSStackView(views: views)
    stack.orientation = .horizontal; stack.spacing = 8; stack.distribution = .fillEqually
    return stack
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
final class CaptureWindow: NSWindowController, NSWindowDelegate {
    let binary: String
    let titleField = NSTextField(string: "")
    let bodyField = NSTextView()
    let projects = NSPopUpButton()
    let status = NSTextField(wrappingLabelWithString: "Private memory · visible only to your account")
    let save = NSButton(title: "Save engram", target: nil, action: nil)
    var projectRecords: [Project] = []
    private var saving = false
    private var saved = false

    init(binary: String, body: String) {
        self.binary = binary
        super.init(window: makePanel(title: "Save an engram"))
        window?.delegate = self
        titleField.placeholderString = "e.g. Why we chose Postgres"
        bodyField.string = body
        projects.addItem(withTitle: "Default project")
        save.target = self; save.action = #selector(submit)
        layout([labeled("Title", titleField), labeled("Project", projects), labeled("Context to remember", textArea(bodyField)), status, save], in: window!)
        loadProjects()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }

    private func loadProjects() {
        Task {
            do {
                let data = try await CommandRunner.run(binary, arguments: ["memory", "projects"])
                projectRecords = try JSONDecoder().decode([Project]?.self, from: data) ?? []
                projects.addItems(withTitles: projectRecords.map(\.name))
                let previous = UserDefaults.standard.string(forKey: "captureProject")
                if let index = projectRecords.firstIndex(where: { $0.project_id == previous }) { projects.selectItem(at: index + 1) }
            } catch { status.stringValue = "Could not load projects: \(error.localizedDescription)" }
        }
    }
    func windowShouldClose(_ sender: NSWindow) -> Bool {
        if saving { return false }
        if saved { return true }
        let hasDraft = !titleField.stringValue.isEmpty || !bodyField.string.isEmpty
        if !hasDraft { return true }
        let alert = NSAlert()
        alert.messageText = "Discard this unsaved memory?"
        alert.informativeText = "Keep editing to save your context before closing."
        alert.addButton(withTitle: "Keep editing"); alert.addButton(withTitle: "Discard")
        return alert.runModal() == .alertSecondButtonReturn
    }
    @objc private func submit() {
        guard save.isEnabled else { return }
        let index = projects.indexOfSelectedItem - 1
        let project = projectRecords.indices.contains(index) ? projectRecords[index].project_id : ""
        let capture = Capture(title: titleField.stringValue, body: bodyField.string, project: project)
        guard capture.isValid else { status.stringValue = "Enter a title and some content."; return }
        saving = true; save.isEnabled = false; titleField.isEnabled = false; bodyField.isEditable = false; projects.isEnabled = false
        status.stringValue = "Saving…"
        Task {
            defer { saving = false; save.isEnabled = true; titleField.isEnabled = true; bodyField.isEditable = true; projects.isEnabled = true }
            do {
                _ = try await CommandRunner.run(binary, arguments: ["memory", "create"], input: JSONEncoder().encode(capture))
                UserDefaults.standard.set(project, forKey: "captureProject")
                saved = true; close()
            } catch { status.stringValue = "Not saved: \(error.localizedDescription)" }
        }
    }
}
