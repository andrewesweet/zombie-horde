function isInput({ kind }) {
  return kind === "input";
}

// The shortest part of the list, from its start, that still fails.
async function shortestStart(items, isFailing) {
  let failing = items.length;
  let passing = 0;
  while (failing - passing > 1) {
    const middle = Math.floor((passing + failing) / 2);
    if (await isFailing(items.slice(0, middle))) failing = middle;
    else passing = middle;
  }
  return items.slice(0, failing);
}

// Takes out every run of size inputs that the failure does not need.
async function withoutRuns(items, size, isFailing, isTimeUp) {
  let kept = items;
  let at = 0;
  for (;;) {
    const chosen = new Set(
      kept.filter((item) => isInput(item)).slice(at, at + size),
    );
    if (chosen.size === 0 || isTimeUp()) return kept;
    const rest = kept.filter((item) => !chosen.has(item));
    if (await isFailing(rest)) kept = rest;
    else at += size;
  }
}

// Every list it keeps was seen to fail, so the result is always a real failure.
// Once time is up nothing more is taken out.
export async function shrink(items, isFailing, isTimeUp = () => false) {
  if (!isFailing || isTimeUp()) return items;
  let kept = await shortestStart(items, isFailing);
  let size = kept.filter((item) => isInput(item)).length;
  while (size > 1 && !isTimeUp()) {
    size = Math.ceil(size / 2);
    kept = await withoutRuns(kept, size, isFailing, isTimeUp);
  }
  return isTimeUp() ? kept : shortestStart(kept, isFailing);
}

function describe(event) {
  if (event.kind !== "input") return JSON.stringify(event);
  const { type, key, x, y } = event.input;
  if (key !== undefined) return `${type} ${key === " " ? "Space" : key}`;
  return x === undefined
    ? type
    : `${type} at ${String(Math.round(x))}, ${String(Math.round(y))}`;
}

// One line for each input, and one for the frames between two inputs.
function steps(events) {
  const found = [];
  let frames = 0;
  const addFrames = () => {
    if (frames > 0)
      found.push(`${String(frames)} frame${frames === 1 ? "" : "s"}`);
    frames = 0;
  };
  for (const event of events) {
    if (event.kind === "frame") {
      frames += 1;
      continue;
    }
    addFrames();
    found.push(describe(event));
  }
  addFrames();
  return found;
}

// Two passes of a case can differ in a way that one replay does not show.
export async function firstShown(faults, result) {
  for (const fault of faults) if (await fault.isShown(result)) return fault;
  return {
    name: "A replay of this file shows no fault",
  };
}

const limit = 60;

// Markdown about one saved replay and the events that its fault needs.
export function reportLines(name, replay, fault, events) {
  const left = steps(events);
  const more = left.length - limit;
  return [
    `## ${name}`,
    "",
    `${fault}. Seeds ${replay.seeds.join(", ")}.`,
    `${String(events.length)} of ${String(replay.events.length)} events are left in \`short-${name}\`:`,
    "",
    ...left.slice(0, limit).map((step) => `1. ${step}`),
    ...(more > 0 ? ["", `${String(more)} more steps are in the file.`] : []),
    "",
  ];
}
