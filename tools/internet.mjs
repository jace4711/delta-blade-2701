import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { parseEnv } from "node:util";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { room } from "./lan.mjs";
import { serve } from "./serve.mjs";

export async function iceServers(key, token) {
  const response = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(key)}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: 3600 }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`TURN credentials failed (HTTP ${response.status})`);
  const { iceServers } = await response.json();
  if (!iceServers?.some((s) => s.username && s.credential && s.urls.some((url) => /^turns?:/.test(url)))) {
    throw new Error("Missing TURN server");
  }
  return iceServers;
}

async function connectionServers() {
  const path = homedir() + "/.cloudflared/delta-blade.env";
  const config = await readFile(path, "utf8").then(parseEnv).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return {};
  });
  const key = process.env.TURN_KEY_ID ?? config.TURN_KEY_ID;
  const token = process.env.TURN_KEY_API_TOKEN ?? config.TURN_KEY_API_TOKEN;
  if (key && token) {
    try { return await iceServers(key, token); }
    catch (error) { console.error(error.message); }
  }
  console.warn("TURN unavailable. Trying direct connections only.");
  return [{ urls: ["stun:stun.cloudflare.com:3478"] }];
}

export async function hostGame(host, guest) {
  const { GAME_HOSTNAME, GAME_TUNNEL } = process.env;
  if (!/^[a-z0-9.-]+$/i.test(GAME_HOSTNAME ?? "") || !/^[a-z0-9][a-z0-9-]*$/i.test(GAME_TUNNEL ?? "")) {
    throw new Error("Set GAME_HOSTNAME and GAME_TUNNEL");
  }
  const folder = fileURLToPath(new URL("../build/web/", import.meta.url));
  await access(new URL("../build/web/lan.js", import.meta.url));
  const invite = `https://${GAME_HOSTNAME}/#guest=${guest}`;
  const signal = room(host, guest, connectionServers, [invite]);
  const server = await serve(folder, Number(process.env.PORT ?? 0), "127.0.0.1", signal);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const tunnel = spawn("cloudflared", ["tunnel", "run", "--url", origin, GAME_TUNNEL], {
    stdio: "inherit", env: { HOME: process.env.HOME, PATH: process.env.PATH },
  });
  tunnel.on("exit", (code) => process.exit(code ?? 1));
  process.on("exit", () => tunnel.kill());
  console.log(`Host only: ${origin}/#host=${host}`);
  console.log(`Guest: ${invite}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await hostGame(randomUUID(), randomUUID());
