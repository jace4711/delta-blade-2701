import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

export function room(host, guest, getServers, invites = []) {
  const peers = new Map();
  return async (req, res) => {
    const token = req.url.split("/").at(-1);
    const other = token === host ? guest : host;
    const reject = (status) => res.writeHead(status).end();
    if (token !== host && token !== guest) return reject(404);
    if (token === host && (req.socket.remoteAddress !== "127.0.0.1" || req.headers["cf-connecting-ip"] || req.headers.host !== "127.0.0.1:" + req.socket.localPort)) return reject(403);
    if (req.method === "GET") {
      if (peers.has(token)) return reject(409);
      peers.set(token, res);
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
      res.flushHeaders();
      if (token === host && invites.length) res.write(`event: invites\ndata: ${JSON.stringify(invites)}\n\n`);
      // Keep idle event streams open through the tunnel.
      const heartbeat = getServers && setInterval(() => res.write(": keepalive\n\n"), 30000);
      res.on("close", () => {
        clearInterval(heartbeat);
        if (peers.get(token) !== res) return;
        const partner = peers.get(other);
        peers.clear();
        partner?.end();
      });
      if (peers.size === 2) {
        if (getServers) {
          try {
            const servers = await getServers();
            if (peers.get(token) !== res) return;
            for (const peer of peers.values()) peer.write(`event: ice\ndata: ${JSON.stringify(servers)}\n\n`);
          } catch (error) {
            console.error(error.message);
            return res.end();
          }
        }
        peers.get(host).write("data: ready\n\n");
      }
      return;
    }
    if (req.method !== "POST" || req.headers["content-type"] !== "application/json") return reject(400);
    const target = peers.get(other);
    if (!target || !peers.has(token)) return reject(409);
    let body = "";
    for await (const chunk of req.setEncoding("utf8")) {
      body += chunk;
      if (body.length > 65536) return reject(413);
    }
    let message;
    try { message = JSON.parse(body); } catch { return reject(400); }
    if (message?.type !== (token === host ? "offer" : "answer") || typeof message.sdp !== "string") return reject(400);
    if (target !== peers.get(other) || target.writableNeedDrain) return reject(409);
    target.write(`data: ${JSON.stringify(message)}\n\n`);
    res.writeHead(204).end();
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const host = randomUUID(), guest = randomUUID();
  const folder = fileURLToPath(new URL("../build/web/", import.meta.url));
  await access(new URL("../build/web/lan.js", import.meta.url));
  const invites = [];
  const server = await serve(folder, Number(process.env.PORT ?? 0), "0.0.0.0", room(host, guest, undefined, invites));
  const { port } = server.address();
  console.log(`Host only: http://127.0.0.1:${port}/#host=${host}`);
  for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) {
    if (family === "IPv4" && !internal) invites.push(`http://${address}:${port}/#guest=${guest}`);
  }
  for (const link of invites) console.log(`Guest: ${link}`);
  console.log("Share only the guest link on your trusted LAN. Ctrl+C stops the server.");
}
