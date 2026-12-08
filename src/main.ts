import { start } from "./browser/start.js";

const root = document.querySelector("main");
if (root) {
  try {
    await start(root);
  } catch (error) {
    root.textContent =
      "Zombie Horde could not start. It needs a browser with WebGL.";
    root.style.color = "#fff";
    throw error;
  }
}
