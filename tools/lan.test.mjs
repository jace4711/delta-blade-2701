import assert from "node:assert/strict";
import test from "node:test";
import { room } from "./lan.mjs";
import { serve } from "./serve.mjs";

test("a room pairs one guest with the host and closes both streams together", { timeout: 5000 }, async (t) => {
  const server = await serve("web", 0, "127.0.0.1", room("host", "guest", undefined, ["https://game.test/#guest=guest"]));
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
  let greeting = "";
  while (!greeting.includes("data: ready")) {
    const { value, done } = await reader.read();
    assert.ok(!done);
    greeting += value;
  }
  assert.equal(greeting, 'event: invites\ndata: ["https://game.test/#guest=guest"]\n\ndata: ready\n\n');
  assert.equal((await post("guest", "bad")).status, 400);
  assert.equal((await post("guest", "x".repeat(65537))).status, 413);
  const answer = JSON.stringify({ type: "answer", sdp: "test\r\n" });
  assert.equal((await post("host", answer)).status, 400);
  assert.equal((await post("guest", answer)).status, 204);
  assert.equal((await reader.read()).value, "data: " + answer + "\n\n");
  await guest.body.cancel();
  assert.ok((await reader.read()).done);
});

test("only a paired room receives short-lived ICE credentials", async (t) => {
  const { iceServers } = await import("./internet.mjs");
  const request = globalThis.fetch;
  const servers = [{ urls: ["turn:turn.cloudflare.com:3478"], username: "temp", credential: "short" }];
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://rtc.live.cloudflare.com/v1/turn/keys/key/credentials/generate-ice-servers");
    assert.equal(options.headers.Authorization, "Bearer private");
    assert.equal(JSON.parse(options.body).ttl, 3600);
    return Response.json({ iceServers: servers, secret: "private" });
  });
  const server = await serve("web", 0, "127.0.0.1", room("host", "guest", () => iceServers("key", "private")));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = `http://127.0.0.1:${server.address().port}/signal/`;
  assert.equal((await request(url + "host", { headers: { "cf-connecting-ip": "192.0.2.1" } })).status, 403);
  const host = await request(url + "host");
  assert.equal(mock.mock.callCount(), 0);
  const guest = await request(url + "guest");
  const config = "event: ice\ndata: " + JSON.stringify(servers) + "\n\n";
  for (const peer of [host, guest]) {
    const reader = peer.body.pipeThrough(new TextDecoderStream()).getReader();
    const { value } = await reader.read();
    assert.ok(value.startsWith(config));
    assert.ok(!value.includes("private"));
  }
  assert.equal(mock.mock.callCount(), 1);
});
