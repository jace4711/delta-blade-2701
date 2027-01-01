// Tells the game about up to four gamepads, and shakes them for it. Playlet only knows one, so each pad gets button
// numbers of its own: 64 for the first pad, 96 for the second and so on. The sticks become the buttons 20 to 23.
import { padMenu } from "./menu.js";
import { usual } from "./layout.js";
import { realPad, touchPad } from "./touch.js";

const FIRST = 64, EACH = 32, PADS = 4;
// "Button" 250 says that the window lost the focus or a gamepad was unplugged, so that the game can pause.
const AWAY = 250;
const STICK = { left: 20, right: 21, up: 22, down: 23 };

// Quick ways in the lobby: X and Start lock in, the shoulder buttons change the color, and Y the fighter.
const PICKS = { 2: "lock", 9: "lock", 4: "previous", 5: "next", 3: "fighter" };
function lobbyPick(key, place, list) {
  const button = list.find(e => e.matches(`#picks button[value="${PICKS[key]}"]`));
  if (button) button.click();
  else if (key === 9 && list.includes(document.activeElement)) document.activeElement.click();
}
/// A lobby is only left on the second press, because B also throws in a fight.
function goBack(place) {
  const button = place.querySelector(".back");
  if (place.id !== "lobby" || button === document.activeElement) button.click();
  else {
    button.closest("details").open = true;
    button.focus();
  }
}

/// Shakes a gamepad: which one, how hard its heavy and its light motor turn in percent, and for how many milliseconds.
/// `game/rumble.blood` decides that. A new one takes the place of one that still goes on.
async function shake(text) {
  const [pad, heavy, light, duration] = text.split(",").map(Number);
  try {
    await navigator.getGamepads?.()[pad]?.vibrationActuator?.playEffect?.("dual-rumble", {
      duration, strongMagnitude: heavy / 100, weakMagnitude: light / 100,
    });
  } catch { /* This gamepad cannot do it. */ }
}

export function watchPads(tell) {
  document.querySelector("canvas").addEventListener("rumble", event => shake(event.detail));
  let drive, fullHeld = true;
  const stale = new Set();
  const down = new Map();
  const set = (code, on) => {
    // What was pressed in a dialog does not count in the game.
    if (!on) stale.delete(code);
    else if (stale.has(code)) return;
    if (on === (down.get(code) ?? false)) return;
    down.set(code, on);
    tell(on ? 8 : 9, code);
    // Playlet begins to make sounds with the first key. Some browsers count gamepad buttons as well.
    if (on) dispatchEvent(new KeyboardEvent("keydown", { key: "Unidentified" }));
  };
  const away = () => { tell(8, AWAY); tell(9, AWAY); };
  // The game lets go of everything when the window loses the focus, and so does this.
  addEventListener("blur", () => { down.clear(); away(); });
  addEventListener("gamepaddisconnected", away);
  const look = () => {
    requestAnimationFrame(look);
    if (!document.hasFocus()) return;
    const pads = Array.from(navigator.getGamepads?.() ?? [], usual);
    const there = pads.filter(pad => pad?.connected);
    realPad(there.length > 0, there.some(pad => pad.buttons.some(b => b.pressed) || pad.axes.slice(0, 2).some(n => Math.abs(n) > 0.5)));
    drive ??= padMenu({
      scope: () => [...document.querySelectorAll("dialog")].findLast(dialog => dialog.open),
      back: goBack, shortcut: lobbyPick,
      leave: () => { const leave = document.querySelector("#leave"); if (!leave.hidden) leave.click(); },
    });
    const full = there.some(pad => pad.buttons[8]?.pressed);
    if (full && !fullHeld) document.querySelector("#full:not([hidden])")?.click();
    fullHeld = full;
    const taken = drive(there);
    for (let i = 0; i < PADS; i++) {
      const base = FIRST + i * EACH, pad = pads[i] ?? (i === PADS - 1 ? touchPad() : null);
      if (!pad?.connected) { for (let b = 0; b < EACH; b++) set(base + b, false); continue; }
      if (taken) {
        for (let b = 0; b < EACH; b++) { set(base + b, false); stale.add(base + b); }
        continue;
      }
      for (let b = 0; b < 17; b++) set(base + b, !!pad.buttons[b]?.pressed);
      // A direction needs a clear push to begin and less to go on, so it does not flicker.
      const push = (code, amount) => set(base + code, amount > (down.get(base + code) ? 0.35 : 0.5));
      const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
      push(STICK.left, -x); push(STICK.right, x); push(STICK.up, -y); push(STICK.down, y);
    }
  };
  requestAnimationFrame(look);
}
