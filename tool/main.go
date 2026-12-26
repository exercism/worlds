package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

const projectFile = ".exercism-project.json"

const usage = `Usage:
  exercism-project serve [-port 4400]                 Open the playground for every project and language
  exercism-project list                               List the projects and languages
  exercism-project new <world>/<project> <language> <folder>
                                                      Create a folder to solve a project in
  exercism-project test [-open] [-json] [<folder>]    Run the solution in a folder against the project's scenarios
  exercism-project generate [-check]                  Write the generated/ folder of this repo
  exercism-project examples                           Run every project's example solution in every language
`

func main() {
	if len(os.Args) < 2 {
		fmt.Print(usage)
		os.Exit(2)
	}
	catalog, err := loadCatalog()
	if err != nil {
		fail(err)
	}

	args := os.Args[2:]
	switch os.Args[1] {
	case "serve":
		flags := flag.NewFlagSet("serve", flag.ExitOnError)
		port := flags.Int("port", 4400, "the port to listen on")
		flags.Parse(args)
		err = serve(catalog, *port, nil)
	case "list":
		list(catalog)
	case "new":
		err = newFolder(catalog, args)
	case "test":
		err = test(catalog, args)
	case "generate":
		flags := flag.NewFlagSet("generate", flag.ExitOnError)
		check := flags.Bool("check", false, "fail if generated/ is out of date, and write nothing")
		flags.Parse(args)
		err = generate(catalog, *check)
	case "examples":
		err = examples(catalog)
	default:
		fmt.Print(usage)
		os.Exit(2)
	}
	if err != nil {
		fail(err)
	}
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, "exercism-project:", err)
	os.Exit(1)
}

func list(catalog *Catalog) {
	fmt.Println("Projects:")
	for _, w := range catalog.Worlds {
		for _, project := range w.Projects {
			fmt.Printf("  %-34s %s\n", w.Slug+"/"+project.Slug, project.Blurb)
		}
	}
	fmt.Println("\nLanguages:")
	for _, language := range catalog.Languages {
		fmt.Printf("  %-34s %s\n", language.Slug, language.Title)
	}
}

type folderConfig struct {
	World    string `json:"world"`
	Project  string `json:"project"`
	Language string `json:"language"`
}

func newFolder(catalog *Catalog, args []string) error {
	if len(args) != 3 {
		return fmt.Errorf("new needs a project, a language and a folder, for example: new maze/solve-any ruby ./my-maze")
	}
	worldSlug, projectSlug, _ := strings.Cut(args[0], "/")
	project, language := catalog.Project(worldSlug, projectSlug), catalog.Language(args[1])
	if project == nil || language == nil {
		return fmt.Errorf("unknown project or language. Run `exercism-project list` to see them")
	}
	dir := args[2]
	if _, err := os.Stat(filepath.Join(dir, language.Main)); err == nil {
		return fmt.Errorf("%s already has a %s", dir, language.Main)
	}

	files, err := catalog.Library(project.World, language)
	if err != nil {
		return err
	}
	if files[language.Main], err = catalog.Starter(project.World, language); err != nil {
		return err
	}
	config, _ := json.MarshalIndent(folderConfig{World: worldSlug, Project: projectSlug, Language: language.Slug}, "", "  ")
	files[projectFile] = string(config) + "\n"
	files["README.md"] = project.Instructions
	if err := writeFiles(dir, files); err != nil {
		return err
	}
	fmt.Printf("Created %s.\nWrite your solution in %s, then run: exercism-project test -open %s\n", dir, filepath.Join(dir, language.Main), dir)
	return nil
}

func test(catalog *Catalog, args []string) error {
	flags := flag.NewFlagSet("test", flag.ExitOnError)
	open := flags.Bool("open", false, "play the run in the browser afterwards")
	asJSON := flags.Bool("json", false, "print the result as JSON")
	port := flags.Int("port", 4401, "the port for -open")
	flags.Parse(args)
	dir := "."
	if flags.NArg() > 0 {
		dir = flags.Arg(0)
	}

	content, err := os.ReadFile(filepath.Join(dir, projectFile))
	if err != nil {
		return fmt.Errorf("%s isn't a project folder (it has no %s). Create one with `exercism-project new`", dir, projectFile)
	}
	var config folderConfig
	if err := json.Unmarshal(content, &config); err != nil {
		return err
	}
	project, language := catalog.Project(config.World, config.Project), catalog.Language(config.Language)
	if project == nil || language == nil {
		return fmt.Errorf("%s names a project or language that this tool doesn't have", projectFile)
	}

	result, err := catalog.run(project, language, dir)
	if err != nil {
		return err
	}
	if *asJSON {
		encoded, _ := json.MarshalIndent(result, "", "  ")
		fmt.Println(string(encoded))
	} else {
		printResult(project, language, result)
	}

	if *open {
		code, _ := os.ReadFile(filepath.Join(dir, language.Main))
		return serve(catalog, *port, &replay{World: config.World, Project: config.Project, Language: config.Language, Code: string(code), Result: result})
	}
	if result.Status != "pass" {
		os.Exit(1)
	}
	return nil
}

func printResult(project *Project, language *Language, result *Result) {
	fmt.Printf("%s (%s)\n\n", project.Title, language.Title)
	if result.Output != "" {
		fmt.Printf("%s\n\n%s\n", result.Message, result.Output)
		return
	}
	passed := 0
	for _, scenario := range result.Scenarios {
		mark := "✗"
		if scenario.Status == "pass" {
			mark = "✓"
			passed++
		}
		fmt.Printf("  %s %s\n", mark, scenario.Name)
		if scenario.Status == "pass" {
			continue
		}
		if scenario.Line > 0 {
			fmt.Printf("      %s line %d: %s\n", language.Main, scenario.Line, scenario.Message)
		} else {
			fmt.Printf("      %s\n", scenario.Message)
		}
		if scenario.Status == "error" && strings.TrimSpace(scenario.Stderr) != "" {
			for _, line := range strings.Split(strings.TrimSpace(scenario.Stderr), "\n") {
				fmt.Printf("      | %s\n", line)
			}
		}
	}
	fmt.Printf("\n%d of %d scenarios passed.\n", passed, len(result.Scenarios))
}

func generate(catalog *Catalog, check bool) error {
	files, err := catalog.generated()
	if err != nil {
		return err
	}
	if !check {
		if err := os.RemoveAll("generated"); err != nil {
			return err
		}
		return writeFiles(".", files)
	}

	stale := []string{}
	for name, content := range files {
		if existing, err := os.ReadFile(filepath.FromSlash(name)); err != nil || string(existing) != content {
			stale = append(stale, name)
		}
	}
	if len(stale) > 0 {
		return fmt.Errorf("generated/ is out of date (%s). Run `go run ./tool generate`", strings.Join(stale, ", "))
	}
	return nil
}

func examples(catalog *Catalog) error {
	failed := 0
	for _, w := range catalog.Worlds {
		for _, project := range w.Projects {
			for _, language := range catalog.Languages {
				dir, err := workDir(project, language)
				if err != nil {
					return err
				}
				if err := os.WriteFile(filepath.Join(dir, language.Main), []byte(catalog.Example(project, language)), 0o644); err != nil {
					return err
				}
				result, err := catalog.run(project, language, dir)
				if err != nil {
					return err
				}
				fmt.Printf("%-5s %s/%s in %s\n", result.Status, w.Slug, project.Slug, language.Title)
				if result.Status != "pass" {
					failed++
					printResult(project, language, result)
				}
			}
		}
	}
	if failed > 0 {
		return fmt.Errorf("%d example runs didn't pass", failed)
	}
	return nil
}
