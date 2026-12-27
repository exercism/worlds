package engine

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
)

// This file is tooling for a developer's machine, as image.go is. It runs a
// language with the machine's own toolchain, through the scripts in a checkout
// of the language's test runner.

// The test runners' scripts are on these forks until each runner merges them.
// A fork's all-features branch has everything the runner can do so far.
const (
	testRunnerForks  = "https://github.com/iHiD/"
	testRunnerBranch = "all-features"
)

// RunsLocally says whether the language's scripts work outside its image.
func (l *Language) RunsLocally() bool { return l.TestRunner && !l.DockerOnly }

// RunLocally runs the student's code in dir through the checkout of the
// language's test runner, with no container. The program writes what it builds
// into dir.
func (c *Catalog) RunLocally(project *Project, language *Language, dir string) (*Result, error) {
	runner, err := c.LocalTestRunner(language)
	if err != nil {
		return nil, err
	}
	local := *c
	local.TestRunner = runner
	return local.Run(project, language, dir)
}

// LocalTestRunner is the folder of the language's test runner on this machine:
// <slug>-test-runner in Runners. Its error says what a developer does to get one.
func (c *Catalog) LocalTestRunner(language *Language) (string, error) {
	if !language.RunsLocally() {
		return "", fmt.Errorf("%s only runs via Docker, because its test runner's scripts depend on files that exist only in its image", language.Title)
	}
	runners := c.Runners
	if runners == "" {
		repo, err := checkout()
		if err != nil {
			return "", err
		}
		runners = filepath.Dir(repo)
	}
	runners, err := filepath.Abs(runners)
	if err != nil {
		return "", err
	}

	name := language.Slug + "-test-runner"
	runner := filepath.Join(runners, name)
	fork := testRunnerForks + name
	if _, err := os.Stat(runner); err != nil {
		return "", fmt.Errorf(`To run %s locally, the engine needs its test runner at %s, and that folder doesn't exist.

Clone it with:

  git clone -b %s %s.git %s

Or run via Docker.`, language.Title, runner, testRunnerBranch, fork, shellQuote(runner))
	}
	if _, err := os.Stat(filepath.Join(runner, "bin", "run-program.sh")); err != nil {
		return "", fmt.Errorf(`To run %s locally, the engine needs bin/run-program.sh in %s, and that folder doesn't have it.

The script is on the %s branch of %s.
If that folder is a clone of it, check that branch out.
If it is a clone of another repo, clone %s.git into a different folder, and start again with -runners <the folder that holds the clone>.

Or run via Docker.`, language.Title, runner, testRunnerBranch, fork, fork)
	}
	return runner, nil
}

func shellQuote(path string) string {
	if !strings.ContainsAny(path, " '\"\\$`()&;") {
		return path
	}
	return "'" + strings.ReplaceAll(path, "'", `'\''`) + "'"
}

// checkout is the folder of the worlds repo that the engine was started from.
var checkout = sync.OnceValues(func() (string, error) {
	dir, err := exec.Command("go", "list", "-m", "-f", "{{.Dir}}", "github.com/exercism/worlds").Output()
	if err != nil {
		return "", fmt.Errorf("the engine didn't find the worlds repo. Run this from the worlds repo: %w", err)
	}
	return strings.TrimSpace(string(dir)), nil
})
