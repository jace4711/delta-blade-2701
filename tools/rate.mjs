// Measures how strong each bot is, for `RATINGS` in `bots/ghost.blood`: `node tools/rate.mjs [matches for each pair]`.
// Every level plays matches to five points against every other one, and the ratings that explain the results best win.
// The ghost is not among them, since its strength follows from theirs: `node tools/ghost.mjs` checks that.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const NAMES = { 7: "Baby", 0: "Easy", 1: "Medium", 2: "Hard", 3: "Expert", 4: "Impossible", 6: "Old Impossible" };
const levels = Object.keys(NAMES).map(Number), file = join(root, "build", "headless.wasm");
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  for (const [a, b, from, to] of workerData) {
    let wins = 0, played = 0;
    for (let i = from; i < to; i++) {
      const pair = i % 2 ? [b, a] : [a, b];
      new Uint8Array(w.memory.buffer, data, 11).set([(i >> 1) % 4, 2, ...pair, 0, 0, 0, 0, 0, 0, 5]);
      if (Number(w.delta_blade_2701(1, BigInt(1 + i * 7919 + a * 101 + b), data, 11, out, 256))) continue;
      played++;
      if (pair[new DataView(w.memory.buffer).getInt32(out + 8, true)] === a) wins++;
    }
    parentPort.postMessage([a, b, wins, played]);
  }
} else {
  const many = Number(process.argv[2] ?? 200), jobs = [], cores = 10;
  wasm("delta_blade_2701.headless", join("build", "headless.wasm"));
  for (const a of levels) for (const b of levels) if (levels.indexOf(a) < levels.indexOf(b)) for (let i = 0; i < many; i += 10) jobs.push([a, b, i, Math.min(i + 10, many)]);
  const won = {}, met = {};
  await Promise.all(Array.from({ length: cores }, (_, n) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === n) });
    worker.on("message", ([a, b, wins, played]) => {
      won[[a, b]] = (won[[a, b]] ?? 0) + wins; won[[b, a]] = (won[[b, a]] ?? 0) + played - wins;
      met[[a, b]] = met[[b, a]] = (met[[a, b]] ?? 0) + played;
    });
    worker.on("error", failed); worker.on("exit", done);
  })));
  // Half a win for each side keeps a pair that never wins from going to infinity.
  const rating = Object.fromEntries(levels.map((l) => [l, 0]));
  for (let round = 0; round < 20000; round++) for (const a of levels) {
    let off = 0, all = 0;
    for (const b of levels) if (a !== b) { const n = met[[a, b]] + 1; off += won[[a, b]] + 0.5 - n / (1 + 10 ** ((rating[b] - rating[a]) / 400)); all += n; }
    rating[a] += off / all * 200;
  }
  for (const a of levels) console.log(`${NAMES[a].padEnd(13)}${String(Math.round(rating[a] - rating[0])).padStart(6)}   wins against each: ${levels.map((b) => a === b ? "  -" : String(Math.round(won[[a, b]] / met[[a, b]] * 100)).padStart(3)).join(" ")}`);
  const lost = Object.values(met).reduce((s, n) => s + many - n, 0) / 2;
  if (lost) console.log(`${lost} matches did not count, because they went wrong.`);
}
