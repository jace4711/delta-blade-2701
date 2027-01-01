// Plays the levels of the campaign without a screen: `node tools/quest.mjs [rounds] [mistakes in percent, as 0,35] [levels, as 1,4]`. It says whether they can be finished
// and how hard they are, for somebody who plays well and for somebody who makes many mistakes.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { root, wasm } from "./common.mjs";

const file = join("build", "quest.wasm");
if (isMainThread) {
  mkdirSync(join(root, "build"), { recursive: true });
  wasm("delta_blade_2701.headless", file);
  const rounds = Number(process.argv[2] ?? 4), jobs = [];
  for (const level of (process.argv[4] ?? "1,2,3,4,5,6,7").split(",").map(Number)) for (const two of [0, 1]) for (const clumsy of (process.argv[3] ?? "0,35,60").split(",").map(Number)) for (let seed = 0; seed < rounds; seed++) jobs.push({ level, two, clumsy, seed });
  const all = [];
  let next = 0, bad = 0;
  await Promise.all(Array.from({ length: 6 }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: file });
    const go = () => next < jobs.length ? worker.postMessage(jobs[next++]) : worker.terminate().then(done);
    worker.on("message", result => { all.push(result); go(); }).on("error", fail);
    go();
  })));
  for (const level of (process.argv[4] ?? "1,2,3,4,5,6,7").split(",").map(Number)) for (const two of [0, 1]) for (const clumsy of (process.argv[3] ?? "0,35,60").split(",").map(Number)) {
    const mine = all.filter(r => r.level === level && r.two === two && r.clumsy === clumsy), mean = k => (mine.reduce((s, r) => s + r.n[k], 0) / mine.length);
    const done = mine.filter(r => r.result === 0).length;
    if (clumsy === 0 && done < mine.length) bad++;
    console.log(`level ${level}, ${two + 1} player, ${clumsy}% mistakes: finished ${done}/${mine.length}, ${(mean(0) / 60).toFixed(0)} s, ${mean(1).toFixed(1)} deaths, ${mean(2).toFixed(0)} health lost, ${mean(3).toFixed(1)} found, stuck at ${mine.filter(r => r.result).map(r => r.n[5]).join(" ") || "-"}`);
  }
  // Kind, place of the feet, and cue of everyone there when a good player got stuck.
  for (const r of all) if (r.result && r.clumsy === 0) console.log(`  level ${r.level}, ${r.two + 1} player: ` + JSON.stringify(r.who));
  process.exit(bad ? 1 : 0);
}
const w = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(join(root, workerData))), {}).exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
parentPort.on("message", job => {
  new Uint8Array(w.memory.buffer, data, 16).set([job.level, job.two, job.clumsy, 0, 0, 0, 0, 0, 0, 0, 0]);
  const result = Number(w.delta_blade_2701(6, BigInt(job.seed + 1), data, 11, out, 256));
  const view = new DataView(w.memory.buffer, out, 152);
  const who = Array.from({ length: 8 }, (_, i) => [0, 1, 2, 3].map(k => view.getInt32(24 + i * 16 + k * 4, true))).filter(one => one[0] >= 0);
  parentPort.postMessage({ ...job, result, who, n: [0, 1, 2, 3, 4, 5].map(i => view.getInt32(i * 4, true)) });
});
