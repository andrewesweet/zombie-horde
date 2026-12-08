export type GateKind = "men" | "rate" | "dmg" | "pierce" | "deal";

export interface Gate {
  readonly kind: GateKind;
  // Soldiers, percent, pierce, or which deal (1 pierce and damage, 2 rate).
  value: number;
  readonly step: number;
  readonly most: number;
  progress: number;
}

export interface Effect {
  readonly recruits: number;
  readonly losses: number;
  readonly rate: number;
  readonly damage: number;
  readonly pierce: number;
}

const none: Effect = {
  recruits: 0,
  losses: 0,
  rate: 0,
  damage: 0,
  pierce: 0,
};

export function dealCost(squad: number): number {
  return Math.max(1, Math.floor(0.35 * squad));
}

function percentGate(
  kind: GateKind,
  section: number,
  isRaisable: boolean,
): Gate {
  const middle = 10 + 2 * section;
  const value = isRaisable ? middle - 10 : middle;
  return { kind, value, step: 2, most: middle + 10, progress: 0 };
}

export function makeGate(
  kind: GateKind,
  section: number,
  isRaisable: boolean,
  roll: number,
): Gate {
  if (kind === "rate" || kind === "dmg") {
    return percentGate(kind, section, isRaisable);
  }
  if (kind === "men") {
    const value = isRaisable ? -1 : 1;
    return { kind, value, step: 1, most: 2, progress: 0 };
  }
  const value = kind === "deal" && roll >= 0.5 ? 2 : 1;
  return { kind, value, step: 0, most: value, progress: 0 };
}

// Shots fill the bar; each full bar raises the number by one step.
export function shootGate(gate: Gate, damage: number, cost: number): number {
  if (gate.step === 0 || gate.value >= gate.most) return 0;
  gate.progress += damage;
  let raised = 0;
  while (gate.progress >= cost && gate.value < gate.most) {
    gate.progress -= cost;
    gate.value += gate.step;
    raised += 1;
  }
  if (gate.value >= gate.most) gate.progress = 0;
  return raised;
}

function dealEffect(value: number, squad: number): Effect {
  const losses = dealCost(squad);
  return value === 1
    ? { ...none, losses, pierce: 1, damage: 30 }
    : { ...none, losses, rate: 40 };
}

export function gateEffect(gate: Gate, squad: number): Effect {
  const { kind, value } = gate;
  if (kind === "deal") return dealEffect(value, squad);
  if (kind === "rate") return { ...none, rate: value };
  if (kind === "dmg") return { ...none, damage: value };
  if (kind === "pierce") return { ...none, pierce: value };
  return value >= 0
    ? { ...none, recruits: value }
    : { ...none, losses: -value };
}

// Soldiers past the cap become damage instead.
export function recruit(
  squad: number,
  wanted: number,
  cap: number,
): { joins: number; damage: number } {
  const joins = Math.min(wanted, cap - squad);
  return { joins, damage: 15 * (wanted - joins) };
}
