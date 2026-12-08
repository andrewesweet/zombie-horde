import { afterEach, expect, it, vi } from "vitest";
import fixtures from "../../fixtures/replays.json";
import type { Replay } from "../../src/game/record.js";
import { selfcheck } from "../../src/browser/selfcheck.js";

function page() {
  class Element {
    textContent = "";
    style: Record<string, string> = {};
    dataset: Record<string, string> = {};
    children: Element[] = [];
    get firstElementChild(): Element | undefined {
      return this.children.at(0);
    }
    get lastElementChild(): Element | undefined {
      return this.children.at(-1);
    }
    setAttribute(): void {
      return;
    }
    append(...elements: Element[]): void {
      this.children.push(...elements);
    }
  }
  vi.stubGlobal("document", { createElement: () => new Element() });
  return new Element();
}

function output(root: ReturnType<typeof page>): {
  status: string | undefined;
  text: string | undefined;
} {
  const panel = root.firstElementChild;
  return {
    status: panel?.dataset["status"],
    text: panel?.lastElementChild?.textContent,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// Intent: ?selfcheck reports whether the fixed replays match in the visitor's browser.
it("reports matching replays and their first mismatch", () => {
  const replays = fixtures as unknown as readonly Replay[];
  const passing = page();
  selfcheck(passing as unknown as HTMLElement, replays);
  expect(output(passing)).toEqual({
    status: "pass",
    text: "Passed: 2 fixed replays match.",
  });
  const first = replays[0];
  if (!first) throw new Error("The fixed replay is missing");
  const failing = page();
  selfcheck(failing as unknown as HTMLElement, [
    { ...first, initial: "wrong" },
  ]);
  expect(output(failing)).toEqual({
    status: "fail",
    text: "Failed: Replay differs at initial state",
  });
});
