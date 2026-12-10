export type GateKind = "men" | "power" | "deal";

export interface Gate {
  readonly kind: GateKind;
  // Soldiers for "men", otherwise percent of firepower.
  value: number;
  readonly step: number;
  readonly most: number;
  progress: number;
}

interface Effect {
  readonly recruits: number;
  readonly losses: number;
  readonly power: number;
}

const none: Effect = { recruits: 0, losses: 0, power: 0 };

const dealPower = 60;

export function dealCost(squad: number): number {
  return Math.max(1, Math.floor(0.35 * squad));
}

export function makeGate(
  kind: GateKind,
  section: number,
  isRaisable: boolean,
): Gate {
  if (kind === "power") {
    const middle = 10 + 2 * section;
    const value = isRaisable ? middle - 10 : middle;
    return { kind, value, step: 2, most: middle + 10, progress: 0 };
  }
  if (kind === "men") {
    const value = isRaisable ? -1 : 1;
    return { kind, value, step: 1, most: 2, progress: 0 };
  }
  return { kind, value: dealPower, step: 0, most: dealPower, progress: 0 };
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

export function gateEffect(gate: Gate, squad: number): Effect {
  const { kind, value } = gate;
  if (kind === "deal") {
    return { ...none, losses: dealCost(squad), power: value };
  }
  if (kind === "power") return { ...none, power: value };
  return value >= 0
    ? { ...none, recruits: value }
    : { ...none, losses: -value };
}

// Soldiers past the cap become firepower instead.
export function recruit(
  squad: number,
  wanted: number,
  cap: number,
): { joins: number; power: number } {
  const joins = Math.min(wanted, cap - squad);
  return { joins, power: 15 * (wanted - joins) };
}
