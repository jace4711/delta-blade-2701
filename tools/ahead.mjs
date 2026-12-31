// Lets ways to look ahead fight each other, for `AHEAD` in bots/ahead.blood:
// `node tools/ahead.mjs matches index=value,index=value ...` plays each variant against the older bot of level 5, or that of
// LEVEL. Two that look ahead wait for each other for long, so they say little about each other.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const file = join(root, "build", "ahead.wasm");
export const SHIPPED = readFileSync(join(root, "bots", "ahead.blood"), "utf8").match(/const AHEAD: \[i32; 15\] = \[(.*)\]/)[1].split(",").map(Number);
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(128, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  const bytes = (way) => way.flatMap((v) => [v & 255, v >> 8]);
  for (const { n, way, against, from, to } of workerData) {
    let wins = 0, ticks = 0;
    const start = performance.now();
    for (let i = from; i < to; i++) {
      const first = i % 2, a = { level: 4, way }, b = against, pair = first ? [b, a] : [a, b];
      const input = [(i >> 1) % 4, 2, pair[0].level, pair[1].level, 0, 0, 0, 0, 0, 0, 5, ...bytes(pair[0].way), ...bytes(pair[1].way)];
      new Uint8Array(w.memory.buffer, data, input.length).set(input);
      const bad = Number(w.delta_blade_2701(5, BigInt(90001 + i * 7919), data, input.length, out, 256));
      const view = new DataView(w.memory.buffer);
      if (bad) { wins += 0.5; continue; }
      if (view.getInt32(out + 8, true) === first) wins++;
      ticks += view.getUint32(out, true);
    }
    parentPort.postMessage([n, wins, ticks, performance.now() - start]);
  }
} else {
  const many = Number(process.argv[2]), cores = 10, jobs = [];
  wasm("delta_blade_2701.headless", join("build", "ahead.wasm"));
  const ways = process.argv.slice(3).map((text) => { const way = [...SHIPPED]; for (const set of text.split(",")) { const [i, v] = set.split("=").map(Number); way[i] = v; } return way; });
  const against = { level: Number(process.env.LEVEL ?? 5), way: SHIPPED };
  // One variant after the other, so that the first results come early.
  ways.forEach((way, n) => { for (let i = 0; i < many; i += 10) jobs.push({ n, way, against, from: i, to: Math.min(i + 10, many) }); });
  const sum = ways.map(() => [0, 0, 0, 0]);
  const show = (n) => console.log(`${process.argv[3 + n].padEnd(28)} ${(sum[n][0] / many * 100).toFixed(1).padStart(5)}%   ${(sum[n][2] / sum[n][1] * 1000).toFixed(0)} µs a tick   ${(sum[n][1] / many / 60).toFixed(0)} s a match`);
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % cores === c) });
    worker.on("message", ([n, wins, ticks, ms]) => { sum[n][0] += wins; sum[n][1] += ticks; sum[n][2] += ms; if (++sum[n][3] * 10 >= many) show(n); });
    worker.on("error", failed); worker.on("exit", done);
  })));
}
