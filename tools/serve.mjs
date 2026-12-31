// A small web server for this computer only: `node tools/serve.mjs [folder] [port]`.
import { createServer } from "node:http";
import { appendFile, mkdir, readFile, stat } from "node:fs/promises";
import { join, resolve, normalize, extname, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".wasm": "application/wasm", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };

/// Adds a recorded part to the file of the day. Several gzip files after each other are one.
async function record(request, folder) {
  const own = ["http://localhost:", "http://127.0.0.1:"].some(start => (start + request.socket.localPort) === request.headers.origin);
  if (!own || Object.keys(request.headers).some(name => name.startsWith("cf-") || name === "x-forwarded-for")) return 403;
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > 1e6) return 413;
    parts.push(part);
  }
  const data = Buffer.concat(parts);
  if (data[0] !== 0x1f || data[1] !== 0x8b) return 400;
  await mkdir(folder, { recursive: true });
  await appendFile(join(folder, new Date().toLocaleDateString("sv") + ".gz"), data);
  return 204;
}

export function serve(folder, port, address = "127.0.0.1", recordings) {
  const base = resolve(folder);
  const server = createServer(async (request, response) => {
    try {
      if (recordings && request.method === "POST" && request.url === "/recording") {
        response.writeHead(await record(request, recordings)).end();
        return;
      }
      let path = normalize(join(base, decodeURIComponent(new URL(request.url, "http://localhost").pathname)));
      if (path !== base && !path.startsWith(base.endsWith(sep) ? base : base + sep)) throw new Error("outside");
      if ((await stat(path)).isDirectory()) path = join(path, "index.html");
      const data = await readFile(path);
      const extension = extname(path);
      response.writeHead(200, {
        "content-type": TYPES[extension] ?? "application/octet-stream",
        "cache-control": extension === ".html" ? "no-store" : "no-cache",
      });
      response.end(data);
    } catch {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("Not found");
    }
  });
  return new Promise((done, failed) => { server.once("error", failed); server.listen(port, address, () => done(server)); });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const folder = process.argv[2] ?? join(root, "build", "web");
  let port = Number(process.argv[3] ?? process.env.PORT ?? 8080);
  try { await stat(join(folder, "index.html")); } catch { console.error("There is nothing to play yet. Build the game first: npm run build"); process.exit(1); }
  for (let tries = 0; ; tries++) {
    try { port = (await serve(folder, port, undefined, join(root, "recordings"))).address().port; break; } catch (e) { if (e.code !== "EADDRINUSE" || tries > 20) throw e; port++; }
  }
  console.log(`The game is at http://localhost:${port}  (press Ctrl+C here to stop)`);
}
