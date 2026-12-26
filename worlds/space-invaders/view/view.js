const FIRST_COLUMN = 12;
const COLUMN_WIDTH = 7.5;
const FIRST_ROW = 10;
const ROW_HEIGHT = 11;
const PARTS = [
  ["tl", -10, -10, -180],
  ["tr", 10, -10, 180],
  ["bl", -10, 10, -180],
  ["br", 10, 10, 180]
];

const left = (position) => `${FIRST_COLUMN + position * COLUMN_WIDTH}%`;
const top = (row) => `${FIRST_ROW + row * ROW_HEIGHT}%`;

function element(className, parent) {
  const created = document.createElement("div");
  created.className = className;
  parent.append(created);
  return created;
}

export function create(stage, initial) {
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

  const draw = {
    moved(event) {
      return { duration: 100, animations: [{ target: laser, keyframes: { left: left(event.position) }, duration: 100 }] };
    },
    shot(event) {
      const shot = element("shot", stage);
      shot.style.left = left(event.position);
      const flight = 1000 + (3 - (event.hit ? event.row : 0)) * 150;
      const animations = [
        { target: shot, keyframes: { opacity: 1 }, duration: 1 },
        { target: shot, keyframes: { top: event.hit ? top(event.row) : "-10%" }, duration: flight, easing: "linear" },
        { target: shot, keyframes: { opacity: 0 }, duration: 1, at: flight }
      ];
      if (!event.hit) return { duration: flight, animations };

      aliens[event.row][event.position].forEach((part, index) => {
        const [, x, y, rotate] = PARTS[index];
        animations.push({ target: part, keyframes: { translate: `${x}px ${y}px`, rotate: `${rotate}deg`, opacity: 0 }, duration: 300, at: flight });
      });
      // The laser is free to move again as soon as the shot has left it.
      return { duration: 300, animations };
    }
  };

  return {
    step(step) {
      const event = (step.events || [])[0];
      return event ? draw[event.type](event) : null;
    }
  };
}
