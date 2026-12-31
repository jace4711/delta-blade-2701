import { acceptInput, lineup, lobbyPick, match, run, seats } from "./match.js";

export function directRoom(role, enableCopy) {
  const host = role === "host";
  const panel = document.querySelector("#direct");
  const outgoing = panel.querySelector("#outgoing");
  const code = outgoing.querySelector("input");
  const copy = outgoing.querySelector("button");
  const input = panel.querySelector("#incoming");
  const exchange = panel.querySelector("#exchange");
  const progress = panel.querySelector("#progress");
  const local = { id: 0, seq: 0, held: 0 };
  const peers = new Map([[0, local]]);
  let pending, step, cancel, closed = false;
  const socket = {
    readyState: WebSocket.OPEN,
    close() {
      if (closed) return;
      closed = true;
      socket.readyState = WebSocket.CLOSED;
      cancel?.();
      pending?.close();
      for (const seat of peers.values()) seat.pc?.close();
    },
    send(data) {
      if (!host) return send(local, data);
      if (data !== "start") return receive(local, data);
      if (step || peers.size < 2) return roster();
      pending?.close();
      pending = null;
      panel.hidden = true;
      try {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
        const { players, picks } = lineup(peers);
        step = match(module, seed, players, picks);
        broadcast({ seed });
      } catch {
        fail();
      }
    },
  };

  function fail(reason = "Direct connection lost. Exchange fresh codes to reconnect.") {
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
    } else if (seat.channel.readyState !== "open" || seat.channel.bufferedAmount > 65536) {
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

  function reset(message) {
    pending?.close();
    pending = null;
    outgoing.hidden = true;
    code.value = input.value = "";
    input.hidden = host;
    input.placeholder = host ? "Paste answer" : "Paste offer";
    exchange.textContent = host ? "Create offer" : "Create answer";
    exchange.disabled = false;
    progress.textContent = message || (host ? "Create an offer for one guest." : "Paste the host’s offer here.");
  }

  function createPeer() {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] });
    pending = pc;
    const channel = pc.createDataChannel("match", { negotiated: true, id: 0 });
    const seat = host ? { id: seats.find(i => !peers.has(i)), seq: 0, held: 0 } : local;
    Object.assign(seat, { pc, channel });
    function disconnected() {
      if (closed || pc.connectionState === "closed") return;
      if (pending === pc) return reset("Couldn’t connect. Try fresh codes or use a lobby link.");
      if (peers.get(seat.id)?.pc !== pc) return;
      if (!host || step) return fail();
      peers.delete(seat.id);
      pc.close();
      roster();
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") disconnected();
    };
    channel.onclose = disconnected;
    channel.onopen = () => {
      if (pending !== pc || closed) return;
      pending = null;
      if (host) {
        peers.set(seat.id, seat);
        channel.onmessage = event => receive(seat, event.data);
        reset("Guest connected. Create another offer or choose fighters.");
        roster();
      } else {
        panel.hidden = true;
        channel.onmessage = event => socket.onmessage(event);
      }
    };
    pc.onicecandidate = event => {
      if (event.candidate || pending !== pc || closed) return;
      code.value = JSON.stringify(pc.localDescription);
      outgoing.hidden = false;
      copy.textContent = "Copy code";
      input.hidden = !host;
      exchange.disabled = !host;
      exchange.textContent = host ? "Connect" : "Waiting…";
      progress.textContent = host ? "Send this offer, then paste the guest’s answer." : "Send this answer back to the host.";
    };
    return pc;
  }

  let module;
  async function exchangeCodes() {
    exchange.disabled = true;
    let pc = pending;
    try {
      if (!pc) pc = createPeer();
      if (!input.hidden) {
        if (input.value.length > input.maxLength) throw new Error("Code too long");
        const description = JSON.parse(input.value);
        if (description.type !== (host ? "answer" : "offer") || typeof description.sdp !== "string" ||
            /^m=(?!application )/m.test(description.sdp)) throw new Error("Invalid code");
        await pc.setRemoteDescription(description);
        if (pending !== pc) return;
        if (host) {
          progress.textContent = "Connecting…";
          return;
        }
      }
      progress.textContent = "Gathering network addresses…";
      await pc.setLocalDescription();
    } catch {
      if (pending === pc) {
        progress.textContent = "Couldn’t use that code. Check it or reset to try again.";
        exchange.disabled = false;
      }
    }
  }

  panel.hidden = false;
  enableCopy(code, copy, progress);
  exchange.onclick = exchangeCodes;
  panel.querySelector("#retry").onclick = () => reset();
  reset();
  if (host) {
    panel.hidden = true;
    WebAssembly.compileStreaming(fetch(new URL("./game.wasm", import.meta.url))).then(result => {
      module = result;
      if (!closed) roster();
    }).catch(() => fail("Couldn’t load the match. Reload to try again."));
  } else document.querySelector("#notice").textContent = "Join direct";
  return socket;
}
