// Numbers tuned with the bot check (test/game/bot.test.ts).
export const balance = {
  soldierHealth: 14,
  // Zombie health grows by this much each section, and so does the firepower
  // the director expects of the squad.
  toughnessGrowth: 1.9,
  expectedGrowth: 1.3,
  // Zombies a second that walk on between the road's events: in section 1, and
  // more in each later section.
  streamBase_ps: 0.25,
  streamGrowth_ps: 0.21,
  miniBossSeconds: 95,
  bossSeconds: 145,
  slamDamage: 12,
  gateCost: 14,
  crateHealth: 22,
  wreckDamage: 4,
  barrelDamage: 7,
  grenadeRadius: 80,
  // What each level of a perk adds.
  scatterDamage: 0.8,
  burnShare: 0.3,
  grenadeRecharge_s: 0.8,
  loneShare: 0.08,
  scavengeHidden: 0.4,
} as const;
