import { landscape } from "./landscape.js";
import { actor } from "./actors.js";
import { missions } from "../sim/missions.js";
import { routes, cell, ground } from "../sim/campaign.js";

const ink = "#0b0d1b", paper = "#e6ecff", gold = "#ffe27a", red = "#bc362b";
export function render(c,w,now,index,paused) {
  const m = w?.index ?? index;
  const t = w?.time ?? now;
  const camera = w?.camera ?? t*24;
  landscape(c,camera,t,m);
  function box(x,y,width,height,color) {
    c.fillStyle = color;
    c.fillRect(x,y,width,height);
  }
  function label(text,x,y,size,color=paper,align="center") {
    c.fillStyle = color;
    c.textAlign = align;
    c.font = "bold "+size+"px monospace";
    c.fillText(text.toUpperCase(),x,y,1210);
  }
  function path(d,color) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  function disk(x,y,r,color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fill();
  }
  function gate(x,lit) {
    c.save();
    c.translate(x,ground);
    for (const side of [-68,68]) {
      box(side-8,-206,16,206,red);
      box(side-9,-45,18,45,ink);
      box(side-12,-201,24,12,ink);
    }
    box(-106,-178,212,10,red);
    box(-117,-212,234,12,red);
    path("M-142 -237 Q0 -206 142 -237 L125 -211 H-125Z",ink);
    box(-3,-168,6,41,ink);
    if (lit) disk(0,-108,52,"#ffe68060");
    disk(0,-108,30,ink);
    disk(0,-108,25,lit ? paper : gold);
    disk(0,-108,19,lit ? gold : "#75404a");
    c.restore();
  }

  if (!w || w.scene !== "play") {
    const finale = w?.scene === "end";
    const out = w?.scene === "outro" || finale;
    const age = w?.age ?? now;
    box(0,550,1280,170,ink);
    box(0,550,1280,5,gold);
    if (!w || m === 3 || m === 0) gate(945,out);
    if (w && m===1) {
      for (let j=0;j<11;j++) {
        const x = 60+j*121;
        const y = 220+Math.sin(j*.7+age)*20;
        box(x-2,90,4,y-90,ink);
        disk(x,y,40,"#ffb75135");
        disk(x,y,21,"#ed5d32");
        box(x-12,y-20,24,5,ink);
        box(x-12,y+16,24,5,ink);
      }
      box(0,508,1280,46,"#23475d");
      for (let j=0;j<40;j++) box((j*271+age*35)%1280,511+j*19%39,38,2,"#ffc57588");
    }
    if (w && m===2) {
      for (let j=0;j<10;j++) {
        box(740+j*58,300,55,250,"#432f37");
        box(740+j*58,300,55,8,paper);
      }
      path("M970 300L948 377L975 390L939 525L999 381L966 369L992 300Z",ink);
      if (out) {
        box(0,539,1280,6,gold);
        disk(Math.min(963,age*200),540,14,"#ff6421");
      }
    }
    if (!w || m===3 || (m===0 && !out)) {
    c.save();
    c.translate(945,382);
    c.rotate(Math.sin(age*4)*(out && age>2 ? .18 : .03));
    path("M-44 80 L-35 66 V27 Q0 -10 35 27 V66 L44 80Z","#563232");
    box(-41,68,82,8,gold);
    disk(0,83,7,gold);
    c.restore();
    }
    if (w && m===0 && out) {
      for (let j=0;j<12;j++) disk(945+Math.sin(j+age)*19,350-(j*20+age*32)%239,16+j*2,"#45324470");
    }
    const strike = out && m===3 && age>2;
    const x = !w ? 808 : 470+Math.min(383,age*186);
    c.save();
    c.translate(x,550);
    c.scale(2,2);
    actor(c,"ren",0,0,1,strike ? "slash" : w && age<2 ? "run" : "idle",t);
    c.restore();
    if (!w) return;
    if (!out && (m===0 || m===3)) actor(c,"captain",1000+age*72,550,1,"run",t);
    if (m===1 || (m===3 && out)) {
      const boat = 148+Math.min(age,6)*49;
      c.save();
      c.translate(boat,534);
      path("M-120 -22 Q0 2 120 -22 L80 16 H-80Z",ink);
      actor(c,"aya",0,0,1,"idle",t);
      c.restore();
    }
    if (strike) {
      c.strokeStyle = paper;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(945,440,((age-2)*220)%460,0,Math.PI*2);
      c.stroke();
    }
    box(0,0,1280,93,ink);
    label(finale ? "CHAPTER I   /   COMPLETE" : "I    ·    "+missions[m].title,640,61,36);
    label(finale ? "The valley wakes.     ◆     Next — The Drowned Road" :
      missions[m][out ? "outro" : "intro"],640,628,27);
    label(finale ? "Leave to return to the chapter menu" : "J   /   SKIP   ·   HOST",640,683,16,gold);
    return;
  }

  const route = routes[m];
  const first = Math.floor(camera/cell);
  for (let i=first; i<=first+4 && i<route.length; i++) {
    const tile = route[i];
    const x = (i+.5)*cell-camera;
    if (tile === "p") {
      box(x-160,691,320,29,"#611f32");
      for (let j=-160;j<160;j+=20) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(x+j,700);
        c.lineTo(x+j+10,652);
        c.lineTo(x+j+20,700);
        c.fill();
      }
      label("W  ·  W   +   K",x,632,19,paper);
      continue;
    }
    box(x-160,ground,321,130,ink);
    if (m===1) {
      for (let j=-155;j<160;j+=32) box(x+j,595,29,27,"#643b3e");
      box(x-152,530,10,65,ink);
      disk(x-147,529,13,"#ff9757");
      box(x-147,540,321,4,ink);
    }
    if (m===2) {
      for (let j=0;j<12;j++) box(x-160+j*26,581+j%5,31,12,paper);
    }
    if (m===3) {
      for (let j=0;j<8;j++) box(x-155+j*40,618,20,28,j%3 ? "#ad3b28" : gold);
    }
    box(x-160,ground,321,6,m===2 ? paper : "#ce8d5b");
    for (let j=0;j<16;j++) box(x-160+j*20,597,17,4+j*13%19,"#493040");
    if (tile === "s") {
      gate(x,w.checkpoint >= x+camera);
      label(w.checkpoint >= x+camera ? "◆" : "GATHER",x,340,19,ink);
    }
    if ("ar".includes(tile)) {
      c.save();
      c.translate(x,ground-(tile==="a"?190:124));
      for (const side of [-123,112]) {
        box(side,0,12,190,"#3b2430");
        box(side-3,22,18,12,red);
      }
      if (tile==="a") {
        path("M-120 0L120 185H100L-120 15 M120 0L-120 185H-100L120 15",ink);
        box(-106,-114,8,114,ink);
        box(98,-114,8,114,ink);
        path("M-154 -138 Q-93 -110 0 -170 Q98 -110 154 -138 L125 -110 H-125Z",ink);
        box(-119,-112,238,6,red);
        disk(78,-85,14,"#ff7042");
      }
      path("M-160 -10 Q0 8 160 -10 L140 16 H-140Z",ink);
      box(-150,0,300,4,gold);
      c.restore();
    }
    if (tile === "b") {
      for (let j=0;j<72;j++) {
        const stem = x-158+j*4.4;
        const h = 36+j*31%53;
        c.save();
        c.translate(stem,590);
        c.rotate(.19*Math.sin(t*2+j*.32));
        box(0,-h,4,h,"#414435");
        box(0,-h,5,16,gold);
        c.restore();
      }
    }
  }
  for (const e of w.enemies) {
    const x = e.x-camera;
    if (x < -150 || x > 1430) continue;
    if (e.kind === "ambush" && !e.alert && e.attack<=0) {
      disk(x,579,15,ink);
      box(x-8,574,16,3,"#ef8a79");
      continue;
    }
    if (e.kind === "archer") {
      c.save();
      c.translate(x,e.y-55);
      c.scale(e.face,1);
      path("M0 0 L580 245 H160Z",e.alert ? "#fc42294d" : "#ffdc7340");
      c.restore();
    }
    if (e.kind === "captain" && e.attack>0) {
      box(x-148,e.y-9,296,9,"#d52847");
      box(x-148,e.y-9,296*(1-e.attack/.58),9,paper);
    }
    actor(c,e.kind,x,e.y,e.face,e.pose,t);
    if (e.hurt>0) {
      for (let j=0;j<9;j++) {
        const r = (.2-e.hurt)*280;
        box(x+Math.cos(j*7)*r,e.y-42+Math.sin(j*7)*r,8,4,gold);
      }
    }
    if (e.alert) label(e.attack>0 ? "!" : "◆",x,e.y-103,25,"#ff3f28");
    if (e.kind === "captain") {
      box(x-70,e.y-130,140,7,ink);
      box(x-70,e.y-130,140*e.hp/(w.players.length===2?24:15),7,red);
    }
  }
  for (const a of w.arrows) {
    c.save();
    c.translate(a.x-camera,a.y);
    c.rotate(Math.atan2(a.vy,a.vx));
    box(-32,-2,35,4,ink);
    path("M-4 -6L10 0L-4 6Z",paper);
    c.restore();
  }
  w.players.forEach((p,i) => {
    if (p.pose==="dash") {
      for (let j=1;j<=3;j++) {
        c.save();
        c.globalAlpha = .36/j;
        actor(c,p.kind,p.x-camera-j*28*p.face,p.y,p.face,p.pose,t);
        c.restore();
      }
    }
    if (p.hidden) label("HIDDEN",p.x-camera,p.y-80,17,paper);
    c.save();
    c.globalAlpha = p.hidden ? .54 : p.hurt>0 ? .7 : 1;
    actor(c,p.kind,p.x-camera,p.y,p.face,p.pose,t);
    c.restore();
    const x = 36+i*236;
    box(x-14,20,222,74,"#090f29ed");
    label(i ? "AYA" : "REN",x,51,19,i ? "#6df0e4" : "#ff8364","left");
    for (let j=0;j<6;j++) box(x+66+j*22,38,18,13,j<p.hp ? paper : "#59414a");
    box(x,70,194*(1-Math.max(0,p.cooldown)/1.6),5,gold);
  });
  box(508,20,625,74,"#090f29ed");
  label(missions[m].title,531,53,22,paper,"left");
  label("MIRRORS  "+(route.slice(0,Math.ceil(w.checkpoint/cell)).split("s").length-1)+" / 4    ·    SILENT  "+w.silent,1106,52,16,gold,"right");
  box(531,70,575,4,"#5b4252");
  box(531,70,575*w.players[0].x/(route.length*cell),4,gold);
  label(first<5 ? "A D   Move     /     W W   Double jump     /     S   Sneak in reeds     /     J   Strike     /     K   Dash" :
    w.enemies.some(e => e.kind==="captain" && Math.abs(e.x-camera)<1300) ? "Break the White Crane’s guard    ◆    Dash through his swing" :
    w.players.length===2 ? "Gather at each mirror    ◆    Move east →" : "Light the mirrors    ◆    Move east →",640,683,20);
  if (paused) {
    box(0,0,1280,720,"#100e1cca");
    label("Paused    /    Esc to resume",640,370,37);
  }
}
