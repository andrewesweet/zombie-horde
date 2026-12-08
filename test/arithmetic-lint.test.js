import { ESLint } from "eslint";
import { expect, it } from "vitest";

// Intent: the deterministic-runs plan bans engine-dependent simulation maths.
it("rejects nonportable maths and clocks in simulation files", async () => {
  const lint = new ESLint();
  for (const expression of [
    "Math.sin(1)",
    "Math.random()",
    "2 ** 3",
    "Date.now()",
    "performance.now()",
    "Math['sin'](1)",
  ]) {
    const [result] = await lint.lintText(
      `export const value = ${expression};`,
      { filePath: "src/core/arithmetic.ts" },
    );
    expect(
      result?.messages.some(
        (message) => message.ruleId === "no-restricted-syntax",
      ),
    ).toBe(true);
  }
  const [allowed] = await lint.lintText(
    "export const value = Math.sqrt(4) + Math.floor(1.5);",
    { filePath: "src/core/arithmetic.ts" },
  );
  expect(
    allowed?.messages.some(
      (message) => message.ruleId === "no-restricted-syntax",
    ),
  ).toBe(false);
}, 30_000);
