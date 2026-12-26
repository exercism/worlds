import type { CreateAnimator, Drawn } from "../../core/animator";
import type { WorldEvent } from "../../core/world";
import { FIRE, POOP, START, TARGET, WALL, type Direction, type MazeSetup } from "./rules";

const ROTATIONS: Record<Direction, number> = { up: 0, right: 90, down: 180, left: 270 };
const OFFSETS: Record<Direction, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const CELLS: Record<number, string> = { [WALL]: "wall", [START]: "begin", [TARGET]: "target", [FIRE]: "fire", [POOP]: "poop" };

export const createAnimator: CreateAnimator<MazeSetup> = (stage, initial) => {
  const rows = initial.grid.length;
  const cols = initial.grid[0].length;
  stage.classList.add("world-maze");
  stage.style.setProperty("--rows", String(rows));
  stage.style.setProperty("--cols", String(cols));

  const cells = document.createElement("div");
  cells.className = "cells";
  for (const row of initial.grid) {
    for (const value of row) {
      const cell = document.createElement("div");
      cell.className = `cell ${CELLS[value] || ""}`;
      cells.append(cell);
    }
  }

  const left = (col: number) => `${((col + 0.5) * 100) / cols}%`;
  const top = (row: number) => `${((row + 0.5) * 100) / rows}%`;

  const character = document.createElement("div");
  character.className = "character";
  let rotation = ROTATIONS[initial.direction];
  character.style.left = left(initial.col);
  character.style.top = top(initial.row);
  character.style.rotate = `${rotation}deg`;
  stage.append(cells, character);

  const draw: Record<string, (event: WorldEvent) => Drawn> = {
    moved(event) {
      const keyframes = { left: left(event.col as number), top: top(event.row as number) };
      return { duration: 200, animations: [{ target: character, keyframes, duration: 200 }] };
    },
    turned(event) {
      rotation += event.degrees as number;
      return { duration: 150, animations: [{ target: character, keyframes: { rotate: `${rotation}deg` }, duration: 150 }] };
    },
    bumped(event) {
      const [x, y] = OFFSETS[event.direction as Direction];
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
};
