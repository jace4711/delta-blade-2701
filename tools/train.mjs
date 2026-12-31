// Run from the project root. Only the printed weights ship with the game.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { wasm } from "./common.mjs";

mkdirSync("build", { recursive: true });
const file = "build/train.wasm";
wasm("delta_blade_2701.headless", file);
const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
const w = instance.exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(32, 16), out = w.blood_alloc(256, 16);

new Uint8Array(w.memory.buffer, data, 29).set([0, 2, 0, 1, 0, 0, 0, 0, 0, 0, 1, ...Array(10).fill(128)]);
assert.equal(w.delta_blade_2701(3, 1n, data, 21, out, 256), 0n);
assert.equal(w.delta_blade_2701(3, 1n, data, 20, out, 256), 99n);
assert.equal(w.delta_blade_2701(1, 1n, data, 11, out, 115), 99n);
assert.equal(w.delta_blade_2701(3, 1n, data, 28, out, 256), 99n);

function wins(a, b, start, seeds, goal = 1, verify = false) {
  let score = 0;
  for (let seed = start; seed < start + seeds; seed++) {
    for (const [left, right] of [[a, b], [b, a]]) {
      const bytes = [seed % 7, 2, left.level, right.level, 0, 0, 0, 0, 0, 0, goal,
        ...[...left.weights, ...right.weights].map(x => x + 128)];
      new Uint8Array(w.memory.buffer, data, bytes.length).set(bytes);
      assert.equal(w.delta_blade_2701(3, BigInt(seed), data, bytes.length, out, 256), 0n, `seed ${seed}`);
      const winner = new Uint32Array(w.memory.buffer, out, 3)[2];
      assert.ok(winner < 2);
      if (verify) {
        assert.equal(w.delta_blade_2701(1, BigInt(seed), data, 11, out, 256), 0n);
        assert.equal(new Uint32Array(w.memory.buffer, out, 3)[2], winner, "refresh MODELS in bots.blood");
      }
      score += Number((winner === 0 ? left : right) === a);
    }
  }
  return score;
}

// Hill climb against the current champion. Keep reaction speed and base strike rates fixed.
const slashes = [[30, 9, 2, 2, 0], [42, 19, 2, 2, 5], [30, 14, 2, 2, 0]];
const models = [0, 1, 2].map(level => {
  let best = { level, weights: [...slashes[level], 8, 7, 0, 0] };
  for (let round = 0; round < 32; round++) {
    const weights = [...best.weights];
    const i = round % 4;
    const step = [6, 2, 8, 1][i] * (Math.floor(round / 4) % 2 ? -1 : 1);
    weights[5 + i] += step;
    const challenger = { level, weights };
    if (wins(challenger, best, 2000 + round * 70, 70) > 70) best = challenger;
  }
  console.log(JSON.stringify(best));
  return best;
});
// Compare mutations against the same opponent from both seats on identical seeds.
for (const initial of [[38, 16, 4, 5, 0, 4, 8, 0, 0], [51, 25, 16, 7, 0, 8, 9, 8, -2]]) {
  const level = models.length;
  const opponent = models.at(-1);
  let best = { level, weights: initial };
  for (let round = 0; round < 36; round++) {
    const i = round % initial.length;
    const weights = [...best.weights];
    weights[i] += [5, 4, 2, 2, 6, 8, 3, 8, 2][i] * (round % 2 ? -1 : 1);
    const challenger = { level, weights };
    const seed = 6000 + round * 70;
    if (wins(challenger, opponent, seed, 70) > wins(best, opponent, seed, 70)) best = challenger;
  }
  console.log(JSON.stringify(best));
  models.push(best);
}
for (const [a, b] of [[1, 0], [2, 1], [2, 0], [3, 2], [4, 3], [4, 2], [4, 1], [4, 0]]) {
  for (const goal of (a < 3 ? [1] : [1, 5])) {
    console.log(`${a} vs ${b} to ${goal}: ${wins(models[a], models[b], 15000, 140, goal, true)}/280`);
  }
}
