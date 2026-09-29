package cli

func defaultURL(getenv func(string) string) string {
	if value := getenv("CONTINUWITTY_URL"); value != "" {
		return value
	}
	return "http://127.0.0.1:8000"
}
func isHelp(value string) bool { return value == "--help" || value == "-h" || value == "help" }
