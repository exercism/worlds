// Package server serves the playground from a checkout of the repo. It bundles
// the TypeScript on every request, so an edit to a world shows up on the next
// reload or run.
package server

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/exercism/worlds/bundler"
	"github.com/exercism/worlds/engine"
)

type server struct {
	folder  string
	runners string
	origin  string
	running sync.Mutex
}

// Serve listens on the port. With a folder, the page runs the solution in that
// folder, which was made by `engine new`. A local run looks for each test
// runner's checkout in runners, and beside the repo when runners is empty.
// The API answers the playground's own page and pages from origin, which is
// the website in development.
func Serve(port int, folder, runners, origin string) error {
	if _, err := os.Stat(filepath.Join("worlds", "index.ts")); err != nil {
		return errors.New("run the playground from the root of the repo")
	}
	s := &server{folder: folder, runners: runners, origin: origin}
	if folder != "" {
		if _, _, _, err := s.readFolder(); err != nil {
			return err
		}
	}

	mux := http.NewServeMux()
	mux.Handle("/", noCache(http.FileServer(http.Dir("playground"))))
	mux.HandleFunc("/app.js", script(func() (string, error) { return bundler.Browser(".", "playground/app.ts") }))
	mux.HandleFunc("/worker.js", script(func() (string, error) { return bundler.Worker(".", "playground/worker.ts") }))
	mux.Handle("/worlds/", noCache(http.HandlerFunc(worldFile)))
	mux.Handle("/api/catalog", s.allowOrigin(s.catalogInfo))
	mux.Handle("/api/project", s.allowOrigin(s.projectFiles))
	mux.Handle("/api/run", s.allowOrigin(s.runCode))
	mux.Handle("/api/run-folder", s.allowOrigin(s.runFolder))

	listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		return err
	}
	fmt.Printf("\nOpen http://localhost:%d in a browser. Press Ctrl+C to stop.\n", port)
	return http.Serve(listener, mux)
}

// The catalog is read afresh each time, with each world's script bundled from its TypeScript.
func catalog() (*engine.Catalog, error) {
	return engine.Load(os.DirFS("."), func(world string) (string, error) { return bundler.Engine(".", world) })
}

// Refuse a request from any other site's page, because a run executes code on
// this machine. Let the website in development call the API from its own page.
func (s *server) allowOrigin(next http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" && origin != "http://"+r.Host && origin != s.origin {
			http.Error(w, "The playground only answers its own page and "+s.origin+". Start it with -origin to allow another.", http.StatusForbidden)
			return
		}
		if origin == s.origin {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			w.Header().Set("Vary", "Origin")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	})
}

func noCache(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

func script(bundle func() (string, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		code, err := bundle()
		if err != nil {
			message, _ := json.Marshal("The TypeScript didn't build.\n\n" + err.Error())
			code = fmt.Sprintf("const failed = %s;\nconsole.error(failed);\nif (typeof document !== \"undefined\") document.body.innerHTML = \"<pre class='build-error'></pre>\", document.querySelector(\"pre\").textContent = failed;\n", message)
		}
		fmt.Fprint(w, code)
	}
}

// Serves a world's stylesheet and images, and nothing else under worlds/.
func worldFile(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/worlds/")
	parts := strings.SplitN(name, "/", 2)
	if len(parts) != 2 || strings.Contains(name, "..") || !(parts[1] == "animator.css" || strings.HasPrefix(parts[1], "images/")) {
		http.NotFound(w, r)
		return
	}
	http.ServeFile(w, r, filepath.Join("worlds", filepath.FromSlash(name)))
}

func (s *server) catalogInfo(w http.ResponseWriter, r *http.Request) {
	catalog, err := catalog()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	type languageInfo struct {
		Slug  string `json:"slug"`
		Title string `json:"title"`
		Main  string `json:"main"`
		Host  string `json:"host"`
		// Local says that the page offers a run on this machine as well as one via Docker.
		Local  bool          `json:"local"`
		Editor engine.Editor `json:"editor"`
	}
	out := struct {
		Projects  []*engine.Project `json:"projects"`
		Languages []languageInfo    `json:"languages"`
		Folder    map[string]string `json:"folder"`
	}{Projects: catalog.Projects}
	for _, language := range catalog.Languages {
		host := "engine"
		if language.RunsInBrowser() {
			host = "browser"
		}
		out.Languages = append(out.Languages, languageInfo{Slug: language.Slug, Title: language.Title, Main: language.Main, Host: host, Local: language.RunsLocally(), Editor: language.Editor})
	}
	if s.folder != "" {
		project, language, code, err := s.readFolder()
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		out.Folder = map[string]string{"path": s.folder, "project": project.Slug, "language": language.Slug, "code": code}
	}
	writeJSON(w, out)
}

func (s *server) projectFiles(w http.ResponseWriter, r *http.Request) {
	catalog, err := catalog()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	project, language := catalog.Project(r.URL.Query().Get("project")), catalog.Language(r.URL.Query().Get("language"))
	if project == nil || language == nil {
		http.NotFound(w, r)
		return
	}
	library, err := catalog.Library(project.World, language)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	starter, err := catalog.Starter(project, language)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	libraryFile := catalog.LibraryFile(project.World, language)
	writeJSON(w, map[string]any{
		"starter": starter,
		"example": catalog.Example(project, language),
		"library": map[string]string{"file": libraryFile, "content": library[libraryFile]},
	})
}

func (s *server) runCode(w http.ResponseWriter, r *http.Request) {
	var request struct {
		Project  string `json:"project"`
		Language string `json:"language"`
		Code     string `json:"code"`
		Local    bool   `json:"local"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&request); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	catalog, err := catalog()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	project, language := catalog.Project(request.Project), catalog.Language(request.Language)
	if project == nil || language == nil {
		http.NotFound(w, r)
		return
	}

	s.running.Lock()
	defer s.running.Unlock()

	dir, err := engine.WorkDir(project, language, request.Local)
	if err == nil {
		err = os.WriteFile(filepath.Join(dir, language.Main), []byte(request.Code), 0o644)
	}
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	result, err := s.run(catalog, project, language, dir, request.Local)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, result)
}

func (s *server) run(catalog *engine.Catalog, project *engine.Project, language *engine.Language, dir string, local bool) (*engine.Result, error) {
	if local {
		catalog.Runners = s.runners
		return catalog.RunLocally(project, language, dir)
	}
	return catalog.Run(project, language, dir)
}

func (s *server) runFolder(w http.ResponseWriter, r *http.Request) {
	var request struct {
		Local bool `json:"local"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<10)).Decode(&request); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	s.running.Lock()
	defer s.running.Unlock()

	catalog, err := catalog()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	project, language, err := catalog.ReadFolder(s.folder)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	code, _ := os.ReadFile(filepath.Join(s.folder, language.Main))
	result, err := s.run(catalog, project, language, s.folder, request.Local)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, map[string]any{"code": string(code), "result": result})
}

func (s *server) readFolder() (*engine.Project, *engine.Language, string, error) {
	catalog, err := catalog()
	if err != nil {
		return nil, nil, "", err
	}
	project, language, err := catalog.ReadFolder(s.folder)
	if err != nil {
		return nil, nil, "", err
	}
	code, err := os.ReadFile(filepath.Join(s.folder, language.Main))
	return project, language, string(code), err
}

func writeJSON(w http.ResponseWriter, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(value)
}
