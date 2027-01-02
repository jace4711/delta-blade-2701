import assert from "node:assert/strict";
import { usual } from "../web/layout.js";
import { once } from "node:events";
import test from "node:test";
import { WebSocket } from "ws";
import { readFile } from "node:fs/promises";
import { room } from "./lan.mjs";
import { fighters, finished, lobbyPick, match, run } from "../web/match.js";
import { NEWS } from "../web/rollback.js";
import { backup, restore } from "../web/skill.js";

test("a gamepad with its own button order gets the usual one", () => {
  const pad = (id, mapping, held, hat = 3.28) => ({
    id, mapping, index: 0, connected: true, axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, hat],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === held })),
  });
  const pressed = p => usual(p).buttons.flatMap((b, i) => b.pressed ? [i] : []);
  // A, B, X, Y, LB, RB and Menu of an 8BitDo over Bluetooth.
  const eight = "6 axis 16 button gamepad with hat switch (Vendor: 2dc8 Product: 301b)";
  assert.deepEqual([0, 1, 3, 4, 6, 7, 11].map(n => pressed(pad(eight, "", n))), [[0], [1], [2], [3], [4], [5], [9]]);
  // Up, right, down, left and up with left on the directional pad. Zero is what it says before it is first touched.
  assert.deepEqual([-1, -3 / 7, 1 / 7, 5 / 7, 1, 0].map(n => pressed(pad(eight, "", -1, n))), [[12], [15], [13], [14], [12, 14], []]);
  assert.deepEqual(pressed(pad("Wireless Controller (Vendor: 054c Product: 0ce6)", "", 0)), [2]);
  const xbox = pad("Xbox 360 Controller (Vendor: 2dc8)", "standard", 3);
  assert.equal(usual(xbox), xbox);
  assert.equal(usual(null), null);
});

test("JSON saves round-trip only game records and reject damaged imports before writing", () => {
  const prefix = "delta-blade-2701.";
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  assert.throws(() => backup(storage), /No saved/);
  const campaign = ["v2", 2, 6001, ...Array(11).fill(0), 5, 0, 1, 0, 0, 0, 5, 0, 0, 0, 0, 0].join(",");
  const saves = {
    settings: [5, 10, 10, 1, 1, 5, ...Array(30).fill(0)].join(","),
    arena: '{"arena":3,"mode":0,"drop":true}',
    rating: "r,4,3,1,2,1242,1300",
    "rating-rodman": "1,2,1500",
    "unrated-rating": "r,0,1,0,1,1242",
    "unrated-rating-rodman": "r,1,0,1,0,1242",
    "campaign-done": "3,90,120,130,1,2,5",
    "campaign-slot-14": campaign,
    "campaign-slot-2": campaign.replace("v2", "v3") + ",0,0,1,0,0",
    "campaign-slot-3": ["v4", 7, 70001, ...Array(13).fill(0), 40, ...Array(19).fill(1)].join(","),
    "campaign-slot-5": ["v4", 7, 70001, ...Array(13).fill(0), 40, ...Array(19).fill(1), 3, 0, 2, 1, ...Array(16).fill(1), 2].join(","),
    "campaign-slot-4": ["v4", 7, 70001, ...Array(13).fill(0), 40, ...Array(19).fill(1), 3, 0].join(","),
  };
  for (const [key, value] of Object.entries(saves)) data.set(prefix + key, value);
  data.set(prefix + "page", "temporary");
  data.set("other", "private");
  const json = backup(storage);
  assert.equal(JSON.parse(json).game, "last-strike");
  assert.equal(restore(storage, json.replace("last-strike", "delta-blade-2701"), () => false), false);
  assert.deepEqual(JSON.parse(json).saves, saves);
  data.clear();
  data.set(prefix + "campaign-slot-1", campaign);
  data.set(prefix + "settings", "original");
  const before = new Map(data);
  assert.equal(restore(storage, json, () => false), false);
  for (const bad of ["{", "null", "{}", json.replace('"version": 1', '"version": 2'), json.replace("campaign-slot-14", "campaign-slot-15"),
    json.replace("rating-rodman", "__proto__"), json.replace(campaign, "v2,2"), json.replace("1242,1300", "99999")]) {
    assert.throws(() => restore(storage, bad, () => true));
    assert.deepEqual(data, before);
  }
  assert.throws(() => restore({ ...storage, setItem(key, value) {
    if (key === prefix + "rating") throw new Error("quota");
    storage.setItem(key, value);
  } }, json, () => true), /Previous saves were kept/);
  assert.deepEqual(data, before);
  assert.equal(restore(storage, json, () => true), true);
  assert.deepEqual(JSON.parse(backup(storage)).saves, { ...saves, "campaign-slot-1": campaign });
});

