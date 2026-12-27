package engine

import (
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

func embedded(t *testing.T) *Catalog {
	catalog, err := Embedded()
	if err != nil {
		t.Fatal(err)
	}
	return catalog
}

func TestEveryProjectFitsItsWorld(t *testing.T) {
	for _, project := range embedded(t).Projects {
		scenarios := map[string]bool{}
		for _, scenario := range project.World.Scenarios {
			scenarios[scenario.Slug] = true
		}
		if len(project.ScenarioSlugs()) == 0 {
			t.Errorf("%s has no scenarios", project.Slug)
		}
		for _, slug := range project.ScenarioSlugs() {
			if !scenarios[slug] {
				t.Errorf("%s uses the scenario %s, which the %s world doesn't have", project.Slug, slug, project.WorldSlug)
			}
		}
		for _, name := range append(append([]string{}, project.Functions...), project.Stub...) {
			if project.World.Function(name) == nil {
				t.Errorf("%s uses the function %s, which the %s world doesn't have", project.Slug, name, project.WorldSlug)
			}
		}
	}
}

func TestEveryProjectHasAnExampleInEveryLanguage(t *testing.T) {
	catalog := embedded(t)
	for _, project := range catalog.Projects {
		for _, language := range catalog.Languages {
			if catalog.Example(project, language) == "" {
				t.Errorf("%s has no example in %s", project.Slug, language.Slug)
			}
		}
	}
}

// With no comment marker the editor would colour every line as a comment.
func TestEveryLanguageHasItsEditorSettings(t *testing.T) {
	for _, language := range embedded(t).Languages {
		if language.Editor.Keywords == "" || language.Editor.Comment == "" {
			t.Errorf("%s has no editor.keywords or no editor.comment in its config.json", language.Slug)
		}
	}
}

func TestAnErrorIsMarkedOnItsLine(t *testing.T) {
	catalog := embedded(t)
	messages := map[string]string{
		"ruby":   "main.rb:5:in 'Integer#/': divided by 0 (ZeroDivisionError)",
		"csharp": "Program.cs(5,2): error CS1002: ; expected",
		"bash":   "main.sh: line 5: nope: command not found",
		// OCaml's form comes from error_line in its config.json.
		"ocaml": "File \"main.ml\", line 5, characters 2-6:\nError: Unbound value nope",
	}
	for slug, message := range messages {
		if line := errorLine(catalog.Language(slug), message); line != 5 {
			t.Errorf("%s: an error on line 5 was marked on line %d", slug, line)
		}
	}
	if line := errorLine(catalog.Language("ruby"), "library.rb:5: syntax error"); line != 0 {
		t.Errorf("an error in another file was marked on line %d", line)
	}
}

// localBash runs Bash programs with the machine's own bash, because CI has no
// test runner images and these tests are about the engine.
func localBash(t *testing.T, catalog *Catalog) *Language {
	if _, err := exec.LookPath("bash"); err != nil {
		t.Skip("bash isn't installed")
	}
	bash := *catalog.Language("bash")
	bash.TestRunner = false
	bash.Run = []string{"bash", bash.Main}
	return &bash
}

// A browser runs newer JavaScript than the engine does, so every scenario of
// every project is run here through the engine itself, with a real program on
// the other end of the pipes. Bash is the language most machines have.
func TestEveryScenarioThroughTheEngine(t *testing.T) {
	catalog := embedded(t)
	bash := localBash(t, catalog)

	for _, project := range catalog.Projects {
		dir := t.TempDir()
		if err := os.WriteFile(filepath.Join(dir, bash.Main), []byte(catalog.Example(project, bash)), 0o644); err != nil {
			t.Fatal(err)
		}
		result, err := catalog.Run(project, bash, dir)
		if err != nil {
			t.Fatalf("%s: %v", project.Slug, err)
		}
		if len(result.Scenarios) != len(project.ScenarioSlugs()) {
			t.Errorf("%s: ran %d scenarios of %d", project.Slug, len(result.Scenarios), len(project.ScenarioSlugs()))
		}
		for _, scenario := range result.Scenarios {
			if scenario.Status != "pass" {
				t.Errorf("%s, %s: %s (%s) %s", project.Slug, scenario.Slug, scenario.Status, scenario.Message, scenario.Stderr)
			}
		}
	}
}

func TestAWorldErrorFailsTheScenarioOnItsLine(t *testing.T) {
	catalog := embedded(t)
	project, bash := catalog.Project("shoot-the-aliens"), localBash(t, catalog)
	dir := t.TempDir()
	code := "source ./space_invaders.sh\n\nmove_right\nshoot\nshoot\n"
	if err := os.WriteFile(filepath.Join(dir, bash.Main), []byte(code), 0o644); err != nil {
		t.Fatal(err)
	}

	result, err := catalog.Run(project, bash, dir)
	if err != nil {
		t.Fatal(err)
	}
	scenario := result.Scenarios[0]
	if result.Status != "fail" || scenario.Line != 5 || !strings.Contains(string(scenario.Error), `"kind":"world"`) {
		t.Fatalf("expected a world error on line 5, got %+v", scenario)
	}
}

// A test runner reports a variable's change with the line after the one that
// made it, or by itself when no line follows. It may send a line number beside
// the JSON or leave it out.
func TestRunnerEventsBecomeOneOrderedRecord(t *testing.T) {
	catalog := embedded(t)
	script, err := catalog.script("maze")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := script.invoke("start", "first-maze", []string{"move"}); err != nil {
		t.Fatal(err)
	}

	features := noFeatures()
	lines := []string{
		"@launched\t0\t{\"features\":{\"tests\":[],\"programs\":[\"executed_lines\"]}}",
		"@line\t3\t{\"depth\":0}",
		"@line\t{\"line\":4,\"depth\":0,\"variables\":{\"steps\":\"2\"}}",
		"@variables\t4\t{\"depth\":0,\"variables\":{\"total\":\"5\"}}",
		"@stdout\t4\t{\"text\":\"hello\\n\"}",
		"@error\t5\t{\"kind\":\"runtime\",\"message\":\"boom\",\"start_line\":5}",
	}
	for _, line := range lines {
		if err := recordEvent(script, strings.Split(line, "\t"), &features); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := script.invoke("call", "move", 4, []string{}); err != nil {
		t.Fatal(err)
	}

	finished, err := script.invoke("finish", runEnd{ExitCode: 1})
	if err != nil {
		t.Fatal(err)
	}
	expected := `"events":[{"type":"line","line":3,"depth":0,"variables":{"steps":"2"}},{"type":"line","line":4,"depth":0,"variables":{"total":"5"}},{"type":"stdout","text":"hello\n","line":4},{"type":"error","error":{"kind":"runtime","message":"boom","start_line":5}},{"type":"call","line":4,"name":"move"`
	if !strings.Contains(finished, expected) {
		t.Errorf("unexpected record: %s", finished)
	}
	if len(features.Programs) != 1 || features.Programs[0] != "executed_lines" {
		t.Errorf("unexpected features: %+v", features)
	}
}

// A test runner sends each event as fields with tabs between them, and says
// which line made each change.
func TestRunnerEventsAsFields(t *testing.T) {
	catalog := embedded(t)
	script, err := catalog.script("maze")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := script.invoke("start", "first-maze", []string{"move"}); err != nil {
		t.Fatal(err)
	}

	features := noFeatures()
	lines := []string{
		"@launched\ttests.results_per_test\tprograms.stdout\tprograms.executed_lines",
		"@line_started\t3",
		"@variable_changed\t3\tname\t\"a\\tb\\\\\"",
		"@line_started\t4",
		"@stdout_written\t4\thello\\n",
		"@stdout_written\t\tfrom nowhere",
		"@variable_changed\t3\tsteps\t2",
		"@error_raised\truntime\t4\tZeroDivisionError\tdivided by 0\tfile\tmain.rb\tstart_column\t7",
		"@error_frame_added\t4\tmain.rb\twalk",
		"@error_frame_added\t9\tmain.rb\t",
		"@lines_stopped\t4",
	}
	for _, line := range lines {
		if err := recordEvent(script, strings.Split(line, "\t"), &features); err != nil {
			t.Fatal(err)
		}
	}

	finished, err := script.invoke("finish", runEnd{ExitCode: 1})
	if err != nil {
		t.Fatal(err)
	}
	expected := `"events":[{"type":"line","line":3,"depth":0,"variables":{"name":"\"a\tb\\\"","steps":"2"}},{"type":"line","line":4,"depth":0},{"type":"stdout","text":"hello\n","line":4},{"type":"stdout","text":"from nowhere"},{"type":"error","error":{"file":"main.rb","kind":"runtime","message":"divided by 0","start_column":7,"start_line":4,"type":"ZeroDivisionError","stack":[{"file":"main.rb","function":"walk","line":4},{"file":"main.rb","line":9}]}},{"type":"lines_stopped","line":4}]`
	if !strings.Contains(finished, expected) {
		t.Errorf("unexpected record: %s", finished)
	}
	if !slices.Equal(features.Tests, []string{"results_per_test"}) || !slices.Equal(features.Programs, []string{"stdout", "executed_lines"}) {
		t.Errorf("unexpected features: %+v", features)
	}
}

func TestFieldsAreEscaped(t *testing.T) {
	raw := "a\tb\nc\rd\\e\\n"
	if escaped := escape(raw); strings.ContainsAny(escaped, "\t\n\r") || unescape(escaped) != raw {
		t.Errorf("%q became %q and came back as %q", raw, escaped, unescape(escaped))
	}
}

// fakeRunner stands in for a test runner's folder, with Bash scripts in its bin/.
func fakeRunner(t *testing.T, catalog *Catalog, scripts map[string]string) *Language {
	if _, err := exec.LookPath("bash"); err != nil {
		t.Skip("bash isn't installed")
	}
	catalog.TestRunner = t.TempDir()
	if err := os.Mkdir(filepath.Join(catalog.TestRunner, "bin"), 0o755); err != nil {
		t.Fatal(err)
	}
	for name, script := range scripts {
		if err := os.WriteFile(filepath.Join(catalog.TestRunner, "bin", name), []byte("#!/usr/bin/env bash\n"+script), 0o755); err != nil {
			t.Fatal(err)
		}
	}
	return catalog.Language("bash")
}

func TestARunnerWithABuildScriptBuildsOnce(t *testing.T) {
	catalog := embedded(t)
	bash := fakeRunner(t, catalog, map[string]string{
		"build-program.sh": "echo built >> \"$1/builds\"\ncp \"$1/main.sh\" \"$1/program.sh\"\necho 'a warning' >&2\n",
		"run-program.sh":   "exec bash \"$1/program.sh\"\n",
	})
	project := catalog.Project("solve-any-maze")
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, bash.Main), []byte(catalog.Example(project, bash)), 0o644); err != nil {
		t.Fatal(err)
	}

	result, err := catalog.Run(project, bash, dir)
	if err != nil {
		t.Fatal(err)
	}
	if len(result.Scenarios) < 2 {
		t.Fatalf("expected several scenarios, got %d", len(result.Scenarios))
	}
	for _, scenario := range result.Scenarios {
		if scenario.Status != "pass" || scenario.Stderr != "a warning\n" {
			t.Errorf("%s: %s (%s) %q", scenario.Slug, scenario.Status, scenario.Message, scenario.Stderr)
		}
	}
	if builds, _ := os.ReadFile(filepath.Join(dir, "builds")); string(builds) != "built\n" {
		t.Errorf("expected one build, got %q", builds)
	}
}

