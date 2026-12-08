import { field } from "./state.js";

export interface Options {
  readonly trace: boolean;
  // Zombies to hold on the road for the speed check, 0 for a normal game.
  readonly stress: number;
  readonly perf: boolean;
}

// ?trace offers the run's log; ?perf shows frame times; ?perf=200 also fills
// the road.
export function options(query: string): Options {
  const search = new URLSearchParams(query);
  return {
    trace: search.has("trace"),
    perf: search.has("perf"),
    stress: Number(search.get("perf")) || 0,
  };
}

// The field fitted to the window, and at most 2 device pixels for each point.
export function fit(width: number, height: number, density: number) {
  const zoom = Math.min(width / field.width, height / field.height);
  return {
    width: field.width * zoom,
    height: field.height * zoom,
    scale: zoom * Math.min(2, density),
  };
}

export function toField(
  point: { x: number; y: number },
  box: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  return {
    x: ((point.x - box.left) * field.width) / box.width,
    y: ((point.y - box.top) * field.height) / box.height,
  };
}

// The busiest 1% of the last frames, in milliseconds.
export function slowest(times: readonly number[]): number {
  // A typed array sorts by number.
  const sorted = Float64Array.from(times);
  sorted.sort();
  return sorted[Math.floor(0.99 * (sorted.length - 1))] ?? 0;
}
