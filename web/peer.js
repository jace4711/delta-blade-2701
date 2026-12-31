import { acceptGuestInputs, acceptInput, lineup, lobbyMessage, lobbyPick, match, run, seats } from "./match.js";

// The build puts every release in its own UUID directory.
const version = new URL(".", import.meta.url).pathname.split("/").at(-2);
const mismatch = "Different game versions. Refresh both pages, then share a new room code.";

// PeerJS uses the first in-band stream. Both ends reserve a separate negotiated stream.
export function inputChannel(channel) {
  try {
    return channel.peerConnection.createDataChannel("inputs", {
      negotiated: true, id: 2, ordered: false, maxRetransmits: 0,
    });
  } catch (error) {
    console.warn("Using reliable input delivery", error);
    return null;
  }
}

export const LIVE_TICKS = 3, RECOVERY_TICKS = 12;

// The live window repairs short gaps. Reliable batches cover longer outages and match boundaries.
export function serverUpdates(round, reliable) {
  let tick = 0, recovered = 0;
  const history = [];
  return (frame, channel) => {
    tick++;
    history.push(frame);
    if (history.length > RECOVERY_TICKS) history.shift();
    const fast = channel?.readyState === "open" && channel.bufferedAmount <= 65536;
    const end = frame[3].startsWith("quick-");
    if (fast && !end) {
      try {
        channel.send(JSON.stringify({ round, tick, frames: history.slice(-LIVE_TICKS) }));
        if (tick % RECOVERY_TICKS !== 0) return;
      } catch (error) {
        if (error.name !== "OperationError" && error.name !== "InvalidStateError") throw error;
      }
    }
    reliable(JSON.stringify({ round, tick, frames: history.slice(recovered - tick) }));
    recovered = tick;
  };
}

export const LEVELS = ["", "Easy", "Medium", "Hard"];

