import { chapters, missions } from "../sim/missions.js";
import { start, step } from "../sim/campaign.js";
import { render } from "../game/campaign.js";
import { connect } from "./coop.js";
import { padMenu } from "./menu.js";

const ctx = document.querySelector("canvas").getContext("2d");
ctx.scale(0.5,0.5);
const menu = document.querySelector("main");
const select = document.querySelector("select");
const leave = document.querySelector("#exit");
const status = document.querySelector("#status");
const cancel = document.querySelector("#cancel");
missions.forEach((m,i) => select.add(new Option((i+1)+" · "+m.title, i)));
chapters.forEach((c,i) => {
  const line = document.createElement("p");
  line.textContent = (i+1)+" · "+c.title+" — "+c.synopsis;
  document.querySelector("details").append(line);
});

let world, room, guest, paused, keys, remote, lastSend;
let padKeys = 0, stale = 0, startHeld = true;
const controls = { KeyA:1, KeyD:2, KeyW:4, KeyS:8, KeyJ:16, KeyK:32 };

function reset(message = "") {
  room?.close();
  room = world = null;
  keys = remote = 0;
  paused = guest = menu.hidden = false;
  cancel.hidden = leave.hidden = true;
  status.textContent = message;
}

function begin() {
  world = start(select.selectedIndex, !!room);
  menu.hidden = true;
  leave.hidden = false;
  lastSend = 0;
}

function valid(w) {
  const list = (items,max,fields) => Array.isArray(items) && items.length <= max &&
    items.every(item => fields.every(key => Number.isFinite(item?.[key])));
  const kinds = ["ren","aya","guard","ambush","archer","captain"];
  return w && Number.isInteger(w.index) && missions[w.index] &&
    ["intro","outro","play","end"].includes(w.scene) &&
    [w.camera,w.time,w.age,w.checkpoint,w.silent].every(Number.isFinite) && w.camera >= 0 && w.camera <= 40960 &&
    list(w.players,2,["hp","x","y","face","cooldown","hurt"]) && w.players.length === 2 &&
    list(w.enemies,128,["hp","x","y","face","attack"]) &&
    [...w.players,...w.enemies].every(a => kinds.includes(a.kind) && typeof a.pose === "string") &&
    list(w.arrows,64,["x","y","vx","vy"]);
}

function online(code) {
  reset();
  guest = code !== null;
  cancel.hidden = false;
  room = connect(code, {
    status: text => status.textContent = text,
    lost: reset,
    ready() { if (!guest) begin(); },
    receive(data) {
      if (!guest) remote = data;
      else if (!valid(data)) reset("Invalid room state.");
      else {
        world = data;
        menu.hidden = true;
        leave.hidden = false;
      }
    },
  });
}

document.querySelector("#host").onclick = () => online(null);
document.querySelector("form").onsubmit = event => {
  event.preventDefault();
  online(document.querySelector("input").value);
};
document.querySelector("#solo").onclick = () => { reset(); begin(); };
cancel.onclick = leave.onclick = () => reset();
addEventListener("pagehide", () => reset());
// Stick or D-pad to move, A jumps, X strikes, B or RB dashes. Start pauses solo play, and holding it leaves.
const drive = padMenu({
  scope: () => menu.hidden ? null : menu,
  back: place => (cancel.hidden ? place.querySelector("a") : cancel).click(),
  leave: () => { if (world) reset(); },
});
function readPads() {
  if (!document.hasFocus()) return;
  const pads = Array.from(navigator.getGamepads?.() ?? []).filter(pad => pad?.connected);
  const on = (...list) => pads.some(pad => list.some(b => pad.buttons[b]?.pressed));
  const push = (axis, sign) => pads.some(pad => (pad.axes[axis] ?? 0) * sign > .5);
  const playing = !!world, taken = drive(pads);
  let now = (on(14) || push(0,-1) ? 1 : 0) | (on(15) || push(0,1) ? 2 : 0) | (on(0) ? 4 : 0) |
    (on(13) || push(1,1) ? 8 : 0) | (on(2) ? 16 : 0) | (on(1,5) ? 32 : 0);
  // A also goes on in the story.
  if (world && world.scene !== "play" && on(0)) now |= 16;
  // What was pressed in the menu does not count in the game.
  stale = taken ? 63 : stale & now;
  now &= ~stale;
  if (playing && world?.scene === "end" && now & 16) { reset(); return; }
  if (world && !room && on(9) && !startHeld) paused = !paused;
  startHeld = on(9);
  if (now === padKeys) return;
  padKeys = now;
  if (guest) room.send(keys | padKeys);
}
function input(event) {
  if (!world || event.repeat) return;
  if (event.code === "Escape" && !room && event.type === "keydown") paused = !paused;
  const bit = controls[event.code];
  if (!bit) return;
  keys = event.type === "keydown" ? keys | bit : keys & ~bit;
  if (guest) room.send(keys | padKeys);
}
addEventListener("keydown", input);
addEventListener("keyup", input);
addEventListener("blur", () => {
  keys = 0;
  if (guest) room.send(0);
  if (world && !room) paused = true;
});

let last = performance.now();
function frame(now) {
  let delta = Math.min(.1,(now-last)/1000);
  last = now;
  readPads();
  if (world && !guest && !paused) {
    while (delta > 0) {
      step(world,[keys | padKeys,remote],Math.min(delta,1/60));
      delta -= 1/60;
    }
    if (room && now-lastSend >= 1000/20) {
      room.send({ ...world, enemies: world.enemies.filter(e => Math.abs(e.x-world.camera-640) < 850) });
      lastSend = now;
    }
  }
  render(ctx,world,now/1000,select.selectedIndex,paused);
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
