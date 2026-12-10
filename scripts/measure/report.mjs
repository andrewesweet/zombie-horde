import { interval, mean } from "./stats.mjs";

function entries(record, prefix = "") {
  return Object.entries(record).flatMap(([key, value]) => {
    const label = prefix + key;
    if (value === undefined || typeof value === "number")
      return [[label, value]];
    if (typeof value !== "object" || Array.isArray(value)) return [];
    return entries(value, label + ".");
  });
}

function choiceCounts(picks) {
  const counts = {};
  for (const [kind, choices] of Object.entries(picks)) {
    for (const { offered, taken } of choices) {
      for (const id of offered) {
        const key = `${kind}.${id}.offered`;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      if (taken === undefined) continue;
      const key = `${kind}.${taken}.taken`;
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return counts;
}

function flatten({ picks, ...metrics }) {
  return { ...Object.fromEntries(entries(metrics)), ...choiceCounts(picks) };
}

function metricNames(records) {
  return [
    ...new Set(records.flatMap((record) => Object.keys(record))),
  ].toSorted((a, b) => a.localeCompare(b));
}

function value(record, key) {
  return key.startsWith("perk.") || key.startsWith("road.")
    ? (record[key] ?? 0)
    : record[key];
}

export function summary(rows) {
  const records = rows.map(({ metrics }) => flatten(metrics));
  return metricNames(records).map((metric) => ({
    metric,
    mean: mean(
      records
        .map((record) => value(record, metric))
        .filter((item) => item !== undefined),
    ),
  }));
}

function comparison(metric, pairs) {
  const values = pairs
    .map(([a, b]) => [value(a, metric), value(b, metric)])
    .filter(([a, b]) => a !== undefined && b !== undefined);
  const diffs = values.map(([a, b]) => b - a);
  const range = interval(diffs);
  const includesZero = range && range[0] <= 0 && range[1] >= 0;
  return {
    metric,
    pairs: values.length,
    A: mean(values.map(([a]) => a)),
    B: mean(values.map(([, b]) => b)),
    "B minus A": mean(diffs),
    "95% CI": range,
    result: !range || includesZero ? "can't tell" : "",
  };
}

function bySeed(rows) {
  const records = new Map(
    rows.map(({ seed, metrics }) => [seed, flatten(metrics)]),
  );
  if (records.size !== rows.length)
    throw new Error("File contains duplicate seeds");
  return records;
}

export function compare(first, second) {
  const a = bySeed(first);
  const b = bySeed(second);
  const pairs = [...a].flatMap(([seed, metrics]) =>
    b.has(seed) ? [[metrics, b.get(seed)]] : [],
  );
  if (pairs.length === 0) throw new Error("Files share no seeds");
  return metricNames(pairs.flat()).map((metric) => comparison(metric, pairs));
}
