import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  Clear,
  Enter,
  Fight,
  Init,
  Perk,
  type Run,
} from "../../src/core/run.js";

// Intent: ZOH-7's plan, "every TLC trace replays through the core, with equal
// state after each step", and model/README.md: action, squad and score are
// inputs; phase and section are what the core must produce.
type State = Run & { readonly action: string };
const traces = JSON.parse(
  readFileSync("model/traces.json", "utf8"),
) as State[][];

interface Input {
  readonly action: string;
  readonly squad: number;
  readonly score: number;
}

const actions: Record<string, (run: Run, input: Input) => Run> = {
  Enter: (run) => Enter(run),
  Fight: (run, { squad, score }) => Fight(run, squad, score),
  Clear: (run, { squad, score }) => Clear(run, squad, score),
  Perk: (run, { squad }) => Perk(run, squad),
};

it.each(traces.map((trace, index) => [index, trace] as const))(
  "replays trace %i of model/traces.json",
  (_, trace) => {
    let run = Init;
    expect(run).toEqual({ phase: "title", section: 0, squad: 3, score: 0 });
    for (const { phase, section, ...input } of trace.slice(1)) {
      const act = actions[input.action];
      if (!act) throw new Error(`Unknown action ${input.action}`);
      run = act(run, input);
      expect(run).toEqual({
        phase,
        section,
        squad: input.squad,
        score: input.score,
      });
    }
  },
);
