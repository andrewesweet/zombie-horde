import { gateEffect } from "../../src/core/gates.js";
import { squadCap } from "../../src/core/run.js";
import { isWithin } from "../../src/game/combat.js";
import { power } from "../../src/game/squad.js";
import { field } from "../../src/game/state.js";
import { mean, median, slope } from "./stats.mjs";

const windowTicks = 300;
const overflow = /^Squad full: \+([\d.]+)% firepower$/;

function phaseTotals() {
  return {
    ticks: 0,
    crowd: 0,
    quiet: 0,
    near: 0,
    full: 0,
    fight: 0,
    gate: 0,
    gained: 0,
    wasted: 0,
  };
}

function pressure() {
  const window = new Float64Array(windowTicks);
  let sum = 0;
  let ticks = 0;
  let peak;
  return {
    peak: () => peak,
    add(count) {
      const index = ticks % windowTicks;
      sum += count - window[index];
      window[index] = count;
      ticks += 1;
      if (ticks >= windowTicks) peak = Math.max(peak ?? 0, sum / windowTicks);
    },
  };
}

function gateLosses(game, previous) {
  let squad = previous.squad.length;
  let losses = 0;
  for (const row of previous.rows) {
    if (!row.used) continue;
    const width = (field.right - field.left) / row.gates.length;
    const gate = row.gates[Math.floor((game.x - field.left) / width)];
    if (!gate) continue;
    const effect = gateEffect(gate, squad);
    const paid = Math.min(squad, effect.losses);
    losses += paid;
    squad = Math.min(squadCap, squad - paid + effect.recruits);
  }
  return losses;
}

function nearMisses(game, previous) {
  if (game.kills === previous.kills) return 0;
  const centre = { x: game.x, y: field.squadY };
  return previous.zombies.filter(
    (zombie) => zombie.health <= 0 && isWithin(zombie, centre, 60),
  ).length;
}

function overflowRecruits(game) {
  let count = 0;
  for (const note of game.notes) {
    if (note.age > 1 / 60) continue;
    const match = overflow.exec(note.text);
    if (match) count += Number(match[1]) / 15;
  }
  return count;
}

function snapshot(game) {
  const {
    run,
    squad,
    rows,
    boost,
    levels,
    zombies,
    kills,
    lost,
    perks,
    forks,
  } = game;
  return {
    run,
    squad: [...squad],
    rows: rows.filter((row) => !row.used),
    boost,
    levels,
    zombies,
    kills,
    lost,
    perks,
    forks,
  };
}

function ratio(numerator, denominator) {
  return denominator === 0 ? undefined : numerator / denominator;
}

function phaseMetrics(totals) {
  return {
    zombies: ratio(totals.crowd, totals.ticks),
    fullShare: ratio(totals.full, totals.ticks),
    nearMissesPerMinute: ratio(totals.near * 3600, totals.ticks),
    fightersLost: totals.fight,
    gateLosses: totals.gate,
    soldiersGained: totals.gained,
    recruitsWasted: totals.wasted,
  };
}

function recovery(initialSize) {
  const pending = [];
  const delays = [];
  let isLow = initialSize <= 2;
  let falls = 0;
  let comebacks = 0;
  return {
    lossToGain(losses, gains, tick) {
      for (let loss = 0; loss < losses; loss += 1) pending.push(tick);
      if (gains <= 0) return;

      for (const at of pending) delays.push((tick - at) / 60);
      pending.length = 0;
    },
    comeback(size) {
      if (!isLow && size <= 2) {
        isLow = true;
        falls += 1;
      }
      if (!isLow || size < 4) return;
      isLow = false;
      comebacks += 1;
    },
    metrics: () => ({
      medianLossToGainSeconds: median(delays),
      falls,
      comebackShare: ratio(comebacks, falls),
    }),
  };
}

