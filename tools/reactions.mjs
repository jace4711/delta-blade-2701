// How fast everybody answers thrown swords in recorded matches: `node tools/reactions.mjs matches.gz`.
// It plays the parts again, and for each throw it finds the next slash or jump of the closest opponent.
import { read, rules } from "./recordings.mjs";

const NAMES = ["Easy", "Medium", "Hard", "Expert", "Impossible", "Ghost Jace", "Ghost Rodman", "Baby"];
const ACTS = ["Free", "Slash", "Throw", "Star", "Plunge", "Landed", "Recoil"];

/// The parts of a state that matter here. The order is that of `State.pass` in sim/bytes.blood.
export function decode(b) {
  let at = 1;
  const u8 = () => b[at++], i32 = () => { at += 4; return b.readInt32LE(at - 4); };
  const s = { tick: i32(), phase: u8(), left: i32(), clock: i32(), freeze: i32(), round: i32(), winner: i32(), goal: i32(), arena: u8() };
  at += 3 + 8;
  s.robots = Array.from({ length: 8 }, () => {
    const r = { here: u8(), alive: u8(), health: i32(), x: i32() / 256, y: i32() / 256, vx: i32() / 256, vy: i32() / 256, facing: i32(), grounded: u8() };
    at += 12; r.rising = u8(); r.jet = u8(); r.fuel = i32(); r.act = ACTS[u8()]; r.tick = i32();
    at += 2; r.aimX = i32(); r.aimY = i32(); r.armed = u8(); r.slashWait = i32(); r.starWait = i32(); r.guard = i32();
    at += 8; r.before = u8(); at += 5; r.wins = i32(); r.kills = i32();
    return r;
  });
  return s;
}

const step = await rules(), found = {}, rounds = {};
for (const part of process.argv.slice(2).flatMap(read)) {
  const trace = [decode(part.state)];
  let state = part.state;
  for (let i = 0; i < part.presses.length; i += 8) trace.push(decode(state = step(state, part.presses.subarray(i, i + 8))));
  const name = (i) => part.people.includes(i) ? "person" : NAMES[part.levels[i]];
  const others = part.bots.map(name).join("+") || "person";
  trace.forEach((s, t) => {
    if (t && s.phase === 2 && trace[t - 1].phase === 1) {
      const who = s.winner < 0 ? "draw" : name(s.winner), key = `against ${others}`;
      (rounds[key] ??= {})[who] = (rounds[key][who] ?? 0) + 1;
    }
    s.robots.forEach((r, i) => {
      if (!t || r.act !== "Throw" || r.tick !== 0 || trace[t - 1].robots[i].act === "Throw" || s.phase !== 1) return;
      const foes = s.robots.map((o, k) => ({ ...o, k })).filter((o) => o.k !== i && o.here && o.alive && (o.x - r.x) * r.facing > 0 && Math.abs(o.y - r.y) < 30);
      const foe = foes.sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x))[0];
      if (!foe) return;
      let answer = null, dead = false, was = foe;
      for (let d = 1; d < 50 && t + d < trace.length; d++) {
        const o = trace[t + d].robots[foe.k];
        if (!o.alive) { dead = true; break; }
        if (answer === null && ((o.act === "Slash" && was.act !== "Slash") || (o.rising && !was.rising))) answer = d;
        was = o;
      }
      (found[`${name(foe.k)} answers ${name(i)}`] ??= []).push({ far: Math.round(Math.abs(foe.x - r.x)), answer, dead });
    });
  });
}
console.log("Rounds won:", rounds);
for (const [who, all] of Object.entries(found)) {
  console.log(`\n${who}: ${all.length} throws`);
  for (const [from, to] of [[0, 50], [50, 80], [80, 120], [120, 180], [180, 400]]) {
    const some = all.filter((x) => x.far >= from && x.far < to), ticks = some.filter((x) => x.answer !== null).map((x) => x.answer).sort((a, b) => a - b);
    if (some.length) console.log(`  ${from} to ${to} units: ${some.length} thrown, ${some.filter((x) => x.dead).length} deadly, answers in ms: ${ticks.map((x) => Math.round(x * 1000 / 60)).join(" ")}`);
  }
}
