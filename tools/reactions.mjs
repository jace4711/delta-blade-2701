// How fast everybody answers thrown swords in recorded matches: `node tools/reactions.mjs matches.gz`.
// It plays the parts again, and for each throw it finds the next slash or jump of the closest opponent.
import { decode } from "./decode.mjs";
import { read, rules } from "./recordings.mjs";

const NAMES = ["Easy", "Medium", "Hard", "Expert", "Impossible", "Ghost", "Old ghost", "Baby"];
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
