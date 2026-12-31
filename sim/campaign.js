import { missions } from "./missions.js";

export const cell = 320;
export const ground = 590;
export const routes = missions.map(m => m.sections.join(""));
const kinds = { g: "guard", a: "archer", h: "ambush", c: "captain" };

function hero(kind, x) {
  return { kind, x, y: ground, vy: 0, face: 1, hp: 6, jumps: 2, keys: 0,
    hurt: 0, dash: 0, cooldown: 0, slash: 0, hidden: false, pose: "idle" };
}

export function start(index, duo) {
  const enemies = [];
  for (const [i, tile] of [...routes[index]].entries()) {
    if (!kinds[tile]) continue;
    const x = (i + .5) * cell;
    enemies.push({ kind: kinds[tile], x, home: x, y: ground - (tile === "a" ? 190 : 0),
      hp: tile === "c" ? (duo ? 24 : 15) : 2, face: -1, alert: false,
      pose: "idle", attack: 0, rest: 0, hurt: 0 });
  }
  const players = [hero("ren", 130)];
  if (duo) players.push(hero("aya", 60));
  return { index, players, enemies, arrows: [], checkpoint: 0, camera: 0, time: 0,
    scene: "intro", skipHeld: true, age: 0, kills: 0, silent: 0 };
}

function damage(p, amount=1) {
  if (p.hurt > 0 || p.dash > 0) return;
  p.hurt = 1.25;
  p.hp -= amount;
}

function move(w, p, keys, dt, limit) {
  const route = routes[w.index];
  const edge = keys & ~p.keys;
  p.keys = keys;
  const dir = (keys >> 1 & 1) - (keys & 1);
  const sneak = keys & 8;
  for (const key of ["hurt", "dash", "cooldown", "slash"]) p[key] -= dt;
  if (dir && p.dash <= 0) p.face = dir;
  if (edge & 4 && p.jumps && p.y <= ground) {
    p.vy = -710;
    p.jumps--;
  }
  if (edge & 32 && p.cooldown <= 0) {
    p.cooldown = 1.6;
    p.dash = .21;
  }
  const prev = p.x;
  if (p.y > ground) {
    p.dash = 0;
    p.vy = Math.max(0,p.vy);
  }
  if (p.y <= ground) p.x += dt * (p.dash > 0 ? p.face * 850 : dir * (sneak ? 95 : 160));
  p.x = Math.max(w.checkpoint || 28, w.camera + 28, Math.min(p.x, limit, w.camera + 1252));
  const tile = route[Math.floor(p.x / cell)];
  const last = p.y;
  p.vy += 1350 * dt;
  p.y += p.vy * dt;
  const ledge = ground - (tile === "a" ? 190 : 124);
  const floor = "ar".includes(tile) && last <= ledge && !sneak ? ledge : ground;
  if (tile !== "p" && last <= floor && p.y >= floor) {
    p.y = floor;
    p.vy = 0;
    p.jumps = 2;
  }
  if (p.y > 765) {
    p.hp--;
    p.hurt = 1.5;
    p.x = Math.max(w.checkpoint, Math.floor(p.x / cell) * cell - 50);
    p.y = ground;
    p.vy = 0;
    p.jumps = 2;
  }
  p.hidden = !!sneak && tile === "b" && p.y === ground && p.slash <= 0;
  if (keys & 16 && p.slash <= 0) {
    p.slash = .39;
    for (const e of w.enemies) {
      const dx = e.x - p.x;
      if (Math.abs(dx) > 116 || Math.abs(e.y - p.y) > 88 || dx * p.face < -35) continue;
      const stealth = !e.alert && e.kind !== "captain";
      e.hp -= stealth ? 2 : 1;
      e.alert = true;
      e.hurt = .18;
      if (e.hp <= 0) {
        w.kills++;
        if (stealth) w.silent++;
      }
    }
    p.hidden = false;
  }
  p.pose = p.hurt > 1.06 ? "hurt" : p.slash > .17 ? "slash" : p.dash > 0 ? "dash"
    : p.vy ? "jump" : sneak ? "crouch" : p.x !== prev ? "run" : "idle";
}

