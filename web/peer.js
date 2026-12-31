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

export function directRoom(role, inviteCode, enableCopy, showInvites) {
  const quick = role === "quick";
  let host = quick || role === "host";
  let slot = 0, stopScan, candidates;
  const generation = quick ? crypto.getRandomValues(new Uint32Array(1))[0] : undefined;
  let resume, previousGeneration, migrationTimer, retries = 0;
  const waiting = new Map();
  const capacity = document.querySelector("#capacity");
  const guests = capacity.querySelector("select");
  if (host) {
    if (!quick) guests.add(new Option("Humans only", 0));
    for (const n of seats.slice(1)) guests.add(new Option(n, n));
    guests.value = quick ? String(seats.length - 1) : "0";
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
  const publicPrefix = prefix + "quick-" + version + "-";
  let peer, module, step, cancel, joining, closed = false;
  const socket = {
    get isHost() { return host; },
    readyState: WebSocket.OPEN,
    close() {
      if (closed) return;
      closed = true;
      socket.readyState = WebSocket.CLOSED;
      clearTimeout(migrationTimer);
      stopScan?.();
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
    if (quick && message[3] === "quick-end") queueMicrotask(returnToLobby);
  }

  function returnToLobby() {
    if (closed) return;
    cancel();
    step = undefined;
    for (const seat of peers.values()) seat.ready = false;
    for (const [id, seat] of waiting) peers.set(id, seat);
    waiting.clear();
    panel.hidden = false;
    roster();
  }

  function roster() {
    const choices = lineup(peers);
    capacity.hidden = false;
    const last = choices.players.at(-1);
    for (const option of guests.options) option.disabled = option.value !== "0" && Number(option.value) < last;
    const limit = Number(guests.value);
    if (limit) choices.guests = limit;
    if (quick) {
      choices.generation = generation;
      choices.successor = peers.keys().find(id => id !== 0);
    }
    for (const seat of peers.values()) send(seat, lobbyMessage(peers, choices, seat.id));
    outgoing.hidden = quick || !peer.open || peers.size === (limit || seats.length - 1) + 1;
    if ((!limit && peers.size < 2) || choices.ready.length !== peers.size) return;
    panel.hidden = invite.hidden = true;
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
      for (const seat of peers.values()) {
        if (quick) seat.round = (seat.round ?? 0) + 1;
        seat.seq = seat.held = 0;
        seat.mask = undefined;
      }
      step = match(module, seed, choices.players, choices.picks, choices.guests, quick);
      if (!quick) peer.disconnect();
      broadcast({ seed });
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
    if (seat.seq === 1) cancel = run(step, peers, broadcast, fail, quick);
  }

  function admit(channel) {
    const limit = Number(guests.value) || seats.length - 1;
    const id = seats.find(i => i <= limit && !peers.has(i) && !waiting.has(i));
    if (closed || (step && !quick) || !channel.open || id === undefined) return channel.close();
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
      if (!acceptGuestInputs(seat, data, true)) channel.close();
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
    if (step) channel.send("waiting");
    else roster();
  }

  function migrate() {
    resume = socket.migrate();
    if (!resume) return fail();
    joining = local.channel = socket.inputs = undefined;
    local.seated = false;
    local.pick = resume.pick;
    guests.value = String(resume.guests);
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
      if (quick && data === "waiting" && !local.seated) {
        document.querySelector("#notice").textContent = "Match in progress · Seat reserved for the next match";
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

  function register(attempt = 0, scan = false) {
    const room = quick ? undefined
      : String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    const id = quick ? publicPrefix + slot : prefix + room;
    const client = new window.Peer(host && !scan ? id : undefined, {
      config: { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
    });
    const previous = peer;
    peer = client;
    previous?.destroy();
    client.on("open", () => {
      if (closed || peer !== client) return;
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
      if (peer !== client || scan || !host || (step && !quick) || channel.serialization !== "raw") return channel.close();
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
    if (host) module = await WebAssembly.compileStreaming(fetch(new URL("./game.wasm", import.meta.url)));
    if (!closed) register(0, quick);
  }
  start().catch(() => fail("Couldn’t load multiplayer. Reload to try again."));
  return socket;
}
