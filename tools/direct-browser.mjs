import assert from "node:assert/strict";
import test from "node:test";
import { open } from "./drive.mjs";
import { serve } from "./serve.mjs";

test("direct guests exchange codes and receive confirmed frames on a static site", async t => {
  const server = await serve("build/web", 0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  async function player(role) {
    const page = await open("chrome", { width: 960, height: 640 });
    t.after(() => page.close());
    await page.goto(url);
    await page.run(`document.querySelector("canvas").dispatchEvent(new Event("multiplayer"));
      document.querySelector('[data-direct="${role}"]').click()`);
    await wait(page, 'document.querySelector("#lobby")?.open');
    return page;
  }
  async function wait(page, condition) {
    try {
      await t.waitFor(async () => assert.ok(await page.run(condition), condition), { timeout: 30000 });
    } catch (error) {
      t.diagnostic(await page.run("document.body.innerText + document.querySelector('canvas').netState") + page.errors.join(" | "));
      throw error;
    }
  }
  const host = await player("host");
  const guest = await player("join");
  await wait(host, '!document.querySelector("#direct").hidden');
  await host.shot("build/direct.png");
  const submit = 'document.querySelector("#exchange").click()';
  await guest.run('document.querySelector("#incoming").value = "invalid";' + submit);
  await wait(guest, 'document.querySelector("#progress").textContent.includes("Check")');
  await guest.run('document.querySelector("#retry").click()');
  await host.run(submit);
  for (const [from, to] of [[host, guest], [guest, host]]) {
    await wait(from, '!document.querySelector("#outgoing").hidden');
    const code = await from.run('document.querySelector("#outgoing input").value');
    await to.run(`document.querySelector("#incoming").value = ${JSON.stringify(code)}; ${submit}`);
  }
  await wait(host, '!document.querySelector("#proceed").disabled');
  await host.run('document.querySelector("#proceed").click()');
  async function press(page, key) {
    await page.key(key, true);
    await page.key(key, false);
  }
  const both = prefix => Promise.all([host, guest].map(page =>
    wait(page, `document.querySelector("canvas").netState?.startsWith("${prefix}")`)));
  await both("pick,");
  await press(guest, "KeyK");
  await both("pick,00,11");
  await press(host, "Enter");
  await both("arena,");
  await press(host, "Enter");
  for (const page of [guest, host]) {
    await wait(page, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 60');
    assert.equal(await page.run('document.querySelector("#lobby").open'), false);
  }
  await guest.run('dispatchEvent(new Event("pagehide"))');
  await wait(host, 'document.querySelector("#lobby.offline")?.open');
});
