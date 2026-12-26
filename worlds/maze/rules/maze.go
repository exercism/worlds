package maze

import (
	"encoding/json"
	"errors"

	"github.com/exercism/projects/tool/world"
)

const (
	empty = iota
	wall
	start
	target
	fire
	poop
)

var directions = []string{"up", "right", "down", "left"}
var steps = map[string][2]int{"up": {-1, 0}, "right": {0, 1}, "down": {1, 0}, "left": {0, -1}}

var blockers = map[int]world.Outcome{
	wall: world.Fail("hit_wall", "Ouch - you walked into a wall!"),
	fire: world.Fail("walked_into_fire", "Ouch! You walked into the fire!"),
	poop: world.Fail("walked_into_poop", "Ewww! You walked into the poop! 💩💩💩"),
}

type Maze struct {
	Grid      [][]int `json:"grid"`
	Row       int     `json:"row"`
	Col       int     `json:"col"`
	Direction string  `json:"direction"`
}

func New() world.World { return &Maze{} }

func (m *Maze) Start(scenario json.RawMessage) (any, error) {
	if err := json.Unmarshal(scenario, m); err != nil {
		return nil, err
	}
	if len(m.Grid) == 0 || steps[m.Direction] == [2]int{} {
		return nil, errors.New("a maze scenario needs a grid and a direction")
	}
	initial := *m
	return initial, nil
}

func (m *Maze) Call(name string, args []string) world.Outcome {
	switch name {
	case "move":
		return m.move()
	case "turn_left":
		return m.turn(3, -90)
	case "turn_right":
		return m.turn(1, 90)
	case "can_move":
		return m.canMove(0)
	case "can_turn_left":
		return m.canMove(3)
	case "can_turn_right":
		return m.canMove(1)
	}
	return world.Fail("unknown_function", "The maze has no function called "+name+".")
}

func (m *Maze) Check() (bool, string) {
	if m.Grid[m.Row][m.Col] == target {
		return true, "You reached the end of the maze."
	}
	return false, "You didn't reach the end of the maze."
}

func (m *Maze) move() world.Outcome {
	row, col, blocked := m.ahead(m.Direction)
	if blocked != nil {
		blocked.Events = []world.Event{{"type": "bumped", "direction": m.Direction}}
		return *blocked
	}
	m.Row, m.Col = row, col
	return world.Outcome{
		Events: []world.Event{{"type": "moved", "row": row, "col": col}},
		Done:   m.Grid[row][col] == target,
	}
}

func (m *Maze) turn(by int, degrees int) world.Outcome {
	m.Direction = m.rotated(by)
	return world.Outcome{Events: []world.Event{{"type": "turned", "degrees": degrees, "direction": m.Direction}}}
}

func (m *Maze) canMove(by int) world.Outcome {
	_, _, blocked := m.ahead(m.rotated(by))
	return world.Outcome{Result: world.Bool(blocked == nil)}
}

func (m *Maze) ahead(direction string) (row int, col int, blocked *world.Outcome) {
	row = m.Row + steps[direction][0]
	col = m.Col + steps[direction][1]
	if row < 0 || col < 0 || row >= len(m.Grid) || col >= len(m.Grid[0]) {
		outcome := world.Fail("fell_off_edge", "Oh no - you tried to fall off the edge of the maze!")
		return row, col, &outcome
	}
	if outcome, ok := blockers[m.Grid[row][col]]; ok {
		return row, col, &outcome
	}
	return row, col, nil
}

func (m *Maze) rotated(by int) string {
	for i, direction := range directions {
		if direction == m.Direction {
			return directions[(i+by)%4]
		}
	}
	return m.Direction
}
