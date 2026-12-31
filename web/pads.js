// Tells the game about up to four gamepads. Playlet only knows one, so each pad gets button numbers of
// its own: 64 for the first pad, 96 for the second and so on. The sticks become the buttons 20 to 23.
const FIRST = 64, EACH = 32, PADS = 4;
const STICK = { left: 20, right: 21, up: 22, down: 23 };

export function watchPads(tell) {
  const down = new Map();
  const set = (code, on) => {
    if (on === (down.get(code) ?? false)) return;
    down.set(code, on);
    tell(on ? 8 : 9, code);
  };
  // The game lets go of everything when the window loses the focus, and so does this.
  addEventListener("blur", () => down.clear());
  const look = () => {
    requestAnimationFrame(look);
    if (!document.hasFocus()) return;
    const pads = navigator.getGamepads?.() ?? [];
    for (let i = 0; i < PADS; i++) {
      const base = FIRST + i * EACH, pad = pads[i];
      if (!pad?.connected) { for (let b = 0; b < EACH; b++) set(base + b, false); continue; }
      for (let b = 0; b < 17; b++) set(base + b, !!pad.buttons[b]?.pressed);
      // A direction needs a clear push to begin and less to go on, so it does not flicker.
      const push = (code, amount) => set(base + code, amount > (down.get(base + code) ? 0.35 : 0.5));
      const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
      push(STICK.left, -x); push(STICK.right, x); push(STICK.up, -y); push(STICK.down, y);
    }
  };
  requestAnimationFrame(look);
}
