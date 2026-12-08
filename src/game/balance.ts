// Numbers tuned with the bot check (test/game/bot.test.ts).
export const balance = {
  soldierHealth: 14,
  // Zombie health grows by this much each section, and so does the firepower
  // the director expects of the squad.
  toughnessGrowth: 1.46,
  expectedGrowth: 1.3,
  miniBossSeconds: 95,
  bossSeconds: 145,
  slamDamage: 12,
  gateCost: 14,
  crateHealth: 22,
  wreckDamage: 4,
  barrelDamage: 7,
} as const;
