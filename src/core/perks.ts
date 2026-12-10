import { sample, stream } from "./random.js";

export const perkIds = [
  "scatter",
  "fire",
  "gren",
  "medic",
  "lone",
  "scav",
] as const;
export type PerkId = (typeof perkIds)[number];
export type Levels = Readonly<Partial<Record<PerkId, number>>>;

const maxLevel = 3;

export function level(levels: Levels, id: PerkId): number {
  return levels[id] ?? 0;
}

export function offer(
  seed: number,
  section: number,
  levels: Levels,
  count: number,
): PerkId[] {
  const open = perkIds.filter((id) => level(levels, id) < maxLevel);
  return sample(stream(seed, "perks", section, 0), open, count);
}

export function take(levels: Levels, id: PerkId, gain: number): Levels {
  return { ...levels, [id]: Math.min(maxLevel, level(levels, id) + gain) };
}

// Medic returns one of the section's fallen per level, while there is a place.
export function medicReturns(
  levels: Levels,
  lost: number,
  places: number,
): number {
  return Math.min(lost, places, level(levels, "medic"));
}
