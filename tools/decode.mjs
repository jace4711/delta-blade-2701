// Reads the bytes of a state, for the tools that look at matches.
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
