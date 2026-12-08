function lineStarts(source) {
  return [0, ...Array.from(source.matchAll(/\n/g), (match) => match.index + 1)];
}

function offsetOf(position, starts) {
  const start = starts[position.line - 1];
  if (start === undefined || !Number.isSafeInteger(position.column)) {
    throw new Error("Coverage position cannot be matched to source.");
  }
  return start + position.column;
}

function ownerAt(metrics, offset) {
  const matching = metrics
    .filter((metric) => metric.range[0] <= offset && offset < metric.range[1])
    .toSorted(
      (left, right) =>
        left.range[1] - left.range[0] - (right.range[1] - right.range[0]),
    );
  if (
    matching.length > 1 &&
    matching[0].range[0] === matching[1].range[0] &&
    matching[0].range[1] === matching[1].range[1]
  ) {
    throw new Error("Ambiguous function coverage location.");
  }
  return matching[0];
}

function assignHits(metrics, coverage, starts) {
  for (const [id, item] of Object.entries(coverage.fnMap)) {
    const owner = ownerAt(metrics, offsetOf(item.loc.start, starts));
    if (
      !owner ||
      owner.hits !== undefined ||
      !Number.isFinite(coverage.f[id])
    ) {
      throw new Error("Function coverage cannot be matched uniquely.");
    }
    owner.hits = coverage.f[id];
  }
}

function assignLines(metrics, coverage, starts) {
  for (const [id, statement] of Object.entries(coverage.statementMap)) {
    const owner = ownerAt(metrics, offsetOf(statement.start, starts));
    if (!owner) continue;
    const hits = coverage.s[id];
    if (!Number.isFinite(hits))
      throw new TypeError("Statement coverage is missing.");
    const line = statement.start.line;
    owner.lines.set(line, Math.max(owner.lines.get(line) ?? 0, hits));
  }
}

function fraction(metric) {
  if (metric.hits === undefined)
    throw new Error("Function coverage is missing.");
  const lines = metric.lines.values().toArray();
  if (lines.length === 0) return metric.hits > 0 ? 1 : 0;
  return lines.filter((hits) => hits > 0).length / lines.length;
}

export function functionCoverage(source, metrics, coverage) {
  if (!coverage) throw new Error("File coverage is missing.");
  const starts = lineStarts(source);
  const measured = metrics.map((metric) => ({
    ...metric,
    lines: new Map(),
  }));
  assignHits(measured, coverage, starts);
  assignLines(measured, coverage, starts);
  return measured.map((metric) => ({ ...metric, coverage: fraction(metric) }));
}
