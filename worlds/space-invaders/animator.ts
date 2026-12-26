import type { Animation, CreateAnimator, Drawn } from "../../core/animator";
import type { WorldEvent } from "../../core/world";

const FIRST_COLUMN = 12;
const COLUMN_WIDTH = 7.5;
const FIRST_ROW = 10;
const ROW_HEIGHT = 11;
const PARTS: [string, number, number, number][] = [
  ["tl", -10, -10, -180],
  ["tr", 10, -10, 180],
  ["bl", -10, 10, -180],
  ["br", 10, 10, 180]
];

const left = (position: number) => `${FIRST_COLUMN + position * COLUMN_WIDTH}%`;
const top = (row: number) => `${FIRST_ROW + row * ROW_HEIGHT}%`;

function element(className: string, parent: Element): HTMLElement {
  const created = document.createElement("div");
  created.className = className;
  parent.append(created);
  return created;
}

export const createAnimator: CreateAnimator<{ aliens: number[][]; position: number }> = (stage, initial) => {
  stage.classList.add("world-space-invaders");

  const aliens = initial.aliens.map((row, rowIndex) =>
    row.map((type, col) => {
      if (type === 0) return null;
      const alien = element("alien", stage);
      alien.style.left = left(col);
      alien.style.top = top(rowIndex);
      return PARTS.map(([name]) => element(name, alien));
    })
  );

  const laser = element("laser", stage);
  laser.style.left = left(initial.position);

  const draw: Record<string, (event: WorldEvent) => Drawn> = {
    moved(event) {
      const keyframes = { left: left(event.position as number) };
      return { duration: 100, animations: [{ target: laser, keyframes, duration: 100 }] };
    },
    shot(event) {
      const position = event.position as number;
      const row = event.hit ? (event.row as number) : 0;
      const shot = element("shot", stage);
      shot.style.left = left(position);
      const flight = 1000 + (3 - row) * 150;
      const animations: Animation[] = [
        { target: shot, keyframes: { opacity: 1 }, duration: 1 },
        { target: shot, keyframes: { top: event.hit ? top(row) : "-10%" }, duration: flight, easing: "linear" },
        { target: shot, keyframes: { opacity: 0 }, duration: 1, at: flight }
      ];
      if (!event.hit) return { duration: flight, animations };

      aliens[row][position]!.forEach((part, index) => {
        const [, x, y, rotate] = PARTS[index];
        const keyframes = { translate: `${x}px ${y}px`, rotate: `${rotate}deg`, opacity: 0 };
        animations.push({ target: part, keyframes, duration: 300, at: flight });
      });
      // The laser is free to move again as soon as the shot has left it.
      return { duration: 300, animations };
    }
  };

  return {
    step(call) {
      const event = (call.events || [])[0];
      return event ? draw[event.type](event) : null;
    }
  };
};
