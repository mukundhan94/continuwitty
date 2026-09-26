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
        try checks.testPinnedReferences()
        try checks.testScopedAgentTokenRequest()
        try checks.testAnnualGlobalTokens()
        try await checks.testVerificationReports()
        try checks.testAgentSetupLabels()
        print("PASS: 10 native model and process checks")
    }
    func testScopedAgentTokenRequest() throws {
        let id = "engram-vault"
        let output = "/tmp/token with spaces.token"
        let args = try AgentTokenRequest(client: "codex", project: id).arguments(output: output)
        checkEqual(args, ["token", "create", "--name", "Continuwitty · codex", "--scope", "read", "--expires-in", "30", "--output", output, "--project", id])
        let write = try AgentTokenRequest(client: "claude-desktop", project: id, write: true, days: 7).arguments(output: output)
        checkTrue(write.contains("write")); checkTrue(write.contains("7"))
        for request in [AgentTokenRequest(client: "unknown", project: id), AgentTokenRequest(client: "codex", project: ""), AgentTokenRequest(client: "codex", project: id, days: 0)] {
            do { _ = try request.arguments(output: output); fail("Accepted unsafe token request") }
            catch { checkTrue(error is CommandFailure) }
        }
        do { _ = try AgentTokenRequest(client: "codex", project: id).arguments(output: "relative"); fail("Accepted relative path") }
        catch { checkTrue(error is CommandFailure) }
    }
    func testAgentSetupLabels() throws {
        let raw = #"{"id":"codex","name":"Codex","available":true,"registration":"configured","detail":"User settings found.","checked_at":"2026-09-26T12:00:00Z"}"#
        let agent = try JSONDecoder().decode(AgentStatus.self, from: Data(raw.utf8))
        checkTrue(agent.pickerLabel.contains("Configured"))
        checkTrue(agent.pickerLabel.contains("Installed"))
        checkTrue(agent.displayText.contains("Live connection: not observed"))
    }
    func testVerificationReports() async throws {
        let raw = #"{"protocol_verified":false,"tool_count":0,"message":"Check token access.","checked_at":"2026-09-26T12:00:00Z","duration_ms":12,"endpoint":"http://localhost:8000","steps":[{"label":"Token accepted","status":"failed","duration_ms":12,"code":"authentication_rejected","detail":"Check expiry."}]}"#
        let report = try JSONDecoder().decode(VerificationReport.self, from: Data(raw.utf8))
        checkTrue(report.displayText.contains("MCP test failed"))
        checkTrue(report.displayText.contains("authentication_rejected"))
        checkTrue(report.displayText.contains("12 ms"))
        let command = try await CommandRunner.capture("/bin/sh", arguments: ["-c", "printf report; printf error >&2; exit 1"])
        checkEqual(command.exitCode, 1)
        checkEqual(String(data: command.output, encoding: .utf8), "report")
    }
    func testAnnualGlobalTokens() throws {
        let output = "/tmp/annual.token"
        let scoped = try AgentTokenRequest(client: "codex", project: "named-project", write: true, days: 365).arguments(output: output)
        checkTrue(scoped.contains("365")); checkTrue(scoped.contains("--project"))
        let global = try AgentTokenRequest(client: "codex", project: "", write: true, days: 365, global: true).arguments(output: output)
        checkTrue(global.contains("write")); checkTrue(global.contains("365")); checkFalse(global.contains("--project"))
        for request in [AgentTokenRequest(client: "codex", project: "", write: true, days: 366, global: true),
                        AgentTokenRequest(client: "codex", project: "", global: true),
                        AgentTokenRequest(client: "codex", project: "project", write: true, global: true)] {
            do { _ = try request.arguments(output: output); fail("Accepted invalid global request") }
            catch { checkTrue(error is CommandFailure) }
        }
    }
    func testPinnedReferences() throws {
        let suite = "continuwitty-tests-" + UUID().uuidString
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let store = PinnedMemories(defaults: defaults)
        let id = UUID().uuidString
        try store.toggle(id)
        checkEqual(store.ids, [id])
        checkEqual(PinnedMemories(defaults: defaults).ids, [id])
        checkTrue(store.contains(id))
        try store.toggle(id)
        checkTrue(store.ids.isEmpty)
        defaults.set([id, id, "bad-id"], forKey: "pinnedEngramIDs")
        checkEqual(store.ids, [id])
        do { try store.toggle("bad-id"); fail("Accepted invalid reference") }
        catch { checkTrue(error is CommandFailure) }
        let limit = (0..<100).map { _ in UUID().uuidString }
        defaults.set(limit, forKey: "pinnedEngramIDs")
        do { try store.toggle(UUID().uuidString); fail("Exceeded pin limit") }
        catch { checkEqual(store.ids.count, 100) }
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
