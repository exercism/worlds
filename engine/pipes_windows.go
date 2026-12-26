//go:build windows

package engine

import (
	"errors"
	"os"
	"os/exec"
)

type pipes struct {
	Calls   string
	Replies string
	calls   *os.File
	replies *os.File
}

func openPipes() (*pipes, error) {
	return nil, errors.New("project runs don't work on Windows yet")
}

func (p *pipes) Close() {}

func ownProcessGroup(cmd *exec.Cmd) {}

func stopProcessGroup(cmd *exec.Cmd) { killProcessGroup(cmd) }

func killProcessGroup(cmd *exec.Cmd) {
	if cmd.Process != nil {
		cmd.Process.Kill()
	}
}