async function pair(t, first = "blue") {
  const server = await room("blue", "orange", ["http://game.test/#guest=orange"], "127.0.0.1", 0);
  const url = `ws://127.0.0.1:${server.address().port}/match/`;
  const clients = [];
  t.after(() => {
    for (const client of clients) client.terminate();
    server.close();
  });
  function connect(token, options) {
    const ws = new WebSocket(url + token, { origin: `http://127.0.0.1:${server.address().port}`, ...options });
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
  const blue = connect(first);
  assert.deepEqual(await blue.read(), { invites: ["http://game.test/#guest=orange"] });
  assert.deepEqual(await blue.read(), { id: 0, players: [0], picks: [0], kicks: [] });
  const orange = connect("orange");
  assert.deepEqual(await blue.read(), { id: 0, players: [0, 1], picks: [0, 1], kicks: ["kick 2"] });
  assert.deepEqual(await orange.read(), { id: 1, players: [0, 1], picks: [0, 1] });
  return { blue, orange, connect };
}

async function lockAll(...clients) {
  for (const client of clients) {
    client.send("lock");
    for (const peer of clients) assert.ok((await peer.read()).ready);
  }
}

test("guest names follow seats and disappear on promotion to host", { timeout: 5000 }, async t => {
  const { blue, orange } = await pair(t);
  blue.send("name Host");
  for (const peer of [blue, orange]) assert.equal((await peer.read()).names, undefined);
  orange.send("name Alex");
  for (const peer of [blue, orange]) assert.deepEqual((await peer.read()).names, ["", "Alex"]);
  orange.send("name Kai");
  for (const peer of [blue, orange]) assert.deepEqual((await peer.read()).names, ["", "Kai"]);
  orange.send("n");
  for (const peer of [blue, orange]) assert.equal((await peer.read()).names, undefined);
  const full = "雪".repeat(20);
  orange.send("n " + full);
  for (const peer of [blue, orange]) assert.deepEqual((await peer.read()).names, ["", full]);
  blue.close();
  await orange.read(); // Host invites
  assert.equal((await orange.read()).names, undefined);
});

test("only the lobby host can kick and stale kicks spare replacement guests", { timeout: 5000 }, async t => {
  const { blue, orange, connect } = await pair(t);
  orange.send("lock");
  assert.deepEqual((await blue.read()).ready, [1]);
  const closed = once(orange, "close");
  blue.send("kick 2");
  assert.deepEqual((await blue.read()).players, [0]);
  assert.equal((await closed)[1].toString(), "Removed by the host.");
  const next = connect("orange");
  assert.equal((await next.read()).id, 1);
  assert.deepEqual((await blue.read()).kicks, ["kick 3"]);
  blue.send("kick 2");
  blue.send("fighter");
  assert.deepEqual((await blue.read()).picks, [8, 1]);
  const rejected = once(next, "close");
  next.send("kick 1");
  assert.equal((await rejected)[0], 1008);
  assert.deepEqual((await blue.read()).players, [0]);
});

test("lobby picks survive arrivals, host migration and match start", { timeout: 5000 }, async t => {
  const { blue, orange, connect } = await pair(t);
  orange.send("fighter");
  assert.equal((await blue.read()).picks[1], 9);
  await orange.read();
  blue.close();
  await orange.read(); // Host invite
  assert.deepEqual((await orange.read()).picks, [9]);
  orange.send("previous");
  assert.deepEqual((await orange.read()).picks, [8]);
  const next = connect("orange");
  assert.deepEqual((await next.read()).picks, [8, 1]);
  await orange.read();
  await lockAll(orange, next);
  assert.ok((await orange.read()).seed);
  next.send("fighter"); // In flight when the host started
  orange.send("[1,65536]");
  assert.equal((await orange.read())[3], "arena,7,81,11");
});

test("the server advances both clients without input and separates movement", { timeout: 10000 }, async t => {
  const { blue, orange } = await pair(t);
  await lockAll(blue, orange);
  const start = await blue.read();
  assert.ok(start.seed > 0);
  assert.deepEqual(await orange.read(), start);
  let seq = 0;
  function send(mask) { blue.send(JSON.stringify([++seq, (5 << 16) | mask])); }
  async function frame() {
    const tick = await blue.read();
    assert.deepEqual(await orange.read(), tick);
    return tick[3].split(",").map(Number);
  }
  send(8192);
  await until("pick,00,10");
  send(1024);
  await until("pick,70,10");
  send(4096);
  orange.send("[1,2]");
  async function until(state) {
    let tick;
    do {
      tick = await blue.read();
      assert.deepEqual(await orange.read(), tick);
    } while (tick[3] !== state);
  }
  await until("pick,71,20");
  orange.send("[2,32]");
  await until("arena,7,71,21");
  send(2048);
  await until("arena,0,71,21");
  // Hover a specific arena without starting it.
  send((8 + 3) << 20);
  await until("arena,3,71,21");
  send(8 << 20);
  await until("arena,0,71,21");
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
  const closed = once(orange, "close");
  orange.close();
  await closed;
  let tick;
  do { tick = await blue.read(); } while (tick[0][1] !== null);
  assert.ok(Number(tick[3].split(",")[0]) > moved[0]);
  assert.equal(tick[2][1], 0);
});

test("the first invite hosts and the oldest remaining player inherits start controls", { timeout: 5000 }, async t => {
  const { blue, orange, connect } = await pair(t, "orange");
  const third = connect("orange");
  assert.equal((await third.read()).id, 2);
  await orange.read();
  blue.close();
  assert.deepEqual((await orange.read()).invites, ["http://game.test/#guest=orange"]);
  assert.deepEqual(await orange.read(), { id: 0, players: [0, 2], picks: [1, 2], kicks: ["kick 3"] });
  await third.read();
  const local = connect("blue");
  assert.ok((await local.read()).invites);
  assert.equal((await local.read()).id, 1);
  await third.read();
  orange.close();
  assert.deepEqual((await third.read()).invites, ["http://game.test/#guest=orange"]);
  assert.deepEqual(await third.read(), { id: 0, players: [0, 1], picks: [2, 1], kicks: ["kick 4"] });
  await local.read();
  await lockAll(third, local);
  assert.ok((await third.read()).seed);
  third.send("[1,4096]");
  assert.equal((await third.read())[0][0], 4096);
});

test("invalid links, duplicates and guest start requests are rejected", { timeout: 3000 }, async t => {
  const { orange, connect } = await pair(t);
  for (const origin of [undefined, "https://other.example"]) await once(connect("orange", { origin }), "error");
  for (const token of ["invalid", "blue"]) await once(connect(token), "error");
  const closed = once(orange, "close");
  orange.send("start");
  assert.equal((await closed)[0], 1008);
});

test("guest input cannot select menus or report a score", { timeout: 3000 }, async t => {
  const { blue, orange } = await pair(t);
  await lockAll(blue, orange);
  await orange.read();
  const closed = once(orange, "close");
  orange.send("[1,4096]");
  assert.equal((await closed)[0], 1008);
});

test("one link fills seven independent guest seats and rejects overflow and late joins", { timeout: 10000 }, async t => {
  const { blue, orange, connect } = await pair(t);
  const clients = [blue, orange];
  async function roster() {
    const ids = clients.flatMap((ws, id) => ws ? [id] : []);
    for (const id of ids) {
      const message = await clients[id].read();
      assert.equal(message.id, id);
      assert.deepEqual(message.players.toSorted(), ids);
    }
  }
  for (let i = 2; i < 8; i++) {
    clients.push(connect("orange"));
    await roster();
  }
  assert.equal((await once(connect("orange"), "close"))[1].toString(), "Lobby full");
  clients[3].close();
  clients[3] = null;
  await roster();
  clients[3] = connect("orange");
  await roster();
  await lockAll(...clients);
  const start = await blue.read();
  for (const ws of clients.slice(1)) assert.deepEqual(await ws.read(), start);
  assert.equal((await once(connect("orange"), "close"))[1].toString(), "Match already started");
  blue.send("[1,0]");
  for (const client of clients.slice(1)) client.send("[1,32]");
  async function frame() {
    const tick = await blue.read();
    for (const ws of clients.slice(1)) assert.deepEqual(await ws.read(), tick);
    return tick;
  }
  let tick;
  do { tick = await frame(); } while (!tick[3].startsWith("arena,"));
  blue.send("[2,4096]");
  do { tick = await frame(); } while (!(Number(tick[3].split(",")[0]) >= 180));
  const inputs = [0, 1, 2, 4, 8, 16, 32, 64];
  clients.forEach((ws, id) => ws.send(JSON.stringify([id ? 2 : 3, inputs[id]])));
  do { tick = await frame(); } while (tick[2].some(seq => seq < 2) || tick[2][0] < 3);
  assert.deepEqual(tick[0], inputs);
  clients.splice(3, 1)[0].close();
  do { tick = await frame(); } while (tick[0][3] !== null);
  assert.equal(tick[0][7], 64);
  clients.shift().close();
  let next;
  do {
    next = await clients[0].read();
    for (const other of clients.slice(1)) assert.deepEqual(await other.read(), next);
  } while (next[4] !== 1);
  assert.equal(next[0][0], null);
  assert.equal(next[0][1], 1);
});

test("a host leaving before the first input gives the guest control and leaves a CPU", { timeout: 5000 }, async t => {
  const { blue, orange } = await pair(t);
  await lockAll(blue, orange);
  assert.ok((await orange.read()).seed);
  blue.close();
  const first = await orange.read();
  assert.equal(first[4], 1);
  assert.equal(first[3], "arena,7,11");
  orange.send("[1,8192]");
  while ((await orange.read())[3] !== "pick,10") {}
  orange.send("[2,4096]");
  while ((await orange.read())[3] !== "arena,7,11") {}
  orange.send("[3,4096]");
  while (!Number((await orange.read())[3].split(",")[0])) {}
});

test("a promoted host moves only their own fighter and keeps menu controls", () => {
  const peers = new Map([[2, { mask: 4096 | 2, seq: 7, goal: 5 }], [3, { held: 1, seq: 4 }]]);
  let frame;
  const cancel = run(() => "arena", peers, update => { frame = update; }, assert.fail, true, 2, 0);
  cancel();
  const [masks, goal, sequences, , leader] = frame;
  assert.equal(leader, 2);
  assert.deepEqual(masks.slice(0, 4), [0, 0, 4096 | 2, 1]);
  assert.equal(goal, 0);
  assert.equal(sequences[2], 7);
});

test("Quick Play releases a dropped guest's controls without activating a CPU", async t => {
  const peers = new Map([[0, { held: 0 }], [1, { held: 2 }]]);
  const inputs = [];
  const cancel = run(masks => inputs.push(masks[1]), peers, () => {}, assert.fail, true);
  t.after(cancel);
  peers.delete(1);
  await t.waitFor(() => assert.ok(inputs.length >= 3));
  assert.deepEqual(inputs.slice(0, 3), [2, 0, 0]);
});

test("a CPU takes over a departing guest mid-fight and can win", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const step = match(module, 1, [0, 1], [0, 1]);
  const masks = Array(8).fill(0);
  step([4096, 0, 0, 0, 0, 0, 0, 0], 1);
  for (let i = 0; i < 180; i++) step(masks, 0);
  masks[1] = null;
  for (let i = 0; i < 1600; i++) {
    if (step(masks, 0).split(",")[3] === "1") return;
  }
  assert.fail("the replacement CPU did not win against an idle host");
});

