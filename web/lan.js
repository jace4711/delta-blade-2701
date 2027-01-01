import { directRoom, LEVELS } from "./peer.js";
import { budget, fighters, finished, pickCount, validName, validTarget } from "./match.js";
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
      field.hidden = false;
      field.focus();
      field.select();
      notice.textContent = "Copy the selected text using your keyboard.";
    }
  };
}

// The host folds all samples since the last tick with OR, then holds only movement bits.
export function inputHistory() {
  const samples = [];
  let acknowledged = 0, held = 0;
  return {
    add(input) {
      if (samples.length >= 600) throw new Error("Host stopped acknowledging inputs");
      samples.push(input);
    },
    verify(sequence, mask) {
      const count = sequence - acknowledged;
      if (count < 0 || count > samples.length) return false;
      if (!count) return mask === held;
      const batch = samples.splice(0, count);
      acknowledged = sequence;
      held = batch.at(-1) & 127;
      return mask === batch.reduce((buttons, sample) => buttons | sample, 0);
    },
  };
}

export function connect(token, canvas, word, game, direct) {
  const pending = [];
  let submitted = inputHistory();
  const frames = budget(180, 600), rosters = budget(150, 250);
  let running = false, sent = 0, draw = true;
  const lobby = document.querySelector("#lobby");
  const options = lobby.querySelector("details");
  const mode = lobby.querySelector("#mode");
  const notice = document.querySelector("#notice");
  const rejoin = document.querySelector("#rejoin");
  const lock = document.querySelector("[value=lock]");
  const invite = document.querySelector("#invite");
  const kicks = document.querySelector("#kicks");
  const labels = document.querySelector("#guest-names");
  const tags = document.querySelector("#fighter-names");
  canvas.fighterTags = data => {
    if (!tags.childElementCount) return;
    const { fighters, scores, dx, dy } = JSON.parse(data);
    for (const tag of tags.children) {
      const seat = tag.dataset.seat;
      const score = tag.classList.contains("score");
      const point = score ? scores[seat] : fighters[seat];
      tag.hidden = !point || lastMasks?.[seat] === null;
      if (tag.hidden) continue;
      tag.style.setProperty("--x", score ? point.x + dx : point[0]);
      tag.style.setProperty("--y", score ? 6 + dy : point[1]);
      if (score) {
        tag.style.setProperty("--width", point.width);
        tag.classList.toggle("out", !point.alive);
      }
    }
  };
  const share = document.querySelector("#share-name");
  const playerName = document.querySelector("#player-name");
  const nameKey = "delta-blade-2701.player-name";
  function saveName() {
    const name = playerName.value.trim();
    if (name && !validName(name)) return;
    playerName.defaultValue = name;
    try {
      if (name) localStorage.setItem(nameKey, name);
      else localStorage.removeItem(nameKey);
    } catch { /* The current name still works without storage. */ }
    return name;
  }
  if (direct !== "host" && direct !== "campaign") {
    try {
      const saved = localStorage.getItem(nameKey);
      if (validName(saved)) playerName.defaultValue = saved;
    } catch { /* Storage may be disabled. */ }
    playerName.oninput = () => {
      const name = playerName.value.trim();
      playerName.setCustomValidity(name && !validName(name) ? "Remove control characters from your name." : "");
      if (playerName.form !== share) saveName();
    };
  }
  share.onsubmit = event => {
    event.preventDefault();
    if (host) return;
    const name = saveName();
    if (name === undefined) return;
    choose(name ? "n " + name : "n");
    options.open = false;
    options.querySelector("summary").focus();
  };
  options.ontoggle = () => {
    if (!options.open && playerName.form === share) {
      share.reset();
      playerName.setCustomValidity("");
    }
  };
  const grid = document.querySelector("#players");
  const names = ["Blue", "Orange", "Green", "Pink", "Yellow", "Red", "White", "Violet"];
  const choices = document.querySelector("#picks");
  const capacity = document.querySelector("#capacity");
  const lanCampaign = document.querySelector("#lan-campaign");
  let campaign = false;
  const limit = document.querySelector("#guests");
  const difficulty = document.querySelector("#cpu");
  if (direct !== "quick") limit.add(new Option("Humans only", 0));
  for (let n = 1; n < names.length; n++) limit.add(new Option(n, n));
  limit.value = direct === "quick" ? "7" : "0";
  if (!direct) limit.onchange = difficulty.onchange = () => choose(`cpus ${limit.value} ${difficulty.selectedIndex}`);
  let id, players, picks, guests, cpu, cpus, starting, host, generation, successor;
  function choose(command) {
    if (command === "fighter") {
      try { if (finished(localStorage.getItem("delta-blade-2701.campaign-done"))) command = "any-fighter"; } catch { /* No saves, so no reward. */ }
    }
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
    if (event.code === "Enter" && event.target.matches("button:not(#picks button), summary")) return;
    const command = (host ? event.code === "Enter" : ["KeyF", "KeyK"].includes(event.code)) ? "lock" : keys.get(event.code);
    if (!command) return;
    event.preventDefault();
    if (!event.repeat) choose(command);
  });
  lobby.oncancel = event => {
    if (!choices.hidden && options.open) {
      event.preventDefault();
      options.open = false;
      options.querySelector("summary").focus();
    }
  };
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
    field.hidden = !!direct;
    copy.textContent = "Copy link";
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

  function position(element, player) {
    element.style.setProperty("--col", campaign ? player + 1 : player % 4);
    element.style.setProperty("--row", Math.floor(player / 4));
  }

  function roster(message) {
    ({ id, players, picks, guests, cpus, generation, successor } = message);
    host = id === 0;
    // The next match did not follow at once after all.
    if (!lobby.open) {
      game.pause(false);
      lobby.showModal();
    }
    cpu = message.cpu ?? 1;
    difficulty.selectedIndex = cpu;
    // Quick Play has a button for each bot instead.
    campaign = message.campaign === true;
    capacity.hidden = !host || direct === "quick" || campaign;
    lanCampaign.hidden = !!direct || !host || players.length !== 2 || !!guests;
    if (lanCampaign.hidden) lanCampaign.firstElementChild.checked = false;
    if (!direct) {
      limit.value = String(guests ?? 0);
      for (const option of limit.options) option.disabled = option.value !== "0" && Number(option.value) < players.at(-1);
    }
    const ready = new Set(message.ready);
    if (choices.hidden) options.open = false;
    choices.hidden = false;
    mode.hidden = !campaign;
    bits(game, 249, 1);
    if (campaign) bits(game, 421, 1);
    seats(game, players, id, picks, guests, cpu, cpus);
    for (const player of ready) bits(game, 356 + player * 8, 1);
    game.frame(0);
    const roster = new Map(players.map((player, index) => [player, index]));
    labels.replaceChildren();
    tags.replaceChildren();
    share.hidden = host;
    if (!host) {
      if (playerName.form !== share) share.prepend(playerName);
      share.querySelector("button").textContent = message.names?.[roster.get(id)] ? "Save name" : "Share name";
    }
    const descriptions = (campaign ? names.slice(0, 2) : names).map((_, i) => {
      const index = roster.get(i);
      const pick = picks[index];
      if (pick === undefined && cpus?.[i]) return `P${i + 1} CPU ${LEVELS[cpus[i]]}`;
      if (pick === undefined) return `P${i + 1} ${guests ? i <= guests ? "CPU" : "Closed" : "Open"}`;
      const name = message.names?.[index];
      if (name) {
        const label = document.createElement("bdi");
        label.textContent = name;
        const tag = label.cloneNode(true);
        label.classList.toggle("mine", i === id);
        position(label, i);
        labels.append(label);
        tag.dataset.seat = i;
        tag.hidden = true;
        const score = tag.cloneNode(true);
        tag.className = "fighter";
        score.className = "score";
        tags.append(tag, score);
      }
      const role = i === id ? "You" : "Connected";
      const fighter = fighters[pick >> 3];
      return `P${i + 1} ${names[pick % names.length]}: ${role}${name ? " · " + name : ""}${i === 0 ? " (Host)" : ""}, ${fighter}${ready.has(i) ? ", ready" : ""}`;
    });
    grid.textContent = descriptions.join(". ") + (guests ? `. CPU difficulty: ${difficulty.value}` : "");
    kicks.hidden = !host || players.length < 2;
    const commands = message.kicks ?? [];
    for (const button of [...kicks.children]) {
      if (!commands.includes(button.value)) {
        if (button === document.activeElement) notice.focus();
        button.remove();
      }
    }
    const buttons = new Map(Array.from(kicks.children, button => [button.value, button]));
    for (const [index, command] of commands.entries()) {
      const player = players[index + 1];
      let button = buttons.get(command);
      if (!button) {
        button = document.createElement("button");
        button.value = command;
        position(button, player);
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
  let lastInput, lastSent = 0, lastMasks, leader = 0;
  function sendInput(input) {
    lastInput = input;
    lastSent = performance.now();
    if (direct && !socket.isHost) submitted.add(input);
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

  function predict() {
    for (const [i, mask] of pending.entries()) bits(game, 256 + 8 * i, 128 | (mask & 127));
  }

  function guestFrame() {
    if (!running || host) return;
    try {
      // Fill gaps between confirmations without advancing the authoritative match.
      if (draw && performance.now() - lastSent >= Math.floor(1000 / 60)) {
        if (lastMasks) controls(game, lastMasks, leader);
        predict();
        game.frame(0);
        sample();
      }
      draw = true;
      requestAnimationFrame(guestFrame);
    } catch {
      console.error("Multiplayer stopped");
      stop();
    }
  }

  function openSocket() {
    const url = new URL("/match/" + token, location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    return new WebSocket(url);
  }
  const socket = direct ? directRoom(direct, token, enableCopy, showInvites, saveName) : openSocket();
  if (direct === "quick") socket.migrate = () => {
    if (running || !players || host) return;
    const snapshot = { generation, pick: picks[players.indexOf(id)], first: successor === id };
    clearTimeout(starting);
    starting = players = undefined;
    options.open = true;
    choices.hidden = true;
    grid.textContent = "";
    labels.replaceChildren();
    tags.replaceChildren();
    share.hidden = true;
    notice.textContent = "Host left · Reconnecting lobby…";
    notice.focus();
    return snapshot;
  };
  socket.onresume = () => {
    pending.length = 0;
    lastInput = lastMasks = undefined;
    sent = probe = 0;
    submitted = inputHistory();
    draw = true;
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
  const watch = setInterval(() => {
    if (!running || host || socket.isHost || socket.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    const silent = now - seenAt > 2000;
    // Longer than a replay, in which the match stands still too.
    if (silent || now - movedAt > 4800) {
      stuck = true;
      leave.hidden = false;
      say(silent ? "The host does not answer. Waiting… Press Escape or hold Start to leave." : "The host paused the game. Press Escape or hold Start to leave.");
    } else if (stuck) {
      stuck = false;
      leave.hidden = true;
      say("");
    }
  }, 500);
  // The tests run without a page, and should not wait for this.
  watch.unref?.();

  function validHostMessage(message) {
    const uint = n => Number.isInteger(n) && n >= 0 && n < 2 ** 32;
    if (!running) {
      if (message.players) {
        const { players: list, cpus: bots } = message;
        if (message.campaign !== undefined && (message.campaign !== true || direct === "quick" ||
            message.guests !== undefined || !Array.isArray(list) || list.length !== 2 || list[1] !== 1)) return false;
        if (message.kicks !== undefined || message.seed !== undefined) return false;
        if (direct === "quick") {
          if (!Array.isArray(bots) || bots.length !== 8 || !uint(message.generation) ||
              !bots.every(n => uint(n) && n < LEVELS.length) || message.guests !== undefined) return false;
        } else if (bots !== undefined) return false;
        return Array.isArray(list) && list.length <= 8 && list[0] === 0 &&
          list.every((n, i) => uint(n) && n < 8 && (!i || n > list[i - 1])) &&
          (message.guests === undefined ||
            (uint(message.guests) && message.guests < 8 && message.guests >= list.at(-1))) &&
          (!bots || (list.every(i => !bots[i]) && message.successor > 0 && list.includes(message.successor))) &&
          message.id > 0 && list.includes(message.id) && !message.invites;
      }
      const next = message.next;
      return players && uint(message.seed) && message.seed && !message.invites &&
        (next === undefined || (direct === "quick" && uint(next?.arena) && next.arena <= 11 && uint(next.goal) && next.goal >= 1 && next.goal <= 10));
    }
    if (!Array.isArray(message) || (message.length !== 4 && message.length !== 5)) return false;
    const [masks, goal, sequences, state, owner = 0] = message;
    return owner === (socket.leader ?? 0) && Array.isArray(masks) && masks.length === 8 &&
      masks.every((n, i) => n === null ? i !== owner && i !== id : uint(n) && (i === owner ? validTarget(n >>> 16) : n < 256)) &&
      uint(goal) && (goal <= 10 || (direct === "quick" && goal === NEWS)) && Array.isArray(sequences) && sequences.length === 8 &&
      sequences.every(uint) && sequences[id] <= sent && typeof state === "string" &&
      submitted.verify(sequences[id], masks[id]);
  }

  socket.onmessage = ({ data }) => {
    try {
      if (direct && !socket.isHost && !(running ? frames : rosters)()) throw new Error("Host message limit exceeded");
      if (typeof data !== "string" || data.length > (direct ? 4096 : 65536)) throw new Error("Invalid packet");
      const message = JSON.parse(data);
      if (direct && !socket.isHost && !validHostMessage(message)) throw new Error("Invalid host message");
      if (message.invites) return showInvites(message.invites);
      if (message.players) {
        if (message.cpu !== undefined && (!Number.isInteger(message.cpu) || message.cpu < 0 ||
            message.cpu >= difficulty.options.length)) throw new Error("Invalid CPU difficulty");
        if (!Array.isArray(message.picks) || message.picks.length !== message.players.length ||
            !message.picks.every(n => Number.isInteger(n) && n >= 0 && n < pickCount)) throw new Error("Invalid picks");
        if (message.ready !== undefined && (!Array.isArray(message.ready) || message.ready.length > message.players.length ||
            new Set(message.ready).size !== message.ready.length || !message.ready.every(i => message.players.includes(i)))) throw new Error("Invalid ready seats");
        if (message.names !== undefined && (!Array.isArray(message.names) || message.names.length !== message.players.length ||
            message.names[0] !== "" || !message.names.every(name => name === "" || validName(name)))) throw new Error("Invalid guest names");
        socket.roster?.(message);
        return roster(message);
      }
      if (message.seed) {
        clearTimeout(starting);
        starting = undefined;
        leader = 0;
        running = true;
        stuck = false;
        seenAt = movedAt = performance.now();
        say("");
        game.pause(true);
        lobby.close();
        canvas.focus();
        socket.seed?.(message.seed, message.next);
        const coop = campaign || (!direct && host && lanCampaign.firstElementChild.checked);
        if (coop) bits(game, 255, 1);
        begin(game, message.seed, players, id, false, picks, guests, direct === "quick", cpu, cpus, message.next);
        if (coop) {
          bits(game, 255, 1);
          if (host) bits(game, 421, 1);
        }
        game.frame(0);
        sample();
        if (!host) requestAnimationFrame(guestFrame);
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
        sent = probe = 0;
        submitted = inputHistory();
        lastInput = lastMasks = undefined;
        draw = true;
        players = undefined;
        options.open = true;
        choices.hidden = true;
        // The next match follows at once when someone joined.
        if (state !== "quick-end") return;
        game.pause(false);
        lobby.showModal();
        return;
      }
      if (host || drawn || canvas.netInput !== lastInput) sample();
    } catch {
      console.error("Multiplayer stopped");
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
    clearInterval(watch);
    leave.hidden = true;
    say("");
    running = false;
    socket.close();
    lobby.classList.add("offline");
    if (!lobby.open) lobby.showModal();
    grid.textContent = "";
    labels.replaceChildren();
    tags.replaceChildren();
    share.hidden = true;
    options.open = true;
    capacity.hidden = choices.hidden = kicks.hidden = true;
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
  return (type, code) => { if (running) game.tell(type, code); };
}
