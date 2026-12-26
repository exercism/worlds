package spaceinvaders

import "testing"

func start(t *testing.T, scenario string) *SpaceInvaders {
	s := &SpaceInvaders{}
	if _, err := s.Start([]byte(scenario)); err != nil {
		t.Fatal(err)
	}
	return s
}

const stacked = `{"aliens": [[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]], "position": 0}`

func TestShootingEveryAlienEndsTheRun(t *testing.T) {
	s := start(t, stacked)

	if first := s.Call("shoot", nil); first.Events[0]["row"] != 1 {
		t.Fatalf("expected the first shot to hit the lowest alien, got %+v", first.Events)
	}
	s.Call("shoot", nil)
	s.Call("move_right", nil)
	outcome := s.Call("shoot", nil)

	if !outcome.Done {
		t.Fatalf("expected the run to be done, got %+v", outcome)
	}
	if passed, _ := s.Check(); !passed {
		t.Fatal("expected the check to pass")
	}
}

func TestMissingFails(t *testing.T) {
	s := start(t, stacked)
	s.Call("move_right", nil)
	s.Call("move_right", nil)

	if outcome := s.Call("shoot", nil); outcome.Error == nil || outcome.Error.Code != "missed_shot" {
		t.Fatalf("expected missed_shot, got %+v", outcome)
	}
}

func TestMovingOffEitherEdgeFails(t *testing.T) {
	s := start(t, stacked)
	if outcome := s.Call("move_left", nil); outcome.Error == nil || outcome.Error.Code != "moved_off_edge" {
		t.Fatalf("expected moved_off_edge, got %+v", outcome)
	}

	for i := 0; i < 10; i++ {
		s.Call("move_right", nil)
	}
	if outcome := s.Call("move_right", nil); outcome.Error == nil || outcome.Error.Code != "moved_off_edge" {
		t.Fatalf("expected moved_off_edge, got %+v", outcome)
	}
}

func TestIsAlienAbove(t *testing.T) {
	s := start(t, stacked)
	if outcome := s.Call("is_alien_above", nil); outcome.Result != "true" {
		t.Fatalf("expected true, got %s", outcome.Result)
	}
	s.Call("move_right", nil)
	s.Call("move_right", nil)
	if outcome := s.Call("is_alien_above", nil); outcome.Result != "false" {
		t.Fatalf("expected false, got %s", outcome.Result)
	}
}

func TestShootingTwiceWithoutMovingOverheats(t *testing.T) {
	s := start(t, `{"aliens": [[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], "position": 0, "overheats": true}`)
	s.Call("shoot", nil)

	if outcome := s.Call("shoot", nil); outcome.Error == nil || outcome.Error.Code != "laser_overheated" {
		t.Fatalf("expected laser_overheated, got %+v", outcome)
	}
}
