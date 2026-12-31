// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { start } from "./playlet.js";
import { watchPads } from "./pads.js";

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
const room = /^#(host|guest)=([a-f0-9-]{36})$/.exec(location.hash);
try {
  let game = null;
  if (!room) watchPads((...words) => game?.tell(...words));
  game = await start(canvas, "./game.wasm", { prefix: "delta-blade-2701.", chance: room ? 1 : Number(asked.get("chance") ?? 0) });
  if (room) game.pause(true);
  window.game = game;
  canvas.focus();
  if (room) {
    const { connect } = await import("./lan.js");
    connect(room[2], canvas, word, game, room[1] === "host");
  } else word.remove();
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with ${room ? "WebSockets, " : ""}WebGL 2 and WebAssembly.`;
}
