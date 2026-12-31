// Deterministic population self-play. Run from the repo root with node tools/train.mjs.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { wasm } from "./common.mjs";

const file = "build/train.wasm";
const widths = [8, 8, 8, 12, 12];
const targets = [0.2, 0.5, 0.8, 0.9, 1];

if (isMainThread) {
  mkdirSync("build", { recursive: true });
  wasm("delta_blade_2701.headless", file);
}
const { instance } = await WebAssembly.instantiate(readFileSync(file));
const w = instance.exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(1024, 16), out = w.blood_alloc(16, 16);
function duel(a, b, seed, arena) {
  const bytes = new Uint8Array(w.memory.buffer, data, 1024);
  bytes.set([arena, 2, a.level, b.level, 0, 0, 0, 0, 0, 0, 1]);
  bytes.set(a.weights, 11);
  bytes.set(b.weights, 11 + a.weights.length);
  assert.equal(w.delta_blade_2701(3, BigInt(seed), data, 11 + a.weights.length + b.weights.length, out, 5), 0n);
  const [winner, left, right, duration, plunge] = new Uint8Array(w.memory.buffer, out, 5);
  return { winner, left, right, duration, plunge };
}

let state = 197981 + (workerData?.level ?? 0) * 12345;
function random(n) {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return Math.floor((state >>> 0) / 4294967296 * n);
}

function fresh(level) {
  return { level, weights: Uint8Array.from({ length: 38 * widths[level] }, () => 104 + random(49)) };
}

function mutate(weights, step, n) {
  for (let i = 0; i < n; i++) {
    const j = random(weights.length);
    weights[j] = Math.max(1, Math.min(255, weights[j] + random(2 * step + 1) - step));
  }
}

function child(parents) {
  const a = parents[random(parents.length)], b = parents[random(parents.length)];
  const weights = a.weights.slice();
  if (random(3) === 0) {
    const i = random(widths[a.level]) * 38;
    weights.set(b.weights.subarray(i, i + 38), i);
  }
  mutate(weights, [3, 8, 20][random(3)], 1 + random(weights.length / 5));
  return { level: a.level, weights };
}

function idleSeat(level) {
  return { level, weights: new Uint8Array(widths[level] * 38).fill(128) };
}

function league(level) {
  const archive = [];
  const idle = idleSeat(level);
  let pool = Array.from({ length: 24 }, () => fresh(level));
  for (let round = 0; round < 50; round++) {
    const games = Array.from({ length: 8 }, (_, i) => ({
      foe: i < 2 ? idle : i < 5 && archive.length ? archive[random(archive.length)] : pool[random(pool.length)],
      seed: 1 + random(1000000), arena: random(7),
    }));
    const ranked = pool.map(net => {
      const score = games.reduce((sum, { foe, seed, arena }, i) => {
        const flip = i % 2;
        const { winner, left, right, duration } = duel(flip ? foe : net, flip ? net : foe, seed, arena);
        const margin = flip ? right - left : left - right;
        const result = !winner ? -1.1 : winner === flip + 1 ? 1.25 - duration / 1000 : -1;
        return sum + result + margin / 12 + (6 - (flip ? left : right)) / 6;
      }, 0);
      return { net, score };
    }).sort((a, b) => b.score - a.score);
    const parents = ranked.slice(0, 6).map(r => r.net);
    archive.push(parents[0]);
    pool = [...parents, ...Array.from({ length: 18 }, () => child(parents))];
    if (round % 10 === 9) {
      console.log(level, round + 1, ranked[0].score.toFixed(2));
    }
  }
  return archive;
}

function practice(net, seed, arena, style, goal) {
  const { level, weights } = net;
  const bytes = new Uint8Array(w.memory.buffer, data, 1024);
  bytes.set([arena, 2, level, level, 0, 0, 0, 0, 0, 0, goal, style]);
  if (weights) {
    bytes.set(weights, 12);
    bytes.set(weights, 12 + weights.length);
  }
  const status = w.delta_blade_2701(4, BigInt(seed), data, 12 + 2 * (weights?.length ?? 0), out, 2);
  if (status === 1n) return null;
  assert.equal(status, 0n);
  const [human, cpu] = new Uint8Array(w.memory.buffer, out, 2);
  assert.equal(Math.max(human, cpu), goal);
  return { human, cpu };
}

function refine(level, archive, base) {
  const idle = idleSeat(level);
  let pool = archive.slice(-12);
  if (base) {
    pool = pool.map(() => {
      const weights = fresh(level).weights.map(v => 128 + Math.trunc((v - 128) / 4));
      weights.set(base.weights);
      return { level, weights };
    });
  }
  const shortlist = [];
  const interval = base ? 6 : 4;
  for (let round = 0; round < (base ? 150 : 100); round++) {
    const seeds = Array.from({ length: base ? 42 : 28 }, () => 1000001 + random(900000));
    const opponent = pool[random(pool.length)];
    const ranked = pool.map(net => {
      let wins = 0, stalls = 0;
      for (const [i, seed] of seeds.entries()) {
        const result = practice(net, seed, i % 7, i % 4, 1);
        if (!result) stalls++;
        else wins += result.cpu;
      }
      const active = duel(idle, net, seeds[0], seeds[0] % 7);
      const fight = duel(net, opponent, seeds[1], seeds[1] % 7);
      const mirror = duel(net, net, seeds[2], seeds[2] % 7);
      const cost = Math.abs(wins - seeds.length * targets[level]) + stalls + active.left / 2 + fight.right / 3 + (mirror.winner ? 0 : 2);
      return { net, cost };
    }).sort((a, b) => a.cost - b.cost);
    const parents = ranked.slice(0, 3).map(r => r.net);
    if ((round + 1) % interval === 0) shortlist.push(parents[0]);
    pool = [...parents, ...Array.from({ length: 9 }, () => child(parents))];
  }

  return shortlist;
}

