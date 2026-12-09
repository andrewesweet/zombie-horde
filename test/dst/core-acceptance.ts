import type { Run } from "../../src/core/run.js";
import { controlBot } from "../../src/game/bot.js";
import { newDriver } from "../../src/game/driver.js";
import { field, type Game } from "../../src/game/state.js";
import { CaseFailure, UnfinishedCase, newCapture } from "./case.js";
import { monitor } from "./invariants.js";

export const sectionWitnesses = [
  { seed: 8, section: 1 },
  { seed: 1, section: 4 },
  { seed: 1_107_202_814, section: 5 },
  { seed: 1_107_202_814, section: 6 },
  { seed: 3_208_624_240, section: 7 },
  { seed: 1_571_532_467, section: 8 },
] as const;

interface WitnessInput {
  readonly seed: number;
  readonly section: number;
  readonly phase?: "boss";
}

// Section 1 kills nobody who only stands still, so this player works at it. They
// keep their fire off zombies and the soldier gate, then drive into both.
function recklessX(game: Game): number {
  const row = game.rows.find((item) => !item.used && item.y > 0);
  if (!row) {
    const [nearest] = game.zombies.toSorted((a, b) => b.y - a.y);
    if (!nearest) return field.width / 2;
    return nearest.y > 450 ? nearest.x : field.width - nearest.x;
  }
  const isLeft = row.gates[0]?.kind === "men";
  const isCostly = row.gates.some(({ value }) => value === -1);
  const isEntering = isCostly && row.y > 430;
  return isLeft === isEntering ? 100 : 260;
}

function drive(
  driver: ReturnType<typeof newDriver>,
  input: WitnessInput,
  isSteering: boolean,
  frame: number,
): void {
  const { game } = driver.app;
  const isReckless = input.section === 1 && game.run.phase === "section";
  if (!isReckless) {
    controlBot(driver, { steers: isSteering }, frame);
    return;
  }
  if (frame % 6 !== 0) return;
  const x = game.x + (recklessX(game) - game.x) / 1.4;
  driver.send({ type: "down", x: game.x, y: 300 });
  driver.send({ type: "move", x, y: 300 });
  driver.send({ type: "up" });
}

function shouldSteer(run: Run, input: WitnessInput): boolean {
  return (
    run.section < input.section ||
    (input.phase === "boss" &&
      run.section === input.section &&
      run.phase !== "boss")
  );
}

export function sectionLoss(input: WitnessInput) {
  const capture = newCapture();
  const { actions, observations, seeds, settings, options } = capture;
  const check = monitor();
  try {
    const driver = newDriver(
      settings,
      () => {
        seeds.push(input.seed);
        return input.seed;
      },
      options,
      {
        isSavingEvents: false,
        afterStep: check,
        captureAction: (action) => {
          actions.push(action);
        },
        onObservation: (event) => {
          observations.push(event);
        },
      },
    );
    let now = 1000;
    let stoppedAt: { section: number; phase: string } | undefined;
    for (let frame = 0; frame < 60_000; frame += 1) {
      const run = driver.app.game.run;
      if (run.phase === "over" || run.phase === "win")
        return { ...capture, logs: [[...driver.app.game.log]], stoppedAt };
      const isSteering = shouldSteer(run, input);
      if (!isSteering && !stoppedAt)
        stoppedAt = { section: run.section, phase: run.phase };
      drive(driver, input, isSteering, frame);
      now += 17;
      driver.frame(now);
      check(driver.app);
    }
    throw new UnfinishedCase(
      `CoreLoop witness did not end: ${JSON.stringify(input)}`,
    );
  } catch (error) {
    throw new CaseFailure(capture, error);
  }
}

const bossWitness = {
  seed: 4_086_404_990,
  section: 6,
  phase: "boss",
} as const;

export function bossLoss() {
  return sectionLoss(bossWitness);
}
