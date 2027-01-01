import assert from "node:assert/strict";
import test from "node:test";
import { open } from "./drive.mjs";
import { serve } from "./serve.mjs";

async function approve(host, wait) {
  await wait(host, '!document.querySelector("#approval").hidden');
  await host.run('document.querySelector("#approval [value=accept]").click()');
}

async function consent(page, wait) {
  await wait(page, 'document.querySelector("#consent")?.open');
  assert.equal(await page.run('typeof window.Peer'), "undefined");
  await page.run('document.querySelector("#consent [value=connect]").click()');
}

async function lobby(t, quick = false) {
  const server = await serve("build/web", 0);
  t.after(() => server.close());
  const url = process.env.GAME_URL ?? `http://127.0.0.1:${server.address().port}/`;
  async function player(role) {
    const page = await open("chrome", { width: 960, height: 640 });
    t.after(() => page.close());
    await page.goto(url);
    await page.run(`document.querySelector("canvas").dispatchEvent(new Event("multiplayer"));
      document.querySelector('[data-direct="${role}"]').click()`);
    if (role !== "join") await consent(page, wait);
    await wait(page, 'document.querySelector("#lobby")?.open');
    return page;
  }
  async function wait(page, condition, timeout = 30000) {
    try {
      await t.waitFor(async () => assert.ok(await page.run(condition), condition), { timeout });
    } catch (error) {
      t.diagnostic(await page.run("document.body.innerText + document.querySelector('canvas').netState") + page.errors.join(" | "));
      throw error;
    }
  }
  if (quick) {
    const host = await player("quick");
    await wait(host, '!document.querySelector("#picks").hidden');
    return { host, player, wait };
  }
  const host = await player("host");
  let guest = await player("join");
  await wait(host, '!document.querySelector("#outgoing").hidden');
  await wait(guest, '!document.querySelector("#join-room").hidden');
  const code = await host.run('document.querySelector("#room-code").value');
  assert.match(code, /^[0-9]{6}$/);
  assert.equal(await host.run('document.querySelector("#guests").value'), "0");
  return { host, guest, code, player, wait };
}

