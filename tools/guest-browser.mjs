// After npm run build, run node tools/guest-browser.mjs.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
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
  const guests = [];
  for (let i = 1; i < 7; i++) {
    const guestSocket = new WebSocket(url.replace("http:", "ws:") + "match/" + guest);
    guests.push(guestSocket);
    t.after(() => guestSocket.close());
    await once(guestSocket, "open");
  }
  await friend.goto(await player.run(field));
  await waitFor(friend, 'document.querySelector("#players div:first-of-type span").textContent', "Connected");
  await waitFor(friend, 'document.querySelector(".mine b")?.textContent', "P8");
  await waitFor(player, 'document.querySelector("#proceed").disabled', false);
  mkdirSync("build/pictures", { recursive: true });
  await player.shot("build/pictures/friend-lobby.png");
  await player.run('document.querySelector("#proceed").click()');
  async function tap(page, code) {
    await page.key(code, true);
    await page.key(code, false);
  }
  const state = "document.querySelector('canvas').netState";
  const both = expected => Promise.all([player, friend].map(page => waitFor(page, state, expected)));
  await both("pick,00,10,20,30,40,50,60,70");
  await Promise.all([tap(player, "KeyA"), tap(friend, "ArrowRight")]);
  await both("pick,70,10,20,30,40,50,60,00");
  await tap(friend, "KeyK");
  await both("pick,70,10,20,30,40,50,60,01");
  await player.shot("build/pictures/choose-fighters.png");
  await tap(player, "Enter");
  await both("pick,71,10,20,30,40,50,60,01");
  for (const socket of guests) socket.send("[1,32]");
  await both("arena,7,71,11,21,31,41,51,61,01");
  await tap(player, "Escape");
  await both("pick,70,10,20,30,40,50,60,00");
  for (const socket of guests) socket.send("[2,0]");
  await Promise.all([tap(player, "Enter"), tap(friend, "KeyK")]);
  await both("pick,71,10,20,30,40,50,60,01");
  for (const socket of guests) socket.send("[3,32]");
  await both("arena,7,71,11,21,31,41,51,61,01");
  await tap(player, "Enter");
  for (const page of [player, friend]) {
    await waitFor(page, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 180', true);
    assert.deepEqual(page.errors, []);
  }
});
