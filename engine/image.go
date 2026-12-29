package engine

import (
	"archive/tar"
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path"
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
// WORLDS_IMAGE_PREFIX replaces "worlds", so that two people or agents building
// the same language's image from different branches don't replace each other's.
func (l *Language) Image() string {
	prefix := os.Getenv("WORLDS_IMAGE_PREFIX")
	if prefix == "" {
		prefix = "worlds"
	}
	return prefix + "/" + l.Slug + "-test-runner"
}

// ImageArchitecture is the architecture the language's image was built for, and an error if it hasn't been built.
func (l *Language) ImageArchitecture() (string, error) {
	output, err := exec.Command("docker", "image", "inspect", "--format", "{{.Architecture}}", l.Image()).CombinedOutput()
	reply := strings.TrimSpace(string(output))
	if err != nil {
		if reply == "" {
			reply = err.Error()
		}
		return "", fmt.Errorf("To run %s via Docker, you need its test runner's image, %s, and Docker doesn't have it yet.\n\nBuild it from your clone of the test runner:\n\n  docker build -t %s <path to your %s-test-runner folder>\n\nPlease read \"Run locally or run via Docker\" in the README for more.\n\n(Docker said: %s)", l.Title, l.Image(), l.Image(), l.Slug, reply)
	}
	return reply, nil
}

// runInImage runs the engine inside a container made from the language's test
// runner image, and reads the result that the engine prints there. It copies a
// Linux build of the engine, this catalog and the student's folder into the
// container before it starts.
//
// Nothing is mounted from this machine. Docker Desktop on a Mac sometimes hung
// on a folder it shared with several containers at once, and then no container
// could start until Docker was restarted.
func (c *Catalog) runInImage(project *Project, language *Language, dir string) (*Result, error) {
	architecture, err := language.ImageArchitecture()
	if err != nil {
		return nil, err
	}
	binary, err := linuxEngine(architecture)
	if err != nil {
		return nil, err
	}
	contents, err := c.containerContents(binary, dir)
	if err != nil {
		return nil, err
	}

	settings, err := language.ContainerSettings()
	if err != nil {
		return nil, err
	}
	if settings.Network == "internal" {
		createInternalNetwork()
	}

	// Erlang 27 looks up the container's own name when it starts, unless the name has a dot in it.
	// With no network that lookup takes five seconds on Docker Desktop.
	created, err := docker(nil, "create", "--network", settings.Network, "--memory", settings.MaxMemory, "--hostname", "worlds.invalid", "--entrypoint", containerEngine, language.Image(),
		"run", "-files", containerFiles, "-runner", testRunnerDir, project.Slug, language.Slug, containerInput)
	if err != nil {
		return nil, fmt.Errorf("Docker didn't create a container from %s: %w", language.Image(), err)
	}
	container := strings.TrimSpace(created)
	defer docker(nil, "rm", "--force", container)

	if _, err := docker(contents, "cp", "-", container+":/"); err != nil {
		return nil, fmt.Errorf("Docker didn't copy the files into a container from %s: %w", language.Image(), err)
	}
	output, err := docker(nil, "start", "--attach", container)
	if err != nil {
		return nil, fmt.Errorf("the engine didn't finish in %s: %w", language.Image(), err)
	}
	result := &Result{}
	if err := json.Unmarshal([]byte(output), result); err != nil {
		return nil, fmt.Errorf("the engine in %s printed something other than a result: %w", language.Image(), err)
	}
	return result, nil
}

// docker runs one docker command and returns what it printed to stdout.
func docker(stdin io.Reader, args ...string) (string, error) {
	cmd := exec.Command("docker", args...)
	cmd.Stdin = stdin
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	output, err := cmd.Output()
	if err != nil {
		return "", fmt.Errorf("%s", strings.TrimSpace(stderr.String()))
	}
	return string(output), nil
}

// containerContents is a tar archive of what a container needs, laid out from
// its root: the engine, what Built reads (the languages, the projects and each
// world's script) and the student's folder. The playground's catalog bundles a
// world afresh each time, so the engine in the container gets the world as it
// is now.
func (c *Catalog) containerContents(binary, dir string) (io.Reader, error) {
	var archive bytes.Buffer
	contents := tar.NewWriter(&archive)

	engine, err := os.ReadFile(binary)
	if err != nil {
		return nil, err
	}
	if err := addFile(contents, containerEngine, engine); err != nil {
		return nil, err
	}
	for _, name := range []string{"languages", "projects"} {
		if err := addTree(contents, path.Join(containerFiles, name), c.Files, name); err != nil {
			return nil, err
		}
	}
	for _, world := range c.Worlds() {
		script, err := c.Bundle(world.Slug)
		if err != nil {
			return nil, err
		}
		if err := addFile(contents, path.Join(containerFiles, "dist", "worlds", world.Slug+".js"), []byte(script)); err != nil {
			return nil, err
		}
	}
	if err := addTree(contents, containerInput, os.DirFS(dir), "."); err != nil {
		return nil, err
	}
	return &archive, contents.Close()
}

func addTree(contents *tar.Writer, target string, files fs.FS, root string) error {
	return fs.WalkDir(files, root, func(name string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		inside := path.Join(target, strings.TrimPrefix(name, root))
		if entry.IsDir() {
			return addDir(contents, inside)
		}
		if !entry.Type().IsRegular() {
			return nil
		}
		content, err := fs.ReadFile(files, name)
		if err != nil {
			return err
		}
		return addFile(contents, inside, content)
	})
}

// Some images run as a user other than root, and the runner's script writes
// to the student's folder, so everything is open to every user.
func addDir(contents *tar.Writer, name string) error {
	return contents.WriteHeader(&tar.Header{Typeflag: tar.TypeDir, Name: strings.TrimPrefix(name, "/") + "/", Mode: 0o777})
}

func addFile(contents *tar.Writer, name string, content []byte) error {
	header := &tar.Header{Typeflag: tar.TypeReg, Name: strings.TrimPrefix(name, "/"), Mode: 0o777, Size: int64(len(content))}
	if err := contents.WriteHeader(header); err != nil {
		return err
	}
	_, err := contents.Write(content)
	return err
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
		repo, err := checkout()
		if err != nil {
			return "", err
		}
		// Two checkouts can be at different commits, so each keeps its own build.
		id := sha256.Sum256([]byte(repo))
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
