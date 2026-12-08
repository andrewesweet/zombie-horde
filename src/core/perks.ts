import { random, sample } from "./random.js";

export const perkIds = [
  "hollow",
  "drum",
  "ap",
  "scatter",
  "fire",
  "gren",
  "medic",
  "rally",
  "lone",
  "shield",
  "feet",
  "scav",
] as const;
export type PerkId = (typeof perkIds)[number];
export type Levels = Readonly<Partial<Record<PerkId, number>>>;

export const synergyPairs = {
  dragon: ["fire", "scatter"],
  rail: ["ap", "hollow"],
  cluster: ["gren", "scatter"],
} as const;
export type SynergyId = keyof typeof synergyPairs;

export const maxLevel = 3;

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
  return sample(random(31 * seed + 131 * section), open, count);
}

export function take(levels: Levels, id: PerkId, gain: number): Levels {
  return { ...levels, [id]: Math.min(maxLevel, level(levels, id) + gain) };
}

export function synergies(levels: Levels): SynergyId[] {
  const ids = Object.keys(synergyPairs) as SynergyId[];
  return ids.filter((id) =>
    synergyPairs[id].every((perk) => level(levels, perk) > 0),
  );
}

// Medic returns half the section's losses per level, rounded up.
export function medicReturns(levels: Levels, lost: number): number {
  return Math.ceil(lost * Math.min(1, 0.5 * level(levels, "medic")));
}
