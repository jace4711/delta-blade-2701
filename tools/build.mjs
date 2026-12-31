// Builds the game into `build/web`, a folder of files that any web server can show.
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { blood, root, title, tools, wasm } from "./common.mjs";

if (process.platform === "win32") await import("./setup.mjs");
const out = join(root, "build", "web");
rmSync(out, { recursive: true, force: true });
// Keep every browser import and the WASM it loads on the same release.
const version = randomUUID();
const assets = join(out, version);
mkdirSync(assets, { recursive: true });

blood(["pkg", "fetch"]);
const game = join(out, "game.wasm");
wasm("delta_blade_2701.web", game);

// Stamp the fixed-width version label without changing WASM data offsets.
const git = spawnSync("git", ["--git-dir=.git", "rev-parse", "--verify", "HEAD"], { cwd: root, encoding: "utf8" });
if (git.status === 0 && /^[a-f0-9]{8}/.test(git.stdout)) {
  const bytes = readFileSync(game);
  const marker = "DEVBUILD";
  const offset = bytes.indexOf(marker);
  if (offset < 0 || offset !== bytes.lastIndexOf(marker)) throw new Error("Expected one DEVBUILD version label");
  bytes.write(git.stdout.toUpperCase(), offset, marker.length, "ascii");
  writeFileSync(game, bytes);
} else {
  console.warn("Git revision unavailable, showing DEVBUILD");
}

// The other half of Playlet's browser host is a script in its package.
const asked = blood(["--json", "pkg", "info", "playlet.web"], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });
const home = JSON.parse(asked.stdout.trim().split("\n").at(-1)).cache_path;
const host = [join(home, "playlet.js"), join(home, "web", "playlet.js")].find((p) => existsSync(p));
if (!host) throw new Error(`playlet.js is not in ${home}`);
// Route transient input reports to the network loop before Playlet persists saves.
const player = readFileSync(host, "utf8");
const save = "try { localStorage.setItem(";
const load = "for (let i = 0; i < localStorage.length; i++)";
if (!player.includes(load) || !player.includes(save)) throw new Error("Playlet save hook changed");
writeFileSync(join(assets, "playlet.js"), player.replace(load,
  'if (canvas.page) { text("page"); text(canvas.page); } ' + load).replace(save,
  'if (both[0] === "page") { canvas.page = both[1]; continue; } ' +
  'if (both[0] === "stats") { canvas.stats(both[1] === "1"); continue; } if (both[0] === "fight") { if (canvas.fight !== both[1]) { canvas.fight = both[1]; canvas.dispatchEvent(new CustomEvent("fight", { detail: both[1] === "1" })); } continue; } if (both[0] === "skill") { canvas.dispatchEvent(new CustomEvent("skill", { detail: both[1] })); continue; } if (both[0] === "match") { canvas.dispatchEvent(new CustomEvent("match", { detail: both[1] })); continue; } if (both[0] === "multiplayer") { canvas.dispatchEvent(new Event("multiplayer")); continue; } if (both[0] === "campaign") { canvas.dispatchEvent(new Event("campaign")); continue; } if (both[0] === "net-input") { canvas.netInput = Number(both[1]); continue; } if (both[0] === "net-state") { canvas.netState = both[1]; continue; } ' + save));

const safe = title().replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
writeFileSync(join(out, "index.html"), readFileSync(join(root, "web", "index.html"), "utf8").replaceAll("{{VERSION}}", version).replaceAll("{{COMMIT}}", git.status === 0 ? git.stdout.trim().slice(0, 12) : "unknown").replaceAll("{{TITLE}}", () => safe));
for (const file of ["icon.svg", "main.js", "pads.js", "menu.js", "touch.js", "record.js", "skill.js", "lan.js", "rollback.js", "match.js", "peer.js"]) cpSync(join(root, "web", file), join(assets, file));
for (const file of ["game/actors.js", "game/landscape.js", "game/campaign.js", "sim/campaign.js", "sim/missions.js", "web/coop.js", "web/menu.js", "web/campaign.js", "web/campaign.html"]) {
  cpSync(join(root, file), join(assets, file));
}
// Keep the campaign shinobi in the same hat as the arena fighters.
const hat = readFileSync(join(root, "game/art.blood"), "utf8").match(/const HAT: str = "([^"]+)"/);
if (!hat) throw new Error("Missing arena hat sprite");
writeFileSync(join(assets, "game/hat.js"), "export default " + JSON.stringify(hat[1].trim().split(/\r?\n/)) + ";\n");
const peerjs = join(root, "node_modules", "peerjs");
cpSync(join(peerjs, "dist", "peerjs.min.js"), join(assets, "peerjs.min.js"));
cpSync(join(peerjs, "LICENSE"), join(assets, "peerjs-license.txt"));
cpSync(game, join(assets, "game.wasm"));
console.log(`Built: build/web (${Math.round(statSync(game).size / 1000)} KB of game code)`);
