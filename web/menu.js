// Moves through the buttons of a web page with a gamepad: D-pad or left stick to move, A to choose, B to go back.
const WAYS = { up: [12, 1, -1], down: [13, 1, 1], left: [14, 0, -1], right: [15, 0, 1] };
const REPEAT_AFTER = 400, REPEAT_EACH = 130, GRACE = 400, HOLD = 1000;
const MARK = "delta-blade.pad";

/// Shows or hides what only matters with a gamepad, such as the mark around the chosen button.
function usePad(on) {
  if (document.body.classList.contains("pad") === on) return;
  document.body.classList.toggle("pad", on);
  try { sessionStorage.setItem(MARK, on ? "1" : ""); } catch { /* Then it is forgotten on the next page. */ }
}

export function controls(scope) {
  return [...scope.querySelectorAll("a[href], button, input, select, summary")].filter(e =>
    !e.disabled && !e.readOnly && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden");
}

/// The control that lies in a direction, or none.
export function neighbor(list, from, way) {
  const [, upright, sign] = WAYS[way];
  const a = from.getBoundingClientRect();
  let best, least = Infinity;
  for (const e of list) {
    if (e === from) continue;
    const b = e.getBoundingClientRect();
    const [near, far] = upright ? [a.y + a.height / 2, b.y + b.height / 2] : [a.x + a.width / 2, b.x + b.width / 2];
    const main = (far - near) * sign;
    const gap = upright ? Math.max(b.left - a.right, a.left - b.right, 0) : Math.max(b.top - a.bottom, a.top - b.bottom, 0);
    // Left and right stay in their row. Up and down may not go to a neighbor in the same row.
    if (main <= 8 || (!upright && gap > 0) || (upright && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2)) continue;
    const score = main + gap * 2.5 + (upright ? Math.abs(a.x + a.width / 2 - b.x - b.width / 2) * .1 : 0);
    if (score < least) { least = score; best = e; }
  }
  return best;
}

/// `scope` tells which part of the page can be used now, or nothing while the game itself is played.
/// Call the result in every frame with the gamepads. It answers whether the page took the input.
export function padMenu({ scope, back, shortcut, leave }) {
  let held, area, since = 0, next = 0, moved = false, edit = null, startAt = Infinity;
  try { if (sessionStorage.getItem(MARK)) document.body.classList.add("pad"); } catch { /* It starts hidden. */ }
  for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, event => { if (event.isTrusted) { usePad(false); edit = null; } }, true);

  function show(input) { input.setSelectionRange(edit.at, edit.at + 1); }
  // A code is dialed in: up and down change a digit, right and A go to the next one.
  function type(input, key) {
    const digits = [...input.value], last = input.maxLength - 1;
    if (key === "up" || key === "down") digits[edit.at] = String((Number(digits[edit.at]) + (key === "up" ? 1 : 9)) % 10);
    else if (key === "left") edit.at = Math.max(0, edit.at - 1);
    else if ((key === "right" || key === 0) && edit.at < last) { edit.at++; digits[edit.at] ??= "0"; }
    else if (key === 0) { edit = null; input.form?.querySelector("button")?.focus(); return; }
    else if (key === 1) { edit = null; return; }
    input.value = digits.join("");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    show(input);
  }
  function choose(e) {
    if (e.matches('input[inputmode="numeric"]')) {
      edit = { input: e, at: 0 };
      e.value = /^\d+$/.test(e.value) ? e.value : "0";
      show(e);
    } else if (e.matches("select")) {
      e.selectedIndex = (e.selectedIndex + 1) % e.options.length;
      e.dispatchEvent(new Event("change", { bubbles: true }));
    } else e.click();
  }

  return pads => {
    const now = performance.now(), down = new Set();
    for (const pad of pads) {
      if (!pad?.connected) continue;
      pad.buttons.forEach((b, i) => { if (b.pressed) down.add(i); });
      for (const [way, [button, axis, sign]] of Object.entries(WAYS)) {
        if (pad.buttons[button]?.pressed || (pad.axes[axis] ?? 0) * sign > (held?.has(way) ? .35 : .5)) down.add(way);
      }
    }
    // What was already held when the page opened does not count.
    const fresh = [...down].filter(key => held && !held.has(key));
    held = down;
    if (fresh.length) usePad(true);

    // Holding Start leaves where a tap would be too easy.
    if (!down.has(9)) startAt = Infinity;
    else if (fresh.includes(9)) startAt = now;
    if (now - startAt > HOLD) { startAt = Infinity; leave?.(); }

    const place = scope();
    if (place !== area) { area = place; since = now; moved = false; edit = null; }
    if (!place) return false;
    const list = controls(place);
    let at = list.includes(document.activeElement) ? document.activeElement : null;
    if (edit && edit.input !== at) edit = null;
    // The button that matters most is chosen first, also if it shows up later.
    if (document.body.classList.contains("pad") && (!at || (!moved && !at.matches("input")))) {
      at = list.find(e => e.matches(".primary")) ?? at ?? list[0] ?? null;
      if (at !== document.activeElement) at?.focus();
    }
    // Someone may still be hitting the buttons of the fight.
    if (now - since < GRACE) return true;
    const ways = fresh.filter(key => key in WAYS);
    if (ways.length) next = now + REPEAT_AFTER;
    else if (now >= next) { ways.push(...[...down].filter(key => key in WAYS)); next = now + REPEAT_EACH; }
    for (const key of [...ways, ...fresh.filter(key => typeof key === "number" && key < 12)]) {
      if (edit) { if (key === 9) { const { form } = edit.input; edit = null; form?.requestSubmit(); } else type(edit.input, key); }
      else if (key in WAYS && typeof key === "string") {
        const to = at && neighbor(list, at, key);
        if (to) { moved = true; at = to; to.focus(); to.scrollIntoView({ block: "nearest" }); }
      } else if (key === 0) { if (at) { moved = true; choose(at); } }
      else if (key === 1) { moved = true; back?.(place, list); }
      else shortcut?.(key, place, list);
      if (scope() !== place) break;
    }
    return true;
  };
}
