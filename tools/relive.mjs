// Puts every bot into the moments of recorded matches in which the person threw shuriken: `node tools/relive.mjs matches.gz [level ...]`.
// The person does what they did then, so this is fair for about a second. The first line is the bot that was really there.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";
import { read } from "./recordings.mjs";

const NAMES = { 255: "recorded", 7: "Baby", 0: "Easy", 1: "Medium", 2: "Hard", 3: "Expert", 6: "Old Impossible", 4: "Impossible", 9: "Slow AI", 8: "AI" };
const WATCH = 30, AFTER = 75, file = join("build", "relive.wasm");
if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports, room = 16384;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(room, 16) >>> 0, out = w.blood_alloc(room, 16) >>> 0;
  const call = (op, handle, bytes) => { new Uint8Array(w.memory.buffer, data, bytes.length).set(bytes); return Number(w.delta_blade_2701(op, BigInt(handle), data, bytes.length, out, room)); };

  const { files, levels, n, cores } = workerData;
  let count = 0;
  for (const part of files.flatMap(read)) {
    if (part.people.join() !== "0" || part.bots.join() !== "1") continue;
    const states = [part.state];
    for (let i = 0; i < part.presses.length; i += 8) {
      const size = call(4, states.at(-1).length, Buffer.concat([states.at(-1), part.presses.subarray(i, i + 8)]));
      if (!size) throw new Error("This build cannot read the recording");
      states.push(Buffer.from(new Uint8Array(w.memory.buffer, out, size)));
    }
    const { decode } = await import("./decode.mjs"), seen = states.map(decode);
    for (let t = WATCH; t + AFTER < seen.length; t++) {
      if (seen[t].phase !== 1 || seen[t - WATCH].phase !== 1 || seen[t].robots[0].act !== "Star" || seen[t - 1].robots[0].act === "Star" || !seen[t].robots[1].alive) continue;
      if (count++ % cores !== n) continue;
      const armed = seen[t].robots[1].armed, from = t - WATCH;
      for (const level of levels) for (let luck = 0; luck < (level === 255 ? 1 : 4); luck++) {
        const bad = call(11, states[from].length, Buffer.concat([Buffer.from([level, luck, WATCH]), states[from], part.presses.subarray(from * 8, (t + AFTER) * 8)]));
        if (bad) throw new Error("It went wrong: " + bad);
        parentPort.postMessage([level, armed, [...new Uint32Array(w.memory.buffer.slice(out, out + 16))]]);
      }
    }
  }
} else {
  const files = process.argv.slice(2).filter((a) => !/^\d+$/.test(a)), asked = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
  const levels = [255, ...(asked.length ? asked : [7, 0, 1, 2, 3, 6, 4])], cores = 10, sums = {};
  if (!process.env.BUILT) wasm("delta_blade_2701.headless", file);
  await Promise.all(Array.from({ length: cores }, (_, n) => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { files, levels, n, cores } });
    worker.on("message", ([level, armed, add]) => { const s = sums[[level, armed]] ??= [0, 0, 0, 0, 0]; s[0]++; add.forEach((v, k) => { s[k + 1] += v; }); });
    worker.on("error", failed); worker.on("exit", done);
  })));
  for (const armed of [1, 0]) for (const level of levels) {
    const [n, hurt, dealt, dead, stars] = sums[[level, armed]] ?? [0, 0, 0, 0, 0];
    if (n) console.log(`${NAMES[level].padEnd(15)}${armed ? "sword   " : "no sword"}  ${String(n).padStart(4)} throws   loses ${(stars / n * 10).toFixed(1).padStart(5)} to shuriken, ${(hurt / n * 10).toFixed(1).padStart(5)} in all, and deals ${(dealt / n * 10).toFixed(1).padStart(5)} health for 10 throws   destroyed ${Math.round(dead / n * 100)}%`);
  }
}
