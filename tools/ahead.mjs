// node tools/ahead.mjs 42 9=30,10=8 ... compares planners against Old Impossible (override with LEVEL).
// node tools/ahead.mjs --train writes the best AI network to build/weights.blood. --evaluate checks the shipped AI against Impossible.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { root, wasm } from "./common.mjs";

const weights = 32768 * 38;
const file = join(root, "build", "ahead.wasm");
export const SHIPPED = readFileSync(join(root, "bots", "ahead.blood"), "utf8").match(/const AHEAD: \[i32; 16\] = \[(.*)\]/)[1].split(",").map(Number);

if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const { jobs, op, start, opponent, goal } = workerData;
  const size = op === 9 ? 11 + weights : 75;
  const data = w.blood_alloc(size, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  const bytes = way => way.flatMap(v => [v & 255, v >> 8]);
  for (const { n, i, way } of jobs) {
    const seat = i % 2, pair = Math.floor(i / 2);
    const levels = [op === 5 ? 4 : 8, opponent];
    if (seat) levels.reverse();
    const input = [pair % 7, 2, ...levels, 0, 0, 0, 0, 0, 0, goal];
    if (op === 5) input.push(...bytes(seat ? SHIPPED : way), ...bytes(seat ? way : SHIPPED));
    const buffer = new Uint8Array(w.memory.buffer, data, size);
    buffer.set(input);
    if (op === 9) buffer.set(way, input.length);
    const seed = BigInt(start + pair * 7919);
    const before = performance.now();
    assert.equal(w.delta_blade_2701(op, seed, data, op === 9 ? size : input.length, out, 256), 0n, `seed ${seed} seat ${seat}`);
    const view = new DataView(w.memory.buffer);
    const winner = view.getInt32(out + 8, true);
    assert.ok(winner === 0 || winner === 1);
    parentPort.postMessage([n, winner === seat, view.getUint32(out, true), performance.now() - before]);
  }
} else {
  const [mode, ...args] = process.argv.slice(2);
  const train = mode === "--train", evaluate = mode === "--evaluate";
  const op = train ? 9 : evaluate ? 1 : 5;
  const many = train ? 42 : evaluate ? 140 : Number(mode);
  const start = train ? 11800123 : evaluate ? 12800001 : 90001;
  const opponent = op === 5 ? Number(process.env.LEVEL ?? 6) : 4;
  assert.ok(Number.isSafeInteger(many) && many > 0 && Number.isInteger(opponent) && opponent >= 0 && opponent <= 8);
  const ways = [];
  const source = train && readFileSync(join(root, "bots", "weights.blood"), "utf8");
  if (train) {
    const packed = source.match(/const NETWORK: str = "([^"]+)"/)[1];
    const net = inflateRawSync(Buffer.from(packed, "base64"), { maxOutputLength: weights });
    assert.equal(net.length, weights);
    ways.push(net);
    let rand = Number(process.env.MUTATION_SEED ?? 12345);
    assert.ok(Number.isSafeInteger(rand) && rand > 0 && rand < 2147483647);
    // Mutate one independently chosen input or output in every neuron.
    for (let n = 1; n < 6; n++) {
      const candidate = Uint8Array.from(net);
      for (let row = 0; row < weights; row += 38) {
        rand = rand * 16807 % 2147483647;
        const i = row + rand % 38;
        candidate[i] += candidate[i] === 0 || (candidate[i] < 255 && rand % 76 < 38) ? 1 : -1;
      }
      ways.push(candidate);
    }
  } else if (evaluate) ways.push([]);
  else for (const text of args) {
    const way = [...SHIPPED];
    for (const set of text.split(",")) {
      assert.match(set, /^\d+=\d+$/);
      const [i, v] = set.split("=").map(Number);
      assert.ok(i < way.length && v <= 65535 && (i !== 11 || v > 0));
      way[i] = v;
    }
    ways.push(way);
  }
  assert.ok(ways.length);
  mkdirSync(join(root, "build"), { recursive: true });
  wasm("delta_blade_2701.headless", join("build", "ahead.wasm"));
  const jobs = ways.flatMap((way, n) => Array.from({ length: many }, (_, i) => ({ way, n, i })));
  const cores = Math.min(10, availableParallelism(), jobs.length);
  const results = ways.map(() => ({ wins: 0, played: 0, ticks: 0, ms: 0 }));
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const workerData = { jobs: jobs.filter((_, i) => i % cores === c), op, start, opponent, goal: train ? 1 : 5 };
    const worker = new Worker(new URL(import.meta.url), { workerData });
    worker.on("message", ([n, won, ticks, ms]) => {
      const r = results[n];
      r.wins += Number(won);
      r.ticks += ticks;
      r.ms += ms;
      r.played++;
      if (evaluate && r.played % 28 === 0 && r.played < many) console.log(`AI: ${r.wins} wins in ${r.played} matches so far`);
      if (r.played === many) console.log(`${args[n] ?? "AI " + n}: ${r.wins}/${many} (${(100 * r.wins / many).toFixed(1)}%)  ${Math.round(1000 * r.ms / r.ticks)} µs/tick  ${Math.round(r.ticks / many / 60)} s/match`);
    });
    worker.on("error", failed);
    worker.on("exit", code => code ? failed(new Error(`Worker exited ${code}`)) : done());
  })));
  assert.ok(results.every(r => r.played === many));
  if (evaluate) assert.equal(results[0].wins, many, "AI must win every match against Impossible");
  if (train) {
    const wins = results.map(r => r.wins);
    const best = ways[wins.indexOf(Math.max(...wins))];
    const packed = deflateRawSync(best, { level: 9 }).toString("base64");
    writeFileSync(join(root, "build", "weights.blood"), source.replace(/(const NETWORK: str = ")[^"]+/, "$1" + packed));
  }
}
