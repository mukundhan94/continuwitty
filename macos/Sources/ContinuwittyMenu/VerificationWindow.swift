import AppKit
import MenuCore

@MainActor
final class VerificationWindow: NSWindowController {
    private let binary: String
    private let arguments: [String]
    var onResult: ((Bool) -> Void)?
    private let result = NSTextView()
    private let retry = NSButton(title: "Run test again", target: nil, action: nil)
    private let copy = NSButton(title: "Copy diagnostic report", target: nil, action: nil)
    private let status = NSTextField(wrappingLabelWithString: "Checking MCP access…")
    private var busy = false
    private var reportText: String?

    convenience init(binary: String, tokenPath: String) {
        self.init(binary: binary, arguments: ["--token-file", tokenPath])
    }

    init(binary: String, arguments: [String]) {
        self.binary = binary; self.arguments = arguments
        super.init(window: makePanel(title: "MCP connection test", height: 640))
        result.isEditable = false; result.setAccessibilityLabel("MCP diagnostic steps")
        let scroll = textArea(result)
        scroll.heightAnchor.constraint(equalToConstant: 440).isActive = true
        retry.target = self; retry.action = #selector(runTest)
        copy.target = self; copy.action = #selector(copyReport); copy.isEnabled = false
        layout([status, scroll, actionRow([retry, copy])], in: window!)
        runTest()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func show() { showWindow(nil); NSApp.activate(ignoringOtherApps: true) }

    @objc private func runTest() {
        guard !busy else { return }
        busy = true; retry.isEnabled = false; copy.isEnabled = false
        reportText = nil; result.string = ""; status.stringValue = "Checking MCP access…"
        Task {
            defer { busy = false; retry.isEnabled = true; copy.isEnabled = reportText != nil }
            do {
                let response = try await CommandRunner.capture(binary, arguments: ["integrate", "verify", "--json"] + arguments)
                let report = try JSONDecoder().decode(VerificationReport.self, from: response.output)
                onResult?(report.protocol_verified)
                reportText = report.displayText; result.string = report.displayText
                status.stringValue = report.protocol_verified ? "MCP test passed · \(report.tool_count) advertised tools" : "MCP test failed · see the failed step below"
            } catch {
                onResult?(false)
                status.stringValue = "Could not read the diagnostic report. Check the CLI version and try again."
            }
        }
    }
    @objc private func copyReport() {
        guard let reportText else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(reportText, forType: .string)
    }
}
