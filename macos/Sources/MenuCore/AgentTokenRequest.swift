import Foundation

/// Each agent gets its own expiring credential, restricted to one selected project unless global access is explicitly chosen.
public struct AgentTokenRequest {
    public let client: String
    public let project: String
    public let write: Bool
    public let days: Int
    public let global: Bool
    public init(client: String, project: String, write: Bool = false, days: Int = 30, global: Bool = false) {
        self.client = client; self.project = project; self.write = write; self.days = days; self.global = global
    }
    private var validProjectScope: Bool {
        if global { return write && project.isEmpty }
        return !project.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
    public func arguments(output: String) throws -> [String] {
        guard ["claude", "claude-desktop", "codex", "copilot", "vscode"].contains(client),
              validProjectScope, (1...365).contains(days), output.hasPrefix("/") else {
            throw CommandFailure(message: "Choose an agent, project, expiry, and absolute token file path.")
        }
        var args = ["token", "create", "--name", "Continuwitty · \(client)", "--scope", write ? "write" : "read",
                "--expires-in", String(days), "--output", output]
        if !global { args += ["--project", project] }
        return args
    }
}
