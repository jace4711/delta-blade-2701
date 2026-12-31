// Music to choose from. Nothing here is in the game yet, except the two pieces marked "current".
// `synth` does the same as `playlet.synth`, so a piece that is picked can move to game/sounds.blood
// number for number and sound the same.
export const RATE = 22050;

function waveAt(wave, x) {
  const t = x - Math.floor(x);
  if (wave === "sine") {
    const h = t < 0.5 ? t * 2 : t * 2 - 1;
    const y = 16 * h * (1 - h) / (5 - 4 * h * (1 - h));
    return t < 0.5 ? y : -y;
  }
  if (wave === "triangle") return t < 0.5 ? 4 * t - 1 : 3 - 4 * t;
  if (wave === "saw") return 2 * t - 1;
  return t < 0.5 ? 0.6 : -0.6;
}

/** Mixes tones into a loop. With `wrap`, what rings past the end goes on at the start. */
function synth(tones, seconds, wrap) {
  const size = Math.floor(seconds * RATE);
  const long = Math.max(seconds, ...tones.map(t => t.after + t.seconds));
  const out = new Float32Array(Math.floor(long * RATE) + 1);
  let seed = 5;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (const t of tones) {
    const n = Math.floor(t.seconds * RATE);
    const start = Math.floor(t.after * RATE);
    let turns = 0, low = 0, hold = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n, at = i / RATE;
      let pitch = t.from + (t.to - t.from) * k;
      if (t.wobble > 0) pitch *= 1 + t.wobbleBy * waveAt("sine", at * t.wobble);
      const before = Math.floor(turns);
      turns += pitch / RATE;
      let v;
      if (t.wave === "noise") {
        if (Math.floor(turns) !== before) hold = random() * 2 - 1;
        v = hold;
      } else v = waveAt(t.wave, turns);
      if (t.dull > 0) {
        low += (v - low) * Math.min(1, (t.dull + (t.dullTo - t.dull) * k) * 6.2832 / RATE);
        v = low;
      }
      const left = 1 - k;
      let env = left;
      if (t.fade >= 2) env *= left;
      if (t.fade >= 3) env *= left;
      if (at < t.swell) env *= at / t.swell;
      out[start + i] += v * env * t.volume;
    }
  }
  if (wrap) for (let i = size; i < out.length; i++) out[i % size] += out[i];
  const loop = out.slice(0, size);
  let most = 0;
  for (const v of wrap ? loop : out) most = Math.max(most, Math.abs(v));
  if (most > 0.95) for (let i = 0; i < size; i++) loop[i] *= 0.95 / most;
  return loop;
}

const tone = (wave, from, to, seconds, volume, after, more) =>
  ({ wave, from, to, seconds, volume, after, swell: 0.005, wobble: 0, wobbleBy: 0, dull: 0, dullTo: 0, fade: 2, ...more });
/** The pitch of a note, in half tones above the A of 110 Hz. */
const note = n => 110 * 2 ** (n / 12);
const range = n => [...Array(n).keys()];

// Instruments. Each gives a list of tones.
const hiss = (from, to, seconds, volume, after, more) =>
  [tone("noise", 11000, 11000, seconds, volume, after, { dull: from, dullTo: to, ...more })];