test("a newcomer ends a Quick Play match against CPUs with the round", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const idle = Array(8).fill(0);
  const step = match(module, 1, [0], [0], undefined, true, undefined, [0, 3, 0, 0, 0, 0, 0, 0], { arena: 8, goal: 3 });
  // It begins without a choice of the arena.
  assert.match(step(idle, 3), /^\d+,/);
  for (let i = 0; i < 200; i++) assert.match(step(idle, 0), /^\d+,/);
  step(idle, NEWS);
  let ended;
  for (let i = 0; i < 4000 && !ended; i++) {
    const state = step(idle, 0);
    if (state.startsWith("quick-")) ended = state;
  }
  assert.equal(ended, "quick-next,8");
  // Two people and no CPU: nobody attacks, so nobody loses.
  const people = match(module, 1, [0, 1], [0, 1], undefined, true, undefined, Array(8).fill(0), { arena: 0, goal: 3 });
  for (let i = 0; i < 1500; i++) assert.equal(people(idle, i ? 0 : 3).split(",")[3], "-1");
});

test("a CPU win returns only Quick Play to the public lobby", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const step = match(module, 1, [0], [0], 1, true);
  const privateStep = match(module, 1, [0], [0], 1);
  const idle = Array(8).fill(0);
  privateStep([4096, 0, 0, 0, 0, 0, 0, 0], 1);
  step([4096, 0, 0, 0, 0, 0, 0, 0], 1);
  let cpuWon = false;
  for (let i = 0; i < 1800; i++) {
    const state = step(idle, 0);
    const privateState = privateStep(idle, 0);
    if (state === "quick-end") {
      assert.notEqual(privateState, "quick-end");
      return assert.ok(cpuWon);
    }
    assert.equal(privateState, state);
    cpuWon ||= state.split(",")[3] === "1";
  }
  assert.fail("the CPU match did not return to the lobby");
});

