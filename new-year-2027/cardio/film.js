// Inside an artery, on the beat of the heart: a narrowing, a stent opened on 3-2-1, and the open stent becomes the 0 of 2027.
// Every picture is a pure function of t. Vessel radius = 1 unit; s runs along the vessel (world -z).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const BPM = 72, B = 60 / BPM, DUR = 32 * B; const beat = (n) => n * B;
const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const out3 = (x) => 1 - (1 - sat(x)) ** 3, out5 = (x) => 1 - (1 - sat(x)) ** 5, io = (x) => { x = sat(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const rnd = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const scale = +(new URLSearchParams(location.search).get('scale') ?? 1);

// ---------- the moments ----------
const OPEN = beat(16), LIGHT = beat(20), YEAR = beat(24), LESION = 62, HALF = 3.0;
const pulse = (t) => { const u = ((t / B) % 1 + 1) % 1; return Math.exp(-((u - .06) ** 2) / .0035) + .55 * Math.exp(-((u - .34) ** 2) / .005); }; // lub-dub
const inflate = (t) => { let v = 0; for (const [n, k] of [[13, .34], [14, .33], [15, .33]]) v += k * out5((t - beat(n)) / .62); return v; }; // balloon, one step a beat
const deflate = (t) => io((t - OPEN + .05) / .55);
const stentOpen = (t) => inflate(t);

// ---------- vessel ----------
const C = (s) => [Math.sin(s * .085) * 1.5 + Math.sin(s * .19 + 1) * .35, Math.cos(s * .07 + .6) * 1.1 + Math.sin(s * .16) * .3];
const lesion = (s) => Math.exp(-(((s - LESION) / 1.75) ** 4));
const plaque = (s, a) => lesion(s) * (.42 + .24 * Math.cos(a - 2.1) + .11 * Math.sin(3 * a + s * 1.3) + .07 * Math.sin(5 * a - s * 2.1) + .05 * Math.sin(s * 4 + a * 2));
const R = (s, a, t) => { const o = stentOpen(t), pl = plaque(s, a) * (1 - .93 * o); const wave = .03 * pulse(t - (s - camS(t)) * .012); return 1 + wave - pl + .028 * Math.sin(a * 7 + s * .5) * (1 - lesion(s) * .7) + .02 * Math.sin(a * 3 - s * .9) + .018 * Math.sin(s * 2.3 + a); };
const camS = (t) => {
  const go = (x) => x * 6.6 + .32 * Math.sin((2 * Math.PI * x) / B - 1.1); // the flight, pushed on by each beat
  const T1 = beat(8), stop = LESION - HALF - 2.75, s1 = go(T1), v = 6.6; if (t < T1) return go(t);
  const D = beat(5), d = stop - s1, x = sat((t - T1) / D); // brake to the narrowing: cubic with matched speed
  let s = s1 + (v * D * x * (1 - x) ** 2 + d * (3 * x * x - 2 * x ** 3)); if (t > T1 + D) s = stop + .10 * (t - T1 - D);
  if (t > OPEN + .35) { const u = t - OPEN - .35; s += 1.25 * u ** 2.6; } return s;
};
const NS = 420, NA = 112, wall = new THREE.BufferGeometry(); const wp = new Float32Array((NS + 1) * (NA + 1) * 3), wc = new Float32Array(wp.length), wn = new Float32Array(wp.length), wuv = new Float32Array((NS + 1) * (NA + 1) * 2);
{ const ix = []; for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } wall.setIndex(ix); for (const [n, a, k] of [['position', wp, 3], ['color', wc, 3], ['normal', wn, 3], ['uv', wuv, 2]]) wall.setAttribute(n, new THREE.BufferAttribute(a, k)); }
const smooth = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const FLESH = [.74, .10, .085], DEEP = [.40, .018, .03], LIPID = [.98, .66, .22];
function buildWall(t) {
  const s0 = Math.floor((camS(t) - 2) * 4) / 4, len = 46; let p = 0, q = 0;
  for (let i = 0; i <= NS; i++) { const s = s0 + len * (i / NS) ** 1.45, [cx, cy] = C(s), l = lesion(s), op = stentOpen(t);
    for (let j = 0; j <= NA; j++) { const a = (j / NA) * Math.PI * 2, r = R(s, a, t), ca = Math.cos(a), sa = Math.sin(a); wp[p] = cx + r * ca; wp[p + 1] = cy + r * sa; wp[p + 2] = -s;
      const e = .02, ra = (R(s, a + e, t) - r) / e, rs = (R(s + e, a, t) - r) / e; let nx = -(ca * r + sa * ra), ny = -(sa * r - ca * ra), nz = -rs * r; const m = 1 / Math.hypot(nx, ny, nz); wn[p] = nx * m; wn[p + 1] = ny * m; wn[p + 2] = nz * m;
      const f = .5 + .5 * Math.sin(a * 7 + s * .5), v = .5 + .5 * Math.sin(a * 13 + Math.sin(s * .8) * 3 + s * .4); let c = smooth(DEEP, FLESH, .35 + .5 * f + .15 * v); c = smooth(c, LIPID, sat(plaque(s, a) * 1.5) * (1 - .45 * op) * (.7 + .3 * v)); wc[p] = c[0]; wc[p + 1] = c[1]; wc[p + 2] = c[2]; p += 3; wuv[q++] = (j / NA) * 6; wuv[q++] = s * .55; } }
  for (const k of ['position', 'color', 'normal', 'uv']) wall.attributes[k].needsUpdate = true;
}
function noiseTex() { // fine tissue relief
  const n = 256, r = rnd(5), g = Array.from({ length: 5 }, (_, o) => { const m = 8 << o; return [m, Float32Array.from({ length: m * m }, r)]; }); const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, k = .5; for (const [m, a] of g) { const fx = (x / n) * m, fy = (y / n) * m * .5, i = Math.floor(fx), j = Math.floor(fy) % m, u = fx - i, w = fy - Math.floor(fy), at = (p, q) => a[((q % m) * m + (p % m))], U = u * u * (3 - 2 * u), V = w * w * (3 - 2 * w); v += k * lerp(lerp(at(i, j), at(i + 1, j), U), lerp(at(i, j + 1), at(i + 1, j + 1), U), V); k *= .55; } const c = 255 * sat(v / 1.1), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = c; d[i + 3] = 255; }
  const x = new THREE.DataTexture(d, n, n); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; return x;
}

