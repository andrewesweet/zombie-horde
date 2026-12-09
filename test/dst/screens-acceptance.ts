import { controlBot } from "../../src/game/bot.js";
import {
  isSteeringHeld,
  newDriver,
  screen,
  type ScreenObservation,
} from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";

type Target = "pick" | "road" | "end";
type Restart = "same" | "new" | "none";
interface Witness {
  readonly seed: number;
  readonly pilot: "held-key-bot";
  readonly target: Target;
  readonly restart: Restart;
}
const seed = 1_107_202_814;
export const witnesses: readonly Witness[] = [
  { seed, pilot: "held-key-bot", target: "pick", restart: "same" },
  { seed, pilot: "held-key-bot", target: "road", restart: "new" },
  { seed, pilot: "held-key-bot", target: "end", restart: "none" },
];

export const pinned: Readonly<Record<string, Target>> = {
  "start:title>play": "pick",
  "hold:play>play": "pick",
  "release:play>play": "pick",
  "release:pick>pick": "pick",
  "release:road>road": "road",
  "release:end>end": "end",
  "tick:play>play": "pick",
  "pause:play>pause": "pick",
  "hide:play>pause": "pick",
  "resume:pause>play": "pick",
  "finish:play>pick": "pick",
  "finish:play>end": "pick",
  "choose:pick>road": "pick",
  "choose:road>play": "pick",
  "again:end>play": "pick",
  "new:end>play": "road",
};

function screenAction(
  event: Extract<ScreenObservation, { kind: "screen" }>,
  request: string,
  pause: string,
): string {
  if (event.from === "title") return "start";
  if (event.from === "end") return request;
  if (event.from === "pause") return "resume";
  if (event.to === "pause") return pause;
  if (event.from === "play") return "finish";
  return "choose";
}

function playToEnd(driver: ReturnType<typeof newDriver>, input: Witness): void {
  let now = 1000;
  let isReleased = false;
  for (let frame = 0; frame < 100_000; frame += 1) {
    const currentScreen = screen(driver.app);
    if (
      !isReleased &&
      currentScreen === input.target &&
      isSteeringHeld(driver.app)
    ) {
      driver.send({ type: "keyup", key: "ArrowLeft" });
      isReleased = true;
    }
    if (currentScreen === "end") return;
    controlBot(driver, { steers: true }, frame);
    now += 17;
    driver.frame(now);
  }
  throw new Error(`Witness did not reach end: ${JSON.stringify(input)}`);
}

export function runWitness(input: Witness) {
  const observations: ScreenObservation[] = [];
  const steps = new Set<string>();
  let current = "title";
  let request = "";
  let pause = "";
  let nextSeed = input.seed;
  const driver = newDriver(
    settings,
    () => {
      const result = nextSeed;
      nextSeed += 1;
      return result;
    },
    { traceable: false, muted: true, battery: false },
    {
      afterStep: (app) => {
        if (screen(app) === "play") steps.add("tick:play>play");
      },
      onObservation: (event) => {
        observations.push(event);
        if (event.kind === "restart") {
          request = event.same ? "again" : "new";
          return;
        }
        if (event.kind === "held") {
          steps.add(`${event.held ? "hold" : "release"}:${current}>${current}`);
          return;
        }
        steps.add(
          `${screenAction(event, request, pause)}:${event.from}>${event.to}`,
        );
        current = event.to;
      },
    },
  );
  driver.frame(1000);
  driver.send({ type: "keydown", key: "Enter" });
  driver.send({ type: "keydown", key: "ArrowLeft" });
  driver.send({ type: "keyup", key: "ArrowLeft" });
  pause = "pause";
  driver.send({ type: "keydown", key: "Escape" });
  driver.send({ type: "keydown", key: "Enter" });
  pause = "hide";
  driver.send({ type: "hide" });
  driver.send({ type: "keydown", key: "Enter" });
  driver.send({ type: "keydown", key: "ArrowLeft" });
  playToEnd(driver, input);
  if (input.restart !== "none")
    driver.send({ type: "keydown", key: input.restart === "same" ? "r" : "n" });
  return { input, observations, steps };
}

export function missingSteps(results: ReturnType<typeof runWitness>[]) {
  return Object.entries(pinned)
    .filter(([step, target]) =>
      results.every(
        ({ input, steps }) => input.target !== target || !steps.has(step),
      ),
    )
    .map(([step]) => step);
}
