import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// everystate takes TLC's command line and exit codes, and needs no Java. Unlike
// TLC, its -simulate files leave out steps that change nothing. Its package
// exports only the WebAssembly build, so find its command beside that.
const everystate = fileURLToPath(
  new URL("../bin/everystate.mjs", import.meta.resolve("everystate")),
);

export async function tlc(directory, options, stdio = "inherit") {
  execFileSync(process.execPath, [everystate, "-workers", "1", ...options], {
    cwd: directory,
    stdio,
  });
}
