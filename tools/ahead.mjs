// node tools/ahead.mjs 42 9=30,10=8 ... compares planners against Old Impossible (override with LEVEL).
// node tools/ahead.mjs --train prints the best AI network. --evaluate checks the shipped AI against Impossible.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { root, wasm } from "./common.mjs";

const file = join(root, "build", "ahead.wasm");
export const SHIPPED = readFileSync(join(root, "bots", "ahead.blood"), "utf8").match(/const AHEAD: \[i32; 16\] = \[(.*)\]/)[1].split(",").map(Number);

if (!isMainThread) {
  const { instance } = await WebAssembly.instantiate(readFileSync(file), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const data = w.blood_alloc(4875, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  const { jobs, op, start, opponent, goal } = workerData;
  const bytes = way => way.flatMap(v => [v & 255, v >> 8]);
  for (const { n, i, way } of jobs) {
    const seat = i % 2, pair = Math.floor(i / 2);
    const levels = [op === 5 ? 4 : 8, opponent];
    if (seat) levels.reverse();
    const input = [pair % 7, 2, ...levels, 0, 0, 0, 0, 0, 0, goal];
    if (op === 5) input.push(...bytes(seat ? SHIPPED : way), ...bytes(seat ? way : SHIPPED));
    if (op === 9) input.push(...way.map(x => x + 128));
    new Uint8Array(w.memory.buffer, data, input.length).set(input);
    const seed = BigInt(start + pair * 7919);
    const before = performance.now();
    assert.equal(w.delta_blade_2701(op, seed, data, input.length, out, 256), 0n, `seed ${seed} seat ${seat}`);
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
  if (train) {
    const source = readFileSync(join(root, "bots", "ai.blood"), "utf8");
    const net = source.match(/const NETWORK: \[i8; 4864\] = \[([^\]]+)\]/)[1].match(/-?\d+/g).map(Number);
    assert.equal(net.length, 4864);
    // Tune shared button weights, preserving the last 32 rows for human habits.
    let rand = 12345;
    ways.push(net);
    for (let n = 1; n < 6; n++) ways.push(net.map((x, i) => {
      if (i >= 96 * 38 || i % 38 < 32) return x;
      rand = rand * 16807 % 2147483647;
      return Math.min(127, Math.max(-128, x + (rand % 8 === 0 ? 1 : rand % 8 === 1 ? -1 : 0)));
    }));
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
  if (evaluate) assert.ok(results[0].wins * 10 > many * 7, "AI must win more than 70%");
  if (train) {
    const wins = results.map(r => r.wins);
    const best = ways[wins.indexOf(Math.max(...wins))];
    for (let i = 0; i < best.length; i += 38) console.log("    " + best.slice(i, i + 38).join(", ") + ",");
  }
}
