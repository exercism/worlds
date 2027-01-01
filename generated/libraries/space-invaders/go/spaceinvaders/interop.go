package spaceinvaders

import (
	"bufio"
	"fmt"
	"os"
	"runtime"
	"strings"
)

var interopCalls *os.File
var interopReplies *bufio.Reader

func init() {
	interopCalls, _ = os.OpenFile(os.Getenv("INTEROP_CALLS"), os.O_WRONLY, 0)
	replies, _ := os.Open(os.Getenv("INTEROP_REPLIES"))
	interopReplies = bufio.NewReader(replies)
	execInterop("program_started")
}

func execInterop(name string, args ...any) string {
	// Two frames up is the student's code: it called the generated function, which called this.
	_, _, line, _ := runtime.Caller(2)
	fields := []string{name, fmt.Sprint(line)}
	for _, arg := range args {
		fields = append(fields, fieldEscaper.Replace(fmt.Sprint(arg)))
	}
	fmt.Fprintln(interopCalls, strings.Join(fields, "\t"))

	reply, _ := interopReplies.ReadString('\n')
	status, value, _ := strings.Cut(strings.TrimRight(reply, "\n"), "\t")
	if status == "done" {
		os.Exit(0)
	}
	if status != "ok" {
		os.Exit(1)
	}
	return fieldUnescaper.Replace(value)
}

// A field can't hold a tab or the end of a line, so both sides write them as \t, \n and \r.
var fieldEscaper = strings.NewReplacer("\\", `\\`, "\t", `\t`, "\n", `\n`, "\r", `\r`)
var fieldUnescaper = strings.NewReplacer(`\\`, "\\", `\t`, "\t", `\n`, "\n", `\r`, "\r")
