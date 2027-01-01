// After npm run build, run node tools/guest-browser.mjs.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import test from "node:test";
import { WebSocket } from "ws";
import { once } from "node:events";
import { open } from "./drive.mjs";
import { room } from "./lan.mjs";

test("a fresh browser joins as P8 using the same link as six other guests", async (t) => {
  const host = crypto.randomUUID(), guest = crypto.randomUUID(), invites = [];
  const server = await room(host, guest, invites, "127.0.0.1", 0);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  invites.push(url + "#guest=" + guest);
  const size = { width: 640, height: 360 };
  const player = await open("chrome", size);
  t.after(() => player.close());
  const friend = await open("chrome", size);
  t.after(() => friend.close());
  async function waitFor(page, expression, expected) {
    try {
      await t.waitFor(async () => assert.equal(await page.run(expression), expected), { timeout: 30000 });
    } catch (error) {
      t.diagnostic(`Waiting for ${expression}: ${await page.run("document.querySelector('#notice')?.textContent")} ${page.errors.join(" | ")}`);
      throw error;
    }
  }

  await player.goto(url + "#host=" + host);
  const field = 'document.querySelector("#invite input").value';
  await waitFor(player, field, invites[0]);
  const guests = [];
  const paths = await player.run('performance.getEntriesByType("resource").map(r => new URL(r.name).pathname)');
  const folder = paths.find(path => path.endsWith("/main.js")).split("/")[1];
  assert.match(folder, /^[a-f0-9-]{36}$/);
  for (const file of ["main.js", "playlet.js", "pads.js", "touch.js", "lan.js", "rollback.js", "game.wasm"]) {
    assert.ok(paths.includes(`/${folder}/${file}`), file);
  }
  for (let i = 1; i < 7; i++) {
    const guestSocket = new WebSocket(url.replace("http:", "ws:") + "match/" + guest, { origin: new URL(url).origin });
    guests.push(guestSocket);
    t.after(() => guestSocket.close());
    await once(guestSocket, "open");
  }
  await friend.goto(url);
  async function tap(code) {
    await friend.key(code, true);
    await friend.run("game.frame(1 / 60)");
    await friend.key(code, false);
    await friend.run("game.frame(1 / 60)");
  }
  await tap("ArrowDown"); await tap("ArrowDown");
  await tap("Enter");
  const menu = 'document.querySelector("#multiplayer").open';
  await waitFor(friend, menu, true);
  await tap("Escape");
  await waitFor(friend, menu, false);
  await friend.run("new Promise(resolve => requestAnimationFrame(() => resolve(true)))");
  await tap("Enter");
  await waitFor(friend, menu, true);
  assert.deepEqual(await friend.run('Array.from(document.querySelectorAll("#multiplayer button:not(#menu, #full)"), b => b.textContent)'), ["Quick Play", "Host game", "Join with code", "Back"]);
  await friend.shot("build/multiplayer.png");
  await friend.run(`location.assign(${JSON.stringify(await player.run(field))})`);
  await waitFor(friend, 'document.querySelector("#players").textContent.includes("P1 Blue: Connected (Host)")', true);
  await waitFor(friend, 'document.querySelector("#players").textContent.includes("P8 Violet: You")', true);
  await waitFor(player, '!document.querySelector("#kicks button")', false);
  mkdirSync("build/pictures", { recursive: true });
  await player.shot("build/pictures/friend-lobby.png");

  async function press(page, code) {
    await page.key(code, true);
    await page.key(code, false);
  }
  const state = "document.querySelector('canvas').netState";
  const both = expected => Promise.all([player, friend].map(page => waitFor(page, state, expected)));
  await press(player, "KeyA");
  await press(friend, "ArrowRight");
  await press(friend, "ArrowUp");
  await press(friend, "KeyK");
  await waitFor(player, 'document.querySelector("#notice").textContent.startsWith("1/8")', true);
  await player.shot("build/pictures/choose-fighters.png");
  await press(player, "Enter");
  for (const socket of guests) socket.send("lock");
  await both("arena,7,71,11,21,31,41,51,61,81");
  await press(player, "Escape");
  await both("pick,70,10,20,30,40,50,60,80");

  await Promise.all([press(player, "Enter"), press(friend, "KeyK")]);
  await both("pick,71,10,20,30,40,50,60,81");
  for (const socket of guests) socket.send("[1,32]");
  await both("arena,7,71,11,21,31,41,51,61,81");
  await press(player, "Enter");
  for (const page of [player, friend]) {
    await waitFor(page, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 180', true);
    assert.deepEqual(page.errors, []);
  }
});

test("opening an invite in an existing game tab joins the lobby without clearing saved data", async t => {
  const guest = crypto.randomUUID();
  const server = await room(crypto.randomUUID(), guest, [], "127.0.0.1", 0);
  t.after(() => server.close());
  const page = await open("chrome", { width: 640, height: 360 });
  t.after(() => page.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(url);
  await page.run(`localStorage.setItem("saved", "keep"); location.hash = "guest=${guest}"`);
  await t.waitFor(async () => assert.equal(await page.run('document.querySelector("#players")?.textContent.includes("Blue: You (Host)")'), true), { timeout: 6000 });
  assert.equal(await page.run('localStorage.getItem("saved")'), "keep");
  assert.equal((await fetch(url)).headers.get("cache-control"), "no-store");
});

test("a solo host can pick a fighter before inviting anyone", async t => {
  const guest = crypto.randomUUID();
  const invites = [];
  const server = await room(crypto.randomUUID(), guest, invites, "127.0.0.1", 0);
  t.after(() => server.close());
  const page = await open("chrome", { width: 640, height: 360 });
  t.after(() => page.close());
  invites.push(`http://127.0.0.1:${server.address().port}/#guest=${guest}`);
  await page.goto(invites[0]);
  const roster = 'document.querySelector("#players").textContent';
  await t.waitFor(async () => assert.match(await page.run(roster), /Blue: You \(Host\), Oni/), { timeout: 6000 });
  for (const code of ["KeyW", "KeyA"]) {
    await page.key(code, true);
    await page.key(code, false);
  }
  await t.waitFor(async () => assert.match(await page.run(roster), /Violet: You \(Host\), Kitsune/), { timeout: 6000 });
  assert.equal(await page.run('!document.querySelector("#kicks button")'), true);
  mkdirSync("build/pictures", { recursive: true });
  await page.shot("build/pictures/solo-lobby.png");
});

test("host kicks highlighted fighters by K or click during confirmation", { timeout: 15000 }, async t => {
  const token = crypto.randomUUID();
  const server = await room(token, "guest", [], "127.0.0.1", 0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  const host = await open("chrome");
  t.after(() => host.close());
  await host.goto(url + "#host=" + token);

  const count = 'document.querySelectorAll("#kicks button").length';
  await t.waitFor(async () => assert.ok(await host.run('!document.querySelector("#picks").hidden')));
  for (let i = 1; i <= 2; i++) {
    const guest = new WebSocket(url.replace("http:", "ws:") + "match/guest", { origin: new URL(url).origin });
    t.after(() => guest.close());
    await once(guest, "open");
    guest.send("lock");
    await t.waitFor(async () => assert.equal(await host.run(count), i));
  }
  await t.waitFor(async () => assert.ok(await host.run('document.querySelector("#notice").textContent.startsWith("2/3")')));
  await host.run('document.querySelector("#kicks button:last-child").focus()');
  await host.shot("build/kick.png");
  await host.key("KeyK", true);
  await host.key("KeyK", false);
  await t.waitFor(async () => assert.equal(await host.run(count), 1));
  assert.equal(await host.run('document.querySelector("#kicks button").textContent'), "Kick P2");
  await host.run('document.querySelector("#kicks span").click()');
  await t.waitFor(async () => assert.equal(await host.run(count), 0));
  const replacement = new WebSocket(url.replace("http:", "ws:") + "match/guest", { origin: new URL(url).origin });
  t.after(() => replacement.close());
  await once(replacement, "open");
  replacement.send("lock");
  await t.waitFor(async () => assert.equal(await host.run(count), 1));
  await host.key("Enter", true);
  await host.key("Enter", false);
  await t.waitFor(async () => assert.equal(await host.run('document.querySelector("canvas").netState'), "arena,7,01,11", host.errors.join(" ")), { timeout: 5000 });
  assert.deepEqual(host.errors, []);
});

test("host and guest can leave fighter selection for the main menu", async t => {
  const host = crypto.randomUUID(), guest = crypto.randomUUID();
  const server = await room(host, guest, [], "127.0.0.1", 0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  const player = await open("chrome");
  t.after(() => player.close());
  const friend = await open("chrome");
  t.after(() => friend.close());
  const wait = (page, expression) => t.waitFor(async () => assert.ok(await page.run(expression), expression + page.errors.join()), { timeout: 10000 });
  async function press(page, key) {
    await page.key(key, true);
    await page.key(key, false);
  }
  for (const leaving of [friend, player]) {
    await player.goto(url + "#host=" + host);
    await wait(player, "!document.querySelector('#picks').hidden");
    await friend.goto(url + "#guest=" + guest);
    await wait(friend, "!document.querySelector('#picks').hidden");
    await press(friend, "KeyK");
    await wait(player, "document.querySelector('#notice').textContent.startsWith('1/2')");
    await press(player, "Enter");
    await wait(player, "document.querySelector('canvas').netState?.startsWith('arena,')");
    await press(player, "Escape");
    await wait(leaving, "document.querySelector('canvas').netState?.startsWith('pick,')");
    assert.equal(await leaving.run("document.querySelector('#leave')?.hidden"), false);
    await leaving.shot("build/leave-fighters.png");
    if (leaving === player) await press(player, "Escape");
    else await friend.run("document.querySelector('#leave').click()");
    await wait(leaving, "!location.hash && window.game && !document.querySelector('canvas').netState");
    await press(leaving, "ArrowDown");
    await leaving.run("game.frame(1 / 60)");
    await press(leaving, "ArrowDown");
    await leaving.run("game.frame(1 / 60)");
    await press(leaving, "Enter");
    await wait(leaving, "document.querySelector('#multiplayer').open");
    if (leaving === friend) {
      await wait(player, "document.querySelector('canvas').netState === 'pick,00'");
      await player.shot("build/cpu-takeover.png");
      await press(player, "Enter");
      await wait(player, "document.querySelector('canvas').netState?.startsWith('arena,')");
      await player.goto(url + "?reset");
    } else {
      await wait(friend, "document.querySelector('canvas').netState === 'pick,10'");
      await friend.shot("build/host-takeover.png");
      await press(friend, "Enter");
      await wait(friend, "document.querySelector('canvas').netState === 'arena,7,11'");
    }
  }
});
