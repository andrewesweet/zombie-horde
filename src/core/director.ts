import { integerPower, positivePower } from "./arithmetic.js";

// The director reads the squad's firepower and scales what it meets.

export function expectedPower(
  startPower: number,
  growth: number,
  section: number,
): number {
  return startPower * integerPower(growth, Math.max(1, section) - 1);
}

export function heat(
  power: number,
  expected: number,
  adapts_pct: number,
): number {
  const ratio = Math.min(6, Math.max(0.4, power / expected));
  return positivePower(ratio, (0.6 * adapts_pct) / 100);
}

export function toughness(
  growth: number,
  section: number,
  currentHeat: number,
): number {
  return integerPower(growth, section - 1) * currentHeat;
}

const forkDensity = { horde: 1.4, supply: 0.8, elite: 1 };

export function density(
  base_x: number,
  currentHeat: number,
  fork: keyof typeof forkDensity | undefined,
): number {
  const road = fork === undefined ? 1 : forkDensity[fork];
  return base_x * Math.sqrt(currentHeat) * road;
}
