// Command engine runs a student's code against a project's scenarios.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/exercism/worlds/engine"
)

const usage = `Usage:
  engine list                                 List the projects and languages
  engine new <project> <language> <folder>    Create a folder to solve a project in
  engine test [-json] [-local] [<folder>]     Run the solution in a folder against the project's scenarios
  engine examples [-local] [<language>...]    Run every project's example solution, in every language
                                              or only in the ones named
  engine run <project> <language> <folder>    Run the code in a folder from inside a test runner's container,
                                              and print the result as JSON

test and examples run each language in its test runner's Docker image. With -local they
run it on this machine, through the checkout of its test runner beside the worlds repo.
-runners <folder> names another folder that holds the checkouts.
`

func main() {
	if len(os.Args) < 2 {
		fmt.Print(usage)
		os.Exit(2)
	}
	if os.Args[1] == "run" {
		if err := run(os.Args[2:]); err != nil {
			fail(err)
		}
		return
	}
	catalog, err := engine.Embedded()
	if err != nil {
		fail(err)
	}

	switch os.Args[1] {
	case "list":
		list(catalog)
	case "new":
		err = newFolder(catalog, os.Args[2:])
	case "test":
		err = test(catalog, os.Args[2:])
	case "examples":
		err = examples(catalog, os.Args[2:])
	default:
		fmt.Print(usage)
		os.Exit(2)
	}
	if err != nil {
		fail(err)
	}
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, "engine:", err)
	os.Exit(1)
}

func list(catalog *engine.Catalog) {
	fmt.Println("Projects:")
	for _, project := range catalog.Projects {
		fmt.Printf("  %-22s %s\n", project.Slug, project.Blurb)
	}
	fmt.Println("\nLanguages:")
	for _, language := range catalog.Languages {
		note := ""
		if language.RunsInBrowser() {
			note = " (runs in the browser, so the engine doesn't run it)"
		}
		fmt.Printf("  %-22s %s%s\n", language.Slug, language.Title, note)
	}
}

func newFolder(catalog *engine.Catalog, args []string) error {
	if len(args) != 3 {
		return fmt.Errorf("new needs a project, a language and a folder, for example: new solve-any-maze ruby ./my-maze")
	}
	project, language := catalog.Project(args[0]), catalog.Language(args[1])
	if project == nil || language == nil || language.RunsInBrowser() {
		return fmt.Errorf("unknown project or language. Run `engine list` to see them")
	}
	dir := args[2]
	if _, err := os.Stat(filepath.Join(dir, language.Main)); err == nil {
		return fmt.Errorf("%s already has a %s", dir, language.Main)
	}

	files, err := catalog.Library(project.World, language)
	if err != nil {
		return err
	}
	if files[language.Main], err = catalog.Starter(project, language); err != nil {
		return err
	}
	config, _ := json.MarshalIndent(engine.Folder{Project: project.Slug, Language: language.Slug}, "", "  ")
	files[engine.FolderFile] = string(config) + "\n"
	files["README.md"] = project.Instructions
	if err := engine.WriteFiles(dir, files); err != nil {
		return err
	}
	fmt.Printf("Created %s.\nWrite your solution in %s, then run: engine test %s\n", dir, filepath.Join(dir, language.Main), dir)
	return nil
}

func test(catalog *engine.Catalog, args []string) error {
	flags := flag.NewFlagSet("test", flag.ExitOnError)
	asJSON := flags.Bool("json", false, "print the result as JSON")
	local := localFlags(flags, catalog)
	flags.Parse(args)
	dir := "."
	if flags.NArg() > 0 {
		dir = flags.Arg(0)
	}

	project, language, err := catalog.ReadFolder(dir)
	if err != nil {
		return err
	}
	result, err := runIn(catalog, *local, project, language, dir)
	if err != nil {
		return err
	}
	if *asJSON {
		encoded, _ := json.MarshalIndent(result, "", "  ")
		fmt.Println(string(encoded))
	} else {
		printResult(project, language, result)
	}
	if result.Status != "pass" {
		os.Exit(1)
	}
	return nil
}

