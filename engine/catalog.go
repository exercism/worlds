// Package engine hosts a world for one run of a student's code: it creates the
// pipes, starts and stops the student's program, runs the world's rules inside
// itself, and writes the record of the run.
package engine

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"regexp"
	"sort"
	"strings"

	worlds "github.com/exercism/worlds"
)

// Name is a snake_case name from a world's functions.
type Name string

func (n Name) Camel() string {
	parts := strings.Split(string(n), "_")
	for i := 1; i < len(parts); i++ {
		parts[i] = capitalise(parts[i])
	}
	return strings.Join(parts, "")
}

func (n Name) Pascal() string { return capitalise(n.Camel()) }

func (n Name) Kebab() string { return strings.ReplaceAll(string(n), "_", "-") }

// UpperKebab is for languages that write names as COBOL does, such as TURN-LEFT.
func (n Name) UpperKebab() string { return strings.ToUpper(n.Kebab()) }

// UpperSnake is for languages that write a class's name in capitals, such as SPACE_INVADERS in Sather.
func (n Name) UpperSnake() string { return strings.ToUpper(string(n)) }

// Flat is for languages that write a package's name as one lowercase word, such as spaceinvaders in Go.
func (n Name) Flat() string { return strings.ReplaceAll(string(n), "_", "") }

// Predicate drops a leading "is_", for languages that mark a boolean function another way.
func (n Name) Predicate() Name { return Name(strings.TrimPrefix(string(n), "is_")) }

func capitalise(text string) string {
	if text == "" {
		return text
	}
	return strings.ToUpper(text[:1]) + text[1:]
}

type Arg struct {
	Name Name   `json:"name"`
	Type string `json:"type"`
}

type Function struct {
	Name        Name   `json:"name"`
	Args        []Arg  `json:"args"`
	Returns     string `json:"returns"`
	Description string `json:"description"`
}

