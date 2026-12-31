import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { room } from "./lan.mjs";

export async function hostGame(host, guest) {
  const { GAME_HOSTNAME, GAME_TUNNEL } = process.env;
  if (!/^[a-z0-9.-]+$/i.test(GAME_HOSTNAME ?? "") || !/^[a-z0-9][a-z0-9-]*$/i.test(GAME_TUNNEL ?? "")) {
    throw new Error("Set GAME_HOSTNAME and GAME_TUNNEL");
  }
  const invite = `https://${GAME_HOSTNAME}/#guest=${guest}`;
  const server = await room(host, guest, [invite], "127.0.0.1", Number(process.env.PORT ?? 0));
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
