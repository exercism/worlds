// Package bundler turns the repo's TypeScript into JavaScript with esbuild.
package bundler

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/evanw/esbuild/pkg/api"
)

// Worlds lists the worlds in a checkout of the repo.
func Worlds(root string) ([]string, error) {
	matches, err := filepath.Glob(filepath.Join(root, "worlds", "*", "index.ts"))
	if err != nil {
		return nil, err
	}
	slugs := []string{}
	for _, match := range matches {
		slugs = append(slugs, filepath.Base(filepath.Dir(match)))
	}
	sort.Strings(slugs)
	return slugs, nil
}

// Engine bundles one world's rules and scenarios, with the shared session
// code, into a script that defines Bundle.engine. The engine's JavaScript is
// older than a browser's, so newer syntax is compiled down.
func Engine(root, world string) (string, error) {
	entry := fmt.Sprintf("import { bind } from \"./core/engine\";\nimport { world } from \"./worlds/%s\";\nexport const engine = bind(world);\n", world)
	return build(api.BuildOptions{
		Stdin:      &api.StdinOptions{Contents: entry, ResolveDir: root, Loader: api.LoaderTS, Sourcefile: "engine-" + world + ".ts"},
		Format:     api.FormatIIFE,
		GlobalName: "Bundle",
		Target:     api.ES2017,
		Charset:    api.CharsetUTF8,
	})
}

// Browser bundles a page's script, with everything it imports, as a module.
func Browser(root, entry string) (string, error) {
	return build(api.BuildOptions{
		EntryPoints: []string{filepath.Join(root, entry)},
		Format:      api.FormatESModule,
		Target:      api.ES2022,
		Sourcemap:   api.SourceMapInline,
		Charset:     api.CharsetUTF8,
	})
}

// Worker bundles a web worker's script. It is a plain script and not a module,
// so that it can load the student's code with importScripts.
func Worker(root, entry string) (string, error) {
	return build(api.BuildOptions{
		EntryPoints: []string{filepath.Join(root, entry)},
		Format:      api.FormatIIFE,
		Target:      api.ES2022,
		Charset:     api.CharsetUTF8,
	})
}

// Script bundles a file for the engine's JavaScript, as a script that defines
// a global with the file's exports. The tests use it to run browser code without a browser.
func Script(root, entry, global string) (string, error) {
	return build(api.BuildOptions{
		EntryPoints: []string{filepath.Join(root, entry)},
		Format:      api.FormatIIFE,
		GlobalName:  global,
		Target:      api.ES2017,
		Charset:     api.CharsetUTF8,
	})
}

func build(options api.BuildOptions) (string, error) {
	options.Bundle = true
	options.Write = false
	options.LogLevel = api.LogLevelSilent
	if options.Outfile == "" {
		options.Outfile = filepath.Join(os.TempDir(), "bundle.js")
	}

	result := api.Build(options)
	if len(result.Errors) > 0 {
		messages := api.FormatMessages(result.Errors, api.FormatMessagesOptions{Kind: api.ErrorMessage})
		return "", errors.New(strings.TrimSpace(strings.Join(messages, "\n")))
	}
	return string(result.OutputFiles[0].Contents), nil
}
