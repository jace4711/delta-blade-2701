// Checks that the ghost gets stronger with the skill of the person: `node tools/ghost.mjs [matches for each] [percent ...]`.
// At each percentage it plays against Easy, Medium, Expert and the older Impossible. From 77 percent on it looks ahead, which takes long.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const file = join("build", "ghost.wasm"), against = { 0: "Easy", 1: "Medium", 3: "Expert", 6: "old Impossible" };
// As `tenths` in game/rating.blood counts: Easy is at 10 and Impossible at 100 percent.
const ratings = readFileSync(join(root, "bots", "ghost.blood"), "utf8").match(/const RATINGS: \[i32; 8\] = \[(.*)\]/)[1].split(",").map(Number);
const rating = (percent) => Math.round(percent < 10 ? ratings[7] + (percent - 1) / 9 * (ratings[0] - ratings[7]) : ratings[0] + (percent - 10) / 90 * (ratings[4] - ratings[0]));
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  for (const { percent, level, i } of workerData) {
    const pair = i % 2 ? [level, 5] : [5, level], strength = rating(percent);
    new Uint8Array(w.memory.buffer, data, 13).set([(i >> 1) % 4, 2, ...pair, 0, 0, 0, 0, 0, 0, 5, strength & 255, strength >> 8]);
    if (Number(w.delta_blade_2701(8, BigInt(1 + i * 7919 + percent * 31 + level), data, 13, out, 256))) continue;
    parentPort.postMessage([percent, level, pair[new DataView(w.memory.buffer).getInt32(out + 8, true)] === 5]);
  }
} else {
  const many = Number(process.argv[2] ?? 60), cores = 10, jobs = [], sums = {};
  const percents = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [5, 15, 26, 33, 42, 50, 64, 77];
  wasm("delta_blade_2701.headless", file);
  for (const percent of percents) for (const level of Object.keys(against)) for (let i = 0; i < many; i++) jobs.push({ percent, level: Number(level), i });
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === c) });
    worker.on("message", ([percent, level, won]) => { const s = sums[[percent, level]] ??= [0, 0]; s[0] += won ? 1 : 0; s[1]++; });
    worker.on("error", failed); worker.on("exit", done);
  })));
  for (const percent of percents) console.log(`ghost at ${String(percent).padStart(3)}%: ${Object.entries(against).map(([l, name]) => { const s = sums[[percent, l]] ?? [0, 0]; return `wins ${String(Math.round(s[0] / s[1] * 100)).padStart(3)}% against ${name}`; }).join(", ")}`);
}
