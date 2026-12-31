import { chapters, missions } from "../sim/missions.js";
import { start, step } from "../sim/campaign.js";
import { render } from "../game/campaign.js";
import { connect } from "./coop.js";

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
function input(event) {
  if (!world || event.repeat) return;
  if (event.code === "Escape" && !room && event.type === "keydown") paused = !paused;
  const bit = controls[event.code];
  if (!bit) return;
  keys = event.type === "keydown" ? keys | bit : keys & ~bit;
  if (guest) room.send(keys);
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
  if (world && !guest && !paused) {
    while (delta > 0) {
      step(world,[keys,remote],Math.min(delta,1/60));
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
