// The maketa on New Year's Eve. Frames of the firm's own model city carry the day; at night the tower's windows count
// 3, 2, 1 and spell 20 / 27, and the logo's pin is the firework. No sound: the owner lays a voice over it. Pure function of t.
import { ME, MOVES, spline, camera, project, lay, roofPlane, signPlane, riseAt } from './maketa.mjs'; import TS from './ts.mjs';
const DUR = 27, H = 2000, INK = '#061d29', A = 1080 / H, STOP = 400;
const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, out5 = (x) => 1 - (1 - sat(x)) ** 5, out3 = (x) => 1 - (1 - sat(x)) ** 3, io = (x) => { x = sat(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const rnd = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const $ = (i) => document.getElementById(i), x = $('c').getContext('2d'), fx = $('fx').getContext('2d');
const T3 = 15, T2 = 16, T1 = 17, NEW = 18, TILT = 21.7, END = 23;
const PLAY = [[0, 0], [1.2, 9], [3.4, 52], [6.9, 138], [9.4, 250], [11.6, 338], [13.6, STOP - 3], [14.4, STOP], [40, STOP]]; // seconds -> film frame
const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; }), cache = new Map();
const frame = async (i) => { if (!cache.has(i)) { if (cache.size > 12) cache.delete(cache.keys().next().value); cache.set(i, load(`./frames/${String(i + 1).padStart(4, '0')}.jpg`)); } const im = await cache.get(i); await im.decode().catch(() => {}); return im; };
const night = await load('./night-dark.png'), lit = await load('./night-lit.png'), dusk = await load('./dusk.png').catch(() => null);
const camAt = (t) => camera(spline(MOVES.tall, t), A), FIT = { x: 0, y: 0, w: 1080, h: H };

// ---------- the windows as a display, 7 wide and 12 high ----------
const nightCam = camAt(TS[STOP]), top = ME.pod, WIN = [];
{ const L = 3.05, b = (ME.w - 2 * L - .6) / 5, z = ME.z + ME.d / 2, X = ME.x - ME.w / 2, us = [[.7, L - .02]]; for (let i = 0; i < 5; i++) us.push([L + i * b + .62, L + (i + 1) * b - .02]); us.push([ME.w - L + .02, ME.w - .7]);
  for (let row = 0; row < 12; row++) for (let col = 0; col < 7; col++) { const f = 11 - row, y0 = top + f * ME.fh + .44, y1 = top + (f + 1) * ME.fh - .2, [u0, u1] = us[col]; WIN.push({ row, col, q: [[u0, y1], [u1, y1], [u1, y0], [u0, y0]].map(([u, y]) => { const [a, c] = project(nightCam, [X + u, y, z]); return [a * 1080, c * H]; }) }); } }
const grid = (...rows) => { const g = new Set(); rows.forEach((r, i) => [...r].forEach((c, j) => { if (c === '#') g.add(i * 7 + j); })); return g; };
const SHOW = {
  3: grid('.......', '.#####.', '.....#.', '.....#.', '.....#.', '..####.', '.....#.', '.....#.', '.....#.', '.#####.', '.......', '.......'),
  2: grid('.......', '.#####.', '.....#.', '.....#.', '.....#.', '.#####.', '.#.....', '.#.....', '.#.....', '.#####.', '.......', '.......'),
  1: grid('.......', '...#...', '..##...', '...#...', '...#...', '...#...', '...#...', '...#...', '...#...', '..###..', '.......', '.......'),
  Y: grid('###.###', '..#.#.#', '###.#.#', '#...#.#', '###.###', '.......', '###.###', '..#...#', '###...#', '#.....#', '###...#', '.......'),
};
const wr = rnd(12), wd = WIN.map(() => wr()), eve = WIN.map(() => (wr() < .62 ? .45 + .4 * wr() : 0));
const level = (i, t) => { // one window's light
  const g = WIN[i], d = wd[i]; let v = eve[i] * ss(12.4 + d * 1.0, 12.6 + d * 1.0, t) * (1 - ss(14.25 + d * .45, 14.33 + d * .45, t)); const on = (k, a, b) => (SHOW[k].has(i) ? ss(a + d * .05, a + .06 + d * .05, t) * (1 - ss(b, b + .1, t)) : 0);
  v = Math.max(v, on(3, T3, T2 - .12), on(2, T2, T1 - .12), on(1, T1, NEW - .12)); if (t > NEW - .05) { const all = ss(NEW + (g.row * .012), NEW + .05 + g.row * .012, t) * (1 - ss(NEW + .28 + d * .2, NEW + .42 + d * .2, t)); v = Math.max(v, all, SHOW.Y.has(i) ? ss(NEW, NEW + .1, t) * (.96 + .04 * Math.sin(t * 5 + d * 6)) : 0); } return v; };
