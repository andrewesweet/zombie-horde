import type { PerkId } from "../core/perks.js";
import type { Fork } from "../core/road.js";

export type SoldierName = "Mara" | "Dex" | "Ivy" | "Boone" | "Kit";

export interface Character {
  readonly name: SoldierName;
  readonly gun: string;
  readonly skill: string;
  readonly color: string;
  readonly damage: number;
  readonly shots_ps: number;
  readonly pellets: number;
}

// In the order they join: the first three start the run.
export const roster: readonly Character[] = [
  {
    name: "Mara",
    gun: "Rifle",
    skill: "Shots pierce one zombie",
    color: "#4f8ef7",
    damage: 3,
    shots_ps: 3,
    pellets: 1,
  },
  {
    name: "Dex",
    gun: "Shotgun",
    skill: "Breaks crates and raises gates 2x",
    color: "#e8a33d",
    damage: 1.5,
    shots_ps: 1.8,
    pellets: 4,
  },
  {
    name: "Ivy",
    gun: "SMG",
    skill: "Squad steers 20% faster",
    color: "#5fd08a",
    damage: 1.4,
    shots_ps: 7,
    pellets: 1,
  },
  {
    name: "Boone",
    gun: "Machine gun",
    skill: "Grenade ready 25% sooner",
    color: "#c792ff",
    damage: 2.6,
    shots_ps: 5,
    pellets: 1,
  },
  {
    name: "Kit",
    gun: "Launcher",
    skill: "Shells burst on impact",
    color: "#ff7a45",
    damage: 7,
    shots_ps: 1.2,
    pellets: 1,
  },
];

export type EnemyKind = "walker" | "runner" | "brute" | "spitter";

interface Enemy {
  readonly radius: number;
  readonly health: number;
  readonly speed: number;
  readonly homing: number;
  readonly bite: number;
  readonly color: string;
  readonly score: number;
}

export const enemies: Record<EnemyKind, Enemy> = {
  walker: {
    radius: 8,
    health: 5,
    speed: 22,
    homing: 18,
    bite: 4,
    color: "#7f9e5b",
    score: 10,
  },
  runner: {
    radius: 7,
    health: 4,
    speed: 88,
    homing: 60,
    bite: 3,
    color: "#b5cf6e",
    score: 15,
  },
  brute: {
    radius: 16,
    health: 75,
    speed: 13,
    homing: 10,
    bite: 14,
    color: "#56733f",
    score: 60,
  },
  spitter: {
    radius: 10,
    health: 18,
    speed: 30,
    homing: 0,
    bite: 5,
    color: "#a6c43a",
    score: 30,
  },
};

export const perkCards: Record<PerkId, readonly [string, string]> = {
  scatter: ["Scatter", "+2 angled bullets"],
  fire: ["Incendiary", "Hits burn, and fire spreads in a crowd"],
  gren: ["Grenadier", "Each kill recharges your grenade"],
  medic: ["Medic", "+1 fallen soldier returns after a section"],
  lone: ["Lone wolves", "+8% damage per empty place"],
  scav: ["Scavenger", "Raises gates, breaks crates +100% faster"],
};

export const forkCards: Record<Fork, readonly [string, string, string]> = {
  horde: ["Horde road", "40% more zombies", "Next pick shows up to 4 perks"],
  supply: ["Supply road", "More crates, fewer zombies", "More gate rows"],
  elite: ["Elite road", "Brutes and spitters", "Next perk gains 2 levels"],
};
