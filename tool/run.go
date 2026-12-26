package main

import (
	"bufio"
	"bytes"
	"fmt"
	"os"
	"os/exec"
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
	maxOutput       = 64 * 1024
	endOfCalls      = "\x04end"
)

type Result struct {
	Version   int              `json:"version"`
	World     string           `json:"world"`
	Project   string           `json:"project"`
	Language  string           `json:"language"`
	Status    string           `json:"status"`
	Message   string           `json:"message,omitempty"`
	Line      int              `json:"line,omitempty"`
	Output    string           `json:"output,omitempty"`
	Scenarios []ScenarioResult `json:"scenarios"`
}

type ScenarioResult struct {
	Slug        string `json:"slug"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Status      string `json:"status"`
	Message     string `json:"message"`
	Line        int    `json:"line,omitempty"`
	Initial     any    `json:"initial"`
	Steps       []Step `json:"steps"`
	Stdout      string `json:"stdout,omitempty"`
	Stderr      string `json:"stderr,omitempty"`
	ExitCode    int    `json:"exit_code"`
	TimedOut    bool   `json:"timed_out,omitempty"`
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
	result := &Result{Version: 1, World: project.World.Slug, Project: project.Slug, Language: language.Slug, Status: "pass", Scenarios: []ScenarioResult{}}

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

	for _, scenario := range project.Scenarios {
		scenarioResult, err := runScenario(project, language, scenario, dir)
		if err != nil {
			return nil, err
		}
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

func runScenario(project *Project, language *Language, scenario Scenario, dir string) (*ScenarioResult, error) {
	result := &ScenarioResult{Slug: scenario.Slug, Name: scenario.Name, Description: scenario.Description, Steps: []Step{}}

	rules := rules[project.World.Slug]()
	initial, err := rules.Start(scenario.Setup)
	if err != nil {
		return nil, fmt.Errorf("scenario %s: %w", scenario.Slug, err)
	}
	result.Initial = initial

	p, err := openPipes()
	if err != nil {
		return nil, err
	}
	defer p.Close()

	cmd := exec.Command(language.Run[0], language.Run[1:]...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "INTEROP_CALLS="+p.Calls, "INTEROP_REPLIES="+p.Replies)
	stdout, stderr := &cappedBuffer{}, &cappedBuffer{}
	cmd.Stdout, cmd.Stderr = stdout, stderr
	cmd.WaitDelay = time.Second
	ownProcessGroup(cmd)

	served := make(chan struct{})
	go func() {
		serveCalls(project, rules, p, result)
		close(served)
	}()

	if err := cmd.Start(); err != nil {
		result.Status = "error"
		result.Message = "Your code couldn't be started: " + err.Error()
	} else {
		timer := time.AfterFunc(scenarioTimeout, func() {
			result.TimedOut = true
			killProcessGroup(cmd)
		})
		cmd.Wait()
		timer.Stop()
		result.ExitCode = cmd.ProcessState.ExitCode()
	}

	// The student's program has gone, so everything it sent is already in the pipe.
	// This line tells the reader that it has seen the last call.
	fmt.Fprintln(p.calls, endOfCalls)
	<-served

	result.Stdout, result.Stderr = stdout.String(), tidy(stderr.String(), dir)
	judge(language, rules, result)
	return result, nil
}

func serveCalls(project *Project, rules world.World, p *pipes, result *ScenarioResult) {
	over := false
	scanner := bufio.NewScanner(p.calls)
	for scanner.Scan() {
		fields := strings.Split(scanner.Text(), "\t")
		name := fields[0]
		switch {
		case name == endOfCalls:
			return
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

func judge(language *Language, rules world.World, result *ScenarioResult) {
	if result.Status != "" {
		return
	}
	if last := len(result.Steps) - 1; last >= 0 && result.Steps[last].Error != nil {
		result.Status = "fail"
		result.Message = result.Steps[last].Error.Message
		result.Line = result.Steps[last].Line
		return
	}
	if result.TimedOut {
		result.Status = "error"
		result.Message = fmt.Sprintf("Your code ran for more than %d seconds, so it was stopped.", int(scenarioTimeout.Seconds()))
		return
	}
	if result.ExitCode != 0 {
		result.Status = "error"
		result.Message = "Your code stopped with an error."
		result.Line = errorLine(language, result.Stderr)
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
