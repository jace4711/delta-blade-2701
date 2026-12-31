// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
const room = /^#(host|guest)=([a-f0-9-]{36})$/.exec(location.hash);
const guest = room?.[1] === "guest";
try {
  let game = null;
  const watchPads = guest ? null : (await import("./pads.js")).watchPads;
  if (!guest) {
    const { start } = await import("./playlet.js");
    if (!room) watchPads((...words) => game?.tell(...words));
    game = await start(canvas, "./game.wasm", { prefix: "delta-blade-2701.", chance: Number(asked.get("chance") ?? 0) });
    window.game = game;
    canvas.focus();
  }
  if (room) {
    const { connect } = await import("./lan.js");
    connect(room[2], canvas, word, game, watchPads);
  } else word.remove();
} catch (error) {
  console.error(error);
  word.textContent = guest
    ? `Could not join: ${error.message}. Joining requires WebRTC.`
    : `The game could not start: ${error.message}. It needs a browser with ${room ? "WebRTC, " : ""}WebGL 2 and WebAssembly.`;
}
