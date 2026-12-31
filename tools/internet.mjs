import { tunnelBinary } from "./cloudflare.mjs";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { room } from "./lan.mjs";

export async function hostGame(host, guest) {
  const { GAME_HOSTNAME, GAME_TUNNEL } = process.env;
  const port = Number(process.env.PORT ?? 0);
  if (GAME_HOSTNAME === undefined && GAME_TUNNEL === undefined) {
    const server = await room(host, guest, [], "127.0.0.1", port);
    try {
      const links = await server.hostLink();
      console.log("Host only:", links.host);
      console.log("Public guest link:", links.guest);
    } catch (error) {
      server.close();
      throw error;
    }
    return;
  }
  if (!/^[a-z0-9.-]+$/i.test(GAME_HOSTNAME ?? "") || !/^[a-z0-9][a-z0-9-]*$/i.test(GAME_TUNNEL ?? "")) {
    throw new Error("Set GAME_HOSTNAME and GAME_TUNNEL");
  }
  const bin = await tunnelBinary();
  const invite = `https://${GAME_HOSTNAME}/#guest=${guest}`;
  const server = await room(host, guest, [invite], "127.0.0.1", port);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const tunnel = spawn(bin, ["tunnel", "run", "--url", origin, GAME_TUNNEL], {
    stdio: "inherit", env: { HOME: process.env.HOME, PATH: process.env.PATH },
  });
  tunnel.on("error", error => {
    console.error(error);
    server.close();
    process.exitCode = 1;
  });
  tunnel.on("exit", (code) => process.exit(code ?? 1));
  process.on("exit", () => tunnel.kill());
  console.log(`Host only: ${origin}/#host=${host}`);
  console.log(`Guest: ${invite}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await hostGame(randomUUID(), randomUUID());
