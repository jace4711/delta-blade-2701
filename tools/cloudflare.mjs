import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

export function quickTunnel(server, origin, onClose) {
  return new Promise((resolve, reject) => {
    const child = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", origin], {
      stdio: ["ignore", "ignore", "pipe"],
      env: { HOME: process.env.HOME, PATH: process.env.PATH },
    });
    const stop = () => child.kill();
    server.once("close", stop);
    process.once("exit", stop);
    const timeout = setTimeout(() => {
      reject(new Error("Cloudflare tunnel timed out"));
      stop();
    }, 30000);
    child.once("error", reject);
    child.once("close", () => {
      clearTimeout(timeout);
      process.off("exit", stop);
      server.off("close", stop);
      onClose();
      reject(new Error("Cloudflare tunnel closed before connecting"));
    });
    // The CLI prints the hostname before it registers the connection.
    let url;
    createInterface({ input: child.stderr }).on("line", line => {
      url ??= line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com(?=\s|$)/)?.[0];
      if (url && line.includes("Registered tunnel connection")) {
        clearTimeout(timeout);
        resolve(url);
      }
    });
  });
}
