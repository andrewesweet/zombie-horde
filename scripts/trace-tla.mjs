const words = ["action", "phase"];
const numbers = ["section", "squad", "score"];

// A saved log is outside input: only plain words and counts reach TLA+.
function field(state, name, isValid, text) {
  const value = state[name];
  if (!isValid(value)) throw new Error(`Bad ${name} in the log: ${value}`);
  return `${name} |-> ${text(value)}`;
}

function record(state) {
  const fields = [
    ...words.map((name) =>
      field(
        state,
        name,
        (value) => typeof value === "string" && /^[A-Za-z]+$/.test(value),
        (value) => `"${value}"`,
      ),
    ),
    ...numbers.map((name) =>
      field(
        state,
        name,
        (value) => Number.isSafeInteger(value) && value >= 0,
        String,
      ),
    ),
  ];
  return `[${fields.join(", ")}]`;
}

export function traceData(logs) {
  const games = logs.map(
    (log, index) =>
      `Log${index + 1} == <<\n${log.map((state) => record(state)).join(",\n")}\n>>`,
  );
  const names = logs.map((_, index) => `Log${index + 1}`);
  return [
    "---- MODULE TraceData ----",
    ...games,
    `Logs == <<${names.join(", ")}>>`,
    "====",
    "",
  ].join("\n");
}

// The same log with its second section skipped over.
export function skipSection(log) {
  const from = log.findIndex((state) => state.section === 2);
  if (from === -1) throw new Error("The log never reached section 2.");
  return log.map((state, index) =>
    index < from ? state : { ...state, section: state.section + 1 },
  );
}
