import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tlc } from "./tlc.mjs";

function walk(text) {
  return text
    .split(/^STATE_\d+ ==/m)
    .slice(1)
    .map((block) => {
      const fields = Object.fromEntries(
        block
          .matchAll(/^\/\\ (seed|action|held|screen|tick) = (.+)$/gm)
          .map(([, key, value]) => [
            key,
            JSON.parse(
              value.replaceAll("TRUE", "true").replaceAll("FALSE", "false"),
            ),
          ]),
      );
      return {
        action: fields.action,
        screen: fields.screen,
        seed: fields.seed,
        tick: fields.tick,
        held: fields.held,
      };
    });
}

const required = [
  "start:title>play",
  "hold:play>play",
  "release:play>play",
  "release:pick>pick",
  "release:road>road",
  "release:end>end",
  "tick:play>play",
  "pause:play>pause",
  "hide:play>pause",
  "resume:pause>play",
  "finish:play>pick",
  "finish:play>end",
  "choose:pick>road",
  "choose:road>play",
  "again:end>play",
  "new:end>play",
  "initial-held-pause",
  "initial-hide",
  "initial-tick",
];

function initialPrefix(trace) {
  const finish = trace.findIndex(({ action }) => action === "finish");
  return finish === -1 ? trace : trace.slice(0, finish);
}

function initialKeys(trace) {
  const initial = initialPrefix(trace);
  const found = initial.map(({ action }) => `initial-${action}`);
  if (
    initial.some(
      (state, index) => state.action === "pause" && initial[index - 1]?.held,
    )
  )
    found.push("initial-held-pause");
  return found;
}

function keys(trace) {
  const found = trace
    .slice(1)
    .map(
      (state, index) =>
        `${state.action}:${trace[index].screen}>${state.screen}`,
    );
  return new Set(
    [...found, ...initialKeys(trace)].filter((key) => required.includes(key)),
  );
}

export function covering(traces) {
  const seen = new Set();
  const selected = [];
  let pool = traces.map((trace) => ({ trace, keys: keys(trace) }));
  while (pool.length > 0) {
    const gains = pool.map(({ keys: steps }) => steps.difference(seen).size);
    const best = gains.indexOf(Math.max(...gains));
    if (gains[best] === 0) break;
    const [{ trace, keys: steps }] = pool.splice(best, 1);
    for (const step of steps) seen.add(step);
    selected.push(trace);
  }
  const missing = required.filter((step) => !seen.has(step));
  if (missing.length > 0)
    throw new Error(`Screens walks miss approved steps: ${missing.join(", ")}`);
  return selected;
}

function compare(data) {
  if (readFileSync("model/screens-walks.json", "utf8") !== data)
    throw new Error(
      "model/screens-walks.json is stale: run node scripts/model.mjs --write",
    );
}

export async function checkScreensWalks(work, write) {
  await tlc(work, [
    "-simulate",
    "file=screenwalk,num=300",
    "-depth",
    "20",
    "-seed",
    "1",
    "-aril",
    "0",
    "-metadir",
    "screenwalks",
    "Screens",
  ]);
  const traces = Array.from({ length: 300 }, (_, index) =>
    walk(readFileSync(path.join(work, `screenwalk_0_${index}`), "utf8")),
  );
  const data = `${JSON.stringify(covering(traces), undefined, 2)}\n`;
  if (write) writeFileSync("model/screens-walks.json", data);
  else compare(data);
}
