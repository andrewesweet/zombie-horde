import { Console } from "node:console";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { runnerImport } from "vite";
import { runCases } from "./simulation-pool.mjs";
import { compare, summary } from "./measure/report.mjs";
import { interval, mean } from "./measure/stats.mjs";

const [command, ...arguments_] = process.argv.slice(2);
const json = (file) => readFileSync(file, "utf8");
const rows = (file) =>
  json(file)
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
const worker = new URL("measure/worker.mjs", import.meta.url);

function decimal(raw) {
  return /^\d+$/.test(raw) ? Number(raw) : NaN;
}

function isValidCount(number, min) {
  return Number.isSafeInteger(number) && number >= min;
}

function integer(raw, name, min) {
  const number = decimal(raw);
  if (!isValidCount(number, min))
    throw new Error(`--${name} must be an integer of at least ${min}`);
  return number;
}

async function playModule() {
  const { module } = await runnerImport("/scripts/measure/play.mjs", {
    configFile: false,
  });
  return module;
}

function format(value) {
  return typeof value === "number" ? Number(value.toFixed(4)) : value;
}

function display(table, output = console) {
  output.table(
    table.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          Array.isArray(value)
            ? value.map((item) => format(item)).join(" to ")
            : format(value),
        ]),
      ),
    ),
  );
}

function seedRange(from, count) {
  if (from + count > 2 ** 32) throw new Error("Seeds must fit in 32 bits");
  return Array.from({ length: count }, (_, index) => ({
    command,
    seed: from + index,
  }));
}

function reportRun(records, out) {
  const lines = records.map((row) => JSON.stringify(row)).join("\n") + "\n";
  if (out === undefined) {
    process.stdout.write(lines);
    display(summary(records), new Console({ stdout: process.stderr }));
    return;
  }
  writeFileSync(out, lines);
  display(summary(records));
}

async function run() {
  const { values } = parseArgs({
    args: arguments_,
    options: {
      seeds: { type: "string", default: "100" },
      from: { type: "string", default: "0" },
      set: { type: "string", multiple: true, default: [] },
      out: { type: "string" },
    },
  });
  const count = integer(values.seeds, "seeds", 1);
  const from = integer(values.from, "from", 0);
  const cases = seedRange(from, count);
  const { module: config } = await runnerImport("/scripts/measure/config.mjs", {
    configFile: false,
  });
  const changes = config.overrides(values.set);
  const commit = execFileSync("/usr/bin/git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  const measured = await runCases(cases, worker, Infinity, {
    measureOverrides: changes,
  });
  const records = measured.map((metrics, index) => ({
    seed: cases[index].seed,
    commit,
    overrides: changes,
    metrics,
  }));
  reportRun(records, values.out);
}

async function choices() {
  const { values } = parseArgs({
    args: arguments_,
    options: {
      moments: { type: "string", default: "60" },
      futures: { type: "string", default: "8" },
    },
  });
  const moments = integer(values.moments, "moments", 1);
  const futures = integer(values.futures, "futures", 2);
  const measured = [];
  let seed = 0;
  while (measured.length < moments) {
    const cases = Array.from({ length: moments - measured.length }, () => ({
      command,
      seed: seed++,
      futures,
    }));
    const batch = await runCases(cases, worker, Infinity);
    measured.push(...batch.filter((value) => value !== undefined));
  }
  display([
    {
      moments,
      futures,
      "Choice variance (sections²)": mean(measured),
      "95% CI": interval(measured),
    },
  ]);
}

function displayGame({ game, ...metrics }) {
  console.log(`Game ${game}: ${metrics.finished ? "finished" : "unfinished"}`);
  display(summary([{ metrics }]));
  console.log(JSON.stringify(metrics));
}

function requireArguments(count, usage) {
  if (arguments_.length !== count) throw new Error(`Usage: measure ${usage}`);
}

const actions = {
  run,
  choices,
  compare() {
    requireArguments(2, "compare a.jsonl b.jsonl");
    display(compare(rows(arguments_[0]), rows(arguments_[1])));
  },
  async log() {
    requireArguments(1, "log run.json");
    const { measureLog } = await playModule();
    const games = measureLog(JSON.parse(json(arguments_[0])));
    for (const game of games) displayGame(game);
  },
};

try {
  if (!Object.hasOwn(actions, command))
    throw new Error("Usage: measure run | compare | log | choices");
  await actions[command]();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