function evaluate(net, start, count, styleBase) {
  let wins = 0, rounds = 0, stalls = 0;
  for (let i = 0; i < count; i++) {
    const match = practice(net, start + i, Math.floor(i / 4) % 7, styleBase + i % 4, 5);
    if (!match) { stalls++; continue; }
    wins += match.cpu;
    rounds += match.cpu + match.human;
  }
  return { wins, rounds, stalls, rate: rounds ? wins / rounds : 0 };
}

function choose(level, shortlist) {
  const idle = idleSeat(level);
  const rated = shortlist.map(net => {
    const active = Array.from({ length: 7 }, (_, arena) =>
      duel(idle, net, 2000000 + arena, arena).winner).filter(x => x === 2).length;
    const mirrors = Array.from({ length: 14 }, (_, i) => duel(net, net, 2050000 + i, i % 7));
    const finishes = mirrors.filter(r => r.winner).length;
    const plunge = mirrors.some(r => r.plunge);
    const result = level === 4 ? evaluate(net, 4000000, 112, 0) : evaluate(net, 2100000, 28, 0);
    const cost = Math.abs(result.rate - targets[level]) - (level === 4 ? 0 : active / 50 + finishes / 70);
    return { net, cost, active, finishes, result, plunge };
  }).sort((a, b) => a.cost - b.cost);
  const selected = rated.find(r => r.plunge && !r.result.stalls);
  assert.ok(selected, "No active checkpoint with a down smash at level " + level);
  const best = selected.net;
  console.log("Calibration", level, selected.result, selected.active, selected.finishes);
  return best;
}

function embed(models) {
  const rows = models.flatMap(({ weights }, level) => {
    assert.equal(weights.length, widths[level] * 38);
    return Array.from({ length: widths[level] }, (_, i) =>
      "    " + Array.from(weights.subarray(i * 38, i * 38 + 38), v => v - 128).join(", ") + ",");
  });
  writeFileSync("bots/models.blood", [
    "// Generated by tools/train.mjs. One row per hidden neuron.",
    "namespace delta_blade_2701.bots", "",
    "const MODELS: [i8; " + rows.length * 38 + "] = [", ...rows, "]", "",
  ].join("\n"));
}
// Search close to Expert. Large mutations can erase the timing learned in self-play.
function polish(base, island) {
  state += island * 53191;
  let parent = { level: 4, weights: base.weights };
  const pool = [];
  for (let round = 0; round < 40; round++) {
    const seed = 5000000 + random(500000);
    const ranked = Array.from({ length: 10 }, (_, i) => {
      const weights = parent.weights.slice();
      if (i || !round) mutate(weights, 1 + random(5), 1 + random(40));
      const net = { level: 4, weights };
      let score = 0;
      for (let k = 0; k < 28; k++) {
        const result = practice(net, seed + k, k % 7, k % 4, 1);
        score += result ? result.cpu : -1;
      }
      for (let k = 0; k < 7; k++) {
        const fight = duel(net, base, seed + k, k);
        score += fight.winner === 1 ? 1 : -fight.right / 12;
      }
      return { net, score };
    }).sort((a, b) => b.score - a.score);
    parent = ranked[0].net;
    if (round % 8 === 7) pool.push(parent);
  }
  return pool.filter(net => net.weights.some((w, i) => w !== base.weights[i]));
}

function train(level, base, island) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { level, base, island } });
    worker.once("message", resolve);
    worker.once("error", reject);
  });
}

if (!isMainThread) {
  const { level, base, island } = workerData;
  if (level === 4) parentPort.postMessage(polish(base, island));
  else {
    const archive = league(level);
    const candidates = refine(level, archive, base);
    if (base) candidates.push(archive.at(-1));
    parentPort.postMessage(choose(level, candidates));
  }
} else if (process.argv.includes("--evaluate")) {
  for (const level of widths.keys()) console.log("Holdout", level, evaluate({ level }, 8000000, 280, 4));
} else {
  const models = await Promise.all([train(0), train(1), train(2)]);
  models.push(await train(3, models[2]));
  const finalists = await Promise.all(Array.from({ length: 6 }, (_, i) => train(4, models[3], i)));
  models.push(choose(4, finalists.flat()));
  for (const net of models) console.log("Holdout", net.level, evaluate(net, 8000000, 280, 4));
  embed(models);
}
