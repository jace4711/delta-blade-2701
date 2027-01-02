// How every bot deals with somebody who keeps away and throws shuriken: `node tools/stars.mjs [runs for each] [level ...]`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const NAMES = { 7: "Baby", 0: "Easy", 1: "Medium", 2: "Hard", 3: "Expert", 6: "Old Impossible", 4: "Impossible", 9: "Slow AI", 8: "AI" };
const file = join("build", "stars.wasm");
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  for (const [level, bare, i] of workerData) {
    new Uint8Array(w.memory.buffer, data, 11).set([i % 4, 2, level, 0, 0, 0, 0, 0, 0, 0, bare]);
    if (Number(w.delta_blade_2701(10, BigInt(1 + i * 7919), data, 11, out, 256))) throw new Error("It went wrong");
    parentPort.postMessage([level, bare, [...new Uint32Array(w.memory.buffer.slice(out, out + 28))]]);
  }
} else {
  const runs = Number(process.argv[2] ?? 8), cores = 10, jobs = [], sums = {};
  const levels = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [7, 0, 1, 2, 3, 6, 4];
  if (!process.env.BUILT) wasm("delta_blade_2701.headless", file);
  for (const level of levels) for (const bare of [0, 1]) for (let i = 0; i < runs; i++) jobs.push([level, bare, i]);
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === c) });
    worker.on("message", ([level, bare, add]) => { const s = sums[[level, bare]] ??= Array(7).fill(0); add.forEach((n, k) => { s[k] += n; }); });
    worker.on("error", failed); worker.on("exit", done);
  })));
  for (const bare of [0, 1]) for (const level of levels) {
    const [volleys, hurt, won, lost, ticks, still, time] = sums[[level, bare]];
    console.log(`${NAMES[level].padEnd(15)}${bare ? "no sword" : "sword   "}  health lost for 10 volleys ${(hurt / volleys * 10).toFixed(1).padStart(5)}   won ${String(won).padStart(3)} lost ${String(lost).padStart(3)} of ${runs * 6}   stood still ${String(Math.round(still / ticks * 100)).padStart(3)}%   wins take ${won ? (time / won / 60).toFixed(1) : "-"} s`);
  }
}
