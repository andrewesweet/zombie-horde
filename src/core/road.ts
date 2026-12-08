import { makeGate, type Gate, type GateKind } from "./gates.js";
import { pick, random, sample, type Random } from "./random.js";

export type Fork = "horde" | "supply" | "elite";
export type Hazard =
  "wave" | "runners" | "barrels" | "wreck" | "crate" | "brute" | "spitters";
export type Threat = "pack" | "runners" | "wreck" | "brute";

export interface SpawnEvent {
  readonly at: number;
  readonly kind: Hazard;
  readonly x: number;
  readonly a: number;
  readonly b: number;
}

export interface GateEvent {
  readonly at: number;
  readonly kind: "gates";
  readonly gates: readonly Gate[];
  readonly lane: number;
  readonly threat: Threat;
}

export type RoadEvent = SpawnEvent | GateEvent;

export interface RoadSettings {
  readonly sectionLength_s: number;
  readonly gateRaise: boolean;
}

const seconds: Record<Hazard, number> = {
  wave: 4,
  runners: 3.2,
  brute: 4.5,
  spitters: 5,
  crate: 3.5,
  barrels: 4,
  wreck: 3.2,
};

const first: readonly Hazard[] = ["wave", "wave", "crate"];
const second: readonly Hazard[] = [...first, "runners", "barrels", "wreck"];
const full: readonly Hazard[] = [...second, "brute", "spitters"];

function hazards(section: number, fork: Fork | undefined): readonly Hazard[] {
  const base = [first, second][section - 1] ?? full;
  if (fork === "elite") {
    return [...base, "brute", "spitters", "brute", "spitters"];
  }
  return fork === "supply" ? [...base, "crate", "crate"] : base;
}

// How much the lane behind each gate is worth guarding.
const worth: Record<GateKind, number> = {
  men: 3,
  rate: 1.2,
  dmg: 1.2,
  pierce: 2,
  deal: 2.5,
};

function gateKinds(next: Random, section: number): GateKind[] {
  if (section === 1) {
    const pair = ["men", pick(next, ["rate", "dmg"] as const)] as const;
    return sample(next, pair, 2);
  }
  const all: GateKind[] = ["men", "rate", "dmg", "pierce"];
  if (section > 2) all.push("deal");
  return sample(next, all, next() < 0.35 ? 3 : 2);
}

function threatFor(next: Random, section: number): Threat {
  if (section === 1) return "pack";
  const threats: Threat[] = ["runners", "wreck", "pack"];
  if (section > 2) threats.push("brute");
  return pick(next, threats);
}

function gateRow(
  next: Random,
  section: number,
  at: number,
  isRaisable: boolean,
): GateEvent {
  const kinds = gateKinds(next, section);
  const gates = kinds.map((kind) =>
    makeGate(kind, section, isRaisable, next()),
  );
  const scores = kinds.map((kind) => worth[kind] + 0.5 * next());
  const lane = scores.indexOf(Math.max(...scores));
  return { at, kind: "gates", gates, lane, threat: threatFor(next, section) };
}

function spawn(next: Random, kinds: readonly Hazard[], at: number): SpawnEvent {
  const kind = pick(next, kinds);
  return { at, kind, x: 62 + 236 * next(), a: next(), b: next() };
}

// The whole section is laid out from the seed before it is driven.
export function road(
  seed: number,
  section: number,
  fork: Fork | undefined,
  settings: RoadSettings,
): RoadEvent[] {
  const next = random(9973 * seed + 7919 * section + 1);
  const kinds = hazards(section, fork);
  const every = fork === "supply" ? 2 : 3;
  const events: RoadEvent[] = [];
  let at = 1.5;
  let index = 1;
  while (at < settings.sectionLength_s - 4) {
    if (index % every === 1) {
      events.push(gateRow(next, section, at, settings.gateRaise));
      at += 6;
    } else {
      const event = spawn(next, kinds, at);
      events.push(event);
      at += seconds[event.kind];
    }
    index += 1;
  }
  return events;
}

export function forks(seed: number, section: number): Fork[] {
  const next = random(53 * seed + 977 * section);
  return sample(next, ["horde", "supply", "elite"] as const, 2);
}
