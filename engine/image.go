package engine

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
)

// This file is tooling for a developer's machine. In production the engine is
// already inside the test runner's container. Here it has to get there first,
// because a named pipe made on a Mac can't be shared with a container.

const (
	// Every Exercism test runner image keeps the runner here.
	testRunnerDir = "/opt/test-runner"

	containerEngine = "/opt/worlds/engine"
	containerFiles  = "/opt/worlds/files"
	containerInput  = "/solution"
)

// Image is the name a developer gives the language's test runner image when they build it.
func (l *Language) Image() string { return "worlds/" + l.Slug + "-test-runner" }

// ImageArchitecture is the architecture the language's image was built for, and an error if it hasn't been built.
func (l *Language) ImageArchitecture() (string, error) {
	output, err := exec.Command("docker", "image", "inspect", "--format", "{{.Architecture}}", l.Image()).CombinedOutput()
	reply := strings.TrimSpace(string(output))
	if err != nil {
		if reply == "" {
			reply = err.Error()
		}
		return "", fmt.Errorf("%s runs in its test runner's image, %s, and Docker didn't find it (%s). The README says how to build it", l.Title, l.Image(), reply)
	}
	return reply, nil
}

// runInImage starts the language's test runner image with a Linux build of the
// engine, this catalog and the student's folder mounted in, and reads the
// result that the engine prints there.
func (c *Catalog) runInImage(project *Project, language *Language, dir string) (*Result, error) {
	architecture, err := language.ImageArchitecture()
	if err != nil {
		return nil, err
	}
	binary, err := linuxEngine(architecture)
	if err != nil {
		return nil, err
	}
	input, err := filepath.Abs(dir)
	if err != nil {
		return nil, err
	}
	files, err := os.MkdirTemp("", "exercism-worlds-files-")
	if err != nil {
		return nil, err
	}
	defer os.RemoveAll(files)
	if err := c.writeBuilt(files); err != nil {
		return nil, err
	}

	cmd := exec.Command("docker", "run", "--rm", "--network", "none",
		"--mount", "type=bind,src="+binary+",dst="+containerEngine+",readonly",
		"--mount", "type=bind,src="+files+",dst="+containerFiles+",readonly",
		"--mount", "type=bind,src="+input+",dst="+containerInput,
		"--entrypoint", containerEngine, language.Image(),
		"run", "-files", containerFiles, "-runner", testRunnerDir, project.Slug, language.Slug, containerInput)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	output, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("the engine didn't finish in %s: %s", language.Image(), strings.TrimSpace(stderr.String()))
	}
	result := &Result{}
	if err := json.Unmarshal(output, result); err != nil {
		return nil, fmt.Errorf("the engine in %s printed something other than a result: %w", language.Image(), err)
	}
	return result, nil
}

// writeBuilt writes what Built reads: the languages, the projects and each
// world's script. The playground's catalog bundles a world afresh each time,
// so the engine in the container gets the world as it is now.
func (c *Catalog) writeBuilt(dir string) error {
	for _, name := range []string{"languages", "projects"} {
		tree, err := fs.Sub(c.Files, name)
		if err != nil {
			return err
		}
		if err := os.CopyFS(filepath.Join(dir, name), tree); err != nil {
			return err
		}
	}
	scripts := map[string]string{}
	for _, world := range c.Worlds() {
		script, err := c.Bundle(world.Slug)
		if err != nil {
			return err
		}
		scripts[filepath.Join("dist", "worlds", world.Slug+".js")] = script
	}
	return WriteFiles(dir, scripts)
}

var linuxEngines sync.Map

// linuxEngine builds the engine for Linux from this checkout, once for each
// architecture, and returns the binary's path.
func linuxEngine(architecture string) (string, error) {
	build, _ := linuxEngines.LoadOrStore(architecture, sync.OnceValues(func() (string, error) {
		cache, err := os.UserCacheDir()
		if err != nil {
			return "", err
		}
		checkout, err := exec.Command("go", "list", "-m", "-f", "{{.Dir}}", "github.com/exercism/worlds").Output()
		if err != nil {
			return "", fmt.Errorf("the engine didn't build for Linux. Run this from the worlds repo: %w", err)
		}
		// Two checkouts can be at different commits, so each keeps its own build.
		id := sha256.Sum256(bytes.TrimSpace(checkout))
		binary := filepath.Join(cache, "exercism-worlds", fmt.Sprintf("engine-linux-%s-%x", architecture, id[:6]))
		// Another process may be running the last build in a container, so the new one replaces it in one step.
		fresh := fmt.Sprintf("%s.%d", binary, os.Getpid())
		cmd := exec.Command("go", "build", "-o", fresh, "github.com/exercism/worlds/cmd/engine")
		cmd.Env = append(os.Environ(), "GOOS=linux", "GOARCH="+architecture, "CGO_ENABLED=0")
		if output, err := cmd.CombinedOutput(); err != nil {
			return "", fmt.Errorf("the engine didn't build for Linux. Run this from the worlds repo: %s", strings.TrimSpace(string(output)))
		}
		return binary, os.Rename(fresh, binary)
	}))
	return build.(func() (string, error))()
}