test("the server shows the last kill again, and two of three players can skip it", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const attack = 32, games = [match(module, 7, [0, 1, 2]), match(module, 7, [0, 1, 2])];
  let luck = 9, tick = 0;
  const chance = () => (luck = (luck * 48271) % 2147483647) / 2147483647;
  // Returns how far the match went in this frame. A replay goes back, and its end goes forward again.
  function frame(...three) {
    const states = games.map(step => step([...three, 0, 0, 0, 0, 0], 0));
    assert.equal(states[0], states[1]);
    const before = tick;
    tick = Number(states[0].split(",")[0]);
    return tick - before;
  }
  function untilReplay() {
    let masks = [0, 0, 0];
    for (let i = 0; i < 20000; i++) {
      if (i % 10 === 0) masks = masks.map(() => (chance() < 0.4 ? 1 : 0) | (chance() < 0.4 ? 2 : 0) | (chance() < 0.3 ? 16 : 0) | (chance() < 0.5 ? attack : 0));
      if (frame(...masks) < -50) return;
    }
    assert.fail("no replay");
  }
  function untilOver(...three) {
    for (let i = 1; i < 400; i++) if (frame(...three) > 20) return i;
    assert.fail("the replay does not end");
  }
  for (const step of games) {
    step([4096, attack, attack, 0, 0, 0, 0, 0], 5);
    step([4096, 0, 0, 0, 0, 0, 0, 0], 0);
  }
  untilReplay();
  frame(0, 0, 0);
  // One of three is not enough, so the full 3.3 seconds play at 60 fps.
  const whole = untilOver(attack, 0, 0);
  assert.ok(Math.abs(whole - 199) < 7.5, `${whole} frames`);
  untilReplay();
  frame(0, 0, 0);
  const skipped = untilOver(attack, 0, attack);
  assert.ok(skipped >= 24 && skipped <= 26, `${skipped} frames`);
});

