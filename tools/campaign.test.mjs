import test from "node:test";
import assert from "node:assert/strict";
import { start, step, routes, cell, ground } from "../sim/campaign.js";
import { chapters, missions } from "../sim/missions.js";

function play(duo=false, index=0) {
  const w = start(index,duo);
  w.scene = "play";
  return w;
}

test("the four routes have clearable gaps and four mirrors each", () => {
  assert.equal(chapters.length,5);
  assert.equal(missions.length,4);
  routes.forEach((route,index) => {
    assert.equal(route.length,128);
    assert.match(route,/^[.gahrbpsc]+$/);
    assert.equal(route.split("s").length-1,4);
    for (const gap of route.matchAll(/p/g)) {
      const w = play(false,index);
      w.enemies = [];
      const p = w.players[0];
      p.x = gap.index*cell-32;
      w.camera = p.x-315;
      w.checkpoint = Math.max(0,(route.lastIndexOf("s",gap.index)+.5)*cell);
      for (let i=0;i<108;i++) {
        step(w,[2 | (i===0 || i===31 ? 4 : 0) | (i===44 ? 32 : 0)],1/60);
      }
      assert.ok(p.x>(gap.index+1)*cell && p.y<=ground && p.hp===6, index+" gap "+gap.index);
    }
  });
});

test("reeds hide a crouching ninja and a rear strike silences a sentry", () => {
  const w=play();
  const p=w.players[0], e=w.enemies[0];
  p.x=800;
  w.camera=500;
  e.x=e.home=960;
  step(w,[8],1/60);
  assert.ok(p.hidden && !e.alert);
  e.x=p.x+94;
  e.face=1;
  step(w,[16],1/60);
  assert.equal(w.silent,1);
  assert.ok(!w.enemies.includes(e));
});

test("co-op requires both players at the mirror and recovers there after defeat", () => {
  const w=play(true);
  const shrine=(routes[0].indexOf("s")+.5)*cell;
  w.camera=shrine-500;
  w.players[0].x=shrine;
  w.players[1].x=shrine-100;
  step(w,[0,0],1/60);
  assert.equal(w.checkpoint,0);
  w.players[1].x=shrine;
  step(w,[0,0],1/60);
  assert.equal(w.checkpoint,shrine);
  w.players[1].hp=0;
  w.players[0].x+=200;
  step(w,[0,0],1/60);
  assert.ok(w.players.every(p => p.x===shrine && p.hp===6));
});

test("the captain blocks the last escape until defeated", () => {
  const w=play(false,3);
  const boss=w.enemies.find(e=>e.kind==="captain");
  w.checkpoint=(routes[3].lastIndexOf("s")+.5)*cell;
  w.players[0].x=boss.x-88;
  w.camera=boss.x-400;
  for (let i=0; i<45; i++) step(w,[0],1/60);
  assert.equal(w.players[0].hp,4);
  for (let i=0; i<900 && w.enemies.includes(boss); i++) {
    const dodge = boss.attack>.3 && boss.attack<.4;
    step(w,[16 | (dodge ? 4 : 0)],1/60);
  }
  assert.equal(w.players[0].hp,4);
  assert.ok(!w.enemies.includes(boss));
  w.players[0].x=routes[3].length*cell-65;
  w.camera=w.players[0].x-1215;
  step(w,[0],1/60);
  assert.equal(w.scene,"outro");
  for(let i=0;i<310;i++) step(w,[16],1/60);
  assert.equal(w.scene,"end");
});
