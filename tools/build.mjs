// Builds the game into `build/web`, a folder of files that any web server can show.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { blood, root, title, tools, wasm } from "./common.mjs";

if (process.platform === "win32") await import("./setup.mjs");
const out = join(root, "build", "web");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

blood(["pkg", "fetch"]);
wasm("delta_blade_2701.web", join("build", "web", "game.wasm"));

// The other half of Playlet's browser host is a script in its package.
const asked = blood(["--json", "pkg", "info", "playlet.web"], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });
const home = JSON.parse(asked.stdout.trim().split("\n").at(-1)).cache_path;
const host = [join(home, "playlet.js"), join(home, "web", "playlet.js")].find((p) => existsSync(p));
if (!host) throw new Error(`playlet.js is not in ${home}`);
// Route transient input reports to the network loop before Playlet persists saves.
const player = readFileSync(host, "utf8");
const save = "try { localStorage.setItem(";
if (!player.includes(save)) throw new Error("Playlet save hook changed");
writeFileSync(join(out, "playlet.js"), player.replace(save,
  'if (both[0] === "multiplayer") { canvas.dispatchEvent(new Event("multiplayer")); continue; } if (both[0] === "net-input") { canvas.netInput = Number(both[1]); continue; } if (both[0] === "net-state") { canvas.netState = both[1]; continue; } ' + save));

const safe = title().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
writeFileSync(join(out, "index.html"), readFileSync(join(root, "web", "index.html"), "utf8").replaceAll("{{TITLE}}", safe));
for (const file of ["main.js", "pads.js", "lan.js", "rollback.js", "icon.svg"]) cpSync(join(root, "web", file), join(out, file));
console.log(`Built: build/web (${Math.round(statSync(join(out, "game.wasm")).size / 1000)} KB of game code)`);
