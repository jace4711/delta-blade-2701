// After npm run build, run node tools/guest-browser.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { open } from "./drive.mjs";
import { room } from "./lan.mjs";
import { mkdirSync } from "node:fs";

test("a fresh browser joins the host using only the guest link", async (t) => {
  const host = crypto.randomUUID(), guest = crypto.randomUUID(), invites = [];
  const server = await room(host, guest, invites, "127.0.0.1", 0);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  invites.push(url + "#guest=" + guest);
  const player = await open("chrome", { width: 960, height: 540 });
  t.after(() => player.close());
  const friend = await open("chrome", { width: 640, height: 360 });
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
  await friend.goto(await player.run(field));
  await waitFor(friend, 'document.querySelector("#host-state").textContent', "Connected");
  await waitFor(player, 'document.querySelector("#proceed").disabled', false);
  mkdirSync("build/pictures", { recursive: true });
  await player.shot("build/pictures/friend-lobby.png");
  await friend.shot("build/pictures/guest-lobby.png");
  await player.run('document.querySelector("#proceed").click()');
  async function tap(page, code) {
    await page.key(code, true);
    await page.key(code, false);
  }
  const state = "document.querySelector('canvas').netState";
  const both = expected => Promise.all([player, friend].map(page => waitFor(page, state, expected)));
  await both("pick,0,1,0,0");
  await Promise.all([tap(player, "KeyA"), tap(friend, "ArrowRight")]);
  await both("pick,7,2,0,0");
  await tap(friend, "KeyK");
  await both("pick,7,2,0,1");
  await player.shot("build/pictures/choose-fighters.png");
  await tap(player, "Enter");
  await both("arena,7,2,7");
  await tap(player, "Escape");
  await both("pick,7,2,0,0");
  await Promise.all([tap(player, "Enter"), tap(friend, "KeyK")]);
  await both("arena,7,2,7");
  await tap(player, "Enter");
  for (const page of [player, friend]) {
    await waitFor(page, '!!window.game && !document.querySelector("#lobby").open', true);
    await waitFor(page, `Number(${state}.split(",")[0]) > 20`, true);
    assert.deepEqual(page.errors, []);
  }
});
