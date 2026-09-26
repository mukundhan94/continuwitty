package cli

import (
	"os"

	"engram/internal/agentconfig"
)

// Read only supported registrations. Never execute a command supplied by client settings.
func resolveVerificationAgent(options verificationOptions, getenv func(string) string, report *verificationReport) (verificationOptions, error) {
	if options.agent == "" {
		return options, nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return options, report.fail(6, verificationIssue{"configuration_unavailable", "Could not locate user settings."})
	}
	inspection := agentconfig.Inspect(agentconfig.InspectOptions{Home: home, Target: options.agent, Getenv: getenv})
	if inspection.Entry == nil {
		return options, report.fail(6, verificationIssue{"configuration_unavailable", inspection.Detail})
	}
	check := inspectBridge(*inspection.Entry)
	if check.State != "configured" {
		return options, report.fail(6, verificationIssue{"configuration_unavailable", check.Detail})
	}
	bridge, _ := inspectBridgeFlags(inspection.Entry.Args[1:])
	options.path, options.base = bridge.token, bridge.base
	report.Endpoint = safeVerificationEndpoint(options.base)
	report.Steps[6].Status = "passed"
	report.Steps[6].Detail = "Supported user-level registration found. Testing its endpoint and token using this CLI; client process and trust are not observed."
	return options, nil
}
