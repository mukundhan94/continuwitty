import Foundation

public struct CommandFailure: LocalizedError {
    public let message: String
    public var errorDescription: String? { message }
}

public struct CommandResult: Sendable {
    public let output: Data
    public let diagnostic: Data
    public let exitCode: Int32
}

public enum CommandRunner {
    // Read both output streams while the child runs to avoid pipe-buffer deadlocks.
    public static func run(_ executable: String, arguments: [String], input: Data = Data()) async throws -> Data {
        let result = try await capture(executable, arguments: arguments, input: input)
        guard result.exitCode == 0 else {
            let message = String(data: result.diagnostic, encoding: .utf8) ?? ""
            throw CommandFailure(message: message.isEmpty ? "Command failed or timed out (exit \(result.exitCode))." : message)
        }
        return result.output
    }
    public static func capture(_ executable: String, arguments: [String], input: Data = Data()) async throws -> CommandResult {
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
            return CommandResult(output: output, diagnostic: diagnostic, exitCode: process.terminationStatus)
        }.value
    }
}
