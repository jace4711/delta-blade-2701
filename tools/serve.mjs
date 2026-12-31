// A small web server for this computer only: `node tools/serve.mjs [folder] [port]`.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, resolve, normalize, extname, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".wasm": "application/wasm", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };

export function serve(folder, port, address = "127.0.0.1", signal) {
  const base = resolve(folder);
  const server = createServer(async (request, response) => {
    try {
      if (signal && request.url.startsWith("/signal/")) return await signal(request, response);
      let path = normalize(join(base, decodeURIComponent(new URL(request.url, "http://localhost").pathname)));
      if (path !== base && !path.startsWith(base.endsWith(sep) ? base : base + sep)) throw new Error("outside");
      if ((await stat(path)).isDirectory()) path = join(path, "index.html");
      const data = await readFile(path);
      response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-cache" });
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
    try { port = (await serve(folder, port)).address().port; break; } catch (e) { if (e.code !== "EADDRINUSE" || tries > 20) throw e; port++; }
  }
  console.log(`The game is at http://localhost:${port}  (press Ctrl+C here to stop)`);
}