func TestAFailedBuildReachesEveryScenario(t *testing.T) {
	catalog := embedded(t)
	bash := fakeRunner(t, catalog, map[string]string{
		"build-program.sh": `printf '@launched\t{"features":{"tests":[],"programs":["structured_errors"]}}\n@error\t{"kind":"compile","message":"undefined: jump","start_line":3}\n' > "$INTEROP_CALLS"
echo 'main.sh:3: undefined: jump' >&2
exit 2
`,
		"run-program.sh": "touch \"$1/ran\"\n",
	})
	project := catalog.Project("solve-any-maze")
	dir := t.TempDir()

	result, err := catalog.Run(project, bash, dir)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != "error" || len(result.Scenarios) != len(project.ScenarioSlugs()) || !slices.Equal(result.Features.Programs, []string{"structured_errors"}) {
		t.Fatalf("expected an error in every scenario, got %+v", result)
	}
	for _, scenario := range result.Scenarios {
		if scenario.Message != "Your code didn't build." || scenario.Line != 3 || scenario.ExitCode != 2 || !strings.Contains(scenario.Stderr, "undefined: jump") {
			t.Errorf("expected the compile error on line 3, got %+v", scenario)
		}
	}
	if _, err := os.Stat(filepath.Join(dir, "ran")); err == nil {
		t.Error("the program ran after its build failed")
	}
}

