import {
  isSteeringHeld,
  newDriver,
  screen,
  type Screen,
} from "../../src/game/driver.js";
import type { Input } from "../../src/game/input.js";
import { settings } from "../../src/game/settings.js";
import { monitor, watchSteering } from "./invariants.js";

// A step of the Screens model, from model/screens-graph.json.
export interface Step {
  screen: Screen;
  held: boolean;
  action: string;
  toScreen: Screen;
  toHeld: boolean;
  seeds: boolean;
  ticks: boolean;
}
export interface Seen {
  screen: Screen;
  held: boolean;
  seed: number;
  tick: number;
}

function isSame(step: object, ends: object): boolean {
  return Object.entries(ends).every(
    ([name, value]) => Reflect.get(step, name) === value,
  );
}

export function isStep(step: Step, before: Seen, after: Seen): boolean {
  const { screen, held } = before;
  return (
    isSame(step, {
      screen,
      held,
      toScreen: after.screen,
      toHeld: after.held,
    }) &&
    (step.seeds || after.seed === before.seed) &&
    (step.ticks || after.tick === before.tick)
  );
}

// A game played one input and one frame at a time, with the simulation's checks.
export class Player {
  private seed = 0;
  private now = 1;
  readonly driver = newDriver(
    settings,
    () => {
      this.seed += 1;
      return this.seed;
    },
    { traceable: true, muted: true, battery: false },
    { afterStep: monitor(), isSavingEvents: false },
  );

  constructor() {
    this.driver.frame(this.now);
  }

  send(input: Input): void {
    this.driver.send(input);
  }

  frame(): void {
    this.now += 17;
    watchSteering(this.driver.app, () => {
      this.driver.frame(this.now);
    });
  }

  // Ends the fight on the next tick, through the same code as a real ending.
  finish(isCleared: boolean): void {
    const { game } = this.driver.app;
    if (isCleared) {
      game.clock = settings.sectionLength_s;
      game.events = [];
      game.zombies = [];
    } else game.squad = [];
    this.frame();
  }

  see(): Seen {
    const { app } = this.driver;
    return {
      screen: screen(app),
      held: isSteeringHeld(app),
      seed: app.game.seed,
      tick: this.driver.ticks(),
    };
  }
}
