import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { WebSocket } from "ws";
import { room } from "./lan.mjs";

async function pair(t) {
  const server = await room("blue", "orange", ["https://game.test/#guest=orange"], "127.0.0.1", 0);
  const url = `ws://127.0.0.1:${server.address().port}/match/`;
  const clients = [];
  t.after(() => {
    for (const client of clients) client.terminate();
    server.close();
  });
  function connect(token, options) {
    const ws = new WebSocket(url + token, options);
    clients.push(ws);
    const queue = [];
    let next;
    ws.on("message", data => {
      const value = JSON.parse(data);
      if (next) { next(value); next = null; }
      else queue.push(value);
    });
    ws.read = () => queue.length ? Promise.resolve(queue.shift()) : new Promise(resolve => { next = resolve; });
    return ws;
  }
  const blue = connect("blue");
  assert.deepEqual(await blue.read(), { invites: ["https://game.test/#guest=orange"] });
  const orange = connect("orange");
  assert.deepEqual(await blue.read(), { ready: true });
  assert.deepEqual(await orange.read(), { ready: true });
  return { blue, orange, connect };
}

test("the server advances both clients without input and separates movement", { timeout: 10000 }, async t => {
  const { blue, orange } = await pair(t);
  blue.send("start");
  const start = await blue.read();
  assert.ok(start.seed > 0);
  assert.deepEqual(await orange.read(), start);
  let seq = 0;
  function send(mask) { blue.send(JSON.stringify([++seq, (5 << 16) | mask])); }
  async function frame() {
    const tick = await blue.read();
    assert.deepEqual(await orange.read(), tick);
    return tick[5].split(",").map(Number);
  }
  send(1024);
  const pick = await blue.read();
  assert.deepEqual(await orange.read(), pick);
  assert.equal(pick[5], "pick,7,1,0,0");
  send(4096);
  orange.send("[1,2]");
  async function until(state) {
    let tick;
    do {
      tick = await blue.read();
      assert.deepEqual(await orange.read(), tick);
    } while (tick[5] !== state);
  }
  await until("pick,7,2,1,0");
  orange.send("[2,32]");
  await until("arena,7,2,7");
  send(2048);
  await until("arena,7,2,0");
  send(4096);
  let before;
  do { before = await frame(); } while (!(before[0] >= 200));
  send(2);
  let moved;
  do { moved = await frame(); } while (moved[1] === before[1]);
  assert.ok(moved[1] > before[1]);
  assert.equal(moved[2], before[2]);
  send(0);
  for (let i = 0; i < 15; i++) before = await frame();
  orange.send("[3,1]");
  do { moved = await frame(); } while (moved[2] === before[2]);
  assert.equal(moved[1], before[1]);
  assert.ok(moved[2] < before[2]);
  const closed = once(blue, "close");
  orange.close();
  await closed;
});

test("invalid links, duplicates and guest start requests are rejected", { timeout: 3000 }, async t => {
  const { orange, connect } = await pair(t);
  for (const token of ["invalid", "orange", "blue"]) await once(connect(token), "error");
  const closed = once(orange, "close");
  orange.send("start");
  assert.equal((await closed)[0], 1008);
});

test("guest input cannot select menus or report a score", { timeout: 3000 }, async t => {
  const { blue, orange } = await pair(t);
  blue.send("start");
  await orange.read();
  const closed = once(orange, "close");
  orange.send("[1,4096]");
  assert.equal((await closed)[0], 1008);
});
