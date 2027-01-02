// node tools/ahead.mjs 42 9=30,10=8 ... compares planners against Old Impossible (override with LEVEL).
// node tools/ahead.mjs --train writes the best AI network to build/weights.blood. --evaluate checks the shipped AI against Impossible.
// --position trains human-response weights. --check-position runs paired drills.
// Add --armed to train or compare against the previous shared weights on the high platform.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { root, wasm } from "./common.mjs";

const metrics = ["missed slashes", "missed swords", "missed stars", "parries", "dodges", "dealt", "taken", "kills", "deaths", "backtracks", "travel", "fuel", "blind", "openings", "positioned", "delay"];
const weights = 65536 * 38;
const file = join(root, "build", "ahead.wasm");
export const SHIPPED = readFileSync(join(root, "bots", "ahead.blood"), "utf8").match(/const AHEAD: \[i32; 16\] = \[(.*)\]/)[1].split(",").map(Number);

if (!isMainThread) {
  const { module, ways, cursor, many, op, start, opponent, goal } = workerData;
  const drill = op === 14 || op === 15;
  const instance = await WebAssembly.instantiate(module, {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const size = op === 9 ? 11 + weights : 75;
  const data = w.blood_alloc(size, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
  const bytes = way => way.flatMap(v => [v & 255, v >> 8]);
  let loaded = -1;
  for (;;) {
    const job = Atomics.add(cursor, 0, 1);
    if (job >= ways.length * many) break;
    const n = Math.floor(job / many), i = job % many, way = ways[n];
    const seat = i % 2, pair = Math.floor(i / 2);
    const levels = [op === 5 ? 4 : 8, opponent];
    if (seat) levels.reverse();
    const input = [drill ? 2 : pair % 7, 2, ...levels, 0, 0, 0, 0, 0, 0, goal];
    if (drill) input.push(...way);
    if (op === 5) input.push(...bytes(seat ? SHIPPED : way), ...bytes(seat ? way : SHIPPED));
    const buffer = new Uint8Array(w.memory.buffer, data, size);
    buffer.set(input);
    if (op === 9 && n !== loaded) {
      buffer.set(way, input.length);
      loaded = n;
    }
    const seed = BigInt(start + pair * 7919);
    const before = performance.now();
    assert.equal(w.delta_blade_2701(op, seed, data, op === 9 ? size : input.length, out, 256), 0n, `seed ${seed} seat ${seat}`);
    const view = new DataView(w.memory.buffer);
    const winner = view.getInt32(out + 8, true);
    assert.ok(winner === 0 || winner === 1 || (drill && winner === -1));
    const stats = op === 9 || drill ? metrics.map((_, i) => view.getUint32(out + 116 + i * 4, true)) : [];
    parentPort.postMessage([n, winner === seat, view.getUint32(out, true), performance.now() - before, stats]);
  }
} else {
  const [mode, ...args] = process.argv.slice(2);
  const compare = mode === "--check-position";
  const drill = compare || mode === "--position";
  const train = drill || mode === "--train", evaluate = mode === "--evaluate";
  const armed = drill && args.includes("--armed");
  const op = armed ? 15 : drill ? 14 : train ? 9 : evaluate ? 1 : 5;
  const many = compare ? 48 : armed ? 8 : drill ? 16 : train ? 42 : evaluate ? 140 : Number(mode);
  const start = compare ? 15417109 : drill ? 12033750 : train ? 11800123 : evaluate ? 12800001 : 90001;
  const opponent = op === 5 ? Number(process.env.LEVEL ?? 6) : 4;
  assert.ok(Number.isSafeInteger(many) && many > 0 && Number.isInteger(opponent) && opponent >= 0 && opponent <= 8);
  const ways = [];
  const source = train && readFileSync(join(root, "bots", drill ? "ahead.blood" : "weights.blood"), "utf8");
  if (train) {
    let rand = Number(process.env.MUTATION_SEED ?? 12345);
    assert.ok(Number.isSafeInteger(rand) && rand > 0 && rand < 2147483647);
    if (drill) {
      const pattern = armed ? /const FORECAST: .*? = \[(.*?)\]/ : /const RESPONSE: .*? = \[(.*?)\]/;
      const base = source.match(pattern)[1].split(",").map(Number);
      assert.equal(base.length, armed ? 8 : 42);
      if (compare) ways.push(Array(base.length).fill(128));
      ways.push(base);
      for (let n = 1; n <= 24 && !compare; n++) {
        const step = 8 * (1 + n % 4);
        ways.push(base.map((v, j) => {
          const radius = armed && j < 6 ? step / 4 : step;
          rand = rand * 16807 % 2147483647;
          return Math.min(255, Math.max(0, v + rand % (2 * radius + 1) - radius));
        }));
      }
    } else {
      const packed = source.match(/const NETWORK: str = "([^"]+)"/)[1];
      const net = inflateRawSync(Buffer.from(packed, "base64"), { maxOutputLength: weights });
      assert.equal(net.length, weights);
      // Share read-only candidates across workers. Each has its own simulation memory.
      const shared = new Uint8Array(new SharedArrayBuffer(weights));
      shared.set(net);
      ways.push(shared);
      // Mutate one independently chosen input or output in every neuron.
      for (let n = 1; n < 6; n++) {
        const candidate = new Uint8Array(new SharedArrayBuffer(weights));
        candidate.set(net);
        for (let row = 0; row < weights; row += 38) {
          rand = rand * 16807 % 2147483647;
          const i = row + rand % 38;
          candidate[i] += candidate[i] === 0 || (candidate[i] < 255 && rand % 76 < 38) ? 1 : -1;
        }
        ways.push(candidate);
      }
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
  const module = await WebAssembly.compile(readFileSync(file));
  assert.ok(ways.length * many <= 0xffffffff - 10);
  const cursor = new Uint32Array(new SharedArrayBuffer(Uint32Array.BYTES_PER_ELEMENT));
  const cores = Math.min(10, availableParallelism(), ways.length * many);
  const results = ways.map(() => ({ wins: 0, played: 0, ticks: 0, ms: 0, stats: metrics.map(() => 0) }));
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise((done, failed) => {
    const workerData = { module, ways, cursor, many, op, start, opponent, goal: train ? 1 : 5 };
    const worker = new Worker(new URL(import.meta.url), { workerData });
    worker.on("message", ([n, won, ticks, ms, stats]) => {
      const r = results[n];
      r.wins += Number(won);
      r.ticks += ticks;
      r.ms += ms;
      stats.forEach((count, j) => { r.stats[j] += count; });
      r.played++;
      if (evaluate && r.played % 28 === 0 && r.played < many) console.log(`AI: ${r.wins} wins in ${r.played} matches so far`);
      const name = !train && args[n] ? args[n] : "AI " + n;
      if (r.played === many) console.log(`${name}: ${r.wins}/${many} (${(100 * r.wins / many).toFixed(1)}%)  ${Math.round(1000 * r.ms / r.ticks)} µs/tick  ${Math.round(r.ticks / many / 60)} s/match`);
      if (train && r.played === many) console.log(`AI ${n} ${metrics.map((name, i) => name + "=" + r.stats[i]).join(" ")}`);
    });
    worker.on("error", failed);
    worker.on("exit", code => code ? failed(new Error(`Worker exited ${code}`)) : done());
  })));
  assert.ok(results.every(r => r.played === many));
  if (evaluate) assert.equal(results[0].wins, many, "AI must win every match against Impossible");
  if (train && !compare) {
    // Three shuriken per attack. Keep the incumbent's win count and penalize each missed projectile.
    const scores = results.map(({ wins, stats }) => {
      const baseline = results[0];
      if (wins < baseline.wins) return -Infinity;
      const [slashes, swords, stars, parries, dodges, dealt, taken, kills, deaths, backtracks, travel, fuel, blind, openings, positioned, delay] = stats;
      // A quieter fighter must still land hits. Do not trade pacing for hovering or blind fire.
      if (drill && (delay > baseline.stats[15] || dealt < baseline.stats[5] || travel > baseline.stats[10] ||
          fuel > baseline.stats[11] || blind > baseline.stats[12])) return -Infinity;
      return 42 * wins + 6 * (kills - deaths) + dealt - taken + 2 * (parries + dodges + openings + positioned)
        - slashes - swords - (stars + blind) / 3 - backtracks - travel / 60 - fuel / 12 - (drill ? delay / 30 : 0);
    });
    const winner = scores.indexOf(Math.max(...scores));
    console.log(`Selected AI ${winner} with ${scores[winner]} points`);
    const best = ways[winner];
    if (drill) {
      writeFileSync(join(root, "build", armed ? "armed.json" : "response.json"), JSON.stringify(best));
    } else {
      const packed = deflateRawSync(best, { level: 9 }).toString("base64");
      writeFileSync(join(root, "build", "weights.blood"), source.replace(/(const NETWORK: str = ")[^"]+/, "$1" + packed));
    }
  }
}
