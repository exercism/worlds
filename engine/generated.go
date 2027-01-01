package engine

import (
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// The build writes every file the engine gives a student into generated/, so the engine renders nothing.

func libraryDir(w *World, language *Language) string {
	return path.Join("generated", "libraries", w.Slug, language.Slug)
}

// Library returns every file a student's folder gets apart from their own: the
// interop layer, the functions generated from the world, and any other files the language needs.
func (c *Catalog) Library(w *World, language *Language) (map[string]string, error) {
	files := map[string]string{}
	dir := libraryDir(w, language)
	err := fs.WalkDir(c.Files, dir, func(name string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		content, err := fs.ReadFile(c.Files, name)
		files[strings.TrimPrefix(name, dir+"/")] = string(content)
		return err
	})
	return files, err
}

// Starter is the file a student starts from: the language's opening lines,
// then the project's stub, which is a list of calls.
func (c *Catalog) Starter(project *Project, language *Language) (string, error) {
	content, err := fs.ReadFile(c.Files, path.Join("generated", "starters", project.Slug, language.Slug, language.Main))
	return string(content), err
}

func WriteFiles(dir string, files map[string]string) error {
	for name, content := range files {
		target := filepath.Join(dir, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(target, []byte(content), 0o644); err != nil {
			return err
		}
	}
	return nil
}
