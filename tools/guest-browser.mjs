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
  for (let i = 1; i < 7; i++) {
    const guestSocket = new WebSocket(url.replace("http:", "ws:") + "match/" + guest);
    t.after(() => guestSocket.close());
    await once(guestSocket, "open");
  }
  await friend.goto(await player.run(field));
  await waitFor(friend, 'document.querySelector("#players div:first-of-type span").textContent', "Connected");
  await waitFor(friend, 'document.querySelector(".mine b")?.textContent', "P8 · Violet");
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
