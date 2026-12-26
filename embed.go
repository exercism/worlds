package projects

import "embed"

//go:embed all:worlds all:languages all:web
var Files embed.FS
