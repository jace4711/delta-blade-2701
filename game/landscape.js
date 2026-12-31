// Sky, horizon, disk, distant slope, ridge, roofs, pines, weather.
const colors = [
  ["#ac4753", "#ffda93", "#fff3bf", "#b05c58", "#80444e", "#503448", "#30263b", "#ffd59c"],
  ["#131b43", "#91cfde", "#fffada", "#42628e", "#2b496b", "#193357", "#101e39", "#ffdf8a"],
  ["#65879e", "#fff6e4", "#ed6757", "#91a7b3", "#61778d", "#394860", "#1e334b", "#ffffff"],
  ["#391e3d", "#ff934e", "#ffcd67", "#9d4244", "#722c3c", "#411e33", "#25182c", "#ff972b"]
];
const width = 2048;
let scene;

function paint(mission) {
  const [sky, haze, sun, far, rock, roof, ink] = colors[mission];
  const night = mission === 1;
  const snow = mission === 2;
  const fire = mission === 3;
  let seed = mission + 1;
  function random() {
    seed = Math.imul(seed, 48271) >>> 0;
    return seed / 4294967296;
  }

  function layer(w) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = 720;
    return canvas.getContext("2d");
  }

  function wash(c, top, bottom, y, end) {
    const gradient = c.createLinearGradient(0, y, 0, end);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    c.fillStyle = gradient;
    c.fillRect(0, y, c.canvas.width, end - y);
  }

  const backdrop = layer(1280);
  wash(backdrop, sky, haze, 0, 510);
  const u = [912, 390, 780, 540][mission];
  const v = night ? 162 : 210;
  for (const radius of [220, 156, 119, 92]) {
    backdrop.fillStyle = radius === 92 ? sun : sun + "13";
    backdrop.beginPath();
    backdrop.arc(u, v, radius, 0, Math.PI * 2);
    backdrop.fill();
  }
  for (let i = 0; i < 310; i++) {
    const x = random() * 1280;
    const y = random() * 340;
    backdrop.fillStyle = i % 3 ? haze + "24" : sky + "30";
    backdrop.fillRect(x, y, 20 + random() * 240, random() * 3);
    if (night) {
      backdrop.fillStyle = sun;
      backdrop.fillRect(x, y, 1.5, 1.5);
    }
  }
  for (let i = 0; i < 40000; i++) {
    backdrop.fillStyle = i % 2 ? "#ffffff17" : "#17091218";
    backdrop.fillRect(random() * 1280, random() * 442, 1.5, 1);
  }

  const mountains = layer(width);
  const hills = layer(width);
  const trees = layer(width);
  function shape(c, color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.fill();
  }

  // Periodic ridgelines join at both tile edges.
  for (const c of [mountains, hills]) {
    const distant = c === mountains;
    const shade = distant ? far : rock;
    for (let x = 0; x < width; x += 3) {
      const a = x * 2 * Math.PI / width;
      const y = (distant ? 256 : 380) + 58 * Math.cos(3 * a) + 26 * Math.sin(7 * a)
        + 13 * Math.sin(21 * a) + 6 * Math.sin(61 * a) + random() * 8;
      c.fillStyle = shade;
      c.fillRect(x, y, 4, 720 - y);
      shape(c, haze + "1a", x, y, x - 60, y + 120, x + 7, y + random() * 45);
    }
    wash(c, haze + "00", haze, distant ? 270 : 400, distant ? 450 : 570);
  }
  const peak = night ? 876 : 512;
  shape(mountains, far, peak - 460, 410, peak - 185, 256, peak - 29, 117, peak + 18, 113,
    peak + 150, 234, peak + 453, 410);
  shape(mountains, rock + "78", peak + 3, 118, peak + 150, 234, peak + 453, 410,
    peak + 75, 302, peak + 100, 326, peak - 12, 162);
  for (let i = 0; i < 160; i++) {
    const dx = random() * 50 - 30;
    const run = (dx + 6) * (1.5 + random() * 4);
    const start = 115 + random() * 5;
    shape(mountains, haze + "ab", peak + dx, start, peak + dx + 5, start,
      peak + run, start + Math.abs(run) * 0.78 + random() * 48);
  }
  wash(mountains, haze + "00", haze, 265, 416);

  function pine(c, x, y, h, color) {
    const lean = h * (random() - 0.5) * 0.38;
    shape(c, color, x - h * 0.034, y, x + lean, y - h, x + h * 0.031, y);
    for (let i = 0; i < 14; i++) {
      const t = i / 18;
      const px = x + lean * (1 - t);
      const py = y - h * (1 - t);
      const branch = (i % 2 ? -1 : 1) * h * (0.05 + t * 0.36) * (0.6 + random());
      const end = py + h * random() * 0.11;
      shape(c, color, px, py + h * 0.1, px + branch, end, px, py + h * 0.13);
      for (let j = 0; j < 12; j++) {
        const r = random();
        const bx = px + branch * r;
        const by = py + (end - py) * r + h * ((1 - r) * 0.1 - random() * 0.04);
        c.beginPath();
        c.ellipse(bx, by, h * 0.07, h * (0.01 + random() * 0.025), -branch / h, 0, Math.PI * 2);
        c.fill();
        if (snow) {
          c.fillStyle = "#eff9ffbb";
          c.fillRect(bx - h * 0.04, by - h * 0.022, h * 0.08, 2);
          c.fillStyle = color;
        }
      }
    }
  }

  function pagoda(x, y, levels, size) {
    for (let i = 0; i < levels; i++) {
      const w = size * (1 - i * 0.09);
      const h = w * 0.46;
      hills.fillStyle = roof;
      hills.fillRect(x - w * 0.58, y - h, w * 1.16, h + 2);
      hills.fillStyle = night || fire ? "#ffbf65" : haze + "80";
      for (let j = -3; j <= 3; j++) hills.fillRect(x + j * w * 0.14, y - h * 0.66, w * 0.055, h * 0.39);
      y -= h;
      shape(hills, roof, x - w, y - 8, x - w * 0.68, y - 5, x, y - h,
        x + w * 0.68, y - 5, x + w, y - 8, x + w * 0.78, y + 2, x - w * 0.78, y + 2);
      if (snow) shape(hills, "#f4f2ef", x - w, y - 8, x, y - h, x - w * 0.52, y - 4);
      y -= h * 0.32;
    }
    if (levels > 1) shape(hills, roof, x - 3, y - 6, x, y - 62, x + 3, y - 6);
  }

  for (let i = 0; i < 175; i++) pine(hills, 70 + random() * (width - 140), 480, 34 + random() * 85, rock);
  for (const x of [360, 1080, 1690]) {
    const y = snow ? 348 : 447;
    shape(hills, roof, x - 230, 520, x - 135, y, x + 110, y, x + 222, 520);
    pagoda(x, y, fire ? 6 : snow ? 5 : 3, fire ? 88 : 61);
    if (fire || night) {
      for (let i = -3; i <= 3; i++) pagoda(x + i * 93, 493, 1, 54);
    }
    if (fire) {
      for (let j = 0; j < 90; j++) {
        const base = x + random() * 440 - 220;
        shape(hills, j % 2 ? "#ff6437ad" : "#ffbd50ba", base, 495, base + random() * 50, 330 + random() * 160, base + 23, 495);
      }
    }
  }
  wash(hills, haze + "00", haze, 435, 520);
  if (night) {
    hills.save();
    hills.translate(0, 1024);
    hills.scale(1, -1);
    hills.drawImage(hills.canvas, 0, 320, width, 192, 0, 320, width, 192);
    hills.restore();
    wash(hills, rock + "33", roof, 512, 720);
    for (let i = 0; i < 500; i++) {
      hills.fillStyle = haze + "44";
      hills.fillRect(random() * width, 512 + random() * 110, random() * 77, 1);
    }
  }
  for (const x of [232, 734, 1560]) {
    for (let j = 0; j < 8; j++) pine(trees, x + random() * 150, 620, 66 + random() * 157, roof);
    pine(trees, x, 600, 275 + random() * 132, ink);
  }
  return { mission, backdrop, mountains, hills, trees };
}

export function landscape(ctx, camera, time, mission) {
  if (scene?.mission !== mission) scene = paint(mission);
  ctx.save();
  ctx.drawImage(scene.backdrop.canvas, 0, 0);
  function scroll(layer, speed) {
    const x = -Math.round(camera * speed) % width;
    ctx.drawImage(layer.canvas, x, 0);
    ctx.drawImage(layer.canvas, x + (x > 0 ? -width : width), 0);
  }
  scroll(scene.mountains, 0.085);
  scroll(scene.hills, 0.23);
  scroll(scene.trees, 0.54);
  ctx.fillStyle = colors[mission][7];
  const snow = mission === 2;
  for (let i = 0; i < (snow ? 150 : 53); i++) {
    const drift = time * (22 + i % 17) + i * 271 + camera * 0.65;
    const x = 1310 + Math.sin(time + i) * 10 - (drift % 1340 + 1340) % 1340;
    const y = (i * 153 + time * (24 + i % 31)) % 660;
    ctx.globalAlpha = 0.55 + Math.sin(i + time * 3) * 0.38;
    ctx.fillRect(x, mission === 3 ? 660 - y : y, mission === 0 ? 6 : 2, i % 3 + 1);
  }
  ctx.restore();
}
