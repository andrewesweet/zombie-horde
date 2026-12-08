import { defineConfig } from "vitest/config";
import { isConsoleLogAllowed } from "./scripts/test-console.js";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
      exclude: [
        "node_modules/**",
        "dist/**",
        "coverage/**",
        "reports/**",
        ".git/**",
        ".stryker-tmp/**",
        "test/**",
        "**/*.{test,spec}.{js,mjs,cjs,jsx,ts,mts,cts,tsx}",
        "**/*.d.{ts,mts,cts}",
      ],
      reporter: ["text", "json"],
      thresholds: {
        "src/core/**/*.{ts,mts,cts,tsx}": { lines: 100, branches: 100 },
      },
    },
    onConsoleLog: isConsoleLogAllowed,
  },
});
