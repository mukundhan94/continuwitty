import Foundation

/// Local favorites store references only; content and access are checked by the API.
public struct PinnedMemories {
    private let defaults: UserDefaults
    private let key = "pinnedEngramIDs"
    public init(defaults: UserDefaults = .standard) { self.defaults = defaults }
    public var ids: [String] {
        var seen = Set<String>()
        return (defaults.stringArray(forKey: key) ?? []).filter {
            UUID(uuidString: $0) != nil && seen.insert($0).inserted
        }
    }
    public func contains(_ id: String) -> Bool { ids.contains(id) }
    public func toggle(_ id: String) throws {
        guard UUID(uuidString: id) != nil else { throw CommandFailure(message: "Invalid memory identifier") }
        var current = ids
        if current.contains(id) { current.removeAll { $0 == id } }
        else {
            guard current.count < 100 else { throw CommandFailure(message: "Unpin a memory before adding more (limit 100).") }
            current.append(id)
        }
        defaults.set(current, forKey: key)
    }
}

public enum MemoryViewMode { case search, recent, pinned }
