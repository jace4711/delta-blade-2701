// Reads matches that F4 recorded: `node tools/recordings.mjs matches.gz`. It plays every part again to check it.
// A trainer can import `read` for the parts and `rules` to walk through the ticks of one.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { root, wasm } from "./common.mjs";

const bits = n => [0, 1, 2, 3, 4, 5, 6, 7].filter(i => n >> i & 1);

/// The parts of a file. `state` is the one before the first press, as in openwiki/server.md; `presses` has eight bytes a tick.
/// `facts` is empty before 2027-01-02. After that it has `sr` (the person's skill in tenths of a percent), `rating`, `won`,
/// `lost`, `ghost` (its strength as a rating), `plays` ("tick:seat:level" for each change of how a bot plays), `winner` and `rounds`.
/// A part without presses comes after each rated match. Its `change` is that of the rating, and its `sr` is the new one.
/// `people` and `bots` are seats, and `levels` go from 0 (Easy) to 4 (Impossible), 5 is the ghost, 6 was a second one, 7 is Baby and 8 is AI.
/// In `plays`, 6 is the older Impossible and 9 is the AI with the reaction time of Impossible.
export function read(file) {
  return gunzipSync(readFileSync(file)).toString().trim().split("\n").map(line => {
    const [build, session, time, people, bots, levels, state, presses, checksum, facts = ""] = line.split(";");
    return { build, session, time: Number(time), people: bits(people), bots: bits(bots), levels: [...Buffer.from(levels, "hex")],
      state: Buffer.from(state, "hex"), presses: Buffer.from(presses, "hex"), checksum: BigInt(checksum),
      facts: Object.fromEntries(facts.split(" ").filter(Boolean).map(f => f.split("="))) };
  });
}

export const checksum = bytes => bytes.reduce((h, b) => BigInt.asUintN(64, (h ^ BigInt(b)) * 0x100000001b3n), 0xcbf29ce484222325n);

/// Returns `step(state, presses)`, which gives the state after all of the presses, or null if this build cannot read it.
export async function rules() {
  mkdirSync(join(root, "build"), { recursive: true });
  const file = join("build", "recordings.wasm");
  wasm("delta_blade_2701.headless", file);
  const { instance } = await WebAssembly.instantiate(readFileSync(join(root, file)), {});
  const w = instance.exports;
  w.__wasm_call_ctors?.();
  const room = 16384, data = w.blood_alloc(room, 16) >>> 0, out = w.blood_alloc(room, 16) >>> 0;
  return (state, presses) => {
    const size = state.length + presses.length;
    if (size > room) throw new Error("This part is too long");
    const memory = new Uint8Array(w.memory.buffer, data, size);
    memory.set(state);
    memory.set(presses, state.length);
    const length = Number(w.delta_blade_2701(4, BigInt(state.length), data, size, out, room));
    return length ? Buffer.from(new Uint8Array(w.memory.buffer, out, length)) : null;
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const step = await rules();
  let bad = 0;
  for (const file of process.argv.slice(2)) {
    const all = read(file), levels = {};
    let ticks = 0, wrong = 0;
    for (const part of all) {
      const end = step(part.state, part.presses);
      if (!end || checksum(end) !== part.checksum) { wrong++; continue; }
      ticks += part.presses.length / 8;
      const against = part.bots.map(i => ["Easy", "Medium", "Hard", "Expert", "Impossible", "Ghost", "Old ghost", "Baby", "AI"][part.levels[i]]).join("+") || "no bots";
      const who = part.people.length + " people vs " + against;
      levels[who] = (levels[who] ?? 0) + part.presses.length / 8 / 3600;
    }
    console.log(file + ": " + (ticks / 3600).toFixed(1) + " minutes in " + all.length + " parts, " + wrong + " do not play again with these rules.");
    for (const [who, minutes] of Object.entries(levels)) console.log("  " + who + ": " + minutes.toFixed(1) + " minutes");
    for (const { time, facts } of all.filter(p => p.facts.change)) {
      console.log("  " + new Date(time).toLocaleString() + "  rounds " + facts.rounds.replace(/(,0)+$/, "").replaceAll(",", "-").padEnd(5) + " winner: seat " + (Number(facts.winner) + 1) +
        ", SR now " + facts.sr / 10 + "%, rating " + (facts.change > 0 ? "+" : "") + facts.change + ", ghost at " + facts.ghost);
    }
    if (wrong) console.log("  Those came from other rules. Try again after a checkout of their commit: " + [...new Set(all.map(p => p.build))].join(", "));
    bad += wrong;
  }
  process.exit(bad ? 1 : 0);
}
