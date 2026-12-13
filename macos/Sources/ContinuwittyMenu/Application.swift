import AppKit

@main
struct MenuApplication {
    @MainActor
    static func main() {
        let application = NSApplication.shared
        let delegate = MenuDelegate()
        application.delegate = delegate
        application.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) { application.run() }
    }
}
