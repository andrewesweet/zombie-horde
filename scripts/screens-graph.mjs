import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compare, parseScreen } from "./screens-walks.mjs";

const committed = "model/screens-graph.json";

// The model bounds seeds and ticks, so a step keeps only whether it may change them.
function describe(from, to) {
  return {
    screen: from.screen,
    held: from.held,
    action: to.action,
    toScreen: to.screen,
    toHeld: to.held,
  };
}

// Every different step of the model, from the state graph that TLC writes.
export function screenSteps(dot) {
  const states = new Map(
    dot
      .matchAll(/^(-?\d+) \[label=("(?:[^"\\]|\\.)*")/gm)
      .map(([, id, label]) => [id, parseScreen(JSON.parse(label))]),
  );
  const steps = new Map();
  for (const [, source, target] of dot.matchAll(/^(-?\d+) -> (-?\d+) /gm)) {
    const from = states.get(source);
    const to = states.get(target);
    const step = describe(from, to);
    const key = JSON.stringify(step);
    const known = steps.get(key) ?? { ...step, seeds: false, ticks: false };
    known.seeds ||= from.seed !== to.seed;
    known.ticks ||= from.tick !== to.tick;
    steps.set(key, known);
  }
  return [...steps]
    .toSorted(([left], [right]) => left.localeCompare(right, "en"))
    .map(([, step]) => step);
}

export function checkScreensGraph(work, write) {
  const dot = readFileSync(path.join(work, "screens.dot"), "utf8");
  const data = `${JSON.stringify(screenSteps(dot), undefined, 2)}\n`;
  if (write) writeFileSync(committed, data);
  else compare(committed, data);
}
