// Buttons on the screen for phones and tablets. In a fight they are a gamepad, which `pads.js` reads
// like any other, so they also work online. In the menus a tap is a click.
const root = document.querySelector("#touch"), stick = root.querySelector(".stick"), knob = stick.firstElementChild;
const ESCAPE = 41;
// In the standard order of gamepads: A, B, X, Y, ...
const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
let used = false;

/// The gamepad on the screen, once somebody has touched it.
export const touchPad = () => used ? pad : null;

// The buttons fade after a while without a touch: soon if somebody plays with a real gamepad. They still work,
// so the touch that brings them back also counts. Outside of a fight the way back stays.
const SOON = 1000, LATE = 10000;
const fingers = new Set();
let real = false, last = 0;
function fade() {
  if (fingers.size) last = performance.now();
  const away = (real || root.classList.contains("fight")) && performance.now() - last > (real ? SOON : LATE);
  root.classList.toggle("away", away);
}
/// Whether a real gamepad is there, and whether somebody uses it right now.
export function realPad(there, busy) { real = there && (real || busy); }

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
  const show = () => {
    if (!root.hidden) return;
    root.hidden = false;
    root.dispatchEvent(new Event("change"));
  };
  if (matchMedia("(pointer: coarse)").matches) show();
  addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") return;
    show();
    fingers.add(event.pointerId);
    fade();
  }, true);
  for (const kind of ["pointerup", "pointercancel"]) addEventListener(kind, event => {
    if (fingers.delete(event.pointerId)) last = performance.now();
  }, true);
  setInterval(fade, 100);
  root.addEventListener("contextmenu", event => event.preventDefault());

  hold(stick, event => {
    const box = stick.getBoundingClientRect(), half = box.width / 2;
    steer((event.clientX - box.left - half) / (half * 0.7), (event.clientY - box.top - half) / (half * 0.7));
  }, () => steer(0, 0));
  for (const b of root.querySelectorAll("[data-pad]")) {
    const button = pad.buttons[b.dataset.pad];
    hold(b, () => { button.pressed = true; }, () => { button.pressed = false; });
  }
  // Pauses the fight, and goes back in the menus. In a dialog it does what its button to go back does.
  const menu = document.querySelector("#menu"), settle = () => { menu.hidden = root.hidden; };
  menu.onclick = () => {
    const dialog = menu.closest("dialog");
    if (dialog) { dialog.querySelector(".back").click(); return; }
    tell(1, ESCAPE);
    setTimeout(() => tell(2, ESCAPE), 80);
  };
  root.addEventListener("change", settle);
  settle();
  followDialogs(menu);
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
    last = performance.now();
    if (!event.detail) release();
  });
  addEventListener("blur", () => { fingers.clear(); release(); });
}

/// Nothing outside an open dialog can be clicked, so a button that has to work everywhere moves into it.
function followDialogs(button) {
  const dialogs = [...document.querySelectorAll("dialog")], home = button.parentNode;
  const settle = () => {
    const place = dialogs.findLast(dialog => dialog.open) ?? home;
    if (button.parentNode !== place) place.append(button);
  };
  const watch = new MutationObserver(settle);
  for (const dialog of dialogs) watch.observe(dialog, { attributeFilter: ["open"] });
  settle();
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
  root.addEventListener("change", show);
  followDialogs(full);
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
