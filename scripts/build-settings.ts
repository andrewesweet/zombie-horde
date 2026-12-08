import { createLogger, defineConfig } from "vite";

const logger = createLogger();
const failOnWarning = (message: string): never => {
  throw new Error(`Build warning: ${message}`);
};
logger.warn = failOnWarning;
logger.warnOnce = failOnWarning;

export default defineConfig({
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