const TOWER = [[245, 716], [857, 716], [857, 2000], [241, 2000]], SIGN = [[258, 556], [842, 562], [841, 702], [258, 697]]; // outlines in the night still
const mask = Object.assign(document.createElement('canvas'), { width: 1080, height: H }), mx = mask.getContext('2d');

// ---------- the pin of the logo ----------
const MARK = new Path2D('M128,236l-62.35,-108c-17.47,-30.26 -10.7,-68.7 16.07,-91.16c10.94,-9.18 23.92,-14.61 37.28,-16.28c-1.7,2.95 -3.78,5.62 -5.93,8.35c-5.38,6.85 -12.07,14.4 -12.07,25.09c0,6.11 4.43,11.56 9.17,14.61c4.57,2.94 10.55,5.19 16.03,7.3c5.48,2.12 10.4,4.07 14.05,6.64c3.51,2.47 4.75,3.95 4.75,7.44c0,8.31 -4.15,12.58 -9.61,18.29c-5.46,5.71 -11.65,12.94 -12.39,23.71v64c0,2.76 2.24,5 5,5c2.76,0 5,-2.24 5,-5v-64c-0.73,-7.23 4.07,-11 9.61,-16.79c5.54,-5.79 12.39,-13.52 12.39,-25.21c0,-6.51 -4.25,-12.28 -9,-15.62c-4.6,-3.24 -10.68,-5.66 -16.2,-7.8c-5.52,-2.13 -10.54,-4.01 -14.22,-6.38c-3.51,-2.26 -4.58,-3.32 -4.58,-6.2c0,-7.31 4.31,-11.76 9.93,-18.91c3.2,-4.08 6.55,-8.95 8.91,-15.07c15.83,0.4 31.56,6.01 44.44,16.82c26.77,22.46 33.54,60.9 16.07,91.16z');
const pin = (g, X, Y, h, col, rot = 0, sx = 1, sy = 1, al = 1) => { g.save(); g.globalAlpha = al; g.translate(X, Y); g.rotate(rot); g.scale((h / 216) * sx, (h / 216) * sy); g.translate(-128, -236); g.fillStyle = col; g.fill(MARK, 'evenodd'); g.restore(); };
// customers: they come down on everybody else's roofs, and then they come to you
const pr = rnd(8), ROOFS = [[-2, 12, -12, -3, 17.4], [-16.5, -6, -12, -3, 14.2], [-2, 12, -12, -3, 17.4], [47, 57, 6, 20, 0]], GUEST = Array.from({ length: 15 }, (_, i) => { const [a, b, c, d, y] = ROOFS[i % 3 === 1 ? 1 : 0]; return { p: [lerp(a, b, ((i * .618) % 1)), y, lerp(c, d, pr())], at: 3.75 + i * .155, go: 7.5 + i * .2, tilt: (pr() - .5) * .3 }; }).sort((a, b) => a.p[2] - b.p[2]);
function guests(t, cam) { if (t < 3.6 || t > 12) return; for (const g of GUEST) { if (t < g.at) continue; const u = t - g.at; let p = [...g.p], al = sat(u * 12), sx = 1, sy = 1, rot = g.tilt; const fall = sat(u / .34); p[1] += 60 * (1 - fall ** 2); const q = u - .34; if (q > 0) { const e = Math.exp(-q * 9) * Math.cos(q * 24); sy = 1 - .3 * e; sx = 1 + .22 * e; rot = g.tilt * (1 + 2 * e); }
    const v = (t - g.go) / .95; if (v > 0) { if (v >= 1) continue; const k = io(v), to = [ME.x + (g.p[0] * .3) % 5, .2, ME.z + ME.d / 2 + 5.5]; p = [lerp(g.p[0], to[0], k), lerp(g.p[1], to[1], k) + 17 * Math.sin(Math.PI * k), lerp(g.p[2], to[2], k)]; sy = 1 + .15 * Math.sin(Math.PI * v); rot = -.35 * Math.sin(2 * Math.PI * v); al = 1 - ss(.9, 1, v); }
    const [a, b] = project(cam, p), [, b1] = project(cam, [p[0], p[1] + 1, p[2]]), pitch = Math.abs(b1 - b) * H, [a2] = project(cam, [p[0] + 1, p[1], p[2]]), px = Math.max(pitch, Math.abs(a2 - a) * 1080 * .9); if (fall >= 1 && v <= 0) { x.globalAlpha = .2; x.fillStyle = '#0a2e40'; x.beginPath(); x.ellipse(a * 1080 - px * .8, b * H + px * .12, px * 1.3, px * .42, .25, 0, 7); x.fill(); x.globalAlpha = 1; } pin(x, a * 1080, b * H, px * 5.4, '#0a2e40', rot, sx, sy, al); } }

