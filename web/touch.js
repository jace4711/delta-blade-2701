// Buttons on the screen for phones and tablets. In a fight they are a gamepad, which `pads.js` reads
// like any other, so they also work online. In the menus a tap is a click.
const root = document.querySelector("#touch"), stick = root.querySelector(".stick"), knob = stick.firstElementChild;
const ESCAPE = 41;
// In the standard order of gamepads: A, B, X, Y, ...
const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
let used = false;

/// The gamepad on the screen, once somebody has touched it.
export const touchPad = () => used ? pad : null;

function steer(x, y) {
  const far = Math.max(1, Math.hypot(x, y));
  x /= far; y /= far;
  knob.style.transform = `translate(${x * 60}%, ${y * 60}%)`;
  // Down makes attack a dive in the air, so it has to be meant: only when it is more down than sideways.
  pad.axes[0] = x;
  pad.axes[1] = Math.abs(y) > Math.abs(x) * 1.3 ? y : 0;
}
function release() {
  steer(0, 0);
  for (const b of pad.buttons) b.pressed = false;
  for (const b of root.querySelectorAll(".down")) b.classList.remove("down");
}
/// Calls `on` while a finger is on the element, and `off` when it leaves.
function hold(element, on, off) {
  let finger = null;
  element.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (finger !== null) return;
    finger = event.pointerId;
    try { element.setPointerCapture(finger); } catch { /* It has left already. */ }
    used = true;
    element.classList.add("down");
    on(event);
  });
  element.addEventListener("pointermove", event => { if (event.pointerId === finger) on(event); });
  for (const kind of ["pointerup", "pointercancel", "lostpointercapture"]) element.addEventListener(kind, event => {
    if (event.pointerId !== finger) return;
    finger = null;
    element.classList.remove("down");
    off();
  });
}

export function watchTouch(canvas, tell) {
  const show = () => { root.hidden = false; };
  if (matchMedia("(pointer: coarse)").matches) show();
  addEventListener("pointerdown", event => { if (event.pointerType === "touch") show(); }, true);
  root.addEventListener("contextmenu", event => event.preventDefault());

  hold(stick, event => {
    const box = stick.getBoundingClientRect(), half = box.width / 2;
    steer((event.clientX - box.left - half) / (half * 0.7), (event.clientY - box.top - half) / (half * 0.7));
  }, () => steer(0, 0));
  for (const b of root.querySelectorAll("[data-pad]")) {
    const button = pad.buttons[b.dataset.pad];
    hold(b, () => { button.pressed = true; }, () => { button.pressed = false; });
  }
  // Pauses the fight, and goes back in the menus.
  root.querySelector(".menu").onclick = () => { tell(1, ESCAPE); setTimeout(() => tell(2, ESCAPE), 80); };
  // The menus of the game know only the mouse.
  const real = new DataView(new ArrayBuffer(4)), bits = x => { real.setFloat32(0, x); return real.getUint32(0); };
  const point = event => {
    const box = canvas.getBoundingClientRect();
    tell(4, bits((event.clientX - box.left) * canvas.width / box.width), bits((event.clientY - box.top) * canvas.height / box.height));
  };
  canvas.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch" || root.classList.contains("fight")) return;
    point(event);
    tell(5, 0);
  });
  for (const kind of ["pointerup", "pointercancel"]) canvas.addEventListener(kind, event => { if (event.pointerType === "touch") tell(6, 0); });
  // The game says when a fight is on the screen.
  canvas.addEventListener("fight", event => {
    root.classList.toggle("fight", event.detail);
    if (!event.detail) release();
  });
  addEventListener("blur", release);
}

/// The button that fills the screen. With a mouse it says so in the menus, and is only a faint sign in a fight.
export function watchFull(canvas) {
  const full = document.querySelector("#full"), page = document.documentElement;
  if (!page.requestFullscreen) return;
  let fight = false;
  const show = () => {
    const on = !!document.fullscreenElement;
    full.hidden = false;
    full.classList.toggle("quiet", fight && root.hidden);
    full.textContent = fight || !root.hidden ? "⛶" : on ? "⛶ Exit fullscreen" : "⛶ Fullscreen";
    full.title = on ? "Exit fullscreen" : "Fullscreen";
    full.setAttribute("aria-label", full.title);
  };
  show();
  document.addEventListener("fullscreenchange", show);
  // Nothing outside an open dialog can be clicked, so the button moves into it.
  const dialogs = [...document.querySelectorAll("dialog")], home = full.parentNode;
  const settle = () => {
    const place = dialogs.findLast(dialog => dialog.open) ?? home;
    if (full.parentNode !== place) place.append(full);
  };
  const watch = new MutationObserver(settle);
  for (const dialog of dialogs) watch.observe(dialog, { attributeFilter: ["open"] });
  settle();
  canvas.addEventListener("fight", event => { fight = event.detail; show(); });
  full.onclick = async () => {
    canvas.focus();
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await page.requestFullscreen({ navigationUI: "hide" });
      // Where the browser allows it, Escape still pauses, and holding it leaves the full screen.
      await navigator.keyboard?.lock?.(["Escape"]);
      if (!root.hidden) await screen.orientation?.lock?.("landscape");
    } catch { /* Not every browser can do all of this. */ }
  };
}
