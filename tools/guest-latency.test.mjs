import assert from "node:assert/strict";
import test from "node:test";
import { acceptInput, budget } from "../web/match.js";

const noop = () => {};
const element = {
  children: [], querySelector: () => element, querySelectorAll: () => [],
  add: noop, options: [], addEventListener: noop, showModal: noop, close: noop, remove: noop,
  classList: { contains: () => false, add: noop },
};
globalThis.document = { querySelector: () => ({ ...element }), hasFocus: () => false };
globalThis.location = { href: "http://localhost/" };
globalThis.addEventListener = noop;
globalThis.Option = class {};
const { connect, inputHistory } = await import("../web/lan.js");

// Reliable ordered delivery. A lost packet stalls subsequent packets until retransmission.
function link(jitter, loss, seed) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  let arrival = 0;
  return now => {
    const delay = 75 + jitter * (2 * random() - 1) + (random() < loss ? 150 : 0);
    arrival = Math.max(arrival, now + delay);
    return Math.ceil(arrival);
  };
}

test("guest input continues through jitter and retransmission stalls", () => {
  for (const [jitter, loss, hz] of [[0, 0, 60], [40, 0, 60], [40, 0.05, 60], [40, 0.05, 120]]) {
    const up = link(jitter, loss, 42), down = link(jitter, loss, 43);
    const seat = { id: 1, seq: 0 }, canvas = { focus: noop, netState: "ok" };
    const incoming = [], outgoing = [], waits = [], confirmed = [];
    const callbacks = [];
    let socket, now = 0, input = 0, changed = 0, last = 0;
    let samples = 0, frames = 0, advance = false, acknowledged = 0, display = 0;
    globalThis.performance = { now: () => now };
    globalThis.requestAnimationFrame = fn => callbacks.push(fn);
    globalThis.WebSocket = class {
      static OPEN = 1;
      readyState = 1;
      constructor() { socket = this; }
      close() { this.readyState = 3; }
      send(data) {
        const [, mask] = JSON.parse(data);
        if (last !== mask) waits.push(now - changed);
        last = mask;
        outgoing.push({ at: up(now), data, changed });
      }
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
        assert(acceptInput(seat, packet.data));
        seat.changed = packet.changed;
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
    console.log({ jitter, loss, hz, sendP95: p95(waits), sendMax: Math.max(...waits), confirmationP95: p95(confirmed), packets: seat.seq });
    socket.onclose();
    const beforeClose = samples;
    now += 50;
    for (const fn of callbacks.splice(0)) fn(now);
    assert.equal(samples, beforeClose);
    assert(Math.max(...waits) <= 34);
  }
});

test("guest inputs require one ordered sample even after host migration", () => {
  const seat = { id: 0, seq: 0 };
  assert(!acceptInput(seat, "[2,32]", 1));
  assert(!acceptInput(seat, "[1,32,0]", 1));
  assert(!acceptInput(seat, "[1,256]", 1));
  assert(acceptInput(seat, "[1,32]", 1));
  assert(!acceptInput(seat, "[1,32]", 1));
  assert(acceptInput(seat, "[2,0]", 1));
  assert.equal(seat.held, 0);
  assert.equal(seat.mask, 32);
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

test("confirmed guest inputs must match merged taps, holds and ordered acknowledgments", () => {
  const inputs = inputHistory();
  inputs.add(129);
  inputs.add(2);
  assert.equal(inputs.verify(3, 131), false);
  assert.ok(inputs.verify(2, 131));
  assert.ok(inputs.verify(2, 2));
  assert.equal(inputs.verify(2, 131), false);
  assert.equal(inputs.verify(1, 1), false);
  inputs.add(1);
  assert.equal(inputs.verify(3, 4), false);
  for (let i = 0; i < 600; i++) inputs.add(0);
  assert.throws(() => inputs.add(0), /acknowledging/);
});

test("message budgets allow bursts and recover without accumulating unlimited credit", () => {
  const allow = budget(2, 3);
  const now = performance.now();
  assert.ok(allow(now) && allow(now) && allow(now));
  assert.equal(allow(now + 499), false);
  assert.ok(allow(now + 500));
  assert.equal(allow(now + 500), false);
  assert.ok(allow(now + 10000) && allow(now + 10000) && allow(now + 10000));
  assert.equal(allow(now + 10000), false);
});
