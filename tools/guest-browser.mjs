// After npm run build, run node tools/guest-browser.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { open } from "./drive.mjs";
import { room } from "./lan.mjs";
import { serve } from "./serve.mjs";

test("a fresh browser joins the host using only the guest link", async (t) => {
  const host = crypto.randomUUID(), guest = crypto.randomUUID(), invites = [];
  const server = await serve("build/web", 0, "127.0.0.1", room(host, guest, undefined, invites));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  invites.push(url + "#guest=" + guest);
  const player = await open("chrome");
  t.after(() => player.close());
  const friend = await open("chrome");
  t.after(() => friend.close());
  await player.goto(url + "#host=" + host);
  const field = 'document.querySelector("#invite input").value';
  await t.waitFor(async () => assert.equal(await player.run(field), invites[0]), { timeout: 5000 });
  await friend.goto(await player.run(field));
  await t.waitFor(async () => assert.equal(await friend.run('document.querySelector("#host-state").textContent'), "Connected"), { timeout: 10000 });
  await player.run('document.querySelector("#proceed").click()');
  for (const page of [player, friend]) {
    await t.waitFor(async () => {
      assert.ok(await page.run('!!window.game && !document.querySelector("#lobby").open'));
    }, { timeout: 10000 });
    assert.deepEqual(page.errors, []);
  }
});