type Scenario struct {
	Slug        string          `json:"slug"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Initial     json.RawMessage `json:"initial"`
}

// World is what a world's script says about itself.
type World struct {
	Slug      string     `json:"slug"`
	Title     string     `json:"title"`
	Blurb     string     `json:"blurb"`
	Functions []Function `json:"functions"`
	Scenarios []Scenario `json:"scenarios"`
}

func (w *World) Function(name string) *Function {
	for i := range w.Functions {
		if string(w.Functions[i].Name) == name {
			return &w.Functions[i]
		}
	}
	return nil
}

type Task struct {
	Slug      string   `json:"slug"`
	Name      string   `json:"name"`
	Bonus     bool     `json:"bonus,omitempty"`
	Scenarios []string `json:"scenarios"`
}

type Project struct {
	Slug      string   `json:"slug"`
	WorldSlug string   `json:"world"`
	Title     string   `json:"title"`
	Blurb     string   `json:"blurb"`
	Functions []string `json:"functions"`
	Stub      []string `json:"stub"`
	Tasks     []Task   `json:"tasks"`
	// Tick is how long one executed line takes in the player, in milliseconds, when a project sets it.
	Tick         int    `json:"tick,omitempty"`
	Instructions string `json:"instructions"`
	World        *World `json:"-"`
}

func (p *Project) ScenarioSlugs() []string {
	slugs := []string{}
	for _, task := range p.Tasks {
		slugs = append(slugs, task.Scenarios...)
	}
	return slugs
}

type TemplateFile struct {
	Template string `json:"template"`
	File     string `json:"file"`
}

type Language struct {
	Slug  string `json:"slug"`
	Title string `json:"title"`
	Main  string `json:"main"`
	// Host says what runs the language: "engine" (the default), or "browser"
	// for a language that the website runs in the page.
	Host string `json:"host"`
	// TestRunner says that the language's test runner has bin/run-program.sh,
	// so the engine starts a program through it and needs no Build or Run.
	TestRunner bool `json:"test_runner"`
	// DockerOnly says that the test runner's scripts depend on files that
	// exist only in its image, so the language has no run on the machine itself.
	DockerOnly bool           `json:"docker_only,omitempty"`
	Build      []string       `json:"build"`
	Run        []string       `json:"run"`
	Library    TemplateFile   `json:"library"`
	Starter    string         `json:"starter"`
	Extra      []TemplateFile `json:"extra"`
	Editor     Editor         `json:"editor"`
	// ErrorLine is a regular expression for a form of error message that the
	// engine's general forms don't cover. Its first group is the line number.
	ErrorLine string `json:"error_line,omitempty"`
	errorLine *regexp.Regexp
}

// Editor is what the playground's editor needs to know about a language.
type Editor struct {
	// Keywords are separated by spaces.
	Keywords string `json:"keywords"`
	// Comment starts a comment that runs to the end of the line.
	Comment string `json:"comment"`
	// Indent is what the Tab key types. It is two spaces when a language leaves it out.
	Indent string `json:"indent,omitempty"`
}

func (l *Language) RunsInBrowser() bool { return l.Host == "browser" }

type Catalog struct {
	// Files holds languages/ and projects/.
	Files fs.FS
	// Bundle returns a world's script.
	Bundle func(world string) (string, error)
	// TestRunner is the folder of the test runner that the engine sits inside,
	// such as /opt/test-runner. It is empty on a developer's machine.
	TestRunner string
	// Runners is the folder that holds a checkout of each language's test
	// runner, for a run on a developer's machine with no container. When it is
	// empty, the checkouts are beside the worlds repo.
	Runners   string
	Projects  []*Project
	Languages []*Language
	worlds    map[string]*World
}

// Embedded is the catalog built into the engine.
func Embedded() (*Catalog, error) { return Built(worlds.Files) }

// Built is a catalog read from files that hold each world's script in dist/, as the repo does after a build.
func Built(files fs.FS) (*Catalog, error) {
	return Load(files, func(world string) (string, error) {
		script, err := fs.ReadFile(files, path.Join("dist", "worlds", world+".js"))
		return string(script), err
	})
}

func Load(files fs.FS, bundle func(world string) (string, error)) (*Catalog, error) {
	catalog := &Catalog{Files: files, Bundle: bundle, worlds: map[string]*World{}}

	entries, err := fs.ReadDir(files, "projects")
	if err != nil {
		return nil, err
	}
	for _, entry := range entries {
		project := &Project{Slug: entry.Name()}
		if err := catalog.readJSON(path.Join("projects", project.Slug, "config.json"), project); err != nil {
			return nil, err
		}
		instructions, err := fs.ReadFile(files, path.Join("projects", project.Slug, "instructions.md"))
		if err != nil {
			return nil, err
		}
		project.Instructions = string(instructions)
		if project.World, err = catalog.World(project.WorldSlug); err != nil {
			return nil, err
		}
		catalog.Projects = append(catalog.Projects, project)
	}
	// Projects are listed by world, and within a world by how much they ask for.
	sort.SliceStable(catalog.Projects, func(i, j int) bool {
		a, b := catalog.Projects[i], catalog.Projects[j]
		if a.WorldSlug != b.WorldSlug {
			return a.WorldSlug < b.WorldSlug
		}
		return len(a.Functions) < len(b.Functions)
	})

	// Every folder in languages/ is a language, so adding one changes no list.
	languages, err := fs.ReadDir(files, "languages")
	if err != nil {
		return nil, err
	}
	for _, entry := range languages {
		if !entry.IsDir() {
			continue
		}
		language := &Language{Slug: entry.Name()}
		if err := catalog.readJSON(path.Join("languages", language.Slug, "config.json"), language); err != nil {
			return nil, err
		}
		if language.ErrorLine != "" {
			language.errorLine, err = regexp.Compile(language.ErrorLine)
			if err != nil {
				return nil, fmt.Errorf("languages/%s/config.json: error_line: %w", language.Slug, err)
			}
			if language.errorLine.NumSubexp() < 1 {
				return nil, fmt.Errorf("languages/%s/config.json: error_line needs a group around the line number", language.Slug)
			}
		}
		catalog.Languages = append(catalog.Languages, language)
	}
	return catalog, nil
}

func (c *Catalog) World(slug string) (*World, error) {
	if known, ok := c.worlds[slug]; ok {
		return known, nil
	}
	script, err := c.script(slug)
	if err != nil {
		return nil, err
	}
	described := &World{}
	if err := script.invokeInto(described, "describe"); err != nil {
		return nil, err
	}
	c.worlds[slug] = described
	return described, nil
}

func (c *Catalog) Worlds() []*World {
	worlds := []*World{}
	for _, project := range c.Projects {
		if len(worlds) == 0 || worlds[len(worlds)-1] != project.World {
			worlds = append(worlds, project.World)
		}
	}
	return worlds
}

func (c *Catalog) script(slug string) (*worldScript, error) {
	bundle, err := c.Bundle(slug)
	if err != nil {
		return nil, fmt.Errorf("the %s world has no script: %w", slug, err)
	}
	return loadWorld(slug, bundle)
}

func (c *Catalog) readJSON(name string, into any) error {
	content, err := fs.ReadFile(c.Files, name)
	if err != nil {
		return err
	}
	if err := json.Unmarshal(content, into); err != nil {
		return fmt.Errorf("%s: %w", name, err)
	}
	return nil
}

func (c *Catalog) Project(slug string) *Project {
	for _, project := range c.Projects {
		if project.Slug == slug {
			return project
		}
	}
	return nil
}

func (c *Catalog) Language(slug string) *Language {
	for _, language := range c.Languages {
		if language.Slug == slug {
			return language
		}
	}
	return nil
}

func (c *Catalog) Example(project *Project, language *Language) string {
	content, _ := fs.ReadFile(c.Files, path.Join("projects", project.Slug, ".meta", "examples", language.Slug, language.Main))
	return string(content)
}
