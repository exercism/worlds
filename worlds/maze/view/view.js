const ROTATIONS = { up: 0, right: 90, down: 180, left: 270 };
const OFFSETS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const CELLS = { 1: "wall", 2: "begin", 3: "target", 4: "fire", 5: "poop" };

export function create(stage, initial) {
  const rows = initial.grid.length;
  const cols = initial.grid[0].length;
  stage.classList.add("world-maze");
  stage.style.setProperty("--rows", rows);
  stage.style.setProperty("--cols", cols);

  const cells = document.createElement("div");
  cells.className = "cells";
  for (const row of initial.grid) {
    for (const value of row) {
      const cell = document.createElement("div");
      cell.className = `cell ${CELLS[value] || ""}`;
      cells.append(cell);
    }
  }

  const left = (col) => `${((col + 0.5) * 100) / cols}%`;
  const top = (row) => `${((row + 0.5) * 100) / rows}%`;

  const character = document.createElement("div");
  character.className = "character";
  let rotation = ROTATIONS[initial.direction];
  character.style.left = left(initial.col);
  character.style.top = top(initial.row);
  character.style.rotate = `${rotation}deg`;
  stage.append(cells, character);

  const draw = {
    moved(event) {
      return { duration: 200, animations: [{ target: character, keyframes: { left: left(event.col), top: top(event.row) }, duration: 200 }] };
    },
    turned(event) {
      rotation += event.degrees;
      return { duration: 150, animations: [{ target: character, keyframes: { rotate: `${rotation}deg` }, duration: 150 }] };
    },
    bumped(event) {
      const [x, y] = OFFSETS[event.direction];
      const nudge = `${x * 35}% ${y * 35}%`;
      return {
        duration: 450,
        animations: [
          { target: character, keyframes: [{ translate: "0 0" }, { translate: nudge }, { translate: "0 0" }], duration: 300 },
          { target: character, keyframes: { backgroundColor: "#ff9aa5", borderColor: "#d43b4f" }, duration: 150, at: 100 }
        ]
      };
    }
  };

  return {
    step(step) {
      const event = (step.events || [])[0];
      return event ? draw[event.type](event) : null;
    }
  };
}
