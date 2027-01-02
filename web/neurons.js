// Local diagnostics only. Each hidden light counts one contiguous group of ReLUs.
const fighters = ["#28baff", "#ff951c", "#27dc75", "#ff50aa", "#ffdc39", "#ff424e", "#e2edf9", "#ac79ff"];
const inputs = ["#28f5ff", "#fd54de", "#ffc544", "#b18aff", "#85ed90", "#4d9fff", "#ff7b43", "#5ef2bd"];
const actions = ["CLOSE", "RETREAT", "JUMP", "DOWN", "ATTACK", "THROW"];
const outputs = ["#48e6fc", "#48e6fc", "#9efa90", "#9efa90", "#ff6984", "#fe91e3"];

export function watchNeurons(canvas, game) {
  const panel = document.createElement("canvas");
  panel.width = 644;
  panel.height = 440;
  panel.style.cssText = "inset:auto auto 5% 1.56%;width:min(90vw, max(25.16vw, 270px), 62vh);height:auto;opacity:.4;pointer-events:none;z-index:2";
  panel.setAttribute("role", "img");
  const ctx = panel.getContext("2d");
  ctx.scale(2, 2);
  window.addEventListener("keydown", event => {
    if (canvas.fight !== "1" || event.key !== "F6" || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) game.tell(8, 422, 9, 422);
  });
  canvas.addEventListener("fight", event => { if (!event.detail) panel.remove(); });
  canvas.neurons = data => {
    if (!data) return panel.remove();
    const report = JSON.parse(data);
    const count = report.active.reduce((a, b) => a + b, 0).toLocaleString("en-US");
    panel.setAttribute("aria-label", `CPU ${report.seat + 1} neuron map, ${count} of ${report.total.toLocaleString("en-US")} active`);
    draw(ctx, report, count);
    if (!panel.isConnected) canvas.after(panel);
  };
}

function draw(c, report, count) {
  const accent = fighters[report.seat];
  c.fillStyle = "#050917";
  c.fillRect(0, 0, 322, 220);
  c.fillStyle = accent;
  c.fillRect(0, 0, 322, 2);
  c.font = "bold 13px Menlo, monospace";
  c.fillText(`◉ CPU ${report.seat + 1}`, 11, 21);
  c.fillStyle = "#e9f4ff";
  c.fillText("NEURON MAP", 231, 21);
  c.font = "bold 11px Menlo, monospace";
  c.fillText("[ ] SWITCH", 244, 212);
  c.fillStyle = "#52ffe0";
  c.fillText(count, 11, 212);
  c.fillStyle = "#cedcf0";
  c.fillText(`/ ${report.total.toLocaleString("en-US")} ACTIVE`, 56, 212);
  c.save();
  c.translate(11, 30);
  c.font = "bold 10px Menlo, monospace";
  c.textAlign = "center";
  c.strokeStyle = "#bccde85c";
  c.setLineDash([3, 3]);
  for (const [x, width, label] of [[1, 50, "INPUT"], [94, 72, "HIDDEN"], [216, 83, "OUTPUT"]]) {
    c.fillText(label, x + width / 2, 11);
    c.strokeRect(x + .5, 19.5, width, 141);
  }
  c.setLineDash([]);
  const left = inputs.map((color, i) => [26, 32 + i * 16.5, color,
    Math.min(1, Math.max(...report.inputs.slice(i * 4, i * 4 + 4).map(Math.abs)) / 16)]);
  const hidden = report.active.map((n, i) => [130, 32 + i * 16.5, "#ffca48", n * report.active.length / report.total]);
  const peak = Math.max(1, ...report.outputs);
  const right = report.outputs.map((n, i) => [232, 38 + i * 20.5, outputs[i], Math.max(0, n) / peak]);
  c.lineWidth = .75;
  for (const [from, to] of [[left, hidden], [hidden, right]]) {
    for (const [x, y, color, strength] of from) {
      for (const [tx, ty, , target] of to) {
        c.globalAlpha = .115 + .52 * strength * target;
        c.strokeStyle = strength * target > .25 ? color : "#bad2ff";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(tx, ty);
        c.stroke();
      }
    }
  }
  c.lineWidth = 1;
  for (const [x, y, color, strength] of [...left, ...hidden, ...right]) {
    c.globalAlpha = 1;
    c.beginPath();
    c.arc(x, y, 5.6, 0, 2 * Math.PI);
    c.fillStyle = "#0a1023";
    c.fill();
    c.strokeStyle = color;
    c.stroke();
    c.globalAlpha = .12 + .88 * strength;
    c.fillStyle = color;
    c.fill();
    if (strength > .15) {
      c.beginPath();
      c.arc(x, y, 1 + strength * 2.3, 0, 2 * Math.PI);
      c.fillStyle = "#fffadf";
      c.fill();
    }
  }
  c.globalAlpha = 1;
  c.textAlign = "left";
  right.forEach(([, y, color, strength], i) => {
    c.fillStyle = strength > .1 ? color : "#ccd6ed";
    c.fillText(actions[i], 244, y + 3);
  });
  c.restore();
}
