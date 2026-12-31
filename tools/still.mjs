// Measures how much each bot stays in one place: `node tools/still.mjs [matches of two minutes for each arena]`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const NAMES = { 7: "Baby", 0: "Easy", 1: "Medium", 2: "Hard", 3: "Expert", 4: "Impossible", 6: "Old Impossible" };
const file = join("build", "still.wasm"), cores = 8;
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  for (const [level, idle, arena, seed] of workerData) {
    new Uint8Array(w.memory.buffer, data, 11).set([arena, 2, level, level, 0, 0, 0, 0, 0, 0, idle]);
    if (Number(w.delta_blade_2701(7, BigInt(seed * 104729 + 1), data, 11, out, 256))) throw new Error("It did not work");
    parentPort.postMessage([level, idle, [...new Uint32Array(w.memory.buffer.slice(out, out + 28))]]);
  }
} else {
  const many = Number(process.argv[2] ?? 4), jobs = [], sums = {};
  wasm("delta_blade_2701.headless", file);
  for (let seed = 0; seed < many; seed++) for (let arena = 0; arena < 7; arena++) for (const level of Object.keys(NAMES)) for (const idle of [0, 1]) jobs.push([Number(level), idle, arena, seed]);
  await Promise.all(Array.from({ length: cores }, (_, n) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === n) });
    worker.on("message", ([level, idle, v]) => { const s = sums[[level, idle]] ??= [0, 0, 0, 0, 0, 0, 0]; v.forEach((x, i) => { s[i] = i === 3 ? Math.max(s[i], x) : s[i] + x; }); });
    worker.on("error", failed); worker.on("exit", done);
  })));
  for (const idle of [0, 1]) {
    console.log(idle ? "Against a person who does nothing" : "Against the same bot");
    for (const level of [7, 0, 1, 2, 3, 4, 5]) {
      const [alive, still, times, longest, won, rounds, falls] = sums[[level, idle]];
      console.log(`  ${NAMES[level].padEnd(11)} too long in one place: ${(still / alive * 100).toFixed(1).padStart(5)}% of the time, ${(times / alive * 3600).toFixed(2)} times a minute, longest ${(longest / 60).toFixed(1)} s; won ${won}/${rounds}, fell ${falls}`);
    }
  }
}
