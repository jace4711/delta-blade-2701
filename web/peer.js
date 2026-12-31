import { acceptInput, lineup, lobbyMessage, lobbyPick, match, run, seats } from "./match.js";

// The build puts every release in its own UUID directory.
const version = new URL(".", import.meta.url).pathname.split("/").at(-2);
const mismatch = "Different game versions. Refresh both pages, then share a new room code.";

export function directRoom(role, inviteCode, enableCopy, showInvites) {
  const quick = role === "quick";
  let host = quick || role === "host";
  let slot = 0;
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
      cancel?.();
      peer?.destroy();
    },
    send(data) {
      if (!host) return send(local, data);
      if (data.startsWith("kick ")) {
        if (step) return;
        peers.values().find(seat => seat.kick === data)?.channel.close();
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
      fail();
    } else seat.channel.send(data);
  }

  function broadcast(message) {
    const data = JSON.stringify(message);
    for (const seat of peers.values()) send(seat, data);
  }

  function roster() {
    const choices = lineup(peers);
    for (const seat of peers.values()) send(seat, lobbyMessage(peers, choices, seat.id));
    outgoing.hidden = quick || !peer.open || peers.size === seats.length;
    if (peers.size < 2 || choices.ready.length !== peers.size) return;
    panel.hidden = invite.hidden = true;
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
      step = match(module, seed, choices.players, choices.picks);
      peer.disconnect();
      broadcast({ seed });
    } catch {
      fail();
    }
  }

  function receive(seat, data) {
    if (lobbyPick(peers, seat, data, step)) return step ? undefined : roster();
    if (!step || typeof data !== "string" || data.length > 64 || !acceptInput(seat, data)) {
      if (!step && seat !== local) return seat.channel.close();
      return fail("Invalid player input.");
    }
    if (seat === local && seat.seq === 1) cancel = run(step, peers, broadcast, fail);
  }

  function admit(channel) {
    const id = seats.find(i => !peers.has(i));
    if (closed || step || !channel.open || id === undefined) return channel.close();
    if (channel.metadata !== version) {
      progress.textContent = mismatch;
      channel.send("mismatch");
      // Allow the guest to read the rejection before closing.
      setTimeout(() => channel.close(), 3000);
      return;
    }
    channel.send(version);
    const seat = { id, channel, seq: 0, held: 0, kick: "kick " + ++serial };
    peers.set(id, seat);
    channel.on("close", () => {
      if (closed || !peers.delete(id)) return;
      if (step) return fail();
      roster();
    });
    channel.on("data", data => {
      if (peers.get(id) === seat) receive(seat, data);
    });
    roster();
  }

  function retry(message) {
    const previous = joining;
    joining = null;
    previous?.close();
    if (closed) return;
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
    const channel = peer.connect(id, { serialization: "raw", reliable: true, metadata: version });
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
        local.channel = channel;
        panel.hidden = true;
        peer.disconnect();
      }
      socket.onmessage({ data });
    });
    channel.on("close", () => {
      clearTimeout(timeout);
      if (joining !== channel || closed) return;
      if (local.channel) fail();
      else retry("Room full or closed. Check the code and try again.");
    });
    channel.on("error", () => {
      clearTimeout(timeout);
      if (joining !== channel || closed) return;
      if (local.channel) fail();
      else retry("Couldn’t connect. Check the code and try again.");
    });
  }

  function register(attempt = 0) {
    const number = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    const room = String(number).padStart(6, "0");
    const id = quick ? prefix + "quick-" + version + "-" + slot : prefix + room;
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
        progress.textContent = "Quick Play · Public room";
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
      if (peer !== client || !host || step || channel.serialization !== "raw") return channel.close();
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
