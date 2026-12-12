// Shortens the replays that a failed sweep saved and writes a report about them.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runnerImport } from "vite";
import { checkScreens } from "./screens-check.mjs";
import { firstShown, reportLines, shrink } from "./shrink.mjs";
import { checkLogs } from "./trace-check.mjs";

const folder = "reports/dst-failures";
const { module: failure } = await runnerImport("/test/dst/failure.ts", {
  configFile: false,
});

// TLC stops for other reasons too, for example when nothing is left of a log. The
// last two come from the scripts that write the log for TLC.
const rejected =
  /Deadlock reached|Assumption .* is false|Invalid screen transition|Bad .* in the log/;

// A checker that did not run is not an answer.
function checkAnswered(error) {
  if (typeof error.status !== "number") throw error;
}

function isRejection(error) {
  if (rejected.test(`${String(error.stdout)}${error.message}`)) return true;
  checkAnswered(error);
  return false;
}

async function isRejected(check) {
  try {
    await check();
    return false;
  } catch (error) {
    return isRejection(error);
  }
}

function run(replay) {
  try {
    return failure.replayFailure(replay);
  } catch (error) {
    return { message: error.message };
  }
}

// Each fault that a replay can show, and how to see the same one again.
function faults({ message }) {
  return [
    {
      name: message,
      isShown: (result) => "message" in result && result.message === message,
    },
    {
      name: "Screens does not allow the trace",
      isShown: ({ observations }) =>
        observations && isRejected(() => checkScreens([observations], "pipe")),
    },
    {
      name: "CoreLoop does not allow the log",
      isShown: ({ log }) => log && isRejected(() => checkLogs([log], "pipe")),
    },
  ];
}

const deadline = Date.now() + 8 * 60_000;

function isTimeUp() {
  return Date.now() >= deadline;
}

async function report(name) {
  const replay = JSON.parse(readFileSync(path.join(folder, name), "utf8"));
  const result = run(replay);
  const fault = await firstShown(faults(result), result);
  // Any part of a game that never ends does not end either.
  const isUnfinished = replay.build === "dst-failure-unfinished";
  const isFailing =
    fault.isShown &&
    ((kept) => fault.isShown(run({ ...replay, events: kept })));
  const events = await shrink(
    replay.events,
    isFailing,
    () => isUnfinished || isTimeUp(),
  );
  const actions = { ...replay, actions: events };
  const short = failure.failureReplay(actions, -1, isUnfinished);
  writeFileSync(path.join(folder, `short-${name}`), JSON.stringify(short));
  return reportLines(name, replay, fault.name, events);
}

mkdirSync(folder, { recursive: true });
const files = readdirSync(folder).filter((name) =>
  /^(?!short-).*\.json$/.test(name),
);
const reports = [
  `Replays saved by the sweep: ${String(files.length)}. Its log has the cause.`,
  "",
];

// Saved after each replay, so that a later one cannot lose it.
function save() {
  writeFileSync(path.join(folder, "report.md"), reports.join("\n"));
}

save();
// One fault can fail every case. The first few say as much, and fit in an issue.
for (const name of files.slice(0, 5)) {
  reports.push(...(await report(name)));
  save();
}
console.log(reports.join("\n"));