// ---------- scene ----------
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(scale); ren.setSize(1080, 1920, false); ren.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(72, 1080 / 1920, .05, 200); const pm = new THREE.PMREMGenerator(ren);
const inside = new THREE.Scene(), room = pm.fromScene(new RoomEnvironment(), .03).texture; inside.environment = room; inside.environmentIntensity = .16;
const studio = (() => { const e = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = new THREE.Color(.34, .37, .41); box(9, 5, 0, 9, 1, 0xffffff, 9); box(3, 9, -9, 1, 3, 0xffffff, 5); box(2, 10, 9, 0, -1, 0xffffff, 3.2); box(10, 4, 0, -9, 2, 0x1b2a38, .25); box(5, 5, 2, 1, 10, 0x263746, .4); return pm.fromScene(e, .01).texture; })();
const fog = new THREE.FogExp2(0x1c0205, .075); inside.fog = fog; inside.background = new THREE.Color(0x1c0205);
const relief = noiseTex(); const wallM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .56, specularColor: new THREE.Color(1, .42, .36), clearcoat: .07, clearcoatRoughness: .4, bumpMap: relief, bumpScale: 3, envMapIntensity: .25 });
const wallMesh = new THREE.Mesh(wall, wallM); wallMesh.frustumCulled = false; inside.add(wallMesh);
const lamp = new THREE.PointLight(0xffe2cf, 9, 0, 1.6), ahead = new THREE.PointLight(0xffb08a, 26, 0, 1.7), rim = new THREE.PointLight(0xff5a48, 8, 0, 1.8); inside.add(lamp, ahead, rim);

