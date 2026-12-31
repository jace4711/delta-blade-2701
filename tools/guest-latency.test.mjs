import assert from "node:assert/strict";
import test from "node:test";
import { acceptGuestInputs, acceptInput } from "../web/match.js";

const noop = () => {};
const element = {
  children: [], querySelector: () => element, querySelectorAll: () => [],
  addEventListener: noop, showModal: noop, close: noop, remove: noop,
  classList: { contains: () => false, add: noop },
};
globalThis.document = { querySelector: () => ({ ...element }), hasFocus: () => false };
globalThis.location = { href: "http://localhost/" };
globalThis.addEventListener = noop;
const { serverUpdates } = await import("../web/peer.js");
const { connect } = await import("../web/lan.js");

// Only the ordered link stalls following packets until retransmission.
function link(jitter, loss, seed, unordered = false) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  let arrival = 0;
  return now => {
    const delay = 75 + jitter * (2 * random() - 1);
    const lost = random() < loss;
    if (unordered) return lost ? null : Math.ceil(now + delay);
    arrival = Math.max(arrival, now + delay + (lost ? 150 : 0));
    return Math.ceil(arrival);
  };
}

for (const mode of ["ordered", "inputs", "both"]) test(`guest traffic through jitter and loss: ${mode}`, () => {
  const unordered = mode !== "ordered";
  for (const [jitter, loss, hz] of [[0, 0, 60], [40, 0, 60], [40, 0.05, 60], [40, 0.05, 120]]) {
    const up = link(jitter, loss, 42), down = link(jitter, loss, 43);
    const live = link(jitter, loss, 43, true);
    const recovery = link(jitter, loss, 44);
    const fast = link(jitter, loss, 42, true);
    const seat = { id: 1, seq: 0 }, canvas = { focus: noop, netState: "ok" };
    const incoming = [], outgoing = [], waits = [], confirmed = [];
    const callbacks = [], history = [];
    let bytes = 0, lostUpdates = 0;
    function deliver(data, at, fast = false) {
      bytes += data.length;
      if (at === null) { lostUpdates++; return; }
      incoming.push({ at, data, fast });
      incoming.sort((a, b) => a.at - b.at);
    }
    function receiveUpdate(packet) {
      if (packet.fast) socket.inputs.onmessage(packet);
      else socket.onmessage(packet);
    }
    const updates = serverUpdates(0, data => deliver(data, recovery(now)));
    const channel = { readyState: "open", bufferedAmount: 0, send: data => deliver(data, live(now), true) };
    let socket, now = 0, input = 0, changed = 0, last = 0;
    let samples = 0, frames = 0, advance = false, acknowledged = 0, display = 0;
    globalThis.performance = { now: () => now };
    globalThis.requestAnimationFrame = fn => callbacks.push(fn);
    let packets = 0, dropped = 0, pressed = false;
    function send(data, at, fast = false) {
      packets++;
      const mask = JSON.parse(data).at(-1);
      if (last !== mask) waits.push(now - changed);
      last = mask;
      if (at === null) { dropped++; return; }
      outgoing.push({ at, data, changed, fast });
      outgoing.sort((a, b) => a.at - b.at);
    }
    globalThis.WebSocket = class {
      static OPEN = 1;
      readyState = 1;
      constructor() {
        socket = this;
        if (unordered) this.inputs = { readyState: "open", bufferedAmount: 0, send: data => send(data, fast(now), true) };
      }
      close() { this.readyState = 3; }
      send(data) { send(data, up(now)); }
    };
    connect("guest", canvas, element, {
      pause: noop,
      tell: (_, code) => {
        if (code === 32) advance = true;
        if (advance && code === 360) pressed = true;
      },
      frame() {
        samples++;
        canvas.netInput = input;
        if (advance) {
          const { mask, changed } = history[frames++];
          assert.equal(Number(pressed), mask);
          pressed = false;
          if (mask !== acknowledged) confirmed.push(now - changed);
          acknowledged = mask;
          canvas.netState = String(frames);
        }
        advance = false;
      },
    });
    const receive = message => socket.onmessage({ data: JSON.stringify(message) });
    receive({ players: [0, 1], id: 1, picks: [0, 1] });
    receive({ seed: 1 });
    for (now = 1; now <= 61000; now++) {
      if (now <= 60000 && now % 307 === 0) { input ^= 1; changed = now; }
      while (outgoing[0]?.at <= now) {
        const packet = outgoing.shift();
        const before = seat.seq;
        assert(unordered ? acceptGuestInputs(seat, packet.data, packet.fast) : acceptInput(seat, packet.data));
        if (seat.seq !== before) seat.changed = packet.changed;
      }
      if ([0, 17, 33].includes(now % 50)) {
        const mask = seat.mask ?? seat.held ?? 0;
        history.push({ mask, changed: seat.changed });
        const frame = [[0, mask, null, null, null, null, null, null], 0, [0, seat.seq, 0, 0, 0, 0, 0, 0], String(history.length)];
        if (mode === "both") updates(frame, seat.seq ? channel : null);
        else deliver(JSON.stringify(frame), down(now));
        seat.mask = undefined;
      }
      while (incoming[0]?.at <= now) {
        receiveUpdate(incoming.shift());
      }
      if (now === 5 + Math.round(display * 1000 / hz)) {
        display++;
        for (const fn of callbacks.splice(0)) fn(now);
      }
    }
    for (const packet of incoming) {
      now = packet.at;
      receiveUpdate(packet);
    }
    assert.equal(frames, 3660);
    assert.equal(waits.length, Math.floor(60000 / 307));
    assert.equal(confirmed.length, waits.length);
    const p95 = values => values.toSorted((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
    console.log({ mode, jitter, loss, hz, bytes, lostUpdates, sendP95: p95(waits), sendMax: Math.max(...waits), confirmationP95: p95(confirmed), packets, dropped });
    // One initial input, every transition, and one idle ping during the final second.
    assert.equal(seat.seq, waits.length + 2);
    if (loss) assert(p95(confirmed) < 375);
    if (loss && unordered) {
      assert(dropped > 0);
      assert(p95(confirmed) < 350);
    }
    if (mode === "both" && loss) {
      assert(lostUpdates > 0);
      assert(p95(confirmed) < 250);
    }
    socket.onclose();
    const beforeClose = samples;
    now += 50;
    for (const fn of callbacks.splice(0)) fn(now);
    assert.equal(samples, beforeClose);
    assert(Math.max(...waits) <= 34);
  }
});

test("unordered batches recover a lost tap and release without replaying old buttons", () => {
  const seat = { id: 1, seq: 0 };
  assert(acceptGuestInputs(seat, "[1,32,0]"));
  assert.equal(seat.mask, 32);
  assert.equal(seat.held, 0);
  seat.mask = undefined;
  assert(acceptGuestInputs(seat, "[1,32]"));
  assert.equal(seat.mask, undefined);
  assert(acceptGuestInputs(seat, "[2,0,1]"));
  assert.equal(seat.mask, 1);
  assert(!acceptGuestInputs(seat, "[4,0,256]"));
  assert.equal(seat.seq, 3);
  assert(!acceptInput(seat, "[5,1]"));
  assert(!acceptGuestInputs(seat, "[5,1]"));
  assert(acceptGuestInputs(seat, "[5,1]", true));
  assert.equal(seat.seq, 3);
});

test("a lost release recovers reliably even if every unordered copy disappears", () => {
  let socket, now = 0, copies = 0;
  const reliable = [], callbacks = [];
  globalThis.performance = { now: () => now };
  globalThis.requestAnimationFrame = fn => callbacks.push(fn);
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    inputs = { readyState: "open", bufferedAmount: 0, send() { copies++; } };
    constructor() { socket = this; }
    send(data) { reliable.push(data); }
  };
  const canvas = { focus: noop, netInput: 32 };
  connect("guest", canvas, element, { pause: noop, tell: noop, frame: noop });
  socket.onmessage({ data: JSON.stringify({ players: [0, 1], id: 1, picks: [0, 1] }) });
  socket.onmessage({ data: '{"seed":1}' });
  canvas.netInput = 0;
  for (now = 17; now <= 255; now += 17) {
    for (const fn of callbacks.splice(0)) fn(now);
  }
  assert.equal(copies, 4);
  assert.deepEqual(reliable, ["[1,32,0]"]);
});

test("Quick Play ignores delayed inputs after a rematch resets sequence numbers", () => {
  const seat = { id: 1, seq: 0, round: 2 };
  assert(acceptGuestInputs(seat, "[1,1,32]"));
  assert.equal(seat.seq, 0);
  assert(!acceptGuestInputs(seat, "[3,1,32]"));
  assert(acceptGuestInputs(seat, "[2,1,2]"));
  assert.equal(seat.mask, 2);
});

test("server updates recover a burst loss, suppress duplicates and flush the last match tick", () => {
  let socket, tick = 0;
  globalThis.requestAnimationFrame = noop;
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    inputs = { readyState: "open", bufferedAmount: 0, send: noop };
    constructor() { socket = this; }
    send() {}
  };
  const canvas = { focus: noop, netInput: 0 };
  connect("guest", canvas, element, {
    pause: noop, tell: noop,
    frame(dt) { if (dt) canvas.netState = ++tick === 14 ? "quick-end" : String(tick); },
  });
  socket.onmessage({ data: '{"players":[0,1],"id":1,"picks":[0,1]}' });
  socket.onmessage({ data: '{"seed":1}' });
  const live = [], reliable = [];
  const channel = { readyState: "open", bufferedAmount: 0, send: data => live.push({ data }) };
  const update = serverUpdates(0, data => reliable.push({ data }));
  for (let i = 1; i <= 14; i++) {
    update([Array(8).fill(0), 0, Array(8).fill(0), i === 14 ? "quick-end" : String(i)], channel);
  }
  const receive = socket.inputs.onmessage;
  receive({ data: JSON.stringify({ ...JSON.parse(live[0].data), round: 1 }) });
  assert.equal(tick, 0);
  receive(live[4]);
  assert.equal(tick, 0);
  receive(live[1]);
  assert.equal(tick, 5);
  receive(live[1]);
  receive(live[11]);
  assert.equal(tick, 5);
  socket.onmessage(reliable[0]);
  assert.equal(tick, 12);
  socket.onmessage(reliable[1]);
  receive(live[12]);
  assert.equal(tick, 14);
  assert.equal(live.length, 13);
});

test("closing the unordered channel flushes pending updates over the reliable connection", () => {
  const delivered = [];
  const update = serverUpdates(1, data => delivered.push(JSON.parse(data)));
  const channel = { readyState: "open", bufferedAmount: 0, send: noop };
  update([1], channel);
  channel.send = () => { throw new DOMException("Closing", "InvalidStateError"); };
  update([2], channel);
  channel.readyState = "closed";
  update([3], channel);
  assert.deepEqual(delivered, [
    { round: 1, tick: 2, frames: [[1], [2]] },
    { round: 1, tick: 3, frames: [[3]] },
  ]);
});
