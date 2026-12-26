package main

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

	"github.com/exercism/projects/tool/world"
)

const (
	scenarioTimeout = 10 * time.Second
	buildTimeout    = 2 * time.Minute
	maxCalls        = 2000
	stopGrace       = 500 * time.Millisecond
	maxOutput       = 64 * 1024
	endOfCalls      = "\x04end"
)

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
	Scenarios []ScenarioResult `json:"scenarios"`
}

type ScenarioResult struct {
	Slug        string    `json:"slug"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Status      string    `json:"status"`
	Message     string    `json:"message"`
	Line        int       `json:"line,omitempty"`
	Error       *RunError `json:"error,omitempty"`
	Initial     any       `json:"initial"`
	Steps       []Step    `json:"steps"`
	Stdout      string    `json:"stdout,omitempty"`
	Stderr      string    `json:"stderr,omitempty"`
	ExitCode    int       `json:"exit_code"`
	TimedOut    bool      `json:"timed_out,omitempty"`
}

// RunError is an error with the line it happened on. A world's rules give one
// when a call breaks them. For a syntax error or an exception, the language's
// runner has to report it, which it says it can do with the line_errors feature.
type RunError struct {
	Kind    string `json:"kind"`
	Line    int    `json:"line"`
	Column  int    `json:"column,omitempty"`
	Class   string `json:"class,omitempty"`
	Message string `json:"message"`
}

type Step struct {
	Name   string        `json:"name"`
	Line   int           `json:"line"`
	Args   []string      `json:"args,omitempty"`
	Result string        `json:"result,omitempty"`
	Events []world.Event `json:"events,omitempty"`
	Error  *world.Error  `json:"error,omitempty"`
	Done   bool          `json:"done,omitempty"`
}

// run builds the student's code in dir once, then runs it against each scenario.
func (c *Catalog) run(project *Project, language *Language, dir string) (*Result, error) {
	result := &Result{Version: 1, World: project.World.Slug, Project: project.Slug, Language: language.Slug, Features: []string{}, Status: "pass", Scenarios: []ScenarioResult{}}

	library, err := c.Library(project.World, language)
	if err != nil {
		return nil, err
	}
	if err := writeFiles(dir, library); err != nil {
		return nil, err
	}

	if len(language.Build) > 0 {
		if output, err := build(language, dir); err != nil {
			result.Status = "error"
			result.Message = "Your code didn't build."
			result.Output = tidy(output, dir)
			result.Line = errorLine(language, result.Output)
			return result, nil
		}
	}

	runner, err := c.runnerDir(language)
	if err != nil {
		return nil, err
	}

	for _, scenario := range project.Scenarios {
		scenarioResult, features, err := runScenario(project, language, scenario, dir, runner)
		if err != nil {
			return nil, err
		}
		result.Features = features
		result.Scenarios = append(result.Scenarios, *scenarioResult)
		if scenarioResult.Status == "error" {
			result.Status = "error"
		} else if scenarioResult.Status == "fail" && result.Status == "pass" {
			result.Status = "fail"
		}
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

func runScenario(project *Project, language *Language, scenario Scenario, dir, runner string) (*ScenarioResult, []string, error) {
	result := &ScenarioResult{Slug: scenario.Slug, Name: scenario.Name, Description: scenario.Description, Steps: []Step{}}

	rules := rules[project.World.Slug]()
	initial, err := rules.Start(scenario.Setup)
	if err != nil {
		return nil, nil, fmt.Errorf("scenario %s: %w", scenario.Slug, err)
	}
	result.Initial = initial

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
	served := make(chan struct{})
	go func() {
		serveCalls(project, rules, p, result, events)
		close(served)
	}()

	if err := cmd.Start(); err != nil {
		result.Status = "error"
		result.Message = "Your code couldn't be started: " + err.Error()
	} else {
		// A runner that is asked to stop can say which line it was on. One that
		// carries on regardless is killed.
		var kill *time.Timer
		timer := time.AfterFunc(scenarioTimeout, func() {
			result.TimedOut = true
			stopProcessGroup(cmd)
			kill = time.AfterFunc(stopGrace, func() { killProcessGroup(cmd) })
		})
		cmd.Wait()
		timer.Stop()
		if kill != nil {
			kill.Stop()
		}
		result.ExitCode = cmd.ProcessState.ExitCode()
	}

	// The student's program has gone, so everything it sent is already in the pipe.
	// This line tells the reader that it has seen the last call.
	fmt.Fprintln(p.calls, endOfCalls)
	<-served

	result.Stdout, result.Stderr = stdout.String(), tidy(stderr.String(), dir)
	judge(language, rules, result, events)
	return result, events.features, nil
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
		reported := &RunError{Line: line}
		if json.Unmarshal(data, reported) == nil {
			reported.Line = line
			e.err = reported
		}
	case "@stopped":
		e.stoppedLine = line
	}
}

func serveCalls(project *Project, rules world.World, p *pipes, result *ScenarioResult, events *runnerEvents) {
	over := false
	scanner := bufio.NewScanner(p.calls)
	for scanner.Scan() {
		fields := strings.Split(scanner.Text(), "\t")
		name := fields[0]
		switch {
		case name == endOfCalls:
			return
		case strings.HasPrefix(name, "@"):
			events.record(fields)
			continue
		case name == "program_started":
			fmt.Fprintln(p.replies, "ok")
			continue
		case over || len(fields) < 2:
			fmt.Fprintln(p.replies, "error\trun_over")
			continue
		}

		line, _ := strconv.Atoi(fields[1])
		step := Step{Name: name, Line: line, Args: fields[2:]}

		var outcome world.Outcome
		switch {
		case len(result.Steps) >= maxCalls:
			outcome = world.Fail("too_many_calls", fmt.Sprintf("Your code made more than %d calls, so the run was stopped.", maxCalls))
		case !project.Offers(name):
			outcome = world.Fail("unknown_function", "This project has no function called "+name+".")
		default:
			outcome = rules.Call(name, step.Args)
		}

		step.Result, step.Events, step.Error, step.Done = outcome.Result, outcome.Events, outcome.Error, outcome.Done
		result.Steps = append(result.Steps, step)

		switch {
		case outcome.Error != nil:
			over = true
			fmt.Fprintf(p.replies, "error\t%s\n", outcome.Error.Code)
		case outcome.Done:
			over = true
			fmt.Fprintln(p.replies, "done")
		default:
			fmt.Fprintf(p.replies, "ok\t%s\n", outcome.Result)
		}
	}
}

func judge(language *Language, rules world.World, result *ScenarioResult, events *runnerEvents) {
	if result.Status != "" {
		return
	}
	if last := len(result.Steps) - 1; last >= 0 && result.Steps[last].Error != nil {
		step := result.Steps[last]
		result.Status = "fail"
		result.Message = step.Error.Message
		result.Line = step.Line
		result.Error = &RunError{Kind: "world", Line: step.Line, Message: step.Error.Message}
		return
	}
	if result.TimedOut {
		result.Status = "error"
		result.Message = fmt.Sprintf("Your code ran for more than %d seconds, so it was stopped.", int(scenarioTimeout.Seconds()))
		if events.stoppedLine > 0 {
			result.Line = events.stoppedLine
			result.Error = &RunError{Kind: "timeout", Line: events.stoppedLine, Message: result.Message}
		}
		return
	}
	if result.ExitCode != 0 {
		result.Status = "error"
		result.Message = "Your code stopped with an error."
		result.Line = errorLine(language, result.Stderr)
		if events.err != nil && events.err.Line > 0 {
			result.Line = events.err.Line
			result.Error = events.err
		}
		return
	}
	if passed, message := rules.Check(); passed {
		result.Status = "pass"
		result.Message = message
	} else {
		result.Status = "fail"
		result.Message = message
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

func workDir(project *Project, language *Language) (string, error) {
	cache, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(cache, "exercism-projects", project.World.Slug, language.Slug)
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
	dir := filepath.Join(cache, "exercism-projects", "runners", language.Slug)
	files := map[string]string{}
	for _, entry := range entries {
		content, err := fs.ReadFile(c.Files, path.Join(source, entry.Name()))
		if err != nil {
			return "", err
		}
		files[entry.Name()] = string(content)
	}
	return dir, writeFiles(dir, files)
}
