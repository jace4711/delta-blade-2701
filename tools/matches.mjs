// Plays matches between bots without a screen: `npm run matches -- 1000`.
// First it replays and restores a few whole matches; the rest is checked at every tick.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root, wasm } from "./common.mjs";

const many = Number(process.argv[2] ?? 1000);
mkdirSync(join(root, "build"), { recursive: true });
const file = join("build", "headless.wasm");
wasm("delta_blade_2701.headless", file);
const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
const w = instance.exports;
w.__wasm_call_ctors?.();
const data = w.blood_alloc(16, 16) >>> 0, out = w.blood_alloc(256, 16) >>> 0;
function call(op, seed, bytes) {
  new Uint8Array(w.memory.buffer, data, 11).set(bytes);
  return Number(w.delta_blade_2701(op, BigInt(seed), data, 11, out, 256));
}

const ARENAS = ["Foundry", "Skybridge", "Clockwork", "Reactor", "Depot", "Skyline", "Core", "Gateway", "Rift", "Portals below", "Portals in the walls"];
// Their numbers in sim/arenas.blood. The last two are put together from parts.
const IDS = [0, 1, 2, 3, 4, 5, 6, 7, 255, 33, 16];
const LEVELS = ["easy", "medium", "hard", "expert", "impossible"];
const WRONG = { 1: "never ended", 2: "a robot was in a wall", 3: "a robot was outside", 4: "a sword went missing", 5: "nothing happened for five minutes", 6: "a robot was stuck for half a minute" };
let bad = 0;

let replays = 0;
for (let seed = 1; seed <= 24; seed++) {
  const result = call(2, seed, [seed % 7, seed % 7 < 4 ? 2 + seed % 3 : 2 + seed % 7, 0, 1, 2, seed % LEVELS.length, 3, 4, 0, 1, 3]);
  if (result) { bad++; console.error(`Replay ${seed}: ${{ 1: "a replay went another way", 2: "a restored match went another way", 3: "the saved bytes were refused" }[result] ?? result}`); } else replays++;
}
console.log(`${replays} whole matches replayed twice and restored from bytes in the middle: the same at every tick.`);

const names = ["Jump", "Land", "JetOn", "JetEmpty", "Slash", "Throw", "Star", "Plunge", "PlungeMiss", "Deflect", "StarBroken", "Clash", "SwordStuck", "StarGone", "Pickup", "SwordLost", "SwordBack", "Death", "Count", "RoundOver", "ByArena"];
const sum = ARENAS.map(() => ({ matches: 0, ticks: 0, rounds: 0, draws: 0, longest: 0, ...Object.fromEntries(names.map((n) => [n, 0])) }));
const wins = Array(LEVELS.length).fill(0), played = Array(LEVELS.length).fill(0), slots = new Array(8).fill(0);
const began = performance.now();
for (let i = 0; i < many; i++) {
  const arena = i % IDS.length, turn = Math.floor(i / IDS.length), robots = 2 + turn % 7, seed = 1000 + i;
  const levels = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (i + k + (i >> 4)) % LEVELS.length);
  const result = call(1, seed, [IDS[arena], robots, ...levels, 5]);
  if (result) { bad++; console.error(`Match with seed ${seed} in ${ARENAS[arena]} with ${robots} robots: ${WRONG[result] ?? result}`); continue; }
  const r = new Uint32Array(w.memory.buffer, out, 29), s = sum[arena];
  s.matches++; s.ticks += r[0]; s.rounds += r[1]; s.draws += r[3]; s.longest = Math.max(s.longest, r[4]);
  names.forEach((n, k) => { s[n] += r[5 + k]; });
  slots[r[2]]++;
  wins[levels[r[2]]]++;
  for (let k = 0; k < robots; k++) played[levels[k]]++;
}
const seconds = (performance.now() - began) / 1000, ticks = sum.reduce((a, s) => a + s.ticks, 0);
console.log(`${many} matches, ${Math.round(ticks / 3600)} minutes of play, in ${seconds.toFixed(1)} s. Problems: ${bad}.`);
console.table(Object.fromEntries(sum.map((s, i) => [ARENAS[i], {
  matches: s.matches, "s per round": +(s.ticks / 60 / (s.rounds + s.draws)).toFixed(1), "draws %": +(s.draws / (s.rounds + s.draws) * 100).toFixed(1), "longest calm (s)": +(s.longest / 60).toFixed(0),
}])));
console.table(Object.fromEntries(sum.map((s, i) => [ARENAS[i], Object.fromEntries(["Slash", "Throw", "Star", "Plunge", "Deflect", "StarBroken", "Clash", "SwordLost", "Death", "ByArena"].map((n) => [n, +(s[n] / (s.rounds + s.draws)).toFixed(2)]))])));
console.log(`Wins for each robot that played: ${LEVELS.map((l, i) => `${l} ${played[i] ? (wins[i] / played[i] * 100).toFixed(0) + "%" : "unplayed"}`).join(", ")}. By slot: ${slots.join(", ")}.`);
process.exit(bad ? 1 : 0);
