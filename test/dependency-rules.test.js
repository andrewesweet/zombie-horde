import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cruise } from "dependency-cruiser";
import { expect, it } from "vitest";
import rules from "../.dependency-cruiser.cjs";

async function violations(root) {
  const result = await cruise(["src"], {
    baseDir: root,
    outputType: "json",
    validate: true,
    ruleSet: rules,
  });
  return JSON.parse(result.output).summary.violations.map(
    (item) => item.rule.name,
  );
}

function temporaryGraph() {
  const root = mkdtempSync(path.join(os.tmpdir(), "dependency-rules-"));
  const core = path.join(root, "src/core");
  mkdirSync(core, { recursive: true });
  return { root, core };
}

function sourceFor(edges, toA, toB) {
  return `${edges & toA ? "import './a.ts';" : ""}\n${edges & toB ? "import './b.ts';" : ""}\n`;
}

function isCyclic(edges) {
  return (
    Boolean(edges & 1) || Boolean(edges & 8) || Boolean(edges & 2 && edges & 4)
  );
}

it("rejects every cycle among two core modules in the approved dependency rules", async () => {
  const { root, core } = temporaryGraph();
  try {
    for (let edges = 0; edges < 16; edges += 1) {
      writeFileSync(path.join(core, "a.ts"), sourceFor(edges, 1, 2));
      writeFileSync(path.join(core, "b.ts"), sourceFor(edges, 4, 8));
      const found = await violations(root);
      expect(found.includes("no-cycles")).toBe(isCyclic(edges));
      expect(found).not.toContain("core-is-independent-of-platform");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60_000);

it("rejects direct and indirect core imports from each platform area", async () => {
  const { root, core } = temporaryGraph();
  const shared = path.join(root, "src/shared");
  mkdirSync(shared);
  try {
    for (const area of ["browser", "drawing", "sound"]) {
      mkdirSync(path.join(root, "src", area));
      writeFileSync(
        path.join(root, "src", area, "platform.ts"),
        "export const platform = 1;",
      );
      writeFileSync(
        path.join(core, "mission.ts"),
        `import '../${area}/platform.ts';`,
      );
      expect(await violations(root)).toContain(
        "core-is-independent-of-platform",
      );
      writeFileSync(
        path.join(shared, "adapter.ts"),
        `import '../${area}/platform.ts';`,
      );
      writeFileSync(
        path.join(core, "mission.ts"),
        "import '../shared/adapter.ts';",
      );
      expect(await violations(root)).toContain(
        "core-is-independent-of-platform",
      );
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60_000);
