import type { Scenario } from "../../../core/world";
import type { SpaceInvaders, SpaceInvadersSetup } from "../rules";
import { shotEveryAlien } from "./checks";

export const oneRow: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "one-row",
  name: "One row",
  description: "Shoot down all four aliens.",
  setup: {
    aliens: [
      [0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]
    ],
    position: 0,
    overheats: true
  },
  checks: [shotEveryAlien]
};

export const twoRows: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "two-rows",
  name: "Two rows",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const sparse: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "sparse",
  name: "A sparse fleet",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const crowded: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "crowded",
  name: "A crowded fleet",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const lateStart: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "late-start",
  name: "A late start",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
      [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const zigzag: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "zigzag",
  name: "A zigzag",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const stacks: Scenario<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "stacks",
  name: "Stacked aliens",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0],
      [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};

export const scenarios = [oneRow, twoRows, sparse, crowded, lateStart, zigzag, stacks];