const kick = (at, v) => [
  tone("sine", 170, 36, 0.26, v, at, { swell: 0.001 }),
  tone("triangle", 900, 120, 0.02, v * 0.5, at, { swell: 0.001 }),
];
const snare = (at, v) => [
  ...hiss(5200, 900, 0.24, v, at),
  tone("triangle", 240, 130, 0.13, v * 0.9, at, { swell: 0.001 }),
  ...hiss(1800, 500, 0.34, v * 0.35, at + 0.02),
];
const hat = (at, v, seconds = 0.03) => hiss(10500, 8500, seconds, v, at);
const growl = (n, at, seconds, v, open) => [
  tone("sine", note(n), note(n), seconds, v * 1.6, at, { fade: 0.8 }),
  tone("saw", note(n) * 1.006, note(n) * 1.006, seconds, v * 0.42, at, { dull: open, dullTo: 170, fade: 1 }),
  tone("saw", note(n) * 0.994, note(n) * 0.994, seconds, v * 0.42, at, { dull: open * 0.7, dullTo: 150, fade: 1 }),
];
const taiko = (at, v, pitch = 1) => [
  tone("sine", 125 * pitch, 52 * pitch, 0.6, v, at, { swell: 0.001 }),
  tone("triangle", 210 * pitch, 85 * pitch, 0.16, v * 0.5, at, { swell: 0.001 }),
  ...hiss(1500 * pitch, 250, 0.09, v * 0.6, at),
];
const rim = (at, v) => [
  tone("triangle", 1700, 1150, 0.03, v, at, { swell: 0.001 }),
  ...hiss(6000, 2500, 0.03, v * 0.6, at),
];
/** A plucked string: bright at first, dull right after. */
const pluck = (n, at, v, seconds = 0.9) => [
  tone("saw", note(n) * 1.012, note(n), seconds, v, at, { dull: 4200, dullTo: 300, fade: 3, swell: 0.002 }),
  tone("triangle", note(n), note(n), seconds * 1.2, v * 0.9, at, { fade: 3, swell: 0.002 }),
];
/** A bamboo flute, with some breath in it. */
const flute = (n, at, seconds, v) => [
  tone("sine", note(n) * 0.985, note(n), 0.12, v * 0.5, at, { swell: 0.05, fade: 1 }),
  tone("sine", note(n), note(n), seconds, v, at, { swell: 0.09, wobble: 5, wobbleBy: 0.007, fade: 1 }),
  tone("triangle", note(n + 12), note(n + 12), seconds, v * 0.14, at, { swell: 0.12, wobble: 5, wobbleBy: 0.007, fade: 1 }),
  ...hiss(3000, 1800, Math.min(seconds, 0.5), v * 0.22, at, { swell: 0.04 }),
];
const lead = (n, at, seconds, v, open = 3600) => [1.004, 0.996].map(apart =>
  tone("saw", note(n) * apart, note(n) * apart, seconds, v, at,
    { dull: open, dullTo: open * 0.35, fade: 1, swell: 0.01, wobble: 5.5, wobbleBy: 0.004 }));
/** Soft saws that open slowly. `notes` is a chord. */
const pad = (notes, at, seconds, v, open = 1100) => notes.flatMap(n => [1.005, 0.995].map(apart =>
  tone("saw", note(n) * apart, note(n) * apart, seconds, v, at,
    { swell: seconds * 0.35, dull: open * 0.4, dullTo: open, fade: 1 })));
const bell = (n, at, v, seconds = 1.8) => [
  tone("sine", note(n), note(n), seconds, v, at, { fade: 3, swell: 0.002 }),
  tone("sine", note(n) * 2.76, note(n) * 2.75, seconds * 0.4, v * 0.35, at, { fade: 3, swell: 0.001 }),
];
/** A short guitar chord with a lot of drive: root, fifth, octave. */
const chug = (n, at, seconds, v, open = 2600) => [
  tone("saw", note(n) * 1.005, note(n) * 1.005, seconds, v, at, { dull: open, dullTo: open * 0.4, fade: 1, swell: 0.002 }),
  tone("square", note(n + 7), note(n + 7), seconds, v * 0.7, at, { dull: open, dullTo: open * 0.4, fade: 1, swell: 0.002 }),
  tone("saw", note(n + 12) * 0.995, note(n + 12) * 0.995, seconds, v * 0.6, at, { dull: open, dullTo: open * 0.4, fade: 1, swell: 0.002 }),
];
const crash = (at, v) => hiss(9500, 3000, 1.4, v, at);
const rise = (at, seconds, v) => hiss(600, 8000, seconds, v, at, { swell: seconds * 0.9 });
const echo = (times, gap, make) => range(times).flatMap(i => make(i * gap, 1 / (1 + i * 1.4)));

/** Collects tones on a grid of sixteenths. `_` is a rest. */
function piece(bpm, bars, write) {
  const step = 15 / bpm;
  const tones = [];
  write((...lists) => { for (const list of lists) for (const t of list) tones.push(t); }, (bar, k = 0) => (bar * 16 + k) * step, step);
  return { tones, seconds: bars * 16 * step, wrap: true };
}
const _ = null;

