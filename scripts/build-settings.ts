import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createLogger, defineConfig } from "vite";

const logger = createLogger();
const failOnWarning = (message: string): never => {
  throw new Error(`Build warning: ${message}`);
};
logger.warn = failOnWarning;
logger.warnOnce = failOnWarning;

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(directory, entry.name);
    return entry.isDirectory() ? files(name) : name;
  });
}

const hash = createHash("sha256");
const sources = [
  "index.html",
  "package-lock.json",
  ...files("src"),
  ...files("fixtures"),
].toSorted((left, right) => left.localeCompare(right, "en"));
for (const file of sources) {
  hash.update(file).update(readFileSync(file));
}
const buildId = hash.digest("hex");

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  // Relative asset paths, so the build runs under the Pages project path.
  base: "./",
  customLogger: logger,
  build: {
    rolldownOptions: {
      onLog(level, log, defaultHandler) {
        if (level === "warn") {
          throw new Error(`Build warning: ${log.message}`);
        }
        defaultHandler(level, log);
      },
    },
  },
});
