import { acceptInput, budget, lineup, lobbyMessage, lobbyPick, match, pickCount, run, seats } from "./match.js";

// The build puts every release in its own UUID directory.
const version = new URL(".", import.meta.url).pathname.split("/").at(-2);
const codeRequest = /^code(?: ([^\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]{1,20}))?$/u;
const mismatch = "Different game versions. Refresh both pages, then share a new room code.";

export const LEVELS = ["", "Easy", "Medium", "Hard", "Expert", "Impossible", "AI"];

const rooms = Array.from({ length: 8 }, (_, i) => i);

export function probeRooms(client, prefix, select, now = () => performance.now()) {
  const replies = [];
  for (const slot of rooms) {
    const channel = client.connect(prefix + slot, { serialization: "raw", reliable: true, metadata: "probe" });
    let start;
    channel.once("open", () => {
      start = now();
      channel.send("ping");
    });
    channel.once("data", data => {
      if (data === "pong" && start !== undefined) replies.push({ slot, rtt: now() - start });
    });
    channel.on("error", () => channel.close());
  }
  let limit = 50;
  const timer = setInterval(() => {
    const best = replies.sort((a, b) => a.rtt - b.rtt)[0];
    if (limit >= 200 || best?.rtt < limit) {
      clearInterval(timer);
      select(replies.map(reply => reply.slot));
    }
    limit += 50;
  }, 500);
  return () => clearInterval(timer);
}

function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return bytes.toHex?.() ?? Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("");
}

