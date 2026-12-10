import { newApp, type App } from "./app.js";
import { handle, type Input } from "./input.js";
import { newPace, shouldDraw, stress } from "./loop.js";
import {
  digest,
  type RecordedEvent,
  type Replay,
  type ReplayAction,
} from "./record.js";
import type { Settings } from "./settings.js";
import { view } from "./view.js";

function checkSchedule(at: number, current: number, last: number): void {
  if (!Number.isSafeInteger(at) || at < current || last > at)
    throw new Error(
      "Scheduled inputs must be in tick order and not in the past",
    );
}

export type Screen = "title" | "play" | "pause" | "pick" | "road" | "end";

// One input or tick gives at most one observation, or a restart and then the
// screen it leads to, so that a trace check sees the whole of what it did.
interface Observed {
  readonly tick: number;
  readonly seed: number;
  readonly held: boolean;
  readonly cause: Input["type"] | "tick" | "stress";
}

export type ScreenObservation =
  | ({
      kind: "screen";
      from: Screen;
      fromHeld: boolean;
      to: Screen;
    } & Observed)
  | ({ kind: "held" } & Observed)
  | { kind: "restart"; same: boolean; seed: number; tick: number };

export function isSteeringHeld(app: App): boolean {
  return app.held.left || app.held.right || app.drag !== undefined;
}

export function screen(app: App): Screen {
  if (app.paused) return "pause";
  const phase = app.game.run.phase;
  if (phase === "section" || phase === "boss") return "play";
  return phase === "over" || phase === "win" ? "end" : phase;
}

export function newDriver(
  settings: Settings,
  newSeed: () => number,
  options: { traceable: boolean; muted: boolean; battery: boolean },
  hooks: {
    afterStep?: (app: App, tick: number) => void;
    isSavingEvents?: boolean;
    captureAction?: (action: ReplayAction) => void;
    onObservation?: (event: ScreenObservation) => void;
  } = {},
) {
  const {
    afterStep,
    isSavingEvents = true,
    captureAction,
    onObservation,
  } = hooks;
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
  let lastScreen = screen(app);
  let wasHeld = false;
  function observe(tick: number, cause: Observed["cause"]): void {
    const isHeld = isSteeringHeld(app);
    const to = screen(app);
    const now = { tick, seed: app.game.seed, held: isHeld, cause };
    if (to !== lastScreen)
      onObservation?.({
        kind: "screen",
        from: lastScreen,
        fromHeld: wasHeld,
        to,
        ...now,
      });
    else if (isHeld !== wasHeld) onObservation?.({ kind: "held", ...now });
    lastScreen = to;
    wasHeld = isHeld;
  }
  function restart(tick: number, isSame: boolean): void {
    onObservation?.({
      kind: "restart",
      same: isSame,
      seed: app.game.seed,
      tick,
    });
  }
  function dispatch(tick: number): void {
    while (pending[0]?.tick === tick) {
      const next = pending.shift();
      if (!next) continue;
      handle(app, next.input, view(app), (same) => {
        restart(tick, same);
      });
      observe(tick, next.input.type);
    }
  }
  return {
    app,
    scene: () => scene,
    cues: () => cues,
    ticks: () => pace.steps,
    send: (input: Input) => {
      captureAction?.({ kind: "input", input });
      handle(app, input, scene, (same) => {
        restart(pace.steps, same);
      });
      observe(pace.steps, input.type);
      if (isRecording)
        events.push({
          kind: "input",
          input,
          tick: pace.steps,
          digest: digest(app),
        });
    },
    schedule: (at: number, input: Input) => {
      checkSchedule(at, pace.steps, pending.at(-1)?.tick ?? 0);
      captureAction?.({ kind: "scheduled", at, input });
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
      captureAction?.({ kind: "stress", count });
      stress(app.game, count);
      observe(pace.steps, "stress");
      if (isRecording)
        events.push({
          kind: "stress",
          count,
          tick: pace.steps,
          digest: digest(app),
        });
    },
    frame: (now: number) => {
      captureAction?.({ kind: "frame", now });
      dispatch(pace.steps);
      const isDrawn = shouldDraw(app, pace, now, dispatch, (tick) => {
        observe(tick, "tick");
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