// The two that the game has now, as they are in game/sounds.blood.
function currentMenu() {
  const beat = 0.4, tones = [];
  const roots = [-20, -20, -20, -20, -24, -24, -22, -13];
  const cold = [16, _, _, 19, _, 23, _, _, 21, _, _, 19, _, 14, _, _];
  roots.forEach((root, bar) => {
    const at = bar * 4 * beat;
    tones.push(...growl(root, at, beat * 3.95, 0.2, 420));
    for (const n of [12, 19, 24]) tones.push(tone("triangle", note(root + n), note(root + n), beat * 3.95, 0.075, at, { swell: 0.6, fade: 1, dull: 900, dullTo: 500 }));
    tones.push(...kick(at, 0.34), ...kick(at + beat * 0.75, 0.2));
    for (const k of range(8)) {
      const n = cold[(bar % 2) * 8 + k], when = at + k * beat / 2;
      if (n !== _) for (const e of range(3)) {
        const late = when + e * beat * 0.75;
        if (late < beat * 31) tones.push(tone("triangle", note(n), note(n), 0.5, 0.09 / (1 + e * 1.4), late));
      }
    }
    if (bar % 4 === 3) tones.push(...hiss(500, 5000, beat * 2.6, 0.1, at + beat * 1.4, { swell: beat * 2.4 }));
  });
  return { tones, seconds: beat * 32, wrap: false };
}
function currentFight() {
  const beat = 0.4, s = beat / 4, tones = [];
  const roots = [-20, -20, -20, -17, -20, -20, -24, -22, -20, -20, -17, -15, -24, -24, -22, -13];
  const bass = [0, _, 0, _, _, 0, _, 12, 0, _, _, 0, 10, _, 12, _];
  const riff = [16, _, _, 16, _, _, 19, _, 16, _, 14, _, 11, _, 14, _, 16, _, _, 16, _, _, 21, _, 22, _, 21, _, 19, _, 14, _];
  roots.forEach((root, bar) => {
    const at = bar * 4 * beat;
    for (const k of range(16)) {
      const when = at + k * s;
      if (bass[k] !== _) tones.push(...growl(root + bass[k], when, s * 1.7, 0.25, bar >= 8 ? 1700 + (k % 5) * 260 : 750 + bar * 90));
      if (bar >= 4 && k % 2 === 0) tones.push(...hiss(10500, 8000, k % 8 === 4 ? 0.09 : 0.03, k % 4 === 2 ? 0.17 : 0.1, when));
      if (bar >= 8 && k % 4 === 3) tones.push(...hiss(10500, 9000, 0.02, 0.04, when));
      const n = riff[(bar % 2) * 16 + k];
      if (n !== _ && bar >= 4) {
        for (const apart of [1.004, 0.996]) tones.push(tone("saw", note(n) * apart, note(n) * apart, s * 2.2, bar >= 8 ? 0.085 : 0.055, when, { dull: 3200, dullTo: 700 }));
        if (bar >= 12) tones.push(tone("square", note(n + 12), note(n + 12), s * 1.4, 0.035, when, { dull: 4200, dullTo: 1500 }));
      }
    }
    for (const k of [0, 0.75, 2.5]) tones.push(...kick(at + k * beat, 0.72));
    if (bar >= 8) tones.push(...kick(at + 3.25 * beat, 0.42));
    tones.push(...snare(at + 2 * beat, bar < 4 ? 0.26 : 0.4));
    if (bar % 4 === 0) tones.push(...hiss(9000, 3000, 1.1, 0.14, at));
    if (bar % 8 === 7) {
      for (const k of range(8)) tones.push(...hiss(3800, 1200, 0.08, 0.1 + k * 0.025, at + (2 + k * 0.25) * beat));
      tones.push(...hiss(700, 8000, beat * 1.9, 0.12, at + beat * 2, { swell: beat * 1.7 }));
    }
  });
  return { tones, seconds: beat * 64, wrap: false };
}

