import { newGame, type Game } from "./state.js";
import type { Settings } from "./settings.js";

export interface App {
  game: Game;
  readonly settings: Settings;
  readonly newSeed: () => number;
  // Whether the end screen offers the run's log (?trace).
  readonly traceable: boolean;
  paused: boolean;
  selected: number;
  muted: boolean;
  battery: boolean;
  drag:
    | {
        from: number;
        x: number;
        pointer: number | undefined;
        hasMoved: boolean;
      }
    | undefined;
  // The steering keys that are down, in lower case.
  readonly held: Set<string>;
  // Bumped by anything that changes a still screen.
  revision: number;
  saveRequested: boolean;
  copyRequested: boolean;
  linkNotice: string;
  copyStatus: string;
}

export const sides = new Map<string, "left" | "right">([
  ["arrowleft", "left"],
  ["a", "left"],
  ["arrowright", "right"],
  ["d", "right"],
]);

export function heldSides({ held }: App): { left: boolean; right: boolean } {
  const down = new Set([...held].map((key) => sides.get(key)));
  return { left: down.has("left"), right: down.has("right") };
}

// -1 for left, 1 for right, and 0 for neither side or both.
export function heldWay(app: App): number {
  const { left, right } = heldSides(app);
  return Number(right) - Number(left);
}

export function newApp(
  settings: Settings,
  newSeed: () => number,
  options: { traceable: boolean; muted: boolean; battery: boolean },
): App {
  return {
    ...options,
    settings,
    newSeed,
    game: newGame(newSeed(), settings),
    paused: false,
    selected: 0,
    drag: undefined,
    held: new Set(),
    revision: 0,
    saveRequested: false,
    copyRequested: false,
    linkNotice: "",
    copyStatus: "",
  };
}
