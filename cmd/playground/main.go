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
	runners := flag.String("runners", "", "the folder that holds the test runners' checkouts for \"Run locally\", when they aren't beside this repo")
	origin := flag.String("origin", "http://local.exercism.io:3020", "a page that may call the playground's API, such as the website in development")
	flag.Parse()

	if err := server.Serve(*port, *folder, *runners, *origin); err != nil {
		fmt.Fprintln(os.Stderr, "playground:", err)
		os.Exit(1)
	}
}