// Fight: night drive synths. A minor, with a tune that one can hum.
const neonRonin = () => piece(124, 16, (add, at, s) => {
  const chords = [[0, 3], [0, 3], [-4, 4], [-2, 4], [0, 3], [0, 3], [-4, 4], [-5, 4]];
  const tune = [[0, 24, 6], [6, 27, 2], [8, 26, 4], [12, 22, 4], [16, 24, 10], [28, 19, 4], [32, 20, 6], [38, 24, 2], [40, 27, 6], [46, 26, 2], [48, 26, 8], [56, 22, 4], [60, 26, 4],
    [64, 31, 6], [70, 29, 2], [72, 27, 4], [76, 29, 4], [80, 24, 12], [92, 27, 4], [96, 27, 6], [102, 24, 2], [104, 20, 4], [108, 24, 4], [112, 23, 8], [120, 26, 8]];
  for (const bar of range(16)) {
    const [root, third] = chords[bar % 8];
    const arp = [0, third, 7, 12, 7, third];
    for (const k of range(16)) {
      const when = at(bar, k);
      if (k % 4) add(growl(root - 12 + (k % 4 === 3 ? 12 : 0), when, s * 1.1, 0.2, bar >= 8 ? 1900 : 1100));
      add([tone("square", note(root + 24 + arp[k % 6]), note(root + 24 + arp[k % 6]), s * 1.5, bar >= 8 ? 0.045 : 0.075, when, { dull: 1200 + (bar % 8) * 300, dullTo: 600 })]);
      if (k % 4 === 2) add(hat(when, 0.17, 0.09)); else add(hat(when, 0.06));
    }
    for (const k of [0, 4, 8, 12]) add(kick(at(bar, k), 0.7));
    for (const k of [4, 12]) add(snare(at(bar, k), 0.36));
    add(pad([root + 12, root + 12 + third, root + 19], at(bar), s * 17, 0.022, 1600));
    if (bar % 8 === 0) add(crash(at(bar), 0.16));
    if (bar % 8 === 7) { add(rise(at(bar, 8), s * 8, 0.12)); for (const k of [13, 14, 15]) add(snare(at(bar, k), 0.14 + (k - 12) * 0.05)); }
  }
  for (const [k, n, long] of tune) add(lead(n, at(8, k), long * s * 1.15, 0.1), echo(2, s * 3, (t, v) => lead(n, at(8, k) + t + s * 3, long * s * 0.8, 0.028 * v, 2000)));
});

// Fight: war drums and a plucked koto, in an old Japanese scale (D E F A B flat).
const taikoStorm = () => piece(108, 16, (add, at, s) => {
  const big = [[0, 1], [3, 0.6], [6, 0.9], [8, 0.7], [11, 0.6], [12, 1], [14, 0.7]];
  const small = [2, 4, 5, 7, 10, 13, 15];
  const koto = [[0, 29], [3, 25], [4, 24], [6, 20], [8, 19], [10, 20], [12, 24], [16, 17], [19, 19], [20, 20], [22, 24], [24, 25], [26, 24], [28, 20], [30, 19],
    [32, 24], [34, 25], [36, 29], [40, 31], [42, 32], [44, 31], [46, 29], [48, 25], [50, 24], [52, 20], [54, 19], [56, 17], [60, 12], [62, 13]];
  const wind = [[0, 29, 12], [12, 32, 4], [16, 31, 8], [24, 29, 4], [28, 25, 4], [32, 24, 16], [48, 25, 4], [52, 24, 4], [56, 20, 8],
    [64, 36, 12], [76, 37, 4], [80, 36, 8], [88, 32, 8], [96, 31, 8], [104, 32, 4], [108, 31, 4], [112, 29, 16]];
  const roots = [-19, -19, -19, -23, -19, -19, -16, -12];
  for (const bar of range(16)) {
    for (const [k, v] of big) add(taiko(at(bar, k), 0.62 * v));
    if (bar >= 2) for (const k of small) add(taiko(at(bar, k), 0.2, 1.9));
    if (bar >= 4) { for (const k of range(8)) add(hat(at(bar, k * 2), k % 2 ? 0.1 : 0.05)); add(rim(at(bar, 4), 0.32), rim(at(bar, 12), 0.38)); }
    if (bar >= 8) add(snare(at(bar, 4), 0.2), snare(at(bar, 12), 0.26));
    add(growl(roots[bar % 8], at(bar), s * 11, 0.2, 700), growl(roots[bar % 8], at(bar, 12), s * 4, 0.18, 1000));
    if (bar % 4 === 3) for (const k of range(6)) add(taiko(at(bar, 10 + k), 0.25 + k * 0.06, 1.35));
    if (bar % 8 === 0) add(crash(at(bar), 0.16), bell(-7, at(bar), 0.2, 4));
  }
  for (const part of range(4)) for (const [k, n] of koto) add(pluck(n, at(part * 4, k), part < 2 ? 0.17 : 0.13), part % 2 ? pluck(n - 12, at(part * 4, k), 0.09) : []);
  for (const [k, n, long] of wind) add(flute(n, at(8, k), long * s * 1.1, 0.17));
});

