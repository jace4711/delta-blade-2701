import { randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { acceptInput, lineup, lobbyPick, match, run, seats } from "../web/match.js";
import { quickTunnel } from "./cloudflare.mjs";
import { serve } from "./serve.mjs";

export async function room(host, guest, invites, address, port) {
  const folder = fileURLToPath(new URL("../build/web/", import.meta.url));
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const server = await serve(folder, port, address, hostLink);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const privateLink = `${origin}/#host=${host}`;
  let tunnel;
  async function hostLink() {
    let link = invites.find(url => url.startsWith("https://"));
    if (!link) {
      tunnel ??= quickTunnel(server, origin, () => {
        tunnel = undefined;
        if (invites[0]?.startsWith("https://")) invites.shift();
      }).then(url => {
        const invite = `${url}/#guest=${guest}`;
        invites.unshift(invite);
        return invite;
      }).catch(error => {
        tunnel = undefined;
        throw error;
      });
      link = await tunnel;
    }
    return { host: privateLink, guest: link };
  }
  server.hostLink = hostLink;
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 64 });
  const roles = new Map([["/match/" + host, "host"], ["/match/" + guest, "guest"]]);
  const peers = new Map();
  let step, clock;

  server.on("upgrade", (req, socket, head) => {
    const role = roles.get(req.url);
    const id = seats.find(i => !peers.has(i));
    const local = req.socket.remoteAddress === "127.0.0.1" && req.headers["cf-connecting-ip"] === undefined &&
      req.headers.host === "127.0.0.1:" + req.socket.localPort;
    const origin = (req.headers["cf-connecting-ip"] ? "https://" : "http://") + req.headers.host;
    if (!role || (role === "host" && (!local || peers.values().some(peer => peer.privateLink))) || (req.headers.origin && req.headers.origin !== origin)) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, ws => {
      if (step || id === undefined) return ws.close(1008, step ? "Match already started" : "Lobby full");
      const seat = { ws, id, pick: id, privateLink: role === "host", seq: 0, held: 0, alive: true };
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
          if (!next.privateLink) next.ws.send(JSON.stringify({ invites }));
        }
        if (!step) return lobby();
        clock?.();
        step = null;
        for (const partner of peers.values()) partner.ws.close(1000, "Player left");
        peers.clear();
      });
      ws.on("message", (data, binary) => {
        if (peers.get(seat.id) !== seat || binary) return ws.close(1008);
        const command = data.toString();
        if (lobbyPick(seat, command, step)) return step ? undefined : lobby();
        if (seat.id === 0 && !step && command === "start") {
          if (peers.size < 2) return lobby();
          const seed = randomInt(1, 2 ** 32);
          const { players, picks } = lineup(peers);
          try { step = match(module, seed, players, picks); } catch (error) {
            console.error(error);
            return ws.close(1011);
          }
          broadcast({ seed });
          return;
        }
        if (!step || !acceptInput(seat, data)) return ws.close(1008);
        if (seat.id === 0 && seat.seq === 1) {
          clock = run(step, peers, broadcast, () => {
            for (const { ws } of peers.values()) ws.terminate();
          });
        }
      });
      if (seat.privateLink || id === 0) ws.send(JSON.stringify({ invites }));
      lobby();
    });
  });

  function lobby() {
    const roster = lineup(peers);
    for (const [id, seat] of peers) {
      if (seat.ws.bufferedAmount > 65536) seat.ws.terminate();
      else seat.ws.send(JSON.stringify({ id, ...roster }));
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
