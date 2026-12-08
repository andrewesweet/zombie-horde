import { start } from "./browser/start.js";

const root = document.querySelector("main");
if (root) await start(root);