// A runner that has no build script builds in bin/run-program.sh, once for each scenario.
func TestARunnerWithNoBuildScriptStillRuns(t *testing.T) {
	catalog := embedded(t)
	bash := fakeRunner(t, catalog, map[string]string{"run-program.sh": "exec bash \"$1/main.sh\"\n"})
	project := catalog.Project("solve-the-maze")
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, bash.Main), []byte(catalog.Example(project, bash)), 0o644); err != nil {
		t.Fatal(err)
	}

	result, err := catalog.Run(project, bash, dir)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != "pass" {
		t.Fatalf("expected a pass, got %+v", result)
	}
}

// CI has no test runner images, so a language is run here only on a machine that has built its image.
// WORLDS_LANGUAGES=python,ruby runs only those languages, for a machine that has other languages' images too.
func TestEveryExampleThroughItsTestRunnerImage(t *testing.T) {
	catalog := embedded(t)
	only := strings.FieldsFunc(os.Getenv("WORLDS_LANGUAGES"), func(r rune) bool { return r == ',' || r == ' ' })
	for _, slug := range only {
		if language := catalog.Language(slug); language == nil || !language.TestRunner {
			t.Errorf("WORLDS_LANGUAGES names %s, which isn't a language that runs in a test runner's image", slug)
		}
	}
	for _, language := range catalog.Languages {
		if !language.TestRunner {
			continue
		}
		t.Run(language.Slug, func(t *testing.T) {
			if len(only) > 0 && !slices.Contains(only, language.Slug) {
				t.Skip("WORLDS_LANGUAGES doesn't name it")
			}
			if _, err := language.ImageArchitecture(); err != nil {
				t.Skip(err)
			}
			for _, project := range catalog.Projects {
				dir := t.TempDir()
				if err := os.WriteFile(filepath.Join(dir, language.Main), []byte(catalog.Example(project, language)), 0o644); err != nil {
					t.Fatal(err)
				}
				result, err := catalog.Run(project, language, dir)
				if err != nil {
					t.Fatalf("%s: %v", project.Slug, err)
				}
				if len(result.Scenarios) != len(project.ScenarioSlugs()) {
					t.Errorf("%s: ran %d scenarios of %d", project.Slug, len(result.Scenarios), len(project.ScenarioSlugs()))
				}
				for _, scenario := range result.Scenarios {
					if scenario.Status != "pass" {
						t.Errorf("%s, %s: %s (%s) %s", project.Slug, scenario.Slug, scenario.Status, scenario.Message, scenario.Stderr)
					}
				}
			}
		})
	}
}