export function directRoom(role, inviteCode, enableCopy, showInvites) {
  const [roomCode, secret] = inviteCode?.split("-") ?? [];
  const approval = document.querySelector("#approval");
  const allowConnection = budget(12, 24);
  const pending = new Set();
  const access = document.querySelector("#access");
  let key, expires, locked = false;
  access.onclick = () => {
    access.closest("details").open = false;
    document.querySelector("#lobby summary").focus();
    locked = !locked;
    access.textContent = locked ? "Reopen room" : "Close room";
    copy.disabled = locked;
    if (locked) {
      for (const channel of pending) channel.close();
      invite.hidden = true;
      progress.textContent = "Closed to new players. Reopening creates a new link.";
    } else refreshInvite();
  };
  function refreshInvite() {
    key = randomId();
    expires = Date.now() + 15 * 60 * 1000;
    progress.textContent = "Links expire in 15 minutes. Only approve guests you expect.";
    const url = new URL(location.href);
    url.search = "";
    url.hash = "direct-join=" + code.value + "-" + key;
    showInvites([url.href]);
  }
  const quick = role === "quick";
  const campaign = role === "campaign";
  let host = quick || campaign || role === "host";
  let slot = 0, stopScan, candidates;
  const generation = quick ? crypto.getRandomValues(new Uint32Array(1))[0] : undefined;
  let resume, previousGeneration, migrationTimer, retries = 0;
  const waiting = new Map();
  // The bots of Quick Play by seat: 0 for none, or a place in `LEVELS`.
  const cpus = Array(seats.length).fill(0);
  let news = false;
  const guests = document.querySelector("#guests");
  const difficulty = document.querySelector("#cpu");
  difficulty.onchange = guests.onchange = () => {
    if (host && !step && !closed) roster();
  };
  if (quick) setUpBots();
  const panel = document.querySelector("#direct");
  const outgoing = panel.querySelector("#outgoing");
  const invite = document.querySelector("#invite");
  panel.querySelector("#sharing").append(invite);
  const code = outgoing.querySelector("input");
  const copy = outgoing.querySelector("button");
  const input = panel.querySelector("#incoming");
  const form = panel.querySelector("#join-room");
  const playerName = form.querySelector("#player-name");
  if (role === "join") {
    const nameKey = "delta-blade-2701.player-name";
    try {
      const saved = localStorage.getItem(nameKey);
      if (saved && saved.length <= playerName.maxLength && codeRequest.test(`code ${saved}`)) playerName.value = saved;
    } catch { /* Storage may be disabled. */ }
    playerName.oninput = () => {
      const name = playerName.value.trim();
      try {
        if (name && codeRequest.test(`code ${name}`)) localStorage.setItem(nameKey, name);
        else localStorage.removeItem(nameKey);
      } catch { /* The current name still works without storage. */ }
    };
  }
  let serial = 0;
  const progress = panel.querySelector("#progress");
  const local = { id: 0, seq: 0, held: 0 };
  const peers = new Map([[0, local]]);
  const prefix = "delta-blade-2701-";
  const publicPrefix = prefix + "quick-" + version + "-";
  let peer, survivorPeer, module, step, cancel, joining, closed = false;
  const standby = new Map();
  // Keep five seconds of confirmed packets for peers that were behind at handoff.
  const history = new Array(5 * 60);
  const guestIdPattern = /^delta-guest-[0-9a-f]{32}$/;
  let rosterInfo, backup, frame = 0, transfer, transferring = false;
  const socket = {
    leader: 0,
    roster(message) {
      rosterInfo = message;
      socket.leader = 0;
      if (host) return;
      frame = 0;
      const ids = message.links;
      if (!Array.isArray(ids) || ids.length !== message.players.length || ids[0] !== null ||
          new Set(ids).size !== ids.length || !ids.slice(1).every(id => typeof id === "string" && guestIdPattern.test(id)) ||
          ids[message.players.indexOf(message.id)] !== peer.id) throw new Error("Invalid transfer roster");
      local.id = message.id;
      guests.value = String(message.guests ?? 0);
    },
    seed(seed, next) {
      if (host) return;
      const { players, picks, guests, cpu, cpus } = rosterInfo;
      backup = match(module, seed, players, picks, guests, quick, cpu, cpus, next);
      frame = 0;
    },
    confirmed(message) {
      if (host) return;
      const [masks, goal, , state, leader] = message;
      if (backup(masks, goal, leader) !== state) throw new Error("Backup diverged");
      history[frame++ % history.length] = message;
      if (state.startsWith("quick-")) backup = undefined;
    },
    get isHost() { return host; },
    readyState: WebSocket.OPEN,
    close() {
      if (closed) return;
      closed = true;
      clearTimeout(transfer);
      socket.readyState = WebSocket.CLOSED;
      clearTimeout(migrationTimer);
      stopScan?.();
      cancel?.();
      peer?.destroy();
      survivorPeer?.destroy();
    },
    send(data) {
      if (transferring) return;
      if (!host) return send(local, data);
      if (data.startsWith("kick ")) {
        if (step) return;
        const target = peers.values().find(seat => seat.kick === data);
        if (target) {
          peers.delete(target.id);
          if (!quick && !locked) refreshInvite();
          target.channel.send("removed");
          setTimeout(() => target.channel.close(), 3000);
          roster();
        }
        return;
      }
      receive(local, data);
    },
  };

  function setUpBots() {
    const change = () => { if (host && !step && !closed) roster(); };
    const [less, more] = document.querySelectorAll("#bots [data-by]");
    less.onclick = () => { cpus[cpus.findLastIndex(Boolean)] = 0; change(); };
    more.onclick = () => { cpus[seats.find(i => i && !cpus[i] && !peers.has(i))] = 2; change(); };
    for (const i of seats.slice(1)) {
      const level = document.createElement("button");
      level.type = "button";
      level.onclick = () => { cpus[i] = cpus[i] % (LEVELS.length - 1) + 1; change(); };
      document.querySelector("#bots").append(level);
    }
  }

  function showBots() {
    const bots = document.querySelector("#bots");
    const [less, more, ...levels] = bots.querySelectorAll("button");
    const many = cpus.filter(Boolean).length;
    bots.hidden = !host;
    less.disabled = many <= (peers.size > 1 ? 0 : 1);
    more.disabled = many + peers.size >= seats.length;
    for (const [i, level] of levels.entries()) {
      level.hidden = !cpus[i + 1];
      level.textContent = `P${i + 2} · ${LEVELS[cpus[i + 1]]}`;
    }
  }

  function fail(reason = quick ? "Disconnected. Try Quick Play again." : "Direct connection lost. Rejoin with a room code.") {
    if (closed) return;
    socket.close();
    socket.onclose({ reason });
  }

  function send(seat, data) {
    if (seat === local && host) {
      // Deliver asynchronously so the next input lands after the tick clears its masks.
      queueMicrotask(() => {
        if (!closed) socket.onmessage({ data });
      });
    } else if (!seat.channel.open || seat.channel.dataChannel.bufferedAmount > 65536) {
      seat.channel.close();
    } else seat.channel.send(data);
  }

  function broadcast(message) {
    const data = JSON.stringify(message);
    for (const seat of peers.values()) send(seat, data);
    if (quick && Array.isArray(message) && message[3].startsWith("quick-")) queueMicrotask(() => returnToLobby(message[3]));
  }

  // "quick-next" goes straight on to a match with those who waited, in the same arena.
  function returnToLobby(state) {
    if (closed) return;
    cancel();
    cancel = undefined;
    step = undefined;
    const migrated = local.id !== 0;
    if (migrated) {
      peers.delete(local.id);
      local.id = 0;
      peers.set(0, local);
    }
    news = false;
    const [end, arena] = state.split(",");
    // A new host has to open the room again first.
    const next = end === "quick-next" && waiting.size && !migrated ? { arena: Number(arena), goal: local.goal } : undefined;
    for (const seat of peers.values()) seat.ready = !!next;
    if (waiting.size) cpus.fill(0);
    for (const [id, seat] of waiting) {
      peers.set(id, seat);
      // Whoever was here keeps their color.
      if (next) lineup(peers);
      seat.ready = !!next;
    }
    waiting.clear();
    if (migrated) return reopen();
    panel.hidden = !!next;
    roster(next);
  }

  // Keep survivor channels alive while registering a new invite code or public slot.
  function reopen() {
    panel.hidden = false;
    outgoing.hidden = true;
    progress.textContent = "You are hosting. Opening the room…";
    survivorPeer = peer;
    peer = undefined;
    survivorPeer.disconnect();
    register();
    roster();
  }

  function roster(next) {
    const choices = lineup(peers);
    choices.links = choices.players.map(id => id ? peers.get(id).channel.peer : null);
    const last = choices.players.at(-1);
    for (const option of guests.options) option.disabled = option.value !== "0" && Number(option.value) < last;
    const limit = quick || campaign ? 0 : Number(guests.value);
    if (campaign) choices.campaign = true;
    if (limit) choices.guests = limit;
    choices.cpu = difficulty.selectedIndex;
    if (quick) {
      for (const i of choices.players) cpus[i] = 0;
      if (peers.size === 1 && !cpus.some(Boolean)) cpus[1] = 2;
      choices.cpus = [...cpus];
      showBots();
      choices.generation = generation;
      choices.successor = peers.keys().find(id => id !== 0);
    }
    for (const seat of peers.values()) send(seat, lobbyMessage(peers, choices, seat.id));
    outgoing.hidden = quick || !peer.open || peers.size === (campaign ? 2 : (limit || seats.length - 1) + 1);
    if ((!limit && !cpus.some(Boolean) && peers.size < 2) || choices.ready.length !== peers.size) return;
    panel.hidden = invite.hidden = true;
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
      for (const seat of peers.values()) {
        if (quick) seat.played = true;
        seat.seq = seat.held = 0;
        seat.mask = undefined;
      }
      step = match(module, seed, choices.players, choices.picks, choices.guests, quick, choices.cpu, choices.cpus, next);
      if (!quick) {
        for (const channel of pending) channel.close();
        peer.disconnect();
      }
      broadcast({ seed, next });
    } catch {
      fail();
    }
  }

  function receive(seat, data) {
    if (lobbyPick(peers, seat, data, step)) return step ? undefined : roster();
    // Inputs in flight can arrive after Quick Play returns to the lobby.
    const draining = seat !== local && seat.played;
    if ((!step && !draining) || typeof data !== "string" || data.length > 64 || !acceptInput(seat, data, local.id)) {
      if (seat !== local) return seat.channel.close();
      return fail("Invalid player input.");
    }
    if (seat === local && seat.seq === 1 && !cancel) {
      cancel = run(step, peers, broadcast, fail, quick, 0, undefined, () => news && !(news = false));
    }
  }

  function requestEntry(channel) {
    if (quick || channel.metadata !== version) return admit(channel);
    if (!guestIdPattern.test(channel.peer)) return channel.close();
    const timeout = setTimeout(() => channel.close(), 25000);
    function finish() {
      clearTimeout(timeout);
      pending.delete(channel);
      if (approval.channel === channel) {
        approval.onclick = null;
        approval.channel = null;
        approval.hidden = true;
      }
    }
    channel.once("close", finish);
    channel.once("data", data => {
      if (data === key && Date.now() < expires) {
        finish();
        return admit(channel);
      }
      if (data === key) {
        refreshInvite();
        return channel.close();
      }
      if (typeof data !== "string" || !approval.hidden || step) return channel.close();
      const request = codeRequest.exec(data);
      if (!request) return channel.close();
      approval.querySelector("bdi").textContent = request[1]?.trim() || "Someone";
      approval.channel = channel;
      approval.hidden = false;
      approval.onclick = event => {
        if (approval.channel !== channel || !event.target.matches("button")) return;
        finish();
        if (event.target.value === "accept") admit(channel);
        else channel.close();
      };
    });
  }

  function admit(channel) {
    const limit = campaign ? 1 : Number(guests.value) || seats.length - 1;
    const id = seats.find(i => i <= limit && !peers.has(i) && !waiting.has(i));
    if (closed || locked || (step && !quick) || !channel.open || id === undefined) return channel.close();
    if (quick && channel.metadata === "probe") {
      const timeout = setTimeout(() => channel.close(), 3000);
      channel.once("close", () => clearTimeout(timeout));
      channel.once("data", data => {
        if (data === "ping") channel.send("pong");
        else channel.close();
      });
      return;
    }
    const returning = quick && channel.metadata?.version === version;
    if (returning) {
      const { generation, pick } = channel.metadata;
      if (previousGeneration === undefined || generation !== previousGeneration ||
          !Number.isInteger(pick) || pick < 0 || pick >= pickCount) return channel.close();
    } else if (channel.metadata !== version) {
      progress.textContent = mismatch;
      channel.send("mismatch");
      // Allow the guest to read the rejection before closing.
      setTimeout(() => channel.close(), 3000);
      return;
    }
    if ((quick && !guestIdPattern.test(channel.peer)) || peers.values().some(p => p.channel?.peer === channel.peer) ||
        waiting.values().some(p => p.channel.peer === channel.peer)) return channel.close();
    pending.delete(channel);
    channel.send(version);
    const seat = { id, channel, seq: 0, held: 0, kick: "kick " + ++serial };
    if (returning) seat.pick = channel.metadata.pick;
    bind(seat);
    (step ? waiting : peers).set(id, seat);
    if (step) {
      news ||= cpus.some(Boolean);
      channel.send(news ? "next round" : "waiting");
    } else {
      // Real players take over. The host can add bots again.
      if (quick) cpus.fill(0);
      roster();
    }
  }

  function bind(seat) {
    const { channel, id } = seat;
    const inputs = budget(180, 600), actions = budget(15, 30);
    channel.on("close", () => {
      if (closed) return;
      if (waiting.get(id) === seat) {
        waiting.delete(id);
        return;
      }
      if (peers.get(id) !== seat) return;
      peers.delete(id);
      if (!step) roster();
    });
    channel.on("data", data => {
      if (peers.get(id) === seat && (step ? inputs : actions)()) receive(seat, data);
      else channel.close();
    });
  }

  // Guests keep their signaling IDs, but open survivor links only if the host disappears.
  function survivors() {
    const last = history[(frame - 1) % history.length];
    const masks = last?.[0];
    return rosterInfo.players.filter(i => i !== socket.leader && i > 0 && (!masks || masks[i] !== null));
  }

  // Compare the last frame both survivors can reproduce before trusting either progress report.
  function checkpoint(seat) {
    if (seat.frame === undefined || seat.check !== undefined) return;
    const common = Math.min(seat.frame, frame);
    if (Math.abs(seat.frame - frame) >= history.length) return seat.channel.close();
    seat.check = "check " + (common ? JSON.stringify(history[(common - 1) % history.length]) : "start");
    seat.channel.send(seat.check);
  }

  function link(channel) {
    const index = rosterInfo?.links.indexOf(channel.peer) ?? -1;
    const id = rosterInfo?.players[index];
    if (index < 1 || id === local.id || channel.metadata !== version || standby.has(id) ||
        !survivors().includes(id)) return channel.close();
    const seat = { id, channel, seq: 0, held: 0, played: quick, kick: "kick " + ++serial };
    standby.set(id, seat);
    channel.on("error", () => channel.close());
    channel.on("close", () => {
      if (standby.get(id) === seat) standby.delete(id);
      if (local.channel === channel) lostHost();
    });
    channel.on("open", () => {
      if (transferring) channel.send(String(frame));
    });
    channel.on("data", data => {
      if (standby.get(id) === seat) {
        if (data === "follow" && seat.verified && !seat.following) seat.following = true;
        else if (seat.frame === undefined && typeof data === "string" && /^\d{1,10}$/.test(data)) {
          seat.frame = Number(data);
          if (transferring) checkpoint(seat);
        } else if (seat.check !== undefined && data === seat.check && !seat.verified) seat.verified = true;
        else return channel.close();
        if (transferring && !local.channel) elect();
      } else if (local.channel === channel) {
        if (data === "removed") return fail("Removed by the host.");
        if (data === "resume" && transferring) {
          if (frame !== seat.frame) return fail("Incomplete host transfer.");
          for (const other of standby.values()) other.channel.close();
          standby.clear();
          socket.leader = id;
          finishTransfer();
        } else socket.onmessage({ data });
      }
    });
  }

  function lostHost() {
    if (closed || transferring || host) return;
    if (quick && !backup) return migrate();
    if (!rosterInfo || !local.seated) return fail();
    transferring = true;
    socket.onhost?.();
    joining = local.channel = null;
    socket.readyState = WebSocket.CONNECTING;
    for (const id of survivors()) {
      const channel = standby.get(id)?.channel;
      if (channel?.open) {
        channel.send(String(frame));
        checkpoint(standby.get(id));
      } else if (!channel && id > local.id && peer.open) {
        const remote = rosterInfo.links[rosterInfo.players.indexOf(id)];
        link(peer.connect(remote, { serialization: "raw", reliable: true, metadata: version }));
      }
    }
    // A second player may have left before the last confirmed frame reached us.
    transfer = setTimeout(() => elect(true), 8000);
    elect();
  }

  function finishTransfer() {
    clearTimeout(transfer);
    transferring = false;
    socket.readyState = WebSocket.OPEN;
    socket.onresume();
    socket.onhost?.(socket.leader);
  }

  function elect(expired = false) {
    const ids = survivors();
    const others = ids.filter(id => id !== local.id).map(id => standby.get(id)).filter(s => s?.verified);
    if (!expired && others.length !== ids.length - 1) return;
    // The most advanced survivor can replay missing confirmations to the others.
    const leader = [...others, { id: local.id, frame }].sort((a, b) => b.frame - a.frame || a.id - b.id)[0];
    if (leader.id !== local.id) {
      clearTimeout(transfer);
      standby.delete(leader.id);
      local.channel = leader.channel;
      local.channel.send("follow");
      transfer = setTimeout(() => fail("Host transfer timed out."), 10000);
      return;
    }
    // Wait for each follower to finish its election before streaming frames.
    if (!expired && others.some(seat => !seat.following)) return;
    host = true;
    for (const seat of standby.values()) {
      if (!seat.following) seat.channel.close();
    }
    standby.clear();
    peers.clear();
    step = backup;
    backup = undefined;
    for (const seat of [local, ...others]) seat.pick = rosterInfo.picks[rosterInfo.players.indexOf(seat.id)];
    if (!step) local.id = 0;
    local.seq = local.held = 0;
    local.mask = undefined;
    peers.set(local.id, local);
    for (const seat of others) {
      if (!seat.channel.open || !seat.following) continue;
      for (let n = seat.frame; n < frame && seat.channel.open; n++) send(seat, JSON.stringify(history[n % history.length]));
      if (!seat.channel.open) continue;
      seat.channel.send("resume");
      peers.set(seat.id, seat);
      bind(seat);
    }
    socket.leader = local.id;
    finishTransfer();
    if (step) cancel = run(step, peers, broadcast, fail, quick, local.id, frame ? 0 : 1);
    else reopen();
  }

  function migrate() {
    local.id = 0;
    resume = socket.migrate();
    if (!resume) return fail();
    joining = local.channel = undefined;
    local.seated = false;
    local.pick = resume.pick;
    cpus.fill(0);
    retries = 0;
    reclaim();
  }

  function reclaim() {
    // Let the oldest guest claim the public ID first. PeerJS arbitrates simultaneous claims.
    host = true;
    migrationTimer = setTimeout(() => register(), resume.first ? 0 : 1000);
  }

  function nextRoom() {
    host = candidates.length === 0;
    slot = candidates.shift() ?? 0;
    if (host) candidates = undefined;
    register();
  }

  function retry(message) {
    const previous = joining;
    joining = null;
    previous?.close();
    if (closed) return;
    if (resume) {
      if (++retries > 3) return fail("Couldn’t restore the lobby. Try Quick Play again.");
      return reclaim();
    }
    if (quick) {
      if (candidates) return nextRoom();
      if (++slot >= rooms.length) return fail("No open rooms. Try Quick Play again.");
      host = true;
      return register();
    }
    form.hidden = false;
    progress.textContent = message;
    input.select();
  }

  function join(id, proof = "code") {
    if (joining || !peer.open) return;
    form.hidden = true;
    progress.textContent = "Connecting…";
    const metadata = resume ? { version, generation: resume.generation, pick: resume.pick } : version;
    const channel = peer.connect(id, { serialization: "raw", reliable: true, metadata });
    joining = channel;
    let verified = false;
    const timeout = setTimeout(() => {
      if (joining === channel && !closed) retry("Connection timed out. Check your network and try again.");
    }, 30000);
    channel.on("open", () => {
      if (joining !== channel || closed) return;
      if (!quick) {
        const name = playerName.value.trim();
        channel.send(proof === "code" && name ? `code ${name}` : proof);
      }
      progress.textContent = !quick && proof === "code" ? "Waiting for host approval…" : "Joining room…";
    });
    channel.on("data", data => {
      if (joining !== channel || closed) return;
      if (typeof data !== "string" || data.length > 4096) return fail("Invalid host message.");
      if (!verified) {
        if (data !== version) return retry(mismatch);
        verified = true;
        return;
      }
      if (!local.channel) {
        clearTimeout(timeout);
        resume = undefined;
        local.channel = channel;
        document.querySelector("#notice").focus();
        panel.hidden = true;
      }
      if (data === "removed") return fail("Removed by the host.");
      if (quick && ["waiting", "next round"].includes(data) && !local.seated) {
        document.querySelector("#notice").textContent = data === "waiting"
          ? "Match in progress · Seat reserved for the next match" : "You’re in! Joining next round…";
        return;
      }
      local.seated = true;
      socket.onmessage({ data });
    });
    function disconnected(message) {
      clearTimeout(timeout);
      if (joining !== channel || closed) return;
      if (local.channel) return lostHost();
      retry(message);
    }
    channel.on("close", () => disconnected("Room full or closed. Check the code and try again."));
    channel.on("error", () => disconnected("Couldn’t connect. Check the code and try again."));
  }

  function register(attempt = 0, scan = false) {
    const room = quick ? undefined
      : String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    const id = quick ? publicPrefix + slot : prefix + room;
    const guestId = "delta-guest-" + randomId();
    const client = new window.Peer(host && !scan ? id : guestId, {
      config: { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
    });
    const previous = peer;
    peer = client;
    previous?.destroy();
    client.on("open", () => {
      if (closed || peer !== client || step) return;
      if (quick) {
        if (scan) {
          stopScan = probeRooms(client, publicPrefix, selected => {
            stopScan = undefined;
            candidates = selected;
            nextRoom();
          });
          return;
        }
        if (!host) return join(id);
        previousGeneration = resume?.generation;
        resume = undefined;
        panel.hidden = false;
        progress.textContent = previousGeneration === undefined ? "" : "You’re now hosting. Lock in again when everyone is here.";
        return roster();
      }
      if (host) {
        code.value = room;
        refreshInvite();
        outgoing.hidden = false;
        roster();
      } else if (inviteCode) {
        input.value = roomCode;
        join(prefix + roomCode, secret);
      } else {
        form.hidden = false;
        progress.textContent = "Joining can reveal your IP address to the host.";
        input.focus();
      }
    });
    client.on("connection", channel => {
      if (peer !== client || scan || channel.serialization !== "raw" || !allowConnection()) return channel.close();
      if (!host) return link(channel);
      if (locked || (step && !quick) || local.id !== 0) return channel.close();
      channel.on("error", () => channel.close());
      if (pending.size >= 12) return channel.close();
      pending.add(channel);
      const deadline = setTimeout(() => channel.close(), 10000);
      channel.once("close", () => {
        clearTimeout(deadline);
        pending.delete(channel);
      });
      channel.once("open", () => {
        clearTimeout(deadline);
        requestEntry(channel);
      });
    });
    client.on("call", call => call.close());
    client.on("disconnected", () => {
      if (closed || transferring || step || local.channel || peer !== client) return;
      if (host && peers.size > 1) {
        outgoing.hidden = invite.hidden = true;
        progress.textContent = "Signaling offline. You can start with connected guests.";
      } else fail("Lost contact with PeerJS Cloud. Rejoin to try again.");
    });
    client.on("error", error => {
      if (closed || transferring || peer !== client || step || local.channel) return;
      if (survivorPeer && error.type === "unavailable-id") {
        if (quick) slot++;
        if (quick ? slot < rooms.length : attempt < 4) return register(attempt + 1);
        progress.textContent = "Invites unavailable. You can still start the match.";
        return;
      }
      if (host && peers.size > 1) return;
      if (scan && error.type === "peer-unavailable") return;
      if (quick && host && error.type === "unavailable-id") {
        host = false;
        return register();
      }
      if (host && error.type === "unavailable-id" && attempt < 4) {
        return register(attempt + 1);
      }
      if (!host && error.type === "peer-unavailable") return retry("Room not found. Check the code.");
      if (client.open && host) return;
      fail("Couldn’t reach PeerJS Cloud. Rejoin to try again.");
    });
  }

  panel.hidden = false;
  enableCopy(code, copy, progress);
  form.onsubmit = event => {
    event.preventDefault();
    join(prefix + input.value);
  };
  document.querySelector("#notice").textContent = quick ? "Finding players…" : host ? "Creating room…" : "Join with code";
  progress.textContent = "Connecting to PeerJS Cloud…";
  async function start() {
    await import("./peerjs.min.js");
    module = await WebAssembly.compileStreaming(fetch(new URL("./game.wasm", import.meta.url)));
    if (!closed) register(0, quick);
  }
  start().catch(() => fail("Couldn’t load multiplayer. Reload to try again."));
  return socket;
}
