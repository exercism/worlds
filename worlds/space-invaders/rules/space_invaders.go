package spaceinvaders

import (
	"encoding/json"
	"errors"

	"github.com/exercism/projects/tool/world"
)

const lastPosition = 10

type SpaceInvaders struct {
	Aliens    [][]int `json:"aliens"`
	Position  int     `json:"position"`
	Overheats bool    `json:"overheats"`

	justShot bool
}

func New() world.World { return &SpaceInvaders{} }

func (s *SpaceInvaders) Start(scenario json.RawMessage) (any, error) {
	if err := json.Unmarshal(scenario, s); err != nil {
		return nil, err
	}
	if len(s.Aliens) == 0 {
		return nil, errors.New("a space invaders scenario needs rows of aliens")
	}
	for _, row := range s.Aliens {
		if len(row) != lastPosition+1 {
			return nil, errors.New("each row of aliens needs 11 columns")
		}
	}
	aliens := make([][]int, len(s.Aliens))
	for i, row := range s.Aliens {
		aliens[i] = append([]int{}, row...)
	}
	return map[string]any{"aliens": aliens, "position": s.Position}, nil
}

func (s *SpaceInvaders) Call(name string, args []string) world.Outcome {
	switch name {
	case "move_left":
		return s.move(-1)
	case "move_right":
		return s.move(1)
	case "shoot":
		return s.shoot()
	case "is_alien_above":
		return world.Outcome{Result: world.Bool(s.targetRow() >= 0)}
	}
	return world.Fail("unknown_function", "Space Invaders has no function called "+name+".")
}

func (s *SpaceInvaders) Check() (bool, string) {
	if s.allShot() {
		return true, "You shot down all the aliens."
	}
	return false, "You didn't shoot down all the aliens."
}

func (s *SpaceInvaders) move(by int) world.Outcome {
	position := s.Position + by
	if position < 0 || position > lastPosition {
		return world.Fail("moved_off_edge", "Oh no, you tried to move off the edge!")
	}
	s.Position = position
	s.justShot = false
	return world.Outcome{Events: []world.Event{{"type": "moved", "position": position}}}
}

func (s *SpaceInvaders) shoot() world.Outcome {
	if s.Overheats && s.justShot {
		return world.Fail("laser_overheated", "Oh no! Your laser cannon overheated from shooting too fast! You need to move before you can shoot a second time.")
	}
	s.justShot = true

	row := s.targetRow()
	if row < 0 {
		outcome := world.Fail("missed_shot", "Oh no, you missed. Wasting ammo is not allowed!")
		outcome.Events = []world.Event{{"type": "shot", "position": s.Position, "hit": false}}
		return outcome
	}
	s.Aliens[row][s.Position] = 0
	return world.Outcome{
		Events: []world.Event{{"type": "shot", "position": s.Position, "hit": true, "row": row}},
		Done:   s.allShot(),
	}
}

// The lowest alien in the laser's column is the one a shot hits.
func (s *SpaceInvaders) targetRow() int {
	for row := len(s.Aliens) - 1; row >= 0; row-- {
		if s.Aliens[row][s.Position] != 0 {
			return row
		}
	}
	return -1
}

func (s *SpaceInvaders) allShot() bool {
	for _, row := range s.Aliens {
		for _, alien := range row {
			if alien != 0 {
				return false
			}
		}
	}
	return true
}
