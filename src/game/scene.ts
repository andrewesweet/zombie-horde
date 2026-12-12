import type { Phase } from "../core/run.js";

// What to draw, in field points. Every x and y is the middle of the thing,
// except a left or right aligned label's x.

export interface Shape {
  readonly shape: "box" | "disc" | "ring";
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly color: string;
  readonly alpha: number;
}

export interface Label {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  // 0 left, 0.5 middle, 1 right.
  readonly align: number;
  readonly alpha: number;
}

export type Command =
  | {
      readonly type: "start" | "grenade" | "pause" | "resume" | "save" | "copy";
    }
  | { readonly type: "mute" | "battery" }
  | { readonly type: "choose"; readonly index: number }
  | { readonly type: "again"; readonly isSameRoad: boolean };

export interface Button {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly command: Command;
}

export interface Layer {
  readonly shapes: Shape[];
  readonly labels: Label[];
}

export interface Scene {
  readonly phase: Phase;
  // Drawn in order, so an overlay covers the road's text too.
  readonly road: Layer;
  readonly over: Layer;
  readonly buttons: Button[];
}

export function emptyScene(phase: Phase): Scene {
  return {
    phase,
    road: { shapes: [], labels: [] },
    over: { shapes: [], labels: [] },
    buttons: [],
  };
}

export function box(
  layer: Layer,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 1,
): void {
  layer.shapes.push({ shape: "box", x, y, w, h, color, alpha });
}

export function disc(
  layer: Layer,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  const size = 2 * radius;
  layer.shapes.push({ shape: "disc", x, y, w: size, h: size, color, alpha });
}

export function ring(
  layer: Layer,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  const size = 2 * radius;
  layer.shapes.push({ shape: "ring", x, y, w: size, h: size, color, alpha });
}

export function text(
  layer: Layer,
  value: string,
  x: number,
  y: number,
  size: number,
  color = "#ffffff",
  align = 0.5,
  alpha = 1,
): void {
  layer.labels.push({ text: value, x, y, size, color, align, alpha });
}
