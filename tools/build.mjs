// Builds the game into `build/web`, a folder of files that any web server can show.
import { execFileSync, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { blood, root, title, tools, wasm } from "./common.mjs";
import { releaseLabel } from "./release.mjs";

if (process.platform === "win32") await import("./setup.mjs");
// Everything goes into a folder of its own first, so that the last build stays playable until this one is complete.
const web = join(root, "build", "web"), out = join(root, "build", "web-next");
const publish = () => {
  rmSync(web, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  renameSync(out, web);
};
rmSync(out, { recursive: true, force: true });
// Keep every browser import and the WASM it loads on the same release.
const assets = join(out, "assets");
mkdirSync(assets, { recursive: true });

blood(["pkg", "fetch"]);
const game = join(out, "game.wasm");
wasm("delta_blade_2701.web", game);

const bytes = readFileSync(game);
const wasmHash = hash("sha256", bytes);

// Stamp the fixed-width version label without changing WASM data offsets.
const git = spawnSync("git", ["--git-dir=.git", "rev-parse", "--verify", "HEAD"], { cwd: root, encoding: "utf8" });
const marker = "DEVBUILD".padEnd(16);
const tags = git.status === 0
  ? execFileSync("git", ["tag", "--points-at", "HEAD", "--sort=-version:refname"], { cwd: root, encoding: "utf8" }).split(/\r?\n/)
  : [];
const label = releaseLabel(tags, process.env.GAME_VERSION);
if (label) {
  const offset = bytes.indexOf(marker);
  if (offset < 0 || offset !== bytes.lastIndexOf(marker)) throw new Error("Expected one DEVBUILD version label");
  bytes.write(label.toUpperCase().padEnd(marker.length), offset, marker.length, "ascii");
  writeFileSync(game, bytes);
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
  'if (both[0] === "neurons") { canvas.neurons?.(both[1]); continue; } ' +
  'if (both[0] === "fighter-tags") { canvas.fighterTags?.(both[1]); continue; } ' +
  'if (both[0] === "page") { canvas.page = both[1]; continue; } ' +
  'if (both[0] === "stats") { canvas.stats(both[1] === "1"); continue; } if (both[0] === "fight") { if (canvas.fight !== both[1]) { canvas.fight = both[1]; canvas.dispatchEvent(new CustomEvent("fight", { detail: both[1] === "1" })); } continue; } if (both[0] === "skill") { canvas.dispatchEvent(new CustomEvent("skill", { detail: both[1] })); continue; } if (both[0] === "match") { canvas.dispatchEvent(new CustomEvent("match", { detail: both[1] })); continue; } if (both[0] === "rumble") { canvas.dispatchEvent(new CustomEvent("rumble", { detail: both[1] })); continue; } if (both[0] === "multiplayer") { canvas.dispatchEvent(new CustomEvent("multiplayer", { detail: both[1] })); continue; } if (both[0] === "net-input") { canvas.netInput = Number(both[1]); continue; } if (both[0] === "net-state") { canvas.netState = both[1]; continue; } ' + save));

for (const file of ["icon.svg", "main.js", "neurons.js", "pads.js", "layout.js", "menu.js", "touch.js", "record.js", "skill.js", "lan.js", "rollback.js", "match.js", "peer.js"]) cpSync(join(root, "web", file), join(assets, file));
const peerjs = join(root, "node_modules", "peerjs");
cpSync(join(peerjs, "dist", "peerjs.min.js"), join(assets, "peerjs.min.js"));

const safe = title().replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const template = readFileSync(join(root, "web", "index.html"), "utf8");
// Ignore Git stamps and keep the UUID shape recognized by already-open tabs.
// Publish the reference gallery separately so opening the game never loads its frames.
const art = join(out, "art");
cpSync(join(root, "openwiki", "maps", "art"), art, { recursive: true });
cpSync(join(root, "openwiki", "maps", "atlas.html"), join(art, "atlas.html"));
const fingerprint = dir => readdirSync(dir).sort().map(name => [name, hash("sha256", readFileSync(join(dir, name)))]);
const digest = hash("sha256", JSON.stringify([template, safe, wasmHash, fingerprint(assets), fingerprint(art)]));
const version = digest.slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

const commit = git.status === 0 ? git.stdout.trim().slice(0, 12) : "unknown";
writeFileSync(join(out, "version.txt"), version);
if (process.argv.includes("--check")) { publish(); process.exit(0); }
writeFileSync(join(out, "index.html"), template.replaceAll("{{VERSION}}", version).replaceAll("{{COMMIT}}", commit).replaceAll("{{TITLE}}", () => safe));
cpSync(join(peerjs, "LICENSE"), join(assets, "peerjs-license.txt"));
cpSync(game, join(assets, "game.wasm"));
renameSync(assets, join(out, version));
publish();
console.log(`Built: build/web (${Math.round(bytes.length / 1000)} KB of game code)`);
