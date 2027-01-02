// Starts the game on the page. What browsers alone can do is here and in `pads.js`; the rest is in Blood.
import { connect } from "./lan.js";
import { start } from "./playlet.js";
import { watchNeurons } from "./neurons.js";
import { watchPads } from "./pads.js";
import { watchRecord } from "./record.js";
import { watchSkill } from "./skill.js";
import { watchFull, watchTouch } from "./touch.js";

const word = document.getElementById("word"), canvas = document.querySelector("canvas");
const asked = new URLSearchParams(location.search);
// Tests look at the picture after it was drawn.
if (asked.has("keep")) canvas.dataset.keep = "yes";
const roomHash = /^#(host|guest)=([a-f0-9-]{36})$/;
const inviteCode = /^#direct-join=([0-9]{6}(?:-[a-f0-9]{32})?)$/.exec(location.hash)?.[1];
const direct = inviteCode ? "join" : /^#direct-(host|join|quick|campaign)$/.exec(location.hash)?.[1];
const room = direct || (location.protocol === "http:" && roomHash.exec(location.hash));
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

function watchVersion() {
  const update = document.querySelector("#update");
  update.onclick = () => location.reload();
  async function check() {
    if (document.hidden || !update.hidden) return;
    try {
      const response = await fetch("./version.txt", { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) return;
      const latest = (await response.text()).trim();
      if (/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(latest) && latest !== update.dataset.version) {
        update.hidden = false;
        clearInterval(timer);
        document.removeEventListener("visibilitychange", check);
      }
    } catch {
      // An offline game can keep playing until the next check.
    }
  }
  const timer = setInterval(check, 60000);
  document.addEventListener("visibilitychange", check);
  check();
}

function multiplayer(game) {
  const menu = document.querySelector("#multiplayer");
  for (const button of menu.querySelectorAll("[data-direct]")) {
    button.disabled = !window.RTCPeerConnection;
    button.onclick = () => { location.hash = "direct-" + button.dataset.direct; };
  }
  canvas.addEventListener("multiplayer", event => {
    if (event.detail !== "campaign") return menu.showModal();
    if (!window.RTCPeerConnection) return alert("Online co-op requires a browser with WebRTC support.");
    location.hash = "direct-campaign";
  });
  menu.onclose = () => {
    game.tell(12, 8, 248, 9, 248);
    game.frame(0);
    canvas.focus();
  };
}
try {
  let game = null;
  // Playlet leaves F3 to the browser's search. Here it is the switch for steering the bots. 60 is its key code.
  if (!room) {
    addEventListener("keydown", event => {
      if (event.key !== "F3") return;
      event.preventDefault();
      if (!event.repeat) game?.tell(1, 60);
    });
    addEventListener("keyup", event => { if (event.key === "F3") game?.tell(2, 60); });
  }
  watchTouch(canvas, (...words) => game?.tell(...words));
  watchFull(canvas);
  if (!room) watchPads((...words) => game?.tell(...words));
  const pageKey = "delta-blade-2701.page." + location.pathname;
  if (room || performance.getEntriesByType("navigation")[0]?.type === "reload") {
    try {
      if (!room) canvas.page = sessionStorage.getItem(pageKey);
      sessionStorage.removeItem(pageKey);
    } catch (error) {
      console.warn("Could not read the previous screen", error);
    }
  }
  game = await start(canvas, new URL("./game.wasm", import.meta.url), { prefix: "delta-blade-2701.", chance: room ? 1 : Number(asked.get("chance") ?? 0) });
  if (room) game.pause(true);
  window.game = game;
  watchNeurons(canvas, game);
  // 420 is the switch for recording, and 61 the key code of F4.
  let importing = false;
  watchSkill(canvas, () => game.tell(12), () => {
    importing = true;
    location.reload();
  }, room);
  watchRecord(canvas, () => game.tell(8, 420, 9, 420), down => game.tell(down ? 1 : 2, 61));
  canvas.focus();
  if (room) {
    let controls;
    watchPads((...event) => controls?.(...event));
    const join = () => { controls = connect(direct ? inviteCode : room[2], canvas, word, game, direct); };
    if (direct && (direct !== "join" || inviteCode)) {
      const consent = document.querySelector("#consent");
      word.textContent = "";
      consent.onclose = () => {
        if (consent.returnValue === "connect") join();
        else location.replace(location.pathname + location.search);
      };
      consent.showModal();
    } else join();
  } else {
    watchVersion();
    multiplayer(game);
    addEventListener("pagehide", () => {
      if (importing) return;
      game.tell(8, 247, 9, 247);
      game.frame(0);
      try {
        if (canvas.page) sessionStorage.setItem(pageKey, canvas.page);
      } catch (error) {
        console.warn("Could not save the current screen", error);
      }
    });
    word.remove();
  }
} catch (error) {
  console.error(error);
  word.textContent = `The game could not start: ${error.message}. It needs a browser with ${direct ? "WebRTC, " : room ? "WebSockets, " : ""}WebGL 2 and WebAssembly.`;
}
