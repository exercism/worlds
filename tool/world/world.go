package world

import "encoding/json"

type Event map[string]any

type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type Outcome struct {
	Result string
	Events []Event
	Error  *Error
	Done   bool
}

type World interface {
	// Start sets the starting state from a scenario and returns what the view needs to draw it.
	Start(scenario json.RawMessage) (initial any, err error)
	Call(name string, args []string) Outcome
	// Check runs once the student's program has ended without an error.
	Check() (passed bool, message string)
}

func Fail(code, message string) Outcome {
	return Outcome{Error: &Error{Code: code, Message: message}}
}

func Bool(value bool) string {
	if value {
		return "true"
	}
	return "false"
}