// Fight: drum and bass, as fast as the swords. F minor, with a quiet part before it drops.
const razorRush = () => piece(172, 32, (add, at, s) => {
  const roots = [-16, -16, -13, -18, -16, -16, -20, -18];
  const ring = [20, 27, 23, 32, 27, 35, 32, 27];
  const tune = [[0, 32, 12], [12, 35, 4], [16, 34, 12], [28, 30, 4], [32, 32, 20], [56, 27, 8], [64, 28, 12], [76, 32, 4], [80, 35, 8], [88, 37, 8], [96, 39, 14], [112, 37, 8], [120, 34, 8]];
  for (const bar of range(32)) {
    const root = roots[(bar >> 1) % 8], full = bar >= 8, last = bar >= 24;
    if (full || bar >= 4) {
      add(kick(at(bar, 0), 0.75), kick(at(bar, 10), 0.68), snare(at(bar, 4), 0.42), snare(at(bar, 12), 0.42));
      if (full) { for (const k of [7, 9, 15]) add(snare(at(bar, k), 0.09)); if (bar % 2) add(kick(at(bar, 7), 0.4)); }
    }
    for (const k of range(16)) if (k % 2 === 0) add(hat(at(bar, k), k % 4 === 2 ? 0.15 : 0.08, k === 14 ? 0.1 : 0.03)); else if (full) add(hat(at(bar, k), 0.035));
    if (full) {
      const bits = bar % 4 === 3 ? [[0, 3, 0], [3, 3, 0], [6, 2, 12], [8, 3, 0], [11, 2, 10], [13, 3, 12]] : [[0, 6, 0], [6, 4, 0], [10, 6, bar % 2 ? 3 : 0]];
      for (const [k, long, up] of bits) add(
        [tone("sine", note(root + up), note(root + up), long * s, 0.36, at(bar, k), { fade: 1 })],
        [1.014, 1, 0.986].map(apart => tone("saw", note(root + 12 + up) * apart, note(root + 12 + up) * apart, long * s, 0.13, at(bar, k), { dull: 500 + (k * 7 % 5) * 420, dullTo: 1500 - (k % 3) * 500, fade: 1 })));
      for (const k of [3, 6, 11]) if (bar % 2) add([0, 3, 7].flatMap(n => [tone("saw", note(root + 36 + n), note(root + 36 + n), s * 1.5, 0.045, at(bar, k), { dull: 3500, dullTo: 900 })]));
    } else if (bar % 2 === 0) add([tone("sine", note(root + 12), note(root + 12), s * 30, 0.26, at(bar), { fade: 1, swell: 0.05 })]);
    if (!full || last) for (const k of range(8)) add(bell(ring[(k + bar * 3) % 8] + (bar < 4 ? 0 : 0), at(bar, k * 2), full ? 0.045 : 0.1, 0.5));
    if (bar % 4 === 0) add(pad([root + 24, root + 31, root + 36], at(bar), s * 66, full ? 0.016 : 0.035, 1400));
    if (bar % 8 === 0) add(crash(at(bar), full ? 0.18 : 0.08));
    if (bar === 7) { add(rise(at(bar - 1), s * 32, 0.18)); for (const k of range(8)) add(snare(at(bar, 8 + k), 0.08 + k * 0.03)); }
  }
  for (const part of [16, 24]) for (const [k, n, long] of tune) add(lead(n - (part === 16 ? 12 : 0), at(part, k), long * s * 1.1, 0.06, 3000));
});