function enemy(w, e, dt) {
  const bow = e.kind === "archer";
  const boss = e.kind === "captain";
  const range = bow ? 620 : boss ? 540 : e.kind === "ambush" ? 185 : 335;
  const target = w.players.filter(p => {
    const dx = (p.x - e.x) * e.face;
    if (Math.abs(dx) > range || p.dash > 0) return false;
    if (boss) return true;
    if (p.hidden) return false;
    return e.alert || (dx > -48 && (p.pose !== "crouch" || dx < 88));
  }).sort((a,b) => Math.abs(a.x-e.x) - Math.abs(b.x-e.x))[0];
  e.rest -= dt;
  e.hurt -= dt;
  e.pose = e.hurt > 0 ? "hurt" : e.rest > .85 ? "slash" : "idle";
  if (e.attack > 0) {
    e.attack -= dt;
    e.pose = "draw";
    if (e.attack <= 0) {
      e.rest = bow ? 1.65 : boss ? 1.05 : 1.1;
      if (bow) {
        const angle = Math.atan2(e.ty - e.y, e.tx - e.x);
        w.arrows.push({ x:e.x, y:e.y-40, vx:460*Math.cos(angle), vy:460*Math.sin(angle) });
      } else {
        for (const p of w.players) {
          if (Math.abs(p.x-e.x) < (boss ? 148 : 100) && Math.abs(p.y-e.y) < 80) damage(p,boss ? 2 : 1);
        }
      }
    }
    return;
  }
  e.alert = !!target;
  if (!target) {
    if (e.kind === "guard" || bow) e.face = Math.sin(w.time * 1.24 + e.home) > 0 ? 1 : -1;
    if (e.kind === "guard") {
      const patrol = e.home - 70 * Math.cos(w.time * 1.24 + e.home);
      e.x += Math.max(-95*dt, Math.min(95*dt, patrol-e.x));
      e.pose = "run";
    }
    return;
  }
  const dx = target.x - e.x;
  e.face = Math.sign(dx) || e.face;
  if (!bow && Math.abs(dx) > (boss ? 112 : 74)) {
    const next = e.x + e.face * dt * (boss ? 195 : 117);
    if (routes[w.index][Math.floor(next/cell)] !== "p") e.x = next;
    e.pose = "run";
  } else if (e.rest <= 0) {
    e.attack = bow ? .69 : boss ? .58 : .5;
    e.tx = target.x;
    e.ty = target.y;
  }
}

export function step(w, inputs, dt) {
  w.time += dt;
  w.age += dt;
  if (w.scene !== "play") {
    const skip = !w.skipHeld && (inputs[0] & 16);
    w.skipHeld = !!(inputs[0] & 16);
    if (w.scene === "end" || (w.age < 5 && !(w.age > .6 && skip))) return;
    if (w.scene === "outro") {
      if (w.index + 1 === missions.length) w.scene = "end";
      else Object.assign(w, start(w.index+1, w.players.length === 2));
    } else w.scene = "play";
    w.age = 0;
    return;
  }
  const route = routes[w.index];
  const end = route.length * cell - 60;
  const shrine = route.indexOf("s", Math.ceil(w.checkpoint / cell));
  const boss = w.enemies.find(e => e.kind === "captain");
  const limit = shrine >= 0 ? (shrine+.5)*cell : boss ? boss.home+270 : end;
  w.players.forEach((p,i) => move(w,p,inputs[i],dt,limit));
  w.enemies = w.enemies.filter(e => e.hp > 0);
  for (const e of w.enemies) {
    if (e.x > w.camera-320 && e.x < w.camera+1600) enemy(w,e,dt);
  }
  w.arrows = w.arrows.filter(a => {
    a.x += a.vx*dt;
    a.y += a.vy*dt;
    const hit = w.players.find(p => Math.abs(p.x-a.x)<24 && Math.abs(p.y-35-a.y)<37);
    if (hit) damage(hit);
    return !hit && a.y < ground && Math.abs(a.x-w.camera-640)<820;
  });
  if (w.players.some(p => p.hp <= 0)) {
    const spawn = w.checkpoint || 100;
    for (const p of w.players) Object.assign(p,hero(p.kind,spawn),{hurt:2});
    w.arrows = [];
  }
  const rear = Math.min(...w.players.map(p => p.x));
  if (rear >= limit - 40) {
    if (shrine >= 0) {
      w.checkpoint = limit;
      for (const p of w.players) p.hp = 6;
    } else if (!boss) {
      w.scene = "outro";
      w.skipHeld = true;
      w.age = 0;
    }
  }
  let camera = Math.min(end-1220, Math.max(0,rear-315));
  if (w.players.length === 2 && route[Math.floor((camera+1252)/cell)] === "p") {
    camera = Math.floor((camera+1252)/cell)*cell-1253;
  }
  w.camera = Math.max(0, camera);
}
