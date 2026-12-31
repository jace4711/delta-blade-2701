import { begin, bits, confirm } from "../web/rollback.js";

// Use Playlet's existing WASM entry point and the same confirmed frames as both clients.
// Button 254 skips drawing and sound. The only output is the net-state save.
export function match(module, seed, players) {
  const w = new WebAssembly.Instance(module).exports;
  w.__wasm_call_ctors?.();
  const capacity = 4096;
  const ptr = w.blood_alloc(capacity, 16) >>> 0;
  new Uint32Array(w.memory.buffer, ptr, 2).set([0, 1]);
  const handle = w.playlet(0, 0n, ptr, 8, ptr, 0);
  const words = [];
  const game = {
    tell(...pulse) { words.push(...pulse); },
    frame(dt) {
      bits(game, 253, 3);
      new Float32Array(w.memory.buffer, ptr, 3).set([1280, 720, dt]);
      new Uint32Array(w.memory.buffer, ptr + 12, words.length).set(words);
      const size = Number(w.playlet(1, handle, ptr, 12 + words.length * 4, ptr, 0));
      words.length = 0;
      if (size < 20 || size > capacity) throw new Error("Unexpected server frame size");
      w.playlet(2, handle, ptr, 0, ptr, size);
      const frame = Buffer.from(w.memory.buffer, ptr, size);
      if (frame.readUInt32LE(16) !== 1 || frame.toString("utf8", 24, 33) !== "net-state") {
        throw new Error("Missing server state");
      }
      return frame.toString("utf8", 40, 40 + frame.readUInt32LE(36));
    },
  };
  begin(game, seed, players, 0, true);
  return (masks, goal) => {
    confirm(game, masks, goal);
    return game.frame(1 / 60);
  };
}
