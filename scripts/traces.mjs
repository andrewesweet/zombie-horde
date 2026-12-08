const assignment = /^\/\\ (\w+) = (.+)$/gm;

function parseState(block) {
  return Object.fromEntries(
    block
      .matchAll(assignment)
      .map(([, name, value]) => [name, JSON.parse(value)]),
  );
}

// TLC's trace files do not name the action, but the two phases determine it.
function actionBetween(from, to) {
  if (from.phase === "title" || from.phase === "road") return "Enter";
  if (from.phase === "pick") return "Perk";
  return to.phase === from.phase || to.phase === "over" ? "Fight" : "Clear";
}

export function parseTrace(text) {
  const states = text
    .split(/^STATE_\d+ ==/m)
    .slice(1)
    .map((block) => parseState(block));
  return states.map((state, index) => ({
    action: index === 0 ? "Init" : actionBetween(states[index - 1], state),
    ...state,
  }));
}

function stepKeys(trace) {
  return trace
    .slice(1)
    .map(
      (state, index) =>
        `${state.action} ${trace[index].phase}>${state.phase} ${state.section}`,
    );
}

// Greedy cover: keep the trace that adds the most unseen steps until none does.
export function coveringTraces(traces) {
  const seen = new Set();
  const kept = [];
  let pool = traces.map((trace) => ({ trace, keys: new Set(stepKeys(trace)) }));
  while (pool.length > 0) {
    const gains = pool.map(({ keys }) => keys.difference(seen).size);
    const best = gains.indexOf(Math.max(...gains));
    if (gains[best] === 0) break;
    const [{ trace, keys }] = pool.splice(best, 1);
    for (const key of keys) seen.add(key);
    kept.push(trace);
  }
  return kept;
}
