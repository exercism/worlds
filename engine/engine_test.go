package engine

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
)

// repo reads the catalog from the files built into the engine, as the build left them.
func repo(t *testing.T) *Catalog {
	catalog, err := Open("")
	if err != nil {
		t.Fatal(err)
	}
	return catalog
}

func TestEveryProjectFitsItsWorld(t *testing.T) {
	for _, project := range repo(t).Projects {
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

func TestEveryProjectHasAnExampleAndAStarterInEveryLanguage(t *testing.T) {
	catalog := repo(t)
	for _, project := range catalog.Projects {
		for _, language := range catalog.Languages {
			if catalog.Example(project, language) == "" {
				t.Errorf("%s has no example in %s", project.Slug, language.Slug)
			}
			if starter, err := catalog.Starter(project, language); err != nil || starter == "" {
				t.Errorf("%s has no starter in %s. Run `npm run build`", project.Slug, language.Slug)
			}
			if library, err := catalog.Library(project.World, language); err != nil || len(library) == 0 {
				t.Errorf("%s has no library for the %s world. Run `npm run build`", language.Slug, project.WorldSlug)
			}
		}
	}
}

func TestAnErrorIsMarkedOnItsLine(t *testing.T) {
	catalog := repo(t)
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
	catalog := repo(t)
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
	catalog := repo(t)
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

// record runs a test runner's events and world calls through a scenario of
// the first maze, and returns the lines_executed that the engine writes. A
// line that starts with "@" is an event, and any other is a call. stdout is
// the program's plain output.
func record(t *testing.T, exitCode int, stdout string, lines ...string) (string, Features) {
	script, err := repo(t).script("maze")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := script.invoke("start", "first-maze", []string{"move", "turn_left", "can_move"}); err != nil {
		t.Fatal(err)
	}
	features := noFeatures()
	for _, line := range lines {
		fields := strings.Split(line, "\t")
		if strings.HasPrefix(line, "@") {
			err = recordEvent(script, fields, &features)
		} else {
			number, _ := strconv.Atoi(fields[1])
			_, err = script.invoke("call", fields[0], number, fields[2:])
		}
		if err != nil {
			t.Fatal(err)
		}
	}
	var finished struct {
		LinesExecuted json.RawMessage `json:"lines_executed"`
	}
	if err := script.invokeInto(&finished, "finish", runEnd{ExitCode: exitCode, Stdout: stdout}); err != nil {
		t.Fatal(err)
	}
	return string(finished.LinesExecuted), features
}

func expectRecord(t *testing.T, got string, entries ...string) {
	t.Helper()
	if want := "[" + strings.Join(entries, ",") + "]"; got != want {
		t.Errorf("unexpected record:\n%s\nwanted:\n%s", got, want)
	}
}

// A test runner sends each event as fields with tabs between them, and says
// which line made each change. The record has one entry for each run of a line.
func TestTheRecordOfATracedRun(t *testing.T) {
	got, features := record(t, 1, "",
		"@launched\ttests.results_per_test\tprograms.stdout\tprograms.executed_lines",
		"@line_started\t3",
		"@variable_changed\t3\tname\t\"a\\tb\\\\\"",
		"@line_started\t4",
		"can_move\t4",
		"move\t4",
		"@stdout_written\t4\thello\\n",
		"@stdout_written\t\tfrom nowhere",
		// Line 5 calls a function, whose lines are 1 and 2, and then sets a variable from what it returned.
		"@line_started\t5",
		"@line_started\t1",
		"@variable_changed\t1\ttotal\t5",
		"@line_started\t2",
		"@variable_changed\t5\tsteps\t2",
		"@line_started\t6",
		"@error_raised\truntime\t6\tZeroDivisionError\tdivided by 0\tfile\tmain.rb\tstart_column\t7",
		"@error_frame_added\t6\tmain.rb\twalk",
		"@error_frame_added\t9\tmain.rb\t",
	)
	expectRecord(t, got,
		`{"line":3,"events":[{"type":"variable_changed","name":"name","value":"\"a\tb\\\""}]}`,
		`{"line":4,"events":[{"type":"call","name":"can_move","result":true},{"type":"call","name":"move","events":[{"type":"moved","row":1,"col":0}]},{"type":"stdout","text":"hello\n"},{"type":"stdout","text":"from nowhere"}]}`,
		`{"line":5,"events":[]}`,
		`{"line":1,"events":[{"type":"variable_changed","name":"total","value":"5"}]}`,
		`{"line":2,"events":[]}`,
		`{"line":5,"events":[{"type":"variable_changed","name":"steps","value":"2"}]}`,
		`{"line":6,"events":[{"type":"error","error":{"file":"main.rb","kind":"runtime","message":"divided by 0","start_column":7,"start_line":6,"type":"ZeroDivisionError","stack":[{"file":"main.rb","function":"walk","line":6},{"file":"main.rb","line":9}]}}]}`,
	)
	if !slices.Equal(features.Tests, []string{"results_per_test"}) || !slices.Equal(features.Programs, []string{"stdout", "executed_lines"}) {
		t.Errorf("unexpected features: %+v", features)
	}
}

// A runner that doesn't report lines gets an entry for each world call. What
// it printed arrives as one block at the end, with no line.
func TestTheRecordOfARunWithNoLines(t *testing.T) {
	got, _ := record(t, 0, "everything printed\n", "move\t3", "move\t3", "turn_left\t4")
	expectRecord(t, got,
		`{"line":3,"events":[{"type":"call","name":"move","events":[{"type":"moved","row":1,"col":0}]}]}`,
		`{"line":3,"events":[{"type":"call","name":"move","events":[{"type":"moved","row":2,"col":0}]}]}`,
		`{"line":4,"events":[{"type":"call","name":"turn_left","events":[{"type":"turned","degrees":-90,"direction":"right"}]},{"type":"stdout","text":"everything printed\n"}]}`,
	)
}

// A syntax or compile error stays out of the list, because nothing ran.
func TestAnErrorBeforeTheRunIsBesideTheList(t *testing.T) {
	got, _ := record(t, 1, "everything printed\n", "@launched\tprograms.structured_errors", "@error_raised\tsyntax\t2\tSyntaxError\tunexpected end")
	expectRecord(t, got, `{"line":null,"events":[{"type":"stdout","text":"everything printed\n"}]}`)
}

// The runners first sent each event as a JSON object, with each change on the
// line after the one that made it, or by itself when no line follows. That
// form gives the same record.
func TestTheRecordFromTheEarlierEvents(t *testing.T) {
	got, features := record(t, 1, "",
		"@launched\t0\t{\"features\":{\"tests\":[],\"programs\":[\"executed_lines\"]}}",
		"@line\t5\t{\"depth\":0}",
		"@line\t{\"line\":1,\"depth\":1,\"variables\":{\"count\":\"2\"}}",
		"@variables\t1\t{\"depth\":1,\"variables\":{\"total\":\"5\"}}",
		"@line\t6\t{\"depth\":0,\"variables\":{\"steps\":\"2\"}}",
		"@stdout\t6\t{\"text\":\"hello\\n\"}",
		"@error\t6\t{\"kind\":\"runtime\",\"message\":\"boom\",\"start_line\":6}",
	)
	expectRecord(t, got,
		`{"line":5,"events":[]}`,
		`{"line":1,"events":[{"type":"variable_changed","name":"count","value":"2"},{"type":"variable_changed","name":"total","value":"5"}]}`,
		`{"line":5,"events":[{"type":"variable_changed","name":"steps","value":"2"}]}`,
		`{"line":6,"events":[{"type":"stdout","text":"hello\n"},{"type":"error","error":{"kind":"runtime","message":"boom","start_line":6}}]}`,
	)
	if !slices.Equal(features.Programs, []string{"executed_lines"}) {
		t.Errorf("unexpected features: %+v", features)
	}
}

// A print sent as an event goes to the pipe in place of the program's output,
// so whatever is left in the output came from elsewhere, such as a subprocess.
// It joins the record at the end.
func TestOutputThatNoEventHoldsIsKept(t *testing.T) {
	got, _ := record(t, 0, "from ls\n", "@line_started\t3", "@stdout_written\t3\thello\\n", "@line_started\t4")
	expectRecord(t, got,
		`{"line":3,"events":[{"type":"stdout","text":"hello\n"}]}`,
		`{"line":4,"events":[{"type":"stdout","text":"from ls\n"}]}`,
	)
}

// A runner that also lets each print reach the output has every event's text
// there. Those texts are cut out, and only the rest joins the record.
func TestOutputThatEventsHoldIsNotRecordedTwice(t *testing.T) {
	got, _ := record(t, 0, "hello\nfrom ls\nbye\n",
		"@line_started\t3", "@stdout_written\t3\thello\\n", "@stdout_written\t3\tbye\\n")
	expectRecord(t, got, `{"line":3,"events":[{"type":"stdout","text":"hello\n"},{"type":"stdout","text":"bye\n"},{"type":"stdout","text":"from ls\n"}]}`)

	got, _ = record(t, 0, "hello\n", "@line_started\t3", "@stdout_written\t3\thello\\n")
	expectRecord(t, got, `{"line":3,"events":[{"type":"stdout","text":"hello\n"}]}`)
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
	catalog := repo(t)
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
	catalog := repo(t)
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
	catalog := repo(t)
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
	catalog := repo(t)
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

// A local run finds the test runner as a developer has it: in a folder named after the language, among the other checkouts.
func TestALocalRunGoesThroughTheTestRunnersCheckout(t *testing.T) {
	if _, err := exec.LookPath("bash"); err != nil {
		t.Skip("bash isn't installed")
	}
	catalog := repo(t)
	catalog.Runners = t.TempDir()
	project, bash := catalog.Project("solve-the-maze"), catalog.Language("bash")
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, bash.Main), []byte(catalog.Example(project, bash)), 0o644); err != nil {
		t.Fatal(err)
	}

	runner := filepath.Join(catalog.Runners, "bash-test-runner")
	if _, err := catalog.RunLocally(project, bash, dir); err == nil || !strings.Contains(err.Error(), "git clone -b all-features https://github.com/iHiD/bash-test-runner.git "+runner) {
		t.Errorf("expected to be told to clone the test runner, got: %v", err)
	}

	if err := os.MkdirAll(filepath.Join(runner, "bin"), 0o755); err != nil {
		t.Fatal(err)
	}
	if _, err := catalog.RunLocally(project, bash, dir); err == nil || !strings.Contains(err.Error(), "needs bin/run-program.sh in "+runner) {
		t.Errorf("expected to be told that the checkout has no script, got: %v", err)
	}

	script := "#!/usr/bin/env bash\nexec bash \"$1/main.sh\"\n"
	if err := os.WriteFile(filepath.Join(runner, "bin", "run-program.sh"), []byte(script), 0o755); err != nil {
		t.Fatal(err)
	}
	result, err := catalog.RunLocally(project, bash, dir)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != "pass" {
		t.Fatalf("expected a pass, got %+v", result)
	}
	if catalog.TestRunner != "" {
		t.Error("a local run left the catalog pointing at the checkout, so the next run would skip the image")
	}
}

func TestALanguageThatOnlyRunsViaDockerHasNoLocalRun(t *testing.T) {
	catalog := repo(t)
	catalog.Runners = t.TempDir()
	for _, language := range catalog.Languages {
		if !language.DockerOnly {
			continue
		}
		if _, err := catalog.RunLocally(catalog.Projects[0], language, t.TempDir()); err == nil || !strings.Contains(err.Error(), "only runs via Docker") {
			t.Errorf("%s: expected no local run, got: %v", language.Slug, err)
		}
	}
}

// A runner finds an error's line by looking for the folder it was given in the
// names a language reports, and a language reports a file by its real path.
func TestAWorkFolderHasNoLinkInItsPath(t *testing.T) {
	catalog := repo(t)
	dir, err := WorkDir(catalog.Projects[0], catalog.Language("ruby"), true)
	if err != nil {
		t.Fatal(err)
	}
	if resolved, err := filepath.EvalSymlinks(dir); err != nil || resolved != dir {
		t.Errorf("%s is really %s", dir, resolved)
	}
}

func TestAContainerGetsTheSettingsProductionGivesItsTestRunner(t *testing.T) {
	cases := map[string]ContainerSettings{
		"gleam":       {Network: "internal", MaxMemory: "3GB"},
		"ruby":        {Network: "none", MaxMemory: "1GB"},
		"kotlin":      {Network: "none", MaxMemory: "3GB"},
		"common-lisp": {Network: "none", MaxMemory: "3GB"},
	}
	for slug, want := range cases {
		got, err := (&Language{Slug: slug}).ContainerSettings()
		if err != nil {
			t.Fatal(err)
		}
		if got != want {
			t.Errorf("%s gets %+v, and production gives it %+v", slug, got, want)
		}
	}
}
