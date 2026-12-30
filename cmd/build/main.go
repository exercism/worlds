// Command build writes the files that are made from others: each world's
// script for the engine and the browser's worker in dist/, and each world's
// library in each language in generated/. With -check it writes nothing and fails if either is out of date.
package main

import (
	"flag"
	"fmt"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"

	"github.com/exercism/worlds/bundler"
	"github.com/exercism/worlds/engine"
)

func main() {
	check := flag.Bool("check", false, "fail if dist/ or generated/ is out of date, and write nothing")
	flag.Parse()

	files, err := built(".")
	if err != nil {
		fail(err)
	}
	if !*check {
		for _, dir := range []string{"dist", "generated"} {
			if err := os.RemoveAll(dir); err != nil {
				fail(err)
			}
		}
		if err := engine.WriteFiles(".", files); err != nil {
			fail(err)
		}
		fmt.Printf("Wrote %d files to dist/ and generated/.\n", len(files))
		return
	}

	stale := []string{}
	for name, content := range files {
		if existing, err := os.ReadFile(filepath.FromSlash(name)); err != nil || string(existing) != content {
			stale = append(stale, name)
		}
	}
	if len(stale) > 0 {
		sort.Strings(stale)
		fail(fmt.Errorf("these files are out of date: %s. Run `go run ./cmd/build`", strings.Join(stale, ", ")))
	}
}

func built(root string) (map[string]string, error) {
	files := map[string]string{}
	worlds, err := bundler.Worlds(root)
	if err != nil {
		return nil, err
	}
	for _, world := range worlds {
		script, err := bundler.Engine(root, world)
		if err != nil {
			return nil, err
		}
		files[path.Join("dist", "worlds", world+".js")] = script
	}

	worker, err := bundler.Worker(root, "playground/worker.ts")
	if err != nil {
		return nil, err
	}
	files[path.Join("dist", "browser", "worker.js")] = worker

	catalog, err := engine.Load(os.DirFS(root), func(world string) (string, error) {
		return files[path.Join("dist", "worlds", world+".js")], nil
	})
	if err != nil {
		return nil, err
	}
	generated, err := catalog.Generated()
	if err != nil {
		return nil, err
	}
	for name, content := range generated {
		files[name] = content
	}
	return files, nil
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, "build:", err)
	os.Exit(1)
}
