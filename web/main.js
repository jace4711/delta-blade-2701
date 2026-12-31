// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { start } from "./playlet.js";
import { watchPads } from "./pads.js";

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
try {
  let game = null;
  watchPads((...words) => game?.tell(...words));
  game = await start(canvas, "./game.wasm", { prefix: "delta-blade-2701.", chance: Number(asked.get("chance") ?? 0) });
  window.game = game;
  word.remove();
  canvas.focus();
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with WebGL 2 and WebAssembly.`;
}
