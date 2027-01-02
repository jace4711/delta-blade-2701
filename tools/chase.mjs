// How well the foes of the campaign follow somebody up and down: `node tools/chase.mjs [rounds] [levels] [kinds]`.
// Somebody stands still, and a foe starts higher or lower. Prints how many came close, and how many fell into a pit.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root, wasm } from "./common.mjs";

const NAMES = { 1: "guard", 2: "monk", 4: "ambusher", 6: "oni", 7: "lancer", 8: "duelist", 12: "smith", 13: "shogun", 14: "skeleton", 15: "dokuro", 19: "shield breaker" };
const file = join("build", "chase.wasm");
mkdirSync(join(root, "build"), { recursive: true });
if (!process.env.SKIP_BUILD) wasm("delta_blade_2701.headless", file);
const [rounds = "2", levels = "1,2,3,4,5,6,7", kinds = "1,2,4,6,7,8,12,13,14,15,19"] = process.argv.slice(2);
const w = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(join(root, file))), {}).exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
for (const by of ["level", "kind"]) for (const one of (by === "level" ? levels : kinds).split(",").map(Number)) {
  const sums = [0, 0, 0, 0];
  for (const other of (by === "level" ? kinds : levels).split(",").map(Number)) for (let seed = 1; seed <= Number(rounds); seed++) {
    new Uint8Array(w.memory.buffer, data, 16).set(by === "level" ? [one, other] : [other, one]);
    w.delta_blade_2701(13, BigInt(seed), data, 11, out, 256);
    const view = new DataView(w.memory.buffer, out, 16);
    for (let i = 0; i < 4; i++) sums[i] += view.getUint32(i * 4, true);
  }
  const [all, came, fell, ticks] = sums;
  console.log(`${by === "kind" ? NAMES[one] : "level " + one}: ${all} tries, ${(came * 100 / all).toFixed(0)}% came close in ${(ticks / 60 / Math.max(came, 1)).toFixed(1)} s, ${(fell * 100 / all).toFixed(1)}% fell into a pit`);
}
