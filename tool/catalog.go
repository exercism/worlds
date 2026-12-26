package main

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"path"
	"strings"

	projects "github.com/exercism/projects"
	"github.com/exercism/projects/tool/world"
	maze "github.com/exercism/projects/worlds/maze/rules"
	spaceinvaders "github.com/exercism/projects/worlds/space-invaders/rules"
)

var rules = map[string]func() world.World{
	"maze":           maze.New,
	"space-invaders": spaceinvaders.New,
}

var languageOrder = []string{"ruby", "go", "bash", "csharp", "fsharp"}

// Name is a snake_case name from a spec.
type Name string

func (n Name) Camel() string {
	parts := strings.Split(string(n), "_")
	for i := 1; i < len(parts); i++ {
		parts[i] = capitalise(parts[i])
	}
	return strings.Join(parts, "")
}

func (n Name) Pascal() string { return capitalise(n.Camel()) }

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

type World struct {
	Slug      string
	Title     string `json:"title"`
	Blurb     string `json:"blurb"`
	Functions []Function
	Projects  []*Project
}

type Project struct {
	World        *World `json:"-"`
	Slug         string
	Title        string   `json:"title"`
	Blurb        string   `json:"blurb"`
	Functions    []string `json:"functions"`
	ScenarioList []string `json:"scenarios"`
	Scenarios    []Scenario
	Instructions string
}

type Scenario struct {
	Slug        string
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Setup       json.RawMessage `json:"setup"`
}

type TemplateFile struct {
	Template string `json:"template"`
	File     string `json:"file"`
}

type Language struct {
	Slug    string
	Title   string         `json:"title"`
	Main    string         `json:"main"`
	Build   []string       `json:"build"`
	Run     []string       `json:"run"`
	Library TemplateFile   `json:"library"`
	Starter string         `json:"starter"`
	Extra   []TemplateFile `json:"extra"`
}

type Catalog struct {
	Files     fs.FS
	Worlds    []*World
	Languages []*Language
}

// When the tool runs from a checkout of this repo, it reads the checkout, so an
// edit to a view or a scenario shows up without a rebuild.
func sourceFiles() fs.FS {
	if content, err := os.ReadFile("go.mod"); err == nil && strings.HasPrefix(string(content), "module github.com/exercism/projects\n") {
		return os.DirFS(".")
	}
	return projects.Files
}

func loadCatalog() (*Catalog, error) {
	catalog := &Catalog{Files: sourceFiles()}

	for _, slug := range sortedKeys(rules) {
		w := &World{Slug: slug}
		if err := catalog.readJSON(path.Join("worlds", slug, "world.json"), w); err != nil {
			return nil, err
		}
		var spec struct {
			Functions []Function `json:"functions"`
		}
		if err := catalog.readJSON(path.Join("worlds", slug, "spec.json"), &spec); err != nil {
			return nil, err
		}
		w.Functions = spec.Functions

		entries, err := fs.ReadDir(catalog.Files, path.Join("worlds", slug, "projects"))
		if err != nil {
			return nil, err
		}
		for _, entry := range entries {
			project, err := catalog.loadProject(w, entry.Name())
			if err != nil {
				return nil, err
			}
			w.Projects = append(w.Projects, project)
		}
		catalog.Worlds = append(catalog.Worlds, w)
	}

	for _, slug := range languageOrder {
		language := &Language{Slug: slug}
		if err := catalog.readJSON(path.Join("languages", slug, "config.json"), language); err != nil {
			return nil, err
		}
		catalog.Languages = append(catalog.Languages, language)
	}
	return catalog, nil
}

func (c *Catalog) loadProject(w *World, slug string) (*Project, error) {
	dir := path.Join("worlds", w.Slug, "projects", slug)
	project := &Project{World: w, Slug: slug}
	if err := c.readJSON(path.Join(dir, "config.json"), project); err != nil {
		return nil, err
	}
	instructions, err := fs.ReadFile(c.Files, path.Join(dir, "instructions.md"))
	if err != nil {
		return nil, err
	}
	project.Instructions = string(instructions)

	for _, scenarioSlug := range project.ScenarioList {
		scenario := Scenario{Slug: scenarioSlug}
		if err := c.readJSON(path.Join(dir, "scenarios", scenarioSlug+".json"), &scenario); err != nil {
			return nil, err
		}
		project.Scenarios = append(project.Scenarios, scenario)
	}
	return project, nil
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

func (c *Catalog) World(slug string) *World {
	for _, w := range c.Worlds {
		if w.Slug == slug {
			return w
		}
	}
	return nil
}

func (c *Catalog) Project(worldSlug, projectSlug string) *Project {
	if w := c.World(worldSlug); w != nil {
		for _, project := range w.Projects {
			if project.Slug == projectSlug {
				return project
			}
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
	content, _ := fs.ReadFile(c.Files, path.Join("worlds", project.World.Slug, "projects", project.Slug, ".meta", "examples", language.Slug, language.Main))
	return string(content)
}

func (p *Project) Offers(function string) bool {
	for _, name := range p.Functions {
		if name == function {
			return true
		}
	}
	return false
}

func sortedKeys[V any](m map[string]V) []string {
	keys := make([]string, 0, len(m))
	for key := range m {
		keys = append(keys, key)
	}
	for i := range keys {
		for j := i + 1; j < len(keys); j++ {
			if keys[j] < keys[i] {
				keys[i], keys[j] = keys[j], keys[i]
			}
		}
	}
	return keys
}
