// Drives a real Chrome or Edge without a window, for the tests: keys, pictures and console errors.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const PLACES = {
  chrome: [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
  edge: ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"],
};
export const find = (name) => PLACES[name].find((path) => path && existsSync(path));

const KEYS = { Enter: ["Enter", 13], Escape: ["Escape", 27], Space: [" ", 32], ArrowLeft: ["ArrowLeft", 37], ArrowUp: ["ArrowUp", 38], ArrowRight: ["ArrowRight", 39], ArrowDown: ["ArrowDown", 40], Backspace: ["Backspace", 8] };

export async function open(name, { width = 1280, height = 720 } = {}) {
  const executable = find(name);
  if (!executable) throw new Error(`Cannot find ${name} browser executable`);
  const profile = mkdtempSync(join(tmpdir(), "delta-blade-"));
  // Hosted Linux runners have no GPU. Enable software WebGL only for these isolated game tests.
  const graphics = process.env.GITHUB_ACTIONS && process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [];
  const child = spawn(executable, ["--headless=new", ...graphics, "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--mute-audio", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `--window-size=${width},${height}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const kill = () => child.kill();
  process.on("exit", kill);
  child.once("exit", () => process.off("exit", kill));
  const address = await new Promise((done, fail) => {
    let text = "";
    child.stderr.on("data", (d) => { text += d; const m = text.match(/DevTools listening on (ws:\S+)/); if (m) done(m[1]); });
    child.on("exit", () => fail(new Error(`${name} stopped: ${text.slice(-400)}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  const waiting = new Map(), errors = [], loads = [];
  let last = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const [done, fail] = waiting.get(m.id); waiting.delete(m.id); m.error ? fail(new Error(m.error.message)) : done(m.result); return; }
    if (m.method === "Page.loadEventFired") loads.splice(0).forEach((f) => f());
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
  };
  const raw = (method, params = {}, more = {}) => new Promise((done, fail) => { waiting.set(++last, [done, fail]); socket.send(JSON.stringify({ id: last, method, params, ...more })); });
  const { targetId } = await raw("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => raw(method, params, { sessionId });
  for (const part of ["Page", "Runtime", "Log"]) await send(`${part}.enable`);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  const run = async (code) => {
    const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const key = (code, down) => {
    const letter = code.replace(/^Key/, "");
    const [k, n] = KEYS[code] ?? [letter.toLowerCase(), letter.charCodeAt(0)];
    return send("Input.dispatchKeyEvent", { type: down ? "rawKeyDown" : "keyUp", key: k, code, windowsVirtualKeyCode: n });
  };
  return {
    name, errors, sleep, run, send, key,
    version: (await raw("Browser.getVersion")).product,
    goto: async (url) => {
      const loaded = new Promise((done) => loads.push(done));
      await send("Page.navigate", { url });
      await loaded;
      for (let i = 0; i < 100 && !(await run("!!window.game")); i++) await sleep(50);
    },
    shot: async (file) => writeFileSync(file, Buffer.from((await send("Page.captureScreenshot", {})).data, "base64")),
    close: async () => {
      const gone = new Promise((done) => child.on("exit", done));
      raw("Browser.close").catch(() => {});
      await Promise.race([gone, sleep(4000).then(() => child.kill())]);
      await sleep(300);
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows may still hold a file of it. */ }
    },
  };
}
