import { defineConfig } from "vitest/config";
import { isConsoleLogAllowed } from "./scripts/test-console.js";

// Mutation testing runs the core's own tests, without the slow bot games.
export default defineConfig({
  test: {
    include: ["test/core/*.test.ts"],
    onConsoleLog: isConsoleLogAllowed,
  },
});
