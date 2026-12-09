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

function prefix(work, index) {
  const trace = walk(
    readFileSync(path.join(work, `screenwalk_0_${index}`), "utf8"),
  );
  const finish = trace.findIndex(({ action }) => action === "finish");
  if (finish === -1) throw new Error(`Screen walk ${index} has no finish`);
  return trace.slice(0, finish);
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
    "file=screenwalk,num=10",
    "-depth",
    "15",
    "-seed",
    "1",
    "-aril",
    "0",
    "-metadir",
    "screenwalks",
    "Screens",
  ]);
  // These walks exercise tick, hide and held-pause before the first fight ends.
  const selected = [5, 9].map((index) => prefix(work, index));
  const data = `${JSON.stringify(selected, undefined, 2)}\n`;
  if (write) writeFileSync("model/screens-walks.json", data);
  else compare(data);
}
