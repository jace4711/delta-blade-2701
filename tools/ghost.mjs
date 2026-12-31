// Checks how strong the ghost really is: `node tools/ghost.mjs [matches for each] [strength ...]`. For each strength it
// plays against the two bots next to it, and shows the strength that the results speak for.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const file = join("build", "ghost.wasm");
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  for (const { n, strength, level, i } of workerData) {
    const pair = i % 2 ? [level, 5] : [5, level];
    new Uint8Array(w.memory.buffer, data, 13).set([(i >> 1) % 4, 2, ...pair, 0, 0, 0, 0, 0, 0, 5, strength & 255, strength >> 8]);
    if (Number(w.delta_blade_2701(8, BigInt(1 + i * 7919 + strength * 31 + level), data, 13, out, 256))) continue;
    parentPort.postMessage([n, pair[new DataView(w.memory.buffer).getInt32(out + 8, true)] === 5]);
  }
} else {
  const RATINGS = readFileSync(join(root, "bots", "ghost.blood"), "utf8").match(/const RATINGS: \[i32; 8\] = \[(.*)\]/)[1].split(",").map(Number);
  const steps = [7, 0, 1, 3, 6, 4], many = Number(process.argv[2] ?? 100), jobs = [], cores = 10, sums = [];
  const strengths = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [1500, 1700, 1830, 1950];
  wasm("delta_blade_2701.headless", file);
  for (const strength of strengths) {
    const at = Math.max(1, steps.findIndex((l) => RATINGS[l] >= strength));
    for (const level of [steps[at - 1], steps[at]]) {
      const n = sums.push({ strength, level, wins: 0, played: 0 }) - 1;
      for (let i = 0; i < many; i++) jobs.push({ n, strength, level, i });
    }
  }
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === c) });
    worker.on("message", ([n, won]) => { sums[n].played++; if (won) sums[n].wins++; });
    worker.on("error", failed); worker.on("exit", done);
  })));
  for (const s of sums) {
    const p = (s.wins + 0.5) / (s.played + 1);
    console.log(`ghost of ${s.strength} against level ${s.level} (${RATINGS[s.level]}): wins ${(p * 100).toFixed(0)}% of ${s.played}, as strong as ${Math.round(RATINGS[s.level] + 400 * Math.log10(p / (1 - p)))}`);
  }
}