// ---------- fireworks ----------
const COL = ['#f7f9f7', '#cfe3ea', '#fce3d2', '#3fb4d8'], fr = rnd(31), BURST = [[0, 540, 330, 1.25], [.45, 190, 520, .9], [.7, 900, 440, 1], [1.15, 330, 250, .85], [1.45, 770, 200, 1.05], [1.95, 130, 260, .9], [2.25, 960, 640, .8], [2.6, 520, 180, 1.1], [3.0, 240, 480, .8], [3.3, 850, 330, 1], [4.3, 200, 900, .9], [4.7, 880, 1250, .9]].map(([d, X, Y, s], i) => ({ at: NEW + .05 + d, X, Y, s, c: COL[i % 4], c2: COL[(i + 1) % 4], P: Array.from({ length: i ? 20 : 30 }, (_, k, n = i ? 20 : 30) => ({ a: ((k + fr() * .6) / n) * 6.283, v: k % 3 === 2 ? .45 + .15 * fr() : .85 + .25 * fr(), h: 24 + 22 * fr(), w: 2 + 4 * fr(), p: fr() * 6.28 })) }));
const clear = (X, Y) => ss(.82, 1.12, Math.hypot((X - 540) / 400, (Y - 370) / 190)); // the wish keeps its own sky
function sky(t) { if (t < NEW - .5) return; for (const b of BURST) { const u = t - b.at, X = b.X, R = 330 * b.s; if (u < 0) { const v = (u + .55) / .55; if (v > 0 && b.at > NEW + .2) { const k = out3(v), y0 = b.Y + 620, Y = lerp(y0, b.Y, k); fx.strokeStyle = b.c; fx.globalAlpha = .5 * (1 - v * .5); fx.lineWidth = 3; fx.beginPath(); fx.moveTo(X, Y + 150 * (1 - v)); fx.lineTo(X, Y); fx.stroke(); fx.globalAlpha = 1; pin(fx, X, Y - 42, 46, b.c, Math.PI, .9, 1, 1); } continue; }
    if (u > 2.6) continue; const e = 1 - Math.exp(-u * 4.4), al = 1 - ss(1.3, 2.5, u); if (u < .4) { const k = u / .4; fx.globalAlpha = (1 - k) * .8; fx.strokeStyle = b.c; fx.lineWidth = 7 * (1 - k) + 1; fx.beginPath(); fx.arc(X, b.Y, R * .55 * out3(k), 0, 7); fx.stroke(); fx.globalAlpha = 1; }
    b.P.forEach((p, i) => { const r = R * p.v * e, PX = X + Math.cos(p.a) * r, PY = b.Y + Math.sin(p.a) * r + 95 * u * u * .9, c = i % 3 === 2 ? b.c2 : b.c, fall = ss(.5, 1.3, u); if (u < .7) { const r0 = R * p.v * (1 - Math.exp(-Math.max(0, u - .13) * 4.4)); fx.strokeStyle = c; fx.globalAlpha = (1 - u / .7) * .75; fx.lineWidth = 2.6; fx.beginPath(); fx.moveTo(X + Math.cos(p.a) * r0, b.Y + Math.sin(p.a) * r0); fx.lineTo(PX, PY); fx.stroke(); fx.globalAlpha = 1; } const rot = lerp(p.a + Math.PI / 2 + Math.PI, Math.sin(u * p.w + p.p) * .9, fall); pin(fx, PX, PY, p.h * 1.35 * b.s * Math.min(1, .4 + u * 4), c, rot, lerp(1, Math.cos(u * p.w * 1.6 + p.p), fall), 1, al * lerp(1, clear(PX, PY - 20), ss(NEW + .25, NEW + .6, t) * (1 - ss(TILT - .1, TILT + .3, t)))); }); } }

