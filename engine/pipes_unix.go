//go:build !windows

package engine

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
)

type pipes struct {
	dir     string
	Calls   string
	Replies string
	calls   *os.File
	replies *os.File
}

// The tool opens both pipes for reading and writing, so neither open waits for
// the student's program, and a program that never opens them can't leave the tool stuck.
func openPipes() (*pipes, error) {
	dir, err := os.MkdirTemp("", "exercism-project-")
	if err != nil {
		return nil, err
	}
	p := &pipes{dir: dir, Calls: filepath.Join(dir, "calls"), Replies: filepath.Join(dir, "replies")}
	for _, name := range []string{p.Calls, p.Replies} {
		if err := syscall.Mkfifo(name, 0o600); err != nil {
			return nil, err
		}
	}
	if p.calls, err = os.OpenFile(p.Calls, os.O_RDWR, 0); err != nil {
		return nil, err
	}
	if p.replies, err = os.OpenFile(p.Replies, os.O_RDWR, 0); err != nil {
		return nil, err
	}
	return p, nil
}

func (p *pipes) Close() {
	p.calls.Close()
	p.replies.Close()
	os.RemoveAll(p.dir)
}

func ownProcessGroup(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
}

func stopProcessGroup(cmd *exec.Cmd) {
	if cmd.Process != nil {
		syscall.Kill(-cmd.Process.Pid, syscall.SIGTERM)
	}
}

func killProcessGroup(cmd *exec.Cmd) {
	if cmd.Process != nil {
		syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
	}
}
