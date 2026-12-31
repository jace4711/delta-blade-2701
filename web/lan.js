import { watchPads } from "./pads.js";
import { begin, bits, confirm } from "./rollback.js";

export function connect(token, canvas, word, game, host) {
  const url = new URL("/match/" + token, location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  const pending = [];
  let running = false, sent = 0, starting, drawing = false;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const proceed = document.querySelector("#proceed");
  const invite = document.querySelector("#invite");
  const other = document.querySelector(host ? "#guest-state" : "#host-state");
  document.querySelector(host ? "#host-state" : "#guest-state").textContent = "You";
  document.querySelector("#controls").textContent = host
    ? "WASD to move · F to attack · G to throw"
    : "Arrows to move · K to attack · L to throw";
  other.textContent = "Waiting";
  other.parentElement.classList.add("waiting");
  notice.textContent = host ? "Send your friend the guest link and keep this tab open." : "Waiting for the host to open the lobby.";
  proceed.hidden = !host;
  lobby.oncancel = (event) => event.preventDefault();
  // Playlet listens on window, including while the dialog has focus.
  lobby.onkeydown = lobby.onkeyup = (event) => event.stopPropagation();
  bits(game, 249, 1);
  game.frame(0);
  lobby.showModal();
  word.remove();

  function showInvites(links) {
    if (!host || !links.length) return;
    const field = invite.querySelector("input");
    const copy = invite.querySelector("button");
    field.value = links[0];
    if (links.length > 1) {
      const network = document.createElement("select");
      network.setAttribute("aria-label", "Network address");
      for (const link of links) network.add(new Option(new URL(link).hostname, link));
      network.onchange = () => {
        field.value = network.value;
        copy.textContent = "Copy link";
      };
      invite.before(network);
    }
    invite.hidden = false;
    field.onclick = () => field.select();
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        copy.textContent = "Copied!";
      } catch {
        field.select();
        notice.textContent = "Copy the selected link using your keyboard.";
      }
    };
  }

  function ready() {
    other.textContent = "Connected";
    other.parentElement.classList.remove("waiting");
    notice.textContent = host ? "Both players connected. Choose your fighters." : "Connected. Waiting for the host to open fighter selection.";
    if (host) {
      proceed.disabled = false;
      proceed.onclick = () => {
        if (socket.readyState !== WebSocket.OPEN) return stop();
        proceed.disabled = true;
        notice.textContent = "Opening fighter selection…";
        starting = setTimeout(stop, 10000);
        socket.send("start");
      };
    }
  }

  function sample() {
    if (socket.readyState !== WebSocket.OPEN) return;
    const input = canvas.netInput;
    pending.push(input);
    if (pending.length > 12) pending.shift();
    socket.send(JSON.stringify([++sent, input]));
  }

  socket.onmessage = ({ data }) => {
    try {
      const message = JSON.parse(data);
      if (message.invites) return showInvites(message.invites);
      if (message.ready) return ready();
      if (message.seed) {
        clearTimeout(starting);
        running = true;
        lobby.close();
        canvas.focus();
        begin(game, message.seed, !host);
        if (host) watchPads(game.tell);
        game.frame(0);
        sample();
        return;
      }
      const [blue, orange, goal, hostSeq, guestSeq, state] = message;
      const outstanding = sent - (host ? hostSeq : guestSeq);
      pending.splice(0, Math.max(0, pending.length - outstanding));
      confirm(game, blue, orange, goal);
      bits(game, 57, (host ? orange : blue) & 127);
      for (const [i, mask] of pending.entries()) bits(game, 256 + 8 * i, 128 | (mask & 127));
      // Keep every simulation tick, but submit at most one picture per browser refresh.
      if (drawing) bits(game, 248, 1);
      else {
        drawing = true;
        requestAnimationFrame(() => { drawing = false; });
      }
      game.frame(1 / 60);
      if (canvas.netState !== state) throw new Error("Match diverged from server");
      sample();
    } catch (error) {
      console.error(error);
      stop();
    }
  };

  function release() {
    game.tell(12);
    if (running && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify([++sent, 128]));
  }
  if (!host) {
    const keys = new Map(Object.entries({ ArrowLeft: 192, ArrowRight: 193, ArrowUp: 194, ArrowDown: 195, KeyK: 196, KeyL: 197 }));
    for (const type of ["keydown", "keyup"]) {
      addEventListener(type, e => {
        if (!running || !keys.has(e.code) || e.repeat) return;
        if (type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey)) return;
        e.preventDefault();
        game.tell(type === "keydown" ? 8 : 9, keys.get(e.code));
      });
    }
  }
  addEventListener("blur", release);

  function stop() {
    clearTimeout(starting);
    running = false;
    socket.close();
    if (!lobby.open) lobby.showModal();
    other.textContent = "Offline";
    other.parentElement.classList.add("waiting");
    notice.textContent = "Connection closed. Both players can rejoin using the same links.";
    proceed.hidden = proceed.disabled = false;
    proceed.textContent = "Rejoin lobby";
    proceed.onclick = () => location.reload();
  }

  socket.onclose = stop;
  addEventListener("pagehide", () => socket.close());
}
