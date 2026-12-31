import { watchPads } from "./pads.js";
import { begin, bits, confirm } from "./rollback.js";

export function connect(token, canvas, word, game, host) {
  const url = new URL("/match/" + token, location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  const pending = [];
  let running = false, sent = 0, draw = true;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const proceed = document.querySelector("#proceed");
  const invite = document.querySelector("#invite");
  const grid = document.querySelector("#players");
  const colors = ["#73d6ff", "#ffac60", "#3fe57e", "#ff89cf", "#ffe03a", "#ff747d", "#e4ecff", "#bd98ff"];
  const cards = ["Blue", "Orange", "Green", "Pink", "Yellow", "Red", "White", "Violet"].map((name, i) => {
    const card = grid.querySelector("template").content.firstElementChild.cloneNode(true);
    card.style.color = colors[i];
    card.querySelector("b").textContent = `P${i + 1} · ${name}`;
    grid.append(card);
    return card;
  });
  let id, players;
  document.querySelector("#controls").textContent = host
    ? "WASD to move · F to attack · G to throw"
    : "Arrows to move · K to attack · L to throw";
  notice.textContent = "Joining lobby…";
  proceed.hidden = !host;
  lobby.oncancel = (event) => event.preventDefault();
  // Playlet listens on window, including while the dialog has focus.
  lobby.onkeydown = lobby.onkeyup = (event) => event.stopPropagation();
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

  function roster(message) {
    ({ id, players } = message);
    cards.forEach((card, i) => {
      const here = players.includes(i);
      card.classList.toggle("mine", i === id);
      card.classList.toggle("waiting", !here);
      card.querySelector("span").textContent = i === id ? "You" : here ? "Connected" : "Open";
    });
    proceed.disabled = players.length < 2;
    const hint = host
      ? proceed.disabled ? "Share this link with up to seven friends." : "Start when everyone is here."
      : players.includes(0) ? "The host will choose an arena." : "Waiting for the host.";
    notice.textContent = `${players.length}/8 connected · ${hint}`;
  }

  if (host) proceed.onclick = () => {
    proceed.disabled = true;
    socket.send("start");
  };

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
      if (message.players) return roster(message);
      if (message.seed) {
        running = true;
        lobby.close();
        canvas.focus();
        begin(game, message.seed, players, id);
        if (host) watchPads(game.tell);
        game.frame(0);
        sample();
        return;
      }
      const [masks, goal, sequences, state] = message;
      const outstanding = sent - sequences[id];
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

  function stop(event) {
    running = false;
    socket.close();
    if (!lobby.open) lobby.showModal();
    grid.hidden = true;
    notice.textContent = event?.reason || "Disconnected. Rejoin using the same link.";
    proceed.hidden = proceed.disabled = false;
    proceed.textContent = "Rejoin lobby";
    proceed.onclick = () => location.reload();
  }

  socket.onclose = stop;
  addEventListener("pagehide", () => socket.close());
}