test("private hosts can fill empty seats with CPUs", async t => {
  const { host, guest, code, wait } = await lobby(t);
  await host.run(`const guests = document.querySelector("#guests");
    guests.value = "2";
    guests.dispatchEvent(new Event("change"))`);
  await wait(host, 'document.querySelector("#players").textContent.includes("P2 CPU. P3 CPU. P4 Closed")');
  await guest.run(`document.querySelector("#incoming").value = "${code}";
    document.querySelector("#join-room").requestSubmit()`);
  await approve(host, wait);
  await wait(guest, 'document.querySelector("#players").textContent.includes("P2 Orange: You, Oni. P3 CPU")');
  assert.equal(await guest.run('document.querySelector("#capacity").hidden'), true);
  await host.run(`const cpu = document.querySelector("#cpu");
    cpu.value = "Impossible";
    cpu.dispatchEvent(new Event("change"))`);
  await wait(guest, 'document.querySelector("#players").textContent.includes("CPU difficulty: Impossible")');
  await host.shot("build/private-cpu.png");
  await guest.run('document.querySelector("[value=lock]").click()');
  await host.run('document.querySelector("[value=lock]").click()');
  for (const page of [host, guest]) {
    await wait(page, 'document.querySelector("canvas").netState?.startsWith("arena,")');
  }
  // The host chooses a team deathmatch: both people against the bots.
  for (const key of ["KeyT", "Enter", "ArrowDown", "ArrowDown", "Enter", "Escape", "Enter"]) {
    await host.key(key, true);
    await host.key(key, false);
    await new Promise(done => setTimeout(done, 250));
    if (key === "ArrowDown") await guest.shot("build/online-teams.png");
  }
  const seen = `(async () => { const seen = {};
    for (let i = 0; i < 300; i++) {
      const [tick, sum] = document.querySelector("canvas").netState.split(",");
      seen[tick] = sum;
      await new Promise(done => setTimeout(done, 15));
    }
    return seen; })()`;
  for (const page of [host, guest]) await wait(page, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 200');
  const [ours, theirs] = await Promise.all([host.run(seen), guest.run(seen)]);
  const both = Object.keys(ours).filter(tick => tick in theirs);
  assert.ok(both.length > 30, "ticks in common: " + both.length);
  for (const tick of both) assert.equal(ours[tick], theirs[tick], "tick " + tick);
  await guest.shot("build/online-deathmatch.png");
});

test("Quick Play pairs strangers without exposing private invites", async t => {
  const { host, player, wait } = await lobby(t, true);
  const guest = await player("quick");
  await wait(guest, '!document.querySelector("#picks").hidden');
  await wait(host, '!!document.querySelector("#kicks button")');
  for (const page of [host, guest]) {
    assert.ok(await page.run('["#outgoing", "#invite", "#join-room"].every(id => document.querySelector(id).hidden)'));
  }
  await host.shot("build/quick.png");
});

test("Quick Play promotes a guest and reconnects the lobby after the host leaves", async t => {
  const { host, player, wait } = await lobby(t, true);
  const first = await player("quick");
  const grid = 'document.querySelector("#players").textContent';
  await wait(first, grid + '.includes("P2 Orange: You")');
  await first.run('document.querySelector("[value=fighter]").click()');
  await wait(first, grid + '.includes("You, Kitsune")');
  const second = await player("quick");
  await wait(second, grid + '.includes("P3 Green: You")');
  for (const page of [first, second]) {
    await page.run('document.querySelector("#player-name").value = "Rain"; document.querySelector("#share-name").requestSubmit()');
  }
  await wait(host, 'document.querySelectorAll("#guest-names bdi").length === 2');
  const lock = 'document.querySelector("[value=lock]").click()';
  async function arenaAndBack(owner, ...others) {
    const pages = [owner, ...others];
    for (const page of pages) await page.run(lock);
    for (const page of pages) await wait(page, 'document.querySelector("canvas").netState?.startsWith("arena,")');
    await owner.key("Escape", true);
    for (const page of pages) await wait(page, 'document.querySelector("#lobby").open && !document.querySelector("#picks").hidden');
    await owner.key("Escape", false);
  }
  await arenaAndBack(host, first, second);
  await second.run(lock);
  await wait(first, grid + '.includes("Oni, ready")');
  await host.goto("about:blank");
  await wait(first, grid + '.includes("Connected") && !' + grid + '.startsWith("P1 Blue")');
  const [owner, guest] = await first.run(grid + '.includes("You (Host)")') ? [first, second] : [second, first];
  await wait(owner, '!!document.querySelector("#kicks button")');
  await wait(owner, 'document.querySelector("#guest-names bdi")?.textContent === "Rain"');
  await wait(guest, grid + '.includes("Connected (Host)") && !' + grid + '.startsWith("P1 Blue")');
  assert.ok(await first.run(grid + '.includes("Orange: You") && ' + grid + '.includes("Kitsune")'));
  assert.ok(await second.run(grid + '.includes("Green: You") && ' + grid + '.includes("Oni")'));
  assert.ok(await owner.run('document.querySelector("#notice").textContent.startsWith("0/2")'));
  await owner.shot("build/migrated.png");
  await arenaAndBack(owner, guest);
  await owner.run('document.querySelector("#kicks button").click()');
  await wait(guest, 'document.querySelector("#lobby.offline")?.open');
  await wait(owner, '!document.querySelector("#kicks button")');
  const next = await player("quick");
  await wait(next, grid + '.includes("Connected (Host)")');
  await arenaAndBack(owner, next);
  await owner.goto("about:blank");
  await wait(next, grid + '.includes("You (Host)")');
  await wait(next, grid + '.includes("CPU Medium")');
});

test("Quick Play starts against bots, and a newcomer replaces them after the round", async t => {
  const { host, player, wait } = await lobby(t, true);
  const grid = 'document.querySelector("#players").textContent';
  await wait(host, grid + '.includes("P2 CPU Medium. P3 Open")');
  const press = async key => { await host.key(key, true); await host.key(key, false); };
  await host.run('document.querySelector("#bots [data-by=\\"1\\"]").click()');
  await wait(host, grid + '.includes("P3 CPU Medium. P4 Open")');
  await host.run('document.querySelector("#bots button:nth-child(3)").click()');
  await wait(host, grid + '.includes("P2 CPU Hard. P3 CPU Medium")');
  await host.shot("build/bots.png");
  await host.run('document.querySelector("[value=lock]").click()');
  await wait(host, 'document.querySelector("canvas").netState?.startsWith("arena,")');
  // From the surprise to Skybridge: in some arenas nobody dies from a fall.
  for (const key of ["ArrowUp", "ArrowLeft", "ArrowLeft", "ArrowLeft"]) {
    await press(key);
    await new Promise(done => setTimeout(done, 250));
  }
  assert.match(await host.run('document.querySelector("canvas").netState'), /^arena,1,/);
  await press("Enter");
  await wait(host, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 150');
  const guest = await player("quick");
  await wait(guest, 'document.querySelector("#notice").textContent.includes("Joining next round")');
  await host.shot("build/joining.png");
  // The host walks into a pit, and still holds the button, which skips the fight between the bots.
  await host.key("KeyD", true);
  // The two bots may take a while to finish their fight.
  await wait(guest, '!document.querySelector("#lobby").open && Number(document.querySelector("canvas").netState?.split(",")[0]) >= 60', 80000);
  await wait(host, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 60');
  await host.key("KeyD", false);
  for (const page of [host, guest]) assert.ok(!(await page.run(grid)).includes("CPU"));
  await host.shot("build/people.png");
  await press("Escape");
  await new Promise(done => setTimeout(done, 500));
  await host.shot("build/pause.png");
  // The last line of the pause goes back to the lobby, where the host can add bots and kick.
  await press("ArrowUp");
  await new Promise(done => setTimeout(done, 200));
  await press("Enter");
  for (const page of [host, guest]) await wait(page, 'document.querySelector("#lobby").open && !document.querySelector("#picks").hidden');
  assert.ok(await host.run('!!document.querySelector("#kicks button")'));
  assert.ok(await guest.run('document.querySelector("#bots").hidden'));
  await host.run('document.querySelector("#bots [data-by=\\"1\\"]").click()');
  await wait(guest, grid + '.includes("P3 CPU Medium")');
});

test("Quick Play survives host loss during a fight and a second migration", async t => {
  const { host, player, wait } = await lobby(t, true);
  await host.run(`const guests = document.querySelector("#guests");
    guests.value = "2";
    guests.dispatchEvent(new Event("change"))`);
  const first = await player("quick");
  await wait(first, '!document.querySelector("#picks").hidden');
  const second = await player("quick");
  await wait(second, 'document.querySelector("#players").textContent.includes("P3 Green: You")');
  const lock = 'document.querySelector("[value=lock]").click()';
  const state = 'document.querySelector("canvas").netState';
  for (const page of [first, second, host]) await page.run(lock);
  await wait(host, state + '?.startsWith("arena,")');
  await host.key("Enter", true);
  await host.key("Enter", false);
  const tick = 'Number(' + state + '?.split(",")[0])';
  await wait(second, tick + " >= 60");
  await host.send("Page.navigate", { url: "about:blank" });
  for (const page of [first, second]) {
    await wait(page, '!document.querySelector("#lobby").open && ' + tick + " >= 240");
  }
  await second.shot("build/mid-match.png");
  await first.send("Page.navigate", { url: "about:blank" });
  await wait(second, tick + " >= 360");
  for (const code of ["Escape", "ArrowUp", "Enter"]) {
    await second.key(code, true);
    await second.key(code, false);
    await second.sleep(100);
  }
  // The last line of the pause goes back to the lobby.
  await wait(second, 'document.querySelector("#lobby").open && document.querySelector("#players").textContent.includes("P1 Green: You (Host), Oni. P2 CPU")');
  await second.run(lock);
  await wait(second, state + '?.startsWith("arena,")');
});

test("Quick Play keeps the arena open after a guest drops and fills the vacancy next match", async t => {
  const { host, player, wait } = await lobby(t, true);
  const guest = await player("quick");
  const lock = 'document.querySelector("[value=lock]").click()';
  const arena = 'document.querySelector("canvas").netState?.startsWith("arena,")';
  await wait(guest, '!document.querySelector("#picks").hidden');
  await guest.run(lock);
  await host.run(lock);
  await wait(guest, arena);
  await host.run('document.querySelector("canvas").traffic = { down: 0, up: 0, received: 0, sent: 0 }');
  await guest.send("Page.navigate", { url: "about:blank" });
  await wait(host, 'document.querySelector("canvas").traffic?.received >= 30');
  await host.key("Escape", true);
  await host.key("Escape", false);
  await wait(host, 'document.querySelector("#players").textContent.includes("P2 CPU")');
  await host.shot("build/drop.png");
  await host.run(lock);
  await wait(host, arena);
});

test("a direct invite link joins without typing a code", async t => {
  const { host, guest, code, wait } = await lobby(t);
  const link = await host.run('document.querySelector("#invite input").value');
  assert.match(new URL(link).hash, new RegExp("^#direct-join=" + code + "-[a-f0-9]{32}$"));
  await host.shot("build/invite.png");
  await guest.goto("about:blank");
  await guest.goto(link);
  await consent(guest, wait);
  await wait(guest, '!document.querySelector("#picks").hidden');
  await wait(host, '!!document.querySelector("#kicks button")');
  assert.ok(await host.run('document.querySelector("#share-name").hidden'));
  await guest.run('document.querySelector("#lobby summary").click()');
  await wait(guest, 'document.querySelector("#share-name button").getClientRects().length');
  await guest.run('document.querySelector("#player-name").value = "<Kai>"; document.querySelector("#share-name button").click()');
  for (const page of [host, guest]) {
    await wait(page, 'document.querySelector("#guest-names bdi")?.textContent === "<Kai>"');
    assert.ok(await page.run('document.querySelector("#players").textContent.includes("<Kai>")'));
  }
  await guest.run('document.querySelector("#lobby summary").click()');
  await wait(guest, 'document.querySelector("#share-name button").getClientRects().length');
  await guest.run('document.querySelector("#player-name").value = ""; document.querySelector("#share-name button").click()');
  for (const page of [host, guest]) await wait(page, '!document.querySelector("#guest-names bdi, #fighter-names bdi")');
  assert.equal(await guest.run('localStorage.getItem("delta-blade-2701.player-name")'), null);
});

test("direct rooms reject a different build before seating the guest", async t => {
  const { host, guest, code, wait } = await lobby(t);
  await guest.run(`
    const connect = Peer.prototype.connect;
    Peer.prototype.connect = function(id, options) {
      Peer.prototype.connect = connect;
      return connect.call(this, id, { ...options, metadata: "old-build" });
    };
    document.querySelector("#incoming").value = "${code}";
    document.querySelector("#join-room").requestSubmit()`);
  await wait(host, 'document.querySelector("#progress").textContent.includes("Refresh") || !!document.querySelector("#kicks button")');
  assert.equal(await host.run('!document.querySelector("#kicks button")'), true);
  await wait(guest, 'document.querySelector("#progress").textContent.includes("Refresh")');
  await guest.shot("build/version.png");
  await guest.run('document.querySelector("#join-room").requestSubmit()');
  await approve(host, wait);
  await wait(host, '!!document.querySelector("#kicks button")');
  await wait(guest, '!document.querySelector("#picks").hidden');
});

test("Quick Play keeps both fighters through arena handoff and adds a CPU next match", async t => {
  const { host, player, wait } = await lobby(t, true);
  const guest = await player("quick");
  await wait(guest, '!document.querySelector("#picks").hidden');
  for (const page of [guest, host]) await page.run('document.querySelector("[value=lock]").click()');
  const state = 'document.querySelector("canvas").netState';
  await wait(guest, state + ' === "arena,7,01,11"');
  await host.run('dispatchEvent(new Event("pagehide"))');
  await guest.run('document.querySelector("canvas").traffic = { down: 0, up: 0, received: 0, sent: 0 }');
  await wait(guest, 'document.querySelector("canvas").traffic.received >= 30');
  assert.equal(await guest.run(state), "arena,7,01,11");
  await guest.key("Escape", true);
  await guest.key("Escape", false);
  await wait(guest, 'document.querySelector("#players").textContent.includes("You (Host), Oni. P2 CPU") && !document.querySelector("#picks").hidden');
});

test("a guest hears that the host paused and then left, and can go on", async t => {
  const { host, player, wait } = await lobby(t, true);
  const guest = await player("quick");
  await wait(guest, '!document.querySelector("#picks").hidden');
  for (const page of [guest, host]) await page.run('document.querySelector("[value=lock]").click()');
  const state = 'document.querySelector("canvas").netState', news = 'document.querySelector("#news").textContent';
  await wait(guest, state + '?.startsWith("arena,")');
  const press = async (page, key) => { await page.key(key, true); await new Promise(done => setTimeout(done, 100)); await page.key(key, false); };
  await press(host, "Enter");
  await wait(guest, 'Number(' + state + '?.split(",")[0]) >= 200');
  await press(host, "Escape");
  await wait(guest, news + '.includes("host paused") && !document.querySelector("#leave").hidden');
  await guest.shot("build/host-paused.png");
  await host.run('dispatchEvent(new Event("pagehide"))');
  await wait(guest, news + '.includes("You are the host now") && document.querySelector("#leave").hidden');
  await guest.shot("build/host-left.png");
  const before = Number((await guest.run(state)).split(",")[0]);
  await press(guest, "Enter");
  await wait(guest, 'Number(' + state + '?.split(",")[0]) > ' + (before + 60));
});

test("direct lobby host departure keeps the guest pick and opens a new invite", async t => {
  const { host, guest, code, wait, player } = await lobby(t);
  await guest.run('document.querySelector("#incoming").value = "' + code + '"; document.querySelector("#join-room").requestSubmit()');
  await approve(host, wait);
  await wait(guest, '!document.querySelector("#picks").hidden');
  await host.run('dispatchEvent(new Event("pagehide"))');
  await wait(guest, 'document.querySelector("#players").textContent.includes("P1 Orange: You (Host)")');
  await wait(guest, '!document.querySelector("#outgoing").hidden');
  const next = await guest.run('document.querySelector("#room-code").value');
  assert.match(next, /^[0-9]{6}$/);
  const friend = await player("join");
  await wait(friend, '!document.querySelector("#join-room").hidden');
  await friend.run('document.querySelector("#incoming").value = "' + next + '"; document.querySelector("#join-room").requestSubmit()');
  await approve(guest, wait);
  await wait(guest, '!!document.querySelector("#kicks button")');
});

test("direct host departure keeps both guests playing through a second handoff", async t => {
  const { host, player, guest, code, wait } = await lobby(t);
  const other = await player("join");
  const state = 'document.querySelector("canvas").netState';
  for (const page of [guest, other]) {
    await wait(page, '!document.querySelector("#join-room").hidden');
    await page.run('document.querySelector("#incoming").value = "' + code + '"; document.querySelector("#join-room").requestSubmit()');
    await approve(host, wait);
    await wait(page, '!document.querySelector("#picks").hidden');
    await page.run('document.querySelector("[value=lock]").click()');
  }
  await wait(host, 'document.querySelector("#notice").textContent.startsWith("2/3")');
  await host.run('document.querySelector("[value=lock]").click()');
  for (const page of [guest, other]) await wait(page, state + '?.startsWith("arena,")');
  await host.run('dispatchEvent(new Event("pagehide"))');
  for (const page of [guest, other]) await wait(page, state + ' === "arena,7,11,21"');
  for (const page of [guest, other]) {
    await page.key("Enter", true);
    await page.key("Enter", false);
  }
  for (const page of [guest, other]) await wait(page, 'Number(' + state + '?.split(",")[0]) >= 60');
  await guest.run('dispatchEvent(new Event("pagehide"))');
  await wait(other, 'Number(' + state + '?.split(",")[0]) >= 240');
  assert.equal(await other.run('document.querySelector("#lobby").open'), false);
});

test("direct guests join by six-digit code with approval and receive confirmed frames on a static site", async t => {
  const { host, code, wait, guest } = await lobby(t);
  await host.run('document.querySelector("#room-code").select()');
  await press(host, "KeyW");
  await wait(host, 'document.querySelector("#players").textContent.includes("You (Host), Kitsune")');
  await press(host, "KeyS");
  await wait(host, 'document.querySelector("#players").textContent.includes("You (Host), Kage")');
  const submit = 'document.querySelector("#join-room").requestSubmit()';
  await guest.run('document.querySelector("#incoming").value = "12345";' + submit);
  assert.equal(await guest.run('document.querySelector("#incoming").validity.valid'), false);
  await guest.run(`document.querySelector("#player-name").value = "Alex"; document.querySelector("#incoming").value = "${code}"; ${submit}`);
  await approve(host, wait);
  const kick = 'document.querySelector("#kicks button")';
  await wait(host, '!!document.querySelector("#kicks button")');
  await wait(guest, '!document.querySelector("#picks").hidden');
  assert.equal(await guest.run(kick), null);
  assert.equal(await host.run(kick + ".textContent"), "Kick P2");
  await guest.run('document.querySelector("#lobby summary").click()');
  await wait(guest, 'document.querySelector("#share-name button").getClientRects().length');
  assert.ok(await guest.run('document.querySelector("#lobby .back").getBoundingClientRect().bottom <= document.querySelector("#lobby").getBoundingClientRect().bottom'));
  await guest.shot("build/edit-name.png");
  await guest.run('document.querySelector("#player-name").value = "  Sky  "; document.querySelector("#share-name").requestSubmit()');
  for (const page of [host, guest]) await wait(page, 'document.querySelector("#guest-names bdi")?.textContent === "Sky"');
  await host.shot("build/direct.png");
  await host.run(kick + ".click()");
  await wait(guest, 'document.querySelector("#lobby.offline")?.open');
  await wait(host, '!document.querySelector("#kicks button")');
  await guest.run('document.querySelector("#rejoin").click()');
  await wait(guest, '!document.querySelector("#join-room").hidden');
  assert.equal(await guest.run('document.querySelector("#player-name").value'), "Sky");
  await guest.run(`document.querySelector("#incoming").value = "${code}"; ${submit}`);
  await wait(host, 'document.querySelector("#approval bdi").textContent === "Sky"');
  await approve(host, wait);
  await wait(host, '!!document.querySelector("#kicks button")');
  await wait(guest, '!document.querySelector("#picks").hidden');
  async function press(page, key) {
    await page.key(key, true);
    await page.key(key, false);
  }
  const both = prefix => Promise.all([host, guest].map(page =>
    wait(page, `document.querySelector("canvas").netState?.startsWith("${prefix}")`)));

  await press(guest, "KeyK");
  await wait(host, 'document.querySelector("#notice").textContent.startsWith("1/2")');
  await press(host, "Enter");
  await both("arena,");
  await press(host, "Enter");
  for (const page of [guest, host]) {
    await wait(page, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 60');
    assert.equal(await page.run('document.querySelector("#lobby").open'), false);
  }
  const tag = 'document.querySelector("#fighter-names .fighter:not([hidden])")';
  const score = 'document.querySelector("#fighter-names .score:not([hidden])")';
  for (const page of [host, guest]) {
    await wait(page, tag + '?.textContent === "Sky"');
    assert.equal(await page.run(score + "?.textContent"), "Sky");
    assert.equal(await page.run('document.querySelectorAll("#fighter-names .fighter").length'), 1);
  }
  await host.shot("build/match-name.png");
  const start = await guest.run(tag + ".getBoundingClientRect().x");
  const direction = start < await guest.run("innerWidth / 2") ? "ArrowRight" : "ArrowLeft";
  await guest.key(direction, true);
  await wait(guest, `Math.abs(${tag}?.getBoundingClientRect().x - ${start}) > 10`);
  await guest.key(direction, false);
  await guest.run('dispatchEvent(new Event("pagehide"))');
  await wait(host, "!" + tag);
  assert.ok(await host.run("!" + score));
  await wait(host, 'Number(document.querySelector("canvas").netState?.split(",")[0]) >= 240');
  assert.equal(await host.run('document.querySelector("#lobby").open'), false);
});

test("external Quick Play links wait for consent and cancel without signaling", async t => {
  const server = await serve("build/web", 0);
  t.after(() => server.close());
  const page = await open("chrome", { width: 960, height: 640 });
  t.after(() => page.close());
  await page.goto(`http://127.0.0.1:${server.address().port}/#direct-quick`);
  assert.ok(await page.run('document.querySelector("#consent").open'));
  assert.equal(await page.run("typeof window.Peer"), "undefined");
  await page.shot("build/consent.png");
  await page.run('document.querySelector("#consent .back").click()');
  await t.waitFor(async () => assert.ok(await page.run('!location.hash && !!window.game && !document.querySelector("#consent").open')));
  assert.equal(await page.run("typeof window.Peer"), "undefined");
});

test("the join form remembers a name across reloads until cleared", async t => {
  const server = await serve("build/web", 0);
  t.after(() => server.close());
  const page = await open("chrome");
  t.after(() => page.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  const field = 'document.querySelector("#player-name")';
  await page.goto(url + "#direct-join");
  for (const [visit, name] of ["  Alex  ", "Kai", ""].entries()) {
    await page.run(`${field}.value = "${name}"; ${field}.dispatchEvent(new Event("input"))`);
    await page.goto(url + "?" + visit + "#direct-join");
    assert.equal(await page.run(field + ".value"), name.trim());
  }
});

test("guests with the same name can join separate seats", async t => {
  const { host, guest, player, code, wait } = await lobby(t);
  const other = await player("join");
  for (const page of [guest, other]) {
    await wait(page, '!document.querySelector("#join-room").hidden');
    await page.run(`document.querySelector("#player-name").value = "Alex";
      document.querySelector("#incoming").value = "${code}";
      document.querySelector("#join-room").requestSubmit()`);
    await wait(host, '!document.querySelector("#approval").hidden');
    assert.equal(await host.run('document.querySelector("#approval [role=status]").textContent'), "Alex wants to join");
    await approve(host, wait);
    await wait(page, '!document.querySelector("#picks").hidden');
  }
  await wait(host, 'document.querySelectorAll("#kicks button").length === 2');
  for (const page of [host, guest, other]) {
    await wait(page, 'document.querySelectorAll("#guest-names bdi").length === 2');
    assert.deepEqual(await page.run('Array.from(document.querySelectorAll("#guest-names bdi"), e => e.textContent)'), ["Alex", "Alex"]);
    assert.equal(await page.run('document.querySelector("#share-name").hidden'), page === host);
  }
  await guest.shot("build/guest-names.png");
  await host.shot("build/lobby-names.png");
  await host.run('dispatchEvent(new Event("pagehide"))');
  await wait(guest, 'document.querySelector("#players").textContent.includes("You (Host)")');
  await wait(guest, 'document.querySelectorAll("#guest-names bdi").length === 1');
  assert.ok(await guest.run('document.querySelector("#share-name").hidden'));
});

test("declining a code and closing a private room revoke pending access", async t => {
  const { host, guest, code, wait } = await lobby(t);
  const submit = `document.querySelector("#incoming").value = "${code}";
    document.querySelector("#join-room").requestSubmit()`;
  const invite = 'document.querySelector("#invite input").value';
  const first = await host.run(invite);
  await guest.run('document.querySelector("#player-name").value = "  PlayerA  ";' + submit);
  await wait(host, '!document.querySelector("#approval").hidden');
  const request = 'document.querySelector("#approval [role=status]").textContent';
  assert.equal(await host.run(request), "PlayerA wants to join");
  await host.shot("build/named-request.png");
  await host.run('document.querySelector("#approval [value=deny]").click()');
  await wait(guest, '!document.querySelector("#join-room").hidden');
  await guest.run('document.querySelector("#player-name").value = "   ";' + submit);
  await wait(host, '!document.querySelector("#approval").hidden');
  assert.equal(await host.run(request), "Someone wants to join");
  await host.run('document.querySelector("#access").click()');
  await wait(guest, '!document.querySelector("#join-room").hidden');
  assert.ok(await host.run('document.querySelector("#invite").hidden && !document.querySelector("#kicks button")'));
  await host.run('document.querySelector("#access").click()');
  assert.notEqual(await host.run(invite), first);
});

test("campaign lobby simplifies invites and preserves manual copy after reopening", async t => {
  const server = await serve("build/web", 0);
  t.after(() => server.close());
  const page = await open("chrome");
  t.after(() => page.close());
  await page.goto(`http://127.0.0.1:${server.address().port}/#direct-campaign`);
  await page.run(`
    Object.defineProperty(window, "Peer", { set() {}, get: () => class {
      open = true;
      on(event, callback) { if (event === "open") queueMicrotask(callback); }
      destroy() {}
    }});
    document.querySelector("#consent [value=connect]").click();
  `);
  await t.waitFor(async () => assert.ok(await page.run('!document.querySelector("#picks").hidden')), { timeout: 10000 });
  const before = await page.run('document.querySelector("#players").textContent');
  await page.key("KeyW", true);
  await page.key("KeyW", false);
  await t.waitFor(async () => assert.notEqual(await page.run('document.querySelector("#players").textContent'), before));
  await page.run('document.querySelector("#lobby summary").focus()');
  await page.key("Space", true);
  await page.key("Space", false);
  assert.ok(await page.run('document.querySelector("#lobby details").open'));
  await page.key("Escape", true);
  await page.key("Escape", false);
  assert.ok(await page.run('document.querySelector("#lobby").open && !document.querySelector("#lobby details").open'));
  for (const [width, height] of [[480, 800], [481, 800], [390, 844], [844, 390], [320, 640]]) {
    await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    assert.ok(await page.run('document.querySelector("#outgoing button").offsetTop === document.querySelector("#invite button").offsetTop'));
  }
  await page.run(`
    const field = document.querySelector("#invite input");
    const copyLink = document.querySelector("#invite button");
    const first = field.value;
    navigator.clipboard.writeText = async text => { window.copied = text; };
    copyLink.click();
  `);
  assert.ok(await page.run("copied === first && !field.getClientRects().length"));
  await page.run('document.querySelector("#lobby summary").click()');
  assert.ok(await page.run('document.querySelector("#access").getClientRects().length'));
  await page.run('document.querySelector("#access").click()');
  assert.ok(await page.run('document.querySelector("#invite").hidden'));
  await page.run('document.querySelector("#lobby summary").click(); document.querySelector("#access").click()');
  assert.ok(await page.run('field.value !== first && copyLink.textContent === "Copy link"'));
  await page.run('navigator.clipboard.writeText = () => Promise.reject(); copyLink.click()');
  assert.ok(await page.run("document.activeElement === field && field.selectionEnd === field.value.length"));
  await page.run(`
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    navigator.getGamepads = () => [pad];
    pad.buttons[1].pressed = true;
  `);
  await t.waitFor(async () => assert.ok(await page.run('document.activeElement.matches("#lobby .back")')));
});
