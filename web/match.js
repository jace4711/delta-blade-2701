import { begin, bits, confirm, NEWS } from "./rollback.js";

// Use Playlet's existing WASM entry point and the same confirmed frames as both clients.
// Button 254 skips drawing and sound. The only output is the net-state save.
export function match(module, seed, players, picks, guests, quick, cpu, cpus, next) {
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
  begin(game, seed, players, 0, true, picks, guests, quick, cpu, cpus, next);
  return (masks, goal, host = 0) => {
    confirm(game, masks, goal, host);
    return game.frame(1 / 60);
  };
}

// Allow retransmission bursts without letting a single peer monopolize the event loop.
export function budget(rate, burst = rate) {
  let tokens = burst, last = performance.now();
  return (now = performance.now()) => {
    tokens = Math.min(burst, tokens + (now - last) * rate / 1000);
    last = now;
    if (tokens < 1) return false;
    tokens--;
    return true;
  };
}

export function validTarget(target) {
  return Number.isInteger(target) && target >= 0 && (target <= 48 || (target >= 56 && target <= 60));
}

export function acceptInput(seat, data, host = 0) {
  let packet;
  try { packet = JSON.parse(data); } catch { return false; }
  if (!Array.isArray(packet) || packet.length !== 2 || packet[0] !== seat.seq + 1 ||
      !Number.isInteger(packet[1]) || packet[1] < 0 || packet[1] >= 2 ** 26) return false;
  const input = packet[1];
  const target = input >>> 20;
  const goal = (input >>> 16) & 15;
  // Targets 1 to 7 are the robots in the game options, 60 the button that opens them, 56 to 59 a new arena every round, 28 and 29 the arenas with portals.
  if (seat.id === host ? !validTarget(target) : input > 255) return false;
  // 0 leaves it to the number of fighters.
  if (seat.id === host) seat.goal = goal;
  seat.seq++;
  // A hover must not replace a tap or combine two item numbers in one tick.
  const previous = seat.mask ?? 0;
  const buttons = (previous | input) & 65535;
  const selection = previous & 0xff00 ? previous >>> 16 : target || (previous >>> 16);
  seat.mask = (selection << 16) | buttons;
  seat.held = input & 127;
  return true;
}

export const seats = Array.from({ length: 8 }, (_, i) => i);

// Only locked colors are reserved. An unlocked player always has at least one choice.
function available(peers, pick, direction) {
  const taken = new Set(peers.values().filter(p => p.ready).map(p => p.pick & 7));
  const colors = seats.map(i => (pick + direction * (i + 1)) & 7);
  return (pick & ~7) | colors.find(color => !taken.has(color));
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
  const names = players.map(i => i ? peers.get(i).name ?? "" : "");
  return { players, picks: players.map(i => peers.get(i).pick), ready, names: names.some(Boolean) ? names : undefined };
}

export function lobbyMessage(peers, lineup, id) {
  const kicks = id === 0 ? lineup.players.slice(1).map(i => peers.get(i).kick) : undefined;
  return JSON.stringify({ id, ...lineup, ready: lineup.ready.length ? lineup.ready : undefined, kicks });
}

// The low three bits select a color, and the rest the fighter.
export const fighters = ["Oni", "Kitsune", "Kage", "Shogun", "Raijin", "Dokuro"];
export const pickCount = fighters.length * 8;

// Whether a saved campaign has a time for all seven levels, like Deeds.done in game/quest.blood. That gives the last fighter.
export function finished(saved) {
  const parts = (saved ?? "").split(",");
  const times = parts[0] === "v4" ? parts.slice(2, 9) : []; // Older saves only knew six levels.
  return times.length === 7 && times.every(time => Number(time) > 0);
}

export function validName(name) {
  return typeof name === "string" && name.length <= 20 && !!name.trim() && !/[\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}\p{Cs}]/u.test(name);
}

// "fighter" leaves out the last one, and "any-fighter" is for whoever finished the campaign.
export function lobbyPick(peers, seat, command, started) {
  // "n " leaves room for 20 three-byte characters in a 64-byte LAN packet.
  const name = typeof command === "string" && /^(?:n|name) (.{1,20})$/.exec(command)?.[1];
  if (command === "n" || name) {
    if (name && !validName(name)) return false;
    if (!started && seat.id) seat.name = name ? name.trim() : "";
    return true;
  }
  if (!["fighter", "any-fighter", "previous", "next", "lock"].includes(command)) return false;
  if (started) return true; // A pick can cross the last lock.
  if (command === "lock") seat.ready = !seat.ready;
  if (command === "lock" || seat.ready) return true;
  if (command.endsWith("fighter")) {
    const next = seat.pick + 8;
    seat.pick = next < pickCount - (command === "fighter" ? 8 : 0) ? next : seat.pick & 7;
  } else seat.pick = available(peers, seat.pick, command === "next" ? 1 : -1);
  return true;
}


export function run(step, peers, broadcast, fail, quick = false, leader = 0, goal = peers.get(leader)?.goal ?? 0, news) {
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