// Fight: metal. Galloping guitars in E, with the dark half step above it.
const ironShogun = () => piece(144, 16, (add, at, s) => {
  const riffs = [
    [0, _, 0, 0, 0, _, 0, 0, 1, _, 1, _, 0, _, 0, 0],
    [0, _, 0, 0, 0, _, 0, 0, 3, _, _, 1, _, _, 0, _],
    [0, _, 0, 0, 0, _, 0, 0, 1, _, 1, _, 0, _, 0, 0],
    [6, _, _, _, 5, _, _, _, 3, _, _, _, 1, _, 1, 1],
  ];
  const holds = [0, 1, 3, 1, 0, 1, 5, 6];
  const solo = [[0, 31, 6], [6, 32, 2], [8, 31, 4], [12, 27, 4], [16, 29, 6], [22, 27, 2], [24, 26, 8], [32, 27, 4], [36, 31, 4], [40, 34, 6], [46, 32, 2], [48, 32, 8], [56, 29, 4], [60, 32, 4],
    [64, 31, 2], [66, 32, 2], [68, 34, 2], [70, 36, 2], [72, 38, 8], [80, 36, 6], [86, 34, 2], [88, 32, 8], [96, 36, 6], [102, 34, 2], [104, 32, 4], [108, 31, 4], [112, 30, 8], [120, 37, 8]];
  for (const bar of range(16)) {
    const chorus = bar >= 8;
    if (!chorus) riffs[bar % 4].forEach((n, k) => {
      if (n === _) return;
      const accent = n !== 0;
      add(chug(-5 + n, at(bar, k), s * (accent ? 2 : 0.9), accent ? 0.17 : 0.14, accent ? 3400 : 1500), [tone("sine", note(-17 + n), note(-17 + n), s * 1.4, 0.3, at(bar, k))], kick(at(bar, k), 0.4));
    });
    else {
      const n = holds[bar - 8];
      add(chug(-5 + n, at(bar), s * 15, 0.15, 3200));
      for (const k of range(8)) add([tone("sine", note(-17 + n), note(-17 + n), s * 1.9, 0.32, at(bar, k * 2))]);
      for (const k of range(16)) if (bar >= 12 || [0, 3, 6, 8, 11, 14].includes(k)) add(kick(at(bar, k), bar >= 12 ? 0.42 : 0.55));
    }
    for (const k of [4, 12]) add(snare(at(bar, k), 0.5));
    for (const k of range(chorus ? 4 : 8)) add(hiss(8500, 6000, chorus ? 0.3 : 0.05, chorus ? 0.12 : 0.13, at(bar, k * (chorus ? 4 : 2))));
    if (bar % 4 === 0) add(crash(at(bar), 0.22));
    if (bar % 8 === 7) for (const k of range(4)) add(snare(at(bar, 12 + k), 0.3 + k * 0.05), taiko(at(bar, 8 + k), 0.4, 2 - k * 0.3));
  }
  for (const [k, n, long] of solo) add(lead(n, at(8, k), long * s * 1.1, 0.1, 4600));
});

// Fight: an arcade machine from long ago. Only squares, triangles and noise.
const coinOpKatana = () => piece(152, 16, (add, at, s) => {
  const chords = [[3, 3], [-1, 4], [1, 4], [-2, 4], [3, 3], [-1, 4], [-2, 4], [3, 3]];
  const tune = [[0, 27, 2], [2, 30, 2], [4, 34, 4], [8, 32, 2], [10, 30, 2], [12, 29, 2], [14, 30, 2], [16, 27, 6], [22, 23, 2], [24, 27, 4], [28, 30, 4], [32, 29, 2], [34, 32, 2], [36, 37, 4], [40, 34, 4], [44, 32, 4], [48, 29, 6], [54, 26, 2], [56, 22, 4], [60, 26, 4],
    [64, 27, 2], [66, 30, 2], [68, 34, 4], [72, 39, 4], [76, 37, 2], [78, 34, 2], [80, 35, 6], [86, 34, 2], [88, 32, 4], [92, 30, 4], [96, 29, 4], [100, 32, 4], [104, 29, 2], [106, 26, 2], [108, 29, 4], [112, 27, 12]];
  const square = (n, when, seconds, v, more) => [tone("square", note(n), note(n), seconds, v, when, { fade: 1, swell: 0.002, ...more })];
  for (const bar of range(16)) {
    const [root, third] = chords[bar % 8];
    for (const k of range(16)) {
      add(square(root + 12 + [0, third, 7, 12][k % 4], at(bar, k), s * 0.95, 0.07));
      if (k % 2 === 0) add([tone("triangle", note(root - 12 + (k % 4 ? 12 : 0)), note(root - 12 + (k % 4 ? 12 : 0)), s * 1.8, 0.42, at(bar, k), { fade: 1 })]);
      if (k % 2 === 0) add(hat(at(bar, k), 0.1, 0.025));
    }
    for (const k of bar % 2 ? [0, 6, 8, 10] : [0, 8, 10]) add([tone("triangle", 260, 40, 0.12, 0.7, at(bar, k), { swell: 0.001 })]);
    for (const k of [4, 12]) add(hiss(7000, 2500, 0.12, 0.34, at(bar, k)));
    if (bar % 8 === 7) for (const k of range(4)) add(hiss(7000, 2500, 0.07, 0.2 + k * 0.04, at(bar, 12 + k)));
  }
  for (const part of [0, 8]) for (const [k, n, long] of tune) {
    add(square(n, at(part, k), long * s * 0.95, 0.16, { wobble: long > 3 ? 6 : 0, wobbleBy: 0.006 }));
    add(square(n, at(part, k) + s * 3, long * s * 0.7, 0.04));
    if (part) add(square(n - (n % 12 === 3 ? 5 : 12), at(part, k), long * s * 0.9, 0.06));
  }
});

