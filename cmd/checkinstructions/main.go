// checkinstructions validates repository contributor metadata without running agents.
package main

import (
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

func main() {
	root := flag.String("root", ".", "repository root to validate")
	flag.Parse()
	issues := check(*root)
	for _, issue := range issues {
		fmt.Fprintln(os.Stderr, issue)
	}
	if len(issues) > 0 {
		os.Exit(1)
	}
	fmt.Println("Instruction integrity passed")
}

func check(root string) []string {
	c := checker{root: root}
	files := []string{"AGENTS.md", "AGENT.md", "CLAUDE.md", ".github/copilot-instructions.md"}
	skills, err := filepath.Glob(filepath.Join(root, "skills", "*", "SKILL.md"))
	if err != nil {
		c.issue("skills", err.Error())
	}
	if len(skills) == 0 {
		c.issue("skills", "no contributor skills found")
	}
	catalog := c.read("AGENTS.md")
	for _, full := range skills {
		path, _ := filepath.Rel(root, full)
		path = filepath.ToSlash(path)
		c.skill(path)
		if !strings.Contains(catalog, "`"+path+"`") {
			c.issue(path, "missing from AGENTS.md catalog")
		}
		files = append(files, path)
	}
	agents, _ := filepath.Glob(filepath.Join(root, "agents", "*.md"))
	for _, full := range agents {
		path, _ := filepath.Rel(root, full)
		files = append(files, filepath.ToSlash(path))
	}
	targets := makeTargets(c.read("Makefile"))
	for _, path := range files {
		c.references(path, c.read(path), targets)
	}
	c.discovery()
	sort.Strings(c.issues)
	return c.issues
}

type checker struct {
	root   string
	issues []string
}

func (c *checker) issue(path, message string) { c.issues = append(c.issues, path+": "+message) }

func (c *checker) read(path string) string {
	data, err := os.ReadFile(filepath.Join(c.root, path))
	if err != nil {
		c.issue(path, "cannot read file: "+err.Error())
	}
	return string(data)
}

func (c *checker) skill(path string) {
	fields, err := parseFrontmatter(c.read(path))
	if err != nil {
		c.issue(path, err.Error())
		return
	}
	for _, issue := range requiredMetadata(fields) {
		c.issue(path, issue)
	}
	for _, issue := range optionalMetadata(fields) {
		c.issue(path, issue)
	}
	if name, ok := fields["name"].(string); ok && name != filepath.Base(filepath.Dir(path)) {
		c.issue(path, "name must match directory name")
	}
}

var targetPattern = regexp.MustCompile(`(?m)^([a-zA-Z0-9_.-]+(?:[ \t]+[a-zA-Z0-9_.-]+)*)[ \t]*:`)
var inlinePattern = regexp.MustCompile("`([^`\n]+)`")
var linkPattern = regexp.MustCompile(`\[[^\]]+\]\(([^)]+)\)`)
var pathPattern = regexp.MustCompile(`^(?:internal|cmd|web|db|skills|agents|scripts|acceptance-tests|docs|migration)/[^\s]+$`)

func makeTargets(text string) map[string]bool {
	targets := map[string]bool{}
	for _, match := range targetPattern.FindAllStringSubmatch(text, -1) {
		for _, name := range strings.Fields(match[1]) {
			targets[name] = true
		}
	}
	return targets
}

func (c *checker) references(path, text string, targets map[string]bool) {
	c.markdownLinks(path, text)
	for _, match := range inlinePattern.FindAllStringSubmatch(text, -1) {
		ref := match[1]
		if strings.HasPrefix(ref, "make ") {
			c.makeReference(path, ref, targets)
			continue
		}
		if !pathPattern.MatchString(ref) || strings.ContainsAny(ref, "*<>${}") {
			continue
		}
		if _, err := os.Stat(filepath.Join(c.root, ref)); err != nil {
			c.issue(path, "missing referenced path "+ref)
		}
	}
}

func (c *checker) makeReference(path, ref string, targets map[string]bool) {
	for _, target := range strings.Fields(strings.TrimPrefix(ref, "make ")) {
		if strings.HasPrefix(target, "-") || strings.ContainsAny(target, "=<>$") {
			break
		}
		if !targets[target] {
			c.issue(path, "unknown Make target "+target)
		}
	}
}

func (c *checker) discovery() {
	for link, target := range map[string]string{".agents/skills": "skills", ".claude/skills": "skills", ".claude/agents": "agents"} {
		actual, err := filepath.EvalSymlinks(filepath.Join(c.root, link))
		expected, expectedErr := filepath.EvalSymlinks(filepath.Join(c.root, target))
		if err != nil {
			c.issue(link, "cannot resolve discovery link")
			continue
		}
		if expectedErr != nil {
			c.issue(target, "cannot resolve canonical directory")
			continue
		}
		if actual != expected {
			c.issue(link, "must resolve to canonical "+target)
		}
	}
	imports := map[string]bool{}
	for _, line := range strings.Split(c.read("CLAUDE.md"), "\n") {
		imports[strings.TrimSpace(line)] = true
	}
	for _, path := range []string{"AGENTS.md", "AGENT.md"} {
		if !imports["@"+path] {
			c.issue("CLAUDE.md", "missing @"+path+" import")
		}
	}
}

func (c *checker) markdownLinks(path, text string) {
	for _, match := range linkPattern.FindAllStringSubmatch(text, -1) {
		target := match[1]
		if strings.Contains(target, "://") || strings.HasPrefix(target, "#") {
			continue
		}
		target, _, _ = strings.Cut(target, "#")
		if _, err := os.Stat(filepath.Join(c.root, filepath.Dir(path), target)); err != nil {
			c.issue(path, "missing Markdown link "+target)
		}
	}
}
