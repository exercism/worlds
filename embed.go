package worlds

import "embed"

// dist/ holds each world's rules, bundled for the engine by `go run ./cmd/build`.
//
//go:embed all:dist all:languages all:projects
var Files embed.FS
