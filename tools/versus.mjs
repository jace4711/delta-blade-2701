// How strong several ghosts have to be for a fair match: `node tools/versus.mjs [matches for each point] [percent ...]`.
// A ghost stands in for the person, because one at their skill is an even opponent. Alone against a team, fair is to win half of
// the matches, and everybody against everybody, to win as often as each of the others. It looks for that strength and plays most
// matches near it. Options: kinds=1v2,1v3r,ffa3,dm4 (r and dm have respawn) goal=5 seconds=100 cores=10. From 65 percent on
// it is slow, because the best bots look ahead. The numbers go to TOGETHER in bots/ghost.blood.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const file = join(root, "build", "versus.wasm");
// As `tenths` in game/rating.blood counts, and back.
export const rating = (p) => Math.round(p < 10 ? 713 + (p - 1) / 9 * 287 : 1000 + (p - 10) / 90 * 1065);
export const percent = (v) => v < 1000 ? 1 + (v - 713) * 9 / 287 : 10 + (v - 1000) * 90 / 1065;
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  parentPort.on("message", ({ kind, me, other, i, goal }) => {
    const many = kind.startsWith("1v") ? 1 + parseInt(kind.slice(2)) : Number(kind.at(-1));
    // Four places, and only those with enough room for everybody.
    new Uint8Array(w.memory.buffer, data, 11).set([i % 4, many, kind.startsWith("1v") ? 1 : 0, /^dm|r$/.test(kind) ? 1 : 0, goal, me & 255, me >> 8, other & 255, other >> 8, 0, 0]);
    const bad = Number(w.delta_blade_2701(12, BigInt(1 + i * 7919 + me * 13 + other), data, 11, out, 256));
    const [won, points, theirs, ticks] = new Uint32Array(w.memory.buffer.slice(out, out + 16));
    parentPort.postMessage({ kind, me, other, bad, won, points, theirs, ticks });
  });
} else {
  const words = process.argv.slice(2), option = (name, otherwise) => words.find((w) => w.startsWith(name + "="))?.split("=")[1] ?? otherwise;
  const [each = 150, ...asked] = words.filter((w) => /^\d+$/.test(w)).map(Number);
  const kinds = option("kinds", "1v2,1v3,1v4,1v5,1v6,1v7").split(","), goal = Number(option("goal", 5)), limit = Number(option("seconds", 100)) * 1000;
  const skills = asked.length ? asked : [10, 20, 30, 40, 50, 60, 70];
  if (!process.env.BUILT) wasm("delta_blade_2701.headless", join("build", "versus.wasm"));
  // The Elo curve, as `expected` in game/rating.blood. `more` is how much stronger the others are together than one of them.
  const slope = Math.LN10 / 400, chance = (lead) => 1 / (1 + Math.exp(slope * lead));
  const cells = kinds.flatMap((kind) => skills.map((p) => ({ kind, p, me: rating(p), all: [], asked: 0, more: kind.startsWith("1v") ? [0, 0, 180, 340, 450, 550, 680, 780][parseInt(kind.slice(2))] : 0 })));
  const fit = (cell) => {
    let m = cell.more;
    for (let k = 0; k < 40; k++) {
      // A little pull to the usual number, so that nothing runs off while there are few matches.
      let g = -(m - cell.first) / 250 ** 2, h = 1 / 250 ** 2;
      for (const r of cell.all) { const q = chance(r.other + m - r.me); g += slope * (q - r.won); h += slope * slope * q * (1 - q); }
      m += Math.max(-200, Math.min(200, g / h));
    }
    cell.more = m;
  };
  for (const cell of cells) cell.first = cell.more;
  const begun = Date.now();
  let busy = 0, at = 0;
  await Promise.all(Array.from({ length: Number(option("cores", 10)) }, () => new Promise((end, failed) => {
    const worker = new Worker(new URL(import.meta.url));
    const give = () => {
      const open = cells.filter((c) => c.asked < each), cell = open.sort((a, b) => a.asked - b.asked)[0];
      if (!cell || Date.now() - begun > limit) { worker.terminate(); end(); return; }
      const team = cell.kind.startsWith("1v"), off = [-70, 70, 0][cell.asked % 3];
      const other = Math.max(713, Math.min(2183, Math.round(cell.me - cell.more + (team ? off : 0))));
      worker.cell = cell;
      worker.postMessage({ kind: cell.kind, me: cell.me, other, i: cell.asked++, goal });
    };
    worker.on("message", (r) => { const cell = worker.cell; if (!r.bad) { cell.all.push(r); if (r.kind.startsWith("1v") && cell.all.length % 10 === 0) fit(cell); } give(); });
    worker.on("error", failed);
    give();
  })));
  console.log(`${cells.reduce((n, c) => n + c.all.length, 0)} matches to ${goal} in ${Math.round((Date.now() - begun) / 1000)} s`);
  for (const c of cells) {
    const n = c.all.length, won = c.all.filter((r) => r.won).length;
    if (!n) continue;
    if (!c.kind.startsWith("1v")) { console.log(`${c.kind} skill ${String(c.p).padStart(3)}%: wins ${Math.round(won / n * 100)}% of ${n}, where ${Math.round(100 / Number(c.kind.at(-1)))}% is fair`); continue; }
    fit(c);
    const fair = c.me - c.more, floor = fair < 713, error = 1 / Math.sqrt(c.all.reduce((h, r) => { const q = chance(r.other + c.more - r.me); return h + slope * slope * q * (1 - q); }, 1e-9));
    console.log(`${c.kind} skill ${String(c.p).padStart(3)}%: together ${c.more.toFixed(0).padStart(4)} stronger (give or take ${error.toFixed(0)}), fair at ${floor ? " under Baby, who leaves a chance of " + Math.round(chance(713 + c.more - c.me) * 100) + "%" : percent(fair).toFixed(0).padStart(3) + "%"}   ${n} matches`);
  }
}
