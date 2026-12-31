// Every digit in its place: loose digits become a ledger, the ledger becomes a year, the last digit turns, and the
// guilloche rosettes of the firm's own site go up as fireworks. 120 BPM, one beat = 0.5 s. A pure function of t.
const B = .5, DUR = 24, W = 1080, H = 1920, INK = '#0a2e40', DEEP = '#061d29', PAPER = '#eef2ef', ORANGE = '#f07022', TEAL = '#3fb4d8', TEAL2 = '#1596bb', MUTE = '#7f9dab';
const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, out5 = (x) => 1 - (1 - sat(x)) ** 5, out3 = (x) => 1 - (1 - sat(x)) ** 3, io = (x) => { x = sat(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; }, back = (x) => { x = sat(x); const c = 1.25; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const rnd = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const c = document.getElementById('c'), x = c.getContext('2d');
const SNAP = 4, TOTAL = 8, YEAR = 9, LAST = 11, TURN = 14, LOGO = 20;

// ---------- the ledger: twelve months, three columns ----------
const MONTHS = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'], r = rnd(2027);
const top = 610, rowH = 82, right = [560, 780, 1000], cw = 27, size = 54, glyphs = [];
MONTHS.forEach((_, i) => right.forEach((R, k) => { const n = String(Math.floor([2400, 1100, 1500][k] + r() * [7000, 2600, 5200][k])).padStart(4, '0'), s = n[0] + '.' + n.slice(1); let px = R; for (let q = s.length - 1; q >= 0; q--) { const ch = s[q], w = ch === '.' ? 13 : cw; px -= w; glyphs.push({ ch, x: px + w / 2, y: top + i * rowH, row: i, col: k, sx: r() * 1240 - 80, sy: r() * 2100 - 90, z: ch === '.' ? .5 : .55 + 2.6 * r() ** 2.2, rot: (r() - .5) * 2.4, vr: (r() - .5) * .5, vy: 22 + 46 * r(), ph: r() * 6.28, d: i * .07 + (4 - q) * .018 + k * .05, tint: r() }); } }));
glyphs.sort((a, b) => a.z - b.z);
const YS = 520, yx = (i) => 540 + (i - 1.5) * 246, YY = 1010; // the year, set large

// ---------- guilloche ----------
function band(cx, cy, { r: R, a, n, k, m = 0, b = 0, c: col, w = 1.3, o = 1 }, p, rot, sc) { // k strands that weave a ring
  if (p <= 0) return; x.strokeStyle = col; x.lineWidth = w; x.globalAlpha = o; const N = Math.max(160, n * 14), e = Math.floor(N * sat(p)); x.beginPath();
  for (let s = 0; s < k; s++) { const ph = (s / k) * Math.PI * 2, th0 = rot + (s % 2 ? .0 : 0); for (let i = 0; i <= e; i++) { const th = (i / N) * Math.PI * 2, q = R + a * Math.sin(n * th + ph) * (1 + b * Math.cos(m * th)) + (m ? a * .35 * Math.cos(m * th) : 0), X = cx + sc * q * Math.cos(th + th0), Y = cy + sc * q * Math.sin(th + th0); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } }
  x.stroke(); x.globalAlpha = 1;
}
const MAIN = [{ r: 505, a: 9, n: 90, k: 3, c: '#a9bec7', w: 1.4 }, { r: 448, a: 34, n: 26, k: 12, m: 13, b: .35, c: TEAL2, w: 1.5 }, { r: 338, a: 62, n: 14, k: 16, m: 7, b: .4, c: ORANGE, w: 1.5 }, { r: 243, a: 13, n: 48, k: 6, c: TEAL, w: 1.6 }, { r: 186, a: 24, n: 18, k: 10, m: 9, b: .3, c: '#c9d6db', w: 1.4 }];
const KINDS = [
  (q, w) => [{ r: 210, a: 26, n: 22, k: 12, m: 11, b: .4, c: q, w: 1.7 }, { r: 140, a: 34, n: 11, k: 14, c: w, w: 1.5 }, { r: 74, a: 20, n: 9, k: 8, c: q, w: 1.6 }],
  (q, w) => [{ r: 196, a: 52, n: 12, k: 18, c: q, w: 1.6 }, { r: 112, a: 10, n: 40, k: 4, c: w, w: 1.8 }, { r: 62, a: 30, n: 7, k: 10, c: q, w: 1.5 }],
  (q, w) => [{ r: 228, a: 8, n: 60, k: 4, c: w, w: 1.7 }, { r: 172, a: 40, n: 16, k: 16, m: 8, b: .5, c: q, w: 1.5 }, { r: 84, a: 42, n: 8, k: 14, c: w, w: 1.4 }],
];
const SHOTS = [ // fireworks: burst time, place, scale, kind, colours
  [TURN + .0, 540, 1010, 2.1, 1, ORANGE, PAPER], [TURN + .5, 205, 560, 1.05, 0, TEAL, PAPER], [TURN + .75, 890, 470, 1.25, 2, ORANGE, '#fce3d2'], [TURN + 1.0, 180, 1490, 1.2, 2, PAPER, TEAL], [TURN + 1.25, 905, 1500, 1.35, 1, TEAL, PAPER], [TURN + 1.75, 540, 200, 1.0, 0, PAPER, ORANGE], [TURN + 2.0, 70, 1010, .9, 1, ORANGE, PAPER], [TURN + 2.25, 1020, 960, .95, 0, TEAL2, PAPER], [TURN + 2.75, 540, 1760, 1.15, 2, ORANGE, PAPER], [TURN + 3.0, 200, 190, .95, 1, TEAL, '#fce3d2'], [TURN + 3.5, 900, 1180, 1.0, 2, ORANGE, PAPER], [TURN + 4.0, 170, 1250, 1.05, 0, PAPER, TEAL], [TURN + 4.25, 890, 260, 1.1, 1, ORANGE, PAPER], [TURN + 4.75, 540, 1560, 1.3, 0, TEAL, ORANGE]];

function ground(t) { // the quiet waves of the firm's page
  x.fillStyle = INK; x.fillRect(0, 0, W, H); x.lineWidth = 1.2; const l = .95; x.strokeStyle = '#174154'; x.globalAlpha = l;
  for (let j = -1; j < 42; j++) { x.beginPath(); const y0 = j * 48 + 10 * Math.sin(t * .4); for (let s = 0; s < 2; s++) for (let i = 0; i <= 90; i++) { const X = i * 12.2, Y = y0 + (s ? 1 : -1) * 13 * Math.sin(X * .021 + t * .35 + j * 1.05) + 6 * Math.sin(X * .008 - t * .2); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } x.globalAlpha = 1;
}
const line = (x0, y0, x1, y1, w, col, p) => { if (p <= 0) return; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(lerp(x0, x1, sat(p)), lerp(y0, y1, sat(p))); x.stroke(); };
const font = (s, w = 420) => { x.font = `${w} ${s}px ${s > 200 ? 'Didot' : 'DidotText'}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; };

function ledger(t) {
  const gone = io((t - TOTAL - .15) / .9); if (t > YEAR + .7) return;
  // rules and months
  for (let i = 0; i <= 12; i++) { const y = top + i * rowH - rowH * .78, p = out5((t - SNAP + .1 - i * .05) / .8), q = sat(1 - gone * 2.2); x.globalAlpha = .8 * q; line(80, y, 1000, y, 1.5, '#2c566a', p); } x.globalAlpha = 1;
  x.font = "460 40px Archivo"; x.textAlign = 'left'; MONTHS.forEach((m, i) => { const k = out5((t - SNAP - .15 - i * .07) / .6); x.globalAlpha = k * sat(1 - gone * 2.2); x.fillStyle = '#a9bec7'; x.fillText(m, 80 - (1 - k) * 60, top + i * rowH - 2); }); x.globalAlpha = 1;
  // a clerk's eye runs down the rows
  const rt = (t - 5.6) / .2; if (rt > 0 && rt < 13 && gone <= 0) { const i = Math.min(11, Math.floor(rt)), u = Math.min(12, rt) - i, y = top + (i - 1 + (i ? out5(u) : 1)) * rowH - rowH * .78; x.globalAlpha = .17 * (1 - ss(12, 13, rt)); x.fillStyle = TEAL; x.fillRect(80, y, 920, rowH); x.globalAlpha = 1; }
  for (const g of glyphs) {
    const k = io((t - SNAP - g.d * .8 + .42) / .85), e = 1, sy = ((g.sy + t * g.vy * g.z * .7 + 120) % 2160) - 120, sx = g.sx + 26 * Math.sin(t * .7 + g.ph) * g.z;
    let X = lerp(sx, g.x, k), Y = lerp(sy, g.y, k) - Math.sin(Math.PI * k) * 60 * (g.z - 1), R = (g.rot + g.vr * t) * (1 - k), S = lerp(size * g.z, size, k), al = lerp(sat(.16 + .3 * g.z) * e, 1, k); let col = g.tint < .16 ? ORANGE : g.tint < .4 ? TEAL : PAPER; if (k > .5) col = g.col === 2 ? '#fce3d2' : PAPER;
    if (k < 1 && t < SNAP - .2) { const dx = (X - 540) / 470, dy = (Y - 960) / 250, near = sat(1.25 - Math.hypot(dx, dy)); al *= 1 - .93 * ss(0, .25, near) * ss(-.2, .5, t); } // room for the words
    if (gone > 0) { const m = g.row * 3 + g.col, tx = yx((m + g.row) % 4), u = io((t - TOTAL - .15 - (11 - g.row) * .022) / .75); X = lerp(X, tx + (g.x % 90) - 45, u); Y = lerp(Y, YY - 150 + (g.y % 170) - 85, u); S = lerp(S, 90, u); al *= 1 - ss(.72, 1, u); }
    if (al < .01) continue; x.globalAlpha = al; x.save(); x.translate(X, Y); x.rotate(R); font(S, 440); x.fillStyle = col; x.fillText(g.ch, 0, k < .5 ? S * .33 * (1 - k) : 0); x.restore();
  } x.globalAlpha = 1;
}
function year(t) {
  const inn = (t - YEAR + .15); if (inn < 0) return; const fade = 1 - ss(LOGO - .45, LOGO + .1, t); if (fade <= 0) return; const push = io((t - LAST + .1) / 1.0) * (1 - io((t - TURN - .02) / .8)), z = 1 + .95 * push + .012 * Math.sin(t * .8); // to the last digit, and back
  const hit = t > TURN ? Math.exp(-(t - TURN) * 7) : 0; x.save(); x.globalAlpha = fade; const fx = lerp(540, yx(3) - 0, push), fy = lerp(960, YY - 170, push); x.translate(540, 960 + 60 * push); x.scale(z + hit * .05, z + hit * .05); x.translate(-fx, -fy);
  font(YS, 430); const cap = YS * .7;
  for (let i = 0; i < 4; i++) { const k = out5((inn - i * .07) / .7), X = yx(i), ch = '2026'[i]; x.fillStyle = PAPER;
    x.save(); x.beginPath(); x.rect(X - 135, YY - cap - 34, 270, cap + 68); x.clip();
    if (i < 3) { x.globalAlpha = fade * (1 - .72 * push); x.fillText(ch, X, YY + (1 - k) * (cap + 90)); }
    else { // the wheel: it hesitates on the ticks, then turns
      let v = 0; for (const [a, d] of [[12, .035], [12.5, .035], [13, .05], [13.5, .06]]) { const u = t - a; if (u > 0) v += d * Math.exp(-u * 9) * Math.cos(u * 26); } v += io((t - TURN + .2) / .32); if (t > TURN + .12) v = 1 + .035 * Math.exp(-(t - TURN - .12) * 11) * Math.sin((t - TURN - .12) * 34); const step = cap + 110; x.fillText('6', X, YY + (1 - k) * (cap + 90) + v * step); x.fillStyle = ORANGE; if (v > .001) x.fillText('7', X, YY + (v - 1) * step); }
    x.restore(); }
  // closed the way books are closed: two lines
  const p1 = out5((t - YEAR - .45) / .6), p2 = out5((t - YEAR - .62) / .6), op = io((t - TURN - .05) / .7), al = fade * (1 - op); x.globalAlpha = al; line(60, YY + 62 - op * 14, 1020, YY + 62 - op * 14, 5, ORANGE, p1); line(60, YY + 82 + op * 60, 1020, YY + 82 + op * 60, 5, ORANGE, p2); x.restore(); x.globalAlpha = 1;
}
function works(t) {
  for (const [at, X, Y, sc, kd, a, b] of SHOTS) { const u = t - at; if (at > TURN + .1) { const v = (u + .42) / .42; if (v > 0 && u < .35) { const e = out3(v), y0 = 1010, x0 = 540 + (X - 540) * .25; x.globalAlpha = 1 - sat(u / .35); const q = sat(v - .35), qx = (k) => lerp(x0, X, k), qy = (k) => lerp(y0, Y, k); line(qx(q * .9), qy(q * .9), qx(e), qy(e), 3, a, 1); x.globalAlpha = 1; } }
    if (u < 0) continue; const off = ss(3.0, 4.2, u) , off2 = ss(LOGO - .75, LOGO - .1, t), g = sc * lerp(.12, 1, out5(u / 1.0)) * (1 + .05 * u) , al = (1 - Math.max(off, off2)); if (al <= 0) continue; const dim = (Math.hypot(X - 540, Y - 1010) < 300 ? .55 : .95) * lerp(1, .72, ss(.8, 2, u));
    KINDS[kd](a, b).forEach((o, i) => band(X, Y, { ...o, a: o.a * lerp(.2, 1, out5(u / 1.2)), o: al * dim, w: o.w / 1 }, out3((u + .1 - i * .06) / .75), (i % 2 ? -1 : 1) * (.18 * u + .9 * out5(u / 1.4)), g)); }
}
function room(t) { // quiet behind the words while the rosettes are up
  const k = ss(TURN + .2, TURN + .8, t) * (1 - ss(LOGO - .6, LOGO - .1, t)); if (k <= 0) return; const blob = (X, Y, sx, sy, a) => { x.save(); x.translate(X, Y); x.scale(sx, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(10,46,64,${a * k})`); g.addColorStop(.62, `rgba(10,46,64,${a * k * .86})`); g.addColorStop(1, 'rgba(10,46,64,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }; blob(540, 440, 520, 270, .93); blob(540, 850, 680, 330, .72);
}
function seal(t) { // the firm's own rosette, around its mark
  const u = t - LOGO + .55; if (u < 0) return; const s = lerp(.2, .74, out5(u / 1.3)) * (1 + .006 * u); MAIN.forEach((o, i) => band(540, 890, { ...o, a: o.a * lerp(.1, 1, out5(u / 1.5)), o: .92 }, out3((u - (4 - i) * .07) / 1.0), (i % 2 ? -1 : 1) * (.05 * t + 1.1 * out5(u / 1.6)), s));
}

// ---------- words ----------
const $ = (i) => document.getElementById(i), words = {};
for (const e of document.querySelectorAll('.t')) { const ps = e.innerHTML.split(/(<br>|\s+)/).filter((s) => s.trim()); e.innerHTML = ps.map((w) => (w === '<br>' ? w : `<span class="m"><span class="w">${w}</span></span>`)).join(' '); words[e.id] = [...e.querySelectorAll('.w')]; }
function say(id, t, at, off, st = .09) { const e = $(id), on = t >= at && t < off + .45; e.style.opacity = on ? 1 : 0; if (on) words[id].forEach((w, i) => { const k = out5((t - at - i * st) / .7), q = sat((t - off - i * .03) / .34) ** 2.4; w.style.transform = `translateY(${(1 - k) * 118 - q * 125}%)`; }); }
window.__duration = DUR;
window.__seek = async (t) => {
  ground(t); works(t); room(t); ledger(t); seal(t); year(t);
  say('a', t, .25, SNAP - .45); say('b', t, SNAP + .5, TOTAL - .05); say('d', t, YEAR + .35, LAST - .1); say('e', t, LAST + .3, TURN - .4); say('f', t, TURN + .5, LOGO - .75); say('g', t, LOGO + .25, 99); say('h', t, LOGO + 1.35, 99, .05); say('i', t, LOGO + 1.7, 99, .05); const wk = out5((t - LOGO - .95) / .8), we = $('wm'); we.style.opacity = sat(wk * 1.6); we.style.transform = `translateY(${(1 - wk) * 46}px)`;
  const l = $('logo'), k = out5((t - LOGO - .15) / .8); l.style.opacity = sat(k * 1.5); l.style.transform = `scale(${lerp(.7, 1, k)})`;
};
$('logo').innerHTML = await fetch('./logo.html').then((q) => (q.ok ? q.text() : '')); await document.fonts.load('430 520px Didot', '2026ëÇ'); await document.fonts.load('440 54px DidotText', '0'); await document.fonts.load('460 40px Archivo', 'ë'); await document.fonts.ready; await window.__seek(0); window.__ready = true;
