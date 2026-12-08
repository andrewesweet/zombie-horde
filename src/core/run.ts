// One function per action of model/CoreLoop.tla, with the same guards.

export const lastSection = 8;
export const squadCap = 5;
export const squadStart = 3;
const bossSections = new Set([3, 6, lastSection]);

export type Phase =
  "title" | "section" | "boss" | "pick" | "road" | "over" | "win";

export interface Run {
  readonly phase: Phase;
  readonly section: number;
  readonly squad: number;
  readonly score: number;
}

export const Init: Run = {
  phase: "title",
  section: 0,
  squad: squadStart,
  score: 0,
};

function allow(isAllowed: boolean, action: string): void {
  if (!isAllowed) throw new Error(`The model does not allow ${action} here.`);
}

function isFighting(run: Run): boolean {
  return run.phase === "section" || run.phase === "boss";
}

function isCount(value: number, least: number, most: number): boolean {
  return Number.isSafeInteger(value) && value >= least && value <= most;
}

export function Enter(run: Run): Run {
  allow(run.phase === "title" || run.phase === "road", "Enter");
  allow(run.section < lastSection, "Enter");
  return { ...run, phase: "section", section: run.section + 1 };
}

export function Fight(run: Run, squad: number, score: number): Run {
  allow(isFighting(run), "Fight");
  allow(isCount(squad, 0, squadCap), "Fight");
  allow(isCount(score, run.score, Number.MAX_SAFE_INTEGER), "Fight");
  const phase = squad === 0 ? "over" : run.phase;
  return { ...run, phase, squad, score };
}

function phaseAfterClear(run: Run): Phase {
  if (run.phase === "section" && bossSections.has(run.section)) return "boss";
  return run.section === lastSection ? "win" : "pick";
}

export function Clear(run: Run, squad: number, score: number): Run {
  allow(isFighting(run), "Clear");
  allow(isCount(squad, run.squad, squadCap), "Clear");
  allow(isCount(score, run.score, Number.MAX_SAFE_INTEGER), "Clear");
  return { ...run, phase: phaseAfterClear(run), squad, score };
}

export function Perk(run: Run, squad: number): Run {
  allow(run.phase === "pick", "Perk");
  allow(isCount(squad, run.squad, squadCap), "Perk");
  return { ...run, phase: "road", squad };
}
