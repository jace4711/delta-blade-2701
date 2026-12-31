import { directRoom, LEVELS } from "./peer.js";
import { watchPads } from "./pads.js";
import { begin, bits, confirm, controls, NEWS, seats } from "./rollback.js";

export function enableCopy(field, copy, notice) {
  const label = copy.textContent;
  field.onclick = () => field.select();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      copy.textContent = "Copied!";
    } catch {
      copy.textContent = label;
      field.select();
      notice.textContent = "Copy the selected text using your keyboard.";
    }
  };
}

export function connect(token, canvas, word, game, direct) {
  const pending = [];
  let running = false, sent = 0, draw = true;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const rejoin = document.querySelector("#rejoin");
  const lock = document.querySelector("[value=lock]");
  const invite = document.querySelector("#invite");
  const kicks = document.querySelector("#kicks");
  const grid = document.querySelector("#players");
  const names = ["Blue", "Orange", "Green", "Pink", "Yellow", "Red", "White", "Violet"];
  const choices = document.querySelector("#picks");
  let id, players, picks, guests, cpus, starting, host, generation, successor;
  function choose(command) {
    if (!choices.hidden && !starting && !running && socket.readyState === WebSocket.OPEN) socket.send(command);
  }
  for (const button of choices.querySelectorAll("button")) button.onclick = () => choose(button.value);
  const keys = new Map([
    ["KeyW", "fighter"], ["KeyS", "fighter"], ["ArrowUp", "fighter"], ["ArrowDown", "fighter"],
    ["KeyA", "previous"], ["ArrowLeft", "previous"], ["KeyD", "next"], ["ArrowRight", "next"],
  ]);
  lobby.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches("input:not([readonly]), select")) return;
    if (event.target.readOnly && event.code.startsWith("Arrow")) return;
    if (host && event.code === "KeyK") {
      const target = kicks.querySelector("button:hover") ?? kicks.querySelector("button:focus");
      if (target && !event.repeat) choose(target.value);
      return;
    }
    if (event.code === "Enter" && event.target.matches("button:not(#picks button)")) return;
    const command = (host ? event.code === "Enter" : ["KeyF", "KeyK"].includes(event.code)) ? "lock" : keys.get(event.code);
    if (!command) return;
    event.preventDefault();
    if (!event.repeat) choose(command);
  });
  notice.textContent = "Joining lobby…";
  rejoin.onclick = () => location.reload();
  const leave = document.querySelector("#leave");
  function leaveRoom() {
    history.replaceState(null, "", location.pathname + location.search);
    location.reload();
  }
  lobby.onclose = () => { if (!running && !lobby.open) leaveRoom(); };
  leave.onclick = leaveRoom;
  addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.repeat && !leave.hidden) {
      event.preventDefault();
      leaveRoom();
    }
  });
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
    ({ id, players, picks, guests, cpus, generation, successor } = message);
    host = id === 0;
    // The next match did not follow at once after all.
    if (!lobby.open) {
      game.pause(false);
      lobby.showModal();
    }
    const ready = new Set(message.ready);
    choices.hidden = false;
    bits(game, 249, 1);
    seats(game, players, id, picks, guests, cpus);
    for (const player of ready) bits(game, 356 + player * 8, 1);
    game.frame(0);
    const roster = new Map(players.map((player, index) => [player, picks[index]]));
    const descriptions = names.map((_, i) => {
      const pick = roster.get(i);
      if (pick === undefined && cpus?.[i]) return `P${i + 1} CPU ${LEVELS[cpus[i]]}`;
      if (pick === undefined) return `P${i + 1} ${guests ? i <= guests ? "CPU" : "Closed" : "Open"}`;
      const role = i === id ? "You" : "Connected";
      const fighter = pick >= names.length ? "Oni" : "Ronin";
      return `P${i + 1} ${names[pick % names.length]}: ${role}${i === 0 ? " (Host)" : ""}, ${fighter}${ready.has(i) ? ", ready" : ""}`;
    });
    grid.textContent = descriptions.join(". ");
    kicks.hidden = !host || players.length < 2;
    const commands = message.kicks ?? [];
    for (const button of [...kicks.children]) {
      if (!commands.includes(button.value)) {
        if (button === document.activeElement) notice.focus();
        button.remove();
      }
    }
    for (const [index, command] of commands.entries()) {
      const player = players[index + 1];
      let button = Array.from(kicks.children).find(b => b.value === command);
      if (!button) {
        button = document.createElement("button");
        button.value = command;
        button.style.setProperty("--col", player % 4);
        button.style.setProperty("--row", Math.floor(player / 4));
        const label = document.createElement("span");
        label.textContent = "Kick P" + (player + 1);
        button.append(label);
        button.onclick = event => {
          button.focus();
          if (event.target === label || !event.detail) choose(command);
        };
        kicks.append(button);
      }
      button.setAttribute("aria-label", "Kick " + descriptions[player]);
    }
    lock.textContent = ready.has(id) ? "Unlock" : "Lock in";
    const bots = guests || cpus?.some(Boolean);
    const hint = players.length < 2
      ? bots ? "Lock in to play against CPUs" : "Waiting for guests"
      : host ? "Enter to lock · Highlight a guest and press K or click Kick" : "F or K to lock";
    notice.textContent = `${ready.size}/${players.length} ready · ${hint}`;
    if ((bots || players.length >= 2) && ready.size === players.length) starting = setTimeout(stop, 10000);
  }

  // Time one input until the server confirms it, including the wait for its tick.
  let probe = 0, sentAt = 0;
  let lastInput, lastSample = 0, lastMasks, leader = 0;
  const unconfirmed = [];
  let attempts = 0, firstSent = 0, round = 0;
  function sendInput(input) {
    if (input !== undefined) {
      lastInput = input;
      sent++;
      if (!unconfirmed.length) firstSent = lastSample;
      unconfirmed.push(input);
      attempts = 0;
    }
    if (!unconfirmed.length) return;
    const channel = socket.inputs;
    const fast = channel?.readyState === "open" && channel.bufferedAmount <= 65536 &&
      input !== 128 && unconfirmed.length < 10 && lastSample - firstSent < 200;
    if (fast && attempts >= 3) return;
    const packet = [sent - unconfirmed.length + 1, ...unconfirmed];
    if (round) packet.unshift(round);
    const data = JSON.stringify(packet);
    // Flush reliably on blur, congestion or a prolonged gap in acknowledgments.
    if (fast) {
      channel.send(data);
      attempts++;
    } else {
      socket.send(data);
      unconfirmed.length = 0;
    }
    if (canvas.traffic) {
      canvas.traffic.up += data.length;
      canvas.traffic.sent++;
    }
  }

  function sample() {
    if (socket.readyState !== WebSocket.OPEN) return;
    const input = canvas.netInput;
    lastSample = performance.now();
    // The server holds guest buttons. Keep sampling locally and refresh idle ping once a second.
    const transmit = host || input !== lastInput || (!probe && lastSample - sentAt >= 1000);
    pending.push({ input, seq: transmit ? sent + 1 : undefined });
    if (pending.length > 12) pending.shift();
    sendInput(transmit ? input : undefined);
    if (!transmit) return;
    if (!probe) {
      probe = sent;
      sentAt = lastSample;
    }
  }

  function predict() {
    for (const [i, { input }] of pending.entries()) bits(game, 256 + 8 * i, 128 | (input & 127));
  }

  function guestFrame() {
    if (!running || host) return;
    try {
      // Fill gaps between confirmations without advancing the authoritative match.
      if (draw && performance.now() - lastSample >= Math.floor(1000 / 60)) {
        if (lastMasks) controls(game, lastMasks, leader);
        predict();
        game.frame(0);
        sample();
      }
      draw = true;
      requestAnimationFrame(guestFrame);
    } catch (error) {
      console.error(error);
      stop();
    }
  }

  function openSocket() {
    const url = new URL("/match/" + token, location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    return new WebSocket(url);
  }
  const socket = direct ? directRoom(direct, token, enableCopy, showInvites) : openSocket();
  if (direct === "quick") socket.migrate = () => {
    if (running || !players || host) return;
    const snapshot = { generation, pick: picks[players.indexOf(id)], first: successor === id };
    clearTimeout(starting);
    starting = players = undefined;
    round = 0;
    choices.hidden = true;
    grid.textContent = "";
    notice.textContent = "Host left · Reconnecting lobby…";
    notice.focus();
    return snapshot;
  };
  socket.onresume = () => {
    pending.length = unconfirmed.length = 0;
    lastInput = lastMasks = undefined;
    sent = probe = 0;
    draw = true;
    round = running && direct === "quick" && !socket.isHost ? 1 : 0;
  };
  // Says what is wrong with the host, and lets a guest leave instead of waiting.
  const news = document.querySelector("#news");
  let newsTimer, seenAt = 0, movedAt = 0, lastTick, stuck = false;
  function say(text, seconds) {
    clearTimeout(newsTimer);
    news.textContent = text;
    news.hidden = !text;
    if (seconds) newsTimer = setTimeout(() => say(""), seconds * 1000);
  }
  socket.onhost = leader => {
    if (!running) return;
    seenAt = movedAt = performance.now();
    if (leader === undefined) {
      leave.hidden = false;
      return say("The host left. Finding a new host…");
    }
    leave.hidden = true;
    say(socket.isHost ? "The host left. You are the host now. If the game is paused, press Enter to go on."
      : `The host left. P${leader + 1} is the host now.`, 8);
  };
  setInterval(() => {
    if (!running || host || socket.isHost || socket.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    const silent = now - seenAt > 2000;
    // Longer than a replay, in which the match stands still too.
    if (silent || now - movedAt > 4000) {
      stuck = true;
      leave.hidden = false;
      say(silent ? "The host does not answer. Waiting… You can leave with Escape." : "The host paused the game. You can leave with Escape.");
    } else if (stuck) {
      stuck = false;
      leave.hidden = true;
      say("");
    }
  }, 500);

  const padCommands = new Map([
    [0, "lock"], [2, "lock"], [9, "lock"],
    [12, "fighter"], [13, "fighter"], [14, "previous"], [15, "next"],
    [20, "previous"], [21, "next"], [22, "fighter"], [23, "fighter"],
  ]);
  watchPads((type, code) => {
    if (running) return game.tell(type, code);
    const command = padCommands.get((code - 64) % 32);
    if (type === 8 && command) choose(command);
  });
  function validHostMessage(message) {
    const uint = n => Number.isInteger(n) && n >= 0 && n < 2 ** 32;
    if (!running) {
      if (message.players) {
        const list = message.players;
        return Array.isArray(list) && list.length <= 8 && list[0] === 0 &&
          list.every((n, i) => uint(n) && n < 8 && (!i || n > list[i - 1])) &&
          (message.guests === undefined ||
            (uint(message.guests) && message.guests < 8 && message.guests >= list.at(-1))) &&
          (direct !== "quick" || (Array.isArray(message.cpus) && message.cpus.length === 8 && message.cpus.every(n => uint(n) && n < LEVELS.length) && uint(message.generation) && message.successor > 0 && list.includes(message.successor))) &&
          message.id > 0 && list.includes(message.id) && !message.invites;
      }
      const next = message.next;
      return players && uint(message.seed) && message.seed && !message.invites &&
        (next === undefined || (uint(next?.arena) && next.arena <= 10 && uint(next.goal) && next.goal >= 1 && next.goal <= 9));
    }
    if (!Array.isArray(message) || (message.length !== 4 && message.length !== 5)) return false;
    const [masks, goal, sequences, state, owner = 0] = message;
    return owner === (socket.leader ?? 0) && Array.isArray(masks) && masks.length === 8 &&
      masks.every((n, i) => n === null ? i !== owner && i !== id : uint(n) && n < (i === owner ? 2 ** 26 : 256)) &&
      uint(goal) && goal <= NEWS && Array.isArray(sequences) && sequences.length === 8 &&
      sequences.every(uint) && sequences[id] <= sent && typeof state === "string";
  }

  socket.onmessage = ({ data }) => {
    try {
      if (typeof data !== "string" || data.length > 65536) throw new Error("Invalid packet");
      const message = JSON.parse(data);
      if (direct && !socket.isHost && !validHostMessage(message)) throw new Error("Invalid host message");
      if (message.invites) return showInvites(message.invites);
      if (message.players) {
        if (!Array.isArray(message.picks) || message.picks.length !== message.players.length ||
            !message.picks.every(n => Number.isInteger(n) && n >= 0 && n < 16)) throw new Error("Invalid picks");
        if (message.ready !== undefined && (!Array.isArray(message.ready) || message.ready.length > message.players.length ||
            !message.ready.every(i => message.players.includes(i)))) throw new Error("Invalid ready seats");
        socket.roster?.(message);
        return roster(message);
      }
      if (message.seed) {
        clearTimeout(starting);
        starting = undefined;
        if (direct === "quick" && !host) round++;
        leader = 0;
        running = true;
        stuck = false;
        seenAt = movedAt = performance.now();
        say("");
        game.pause(true);
        lobby.close();
        canvas.focus();
        socket.seed?.(message.seed, message.next);
        begin(game, message.seed, players, id, false, picks, guests, direct === "quick", cpus, message.next);
        game.frame(0);
        sample();
        if (!host) requestAnimationFrame(guestFrame);
        return;
      }
      const [masks, goal, sequences, state] = message;
      // Match packets contain only ASCII numbers and punctuation, one byte per character.
      if (canvas.traffic) {
        canvas.traffic.down += data.length;
        canvas.traffic.received++;
      }
      if (probe && sequences[id] >= probe) {
        canvas.ping = Math.round(performance.now() - sentAt);
        probe = 0;
      }
      if (unconfirmed.length) {
        unconfirmed.splice(0, Math.max(0, unconfirmed.length - (sent - sequences[id])));
      }
      // Each confirmed tick consumes one held sample, or everything through the latest acknowledged change.
      const index = pending.findLastIndex(({ seq }) => seq !== undefined && seq <= sequences[id]);
      if (index >= 0) pending.splice(0, index + 1);
      else if (pending[0]?.seq === undefined) pending.shift();
      lastMasks = masks;
      leader = message[4] ?? 0;
      if (!host && id === leader) draw = true;
      host = id === leader;
      confirm(game, masks, goal, leader);
      // Catch up on every server tick, but only draw once per display frame.
      const drawn = draw;
      if (drawn) {
        predict();
        draw = false;
        if (host) requestAnimationFrame(() => { draw = true; });
      } else bits(game, 255, 1);
      game.frame(1 / 60);
      if (canvas.netState !== state) throw new Error("Match diverged from server");
      socket.confirmed?.(message);
      // Only a fight has a tick. In the menus of the host nothing is stuck.
      const tick = Number(state.split(",")[0]);
      seenAt = performance.now();
      if (tick !== lastTick || Number.isNaN(tick)) movedAt = seenAt;
      lastTick = tick;
      if (!stuck) leave.hidden = !state.startsWith("pick,");
      if (direct === "quick" && state.startsWith("quick-")) {
        running = stuck = false;
        say("");
        leave.hidden = true;
        // The reopened dialog may consume the keyup that follows Escape.
        release();
        unconfirmed.length = 0;
        sent = probe = 0;
        lastInput = lastMasks = undefined;
        draw = true;
        players = undefined;
        choices.hidden = true;
        // The next match follows at once when someone joined.
        if (state !== "quick-end") return;
        game.pause(false);
        lobby.showModal();
        return;
      }
      if (host || drawn || canvas.netInput !== lastInput) sample();
    } catch (error) {
      console.error(error);
      stop();
    }
  };

  function release() {
    pending.length = 0;
    game.tell(12);
    if (running && socket.readyState === WebSocket.OPEN) sendInput(128);
  }
  addEventListener("blur", release);

  function stop(event) {
    if (lobby.classList.contains("offline")) return;
    clearTimeout(starting);
    leave.hidden = true;
    say("");
    running = false;
    socket.close();
    lobby.classList.add("offline");
    if (!lobby.open) lobby.showModal();
    grid.textContent = "";
    choices.hidden = kicks.hidden = true;
    invite.hidden = true;
    document.querySelector("#direct").hidden = true;
    notice.textContent = event?.reason || (direct ? "Disconnected. Rejoin with a room code." : "Disconnected. Rejoin using the same link.");
    rejoin.hidden = false;
  }

  socket.onclose = stop;
  addEventListener("pagehide", () => socket.close());
  addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
}