// red cells: a biconcave disc, turned on the lathe
const RBC = (() => { const pts = [], n = 22, r0 = 1; for (let i = 0; i <= n; i++) { const r = (i / n) * r0, x = r * r, h = .5 * Math.sqrt(Math.max(0, 1 - x)) * (.2 + 2.0 * x - 1.12 * x * x) * .85; pts.push(new THREE.Vector2(r, h)); } for (let i = n - 1; i >= 0; i--) pts.push(new THREE.Vector2(pts[i].x, -pts[i].y)); const g = new THREE.LatheGeometry(pts, 26); g.computeVertexNormals(); return g; })();
const NC = 330, cells = new THREE.InstancedMesh(RBC, new THREE.MeshPhysicalMaterial({ color: 0xc31520, roughness: .42, clearcoat: .5, clearcoatRoughness: .35, sheen: 1, sheenColor: new THREE.Color(1, .3, .2), side: THREE.DoubleSide }), NC); cells.frustumCulled = false; inside.add(cells);
const cr = rnd(77), cell = Array.from({ length: NC }, () => ({ s: cr() * 60, a: cr() * 6.283, r: .30 + .55 * Math.sqrt(cr()), v: .82 + .36 * cr(), k: .105 + .05 * cr(), ax: new THREE.Vector3(cr() - .5, cr() - .5, cr() - .5).normalize(), w: .5 + 1.4 * cr(), p: cr() * 6.283 }));
// how far the blood has moved: it runs with us, thins at the narrowing, stands still behind the balloon, then rushes
const flowTab = (() => { const n = Math.ceil(DUR * 120), a = new Float32Array(n + 2); for (let i = 1; i < n + 2; i++) { const t = i / 120; let v = 8.6 + 6 * (pulse(t) - .25); v *= 1 - .72 * ss(beat(8), beat(11), t); v *= 1 - .97 * ss(beat(13), beat(13.7), t); if (t > OPEN + .12) v = lerp(v, 25 + 7 * pulse(t), ss(OPEN + .12, OPEN + .8, t)); a[i] = a[i - 1] + v / 120; } return a; })();
const flow = (t) => { const x = Math.max(0, t) * 120, i = Math.floor(x); return lerp(flowTab[i], flowTab[i + 1] ?? flowTab[i], x - i); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
function placeCells(t) {
  const c0 = camS(t) + .9, F = flow(t), len = 44; cell.forEach((c, i) => { let d = (c.s + F * c.v - c0) % len; if (d < 0) d += len; const s = c0 + d, a = c.a + .18 * Math.sin(t * .7 + c.p), [cx, cy] = C(s); let rr = c.r * Math.min(1, R(s, a, t)) * .9;
    const near = Math.abs(s - LESION) < HALF + .9, busy = inflate(t) * (1 - deflate(t)); let k = c.k; if (near) k *= 1 - sat(busy * 3); if (near && t > beat(10.5) && t < OPEN + .3) rr = Math.max(rr, .45); // no cell inside the balloon
    k *= ss(0, .8, d); if (d < 2.2) rr = Math.max(rr, .52); if (Math.sin(a) > .05 && t < OPEN) k *= ss(2.6, 4.6, d); /* the words sit there */ // never into the lens
    V.set(cx + rr * Math.cos(a), cy + rr * Math.sin(a), -s); Q.setFromAxisAngle(c.ax, c.p + t * c.w * 1.5); S.setScalar(Math.max(k, 1e-4)); cells.setMatrixAt(i, M.compose(V, Q, S)); }); cells.instanceMatrix.needsUpdate = true;
}

// ---------- the stent: rings of crowns joined by links; struts keep their length, so an opening ring gets shorter ----------
const CROWNS = 8, RINGS = 9, SEG = 14, SIDE = 7;
function stentGeo() { const nR = CROWNS * SEG, verts = (RINGS * nR + (RINGS - 1) * 4 * 5) * SIDE; const g = new THREE.BufferGeometry(), p = new Float32Array(verts * 3), n = new Float32Array(verts * 3), ix = []; let b = 0;
  for (let k = 0; k < RINGS; k++) { for (let i = 0; i < nR; i++) for (let j = 0; j < SIDE; j++) { const a = b + i * SIDE + j, c = b + ((i + 1) % nR) * SIDE + j, a1 = b + i * SIDE + ((j + 1) % SIDE), c1 = b + ((i + 1) % nR) * SIDE + ((j + 1) % SIDE); ix.push(a, a1, c, c, a1, c1); } b += nR * SIDE; }
  for (let k = 0; k < (RINGS - 1) * 4; k++) { for (let i = 0; i < 4; i++) for (let j = 0; j < SIDE; j++) { const a = b + i * SIDE + j, c = a + SIDE, a1 = b + i * SIDE + ((j + 1) % SIDE), c1 = a1 + SIDE; ix.push(a, a1, c, c, a1, c1); } b += 5 * SIDE; }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; }
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
function buildStent(g, rad, half, w, at) { // rad(z -half..half) -> radius; at(x,y,z) -> world
  const p = g.attributes.position.array, n = g.attributes.normal.array; let o = 0; const pitch = (2 * half) / RINGS; const r0 = rad(0), amp = pitch * .5 * Math.sqrt(Math.max(.28, 1 - .5 * r0 * r0)) * .98;
  const zig = (u) => { const x = (((u / Math.PI) % 2) + 2) % 2, tri = x < 1 ? x * 2 - 1 : 3 - x * 2; return Math.sin(tri * 1.25) / Math.sin(1.25); };
  const pt = (k, th, out) => { const ph = k % 2 ? Math.PI : 0, z = -half + pitch * (k + .5) + amp * zig(th * CROWNS + ph), r = rad(z); return out.set(r * Math.cos(th), r * Math.sin(th), z); };
  const ring = (c, tan, nor) => { v3.crossVectors(tan, nor).normalize(); v4.crossVectors(v3, tan).normalize(); for (let j = 0; j < SIDE; j++) { const a = (j / SIDE) * 6.2832, x = Math.cos(a), y = Math.sin(a), nx = v4.x * x + v3.x * y, ny = v4.y * x + v3.y * y, nz = v4.z * x + v3.z * y; const q = at(c.x + nx * w * .8, c.y + ny * w * .8, c.z + nz * w); p[o] = q[0]; p[o + 1] = q[1]; p[o + 2] = q[2]; n[o] = nx; n[o + 1] = ny; n[o + 2] = -nz; o += 3; } };
  const N = CROWNS * SEG, c = new THREE.Vector3(), nor = new THREE.Vector3();
  for (let k = 0; k < RINGS; k++) for (let i = 0; i < N; i++) { const th = (i / N) * 6.283185; pt(k, th, c); pt(k, th + .004, v1); pt(k, th - .004, v2); v1.sub(v2).normalize(); nor.set(Math.cos(th), Math.sin(th), 0); ring(c, v1.clone(), nor); }
  for (let k = 0; k < RINGS - 1; k++) for (let m = 0; m < 4; m++) { const th = ((m * 2 + (k % 2) + .25 * 0) * 6.283185) / CROWNS + (k % 2 ? 0 : 0) + (Math.PI / 2) / CROWNS * (1) , A = new THREE.Vector3(), Z = new THREE.Vector3(); // from crest to crest
      let best = th, bz = -9; for (let q = 0; q < 24; q++) { const x = th + (q / 24 - .5) * (6.283185 / CROWNS); pt(k, x, A); if (A.z > bz) { bz = A.z; best = x; } } pt(k, best, A); pt(k + 1, best, Z); const tan = Z.clone().sub(A).normalize(); if (tan.lengthSq() < .5) tan.set(0, 0, 1); nor.set(Math.cos(best), Math.sin(best), 0); for (let i = 0; i < 5; i++) ring(c.lerpVectors(A, Z, i / 4), tan, nor); }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}
const metal = new THREE.MeshStandardMaterial({ color: 0xe6ecf1, metalness: 1, roughness: .22, envMap: studio, envMapIntensity: .62, side: THREE.DoubleSide }); const sg = stentGeo(), stent = new THREE.Mesh(sg, metal); stent.frustumCulled = false; inside.add(stent);

// balloon, catheter and wire share one path: in from below the lens, onto the axis of the vessel
const path = (s, t) => { const c = camS(t), [x, y] = C(s), k = 1 - ss(c - .4, c + 3.6, s); return [x + .10 * k, y - .78 * k]; };
function tube(g, f, n, m, s0, s1, t) { const p = g.attributes.position.array, nn = g.attributes.normal.array; let o = 0; for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), [x, y] = path(s, t), r = f(s, i / n); for (let j = 0; j <= m; j++) { const a = (j / m) * 6.283185, ca = Math.cos(a), sa = Math.sin(a), dr = (f(s + .01, (i + .01) / n) - r) / .01; p[o] = x + r * ca; p[o + 1] = y + r * sa; p[o + 2] = -s; const k = 1 / Math.hypot(1, dr); nn[o] = ca * k; nn[o + 1] = sa * k; nn[o + 2] = dr * k; o += 3; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
function tubeGeo(n, m) { const g = new THREE.BufferGeometry(), c = (n + 1) * (m + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(c * 3), 3)); const ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(ix); return g; }
const mk = (n, m, mat) => { const x = new THREE.Mesh(tubeGeo(n, m), mat); x.frustumCulled = false; inside.add(x); return x; };
const wire = mk(120, 28, new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: .48, envMap: studio, envMapIntensity: .6 })), shaft = mk(90, 40, new THREE.MeshPhysicalMaterial({ color: 0x6fa6ee, roughness: .72, clearcoat: 0, envMap: studio, envMapIntensity: .3 }));
const balloon = mk(90, 48, new THREE.MeshPhysicalMaterial({ color: 0xbfd9e6, roughness: .12, clearcoat: 1, clearcoatRoughness: .06, transparent: true, opacity: .34, envMap: studio, envMapIntensity: .5, side: THREE.FrontSide, depthWrite: false })); balloon.renderOrder = 3; stent.renderOrder = 2;
const crimp = .25, openR = .915;
function device(t) {
  const come = io((t - beat(8.6)) / beat(3.5)), tipW = lerp(camS(t) - 1, LESION + 16, io((t - beat(7.6)) / beat(3.2))), back = io((t - OPEN - .1) / 1.0), center = lerp(camS(t) - 5.5, LESION, come) - back * 11, inf = inflate(t), d = deflate(t), show = t > beat(7.6) && t < OPEN + 1.7;
  wire.visible = show; shaft.visible = balloon.visible = t > beat(8.6) && t < OPEN + 1.4; const wBack = io((t - OPEN - .45) / 1.0);
  if (show) tube(wire.geometry, () => .022, 120, 28, camS(t) - 1.2, Math.max(camS(t) - 1.1, tipW - wBack * 26), t);
  if (shaft.visible) { const e = center + HALF + 1.1; tube(shaft.geometry, (s) => .062 * (1 - .65 * ss(e - .6, e, s)), 90, 40, Math.min(camS(t) - 1.2, e - .1), e, t); const rb = lerp(crimp - .03, openR - .03, inf) * (1 - d * .84) + .0; tube(balloon.geometry, (s) => { const u = Math.abs(s - center) / (HALF + .75); return Math.max(.064, .064 + (rb - .064) * Math.sqrt(sat((1 - u) * 4.2)) ); }, 90, 48, center - HALF - .74, center + HALF + .74, t); }
  const sc = t < OPEN ? center : LESION, r = lerp(crimp, openR, stentOpen(t)); stent.visible = t > beat(8.6);
  if (stent.visible) buildStent(sg, (z) => r + (r > .5 ? .012 : 0) * Math.sin(z), HALF * (1 - .04 * stentOpen(t)), lerp(.026, .036, stentOpen(t)), (x, y, z) => { const s = sc + z, [cx, cy] = t < OPEN ? path(s, t) : C(s); return [cx + x, cy + y, -s]; });
}