// run is how the engine is started inside a test runner's container. It starts
// the student's program through the runner's bin/run-program.sh.
func run(args []string) error {
	flags := flag.NewFlagSet("run", flag.ExitOnError)
	runner := flags.String("runner", "/opt/test-runner", "the folder of the test runner in this container")
	files := flags.String("files", "", "a folder that holds languages/, projects/ and dist/, to use in place of the ones built into the engine")
	flags.Parse(args)
	if flags.NArg() != 3 {
		return fmt.Errorf("run needs a project, a language and a folder")
	}

	catalog, err := engine.Embedded()
	if *files != "" {
		catalog, err = engine.Built(os.DirFS(*files))
	}
	if err != nil {
		return err
	}
	catalog.TestRunner = *runner
	project, language := catalog.Project(flags.Arg(0)), catalog.Language(flags.Arg(1))
	if project == nil || language == nil {
		return fmt.Errorf("unknown project or language")
	}
	result, err := catalog.Run(project, language, flags.Arg(2))
	if err != nil {
		return err
	}
	return json.NewEncoder(os.Stdout).Encode(result)
}

func printResult(project *engine.Project, language *engine.Language, result *engine.Result) {
	fmt.Printf("%s (%s)\n", project.Title, language.Title)
	if result.Output != "" {
		fmt.Printf("\n%s\n\n%s\n", result.Message, result.Output)
		return
	}
	scenarios := map[string]engine.ScenarioResult{}
	for _, scenario := range result.Scenarios {
		scenarios[scenario.Slug] = scenario
	}

	for _, task := range result.Tasks {
		bonus := ""
		if task.Bonus {
			bonus = " (bonus)"
		}
		fmt.Printf("\n%s%s\n", task.Name, bonus)
		for _, slug := range task.Scenarios {
			scenario := scenarios[slug]
			if scenario.Status == "pass" {
				fmt.Printf("  ✓ %s\n", scenario.Name)
				continue
			}
			fmt.Printf("  ✗ %s\n", scenario.Name)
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
	}

	verdict := map[string]string{"pass": "Passed.", "fail": "Not passed yet.", "error": "Your code stopped with an error."}[result.Status]
	fmt.Printf("\n%s\n", verdict)
}

// localFlags adds the flags that choose where a language runs.
func localFlags(flags *flag.FlagSet, catalog *engine.Catalog) *bool {
	flags.StringVar(&catalog.Runners, "runners", "", "the folder that holds the test runners' checkouts, when they aren't beside the worlds repo")
	return flags.Bool("local", false, "run on this machine, through the checkout of the language's test runner, with no Docker")
}

func runIn(catalog *engine.Catalog, local bool, project *engine.Project, language *engine.Language, dir string) (*engine.Result, error) {
	if local {
		return catalog.RunLocally(project, language, dir)
	}
	return catalog.Run(project, language, dir)
}

func examples(catalog *engine.Catalog, args []string) error {
	flags := flag.NewFlagSet("examples", flag.ExitOnError)
	local := localFlags(flags, catalog)
	flags.Parse(args)
	slugs := flags.Args()

	languages := []*engine.Language{}
	for _, language := range catalog.Languages {
		if len(slugs) == 0 && !language.RunsInBrowser() && (!*local || language.RunsLocally()) {
			languages = append(languages, language)
		}
	}
	for _, slug := range slugs {
		language := catalog.Language(slug)
		if language == nil || language.RunsInBrowser() {
			return fmt.Errorf("the engine doesn't run %s. Run `engine list` to see the languages", slug)
		}
		languages = append(languages, language)
	}

	defer engine.RemoveWorkDirs()
	failed := 0
	for _, project := range catalog.Projects {
		for _, language := range languages {
			dir, err := engine.WorkDir(project, language, *local)
			if err != nil {
				return err
			}
			if err := os.WriteFile(filepath.Join(dir, language.Main), []byte(catalog.Example(project, language)), 0o644); err != nil {
				return err
			}
			result, err := runIn(catalog, *local, project, language, dir)
			if err != nil {
				return err
			}
			bonus := true
			for _, task := range result.Tasks {
				bonus = bonus && task.Status == "pass"
			}
			status := result.Status
			if status == "pass" && !bonus {
				status = "bonus task not passed"
			}
			fmt.Printf("%-5s %s in %s\n", status, project.Slug, language.Title)
			if status != "pass" {
				failed++
				printResult(project, language, result)
			}
		}
	}
	if failed > 0 {
		return fmt.Errorf("%d example runs didn't pass", failed)
	}
	return nil
}
