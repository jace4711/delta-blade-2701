import assert from "node:assert/strict";
import test from "node:test";
import { room } from "./lan.mjs";
import { serve } from "./serve.mjs";

test("a room pairs one guest with the host and closes both streams together", { timeout: 5000 }, async (t) => {
  const server = await serve("web", 0, "127.0.0.1", room("host", "guest"));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${server.address().port}/signal/`;
  const post = (role, body) => fetch(url + role, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  assert.equal((await fetch(url + "invalid")).status, 404);
  const guest = await fetch(url + "guest");
  assert.equal((await fetch(url + "guest")).status, 409);
  const host = await fetch(url + "host");
  const reader = host.body.pipeThrough(new TextDecoderStream()).getReader();
  assert.equal((await reader.read()).value, "data: ready\n\n");
  assert.equal((await post("guest", "bad")).status, 400);
  assert.equal((await post("guest", "x".repeat(65537))).status, 413);
  const answer = JSON.stringify({ type: "answer", sdp: "test\r\n" });
  assert.equal((await post("host", answer)).status, 400);
  assert.equal((await post("guest", answer)).status, 204);
  assert.equal((await reader.read()).value, "data: " + answer + "\n\n");
  await guest.body.cancel();
  assert.ok((await reader.read()).done);
});