// ---------- words and the ending ----------
const words = {}; for (const e of document.querySelectorAll('.t')) { const ps = e.innerHTML.split(/(<br>|\s+)/).filter((s) => s.trim()); e.innerHTML = ps.map((w) => (w === '<br>' ? w : `<span class="w">${w}</span>`)).join(' '); words[e.id] = [...e.querySelectorAll('.w')]; }
function say(id, t, at, off, st = .07) { const e = $(id), on = t >= at && t < off + .35; e.style.opacity = on ? 1 : 0; if (on) words[id].forEach((w, i) => { const k = out5((t - at - i * st) / .6), q = sat((t - off) / .28); w.style.opacity = sat(k * 2.2) * (1 - q); w.style.transform = `translateY(${(1 - k) * 74 - q * q * 50}px)`; }); }
$('end').innerHTML = await fetch('./logo.svg').then((r) => r.text()); const svg = $('end').querySelector('svg'), VB = svg.viewBox.baseVal, LW = 560, LK = LW / VB.width; svg.setAttribute('width', LW); svg.setAttribute('height', VB.height * LK); svg.style.cssText = `position:absolute;left:${540 - LW / 2}px;top:540px;overflow:visible`; const sym = svg.querySelector('#symbol'), wm = svg.querySelector('#wordmark'); const sb = sym.getBBox(), sm = sym.getCTM ? sym.transform.baseVal.consolidate()?.matrix : null;
const tx = sym.getAttribute('transform') ?? '', wt = wm.getAttribute('transform') ?? '';

