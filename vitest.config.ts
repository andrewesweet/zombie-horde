import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["src/core/**/*.{ts,mts,cts,tsx}"],
      exclude: [
        "src/core/**/*.{test,spec}.{ts,mts,cts,tsx}",
        "src/core/**/*.d.{ts,mts,cts}",
      ],
      reporter: ["text", "json"],
      thresholds: { lines: 100, branches: 100 },
    },
    onConsoleLog(log, type) {
      if (type === "stderr" || /warn/i.test(log)) {
        throw new Error(`Unexpected console output: ${log}`);
      }
      return true;
    },
  },
});
