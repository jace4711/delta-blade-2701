// Run after npm run build. Seven guests start as AI and the host hands off on tick one.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { match } from "../web/match.js";
import { begin, bits, confirm, controls, seats, NEWS } from "../web/rollback.js";
import { open } from "./drive.mjs";
import { serve } from "./serve.mjs";

const args = [51, [0], [0], 7, false, 5, [], { arena: 5, goal: 10 }];
const masks = [null, 0, 0, 0, 0, 0, 0, 0];
const module = await WebAssembly.compile(readFileSync("build/web/game.wasm"));
const step = match(module, ...args);
function report(name, times) {
  const sorted = times.toSorted((a, b) => a - b);
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
  // Rounded animation timestamps alternate between 16.6 and 16.7 ms at 60 Hz.
  const delays = name.startsWith("Rendered")
    ? { skippedRefreshes: times.reduce((n, t) => n + Math.max(0, Math.round(t * 60 / 1000) - 1), 0) }
    : { overBudget: times.filter(t => t > 1000 / 60).length };
  console.log(name, { frames: times.length, mean, p95, ...delays, fps: 1000 / mean });
}
const times = [];
for (let tick = 2; tick <= 720; tick++) {
  const start = performance.now();
  const state = step(masks, 0);
  const elapsed = performance.now() - start;
  assert.equal(Number(state.split(",")[0]), tick, state);
  if (tick > 120) times.push(elapsed);
}
report("Server opening", times.slice(0, 60));
report("Server match", times);
const server = await serve("build/web", 0);
const page = await open("chrome").catch(error => { server.close(); throw error; });
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/?keep&chance=51`);
  await page.run(`(() => {
    ${[bits, seats, begin, controls, confirm].join("\n")}
    const NEWS = ${NEWS};
    game.pause(true);
    const [seed, players, picks, guests, quick, cpu, cpus, next] = ${JSON.stringify(args)};
    begin(game, seed, players, 0, false, picks, guests, quick, cpu, cpus, next);
    window.advanceAI = () => {
      confirm(game, ${JSON.stringify(masks)}, 0);
      game.frame(1 / 60);
    };
    for (let i = 0; i < 119; i++) advanceAI();
  })()`);
  console.log(page.version, await page.run(`(() => {
    const gl = game.gl;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  })()`));
  await page.shot("build/eight-ai.png");
  const samples = await page.run(`(async () => {
    const times = [];
    let previous = await new Promise(requestAnimationFrame);
    for (let i = 0; i < 600; i++) {
      advanceAI();
      const now = await new Promise(requestAnimationFrame);
      times.push(now - previous);
      previous = now;
    }
    return times;
  })()`);
  report("Rendered opening", samples.slice(0, 60));
  report("Rendered match", samples);
  assert.deepEqual(page.errors, []);
} finally {
  await page.close();
  server.close();
}
