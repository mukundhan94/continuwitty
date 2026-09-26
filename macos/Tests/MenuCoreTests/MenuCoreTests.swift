import Foundation
import MenuCore

func checkTrue(_ value: @autoclosure () -> Bool) { precondition(value()) }
func checkFalse(_ value: @autoclosure () -> Bool) { precondition(!value()) }
func checkEqual<T: Equatable>(_ lhs: T, _ rhs: T) { precondition(lhs == rhs, "Expected \(rhs), got \(lhs)") }
func fail(_ message: String) { fatalError(message) }

@main
struct MenuCoreTests {
    static func main() async throws {
        let checks = MenuCoreTests()
        try checks.testCaptureValidationAndPrivatePayload()
        try checks.testMemoryPreviewHandlesSearchAndRecent()
        checks.testHomebrewAndDevelopmentDiscovery()
        try await checks.testRunnerPipesInputWithoutShellExpansion()
        try await checks.testRunnerDrainsBothPipesAndReportsFailure()
        print("PASS: 5 native model and process checks")
    }
    func testCaptureValidationAndPrivatePayload() throws {
        checkFalse(Capture(title: "  ", body: "text", project: "p").isValid)
        checkFalse(Capture(title: "Title", body: "\n", project: "p").isValid)
        let capture = Capture(title: "Decision", body: "Use Postgres", project: "payments")
        checkTrue(capture.isValid)
        let object = try JSONSerialization.jsonObject(with: JSONEncoder().encode(capture)) as! [String: String]
        checkEqual(object, ["title": "Decision", "body": "Use Postgres", "project_id": "payments"])
    }
    func testMemoryPreviewHandlesSearchAndRecent() throws {
        let search = Data(#"{"engram_id":"id","title":"Decision","abstract":"Summary"}"#.utf8)
        checkEqual(try JSONDecoder().decode(Memory.self, from: search).preview, "Summary")
        let recent = Data(#"{"engram_id":"id","title":"Decision","abstract":"Summary","detailed_summary_markdown":"Full content"}"#.utf8)
        checkEqual(try JSONDecoder().decode(Memory.self, from: recent).preview, "Full content")
    }
    func testHomebrewAndDevelopmentDiscovery() {
        checkEqual(Locations.executableCandidates(bundle: URL(fileURLWithPath: "/opt/homebrew/Cellar/continuwitty/HEAD/libexec/Continuwitty.app"))[0], "/opt/homebrew/Cellar/continuwitty/HEAD/bin/continuwitty")
        checkTrue(Locations.executableCandidates(bundle: URL(fileURLWithPath: "/repo/bin/Continuwitty.app")).contains("/repo/bin/continuwitty"))
        checkEqual(ServiceAction.stop.arguments, ["services", "stop", "mukundhan94/continuwitty/continuwitty"])
    }
    func testRunnerPipesInputWithoutShellExpansion() async throws {
        let text = Data("literal $(whoami) and `hostname`\n".utf8)
        let output = try await CommandRunner.run("/bin/cat", arguments: [], input: text)
        checkEqual(output, text)
    }
    func testRunnerDrainsBothPipesAndReportsFailure() async throws {
        let output = try await CommandRunner.run("/usr/bin/awk", arguments: ["BEGIN { for(i=0;i<20000;i++){ print \"x\"; print \"e\" > \"/dev/stderr\" } }"])
        checkEqual(output.count, 40000)
        do {
            _ = try await CommandRunner.run("/usr/bin/false", arguments: [])
            fail("Expected command failure")
        } catch { checkTrue(error is CommandFailure) }
    }
}