export function directRoom(role, inviteCode, enableCopy, showInvites) {
  const quick = role === "quick";
  let host = quick || role === "host";
  let slot = 0;
  const generation = quick ? crypto.getRandomValues(new Uint32Array(1))[0] : undefined;
  let resume, previousGeneration, migrationTimer, retries = 0;
  const waiting = new Map();
  // The bots of Quick Play by seat: 0 for none, or 1 to 3 for easy, medium and hard.
  const cpus = Array(seats.length).fill(0);
  let news = false;
  const capacity = document.querySelector("#capacity");
  const guests = capacity.querySelector("select");
  if (quick) setUpBots();
  else if (host) {
    guests.add(new Option("Humans only", 0));
    for (const n of seats.slice(1)) guests.add(new Option(n, n));
    guests.value = "0";
    guests.onchange = () => {
      if (host && !step && !closed) roster();
    };
  }
  const panel = document.querySelector("#direct");
  const outgoing = panel.querySelector("#outgoing");
  const invite = document.querySelector("#invite");
  const code = outgoing.querySelector("input");
  const copy = outgoing.querySelector("button");
  const input = panel.querySelector("#incoming");
  const form = panel.querySelector("#join-room");
  let serial = 0;
  const progress = panel.querySelector("#progress");
  const local = { id: 0, seq: 0, held: 0 };
  const peers = new Map([[0, local]]);
  const prefix = "delta-blade-2701-";
  let peer, module, step, cancel, joining, closed = false;
  const socket = {
    get isHost() { return host; },
    readyState: WebSocket.OPEN,
    close() {
      if (closed) return;
      closed = true;
      socket.readyState = WebSocket.CLOSED;
      clearTimeout(migrationTimer);
      cancel?.();
      peer?.destroy();
    },
    send(data) {
      if (!host) return send(local, data);
      if (data.startsWith("kick ")) {
        if (step) return;
        const seat = peers.values().find(seat => seat.kick === data);
        if (!seat) return;
        if (quick) {
          peers.delete(seat.id);
          seat.channel.send("removed");
          setTimeout(() => seat.channel.close(), 3000);
          roster();
        } else seat.channel.close();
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
      level.onclick = () => { cpus[i] = cpus[i] % 3 + 1; change(); };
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
    for (const seat of peers.values()) {
      if (seat !== local && Array.isArray(message)) seat.update(message, seat.fast);
      else send(seat, data);
    }
    if (quick && Array.isArray(message) && message[3].startsWith("quick-")) queueMicrotask(() => returnToLobby(message[3]));
  }

  // "quick-next" goes straight on to a match with those who waited, in the same arena.
  function returnToLobby(state) {
    if (closed) return;
    cancel();
    step = undefined;
    news = false;
    const [end, arena] = state.split(",");
    const next = end === "quick-next" ? { arena: Number(arena), goal: local.goal } : undefined;
    for (const seat of peers.values()) seat.ready = !!next;
    if (waiting.size) cpus.fill(0);
    for (const [id, seat] of waiting) {
      peers.set(id, seat);
      // Whoever was here keeps their color.
      if (next) lineup(peers);
      seat.ready = !!next;
    }
    waiting.clear();
    panel.hidden = !!next;
    roster(next);
  }

  function roster(next) {
    const choices = lineup(peers);
    capacity.hidden = quick;
    const last = choices.players.at(-1);
    for (const option of guests.options) option.disabled = option.value !== "0" && Number(option.value) < last;
    const limit = Number(guests.value);
    if (limit) choices.guests = limit;
    if (quick) {
      for (const i of choices.players) cpus[i] = 0;
      if (peers.size === 1 && !cpus.some(Boolean)) cpus[1] = 2;
      choices.cpus = [...cpus];
      showBots();
      choices.generation = generation;
      choices.successor = peers.keys().find(id => id !== 0);
    }
    for (const seat of peers.values()) send(seat, lobbyMessage(peers, choices, seat.id));
    outgoing.hidden = quick || !peer.open || peers.size === (limit || seats.length - 1) + 1;
    if ((!limit && !cpus.some(Boolean) && peers.size < 2) || choices.ready.length !== peers.size) return;
    panel.hidden = invite.hidden = true;
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
      for (const seat of peers.values()) {
        if (quick) seat.round = (seat.round ?? 0) + 1;
        if (seat !== local) seat.update = serverUpdates(seat.round ?? 0, data => send(seat, data));
        seat.seq = seat.held = 0;
        seat.mask = undefined;
      }
      step = match(module, seed, choices.players, choices.picks, choices.guests, quick, choices.cpus, next);
      if (!quick) peer.disconnect();
      broadcast({ seed, next });
    } catch {
      fail();
    }
  }

  function receive(seat, data) {
    if (lobbyPick(peers, seat, data, step)) return step ? undefined : roster();
    // A reliable recovery batch can still arrive after Quick Play returned to the lobby.
    if (seat !== local) {
      if ((step || seat.round) && acceptGuestInputs(seat, data)) return;
      return seat.channel.close();
    }
    if (!step || typeof data !== "string" || data.length > 64 || !acceptInput(seat, data)) {
      return fail("Invalid player input.");
    }
    if (seat.seq === 1) cancel = run(step, peers, broadcast, fail, () => news && !(news = false));
  }

  function admit(channel) {
    const limit = Number(guests.value) || seats.length - 1;
    const id = seats.find(i => i <= limit && !peers.has(i) && !waiting.has(i));
    if (closed || (step && !quick) || !channel.open || id === undefined) return channel.close();
    const returning = quick && channel.metadata?.version === version;
    if (returning) {
      const { generation, pick } = channel.metadata;
      if (previousGeneration === undefined || generation !== previousGeneration ||
          !Number.isInteger(pick) || pick < 0 || pick >= 16) return channel.close();
    } else if (channel.metadata !== version) {
      progress.textContent = mismatch;
      channel.send("mismatch");
      // Allow the guest to read the rejection before closing.
      setTimeout(() => channel.close(), 3000);
      return;
    }
    channel.send(version);
    const seat = { id, channel, seq: 0, held: 0, kick: "kick " + ++serial };
    const inputs = inputChannel(channel);
    if (inputs) inputs.onmessage = ({ data }) => {
      if (peers.get(id) !== seat || closed || !step) return;
      if (!acceptGuestInputs(seat, data, true)) return channel.close();
      seat.fast = inputs;
    };
    if (returning) seat.pick = channel.metadata.pick;
    (step ? waiting : peers).set(id, seat);
    channel.on("close", () => {
      if (closed) return;
      if (waiting.get(id) === seat) return waiting.delete(id);
      if (peers.get(id) !== seat) return;
      peers.delete(id);
      if (!step) roster();
    });
    channel.on("data", data => {
      if (peers.get(id) === seat) receive(seat, data);
      else channel.close();
    });
    if (step) {
      news ||= cpus.some(Boolean);
      channel.send(news ? "next round" : "waiting");
    } else {
      // Real players take over. The host can add bots again.
      if (quick) cpus.fill(0);
      roster();
    }
  }

  function migrate() {
    resume = socket.migrate();
    if (!resume) return fail();
    if (socket.inputs) socket.inputs.onmessage = null;
    joining = local.channel = socket.inputs = undefined;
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
      if (++slot >= 8) return fail("No open rooms. Try Quick Play again.");
      host = true;
      return register();
    }
    form.hidden = false;
    progress.textContent = message;
    input.select();
  }

  function join(id) {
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
      if (joining === channel && !closed) progress.textContent = "Joining room…";
    });
    channel.on("data", data => {
      if (joining !== channel || closed) return;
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
        socket.inputs = inputChannel(channel);
        panel.hidden = true;
        peer.disconnect();
      }
      if (quick && data === "removed") return fail("Removed by the host.");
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
      if (local.channel) return quick ? migrate() : fail();
      retry(message);
    }
    channel.on("close", () => disconnected("Room full or closed. Check the code and try again."));
    channel.on("error", () => disconnected("Couldn’t connect. Check the code and try again."));
  }

  function register(attempt = 0) {
    const room = quick ? "quick-" + version + "-" + slot
      : String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    const id = prefix + room;
    const client = new window.Peer(host ? id : undefined, {
      config: { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
    });
    const previous = peer;
    peer = client;
    previous?.destroy();
    client.on("open", () => {
      if (closed || peer !== client) return;
      if (quick) {
        if (!host) return join(id);
        previousGeneration = resume?.generation;
        resume = undefined;
        panel.hidden = false;
        progress.textContent = previousGeneration === undefined ? "" : "You’re now hosting. Lock in again when everyone is here.";
        return roster();
      }
      if (host) {
        code.value = room;
        const url = new URL(location.href);
        url.search = "";
        url.hash = "direct-join=" + room;
        showInvites([url.href]);
        outgoing.hidden = false;
        progress.textContent = "Share privately. Anyone with the code joins automatically.";
        roster();
      } else if (inviteCode) {
        input.value = inviteCode;
        form.requestSubmit();
      } else {
        form.hidden = false;
        progress.textContent = "";
        input.focus();
      }
    });
    client.on("connection", channel => {
      if (peer !== client || !host || (step && !quick) || channel.serialization !== "raw") return channel.close();
      channel.on("error", () => channel.close());
      channel.on("open", () => admit(channel));
    });
    client.on("call", call => call.close());
    client.on("disconnected", () => {
      if (closed || step || local.channel || peer !== client) return;
      if (host && peers.size > 1) {
        outgoing.hidden = invite.hidden = true;
        progress.textContent = "Signaling offline. You can start with connected guests.";
      } else fail("Lost contact with PeerJS Cloud. Rejoin to try again.");
    });
    client.on("error", error => {
      if (closed || peer !== client || step || local.channel || (host && peers.size > 1)) return;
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
    if (host) module = await WebAssembly.compileStreaming(fetch(new URL("./game.wasm", import.meta.url)));
    if (!closed) register();
  }
  start().catch(() => fail("Couldn’t load multiplayer. Reload to try again."));
  return socket;
}
