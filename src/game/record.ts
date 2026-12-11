import { heldSides, type App } from "./app.js";
import type { Input } from "./input.js";
import type { Settings } from "./settings.js";
import type { LogEntry } from "./state.js";

export type RecordedEvent =
  | {
      readonly kind: "scheduled";
      readonly at: number;
      readonly input: Input;
      readonly tick: number;
      readonly digest: string;
    }
  | {
      readonly kind: "stress";
      readonly count: number;
      readonly tick: number;
      readonly digest: string;
    }
  | {
      readonly kind: "frame";
      readonly now: number;
      readonly tick: number;
      readonly digest: string;
    }
  | {
      readonly kind: "input";
      readonly input: Input;
      readonly tick: number;
      readonly digest: string;
    };

type WithoutFingerprint<T> = T extends RecordedEvent
  ? Omit<T, "tick" | "digest">
  : never;

export type ReplayAction = WithoutFingerprint<RecordedEvent>;

export interface Replay {
  readonly version: 1;
  readonly build: string;
  readonly settings: Settings;
  readonly options: {
    readonly traceable: boolean;
    readonly muted: boolean;
    readonly battery: boolean;
  };
  readonly seeds: readonly number[];
  readonly initial: string;
  readonly events: readonly RecordedEvent[];
  readonly log: readonly LogEntry[];
}

const omitted = new Set([
  "saveRequested",
  "copyRequested",
  "linkNotice",
  "copyStatus",
  "revision",
  // The browser's own number for a finger, which differs between browsers.
  "pointer",
]);

export function digest(app: App): string {
  const text = JSON.stringify(app, (key: string, value: unknown) => {
    if (typeof value === "function" || omitted.has(key)) return;
    // Sides, not keys, so that older replays with one key for each side still
    // match.
    if (key === "held") return heldSides(app);
    if (value instanceof Set) return [...(value as Set<unknown>)];
    return value;
  });
  return fingerprintText(text);
}

export function fingerprintText(text: string): string {
  let first = 5381;
  let second = 0;
  for (let index = 0; index < text.length; index += 1) {
    const value = Number(text.codePointAt(index));
    if (value > 65_535) index += 1;
    first = (first * 33 + value) >>> 0;
    second = (second * 65_599 + value) >>> 0;
  }
  return `${first.toString(16).padStart(8, "0")}${second.toString(16).padStart(8, "0")}`;
}
