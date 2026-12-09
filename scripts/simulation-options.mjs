function isValidSeed(seed) {
  return Number.isSafeInteger(seed) && seed >= 0 && seed <= 4_294_967_295;
}

function isValidCount(count) {
  return Number.isSafeInteger(count) && count >= 1;
}

export function simulationOptions(arguments_) {
  if (arguments_.length === 0) return { seed: 123_456_789, count: 100 };
  const [seedText, countText] = arguments_;
  const seed = Number(seedText);
  const count = Number(countText);
  if (arguments_.length !== 2 || !isValidSeed(seed) || !isValidCount(count))
    throw new Error("Usage: npm run dst -- <master-seed> <case-count>");
  return { seed, count };
}
