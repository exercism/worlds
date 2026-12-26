// Command playground serves a page that runs and plays every project in every
// language. It stands in for the website's editor page.
package main

import (
	"flag"
	"fmt"
	"os"

	"github.com/exercism/worlds/playground/server"
)

func main() {
	port := flag.Int("port", 4400, "the port to listen on")
	folder := flag.String("folder", "", "a folder made by `engine new`, to run and play its solution")
	flag.Parse()

	if err := server.Serve(*port, *folder); err != nil {
		fmt.Fprintln(os.Stderr, "playground:", err)
		os.Exit(1)
	}
}
