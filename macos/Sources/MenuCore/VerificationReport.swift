import Foundation

public struct VerificationReport: Decodable {
    public struct Step: Decodable {
        public let label: String
        public let status: String
        public let duration_ms: Int
        public let detail: String
        public let code: String?
        public var displayLine: String {
            let timing = ["passed", "failed"].contains(status) ? " · \(duration_ms) ms" : ""
            return "\(label): \(status.capitalized)\(timing)"
        }
    }
    public let protocol_verified: Bool
    public let tool_count: Int
    public let message: String
    public let checked_at: String
    public let duration_ms: Int
    public let endpoint: String
    public let protocol_version: String?
    public let steps: [Step]

    public var displayText: String {
        var lines = [protocol_verified ? "MCP test passed" : "MCP test failed",
                     "Endpoint: \(endpoint)", "Checked: \(checked_at)", "Duration: \(duration_ms) ms", ""]
        for step in steps {
            lines.append(step.displayLine)
            if !step.detail.isEmpty { lines.append("  \(step.detail)") }
            if let code = step.code { lines.append("  Code: \(code)") }
        }
        if let version = protocol_version { lines.append("\nProtocol: \(version)") }
        if steps.contains(where: { $0.label == "Tool discovery" && $0.status == "passed" }) { lines.append("Advertised tools: \(tool_count)") }
        lines.append("\n\(message)")
        return lines.joined(separator: "\n")
    }
}
