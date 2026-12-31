// After npm run build, run node tools/guest-browser.mjs.
import assert from "node:assert/strict";
import test from "node:test";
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
  const paths = await player.run('performance.getEntriesByType("resource").map(r => new URL(r.name).pathname)');
  const folder = paths.find(path => path.endsWith("/main.js")).split("/")[1];
  assert.match(folder, /^[a-f0-9-]{36}$/);
  for (const file of ["main.js", "playlet.js", "pads.js", "lan.js", "rollback.js", "game.wasm"]) {
    assert.ok(paths.includes(`/${folder}/${file}`), file);
  }
  for (let i = 1; i < 7; i++) {
    const guestSocket = new WebSocket(url.replace("http:", "ws:") + "match/" + guest);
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
  await tap("ArrowDown");
  await tap("Enter");
  const menu = 'document.querySelector("#multiplayer").open';
  await waitFor(friend, menu, true);
  await tap("Escape");
  await waitFor(friend, menu, false);
  await friend.run("new Promise(resolve => requestAnimationFrame(() => resolve(true)))");
  await tap("Enter");
  await waitFor(friend, menu, true);
  await friend.send("Input.insertText", { text: "https://example.org/" });
  const join = 'document.querySelector("#multiplayer .primary").click()';
  await friend.run(join);
  assert.equal(await friend.run('document.querySelector("#link").validity.customError'), true);
  await friend.run('document.querySelector("#link").select()');
  await friend.send("Input.insertText", { text: await player.run(field) });
  await friend.run(join);
  await waitFor(friend, 'document.querySelector("#players").textContent.includes("P1 Blue: Connected")', true);
  await waitFor(friend, 'document.querySelector("#players").textContent.includes("P8 Violet: You")', true);
  await waitFor(player, 'document.querySelector("#proceed").disabled', false);
  await player.run('document.querySelector("#proceed").click()');
  for (const page of [player, friend]) {
    await waitFor(page, '!!window.game && !document.querySelector("#lobby").open', true);
  }
  await player.key("Enter", true);
  await player.sleep(100);
  await player.key("Enter", false);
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
  await t.waitFor(async () => assert.equal(await page.run('document.querySelector("#players")?.textContent.includes("Orange: You")'), true), { timeout: 6000 });
  assert.equal(await page.run('localStorage.getItem("saved")'), "keep");
  assert.equal((await fetch(url)).headers.get("cache-control"), "no-store");
});
