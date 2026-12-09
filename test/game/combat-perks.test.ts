import { expect, it } from "vitest";
import { balance } from "../../src/game/balance.js";
import { isBeaten, summonBoss } from "../../src/game/boss.js";
import { blast } from "../../src/game/combat.js";
import { addZombie } from "../../src/game/spawn.js";
import { moveWorld } from "../../src/game/world.js";
import { started } from "./support.js";

// Intent: each zombie kill recharges the player's grenade by the perk level's share.
it.each([0, 1, 3])(
  "recharges the grenade on kills at Grenadier level %i",
  (level) => {
    const game = started();
    game.levels = { gren: level };
    const recharge = balance.grenadeRecharge_s * level;
    const wait = balance.grenadeRecharge_s * 4;
    game.grenadeWait = wait;
    addZombie(game, "walker", 100, 200);
    moveWorld(game, 0);
    expect(game.grenadeWait).toBe(wait);

    const [zombie] = game.zombies;
    if (!zombie) throw new Error("Missing walker");
    blast(game, zombie, 1, zombie.health);
    moveWorld(game, 0);
    expect(game.kills).toBe(1);
    expect(game.grenadeWait).toBeCloseTo(wait - recharge, 10);

    addZombie(game, "walker", 100, 200);
    game.grenadeWait = balance.grenadeRecharge_s / 2;
    blast(game, { x: 100, y: 200 }, 1, zombie.full);
    moveWorld(game, 0);
    expect(game.kills).toBe(2);
    expect(game.grenadeWait).toBe(
      level === 0 ? balance.grenadeRecharge_s / 2 : 0,
    );
  },
);

// Intent: the first Incendiary level spreads fire to nearby zombies.
it("spreads a level-one burn beyond the original hit", () => {
  const game = started();
  game.levels = { fire: 1 };
  addZombie(game, "walker", 100, 200);
  addZombie(game, "walker", 124, 200);
  addZombie(game, "walker", 200, 200);
  const [target, neighbour, distant] = game.zombies;
  if (!target || !neighbour || !distant) throw new Error("Missing walkers");
  const damage = target.health / 2;
  blast(game, target, 1, damage);
  expect(target.burn).toBeCloseTo(balance.burnShare * damage, 10);
  expect(neighbour.burn).toBe(0);
  moveWorld(game, 1 / 60);
  expect(neighbour.burn).toBeGreaterThan(0);
  expect(neighbour.health).toBeLessThan(neighbour.full);
  expect(distant.burn).toBe(0);
  expect(distant.health).toBe(distant.full);
});

// Intent: "each kill recharges your grenade" includes a boss.
it("recharges the grenade when a boss falls", () => {
  const game = started();
  game.levels = { gren: 1 };
  game.grenadeWait = 2 * balance.grenadeRecharge_s;
  summonBoss(game, true);
  if (!game.boss) throw new Error("Missing boss");
  game.boss.health = 0;
  expect(isBeaten(game)).toBe(true);
  expect(game.kills).toBe(1);
  expect(game.grenadeWait).toBeCloseTo(balance.grenadeRecharge_s, 10);
});
