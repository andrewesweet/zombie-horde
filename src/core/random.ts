export type Random = () => number;

function multiply(left: number, right: number): number {
  const low = (left & 65_535) * (right & 65_535);
  const high =
    (left >>> 16) * (right & 65_535) + (left & 65_535) * (right >>> 16);
  const value = low + (high << 16);
  return (
    value - 4_294_967_296 * Math.floor((value + 2_147_483_648) / 4_294_967_296)
  );
}

// Mulberry32: small, seeded and the same on every browser.
export function random(seed: number): Random {
  let state = seed - (seed % 1);
  return () => {
    state = multiply(state + 1_831_565_813, 1);
    let mixed = multiply(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + multiply(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function stream(
  seed: number,
  purpose: string,
  section: number,
  event: number,
): Random {
  let hash = seed - (seed % 1);
  for (const character of purpose) {
    hash = multiply(hash ^ Number(character.codePointAt(0)), 16_777_619);
  }
  hash = multiply(hash ^ section, 16_777_619);
  return random(multiply(hash ^ event, 16_777_619));
}

export function pick<T>(next: Random, items: readonly T[]): T {
  const item = items[Math.floor(next() * items.length)];
  if (item === undefined) throw new Error("Nothing to pick from.");
  return item;
}

// Distinct picks, in the order drawn.
export function sample<T>(
  next: Random,
  items: readonly T[],
  count: number,
): T[] {
  const pool = [...items];
  const taken: T[] = [];
  while (taken.length < count && pool.length > 0) {
    const item = pick(next, pool);
    pool.splice(pool.indexOf(item), 1);
    taken.push(item);
  }
  return taken;
}
