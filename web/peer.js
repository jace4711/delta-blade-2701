import { acceptInput, lineup, lobbyPick, match, run, seats } from "./match.js";

export function directRoom(role, enableCopy) {
  const host = role === "host";
  const panel = document.querySelector("#direct");
  const outgoing = panel.querySelector("#outgoing");
  const code = outgoing.querySelector("input");
  const copy = outgoing.querySelector("button");
  const input = panel.querySelector("#incoming");
  const form = panel.querySelector("#join-room");
  const requests = panel.querySelector("#requests");
  const progress = panel.querySelector("#progress");
  const local = { id: 0, seq: 0, held: 0 };
  const peers = new Map([[0, local]]);
  const prefix = "delta-blade-2701-";
  let peer, module, step, cancel, joining, closed = false;
  const socket = {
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
      if (data !== "start") return receive(local, data);
      if (step || peers.size < 2) return roster();
      declinePending();
      panel.hidden = true;
      try {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
        const { players, picks } = lineup(peers);
        step = match(module, seed, players, picks);
        peer.disconnect();
        broadcast({ seed });
      } catch {
        fail();
      }
    },
  };

  function fail(reason = "Direct connection lost. Rejoin with a room code.") {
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
    for (const seat of peers.values()) send(seat, JSON.stringify({ id: seat.id, ...choices }));
    panel.hidden = peers.size === seats.length;
  }

  function receive(seat, data) {
    if (lobbyPick(seat, data, step)) return step ? undefined : roster();
    if (!step || typeof data !== "string" || data.length > 64 || !acceptInput(seat, data)) {
      if (!step && seat !== local) return seat.channel.close();
      return fail("Invalid player input.");
    }
    if (seat === local && seat.seq === 1) cancel = run(step, peers, broadcast, fail);
  }

  function declinePending() {
    for (const button of requests.querySelectorAll(".deny")) button.click();
  }

  function requestSeat(channel) {
    if (step || peers.size === seats.length || requests.childElementCount >= 7) return channel.close();
    const row = document.createElement("div");
    row.className = "row";
    const allow = document.createElement("button");
    const deny = document.createElement("button");
    allow.textContent = "Allow";
    deny.textContent = "Decline";
    deny.className = "deny";
    row.append("Guest " + channel.peer.slice(-4), allow, deny);
    requests.append(row);
    deny.onclick = () => channel.close();
    let seat;
    channel.on("close", () => {
      row.remove();
      if (closed || !seat) return;
      if (step) return fail();
      peers.delete(seat.id);
      roster();
    });
    channel.on("data", data => {
      if (!seat) return channel.close();
      receive(seat, data);
    });
    allow.onclick = () => {
      const id = seats.find(i => !peers.has(i));
      if (step || !channel.open || id === undefined) return channel.close();
      row.remove();
      seat = { id, channel, seq: 0, held: 0 };
      peers.set(id, seat);
      roster();
      if (peers.size === seats.length) declinePending();
    };
  }

  function retry(message) {
    const previous = joining;
    joining = null;
    previous?.close();
    if (closed) return;
    form.hidden = false;
    progress.textContent = message;
    input.select();
  }

  function join(event) {
    event.preventDefault();
    if (joining || !peer.open) return;
    form.hidden = true;
    progress.textContent = "Connecting…";
    const channel = peer.connect(prefix + input.value, { serialization: "raw", reliable: true });
    joining = channel;
    const timeout = setTimeout(() => {
      if (joining === channel && !channel.open) retry("Connection timed out. Check your network and try again.");
    }, 30000);
    channel.on("open", () => {
      clearTimeout(timeout);
      progress.textContent = "Waiting for approval as guest " + peer.id.slice(-4);
    });
    channel.on("data", data => {
      if (joining !== channel) return;
      if (!local.channel) {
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
      else retry("Room full, closed or declined. Check the code and try again.");
    });
    channel.on("error", () => {
      if (joining !== channel) return;
      if (local.channel) fail();
      else retry("Couldn’t connect. Check the code and try again.");
    });
  }

  function register(attempt = 0) {
    const number = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    const room = String(number).padStart(6, "0");
    const client = new window.Peer(host ? prefix + room : undefined, {
      config: { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
    });
    peer = client;
    client.on("open", () => {
      if (host) {
        code.value = room;
        outgoing.hidden = false;
        progress.textContent = "Share privately. Check each guest’s ID before allowing them.";
        roster();
      } else {
        form.hidden = false;
        progress.textContent = "Enter the host’s six-digit code.";
        input.focus();
      }
    });
    client.on("connection", channel => {
      if (!host || step || channel.serialization !== "raw") return channel.close();
      channel.on("error", () => channel.close());
      channel.on("open", () => requestSeat(channel));
    });
    client.on("call", call => call.close());
    client.on("disconnected", () => {
      if (closed || step || local.channel || peer !== client) return;
      if (host && peers.size > 1) {
        outgoing.hidden = true;
        progress.textContent = "Signaling offline. You can start with connected guests.";
      } else fail("Lost contact with PeerJS Cloud. Rejoin to try again.");
    });
    client.on("error", error => {
      if (closed || peer !== client || step || local.channel || (host && peers.size > 1)) return;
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
  form.onsubmit = join;
  document.querySelector("#notice").textContent = host ? "Creating room…" : "Join with code";
  progress.textContent = "Connecting to PeerJS Cloud…";
  async function start() {
    await import("./peerjs.min.js");
    if (host) module = await WebAssembly.compileStreaming(fetch(new URL("./game.wasm", import.meta.url)));
    if (!closed) register();
  }
  start().catch(() => fail("Couldn’t load multiplayer. Reload to try again."));
  return socket;
}
