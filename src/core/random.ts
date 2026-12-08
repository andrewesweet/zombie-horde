export type Random = () => number;

// Mulberry32: small, seeded and the same on every browser.
export function random(seed: number): Random {
  let state = Math.trunc(seed);
  return () => {
    state = Math.imul(state + 1_831_565_813, 1);
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function stream(
  seed: number,
  purpose: string,
  section: number,
  event: number,
): Random {
  let hash = Math.trunc(seed);
  for (const character of purpose) {
    hash = Math.imul(hash ^ Number(character.codePointAt(0)), 16_777_619);
  }
  hash = Math.imul(hash ^ section, 16_777_619);
  return random(Math.imul(hash ^ event, 16_777_619));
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
