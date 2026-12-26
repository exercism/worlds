package engine

import (
	"bytes"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
	"text/template"
)

type templateData struct {
	World     Name
	Functions []Function
	// Stub is the calls a project puts in the starter file.
	Stub []Function
}

func (d templateData) HasNumberReturn() bool {
	for _, function := range d.Functions {
		if function.Returns == "number" {
			return true
		}
	}
	return false
}

func dataFor(w *World) templateData {
	return templateData{World: Name(strings.ReplaceAll(w.Slug, "-", "_")), Functions: w.Functions}
}

// Library returns every file a student's folder gets apart from their own: the
// interop layer, the functions generated from the world, and any project files.
func (c *Catalog) Library(w *World, language *Language) (map[string]string, error) {
	files := map[string]string{}
	dir := path.Join("languages", language.Slug)

	static, _ := fs.ReadDir(c.Files, path.Join(dir, "files"))
	for _, entry := range static {
		content, err := fs.ReadFile(c.Files, path.Join(dir, "files", entry.Name()))
		if err != nil {
			return nil, err
		}
		files[entry.Name()] = string(content)
	}

	for _, file := range append([]TemplateFile{language.Library}, language.Extra...) {
		name, err := render(file.File, file.File, dataFor(w))
		if err != nil {
			return nil, err
		}
		content, err := c.renderFile(path.Join(dir, file.Template), dataFor(w))
		if err != nil {
			return nil, err
		}
		files[name] = content
	}
	return files, nil
}

func (c *Catalog) LibraryFile(w *World, language *Language) string {
	name, _ := render(language.Library.File, language.Library.File, dataFor(w))
	return name
}

// Starter is the file a student starts from: the language's opening lines,
// then the project's stub, which is a list of calls.
func (c *Catalog) Starter(project *Project, language *Language) (string, error) {
	data := dataFor(project.World)
	for _, name := range project.Stub {
		if function := project.World.Function(name); function != nil {
			data.Stub = append(data.Stub, *function)
		}
	}
	return c.renderFile(path.Join("languages", language.Slug, language.Starter), data)
}

func (c *Catalog) renderFile(name string, data templateData) (string, error) {
	source, err := fs.ReadFile(c.Files, name)
	if err != nil {
		return "", err
	}
	return render(name, string(source), data)
}

func render(name, source string, data templateData) (string, error) {
	parsed, err := template.New(name).Parse(source)
	if err != nil {
		return "", err
	}
	var out bytes.Buffer
	if err := parsed.Execute(&out, data); err != nil {
		return "", err
	}
	return out.String(), nil
}

// Generated returns the contents of the generated/ folder: each world's library in each language.
func (c *Catalog) Generated() (map[string]string, error) {
	files := map[string]string{}
	for _, w := range c.Worlds() {
		for _, language := range c.Languages {
			library, err := c.Library(w, language)
			if err != nil {
				return nil, err
			}
			for name, content := range library {
				files[path.Join("generated", w.Slug, language.Slug, name)] = content
			}
		}
	}
	return files, nil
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
