// Plays the finished game in a real browser: every screen, two people on one keyboard, one person
// against three bots, a gamepad, and saved settings. Pictures of it all land in build/pictures.
//   npm run test:browser            in Chrome and Edge, if they are there
//   npm run test:browser -- edge    in one of them
//   npm run test:browser -- chrome --match    one duel without benchmarks
import { parseArgs } from "node:util";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { serve } from "./serve.mjs";
import { find, open } from "./drive.mjs";
import { root } from "./common.mjs";

const { values, positionals: asked } = parseArgs({ options: { match: { type: "boolean" } }, allowPositionals: true });
const folder = join(root, "build/web"), pictures = join(root, "build/pictures");
mkdirSync(pictures, { recursive: true });
const server = await serve(folder, 0);
const url = `http://127.0.0.1:${server.address().port}/?keep&chance=`;

let bad = 0;
const check = (ok, what) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad++; };

async function test(name) {
  const page = await open(name, values.match ? { width: 640, height: 360 } : undefined);
  console.log(`${name}: ${page.version}`);
  const shot = (what) => page.shot(join(pictures, `${name}-${what}.png`));
  // The game runs every frame, but only the last one is painted, which is slow without a graphics card.
  const frames = (n = 1) => page.run(`{ const g = game.gl; g.drawArraysInstanced = () => {}; for (let i = 1; i < ${n}; i++) game.frame(1 / 60); delete g.drawArraysInstanced; game.frame(1 / 60); }`);
  const tap = async (...codes) => { for (const c of codes) { await page.key(c, true); await frames(); await page.key(c, false); await frames(2); } };
  const start = async (chance) => { await page.goto(url + chance); await page.run("game.pause(true)"); await frames(5); };
  // The colour of a place in the picture, which says what screen this is.
  const color = (x, y) => page.run(`(() => { const c = document.querySelector("canvas"), g = game.gl, p = new Uint8Array(4), s = c.width / 1280; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(Math.floor(${x} * s), c.height - 1 - Math.floor(${y} * s), 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return [...p].slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join(""); })()`);
  // The picture gets darker towards its corners, as `game/pen.blood` does it.
  const near = async (x, y, want) => {
    const got = await color(x, y), dark = 0.975 * (1 - 0.5 * ((x / 1280 - 0.5) ** 2 + (y / 720 - 0.5) ** 2));
    return [0, 2, 4].every((k) => Math.abs(parseInt(got.slice(k, k + 2), 16) - parseInt(want.slice(k, k + 2), 16) * dark) < 14);
  };
  const EDGE = "8a2444";
  const result = async () => (await near(900, 125, EDGE)) && (await near(900, 392, EDGE));
  const paused = async () => (await near(640, 171, EDGE)) && (await near(640, 548, EDGE));

  await start(values.match ? 31 : 11);
  await tap("Space"); await frames(60); await shot("duel-countdown");
  await match(page, frames, result, [["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyG"]], shot, "duel");
  check(await result(), "Space starts a duel against a bot that runs to completion");
  await shot("duel-result");

  if (values.match) {
    check(page.errors.length === 0, `no browser errors ${page.errors.join(" | ")}`);
    await page.close();
    return;
  }

  // Every screen.
  await start(7);
  await frames(240); await shot("title");
  await tap("ArrowDown", "ArrowDown", "ArrowDown", "Enter"); await frames(40); await shot("how-to-play"); await tap("Escape");
  await tap("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "Enter"); await shot("settings");

  await tap("ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "Enter", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown");
  // Another volume, no shaking, no flashes, and three rounds; then another key.
  await tap("ArrowLeft", "ArrowDown", "ArrowDown", "Enter", "ArrowDown", "Enter", "ArrowDown", "ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowDown", "Enter", "ArrowUp", "Enter");
  await shot("controls");
  await tap("ArrowUp", "ArrowUp", "Enter", "KeyF"); await shot("controls-key-taken");
  await tap("KeyH"); await frames(2); await shot("controls-changed");
  const saved = await page.run("Object.entries(localStorage).map(String).join()");
  await page.goto(url + 7); await page.run("game.pause(true)"); await frames(3);
  await tap("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "Enter"); await shot("settings-after-reload");
  check(await page.run("document.querySelector('#stats').hidden"), "HUD stays clear of menus");
  check(/4,9,10,0,0,3/.test(saved), "settings are saved");
  check((await near(712, 208, "ffffff")) && (await near(712, 252, "ffffff")), "settings are still there after loading the page again");
  check(await near(744, 384, "ffffff"), "performance HUD toggle survives reload");
  await page.run("localStorage.clear()");

  // Two people on one keyboard play a whole match. Both press things like people who are in a hurry.
  await start(21);
  await tap("Enter", "KeyK"); await shot("join-two-players");
  await tap("Enter"); await shot("arenas"); await tap("ArrowRight", "Enter");
  await frames(60); await shot("countdown");
  await match(page, frames, result, [["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyG"], ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyK", "KeyL"]], shot, "two-players");
  check(await result(), "two people on one keyboard finish a match");
  await frames(60); await shot("match-result");
  await tap("Enter"); await frames(50); check(!(await result()), "a rematch starts"); await tap("Escape"); await shot("pause");
  await tap("Escape"); await frames(20); check(!(await paused()), "escape goes back to the fight");
  await page.run('dispatchEvent(new Event("blur"))'); await frames(3); check(await paused(), "the game pauses when the window loses the focus");
  await tap("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "Enter");

  // One person against three bots, once in each arena.
  for (let arena = 0; arena < 5; arena++) {
    await start(31 + arena);
    await tap("Enter", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown", "ArrowDown", "ArrowDown", "Enter");
    for (let i = 0; i <= arena; i++) await tap("ArrowRight");
    await tap("Enter"); await frames(110);
    await match(page, frames, result, [["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyG"]], shot, `three-bots-arena-${arena + 1}`);
    check(await result(), `one person and three bots finish a match in arena ${arena + 1}`);
  }

  // One person against seven bots in each big arena, and in a small one, which is allowed too.
  const eight = async (chance) => { await start(chance); await tap("Enter"); for (let i = 0; i < 6; i++) await tap("ArrowRight", ...(i ? ["ArrowDown"] : [])); await tap("ArrowRight", "ArrowDown"); };
  for (const arena of [6, 7, 8, 9, 1]) {
    await eight(60 + arena); if (arena === 6) await shot("join-eight");
    await tap("Enter"); if (arena === 6) await shot("arenas-eight");
    for (let i = 1; i <= arena; i++) await tap("ArrowRight");
    await tap("Enter"); await frames(110);
    await match(page, frames, result, [["KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyG"]], shot, `seven-bots-arena-${arena}`);
    check(await result(), `one person and seven bots finish a match in arena ${arena}`);
    if (arena === 6) { await frames(60); await shot("match-result-eight"); }
  }

  // A pretended gamepad, as the browser would show a real one.
  await start(41);
  await page.run(`window.pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.pad, null, null, null];`);
  const pad = async (b) => { await page.run(`pad.buttons[${b}].pressed = true; new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)))`); await frames(2); await page.run(`pad.buttons[${b}].pressed = false; new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)))`); await frames(2); };
  await pad(0); await shot("join-gamepad"); await pad(9); await pad(0); await frames(130);
  await page.run("pad.axes[0] = 1; new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)))"); await frames(20); await shot("fight-gamepad");
  await pad(9); check(await paused(), "a gamepad (pretended) goes through the menus, fights and pauses");
  await shot("pause-gamepad");

  // The real speed, with eight robots in a big arena, in real time.
  await eight(51);
  await tap("Enter", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "Enter");
  await frames(130);
  const work = await page.run(`(() => { const t = []; for (let i = 0; i < 600; i++) { const a = performance.now(); game.frame(1 / 60); game.gl.readPixels(0, 0, 1, 1, game.gl.RGBA, game.gl.UNSIGNED_BYTE, new Uint8Array(4)); t.push(performance.now() - a); } t.sort((a, b) => a - b); return [t[300], t[594], t[599]]; })()`);
  console.log(`  a picture with eight robots takes ${work.map((v) => v.toFixed(2)).join(" / ")} ms (middle, 99 %, slowest); 16.7 ms are allowed`);
  await page.run("game.pause(false)");
  const rate = await page.run("new Promise((done) => { let n = 0; const from = performance.now(); const look = (now) => { n++; if (now - from > 5000) done(n / (now - from) * 1000); else requestAnimationFrame(look); }; requestAnimationFrame(look); })");
  console.log(`  ${rate.toFixed(1)} pictures a second in real time`);
  check(work[1] < 8 && rate > 58, "fast enough for 60 pictures a second");
  check(page.errors.length === 0, `no errors in the console${page.errors.length ? `: ${page.errors.join(" | ")}` : ""}`);
  await page.close();
}

/// Presses keys by chance until the match is over, or for at most fifteen minutes of play.
async function match(page, frames, result, people, shot, name) {
  let seed = 9;
  const luck = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const down = new Set();
  const set = async (code, on) => { if (on !== down.has(code)) { on ? down.add(code) : down.delete(code); await page.key(code, on); } };
  for (let turn = 0; turn < 5400; turn++) {
    for (const [left, right, up, low, attack, toss] of people) {
      const way = luck();
      await set(left, way < 0.4); await set(right, way > 0.6);
      await set(up, luck() < 0.35); await set(low, luck() < 0.12);
      await set(attack, luck() < 0.5); await set(toss, luck() < 0.08);
    }
    await frames(10);
    if (turn === 24) await shot(name);
    if (turn % 6 === 0 && await result()) break;
  }
  for (const code of [...down]) await set(code, false);
}

const browsers = asked.length ? asked : ["chrome", "edge"].filter(find);
if (!browsers.length) throw new Error("Chrome or Edge is required");
for (const name of browsers) {
  if (!find(name)) throw new Error(`Browser unavailable: ${name}`);
  await test(name);
}
server.close();
console.log(bad ? `${bad} checks failed` : "Everything works. Pictures: build/pictures");
process.exit(bad ? 1 : 0);
