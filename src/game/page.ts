import { field } from "./state.js";

interface Options {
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

function isValidSeed(value: string): boolean {
  const seed = Number(value);
  return (
    /^\d+$/.test(value) && Number.isSafeInteger(seed) && seed <= 4_294_967_295
  );
}

export function seedFromLink(query: string, build: string) {
  const search = new URLSearchParams(query);
  const values = search.getAll("seed");
  if (values.length === 0) return { seed: undefined, notice: "" };
  const value = values[0] ?? "";
  if (values.length !== 1 || !isValidSeed(value))
    return { seed: undefined, notice: "Invalid seed ignored" };
  const isOld = search.has("build") && search.get("build") !== build;
  return {
    seed: Number(value),
    notice: isOld ? "Different build: this run may differ" : "",
  };
}

export function seedLink(address: string, seed: number, build: string): string {
  const url = new URL(address);
  url.search = "";
  url.hash = "";
  url.searchParams.set("seed", String(seed));
  url.searchParams.set("build", build);
  return url.href;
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
  const sorted = times.toSorted((a, b) => a - b);
  return sorted[Math.floor(0.99 * (sorted.length - 1))] ?? 0;
}