// ---------- the light scene: the stent alone, then end-on as the 0 ----------
const day = new THREE.Scene(); day.background = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--ground').trim());
day.environment = studio;
const sg2 = stentGeo(), solo = new THREE.Mesh(sg2, new THREE.MeshStandardMaterial({ color: 0x9fabb6, metalness: 1, roughness: .2, side: THREE.DoubleSide })); buildStent(sg2, () => 1, 2.35, .043, (x, y, z) => [x, y, -z]); solo.frustumCulled = false; const pivot = new THREE.Group(); pivot.add(solo); day.add(pivot);
{ // a soft contact shade behind it, so it floats in a room and not on a swatch
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(40,52,64,.34)'); g.addColorStop(1, 'rgba(40,52,64,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.position.set(0, -2.9, -1.5); day.add(m); day.userData.shade = m; }
const dayCam = new THREE.PerspectiveCamera(30, 1080 / 1920, .1, 100);

// ---------- words ----------
const $ = (i) => document.getElementById(i); const words = {};
for (const e of document.querySelectorAll('.t')) if (!['n', 't6'].includes(e.id)) { const parts = e.innerHTML.split(/(<br>|\s+)/).filter((x) => x.trim()); e.innerHTML = parts.map((w) => (w === '<br>' ? w : `<span class="w">${w}</span>`)).join(' '); words[e.id] = [...e.querySelectorAll('.w')]; }
function say(id, t, at, off, { step = .12, rise = 46 } = {}) { const e = $(id); const on = t >= at && t < off + .4; e.style.opacity = on ? 1 : 0; if (!on) return; const x = sat((t - off) / .36), q = x ** 2.2; words[id].forEach((w, i) => { const k = out5((t - at - i * step) / .75); w.style.opacity = sat(k * 1.6) * (1 - q); w.style.transform = `translateY(${(1 - k) * rise - q * 40}px)`; w.style.filter = k < .98 || q > 0 ? `blur(${((1 - k) * 10 + q * 10).toFixed(2)}px)` : 'none'; }); }

window.__duration = DUR;
window.__seek = async (t) => {
  const tm = LIGHT + .25; let white = 0;
  if (t < tm) {
    const s = camS(t), [x, y] = C(s), look = 3.6, [lx, ly] = C(s + look); const sway = 1 - ss(beat(10), beat(13), t) * .8, bump = pulse(t) * .012; cam.position.set(x + .16 * Math.sin(t * .8) * sway, y + .12 * Math.cos(t * .63) * sway + bump, -s); cam.up.set(Math.sin(.10 * Math.sin(t * .5) * sway), 1, 0); cam.lookAt(lx, ly, -s - look); cam.fov = 72 + 16 * ss(OPEN + .4, LIGHT, t); cam.updateProjectionMatrix();
    buildWall(t); placeCells(t); device(t); const bt = pulse(t), op = ss(OPEN - .02, OPEN + .5, t), rush = ss(OPEN + 1.5, tm, t), dim = ss(beat(9), beat(12), t) * (1 - op);
    lamp.position.set(x + .3, y + .45, -s + .35); lamp.intensity = 2.3 + 1.0 * bt - .5 * dim; const as = t > beat(8) ? lerp(s + 13, LESION + 9, ss(beat(8), beat(12), t)) : s + 13, [ax, ay] = C(as + rush * 24); ahead.position.set(ax, ay, -as - rush * 24); ahead.intensity = 5 + 2.4 * bt - 1.5 * dim + 4 * op + 260 * rush ** 2; ahead.color.setRGB(1, lerp(.62, .78, op), lerp(.45, .6, op)); const [rx, ry] = C(s + 5); rim.position.set(rx - .5, ry + .5, -s - 5); rim.intensity = 1.6 + 1.6 * bt - .6 * dim;
    fog.color.setRGB(lerp(.030, .95, rush ** 2.2), lerp(.003, .80, rush ** 2.4), lerp(.005, .70, rush ** 2.4)); inside.background.copy(fog.color); fog.density = lerp(.075, .05, op); ren.toneMappingExposure = 1.0 + .08 * bt + .12 * op; ren.render(inside, cam); white = ss(LIGHT - .42, LIGHT + .14, t);
  } else {
    const turn = io((t - LIGHT - .1) / (YEAR - LIGHT + .15)), u = t - LIGHT, yr = turn; pivot.rotation.set(0, 0, 0); pivot.rotation.order = 'YXZ'; pivot.rotation.y = lerp(-1.72, 0, turn) + .02 * Math.sin(t * .9) * turn; pivot.rotation.x = lerp(.30, .0, turn) + .015 * Math.sin(t * .7) * turn; solo.rotation.z = -.55 + t * .11;
    const z = lerp(12.5, 13.2, turn), hw = Math.tan((15 * Math.PI) / 180) * z * (1080 / 1920); dayCam.position.set(0, 0, z); dayCam.lookAt(0, 0, 0); const px = (hw * 2) / 1080; const ox = lerp(0, -104, turn) * px, oy = lerp(20, 130, turn) * px, k = lerp(1.0, .47, turn) * (1 + (.012 + .024 * turn) * pulse(t)); pivot.position.set(ox, oy, 0); pivot.scale.setScalar(k * (1 + .06 * (1 - out3(u / 2)))); day.userData.shade.position.set(ox, oy - lerp(2.5, 1.55, turn), -1.5); day.userData.shade.material.opacity = 1 - ss(.35, .9, turn); ren.toneMappingExposure = 1.0; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.render(day, dayCam); white = 1 - ss(tm, tm + .55, t);
  }
  $('shade').style.background = `rgba(243,247,253,${white.toFixed(3)})`;
  say('t1', t, .12, beat(6.9)); say('t1b', t, beat(2.55), beat(6.9), { step: .16, rise: 60 }); say('t2', t, beat(8.4), beat(12.6), { step: .3 }); say('t3', t, OPEN + .42, beat(19.3), { step: .16, rise: 60 });
  const n = $('n'), i = Math.floor(t / B + 1e-6); if (i >= 13 && i < 16) { const u = t / B - i, k = out5(u / .5); n.textContent = 16 - i; n.style.opacity = sat(u * 9) * (1 - sat((u - .72) / .26) ** 2); n.style.transform = `scale(${lerp(1.5, 1, k) - .03 * u})`; n.style.filter = `blur(${(14 * (1 - out3(u / .22))).toFixed(1)}px)`; } else n.style.opacity = 0;
  const Y = { y1: 160, y3: 712, y4: 916 }; [['y1', 0], ['y3', .1], ['y4', .2]].forEach(([id, d]) => { const e = $(id), k = out5((t - YEAR + .42 - d) / .8); e.style.opacity = sat(k * 1.5); const w = e.offsetWidth; e.style.left = Y[id] - w / 2 + 'px'; e.style.top = 960 - 130 - 190 + 'px'; e.style.transform = `translateY(${(1 - k) * 120}px)`; e.style.filter = k < .985 ? `blur(${((1 - k) * 12).toFixed(1)}px)` : 'none'; });
  say('t4', t, YEAR - beat(.35), 99, { step: .13 }); say('t5', t, beat(26.4), 99, { step: .13 }); const g = $('t6'), k6 = out5((t - beat(28)) / .9); g.style.opacity = sat(k6 * 1.4); g.style.transform = `translateY(${(1 - k6) * 40}px)`;
};
const sig = await fetch('./signature.html').then((r) => (r.ok ? r.text() : 'Dr. Agron Qerimi')); $('sig').innerHTML = sig; await document.fonts.ready; for (const f of ['560 90px Film', '660 70px Film', '500 42px FilmText', '640 50px FilmText']) await document.fonts.load(f, 'Gëzuar'); await window.__seek(0); window.__ready = true;