function observeChoice(picks, game, previous) {
  const { phase, section } = previous.run;
  if (phase === "pick" && game.run.phase === "road") {
    const taken = previous.perks.find(
      (id) => game.levels[id] !== previous.levels[id],
    );
    picks.perk.push({ section, offered: previous.perks, taken });
  }
  if (phase === "road" && game.run.phase === "section") {
    picks.road.push({
      section: game.run.section,
      offered: previous.forks,
      taken: game.fork,
    });
  }
}

function finalPicks(picks, game) {
  const { phase, section } = game.run;
  if (phase === "pick") {
    return {
      ...picks,
      perk: [...picks.perk, { section, offered: game.perks }],
    };
  }
  if (phase === "road") {
    return {
      ...picks,
      road: [...picks.road, { section: section + 1, offered: game.forks }],
    };
  }
  return picks;
}

export function newObserver(initial) {
  let previous = snapshot(initial);
  let sectionsCleared = 0;
  let betweenFightsGains = 0;
  const peaks = new Map();
  const quiet = {};
  const phases = { section: phaseTotals(), boss: phaseTotals() };
  const recover = recovery(initial.squad.length);
  const picks = { perk: [], road: [] };
  const firepowerLost = [];

  function sync(game, tick) {
    observeChoice(picks, game, previous);
    const gains = Math.max(0, game.squad.length - previous.squad.length);
    betweenFightsGains += gains;
    if (gains > 0) {
      recover.lossToGain(0, gains, tick);
      recover.comeback(game.squad.length);
    }
    previous = snapshot(game);
  }

  function sample(game, totals, tick) {
    const size = game.squad.length;
    const losses = game.lost - previous.lost;
    const gates = losses > 0 ? Math.min(losses, gateLosses(game, previous)) : 0;
    const fight = losses - gates;
    const gains = size - previous.squad.length + losses;
    totals.fight += fight;
    totals.gate += gates;
    totals.gained += gains;
    totals.wasted += overflowRecruits(game);
    totals.near += nearMisses(game, previous);
    totals.full += Number(size === squadCap);
    recover.lossToGain(losses, gains, tick);
    recover.comeback(size);
    if (fight > 0)
      firepowerLost.push({
        tick,
        soldiers: fight,
        share: 1 - power(game) / power(previous),
      });
  }

  function step(game, tick) {
    const { phase, section } = previous.run;
    const totals = phases[phase];
    if (!totals) throw new Error("Missing fighting state before tick");
    let visible = 0;
    for (const zombie of game.zombies) visible += Number(zombie.y > 0);
    totals.ticks += 1;
    totals.crowd += visible;
    totals.quiet += Number(visible <= 3);
    sample(game, totals, tick);
    if (phase === "section") {
      if (!peaks.has(section)) peaks.set(section, pressure());
      peaks.get(section).add(visible);
      const calm = (quiet[section] ??= { ticks: 0, quiet: 0 });
      calm.ticks += 1;
      calm.quiet += Number(visible <= 3);
      sectionsCleared += Number(
        game.run.phase !== phase && game.run.phase !== "over",
      );
    }
    previous = snapshot(game);
  }

  function result(game) {
    const points = [...peaks].flatMap(([section, window]) => {
      const peak = window.peak();
      return peak === undefined ? [] : [[section, peak]];
    });
    return {
      win: Number(game.run.phase === "win"),
      finished: game.run.phase === "win" || game.run.phase === "over",
      sectionsCleared,
      section: {
        ...phaseMetrics(phases.section),
        quietShare: ratio(phases.section.quiet, phases.section.ticks),
      },
      boss: phaseMetrics(phases.boss),
      pressurePeaks: Object.fromEntries(points),
      pressureSlope: slope(points),
      quietShares: Object.fromEntries(
        Object.entries(quiet).map(([section, calm]) => [
          section,
          calm.quiet / calm.ticks,
        ]),
      ),
      betweenFightsGains,
      ...recover.metrics(),
      firepowerLostMean: mean(
        firepowerLost.flatMap(({ soldiers, share }) =>
          Array.from({ length: soldiers }, () => share),
        ),
      ),
      firepowerLost,
      picks: finalPicks(picks, game),
    };
  }

  return { step, sync, result };
}
