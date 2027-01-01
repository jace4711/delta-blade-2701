import { randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { acceptInput, budget, lineup, lobbyMessage, lobbyPick, match, run, seats } from "../web/match.js";
import { serve } from "./serve.mjs";

export async function room(host, guest, invites, address, port) {
  const folder = fileURLToPath(new URL("../build/web/", import.meta.url));
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const server = await serve(folder, port, address);
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 64 });
  const roles = new Map([["/match/" + host, "host"], ["/match/" + guest, "guest"]]);
  const peers = new Map();
  let step, clock, serial = 0, guests = 0, cpu = 1;
  function startClock() {
    clock = run(step, peers, broadcast, () => {
      for (const { ws } of peers.values()) ws.terminate();
    });
  }

  const allowJoin = budget(16, 32);
  server.on("upgrade", (req, socket, head) => {
    const role = roles.get(req.url);
    const id = seats.find(i => !peers.has(i));
    const local = req.socket.remoteAddress === "127.0.0.1" && req.headers["cf-connecting-ip"] === undefined &&
      req.headers.host === "127.0.0.1:" + req.socket.localPort;
    const origin = "http://" + req.headers.host;
    if (!role || (role === "host" && (!local || peers.values().some(peer => peer.privateLink))) || req.headers.origin !== origin || !allowJoin()) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, ws => {
      if (step || id === undefined || (guests && id > guests)) return ws.close(1008, step ? "Match already started" : "Lobby full");
      const seat = { ws, id, kick: "kick " + ++serial, pick: id, privateLink: role === "host", seq: 0, held: 0, alive: true };
      peers.set(id, seat);
      ws.on("pong", () => { seat.alive = true; });
      ws.on("error", () => ws.terminate());
      ws.on("close", () => {
        if (peers.get(seat.id) !== seat) return;
        peers.delete(seat.id);
        if (!peers.size) { guests = 0; cpu = 1; }
        if (!step && seat.id === 0 && peers.size) {
          // P1 carries the menu controls. Map iteration preserves join order across seat reuse.
          const next = peers.values().next().value;
          peers.delete(next.id);
          next.id = 0;
          peers.set(0, next);
          if (!next.privateLink) next.ws.send(JSON.stringify({ invites }));
        }
        if (!step) return lobby();
        if (peers.size) {
          if (!clock && seat.id === 0) startClock();
          return;
        }
        clock?.();
        clock = step = null;
      });
      const inputs = budget(180, 600), actions = budget(15, 30);
      ws.on("message", (data, binary) => {
        if (ws.readyState !== ws.OPEN) return;
        if (peers.get(seat.id) !== seat || binary) return ws.close(1008);
        const command = data.toString();
        if (!(step ? inputs : actions)()) return ws.close(1008, "Message rate exceeded");
        if (seat.id === 0 && /^cpus [0-7] [0-5]$/.test(command)) {
          if (step) return;
          const [, count, level] = command.split(" ").map(Number);
          if (!count || count >= Math.max(...peers.keys())) {
            guests = count;
            cpu = level;
          }
          return lobby();
        }
        if (lobbyPick(peers, seat, command, step)) return step ? undefined : lobby();
        if (seat.id === 0 && command.startsWith("kick ")) {
          if (step) return;
          const guest = peers.values().find(player => player.id !== 0 && player.kick === command);
          if (!guest) return;
          peers.delete(guest.id);
          guest.ws.close(1000, "Removed by the host.");
          return lobby();
        }
        const leader = seats.find(i => peers.has(i));
        if (!step || !acceptInput(seat, data, leader)) return ws.close(1008);
        if (!clock && seat.id === leader) startClock();
      });
      if (seat.privateLink || id === 0) ws.send(JSON.stringify({ invites }));
      lobby();
    });
  });

  function lobby() {
    const roster = lineup(peers);
    if (guests) roster.guests = guests;
    if (cpu !== 1) roster.cpu = cpu;
    for (const [id, seat] of peers) {
      if (seat.ws.bufferedAmount > 65536) seat.ws.terminate();
      else seat.ws.send(lobbyMessage(peers, roster, id));
    }
    if (!peers.size || (!guests && peers.size < 2) || roster.ready.length !== peers.size) return;
    const seed = randomInt(1, 2 ** 32);
    try {
      step = match(module, seed, roster.players, roster.picks, guests, false, cpu);
      broadcast({ seed });
    } catch (error) {
      console.error(error);
      for (const { ws } of peers.values()) ws.close(1011);
    }
  }

  function broadcast(message) {
    const data = JSON.stringify(message);
    for (const { ws } of peers.values()) {
      if (ws.bufferedAmount > 65536) ws.terminate();
      else ws.send(data);
    }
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
