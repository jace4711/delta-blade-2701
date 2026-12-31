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

for (const unordered of [false, true]) test(`guest input through jitter and loss, unordered=${unordered}`, () => {
  for (const [jitter, loss, hz] of [[0, 0, 60], [40, 0, 60], [40, 0.05, 60], [40, 0.05, 120]]) {
    const up = link(jitter, loss, 42), down = link(jitter, loss, 43);
    const fast = link(jitter, loss, 42, true);
    const seat = { id: 1, seq: 0 }, canvas = { focus: noop, netState: "ok" };
    const incoming = [], outgoing = [], waits = [], confirmed = [];
    const callbacks = [];
    let socket, now = 0, input = 0, changed = 0, last = 0;
    let samples = 0, frames = 0, advance = false, acknowledged = 0, display = 0;
    globalThis.performance = { now: () => now };
    globalThis.requestAnimationFrame = fn => callbacks.push(fn);
    let packets = 0, dropped = 0;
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
      tell: (_, code) => { if (code === 32) advance = true; },
      frame() {
        samples++;
        canvas.netInput = input;
        if (advance) frames++;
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
        incoming.push({ at: down(now), seq: seat.seq, mask: seat.mask ?? seat.held ?? 0, changed: seat.changed });
        seat.mask = undefined;
      }
      while (incoming[0]?.at <= now) {
        const { seq, mask, changed } = incoming.shift();
        if (mask !== acknowledged) confirmed.push(now - changed);
        acknowledged = mask;
        receive([[0, mask, 0, 0, 0, 0, 0, 0], 0, [0, seq, 0, 0, 0, 0, 0, 0], "ok"]);
      }
      if (now === 5 + Math.round(display * 1000 / hz)) {
        display++;
        for (const fn of callbacks.splice(0)) fn(now);
      }
    }
    assert.equal(frames, 3660 - incoming.length);
    assert.equal(waits.length, Math.floor(60000 / 307));
    assert.equal(confirmed.length, waits.length);
    const p95 = values => values.toSorted((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
    console.log({ jitter, loss, hz, sendP95: p95(waits), sendMax: Math.max(...waits), confirmationP95: p95(confirmed), packets, dropped });
    // One initial input, every transition, and one idle ping during the final second.
    assert.equal(seat.seq, waits.length + 2);
    if (loss) assert(p95(confirmed) < 375);
    if (loss && unordered) {
      assert(dropped > 0);
      assert(p95(confirmed) < 350);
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

test("Quick Play ranks host round trips and relaxes the limit before falling back", async t => {
  const { probeRooms } = await import("../web/peer.js");
  const { EventEmitter } = await import("node:events");
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const channels = [];
  const peer = { connect(id, options) {
    assert.equal(options.metadata, "probe");
    const channel = new EventEmitter();
    channel.send = data => assert.equal(data, "ping");
    channels.push(channel);
    return channel;
  } };
  const results = [];
  let now = 0;
  const scan = () => probeRooms(peer, "room-", slots => results.push(slots), () => now);
  scan();
  assert.equal(channels.length, 8);
  channels[0].emit("open");
  now = 90;
  channels[0].emit("data", "pong");
  now = 150;
  channels[5].emit("open");
  now = 170;
  channels[5].emit("data", "pong");
  t.mock.timers.tick(500);
  assert.deepEqual(results, [[5, 0]]);
  scan();
  channels[9].emit("open");
  now += 80;
  channels[9].emit("data", "pong");
  t.mock.timers.tick(500);
  assert.deepEqual(results, [[5, 0]]);
  t.mock.timers.tick(500);
  assert.deepEqual(results, [[5, 0], [1]]);
  scan();
  t.mock.timers.tick(2000);
  assert.deepEqual(results, [[5, 0], [1], []]);
  scan()();
  t.mock.timers.tick(2000);
  assert.equal(results.length, 3);
});
