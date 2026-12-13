import Foundation

public struct Project: Decodable, Equatable {
    public let project_id: String
    public let name: String
}

public struct Memory: Decodable, Equatable {
    public let engram_id: String
    public let title: String
    public let abstract: String?
    public let detailed_summary_markdown: String?
    public init(id: String, title: String, body: String? = nil) {
        self.engram_id = id; self.title = title; self.abstract = nil; self.detailed_summary_markdown = body
    }
    public var preview: String { detailed_summary_markdown ?? abstract ?? "" }
}

public struct Capture: Encodable {
    public var title: String
    public var body: String
    public var project_id: String
    public init(title: String, body: String, project: String) {
        self.title = title; self.body = body; self.project_id = project
    }
    public var isValid: Bool {
        !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        !body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}

public enum ServiceAction: String, CaseIterable {
    case start, stop, restart
    public var arguments: [String] {
        ["services", rawValue, "mukundhan94/continuwitty/continuwitty"]
    }
}

public enum Locations {
    public static func executableCandidates(bundle: URL) -> [String] {
        let prefix = bundle.deletingLastPathComponent().deletingLastPathComponent()
        return [prefix.appendingPathComponent("bin/continuwitty").path,
                bundle.deletingLastPathComponent().appendingPathComponent("continuwitty").path,
                "/opt/homebrew/bin/continuwitty", "/usr/local/bin/continuwitty"]
    }
}
