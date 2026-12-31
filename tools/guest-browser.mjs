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
  const size = { width: 640, height: 360 };
  const player = await open("chrome", size);
  t.after(() => player.close());
  const friend = await open("chrome", size);
  t.after(() => friend.close());
  async function waitFor(page, expression, expected, timeout = 30000) {
    try {
      await t.waitFor(async () => assert.equal(await page.run(expression), expected), { timeout });
    } catch (error) {
      t.diagnostic(`${page === player ? "Host" : "Guest"} waiting for ${expression}, got ${await page.run(expression)}: ${await page.run("document.querySelector('#notice')?.textContent")} ${page.errors.join(" | ")}`);
      throw error;
    }
  }

  await player.goto(url + "#host=" + host);
  const field = 'document.querySelector("#invite input").value';
  await waitFor(player, field, invites[0]);
  await friend.goto(await player.run(field));
  await waitFor(friend, 'document.querySelector("#host-state").textContent', "Connected");
  await waitFor(player, 'document.querySelector("#proceed").disabled', false);
  await player.run('document.querySelector("#proceed").click()');
  await Promise.all([player, friend].map(async (page) => {
    await waitFor(page, '!!window.game && !document.querySelector("#lobby").open', true, 120000);
    assert.deepEqual(page.errors, []);
  }));
});
