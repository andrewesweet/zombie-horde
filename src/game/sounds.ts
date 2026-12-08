import type { Cue } from "./state.js";

export interface Tone {
  readonly wave: "square" | "sawtooth" | "triangle" | "sine";
  readonly from_hz: number;
  readonly to_hz: number;
  readonly seconds: number;
  readonly volume: number;
  readonly gap_s: number;
}

function tone(
  wave: Tone["wave"],
  from_hz: number,
  to_hz: number,
  seconds: number,
  volume: number,
  gap_s: number,
): Tone {
  return { wave, from_hz, to_hz, seconds, volume, gap_s };
}

export const tones: Record<Cue, Tone> = {
  shot: tone("square", 220, 90, 0.04, 0.015, 0.11),
  kill: tone("triangle", 160, 70, 0.07, 0.05, 0.08),
  gate: tone("sine", 520, 880, 0.12, 0.08, 0.1),
  hurt: tone("sawtooth", 200, 60, 0.18, 0.09, 0.2),
  blast: tone("sawtooth", 110, 30, 0.3, 0.1, 0.15),
  boss: tone("square", 90, 60, 0.7, 0.1, 1),
  clear: tone("triangle", 440, 990, 0.4, 0.09, 0.5),
  end: tone("sine", 300, 80, 0.9, 0.12, 1),
};

// The cues to sound now; each has a shortest gap, so volleys do not pile up.
export function due(
  cues: Set<Cue>,
  last: Map<Cue, number>,
  now_s: number,
  isMuted: boolean,
): Tone[] {
  const ready = isMuted
    ? []
    : [...cues].filter(
        (cue) => now_s - (last.get(cue) ?? -Infinity) >= tones[cue].gap_s,
      );
  cues.clear();
  for (const cue of ready) last.set(cue, now_s);
  return ready.map((cue) => tones[cue]);
}
