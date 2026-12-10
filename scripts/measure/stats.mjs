export function mean(values) {
  return values.length === 0
    ? undefined
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values) {
  if (values.length === 0) return;
  const sorted = values.toSorted((a, b) => a - b);
  return (
    (sorted[Math.floor((sorted.length - 1) / 2)] +
      sorted[Math.floor(sorted.length / 2)]) /
    2
  );
}

export function slope(points) {
  if (points.length < 2) return;
  const x = mean(points.map(([section]) => section));
  const y = mean(points.map(([, peak]) => peak));
  const covariance = points.reduce(
    (sum, [section, peak]) => sum + (section - x) * (peak - y),
    0,
  );
  const variance = points.reduce(
    (sum, [section]) => sum + (section - x) ** 2,
    0,
  );
  return covariance / variance;
}

const criticalValues = [
  12.7062, 4.3027, 3.1824, 2.7764, 2.5706, 2.4469, 2.3646, 2.306, 2.2622,
  2.2281, 2.201, 2.1788, 2.1604, 2.1448, 2.1315, 2.1199, 2.1098, 2.1009, 2.093,
  2.086, 2.0796, 2.0739, 2.0687, 2.0639, 2.0595, 2.0555, 2.0518, 2.0484, 2.0452,
  2.0423,
];

function critical(df) {
  const z = 1.959964;
  return (
    criticalValues[df - 1] ??
    z +
      (z ** 3 + z) / (4 * df) +
      (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df ** 2)
  );
}

export function interval(values) {
  if (values.length < 2) return;
  const centre = mean(values);
  const df = values.length - 1;
  const squares = values.reduce((sum, value) => sum + (value - centre) ** 2, 0);
  const margin = critical(df) * Math.sqrt(squares / (df * values.length));
  return [centre - margin, centre + margin];
}

// Each column is a shared future. Centre within it to remove its common effect.
export function choiceVariance(futures) {
  const centred = futures.map((outcomes) => {
    const average = mean(outcomes);
    return outcomes.map((outcome) => outcome - average);
  });
  const products = centred.flatMap((current, index) =>
    centred
      .slice(0, index)
      .map((previous) =>
        mean(current.map((value, option) => value * previous[option])),
      ),
  );
  return mean(products);
}
