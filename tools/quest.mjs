// Plays the levels of the campaign without a screen, to see whether they can be finished and how hard they are:
// `node tools/quest.mjs [rounds] [who, as 0,35 or sr30,sr50] [levels, as 1,4] [players, as 1,2 or 1+3 with three bots] [easy, medium or hard, as 0,1,2]`.
// A plain number is somebody who plays well and makes mistakes in so many percent of the time. With "sr" it fights like an
// arena bot with that skill. "fit" in the last place pairs the skills with the levels they are meant for: 30, 50 and 70.
import { mkdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { root, wasm } from "./common.mjs";

const file = join("build", "quest.wasm");
const HARDS = ["easy", "medium", "hard"];
if (isMainThread) {
  mkdirSync(join(root, "build"), { recursive: true });
  if (!process.env.SKIP_BUILD) wasm("delta_blade_2701.headless", file);
  const [rounds = "4", who = "0,35,60", levels = "1,2,3,4,5,6,7", players = "1,2", hards = "1"] = process.argv.slice(2);
  const fit = hards === "fit";
  const groups = [];
  for (const level of levels.split(",").map(Number)) for (const hard of fit ? [0, 1, 2] : hards.split(",").map(Number)) for (const many of players.split(",")) {
    for (const name of fit ? ["sr" + [30, 50, 70][hard]] : who.split(",")) {
      const [people, mates = 0] = many.split("+").map(Number);
      const sr = name.startsWith("sr") ? Number(name.slice(2)) : 0;
      // Whoever fights badly also finds the way less well.
      groups.push({ level, hard, many: people + mates, mates, name, sr, clumsy: sr ? Math.max(0, Math.round(30 - sr * 0.3)) : Number(name) });
    }
  }
  // The long ones first, so that they do not all remain for the end.
  const jobs = groups.flatMap((g, group) => Array.from({ length: Number(rounds) }, (_, seed) => ({ ...g, group, seed }))).sort((a, b) => b.many - a.many);
  const all = [];
  let next = 0, bad = 0;
  // Each group as soon as it is complete, so that a run that is stopped was not for nothing.
  const report = group => {
    const g = groups[group], mine = all.filter(r => r.group === group), mean = k => mine.reduce((s, r) => s + r.n[k], 0) / mine.length;
    const done = mine.filter(r => r.result === 0).length;
    if (g.name === "0" && done < mine.length) bad++;
    console.log(`level ${g.level}, ${HARDS[g.hard].padEnd(6)}, ${g.many - g.mates} players${g.mates ? ` and ${g.mates} bots` : ""}, ${g.name}: finished ${done}/${mine.length}, ${(mean(0) / 60).toFixed(0)} s, ${(mean(1) / g.many).toFixed(1)} deaths each, ${mean(6).toFixed(1)} times back to a gate, ${(mean(2) / g.many).toFixed(0)} health lost each, farthest ${mean(5).toFixed(0)}`);
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(Number(process.env.WORKERS) || 8, availableParallelism() - 2)) }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: file });
    const go = () => next < jobs.length ? worker.postMessage(jobs[next++]) : worker.terminate().then(done);
    worker.on("message", result => { all.push(result); if (all.filter(r => r.group === result.group).length === Number(rounds)) report(result.group); go(); }).on("error", fail);
    go();
  })));
  // Kind, place of the feet, and cue of everyone there when somebody got stuck.
  for (const r of all) if (r.result) console.log(`  level ${r.level}, ${HARDS[r.hard]}, ${r.many} players, ${r.name}: ` + JSON.stringify(r.who));
  process.exit(bad ? 1 : 0);
}
const w = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(join(root, workerData))), {}).exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
parentPort.on("message", job => {
  new Uint8Array(w.memory.buffer, data, 16).set([job.level, job.many, job.clumsy, job.hard, job.sr, job.mates, 0, 0, 0, 0, 0]);
  const result = Number(w.delta_blade_2701(6, BigInt(job.seed + 1), data, 11, out, 256));
  const view = new DataView(w.memory.buffer, out, 156);
  const who = Array.from({ length: 8 }, (_, i) => [0, 1, 2, 3].map(k => view.getInt32(24 + i * 16 + k * 4, true))).filter(one => one[0] >= 0);
  parentPort.postMessage({ ...job, result, who, n: [0, 4, 8, 12, 16, 20, 152].map(i => view.getInt32(i, true)) });
});
