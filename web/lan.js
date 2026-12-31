import { watchPads } from "./pads.js";
import { begin, bits, confirm, seats } from "./rollback.js";

export function enableCopy(field, copy, notice) {
  field.onclick = () => field.select();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      copy.textContent = "Copied!";
    } catch {
      copy.textContent = "Copy link";
      field.select();
      notice.textContent = "Copy the selected link using your keyboard.";
    }
  };
}

export function connect(token, canvas, word, game) {
  const url = new URL("/match/" + token, location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const pending = [];
  let running = false, sent = 0, draw = true;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const proceed = document.querySelector("#proceed");
  const invite = document.querySelector("#invite");
  const grid = document.querySelector("#players");
  const names = ["Blue", "Orange", "Green", "Pink", "Yellow", "Red", "White", "Violet"];
  let id, players, starting, host;
  notice.textContent = "Joining lobby…";
  proceed.hidden = true;
  lobby.onclose = () => {
    if (running) return;
    history.replaceState(null, "", location.pathname + location.search);
    location.reload();
  };
  bits(game, 249, 1);
  game.frame(0);
  game.pause(false);
  lobby.showModal();
  word.remove();

  function showInvites(links) {
    if (!links.length) return;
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
      invite.prepend(network);
    }
    invite.hidden = false;
    enableCopy(field, copy, notice);
  }

  function roster(message) {
    clearTimeout(starting);
    ({ id, players } = message);
    host = id === 0;
    proceed.hidden = !host;
    document.querySelector("#controls").textContent = host
      ? "WASD to move · F to attack · G to throw"
      : "WASD + F/G · Arrows + K/L · Gamepad X to attack, B to throw";
    bits(game, 249, 1);
    seats(game, players, id);
    game.frame(0);
    grid.textContent = names.map((name, i) =>
      `P${i + 1} ${name}: ${i === id ? "You" : players.includes(i) ? "Connected" : "Open"}${i === 0 ? " (Host)" : ""}`
    ).join(". ");
    proceed.disabled = players.length < 2;
    const hint = host
      ? proceed.disabled ? "Share this link with up to seven friends." : "Start when everyone is here."
      : "Waiting for fighter selection.";
    notice.textContent = `${players.length}/8 connected · ${hint}`;
  }

  proceed.onclick = () => {
    if (!host) return;
    if (socket.readyState !== WebSocket.OPEN) return stop();
    proceed.disabled = true;
    notice.textContent = "Opening fighter selection…";
    starting = setTimeout(stop, 10000);
    socket.send("start");
  };

  // Time one input until the server confirms it, including the wait for its tick.
  let probe = 0, sentAt = 0;
  function sendInput(input) {
    const data = JSON.stringify([++sent, input]);
    socket.send(data);
    if (canvas.traffic) {
      canvas.traffic.up += data.length;
      canvas.traffic.sent++;
    }
  }

  function sample() {
    if (socket.readyState !== WebSocket.OPEN) return;
    const input = canvas.netInput;
    pending.push(input);
    if (pending.length > 12) pending.shift();
    sendInput(input);
    if (!probe) {
      probe = sent;
      sentAt = performance.now();
    }
  }

  const socket = new WebSocket(url);
  socket.onmessage = ({ data }) => {
    try {
      const message = JSON.parse(data);
      if (message.invites) return showInvites(message.invites);
      if (message.players) return roster(message);
      if (message.seed) {
        clearTimeout(starting);
        running = true;
        game.pause(true);
        lobby.close();
        canvas.focus();
        begin(game, message.seed, players, id);
        watchPads(game.tell);
        game.frame(0);
        sample();
        return;
      }
      const [masks, goal, sequences, state] = message;
      const outstanding = sent - sequences[id];
      // Match packets contain only ASCII numbers and punctuation, one byte per character.
      if (canvas.traffic) {
        canvas.traffic.down += data.length;
        canvas.traffic.received++;
      }
      if (probe && sequences[id] >= probe) {
        canvas.ping = Math.round(performance.now() - sentAt);
        probe = 0;
      }
      pending.splice(0, Math.max(0, pending.length - outstanding));
      confirm(game, masks, goal);
      for (const [i, mask] of pending.entries()) bits(game, 256 + 8 * i, 128 | (mask & 127));
      // Catch up on every server tick, but only draw once per display frame.
      if (draw) {
        draw = false;
        requestAnimationFrame(() => { draw = true; });
      } else bits(game, 255, 1);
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
    if (running && socket.readyState === WebSocket.OPEN) sendInput(128);
  }
  addEventListener("blur", release);

  function stop(event) {
    clearTimeout(starting);
    running = false;
    socket.close();
    lobby.classList.add("offline");
    if (!lobby.open) lobby.showModal();
    grid.textContent = "";
    invite.hidden = true;
    notice.textContent = event?.reason || "Disconnected. Rejoin using the same link.";
    proceed.hidden = proceed.disabled = false;
    proceed.textContent = "Rejoin lobby";
    proceed.onclick = () => location.reload();
  }

  socket.onclose = stop;
  addEventListener("pagehide", () => socket.close());
  addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
}
