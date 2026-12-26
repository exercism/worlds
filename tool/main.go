// Command tool is the old name for the playground. `go run ./tool serve` does
// what `go run ./cmd/playground` does.
package main

import (
	"fmt"
	"os"

	"github.com/exercism/worlds/playground/server"
)

func main() {
	if err := server.Serve(4400, ""); err != nil {
		fmt.Fprintln(os.Stderr, "playground:", err)
		os.Exit(1)
	}
}
