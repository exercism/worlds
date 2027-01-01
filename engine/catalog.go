// Package engine hosts a world for one run of a student's code: it creates the
// pipes, starts and stops the student's program, runs the world's rules inside
// itself, and writes the record of the run.
package engine

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"path"
	"regexp"
	"sort"
)

type Arg struct {
	Name string `json:"name"`
	Type string `json:"type"`
}

type Function struct {
	Name        string `json:"name"`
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
		if w.Functions[i].Name == name {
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
	DockerOnly bool     `json:"docker_only,omitempty"`
	Build      []string `json:"build"`
	Run        []string `json:"run"`
	// ErrorLine is a regular expression for a form of error message that the
	// engine's general forms don't cover. Its first group is the line number.
	ErrorLine string `json:"error_line,omitempty"`
	errorLine *regexp.Regexp
}

func (l *Language) RunsInBrowser() bool { return l.Host == "browser" }

type Catalog struct {
	// Files holds a checkout of the repo after a build: languages/, projects/,
	// each world's script in dist/worlds/, and generated/.
	Files fs.FS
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

// files.zip holds every file the engine reads, as npm run build wrote them, so
// that one engine file carries everything for its commit of the repo.
//
//go:embed files.zip
var builtInFiles []byte

// Open reads the catalog from a folder laid out as the repo is after a build.
// With no folder, it reads the files built into the engine.
func Open(folder string) (*Catalog, error) {
	if folder != "" {
		return Load(os.DirFS(folder))
	}
	files, err := zip.NewReader(bytes.NewReader(builtInFiles), int64(len(builtInFiles)))
	if err != nil {
		return nil, fmt.Errorf("the engine's built-in files are unreadable: %w", err)
	}
	return Load(files)
}

// Load reads a catalog from files laid out as the repo is after a build.
func Load(files fs.FS) (*Catalog, error) {
	catalog := &Catalog{Files: files, worlds: map[string]*World{}}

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
	bundle, err := fs.ReadFile(c.Files, worldScriptPath(slug))
	if err != nil {
		return nil, fmt.Errorf("the %s world has no script: %w", slug, err)
	}
	return loadWorld(slug, string(bundle))
}

func worldScriptPath(slug string) string { return path.Join("dist", "worlds", slug+".js") }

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
