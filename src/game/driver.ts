import { newApp, type App } from "./app.js";
import { handle, type Input } from "./input.js";
import { newPace, shouldDraw, stress } from "./loop.js";
import { digest, type RecordedEvent, type Replay } from "./record.js";
import type { Settings } from "./settings.js";
import { view } from "./view.js";

export function newDriver(
  settings: Settings,
  newSeed: () => number,
  options: { traceable: boolean; muted: boolean; battery: boolean },
  afterStep?: (app: App, tick: number) => void,
  isSavingEvents = true,
) {
  const isRecording = options.traceable && isSavingEvents;
  const seeds: number[] = [];
  const events: RecordedEvent[] = [];
  const app = newApp(
    settings,
    () => {
      const seed = newSeed();
      seeds.push(seed);
      return seed;
    },
    options,
  );
  const initial = options.traceable ? digest(app) : "";
  const pace = newPace();
  let scene = view(app);
  let cues = new Set(app.game.cues);
  const pending: { tick: number; input: Input }[] = [];
  function dispatch(tick: number): void {
    while (pending[0]?.tick === tick) {
      const next = pending.shift();
      if (next) handle(app, next.input, view(app));
    }
  }
  return {
    app,
    scene: () => scene,
    cues: () => cues,
    ticks: () => pace.steps,
    send: (input: Input) => {
      handle(app, input, scene);
      if (isRecording)
        events.push({
          kind: "input",
          input,
          tick: pace.steps,
          digest: digest(app),
        });
    },
    schedule: (at: number, input: Input) => {
      if (
        !Number.isSafeInteger(at) ||
        at < pace.steps ||
        (pending.at(-1)?.tick ?? 0) > at
      )
        throw new Error(
          "Scheduled inputs must be in tick order and not in the past",
        );
      pending.push({ tick: at, input });
      if (isRecording)
        events.push({
          kind: "scheduled",
          at,
          input,
          tick: pace.steps,
          digest: digest(app),
        });
    },
    stress: (count: number) => {
      stress(app.game, count);
      if (isRecording)
        events.push({
          kind: "stress",
          count,
          tick: pace.steps,
          digest: digest(app),
        });
    },
    frame: (now: number) => {
      dispatch(pace.steps);
      const isDrawn = shouldDraw(app, pace, now, dispatch, (tick) => {
        afterStep?.(app, tick);
      });
      if (isDrawn) {
        scene = view(app);
        cues = new Set(app.game.cues);
        app.game.cues.clear();
      }
      if (isRecording)
        events.push({
          kind: "frame",
          now,
          tick: pace.steps,
          digest: digest(app),
        });
      return isDrawn;
    },
    record: (build: string): Replay => {
      if (!isSavingEvents) throw new Error("Event recording is disabled");
      return {
        version: 1,
        build,
        settings,
        options,
        seeds: [...seeds],
        initial,
        events: [...events],
        log: [...app.game.log],
      };
    },
  };
}
