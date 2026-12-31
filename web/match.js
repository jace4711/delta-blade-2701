import { begin, bits, confirm, NEWS } from "./rollback.js";

// Use Playlet's existing WASM entry point and the same confirmed frames as both clients.
// Button 254 skips drawing and sound. The only output is the net-state save.
export function match(module, seed, players, picks, guests, quick, cpus, next) {
  const w = new WebAssembly.Instance(module).exports;
  w.__wasm_call_ctors?.();
  const decoder = new TextDecoder();
  const capacity = 4096;
  const ptr = w.blood_alloc(capacity, 16) >>> 0;
  new Uint32Array(w.memory.buffer, ptr, 2).set([0, 1]);
  const handle = w.playlet(0, 0n, ptr, 8, ptr, 0);
  const words = [];
  const game = {
    tell(...pulse) { words.push(...pulse); },
    frame(dt) {
      bits(game, 253, 3);
      new Float32Array(w.memory.buffer, ptr, 3).set([1280, 720, dt]);
      new Uint32Array(w.memory.buffer, ptr + 12, words.length).set(words);
      const size = Number(w.playlet(1, handle, ptr, 12 + words.length * 4, ptr, 0));
      words.length = 0;
      if (size < 40 || size > capacity) throw new Error("Unexpected server frame size");
      w.playlet(2, handle, ptr, 0, ptr, size);
      const frame = new DataView(w.memory.buffer, ptr, size);
      const text = (offset, length) => decoder.decode(new Uint8Array(frame.buffer, ptr + offset, length));
      const length = frame.getUint32(36, true);
      if (frame.getUint32(16, true) !== 1 || text(24, 9) !== "net-state" || length > size - 40) {
        throw new Error("Missing server state");
      }
      return text(40, length);
    },
  };
  begin(game, seed, players, 0, true, picks, guests, quick, cpus, next);
  return (masks, goal, host = 0) => {
    confirm(game, masks, goal, host);
    return game.frame(1 / 60);
  };
}

// Direct guests repeat unconfirmed changes. Only the unseen contiguous suffix may affect play.
export function acceptGuestInputs(seat, data, unordered = false) {
  if (!seat.id || typeof data !== "string" || data.length > 64) return false;
  let packet;
  try { packet = JSON.parse(data); } catch { return false; }
  if (!Array.isArray(packet)) return false;
  // A delayed unordered input from an earlier Quick Play match must never enter a rematch.
  if (seat.round) {
    const round = packet.shift();
    if (!Number.isInteger(round) || round < 1 || round > seat.round) return false;
    if (round < seat.round) return true;
  }
  if (packet.length < 2 || packet.length > 11) return false;
  const [first, ...inputs] = packet;
  if (!Number.isInteger(first) || first < 1 || first + inputs.length > 2 ** 32 ||
      !inputs.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return false;
  if (first > seat.seq + 1) return unordered; // An earlier reliable batch is still in flight.
  for (const input of inputs.slice(seat.seq + 1 - first)) applyInput(seat, input);
  return true;
}

export function acceptInput(seat, data, host = 0) {
  let packet;
  try { packet = JSON.parse(data); } catch { return false; }
  if (!Array.isArray(packet) || packet.length !== 2 || packet[0] !== seat.seq + 1 ||
      !Number.isInteger(packet[1]) || packet[1] < 0 || packet[1] >= 2 ** 26) return false;
  const input = packet[1];
  const target = input >>> 20;
  const goal = (input >>> 16) & 15;
  if (seat.id === host ? goal > 9 || (target && (target < 8 || target > 58 || (target > 48 && target < 56))) : input > 255) return false;
  applyInput(seat, input, target, goal);
  return true;
}

function applyInput(seat, input, target = 0, goal = 0) {
  if (!seat.seq || goal) seat.goal = Math.max(1, goal);
  seat.seq++;
  // A hover must not replace a tap or combine two item numbers in one tick.
  const previous = seat.mask ?? 0;
  const buttons = (previous | input) & 65535;
  const selection = previous & 0xff00 ? previous >>> 16 : target || (previous >>> 16);
  seat.mask = (selection << 16) | buttons;
  seat.held = input & 127;
}

export const seats = Array.from({ length: 8 }, (_, i) => i);

// Only locked colors are reserved. An unlocked player always has at least one choice.
function available(peers, pick, direction) {
  const taken = new Set(peers.values().filter(p => p.ready).map(p => p.pick & 7));
  const colors = seats.map(i => (pick + direction * (i + 1)) & 7);
  return (pick & 8) | colors.find(color => !taken.has(color));
}

export function lineup(peers) {
  const players = seats.filter(i => peers.has(i));
  const ready = players.filter(i => peers.get(i).ready);
  for (const seat of peers.values()) {
    seat.pick ??= seat.id;
    if (!seat.ready && ready.some(i => (peers.get(i).pick & 7) === (seat.pick & 7))) {
      seat.pick = available(peers, seat.pick, 1);
    }
  }
  return { players, picks: players.map(i => peers.get(i).pick), ready };
}

export function lobbyMessage(peers, lineup, id) {
  const kicks = id === 0 ? lineup.players.slice(1).map(i => peers.get(i).kick) : undefined;
  return JSON.stringify({ id, ...lineup, ready: lineup.ready.length ? lineup.ready : undefined, kicks });
}

// The low three bits select a color and the fourth selects Oni.
export function lobbyPick(peers, seat, command, started) {
  if (!["fighter", "previous", "next", "lock"].includes(command)) return false;
  if (started) return true; // A pick can cross the last lock.
  if (command === "lock") seat.ready = !seat.ready;
  if (command === "lock" || seat.ready) return true;
  seat.pick = command === "fighter" ? seat.pick ^ 8 : available(peers, seat.pick, command === "next" ? 1 : -1);
  return true;
}


export function run(step, peers, broadcast, fail, quick = false, leader = 0, goal = peers.get(leader)?.goal ?? 1, news) {
  let clock;
  let next = performance.now();
  function tick() {
    try {
      const players = seats.map(i => peers.get(i));
      const masks = players.map(p => p?.mask ?? p?.held ?? (quick ? 0 : null));
      if (!goal && news?.()) goal = NEWS;
      if (!peers.has(leader)) leader = players.findIndex(Boolean);
      const state = step(masks, goal, leader);
      const frame = [masks, goal, players.map(p => p?.seq ?? 0), state];
      if (leader) frame.push(leader);
      broadcast(frame);
    } catch (error) {
      console.error(error);
      fail();
      return;
    }
    for (const seat of peers.values()) seat.mask = undefined;
    goal = 0;
    next = Math.max(next + 1000 / 60, performance.now() - 50);
    clock = setTimeout(tick, Math.max(0, next - performance.now()));
  }
  tick();
  return () => clearTimeout(clock);
}
