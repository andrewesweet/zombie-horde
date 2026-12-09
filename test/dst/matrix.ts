import { random } from "../../src/core/random.js";
import type { Pilot } from "./pilot.js";

const pilots: readonly Pilot[] = ["bot", "idle", "random", "masher", "pauser"];
const rates = [30, 60, 144] as const;
const restarts = ["none", "same", "new"] as const;

export function cases(masterSeed = 123_456_789, count = 100) {
  const next = random(masterSeed);
  return Array.from({ length: count }, (_, index) => ({
    seed: Math.floor(next() * 4_294_967_296),
    pilot: pilots[index % pilots.length] ?? "idle",
    fps: rates[Math.floor(index / pilots.length) % rates.length] ?? 60,
    restart: restarts[Math.floor(index / 15) % restarts.length] ?? "none",
  }));
}
