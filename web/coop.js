const prefix = "delta-campaign-";
const version = new URL("../", import.meta.url).pathname.split("/").at(-2);
const mismatch = "Different game versions. Refresh both pages and try again.";

export function connect(code, { ready, receive, status, lost }) {
  const host = code === null;
  let peer, channel, timeout;
  let linked = false;
  let closed = false;

  function close() {
    closed = true;
    clearTimeout(timeout);
    peer?.destroy();
  }

  function fail(message = "Connection lost. Open a new room to try again.") {
    if (closed) return;
    close();
    lost(message);
  }

  function link(connection) {
    channel = connection;
    channel.on("close", () => fail(linked ? undefined : "Room full or closed. Check your code."));
    channel.on("error", () => fail());
    channel.on("data", raw => {
      if (closed) return;
      if (!linked) {
        if (host || raw !== version) return fail(mismatch);
        clearTimeout(timeout);
        linked = true;
        ready();
        return;
      }
      if (typeof raw !== "string") return fail();
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return fail();
      }
      if (host && (!Number.isInteger(data) || data < 0 || data > 63)) return fail();
      receive(data);
    });
  }

  function register(attempt = 0) {
    const room = code ?? String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    const client = new window.Peer(host ? prefix + room : undefined, {
      config: { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
    });
    peer = client;
    client.on("open", () => {
      if (closed || peer !== client || channel) return;
      if (host) {
        clearTimeout(timeout);
        status("Room " + room + " · Waiting for a friend");
      } else {
        link(client.connect(prefix + room, { serialization: "raw", reliable: true, metadata: version }));
      }
    });
    client.on("call", call => call.close());
    client.on("connection", incoming => {
      if (closed || !host || channel || incoming.serialization !== "raw") return incoming.close();
      incoming.on("error", () => incoming.close());
      incoming.on("open", () => {
        if (closed || channel) return incoming.close();
        if (incoming.metadata !== version) {
          incoming.send("mismatch");
          setTimeout(() => incoming.close(), 3000);
          return;
        }
        link(incoming);
        incoming.send(version);
        linked = true;
        ready();
      });
    });
    client.on("disconnected", () => {
      if (!linked && peer === client) fail("Disconnected from PeerJS Cloud. Try again.");
    });
    client.on("error", error => {
      if (closed || peer !== client || linked) return;
      if (host && error.type === "unavailable-id" && attempt < 4) {
        register(attempt + 1);
        client.destroy();
      } else if (error.type === "peer-unavailable") {
        fail("Room not found. Check your code.");
      } else {
        fail("Could not reach PeerJS Cloud. Try again.");
      }
    });
  }

  status("Connecting to PeerJS Cloud…");
  timeout = setTimeout(() => fail("Connection timed out. Check your network."), 20000);
  import("../peerjs.min.js").then(() => {
    if (closed) return;
    if (!host && (typeof code !== "string" || !/^\d{6}$/.test(code))) return fail("Enter a six-digit room code.");
    register();
  }).catch(() => fail("Could not load PeerJS. Refresh and try again."));

  return {
    close,
    send(data) {
      if (!closed && linked && channel.open) channel.send(JSON.stringify(data));
    },
  };
}
