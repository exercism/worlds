package engine

import (
	_ "embed"
	"encoding/json"
	"os/exec"
	"strings"
	"sync"
)

// tools.json is a copy of the tooling invoker's tools.json, from
// https://github.com/exercism/tooling-invoker. Copy it again whenever it changes there.
//
//go:embed tools.json
var toolsJSON []byte

// ContainerSettings are the Docker settings that production's tooling invoker gives a test runner's container.
type ContainerSettings struct {
	Network   string `json:"network"`
	MaxMemory string `json:"max_memory"`
}

var tools = sync.OnceValues(func() (map[string]ContainerSettings, error) {
	settings := map[string]ContainerSettings{}
	return settings, json.Unmarshal(toolsJSON, &settings)
})

// ContainerSettings looks the language's test runner up in tools.json, as the invoker does,
// and fills in the invoker's defaults for anything missing.
func (l *Language) ContainerSettings() (ContainerSettings, error) {
	all, err := tools()
	if err != nil {
		return ContainerSettings{}, err
	}
	settings := all[strings.ReplaceAll(l.Slug, "-", "_")+"_test_runner"]
	if settings.Network == "" {
		settings.Network = "none"
	}
	if settings.MaxMemory == "" {
		settings.MaxMemory = "3GB"
	}
	return settings, nil
}

// The invoker makes the "internal" network when it starts, and ignores the error if it already exists.
// A container on it can reach other containers on it, and nothing outside.
var createInternalNetwork = sync.OnceFunc(func() {
	exec.Command("docker", "network", "create", "--internal", "internal").Run()
})
