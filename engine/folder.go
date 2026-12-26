package engine

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

// FolderFile marks a folder that holds a student's solution to a project.
const FolderFile = ".exercism-project.json"

type Folder struct {
	Project  string `json:"project"`
	Language string `json:"language"`
}

func (c *Catalog) ReadFolder(dir string) (*Project, *Language, error) {
	content, err := os.ReadFile(filepath.Join(dir, FolderFile))
	if err != nil {
		return nil, nil, fmt.Errorf("%s isn't a project folder (it has no %s). Create one with `engine new`", dir, FolderFile)
	}
	var folder Folder
	if err := json.Unmarshal(content, &folder); err != nil {
		return nil, nil, err
	}
	project, language := c.Project(folder.Project), c.Language(folder.Language)
	if project == nil || language == nil {
		return nil, nil, fmt.Errorf("%s names a project or language that this engine doesn't have", FolderFile)
	}
	return project, language, nil
}
