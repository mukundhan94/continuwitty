import Foundation

public struct CommandFailure: LocalizedError {
    public let message: String
    public var errorDescription: String? { message }
}

public enum CommandRunner {
    // Read both output streams while the child runs to avoid pipe-buffer deadlocks.
    public static func run(_ executable: String, arguments: [String], input: Data = Data()) async throws -> Data {
        try await Task.detached(priority: .userInitiated) {
            let process = Process()
            process.executableURL = URL(fileURLWithPath: executable)
            process.arguments = arguments
            let stdin = Pipe(), stdout = Pipe(), stderr = Pipe()
            process.standardInput = stdin; process.standardOutput = stdout; process.standardError = stderr
            try process.run()
            defer { if process.isRunning { process.terminate() } }
            let deadline = DispatchWorkItem { if process.isRunning { process.terminate() } }
            DispatchQueue.global().asyncAfter(deadline: .now() + 90, execute: deadline)
            defer { deadline.cancel() }
            let outputTask = Task.detached { stdout.fileHandleForReading.readDataToEndOfFile() }
            let errorTask = Task.detached { stderr.fileHandleForReading.readDataToEndOfFile() }
            try stdin.fileHandleForWriting.write(contentsOf: input)
            try stdin.fileHandleForWriting.close()
            process.waitUntilExit()
            let output = await outputTask.value
            let diagnostic = await errorTask.value
            guard process.terminationStatus == 0 else {
                let message = String(data: diagnostic, encoding: .utf8) ?? ""
                throw CommandFailure(message: message.isEmpty ? "Command failed or timed out (exit \(process.terminationStatus))." : message)
            }
            return output
        }.value
    }
}
