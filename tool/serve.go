package main

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sync"
)

type replay struct {
	World    string  `json:"world"`
	Project  string  `json:"project"`
	Language string  `json:"language"`
	Code     string  `json:"code"`
	Result   *Result `json:"result"`
}

type server struct {
	catalog *Catalog
	replay  *replay
	running sync.Mutex
}

func serve(catalog *Catalog, port int, replay *replay) error {
	s := &server{catalog: catalog, replay: replay}

	web, _ := fs.Sub(catalog.Files, "web")
	mux := http.NewServeMux()
	mux.Handle("/", noCache(http.FileServer(http.FS(web))))
	mux.Handle("/worlds/", noCache(http.HandlerFunc(s.viewFile)))
	mux.HandleFunc("/api/catalog", s.catalogInfo)
	mux.HandleFunc("/api/project", s.projectInfo)
	mux.HandleFunc("/api/run", s.runCode)

	listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		return err
	}
	fmt.Printf("\nOpen http://localhost:%d in a browser. Press Ctrl+C to stop.\n", port)
	return http.Serve(listener, mux)
}

func noCache(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

// Serves worlds/<world>/view/<file> and nothing else under worlds/.
func (s *server) viewFile(w http.ResponseWriter, r *http.Request) {
	worldSlug, file := r.PathValue("world"), ""
	if _, err := fmt.Sscanf(r.URL.Path, "/worlds/%s", &file); err != nil {
		http.NotFound(w, r)
		return
	}
	for _, candidate := range s.catalog.Worlds {
		prefix := candidate.Slug + "/view/"
		if len(file) > len(prefix) && file[:len(prefix)] == prefix {
			worldSlug, file = candidate.Slug, file[len(prefix):]
			view, _ := fs.Sub(s.catalog.Files, "worlds/"+worldSlug+"/view")
			http.ServeFileFS(w, r, view, file)
			return
		}
	}
	http.NotFound(w, r)
}

func (s *server) catalogInfo(w http.ResponseWriter, r *http.Request) {
	type projectInfo struct {
		Slug  string `json:"slug"`
		Title string `json:"title"`
		Blurb string `json:"blurb"`
	}
	type worldInfo struct {
		Slug     string        `json:"slug"`
		Title    string        `json:"title"`
		Projects []projectInfo `json:"projects"`
	}
	type languageInfo struct {
		Slug  string `json:"slug"`
		Title string `json:"title"`
	}
	out := struct {
		Worlds    []worldInfo    `json:"worlds"`
		Languages []languageInfo `json:"languages"`
		Replay    *replay        `json:"replay"`
	}{Replay: s.replay}
	for _, candidate := range s.catalog.Worlds {
		info := worldInfo{Slug: candidate.Slug, Title: candidate.Title}
		for _, project := range candidate.Projects {
			info.Projects = append(info.Projects, projectInfo{Slug: project.Slug, Title: project.Title, Blurb: project.Blurb})
		}
		out.Worlds = append(out.Worlds, info)
	}
	for _, language := range s.catalog.Languages {
		out.Languages = append(out.Languages, languageInfo{Slug: language.Slug, Title: language.Title})
	}
	writeJSON(w, out)
}

func (s *server) projectInfo(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	project, language := s.catalog.Project(query.Get("world"), query.Get("project")), s.catalog.Language(query.Get("language"))
	if project == nil || language == nil {
		http.NotFound(w, r)
		return
	}

	library, err := s.catalog.Library(project.World, language)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	starter, err := s.catalog.Starter(project.World, language)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	type scenarioInfo struct {
		Slug        string `json:"slug"`
		Name        string `json:"name"`
		Description string `json:"description"`
		Initial     any    `json:"initial"`
	}
	scenarios := []scenarioInfo{}
	for _, scenario := range project.Scenarios {
		initial, err := rules[project.World.Slug]().Start(scenario.Setup)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		scenarios = append(scenarios, scenarioInfo{Slug: scenario.Slug, Name: scenario.Name, Description: scenario.Description, Initial: initial})
	}

	libraryFile := s.catalog.LibraryFile(project.World, language)
	writeJSON(w, map[string]any{
		"title":        project.Title,
		"instructions": project.Instructions,
		"main":         language.Main,
		"starter":      starter,
		"example":      s.catalog.Example(project, language),
		"library":      map[string]string{"file": libraryFile, "content": library[libraryFile]},
		"scenarios":    scenarios,
	})
}

func (s *server) runCode(w http.ResponseWriter, r *http.Request) {
	var request struct {
		World    string `json:"world"`
		Project  string `json:"project"`
		Language string `json:"language"`
		Code     string `json:"code"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&request); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	project, language := s.catalog.Project(request.World, request.Project), s.catalog.Language(request.Language)
	if project == nil || language == nil {
		http.NotFound(w, r)
		return
	}

	s.running.Lock()
	defer s.running.Unlock()

	dir, err := workDir(project, language)
	if err == nil {
		err = os.WriteFile(filepath.Join(dir, language.Main), []byte(request.Code), 0o644)
	}
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	result, err := s.catalog.run(project, language, dir)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, result)
}

func writeJSON(w http.ResponseWriter, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(value)
}
