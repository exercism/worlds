package main

import (
	"bytes"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"text/template"
)

type templateData struct {
	World     Name
	Functions []Function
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
	return templateData{World: Name(snake(w.Slug)), Functions: w.Functions}
}

func snake(slug string) string {
	out := []byte(slug)
	for i, char := range out {
		if char == '-' {
			out[i] = '_'
		}
	}
	return string(out)
}

// Library returns every file a student's folder gets apart from their own: the
// interop layer, the functions generated from the world's spec, and any project files.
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
		content, err := c.renderFile(path.Join(dir, file.Template), w)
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

func (c *Catalog) Starter(w *World, language *Language) (string, error) {
	return c.renderFile(path.Join("languages", language.Slug, language.Starter), w)
}

func (c *Catalog) renderFile(name string, w *World) (string, error) {
	source, err := fs.ReadFile(c.Files, name)
	if err != nil {
		return "", err
	}
	return render(name, string(source), dataFor(w))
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

// generated returns the contents of the generated/ folder: each world's library
// and starter file in each language.
func (c *Catalog) generated() (map[string]string, error) {
	files := map[string]string{}
	for _, w := range c.Worlds {
		for _, language := range c.Languages {
			library, err := c.Library(w, language)
			if err != nil {
				return nil, err
			}
			starter, err := c.Starter(w, language)
			if err != nil {
				return nil, err
			}
			library[language.Main] = starter
			for name, content := range library {
				files[path.Join("generated", w.Slug, language.Slug, name)] = content
			}
		}
	}
	return files, nil
}

func writeFiles(dir string, files map[string]string) error {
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
