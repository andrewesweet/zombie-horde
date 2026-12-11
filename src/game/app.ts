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
  drag: { from: number; x: number; pointer: number | undefined } | undefined;
  held: { left: boolean; right: boolean };
  // Bumped by anything that changes a still screen.
  revision: number;
  saveRequested: boolean;
  copyRequested: boolean;
  linkNotice: string;
  copyStatus: string;
}

// -1 for left, 1 for right, and 0 for neither key or both.
export function heldWay({ held }: App): number {
  return Number(held.right) - Number(held.left);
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
    held: { left: false, right: false },
    revision: 0,
    saveRequested: false,
    copyRequested: false,
    linkNotice: "",
    copyStatus: "",
  };
}