test("LAN rejects forwarded hosts and exposes no tunnel endpoint", async t => {
  const server = await room("blue", "orange", [], "127.0.0.1", 0);
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  const forwarded = new WebSocket(origin + "/match/blue", { origin, headers: { "cf-connecting-ip": "" } });
  t.after(() => forwarded.terminate());
  await assert.rejects(once(forwarded, "open"), { code: "ECONNRESET" });
  assert.equal((await fetch(origin + "/host", { method: "POST", headers: { origin } })).status, 404);
  assert.equal((await fetch(origin + "/cloudflare", { method: "POST", headers: { origin } })).status, 404);
});

test("LAN host sets CPU seats and difficulty for both clients", { timeout: 5000 }, async t => {
  const { blue, orange } = await pair(t);
  blue.send("cpus 3 5");
  for (const client of [blue, orange]) {
    const roster = await client.read();
    assert.equal(roster.guests, 3);
    assert.equal(roster.cpu, 5);
  }
  await lockAll(blue, orange);
  const seed = (await blue.read()).seed;
  assert.equal((await orange.read()).seed, seed);
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const expected = match(module, seed, [0, 1], [0, 1], 3, false, 4);
  blue.send(JSON.stringify([1, (1 << 16) | 4096]));
  for (let i = 0; i < 7; i++) {
    const [masks, goal, , state] = await blue.read();
    assert.equal(state, expected(masks, goal));
    assert.equal((await orange.read())[3], state);
  }
});

