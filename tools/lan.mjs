import { randomInt, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { match } from "./match.mjs";
import { quickTunnel } from "./cloudflare.mjs";
import { serve } from "./serve.mjs";

export async function room(host, guest, invites, address, port) {
  const folder = fileURLToPath(new URL("../build/web/", import.meta.url));
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const server = await serve(folder, port, address, hostLink);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const privateLink = `${origin}/#host=${host}`;
  let tunnel;
  async function hostLink(cloudflare) {
    if (cloudflare) {
      let link = invites.find(url => url.startsWith("https://"));
      if (!link) {
        tunnel ??= quickTunnel(server, origin, () => {
          tunnel = undefined;
          if (invites[0]?.startsWith("https://")) invites.shift();
        }).then(url => {
          const invite = `${url}/#guest=${guest}`;
          invites.unshift(invite);
          return invite;
        });
        link = await tunnel;
      }
      return { host: privateLink, guest: link };
    }
    if (!invites.length) throw new Error("No guest address available");
    return privateLink;
  }
  server.hostLink = hostLink;
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 64 });
  const roles = new Map([["/match/" + host, "host"], ["/match/" + guest, "guest"]]);
  const seats = Array.from({ length: 8 }, (_, i) => i);
  const peers = new Map();
  let step, clock;

  server.on("upgrade", (req, socket, head) => {
    const role = roles.get(req.url);
    const id = seats.find(i => !peers.has(i));
    const local = req.socket.remoteAddress === "127.0.0.1" && !req.headers["cf-connecting-ip"] &&
      req.headers.host === "127.0.0.1:" + req.socket.localPort;
    const origin = (req.headers["cf-connecting-ip"] ? "https://" : "http://") + req.headers.host;
    if (!role || (role === "host" && (!local || peers.values().some(peer => peer.privateLink))) || (req.headers.origin && req.headers.origin !== origin)) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, ws => {
      if (step || id === undefined) return ws.close(1008, step ? "Match already started" : "Lobby full");
      const seat = { ws, id, privateLink: role === "host", seq: 0, held: 0, alive: true };
      peers.set(id, seat);
      ws.on("pong", () => { seat.alive = true; });
      ws.on("error", () => ws.terminate());
      ws.on("close", () => {
        if (peers.get(seat.id) !== seat) return;
        peers.delete(seat.id);
        if (!step && seat.id === 0 && peers.size) {
          // P1 carries the menu controls. Map iteration preserves join order across seat reuse.
          const next = peers.values().next().value;
          peers.delete(next.id);
          next.id = 0;
          peers.set(0, next);
        }
        if (!step) return lobby();
        clearTimeout(clock);
        step = null;
        for (const partner of peers.values()) partner.ws.close(1000, "Player left");
        peers.clear();
      });
      ws.on("message", (data, binary) => {
        if (peers.get(seat.id) !== seat || binary) return ws.close(1008);
        if (seat.id === 0 && !step && data.toString() === "start") {
          if (peers.size < 2) return lobby();
          const seed = randomInt(1, 2 ** 32);
          try { step = match(module, seed, seats.filter(i => peers.has(i))); } catch (error) {
            console.error(error);
            return ws.close(1011);
          }
          broadcast({ seed });
          return;
        }
        let packet;
        try { packet = JSON.parse(data); } catch { return ws.close(1008); }
        if (!step || !Array.isArray(packet) || packet.length !== 2 || packet[0] !== seat.seq + 1 ||
            !Number.isInteger(packet[1]) || packet[1] < 0 || packet[1] >= 2 ** 26) return ws.close(1008);
        const input = packet[1];
        const target = input >>> 20;
        const goal = (input >>> 16) & 15;
        if (seat.id === 0 ? goal > 9 || (target && (target < 8 || target > 48)) : input > 255) return ws.close(1008);
        seat.seq++;
        // A hover must not replace a tap or combine two item numbers in one tick.
        const previous = seat.mask ?? 0;
        const buttons = (previous | input) & 65535;
        const selection = previous & 0xff00 ? previous >>> 16 : target || (previous >>> 16);
        seat.mask = (selection << 16) | buttons;
        seat.held = input & 127;
        if (seat.id === 0 && seat.seq === 1) run(Math.max(1, goal));
      });
      if (seat.privateLink) ws.send(JSON.stringify({ invites }));
      lobby();
    });
  });

  function lobby() {
    const players = seats.filter(i => peers.has(i));
    for (const [id, seat] of peers) seat.ws.send(JSON.stringify({ id, players }));
  }

  function broadcast(message) {
    const data = JSON.stringify(message);
    for (const { ws } of peers.values()) {
      if (ws.bufferedAmount > 65536) ws.terminate();
      else ws.send(data);
    }
  }

  function run(goal) {
    const players = seats.map(i => peers.get(i));
    let next = performance.now();
    function tick() {
      try {
        const masks = players.map(p => p?.mask ?? p?.held ?? 0);
        const state = step(masks, goal);
        broadcast([masks, goal, players.map(p => p?.seq ?? 0), state]);
      } catch (error) {
        console.error(error);
        for (const { ws } of peers.values()) ws.terminate();
        return;
      }
      for (const seat of peers.values()) seat.mask = undefined;
      goal = 0;
      next = Math.max(next + 1000 / 60, performance.now() - 50);
      clock = setTimeout(tick, Math.max(0, next - performance.now()));
    }
    tick();
  }

  const heartbeat = setInterval(() => {
    for (const seat of peers.values()) {
      if (!seat.alive) seat.ws.terminate();
      else {
        seat.alive = false;
        seat.ws.ping();
      }
    }
  }, 15000);
  server.on("close", () => clearInterval(heartbeat));
  return server;
}

export async function startLan(requestedPort) {
  const addresses = Object.values(networkInterfaces()).flat()
    .filter(net => net.family === "IPv4" && !net.internal);
  if (!addresses.length) throw new Error("Connect to a LAN before hosting.");
  const host = randomUUID(), guest = randomUUID(), invites = [];
  const server = await room(host, guest, invites, "0.0.0.0", requestedPort);
  const { port } = server.address();

  invites.push(...addresses.map(net => `http://${net.address}:${port}/#guest=${guest}`));
  const link = await server.hostLink(false);
  console.log(`Host only: ${link}`);
  for (const invite of invites) console.log(`Guest: ${invite}`);
  console.log("Share only the guest link on your trusted LAN. Ctrl+C stops the server.");
  return link;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await startLan(Number(process.env.PORT ?? 0));