// Menu: rain on a roof, a slow koto and a flute far away.
const rainOverNeoEdo = () => piece(76, 16, (add, at, s) => {
  const chords = [[-7, 5, 12, 20], [-7, 5, 13, 20], [-11, 1, 13, 17], [-12, 0, 12, 19], [-7, 5, 12, 20], [-2, 10, 13, 17], [-11, 1, 8, 17], [-12, 0, 7, 12]];
  const koto = [[0, 24], [6, 25], [8, 20], [22, 19], [24, 17], [32, 20], [36, 24], [40, 29], [54, 25], [56, 24], [64, 29], [70, 31], [72, 32], [86, 29], [88, 25], [96, 24], [100, 20], [104, 17], [118, 13], [120, 12]];
  const wind = [[0, 29, 20], [24, 32, 8], [32, 31, 14], [48, 24, 14], [64, 25, 12], [76, 29, 4], [80, 32, 12], [96, 29, 24]];
  for (const bar of range(16)) {
    add(hiss(5200, 5200, s * 32, 0.05, at(bar), { swell: s * 16, fade: 1 }));
    add(pad(chords[bar % 8].slice(1), at(bar), s * 20, 0.034, 800), [tone("sine", note(chords[bar % 8][0] - 12), note(chords[bar % 8][0] - 12), s * 16, 0.26, at(bar), { swell: 0.2, fade: 1 })]);
    add(kick(at(bar), 0.22), kick(at(bar, 3), 0.12));
    for (const k of range(5)) add([tone("sine", 1500 + (bar * 7 + k * 5) % 11 * 170, 2300, 0.05, 0.022, at(bar, (k * 7 + bar * 3) % 16 + 0.4))]);
  }
  for (const part of [0, 8]) for (const [k, n] of koto) add(echo(3, s * 3, (t, v) => pluck(n, at(part, k) + t, 0.15 * v, 1.6)));
  for (const [k, n, long] of wind) add(flute(n, at(8, k), long * s, 0.1), flute(n, at(8, k) + s * 3, long * s, 0.03));
});

// Menu: huge slow brass synths, like the sun coming up behind towers.
const chromeDawn = () => piece(66, 8, (add, at, s) => {
  const chords = [[-19, 5, 12, 20], [-23, 5, 13, 20], [-16, 3, 12, 20], [-21, 3, 10, 19], [-14, 1, 10, 17], [-23, 5, 13, 17], [-19, 5, 12, 17], [-12, 4, 12, 19]];
  const high = [[0, 29, 6], [6, 31, 2], [8, 32, 8], [16, 29, 12], [32, 27, 6], [38, 29, 2], [40, 24, 8], [48, 22, 12], [64, 25, 6], [70, 27, 2], [72, 29, 8], [80, 32, 8], [88, 34, 8], [96, 36, 14], [112, 28, 6], [120, 31, 6]];
  chords.forEach(([root, ...notes], bar) => {
    add(pad(notes, at(bar), s * 19, 0.075, 2600), pad(notes.map(n => n + 12), at(bar), s * 18, 0.016, 3200));
    add([tone("sine", note(root), note(root), s * 17, 0.36, at(bar), { swell: 0.1, fade: 1 })], growl(root + 12, at(bar), s * 16, 0.07, 500));
    add(taiko(at(bar), 0.4, 0.75));
    if (bar % 2) add(taiko(at(bar, 13), 0.16, 0.75), taiko(at(bar, 14), 0.24, 0.75));
    if (bar % 4 === 3) add(rise(at(bar, 4), s * 12, 0.07));
    for (const k of [2, 6, 10, 14]) add(bell(notes[(k >> 2) % 3] + 24, at(bar, k), 0.03, 1.5));
  });
  for (const [k, n, long] of high) add(lead(n, at(0, k), long * s * 1.2, 0.06, 2400), lead(n, at(0, k) + s * 3, long * s, 0.018, 1500));
});

