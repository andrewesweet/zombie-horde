import { workerData } from "node:worker_threads";
import { balance } from "../../src/game/balance.js";
import { settings } from "../../src/game/settings.js";

const keys = { ...balance, ...settings };

function override(entry) {
  const [key, raw, extra] = entry.split("=", 3);
  if (!Object.hasOwn(keys, key))
    throw new Error(`Unknown setting or balance key: ${key}`);
  const value = Number(raw);
  if (extra !== undefined || !raw?.trim() || !Number.isFinite(value))
    throw new TypeError(`Expected a finite number for ${key}`);
  return [key, value];
}

export function overrides(entries) {
  return Object.fromEntries(entries.map((entry) => override(entry)));
}

// Apply balance before the worker loads the bot, which reads the grenade
// radius when its module loads.
export const configured = { ...settings };
const changes = Object.entries(workerData?.measureOverrides ?? {});
for (const [key, value] of changes) {
  if (Object.hasOwn(configured, key)) {
    configured[key] =
      typeof configured[key] === "boolean" ? Boolean(value) : value;
  } else {
    balance[key] = value;
  }
}
