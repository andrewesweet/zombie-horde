import { runnerImport } from "vite";
import { check, confirm } from "./verification-sync.mjs";

const { module } = await runnerImport("/scripts/screen-buttons.ts", {
  configFile: false,
});
const buttons = module.screenButtons();
const [option, skill, commit, patch, ...command] = process.argv.slice(2);
if (option === "--confirm") confirm(skill, commit, { patch, command }, buttons);
else check(buttons);
console.log("The verification skills match the covered files.");
