import Foundation

/// Each agent gets its own expiring credential, restricted to one selected project.
public struct AgentTokenRequest {
    public let client: String
    public let project: String
    public let write: Bool
    public let days: Int
    public init(client: String, project: String, write: Bool = false, days: Int = 30) {
        self.client = client; self.project = project; self.write = write; self.days = days
    }
    public func arguments(output: String) throws -> [String] {
        guard ["claude", "claude-desktop", "codex", "copilot", "vscode"].contains(client),
              !project.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, (1...3650).contains(days), output.hasPrefix("/") else {
            throw CommandFailure(message: "Choose an agent, project, expiry, and absolute token file path.")
        }
        return ["token", "create", "--name", "Continuwitty · \(client)", "--scope", write ? "write" : "read",
                "--project", project, "--expires-in", String(days), "--output", output]
    }
}
