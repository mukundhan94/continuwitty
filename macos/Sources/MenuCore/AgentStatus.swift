import Foundation

public struct AgentStatus: Decodable {
    public let id: String
    public let name: String
    public let available: Bool
    public let registration: String
    public let detail: String
    public let checked_at: String

    public var setupLabel: String {
        switch registration {
        case "configured": return "Configured"
        case "missing": return "Not configured (user settings)"
        case "disabled": return "Disabled"
        case "needs_attention": return "Needs attention"
        case "unreadable": return "Config unreadable"
        default: return "Not inspected"
        }
    }
    public var pickerLabel: String { "\(name) · \(setupLabel) · \(available ? "Installed" : "Not found")" }
    public var displayText: String {
        "\(name) — \(setupLabel)\nInstallation: \(available ? "Found" : "Not found")\n\(detail)\nChecked: \(checked_at)\nLive connection: not observed"
    }
}
