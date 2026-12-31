import hat from "./hat.js";

// Draw in local coordinates with the boots at y=0 and the hips at y=-31.
const ink = "#10121e";
const silk = "#f9ebc5";
const gold = "#e5ac58";
const colors = {
  ren: "#ff3b46", aya: "#3affe0", guard: "#dc8842",
  archer: "#efb955", ambush: "#b796d6", captain: "#f7f0db"
};
const paths = Object.create(null);

const hats = new Map();
function helmet(kind) {
  if (hats.has(kind)) return hats.get(kind);
  const canvas = document.createElement("canvas");
  canvas.width = hat[0].length;
  canvas.height = hat.length;
  const c = canvas.getContext("2d");
  const palette = { a:"#582841", o:"#b65e4d", h:"#fca956", m:colors[kind],
    k:"#18151b", b:"#242426", p:"#ff59ee", d:kind==="ren" ? "#841420" : "#125a9c", l:silk };
  hat.forEach((row,y) => [...row].forEach((pixel,x) => {
    if (pixel === ".") return;
    c.fillStyle = palette[pixel];
    c.fillRect(x,y,1,1);
  }));
  hats.set(kind,canvas);
  return canvas;
}

export function actor(ctx, kind, x, y, facing, pose, time) {
  const color = colors[kind];
  const captain = kind === "captain";
  const hero = kind === "ren" || kind === "aya";
  const run = pose === "run";
  const low = pose === "dash" || pose === "crouch";
  const slash = pose === "slash";
  const stride = Math.sin(time * 17);
  const flap = Math.sin(time * 12);
  const armor = hero ? "#2a364a" : captain ? "#921e29" : "#54303c";

  function paint(fill, path, stroke, width = 1) {
    const shape = paths[path] ??= new Path2D(path);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
  }

  ctx.save();
  ctx.translate(x, y);
  const size = captain ? 1.3 : 1;
  ctx.scale(facing * size, size);
  ctx.lineJoin = "round";
  if (pose === "dead") {
    ctx.translate(26, -8);
    ctx.rotate(-Math.PI / 2);
  }

  const lift = low ? 14 : run ? 5 - 4 * stride ** 2 : slash ? 5 : 0;
  ctx.translate(0, -31 + lift);
  // The trailing foot lifts only during the recovery half of each stride.
  for (const side of [-1, 1]) {
    const step = run ? stride * side : side;
    const raised = run ? Math.max(0, side * Math.cos(time * 17)) * 13 : 0;
    const footX = step * (run || low ? 24 : slash ? 21 : 14);
    const footY = 31 - lift - raised - (pose === "jump" && side > 0 ? 17 : 0);
    const knee = footX / 2 + (low || run || pose === "jump" ? 12 : 4);
    const kneeY = footY * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(knee, kneeY);
    ctx.lineTo(footX, footY - 4);
    ctx.lineWidth = 10;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.save();
    ctx.translate(footX, footY);
    paint(ink, "M-5 0V-6L5 -5L11 -2L10 0Z");
    ctx.rotate(Math.atan2(knee - footX, kneeY - footY) * -1 + Math.PI);
    paint(side > 0 ? armor : ink, "M-5 -5V-13L5 -14V-6Z");
    paint(side > 0 ? color : armor, "M-5 -8L5 -11V-9L-5 -7Z");
    ctx.restore();
  }

  ctx.rotate(low ? 0.94 : run ? 0.53 : slash ? 0.38 : pose === "hurt" ? -0.55 : 0.09);
  ctx.translate(0, Math.sin(time * 4) * 1.2);
  if (hero || captain) {
    ctx.save();
    ctx.translate(-4, -25);
    ctx.rotate((low ? -1 : run ? -0.6 : -0.32) + flap * 0.1);
    ctx.scale(run || low ? 1.26 : 1, 1 + flap * 0.29);
    paint(captain ? "#9e1b23" : color, "M0 -3Q-13 -9 -30 2T-58 -3L-50 7L-62 5Q-45 18 -25 8T0 4Z");
    ctx.rotate(0.26 + Math.cos(time * 12) * 0.13);
    paint(color, "M0 -2Q-20 9 -42 3Q-21 16 0 3Z");
    ctx.restore();
  }

  paint(ink, "M-10 -29L8 -28L12 -17L8 -6L17 5L2 8L-3 2L-17 6L-11 -9L-15 -20Z");
  paint(armor, "M-11 -24L-4 -28L8 -25L10 -16L4 -6L-6 -6Z");
  paint(ink, "M-9 -27L4 -6H8L-3 -27Z");
  paint(color, "M-13 -8L10 -10V-5L-12 -4Z");
  paint(gold, "M0 -9H5V-5H0Z");
  if (!hero) {
    paint(ink, "M-9 -25L-15 -26L-21 -12L-8 -11Z");
    paint(color, "M-10 -22L-16 -23L-17 -21L-10 -20ZM-10 -16L-18 -17L-19 -15L-10 -14Z");
  }
  ctx.save();
  ctx.translate(1, -35);
  ctx.rotate(low ? -0.75 : run ? -0.33 : 0);
  paint(ink, "M-11 2Q-12 -11 0 -10Q11 -10 10 0L8 8H-6Z");
  paint(armor, "M-10 -3Q-4 -12 7 -7L1 -6Z");
  paint(silk, "M0 -2L10 -3L9 1H4Z");
  paint(ink, "M6 -2H8V1H6Z");
  if (captain) {
    paint(silk, "M-5 -8L11 -6L15 0L9 -1L18 8L5 4L3 10L-4 4Z");
    paint("#be2231", "M-3 -6L9 -1L4 2Z");
    paint(ink, "M-18 -5L-10 -12Q0 -20 10 -10L15 -6L1 -7Z");
    paint(gold, "M4 -8L-14 -24L-6 -12L-15 -16L3 -6L17 -22L10 -18L12 -24Z");
  } else if (kind === "guard" || kind === "archer") {
    paint(ink, "M-22 -1L-3 -15H3L19 -3Z");
    paint(color, "M-21 -2L-3 -15L5 -13L-11 -4L17 -4L19 -2Z");
  } else if (kind === "ambush") {
    paint(color, "M-4 -9L10 -6L12 1L8 8L1 5Z");
    paint(ink, "M0 -4L10 -1L5 1Z");
  } else if (kind === "aya") {
    paint(ink, "M-8 -4Q-23 -16 -27 -4T-42 -2Q-25 12 -20 2T-8 1Z");
    paint(color, "M-13 -7L-10 -6L-12 1L-15 0Z");
  }
  if (hero) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(helmet(kind),-35,-23,60,32);
  }
  paint(color, "M-12 5L8 7L10 12L-8 11Z");
  ctx.restore();

  ctx.translate(0, -20);
  if (kind === "archer") {
    const draw = pose === "draw";
    ctx.rotate(draw ? 0.36 : 0.85);
    paint(null, "M-3 1L24 0", ink, 8);
    paint(null, "M20 -28Q39 0 20 28", gold, 3);
    paint(null, draw ? "M20 -28L-3 0L20 28" : "M20 -28V28", silk);
    if (draw) paint(silk, "M-5 -1H36V-4L46 0L36 4V1H-5Z");
  } else {
    if (slash) {
      ctx.rotate(-0.34);
      paint(color, "M-7 -71Q118 -68 86 28Q91 -54 -7 -71Z");
      paint(silk, "M40 -57Q111 -23 80 42Q124 -18 40 -57Z");
    } else {
      ctx.rotate(pose === "draw" ? -1.56 : run || low ? 2.35 : 0.38);
    }
    paint(null, "M-3 -2L8 5L21 0", ink, 9);
    paint(armor, "M-5 -5L6 -4L11 2L5 5L-5 2Z");
    paint(gold, "M16 -4L19 -5L21 4L18 5ZM25 -7H28V7H25Z");
    paint(silk, "M28 -2Q59 -1 83 -8Q79 -1 57 1L28 2Z", ink, 0.8);
  }
  ctx.restore();
}