window.__duration = DUR;
window.__seek = async (t) => {
  const f = Math.min(STOP, spline(PLAY, t)[0]), i = Math.floor(f), u = f - i, tf = lerp(TS[i], TS[Math.min(i + 1, 480)], u), dark = ss(12.3, 14.3, t), a = await frame(i), b = u > .03 ? await frame(i + 1) : null;
  x.globalAlpha = 1; x.drawImage(a, 0, 0); if (b) { x.globalAlpha = u; x.drawImage(b, 0, 0); x.globalAlpha = 1; } const cam = camAt(tf);
  if (dark > 0) { if (dusk) { x.globalAlpha = ss(0, .5, dark); x.drawImage(dusk, 0, 0); x.globalAlpha = ss(.45, 1, dark); } else x.globalAlpha = dark; x.drawImage(night, 0, 0); x.globalAlpha = 1;
    mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, 1080, H); WIN.forEach((w, k) => { const v = level(k, t); if (v <= 0) return; mx.fillStyle = `rgba(255,255,255,${v})`; mx.beginPath(); w.q.forEach(([p, q], j) => (j ? mx.lineTo(p, q) : mx.moveTo(p, q))); mx.fill(); }); mx.globalCompositeOperation = 'source-in'; mx.drawImage(lit, 0, 0); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .28; x.drawImage(mask, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  guests(t, cam);
  const rise = riseAt(tf), roof = $('roof'), sign = $('sign'), kr = 1 - ss(.10, .16, tf), ks = ss(.12, .2, tf); roof.style.opacity = kr; if (kr > 0) roof.style.transform = lay(cam, roofPlane(rise), 1700, 720, FIT); sign.style.opacity = ks; if (ks > 0) sign.style.transform = lay(cam, signPlane(rise), 1920, 450, FIT);
  const tilt = io((t - TILT) / 1.9), hit = t > NEW ? Math.exp(-(t - NEW) * 6) : 0, z = 1 + .035 * ss(14.4, 21, t) + .012 * hit + (t < 3 ? .03 * (1 - out3(t / 3)) : 0); $('world').style.transform = `translateY(${(tilt * 1480).toFixed(2)}px) scale(${z.toFixed(5)})`;
  // the sky goes on above the picture
  fx.clearRect(0, 0, 1080, 1920); if (tilt > 0) { const y = tilt * 1480 - (z - 1) * 1200, g = fx.createLinearGradient(0, y - 2, 0, y + 260); g.addColorStop(0, INK); g.addColorStop(1, 'rgba(6,29,41,0)'); fx.fillStyle = INK; fx.fillRect(0, 0, 1080, y); fx.fillStyle = g; fx.fillRect(0, y - 1, 1080, 262); }
  if (t > NEW - .5) { // the fireworks go off behind the tower
    fx.save(); const P = ([a, b]) => [540 + (a - 540) * z, 1200 + (b - 1200) * z + tilt * 1480]; fx.beginPath(); fx.rect(0, 0, 1080, 1920); for (const q of [TOWER, SIGN]) { q.map(P).forEach(([a, b], i) => (i ? fx.lineTo(a, b) : fx.moveTo(a, b))); fx.closePath(); } fx.clip('evenodd'); sky(t); fx.restore(); }
  say('a', t, .35, 3.35); say('b', t, 3.65, 6.85); say('d', t, 8.0, 12.2, .12); say('e', t, 13.1, T3 - .3); say('f', t, NEW + .3, TILT - .1, .12); say('g', t, END + .75, 99, .09); say('h', t, END + 1.25, 99, .05);
  $('end').style.opacity = t > TILT ? 1 : 0; if (t > TILT) { const u1 = (t - TILT - .55) / .62, fall = sat(u1) ** 2, q = t - TILT - .55 - .62, e = q > 0 ? Math.exp(-q * 8) * Math.cos(q * 22) : 0; const bx = sb.x + sb.width / 2, by = sb.y + sb.height; sym.setAttribute('transform', `${tx} translate(${bx} ${by - (1 - fall) * 1500}) scale(${1 + .14 * e} ${1 - .2 * e}) translate(${-bx} ${-by})`); const k = out5((t - TILT - 1.2) / .7); wm.style.opacity = sat(k * 1.6); wm.setAttribute('transform', `${wt} translate(0 ${(1 - k) * 50})`); }
};
await document.fonts.load('640 100px Archivo', 'ëçG'); await document.fonts.ready; await window.__seek(0); window.__ready = true;