test("multiplayer uses all six CPU levels and defaults to Medium", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  function play(level, quick) {
    const step = match(module, 2, [0], [0], 1, quick, level);
    const masks = Array(8).fill(0);
    step([4096, 0, 0, 0, 0, 0, 0, 0], 5);
    return Array.from({ length: 360 }, () => step(masks, 0)).join(";");
  }
  const games = [0, 1, 2, 3, 4, 5].map(level => play(level, false));
  assert.equal(new Set(games).size, 6);
  assert.equal(play(undefined, false), games[1]);
  assert.equal(play(4, true), games[4]);
  assert.equal(play(5, true), games[5]);
});

test("LAN guests cannot change CPU difficulty", { timeout: 3000 }, async t => {
  const { orange } = await pair(t);
  const closed = once(orange, "close");
  orange.send("cpus 3 4");
  assert.equal((await closed)[0], 1008);
});

test("cycling all six fighters keeps the color and wraps to Oni", () => {
  assert.deepEqual(fighters, ["Oni", "Kitsune", "Kage", "Shogun", "Raijin", "Dokuro"]);
  const seat = { pick: 7 };
  for (const pick of [15, 23, 31, 39, 47, 7]) {
    lobbyPick(new Map(), seat, "any-fighter", false);
    assert.equal(seat.pick, pick);
  }
});

