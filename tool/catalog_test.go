package main

import (
	"os"
	"testing"
)

func catalogFromRepo(t *testing.T) *Catalog {
	t.Chdir("..")
	catalog, err := loadCatalog()
	if err != nil {
		t.Fatal(err)
	}
	return catalog
}

func TestEveryScenarioStarts(t *testing.T) {
	catalog := catalogFromRepo(t)
	for _, w := range catalog.Worlds {
		for _, project := range w.Projects {
			if len(project.Scenarios) == 0 {
				t.Errorf("%s/%s has no scenarios", w.Slug, project.Slug)
			}
			for _, scenario := range project.Scenarios {
				if _, err := rules[w.Slug]().Start(scenario.Setup); err != nil {
					t.Errorf("%s/%s/%s: %v", w.Slug, project.Slug, scenario.Slug, err)
				}
			}
		}
	}
}

func TestEveryProjectOffersFunctionsFromItsWorld(t *testing.T) {
	catalog := catalogFromRepo(t)
	for _, w := range catalog.Worlds {
		known := map[string]bool{}
		for _, function := range w.Functions {
			known[string(function.Name)] = true
		}
		for _, project := range w.Projects {
			for _, name := range project.Functions {
				if !known[name] {
					t.Errorf("%s/%s offers %s, which isn't in the world's spec", w.Slug, project.Slug, name)
				}
			}
		}
	}
}

func TestEveryProjectHasAnExampleInEveryLanguage(t *testing.T) {
	catalog := catalogFromRepo(t)
	for _, w := range catalog.Worlds {
		for _, project := range w.Projects {
			for _, language := range catalog.Languages {
				if catalog.Example(project, language) == "" {
					t.Errorf("%s/%s has no example in %s", w.Slug, project.Slug, language.Slug)
				}
			}
		}
	}
}

func TestGeneratedFolderIsUpToDate(t *testing.T) {
	catalog := catalogFromRepo(t)
	files, err := catalog.generated()
	if err != nil {
		t.Fatal(err)
	}
	for name, content := range files {
		if existing, err := os.ReadFile(name); err != nil || string(existing) != content {
			t.Errorf("%s is out of date. Run `go run ./tool generate`", name)
		}
	}
}
