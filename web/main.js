// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { connect, enableCopy } from "./lan.js";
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
    const cloud = menu.querySelector("#cloudflare");
    const share = menu.querySelector("#share");
    const guest = share.querySelector("input");
    const copy = share.querySelector("button");
    enableCopy(guest, copy, hint);
    host.hidden = cloud.hidden = false;
    hint.textContent = "LAN is for trusted networks. Cloudflare shares the game publicly until Ctrl+C.";
    host.onclick = cloud.onclick = async event => {
      const online = event.currentTarget === cloud;
      host.disabled = cloud.disabled = true;
      share.hidden = true;
      hint.textContent = online ? "Connecting to Cloudflare…" : "Starting LAN lobby…";
      try {
        const response = await fetch(online ? "/cloudflare" : "/host", { method: "POST", redirect: "error" });
        if (!response.ok) throw new Error("Hosting unavailable");
        const links = online ? await response.json() : { host: await response.text() };
        const url = URL.parse(links.host);
        if (!url || url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
            url.username || url.password || roomHash.exec(url.hash)?.[1] !== "host") {
          throw new Error("Invalid host link");
        }
        if (!online) {
          if (menu.open) location.assign(url);
          return;
        }
        const invite = URL.parse(links.guest);
        if (!invite || invite.protocol !== "https:" || invite.username || invite.password ||
            roomHash.exec(invite.hash)?.[1] !== "guest") throw new Error("Invalid guest link");
        guest.value = invite.href;
        copy.textContent = "Copy link";
        share.querySelector("#open-lobby").onclick = () => location.assign(url);
        share.hidden = false;
        hint.textContent = "Open your lobby after sharing. New links may take a minute to work.";
      } catch {
        hint.textContent = online ? "Couldn’t connect. Check that cloudflared is installed and try again."
          : "Couldn’t host. Check your network and run npm start.";
      } finally {
        host.disabled = cloud.disabled = false;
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
    connect(room[2], canvas, word, game, room[1] === "host");
  } else {
    multiplayer(game);
    word.remove();
  }
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with ${room ? "WebSockets, " : ""}WebGL 2 and WebAssembly.`;
}
