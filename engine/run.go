package engine

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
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
	Version   int              `json:"version"`
	World     string           `json:"world"`
	Project   string           `json:"project"`
	Language  string           `json:"language"`
	Features  []string         `json:"features"`
	Status    string           `json:"status"`
	Message   string           `json:"message,omitempty"`
	Line      int              `json:"line,omitempty"`
	Output    string           `json:"output,omitempty"`
	Tasks     []TaskResult     `json:"tasks"`
	Scenarios []ScenarioResult `json:"scenarios"`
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
	Error       *RunError       `json:"error,omitempty"`
	Initial     json.RawMessage `json:"initial"`
	Steps       json.RawMessage `json:"steps"`
	Stdout      string          `json:"stdout,omitempty"`
	Stderr      string          `json:"stderr,omitempty"`
	ExitCode    int             `json:"exit_code"`
	TimedOut    bool            `json:"timed_out,omitempty"`
}

type RunError struct {
	Kind    string `json:"kind"`
	Line    int    `json:"line"`
	Column  int    `json:"column,omitempty"`
	Class   string `json:"class,omitempty"`
	Message string `json:"message"`
}

// How the student's program ended, as core/result.ts's RunEnd.
type runEnd struct {
	ExitCode       int       `json:"exitCode"`
	TimedOut       bool      `json:"timedOut"`
	TimeoutSeconds int       `json:"timeoutSeconds"`
	Stdout         string    `json:"stdout"`
	Stderr         string    `json:"stderr"`
	Error          *RunError `json:"error,omitempty"`
	StoppedLine    int       `json:"stoppedLine"`
	GuessedLine    int       `json:"guessedLine"`
}

// Run builds the student's code in dir once, then runs it against each of the project's scenarios.
func (c *Catalog) Run(project *Project, language *Language, dir string) (*Result, error) {
	if language.RunsInBrowser() {
		return nil, fmt.Errorf("%s runs in the browser, so the engine doesn't run it", language.Title)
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
				Version: 1, World: project.WorldSlug, Project: project.Slug, Language: language.Slug,
				Features: []string{}, Status: "error", Message: "Your code didn't build.",
				Line: errorLine(language, output), Output: output,
				Tasks: []TaskResult{}, Scenarios: []ScenarioResult{},
			}, nil
		}
	}

	runner, err := c.runnerDir(language)
	if err != nil {
		return nil, err
	}
	script, err := c.script(project.WorldSlug)
	if err != nil {
		return nil, err
	}

	features := []string{}
	scenarios := []json.RawMessage{}
	for _, slug := range project.ScenarioSlugs() {
		scenario, launched, err := runScenario(script, project, language, slug, dir, runner)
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

func runScenario(script *worldScript, project *Project, language *Language, slug, dir, runner string) (json.RawMessage, []string, error) {
	if _, err := script.invoke("start", slug, project.Functions); err != nil {
		return nil, nil, err
	}

	p, err := openPipes()
	if err != nil {
		return nil, nil, err
	}
	defer p.Close()

	command := make([]string, len(language.Run))
	for i, part := range language.Run {
		command[i] = strings.ReplaceAll(part, "{{runner}}", runner)
	}
	cmd := exec.Command(command[0], command[1:]...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "INTEROP_CALLS="+p.Calls, "INTEROP_REPLIES="+p.Replies)
	stdout, stderr := &cappedBuffer{}, &cappedBuffer{}
	cmd.Stdout, cmd.Stderr = stdout, stderr
	cmd.WaitDelay = time.Second
	ownProcessGroup(cmd)

	events := &runnerEvents{features: []string{}}
	served := make(chan error)
	go func() { served <- serveCalls(script, p, events) }()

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
		return nil, nil, err
	}

	end.Error, end.StoppedLine = events.err, events.stoppedLine
	end.GuessedLine = errorLine(language, end.Stderr)
	result, err := script.invoke("finish", end)
	return json.RawMessage(result), events.features, err
}

// serveCalls answers each call from the student's program by asking the world's script.
func serveCalls(script *worldScript, p *pipes, events *runnerEvents) error {
	scanner := bufio.NewScanner(p.calls)
	for scanner.Scan() {
		fields := strings.Split(scanner.Text(), "\t")
		name := fields[0]
		switch {
		case name == endOfCalls:
			return nil
		case strings.HasPrefix(name, "@"):
			events.record(fields)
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

// What the language's runner said about the run, on lines that start with "@".
type runnerEvents struct {
	features    []string
	err         *RunError
	stoppedLine int
}

func (e *runnerEvents) record(fields []string) {
	line := 0
	if len(fields) > 1 {
		line, _ = strconv.Atoi(fields[1])
	}
	data := []byte("{}")
	if len(fields) > 2 {
		data = []byte(fields[2])
	}

	switch fields[0] {
	case "@launched":
		var launched struct {
			Features []string `json:"features"`
		}
		if json.Unmarshal(data, &launched) == nil && launched.Features != nil {
			e.features = launched.Features
		}
	case "@error":
		reported := &RunError{}
		if json.Unmarshal(data, reported) == nil {
			reported.Line = line
			e.err = reported
		}
	case "@stopped":
		e.stoppedLine = line
	}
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

// WorkDir is a folder the engine keeps for a language's builds of a world, so compilers can reuse their work.
func WorkDir(project *Project, language *Language) (string, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(cache, "exercism-worlds", project.WorldSlug, language.Slug)
	return dir, os.MkdirAll(dir, 0o755)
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

// runnerDir writes the language's stand-in for its test runner, if it has one,
// to a folder outside the student's, and returns that folder.
func (c *Catalog) runnerDir(language *Language) (string, error) {
	source := path.Join("languages", language.Slug, "runner")
	entries, _ := fs.ReadDir(c.Files, source)
	if len(entries) == 0 {
		return "", nil
	}
	cache, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(cache, "exercism-worlds", "runners", language.Slug)
	files := map[string]string{}
	for _, entry := range entries {
		content, err := fs.ReadFile(c.Files, path.Join(source, entry.Name()))
		if err != nil {
			return "", err
		}
		files[entry.Name()] = string(content)
	}
	return dir, WriteFiles(dir, files)
}
