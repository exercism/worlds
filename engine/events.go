package engine

import (
	"encoding/json"
	"strconv"
	"strings"
)

// Everything on the pipe is one line of fields with tabs between them. Inside
// a field, a tab, a new line, a carriage return and a backslash are written
// as \t, \n, \r and \\.
var (
	escaper   = strings.NewReplacer("\\", "\\\\", "\t", "\\t", "\n", "\\n", "\r", "\\r")
	unescaper = strings.NewReplacer("\\\\", "\\", "\\t", "\t", "\\n", "\n", "\\r", "\r")
)

func escape(field string) string   { return escaper.Replace(field) }
func unescape(field string) string { return unescaper.Replace(field) }

func unescapeAll(fields []string) []string {
	out := make([]string, len(fields))
	for i, field := range fields {
		out[i] = unescape(field)
	}
	return out
}

// The fields of an error that are numbers in the record.
var numericErrorFields = map[string]bool{"start_column": true, "end_line": true, "end_column": true}

// recordEvent passes one event from a test runner to the world's script.
// fields[0] is "@" and the event's name.
func recordEvent(script *worldScript, fields []string, features *Features) error {
	name := strings.TrimPrefix(fields[0], "@")
	if isJSONForm(name, fields[1:]) {
		return recordJSONEvent(script, name, fields[1:], features)
	}
	values := unescapeAll(fields[1:])
	// A field that a runner left off the end reads as empty.
	field := func(index int) string {
		if index < len(values) {
			return values[index]
		}
		return ""
	}
	line := func(index int) int {
		number, _ := strconv.Atoi(field(index))
		return number
	}
	record := func(eventType string, line int, data map[string]any) error {
		encoded, err := json.Marshal(data)
		if err != nil {
			return err
		}
		_, err = script.invoke("record", eventType, line, string(encoded))
		return err
	}

	switch name {
	case "launched":
		*features = noFeatures()
		for _, feature := range values {
			group, name, _ := strings.Cut(feature, ".")
			switch group {
			case "tests":
				features.Tests = append(features.Tests, name)
			case "programs":
				features.Programs = append(features.Programs, name)
			}
		}
		return nil
	case "line_started":
		return record("line_started", line(0), map[string]any{})
	case "variable_changed":
		return record("variable_changed", line(0), map[string]any{"name": field(1), "value": field(2)})
	case "stdout_written":
		return record("stdout_written", line(0), map[string]any{"text": field(1)})
	case "error_raised":
		data := map[string]any{"kind": field(0), "message": field(3), "start_line": nil}
		if line(1) > 0 {
			data["start_line"] = line(1)
		}
		if field(2) != "" {
			data["type"] = field(2)
		}
		for index := 4; index+1 < len(values); index += 2 {
			if number, err := strconv.Atoi(values[index+1]); err == nil && numericErrorFields[values[index]] {
				data[values[index]] = number
			} else {
				data[values[index]] = values[index+1]
			}
		}
		return record("error_raised", 0, data)
	case "error_frame_added":
		frame := map[string]any{"line": line(0)}
		if field(1) != "" {
			frame["file"] = field(1)
		}
		if field(2) != "" {
			frame["function"] = field(2)
		}
		return record("error_frame_added", 0, frame)
	case "lines_stopped":
		return record("lines_stopped", line(0), map[string]any{})
	}
	return nil
}

// The runners first sent each event as a JSON object. That form is read until
// every runner has switched to fields.
func isJSONForm(name string, fields []string) bool {
	switch name {
	case "line", "variables", "stdout", "error":
		return true
	case "launched":
		for _, field := range fields {
			if strings.HasPrefix(field, "{") {
				return true
			}
		}
	}
	return false
}

// An event in the earlier form is "@" and its type, then a JSON object. Some
// runners sent a line number between the two, so that is read when it is there.
func recordJSONEvent(script *worldScript, eventType string, fields []string, features *Features) error {
	line, data := 0, "{}"
	for _, field := range fields {
		if strings.HasPrefix(field, "{") {
			data = field
		} else {
			line, _ = strconv.Atoi(field)
		}
	}
	if !json.Valid([]byte(data)) {
		return nil
	}

	if eventType == "launched" {
		var launched struct {
			Features *Features `json:"features"`
		}
		if json.Unmarshal([]byte(data), &launched) == nil && launched.Features != nil {
			*features = *launched.Features
			if features.Tests == nil {
				features.Tests = []string{}
			}
			if features.Programs == nil {
				features.Programs = []string{}
			}
		}
		return nil
	}
	_, err := script.invoke("record", eventType, line, data)
	return err
}
