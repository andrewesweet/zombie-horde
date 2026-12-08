import fixtures from "../../fixtures/replays.json";
import type { Replay } from "../game/record.js";
import { playReplay } from "../game/replay.js";

export function selfcheck(
  root: HTMLElement,
  replays: readonly Replay[] = fixtures as unknown as readonly Replay[],
): void {
  const result = document.createElement("section");
  const title = document.createElement("h1");
  const message = document.createElement("p");
  title.textContent = "Zombie Horde self-check";
  result.setAttribute("role", "status");
  result.style.color = "white";
  result.style.fontFamily = "sans-serif";
  result.style.maxWidth = "36rem";
  result.style.padding = "1.5rem";
  result.append(title, message);
  root.append(result);
  try {
    for (const replay of replays) playReplay(replay);
    result.dataset["status"] = "pass";
    message.textContent = `Passed: ${String(replays.length)} fixed replays match.`;
  } catch (error) {
    result.dataset["status"] = "fail";
    message.textContent = `Failed: ${error instanceof Error ? error.message : String(error)}`;
  }
}
