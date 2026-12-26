package engine

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	scenarioTimeout = 10 * time.Second
	buildTimeout    = 2 * time.Minute
	stopGrace       = 500 * time.Millisecond
	maxOutput       = 64 * 1024
	endOfCalls      = "\x04end"
)

// Result is the record of a run. The world's script writes most of it, in the
// shape set out in core/result.ts.
type Result struct {
	World     string           `json:"world"`
	Project   string           `json:"project"`
	Language  string           `json:"language"`
	Features  Features         `json:"features"`
	Status    string           `json:"status"`
	Message   string           `json:"message,omitempty"`
	Line      int              `json:"line,omitempty"`
	Output    string           `json:"output,omitempty"`
	Tasks     []TaskResult     `json:"tasks"`
	Scenarios []ScenarioResult `json:"scenarios"`
}

// Features is what a test runner can do when it runs code, in the test runners' two groups.
type Features struct {
	Tests    []string `json:"tests"`
	Programs []string `json:"programs"`
}

type TaskResult struct {
	Slug      string   `json:"slug"`
	Name      string   `json:"name"`
	Bonus     bool     `json:"bonus"`
	Status    string   `json:"status"`
	Scenarios []string `json:"scenarios"`
}

type ScenarioResult struct {
	Slug        string          `json:"slug"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Status      string          `json:"status"`
	Message     string          `json:"message"`
	Line        int             `json:"line,omitempty"`
	Error       json.RawMessage `json:"error,omitempty"`
	Initial     json.RawMessage `json:"initial"`
	Events      json.RawMessage `json:"events"`
	Stderr      string          `json:"stderr,omitempty"`
	ExitCode    int             `json:"exit_code"`
	TimedOut    bool            `json:"timed_out,omitempty"`
}

// How the student's program ended, as core/result.ts's RunEnd.
type runEnd struct {
	ExitCode       int    `json:"exitCode"`
	TimedOut       bool   `json:"timedOut"`
	TimeoutSeconds int    `json:"timeoutSeconds"`
	Stdout         string `json:"stdout"`
	Stderr         string `json:"stderr"`
	GuessedLine    int    `json:"guessedLine"`
}

// Run builds the student's code in dir once, then runs it against each of the project's scenarios.
func (c *Catalog) Run(project *Project, language *Language, dir string) (*Result, error) {
	if language.RunsInBrowser() {
		return nil, fmt.Errorf("%s runs in the browser, so the engine doesn't run it", language.Title)
	}
	if language.TestRunner && c.TestRunner == "" {
		return c.runInImage(project, language, dir)
	}
	library, err := c.Library(project.World, language)
	if err != nil {
		return nil, err
	}
	if err := WriteFiles(dir, library); err != nil {
		return nil, err
	}

	if len(language.Build) > 0 {
		if output, err := build(language, dir); err != nil {
			output = tidy(output, dir)
			return &Result{
				World: project.WorldSlug, Project: project.Slug, Language: language.Slug,
				Features: noFeatures(), Status: "error", Message: "Your code didn't build.",
				Line: errorLine(language, output), Output: output,
				Tasks: []TaskResult{}, Scenarios: []ScenarioResult{},
			}, nil
		}
	}

	command, err := c.command(language, dir)
	if err != nil {
		return nil, err
	}
	script, err := c.script(project.WorldSlug)
	if err != nil {
		return nil, err
	}

	features := noFeatures()
	scenarios := []json.RawMessage{}
	for _, slug := range project.ScenarioSlugs() {
		scenario, launched, err := runScenario(script, project, language, slug, dir, command)
		if err != nil {
			return nil, err
		}
		scenarios = append(scenarios, scenario)
		features = launched
	}

	info := map[string]any{"world": project.WorldSlug, "project": project.Slug, "language": language.Slug, "features": features, "tasks": project.Tasks}
	result := &Result{}
	if err := script.invokeInto(result, "summarise", info, scenarios); err != nil {
		return nil, err
	}
	return result, nil
}

func build(language *Language, dir string) (string, error) {
	cmd := exec.Command(language.Build[0], language.Build[1:]...)
	cmd.Dir = dir
	var output bytes.Buffer
	cmd.Stdout = &output
	cmd.Stderr = &output
	ownProcessGroup(cmd)
	if err := cmd.Start(); err != nil {
		return err.Error(), err
	}
	timer := time.AfterFunc(buildTimeout, func() { killProcessGroup(cmd) })
	defer timer.Stop()
	err := cmd.Wait()
	return strings.TrimSpace(output.String()), err
}

// command is what starts the student's program: the test runner's script when
// the language has one, and the language's own command otherwise.
func (c *Catalog) command(language *Language, dir string) ([]string, error) {
	if !language.TestRunner {
		return language.Run, nil
	}
	input, err := filepath.Abs(dir)
	if err != nil {
		return nil, err
	}
	return []string{filepath.Join(c.TestRunner, "bin", "run-program.sh"), input}, nil
}

func noFeatures() Features { return Features{Tests: []string{}, Programs: []string{}} }

func runScenario(script *worldScript, project *Project, language *Language, slug, dir string, command []string) (json.RawMessage, Features, error) {
	features := noFeatures()
	if _, err := script.invoke("start", slug, project.Functions); err != nil {
		return nil, features, err
	}

	p, err := openPipes()
	if err != nil {
		return nil, features, err
	}
	defer p.Close()

	cmd := exec.Command(command[0], command[1:]...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "INTEROP_CALLS="+p.Calls, "INTEROP_REPLIES="+p.Replies)
	stdout, stderr := &cappedBuffer{}, &cappedBuffer{}
	cmd.Stdout, cmd.Stderr = stdout, stderr
	cmd.WaitDelay = time.Second
	ownProcessGroup(cmd)

	served := make(chan error)
	go func() { served <- serveCalls(script, p, &features) }()

	end := runEnd{TimeoutSeconds: int(scenarioTimeout.Seconds())}
	if err := cmd.Start(); err != nil {
		end.ExitCode = 1
		end.Stderr = "Your code couldn't be started: " + err.Error()
	} else {
		// A runner that is asked to stop can say which line it was on. One that
		// carries on regardless is killed.
		var kill *time.Timer
		timer := time.AfterFunc(scenarioTimeout, func() {
			end.TimedOut = true
			stopProcessGroup(cmd)
			kill = time.AfterFunc(stopGrace, func() { killProcessGroup(cmd) })
		})
		cmd.Wait()
		timer.Stop()
		if kill != nil {
			kill.Stop()
		}
		end.ExitCode = cmd.ProcessState.ExitCode()
		end.Stdout, end.Stderr = stdout.String(), tidy(stderr.String(), dir)
	}

	// The student's program has gone, so everything it sent is already in the pipe.
	// This line tells the reader that it has seen the last call.
	fmt.Fprintln(p.calls, endOfCalls)
	if err := <-served; err != nil {
		return nil, features, err
	}

	end.GuessedLine = errorLine(language, end.Stderr)
	result, err := script.invoke("finish", end)
	return json.RawMessage(result), features, err
}

// serveCalls answers each call from the student's program by asking the world's
// script, and passes on each event from the test runner.
func serveCalls(script *worldScript, p *pipes, features *Features) error {
	scanner := bufio.NewScanner(p.calls)
	scanner.Buffer(make([]byte, 64*1024), 4*1024*1024)
	for scanner.Scan() {
		fields := strings.Split(scanner.Text(), "\t")
		name := fields[0]
		switch {
		case name == endOfCalls:
			return nil
		case strings.HasPrefix(name, "@"):
			if err := recordEvent(script, fields, features); err != nil {
				return err
			}
			continue
		case name == "program_started":
			fmt.Fprintln(p.replies, "ok")
			continue
		case len(fields) < 2:
			fmt.Fprintln(p.replies, "error\tbad_call")
			continue
		}

		line, _ := strconv.Atoi(fields[1])
		reply, err := script.invoke("call", name, line, fields[2:])
		if err != nil {
			fmt.Fprintln(p.replies, "error\tworld_failed")
			return err
		}
		fmt.Fprintln(p.replies, reply)
	}
	return scanner.Err()
}

// An event from a test runner is "@" and its type, then a JSON object. The
// runners still send a line number between the two, so that is read when it is there.
func recordEvent(script *worldScript, fields []string, features *Features) error {
	eventType := strings.TrimPrefix(fields[0], "@")
	line, data := 0, "{}"
	for _, field := range fields[1:] {
		if strings.HasPrefix(field, "{") {
			data = field
		} else {
			line, _ = strconv.Atoi(field)
		}
	}
	if !json.Valid([]byte(data)) {
		return nil
	}

	if eventType == "launched" {
		var launched struct {
			Features *Features `json:"features"`
		}
		if json.Unmarshal([]byte(data), &launched) == nil && launched.Features != nil {
			*features = *launched.Features
			if features.Tests == nil {
				features.Tests = []string{}
			}
			if features.Programs == nil {
				features.Programs = []string{}
			}
		}
		return nil
	}
	_, err := script.invoke("record", eventType, line, data)
	return err
}

type cappedBuffer struct {
	bytes.Buffer
}

func (b *cappedBuffer) Write(data []byte) (int, error) {
	if room := maxOutput - b.Len(); room > 0 {
		b.Buffer.Write(data[:min(room, len(data))])
	}
	return len(data), nil
}

// Each process has its own work folders. Two processes that shared one wrote
// their code to the same file, so a project could run another project's code.
var workRoot = sync.OnceValues(func() (string, error) {
	return os.MkdirTemp("", "exercism-worlds-work-")
})

// WorkDir is a folder this process keeps for a language's builds of a world, so compilers can reuse their work.
func WorkDir(project *Project, language *Language) (string, error) {
	root, err := workRoot()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(root, project.WorldSlug, language.Slug)
	return dir, os.MkdirAll(dir, 0o755)
}

// RemoveWorkDirs removes every folder that WorkDir made in this process.
func RemoveWorkDirs() {
	if root, err := workRoot(); err == nil {
		os.RemoveAll(root)
	}
}

// tidy removes the folder the code ran in from compiler and runtime messages.
func tidy(output, dir string) string {
	if absolute, err := filepath.Abs(dir); err == nil {
		output = strings.ReplaceAll(output, absolute+string(filepath.Separator), "")
	}
	return output
}

// errorLine finds the first line of the student's file named in an error message,
// in any of the forms main.rb:5, Program.cs(5,2), "main.sh: line 5" and "Program.cs:line 5".
func errorLine(language *Language, output string) int {
	pattern := regexp.MustCompile(regexp.QuoteMeta(language.Main) + `(?::line |: line |:|\()(\d+)`)
	if match := pattern.FindStringSubmatch(output); match != nil {
		line, _ := strconv.Atoi(match[1])
		return line
	}
	return 0
}
