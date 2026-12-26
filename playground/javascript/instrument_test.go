package javascript_test

import (
	"flag"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/dop251/goja"
	"github.com/exercism/worlds/bundler"
)

var update = flag.Bool("update", false, "rewrite the traces in testdata/traces.txt from what the code does now")

const tracesFile = "testdata/traces.txt"

var secondsALine = regexp.MustCompile(`\((\d+) seconds a line\)`)

// The page rewrites a student's JavaScript so that it reports its lines. This
// runs each program in testdata/traces.txt through that rewriting, inside the
// engine's JavaScript, and compares the lines, variables, calls, prints and
// errors with the ones written under the program.
//
// A trace has one event to a line. A line of code is its number, a + for each
// function that is running, then the variables it changed.
func TestTraces(t *testing.T) {
	trace := tracer(t)

	content, err := os.ReadFile(tracesFile)
	if err != nil {
		t.Fatal(err)
	}
	rewritten := ""
	for _, section := range strings.Split(strings.TrimPrefix(string(content), "=== "), "\n=== ") {
		name, rest, _ := strings.Cut(section, "\n")
		code, want, _ := strings.Cut(rest, "\n---\n")
		seconds := 0
		if match := secondsALine.FindStringSubmatch(name); match != nil {
			seconds, _ = strconv.Atoi(match[1])
		}

		got := strings.TrimSpace(trace(code, seconds))
		if got != strings.TrimSpace(want) && !*update {
			t.Errorf("%s\n\nwanted:\n%s\n\ngot:\n%s", name, strings.TrimSpace(want), got)
		}
		rewritten += "=== " + name + "\n" + code + "\n---\n" + got + "\n"
	}
	if *update {
		if err := os.WriteFile(tracesFile, []byte(rewritten), 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

// A run stops reporting lines after ten thousand, and carries on.
func TestLineLimit(t *testing.T) {
	trace := tracer(t)
	events := strings.Split(trace("for (let i = 0; i < 20000; i++) {}\nconsole.log('after');", 0), "\n")
	if len(events) != 10002 || events[10000] != "lines_stopped" || events[10001] != "print after" {
		t.Errorf("got %d events, ending %q", len(events), events[len(events)-2:])
	}
}

// Returns a function that runs a program and gives its trace. seconds is how
// far the clock moves with each line, and a run is stopped after ten seconds.
func tracer(t *testing.T) func(code string, seconds int) string {
	bundle, err := bundler.Script("../..", "playground/javascript/testing.ts", "Testing")
	if err != nil {
		t.Fatal(err)
	}
	vm := goja.New()
	if _, err := vm.RunScript("testing.js", bundle); err != nil {
		t.Fatal(err)
	}
	trace, _ := goja.AssertFunction(vm.Get("Testing").ToObject(vm).Get("trace"))
	return func(code string, seconds int) string {
		value, err := trace(goja.Undefined(), vm.ToValue(code), vm.ToValue(seconds))
		if err != nil {
			t.Fatal(err)
		}
		return value.String()
	}
}
