// Puts the buttons of a gamepad into the usual order, for those that the browser passes on as they are. An 8BitDo
// over Bluetooth is one: its X comes where others have Y, so attack could not be reached.
const PLACES = [
  // Which of its buttons are A, B, X, Y, LB, RB, LT, RT, View, Menu and the two sticks.
  { id: /2dc8|8bitdo/i, order: [0, 1, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14] },
  { id: /054c|dualsense|dualshock/i, order: [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
];
const HOME = 12, HAT = 9;

/// The directional pad can come as one axis: -1 is up, and it grows clockwise in eight steps. Anything else is let go.
function hat(value) {
  const step = (value + 1) * 3.5, at = Math.round(step);
  if (!(at >= 0 && at <= 7) || Math.abs(step - at) > 0.1) return [false, false, false, false];
  return [at === 7 || at <= 1, at >= 3 && at <= 5, at >= 5, at >= 1 && at <= 3];
}

export function usual(pad) {
  if (!pad || pad.mapping === "standard") return pad;
  const place = PLACES.find(p => p.id.test(pad.id ?? ""));
  if (!place) return pad;
  const ways = hat(pad.axes[HAT]).map(pressed => ({ pressed }));
  const buttons = [...place.order.map(n => pad.buttons[n]), ...ways, pad.buttons[HOME]];
  return { id: pad.id, index: pad.index, connected: pad.connected, axes: pad.axes, buttons };
}