test("only a finished campaign gives Dokuro in the lobby", () => {
  const seat = { pick: 7 };
  for (const pick of [15, 23, 31, 39, 7]) {
    lobbyPick(new Map(), seat, "fighter", false);
    assert.equal(seat.pick, pick);
  }
  const rest = ",0".repeat(18);
  assert.equal(finished("v4,7,60,60,60,60,60,60,60" + rest), true);
  assert.equal(finished("v4,7,60,60,60,60,60,60,0" + rest), false);
  assert.equal(finished("v2,6,60,60,60,60,60,60" + rest), false);
  for (const saved of [null, "", "6" + ",0".repeat(24), "4,90,120,130,140,0,1,2,3"]) assert.equal(finished(saved), false);
});

test("every fighter and color reaches the game of the others", async () => {
  const module = new WebAssembly.Module(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  for (const picks of [[0, 9], [18, 27], [36, 7], [39, 32], [47, 40]]) {
    const step = match(module, 5, [0, 1], picks);
    const state = step(Array(8).fill(0), 0);
    assert.match(state, new RegExp(`^(pick|arena,\\d+),${picks[0]}\\d,${picks[1]}\\d`), state);
  }
});

test("LAN closes a flooding guest without closing the lobby", { timeout: 5000 }, async t => {
  const { blue, orange, connect } = await pair(t);
  const closed = once(orange, "close");
  for (let i = 0; i < 80; i++) orange.send("next");
  const [code, reason] = await closed;
  assert.equal(code, 1008);
  assert.equal(reason.toString(), "Message rate exceeded");
  let roster;
  do { roster = await blue.read(); } while (roster.players.length > 1);
  assert.equal(blue.readyState, WebSocket.OPEN);
  const replacement = connect("orange");
  assert.equal((await replacement.read()).id, 1);
});

test("online campaign follows host unlocks and confirmed guest movement", async () => {
  const module = await WebAssembly.compile(await readFile(new URL("../build/web/game.wasm", import.meta.url)));
  const open = (40 << 16) | 4096;
  const start = 4096;
  const play = () => {
    const step = match(module, 1, [0, 1], [40, 41]);
    assert.equal(step([open, 0], 3), "levels,0,1");
    // Ten points and no upgrades. Input repeats must not advance the handshake twice.
    for (let i = 0; i < 14; i++) {
      const chunk = ((32 + i) << 16) | (i ? 0 : 10 << 8);
      assert.equal(step([chunk, 0], 3), "levels,0,1");
      assert.equal(step([chunk, 0], 3), "levels,0,1");
    }
    assert.equal(step([start, 64], 3), "skills,1,0,10");
    assert.equal(step([start, 0], 3), "skills,1,0,10");
    assert.equal(step([0, 68], 3), "skills,1,0,0");
    assert.equal(step([0, 72], 3), "levels,7,1");
    assert.equal(step([start, 0], 3), "skills,0,0,10");
    assert.equal(step([8192, 0], 3), "levels,7,1");
    assert.equal(step([(25 << 16) | start, 0], 3), "levels,1,1");
    assert.match(step([(24 << 16) | start, 0], 3), /^\d+,/);
    return step;
  };
  const moving = play();
  const idle = play();
  let a, b;
  for (let i = 0; i < 40; i++) {
    a = moving([0, 2], 3).split(",");
    b = idle([0, 0], 3).split(",");
  }
  assert.equal(a[1], b[1]);
  assert.ok(Number(a[2]) > Number(b[2]));
  assert.equal(moving([0, 128], 3).split(",")[0], a[0]);
  assert.equal(moving([(20 << 16) | start, 0], 3), "levels,0,1");
  assert.match(moving([8192, 0], 3), /^arena,/);
  // Whoever leaves does not end the level for the others.
  assert.match(idle([0, null], 3), /^\d+,/);
  // Two to four play the campaign, and one alone or with a fifth stays in the arenas.
  for (const players of [[0], [0, 1, 2, 3, 4]]) assert.match(match(module, 1, players)([open, 0], 3), /^arena,/);
  for (const players of [[0, 1, 2], [0, 1, 2, 3]]) assert.equal(match(module, 1, players)([open, 0], 3), "levels,0,1");
});
