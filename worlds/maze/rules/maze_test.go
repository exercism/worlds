package maze

import "testing"

const scenario = `{"grid": [[2, 0, 1], [1, 0, 4], [1, 3, 1]], "row": 0, "col": 0, "direction": "right"}`

func newMaze(t *testing.T) *Maze {
	m := &Maze{}
	if _, err := m.Start([]byte(scenario)); err != nil {
		t.Fatal(err)
	}
	return m
}

func TestReachingTheTargetEndsTheRun(t *testing.T) {
	m := newMaze(t)
	m.Call("move", nil)
	m.Call("turn_right", nil)
	m.Call("move", nil)
	outcome := m.Call("move", nil)

	if !outcome.Done || outcome.Error != nil {
		t.Fatalf("expected the run to be done, got %+v", outcome)
	}
	if passed, _ := m.Check(); !passed {
		t.Fatal("expected the check to pass")
	}
}

func TestWalkingIntoAWallFails(t *testing.T) {
	m := newMaze(t)
	m.Call("move", nil)
	outcome := m.Call("move", nil)

	if outcome.Error == nil || outcome.Error.Code != "hit_wall" {
		t.Fatalf("expected hit_wall, got %+v", outcome)
	}
	if m.Row != 0 || m.Col != 1 {
		t.Fatalf("expected the character to stay at 0,1, got %d,%d", m.Row, m.Col)
	}
}

func TestWalkingOffTheEdgeFails(t *testing.T) {
	m := newMaze(t)
	m.Call("turn_left", nil)

	if outcome := m.Call("move", nil); outcome.Error == nil || outcome.Error.Code != "fell_off_edge" {
		t.Fatalf("expected fell_off_edge, got %+v", outcome)
	}
}

func TestLooking(t *testing.T) {
	m := newMaze(t)
	m.Call("move", nil)

	for name, expected := range map[string]string{"can_move": "false", "can_turn_left": "false", "can_turn_right": "true"} {
		if outcome := m.Call(name, nil); outcome.Result != expected {
			t.Errorf("%s: expected %s, got %s", name, expected, outcome.Result)
		}
	}
}

func TestStoppingShortFailsTheCheck(t *testing.T) {
	m := newMaze(t)
	m.Call("move", nil)

	if passed, _ := m.Check(); passed {
		t.Fatal("expected the check to fail")
	}
}