// Menu: sneaking over the roofs. A walking bass, brushes and dark electric piano.
const midnightDojo = () => piece(98, 16, (add, at, s) => {
  const bass = [[0, -17, 3], [3, -17, 2], [6, -14, 2], [8, -12, 3], [11, -10, 2], [14, -7, 2]];
  const move = [0, 0, 5, 0, 0, -4, -5, 0];
  const chords = [[7, 10, 14, 17], [7, 10, 14, 17], [3, 7, 12, 15], [7, 10, 14, 17], [7, 10, 14, 17], [3, 6, 10, 14], [2, 6, 9, 12], [7, 10, 14, 17]];
  const tune = [[4, 26, 3], [7, 25, 1], [8, 26, 4], [14, 29, 2], [16, 22, 8], [36, 24, 3], [39, 27, 1], [40, 24, 4], [46, 22, 2], [48, 19, 10], [68, 26, 3], [71, 29, 1], [72, 31, 6], [80, 27, 6], [88, 26, 6], [100, 24, 4], [104, 21, 4], [108, 18, 4], [112, 19, 12]];
  for (const bar of range(16)) {
    for (const [k, n, long] of bass) add(growl(n + move[bar % 8], at(bar, k), long * s, 0.2, 620));
    for (const k of [0, 7, 10]) add(kick(at(bar, k), k ? 0.32 : 0.5));
    add(rim(at(bar, 4), 0.26), rim(at(bar, 12), 0.3));
    for (const k of range(16)) add(hiss(9000, 7000, 0.05, [0.07, 0.025, 0.05, 0.03][k % 4], at(bar, k + (k % 2 ? 0.25 : 0)), { swell: 0.015 }));
    for (const [k, long] of [[2, 3], [9, 5]]) for (const n of chords[bar % 8]) add([
      tone("sine", note(n), note(n), long * s * 1.6, 0.07, at(bar, k), { wobble: 4.5, wobbleBy: 0.003 }),
      tone("triangle", note(n + 12), note(n + 12), long * s * 0.6, 0.022, at(bar, k)),
    ]);
    if (bar % 4 === 3) add(taiko(at(bar, 14), 0.22, 1.5), taiko(at(bar, 15), 0.28, 1.2));
  }
  for (const [k, n, long] of tune) {
    add(echo(3, s * 3, (t, v) => pluck(n, at(0, k) + t, 0.12 * v, 0.9)));
    add(flute(n, at(8, k), long * s * 1.2, 0.13), pluck(n, at(8, k), 0.05));
  }
});

export const TRACKS = [
  { id: "A", use: "fight", name: "Neon Ronin", about: "Night drive synths with a tune you can hum", bpm: 124, make: neonRonin },
  { id: "B", use: "fight", name: "Taiko Storm", about: "War drums, plucked koto, then a bamboo flute", bpm: 108, make: taikoStorm },
  { id: "C", use: "fight", name: "Razor Rush", about: "Drum and bass, with a quiet build before it drops", bpm: 172, make: razorRush },
  { id: "D", use: "fight", name: "Iron Shogun", about: "Galloping metal guitars and a solo", bpm: 144, make: ironShogun },
  { id: "E", use: "fight", name: "Coin-Op Katana", about: "Old arcade machine, bright and quick", bpm: 152, make: coinOpKatana },
  { id: "F", use: "menu", name: "Rain Over Neo Edo", about: "Rain, slow koto and a distant flute", bpm: 76, make: rainOverNeoEdo },
  { id: "G", use: "menu", name: "Chrome Dawn", about: "Huge slow brass synths, like a film opening", bpm: 66, make: chromeDawn },
  { id: "H", use: "menu", name: "Midnight Dojo", about: "Sneaky bass groove with soft electric piano", bpm: 98, make: midnightDojo },
  { id: "1", use: "fight", current: true, name: "Fight music", about: "Heavy half time drums and growling bass", bpm: 150, make: currentFight },
  { id: "2", use: "menu", current: true, name: "Menu music", about: "Deep drone, heartbeat and cold notes", bpm: 150, make: currentMenu },
];

/** The finished samples of a track, one time round. */
export function render(track) {
  const { tones, seconds, wrap } = track.make();
  return synth(tones, seconds, wrap);
}
