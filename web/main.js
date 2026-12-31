// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { connect, enableCopy } from "./lan.js";
import { start } from "./playlet.js";
import { watchPads } from "./pads.js";

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
const roomHash = /^#(host|guest)=([a-f0-9-]{36})$/;
const direct = /^#direct-(host|join)$/.exec(location.hash)?.[1];
const room = roomHash.exec(location.hash) || direct;
const stats = document.querySelector("#stats");
const rate = document.querySelector("#rate");
const traffic = document.querySelector("#traffic");
let frames = 0, refresh;
canvas.stats = enabled => {
  if (!enabled) {
    if (!stats.hidden) {
      stats.hidden = true;
      clearInterval(refresh);
      canvas.traffic = null;
    }
    return;
  }
  if (stats.hidden) {
    stats.hidden = false;
    rate.textContent = "FPS …";
    traffic.hidden = true;
    if (room) canvas.traffic = { down: 0, up: 0, received: 0, sent: 0 };
    let since = performance.now();
    frames = 0;
    refresh = setInterval(() => {
      const now = performance.now();
      const ms = now - since;
      const fps = Math.round(frames * 1000 / ms);
      const net = canvas.traffic;
      if (net) {
        rate.textContent = `Ping: ${frames ? canvas.ping ?? "—" : "—"} ms     ${fps} FPS`;
        traffic.hidden = false;
        const column = (bytes, messages) =>
          `${(bytes / ms).toFixed(2)} KB/s\n${Math.round(messages * 1000 / ms)} msgs/s`;
        traffic.children[0].textContent = column(net.down, net.received);
        traffic.children[1].textContent = column(net.up, net.sent);
        net.down = net.up = net.received = net.sent = 0;
      } else rate.textContent = `${fps} FPS · Local`;
      frames = 0;
      since = now;
    }, 500);
  }
  frames++;
};

// Fragment-only navigation keeps the old document and its socket alive.
addEventListener("hashchange", () => {
  if (room || roomHash.test(location.hash) || location.hash.startsWith("#direct-")) location.reload();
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
    const hint = menu.querySelector(".hint");
    const cloud = menu.querySelector("#cloudflare");
    const share = menu.querySelector("#share");
    const guest = share.querySelector("input");
    const copy = share.querySelector("button");
    enableCopy(guest, copy, hint);
    cloud.hidden = false;
    hint.textContent = "Cloudflare shares the game publicly until Ctrl+C.";
    cloud.onclick = async () => {
      cloud.disabled = true;
      share.hidden = true;
      hint.textContent = "Connecting to Cloudflare…";
      try {
        const response = await fetch("/cloudflare", { method: "POST", redirect: "error" });
        if (!response.ok) throw new Error("Hosting unavailable");
        const links = await response.json();
        const url = URL.parse(links.host);
        if (!url || url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
            url.username || url.password || roomHash.exec(url.hash)?.[1] !== "host") {
          throw new Error("Invalid host link");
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
        hint.textContent = "Couldn’t connect. Check that cloudflared is installed and try again.";
      } finally {
        cloud.disabled = false;
      }
    };
  }
  for (const button of menu.querySelectorAll("[data-direct]")) {
    button.disabled = !window.RTCPeerConnection;
    button.onclick = () => { location.hash = "direct-" + button.dataset.direct; };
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
    connect(direct ? null : room[2], canvas, word, game, direct);
  } else {
    multiplayer(game);
    word.remove();
  }
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with ${direct ? "WebRTC, " : room ? "WebSockets, " : ""}WebGL 2 and WebAssembly.`;
}
