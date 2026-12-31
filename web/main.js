// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { start } from "./playlet.js";
import { watchPads } from "./pads.js";

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
const roomHash = /^#(host|guest)=([a-f0-9-]{36})$/;
const room = roomHash.exec(location.hash);
// Fragment-only navigation keeps the old document and its socket alive.
addEventListener("hashchange", () => {
  if (room || roomHash.test(location.hash)) location.reload();
});
for (const dialog of document.querySelectorAll("dialog")) {
  // Keep text editing and keyboard navigation out of Playlet.
  dialog.onkeydown = dialog.onkeyup = event => event.stopPropagation();
  dialog.querySelector(".back").onclick = () => dialog.close();
}

function multiplayer(game) {
  const menu = document.querySelector("#multiplayer");
  const field = menu.querySelector("input");
  if (location.protocol === "http:" && ["localhost", "127.0.0.1"].includes(location.hostname)) {
    const host = menu.querySelector("#host");
    const hint = menu.querySelector(".hint");
    host.hidden = false;
    hint.textContent = "Host only on a trusted network. Ctrl+C stops sharing.";
    host.onclick = async () => {
      host.disabled = true;
      try {
        const response = await fetch("/host", { method: "POST", redirect: "error" });
        const url = response.ok && URL.parse(await response.text());
        if (!url || url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
            url.username || url.password || roomHash.exec(url.hash)?.[1] !== "host") {
          throw new Error("Hosting unavailable");
        }
        if (menu.open) location.assign(url);
      } catch {
        hint.textContent = "Couldn’t host. Check your network and run npm start.";
      } finally {
        host.disabled = false;
      }
    };
  }
  canvas.addEventListener("multiplayer", () => menu.showModal());
  menu.onclose = () => {
    game.tell(12, 8, 248, 9, 248);
    game.frame(0);
    canvas.focus();
  };
  field.oninput = () => field.setCustomValidity("");
  menu.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const url = URL.parse(field.value);
    const role = url && roomHash.exec(url.hash)?.[1];
    if (!role || !["http:", "https:"].includes(url.protocol) || url.username || url.password ||
        (role === "host" && url.hostname !== "127.0.0.1")) {
      field.setCustomValidity("Paste the full guest link or your private local host link.");
      field.reportValidity();
      return;
    }
    location.assign(url);
  };
}
try {
  let game = null;
  if (!room) watchPads((...words) => game?.tell(...words));
  game = await start(canvas, new URL("./game.wasm", import.meta.url), { prefix: "delta-blade-2701.", chance: room ? 1 : Number(asked.get("chance") ?? 0) });
  if (room) game.pause(true);
  window.game = game;
  canvas.focus();
  if (room) {
    const { connect } = await import("./lan.js");
    connect(room[2], canvas, word, game, room[1] === "host");
  } else {
    multiplayer(game);
    word.remove();
  }
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with ${room ? "WebSockets, " : ""}WebGL 2 and WebAssembly.`;
}
