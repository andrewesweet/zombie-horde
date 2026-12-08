import { due, type Tone } from "../game/sounds.js";
import type { Cue } from "../game/state.js";

function play(context: AudioContext, tone: Tone): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const end = context.currentTime + tone.seconds;
  oscillator.type = tone.wave;
  oscillator.frequency.setValueAtTime(tone.from_hz, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(tone.to_hz, end);
  gain.gain.setValueAtTime(tone.volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(end);
}

export function synth() {
  let context: AudioContext | undefined;
  const last = new Map<Cue, number>();
  return {
    // Browsers only allow sound after a tap or key.
    unlock(): void {
      context ??= new AudioContext();
    },
    sound(cues: Set<Cue>, isMuted: boolean): void {
      const now = performance.now() / 1000;
      for (const tone of due(cues, last, now, isMuted)) {
        if (context) play(context, tone);
      }
    },
  };
}
