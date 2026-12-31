// src/lib/maketa.ts
var ME = { x: 26.5, z: -7.6, w: 20, d: 15.2, pod: 4.9, fh: 3.3, floors: 12, start: 2 };
var lerp = (a, b, t) => a + (b - a) * t;
var sat = (x) => Math.min(1, Math.max(0, x));
var ss = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function spline(keys, t) {
  const n = keys.length, D = keys[0].length, out = [];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  for (let k = 1; k < D; k++) {
    const s = (j) => (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]);
    const m = (j) => {
      if (j === 0) return s(0);
      if (j === n - 1) return s(n - 2) * 0.35;
      const a = s(j - 1), b = s(j);
      return a * b <= 0 ? 0 : 2 * a * b / (a + b);
    };
    const h = keys[i + 1][0] - keys[i][0], u = sat((t - keys[i][0]) / h), u2 = u * u, u3 = u2 * u;
    out.push((2 * u3 - 3 * u2 + 1) * keys[i][k] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * keys[i + 1][k] + (u3 - u2) * h * m(i + 1));
  }
  return out;
}
var MOVES = {
  wide: [[0, 90, 0, 118, 8, 0, 4.8, 30], [0.2, 60, -2, 138, 7, 4, 5, 30], [0.48, 15, -6, 128, 7, 23, 0, 30], [0.72, 6, -9, 104, 11, 32, 0, 30], [1, -2, -11, 72, 14.5, 43, 0, 30]],
  tall: [[0, 90, 0, 100, 27.2, 0, 15.6, 46], [0.2, 62, 0, 116, 26.5, 4, 12, 46], [0.48, 18, -3, 112, 26, 24, 0, 46], [0.72, 7, -5, 88, 26, 32, 0, 46], [1, -3, -6, 60, 26, 43, 0, 46]]
};
var riseAt = (t) => ss(0.27, 0.62, t);
var roofY = (rise) => ME.pod + (ME.start + (ME.floors - ME.start) * rise) * ME.fh;
function camera([pitch, yaw, R, x, y, z, fov], aspect) {
  const p = pitch * Math.PI / 180, a = yaw * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const rot = (vx, vy, vz) => [c * vx + s * vz, vy, -s * vx + c * vz];
  const f = rot(0, -Math.sin(p), -Math.cos(p)), u = rot(0, Math.cos(p), -Math.sin(p));
  const r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
  return { pos: [x - f[0] * R, y - f[1] * R, z - f[2] * R], r, u, f, tan: Math.tan(fov * Math.PI / 360), aspect };
}
var cameraAt = (t, v, aspect) => camera(spline(MOVES[v], t), aspect);
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function project(cam, v) {
  const d = [v[0] - cam.pos[0], v[1] - cam.pos[1], v[2] - cam.pos[2]], z = dot(d, cam.f);
  return [dot(d, cam.r) / (z * cam.tan * cam.aspect) * 0.5 + 0.5, 0.5 - dot(d, cam.u) / (z * cam.tan) * 0.5];
}
var roofPlane = (rise) => {
  const a = ME.w / 2 - 1.5;
  return { o: [ME.x - a, roofY(rise) + 0.02, ME.z - 3.9], w: [2 * a, 0, 0], h: [0, 0, 7.2] };
};
var signPlane = (rise) => {
  const a = ME.w / 2 - 0.4, y = roofY(rise);
  return { o: [ME.x - a, y + 6, ME.z + ME.d / 2 - 0.54], w: [2 * a, 0, 0], h: [0, -4.5, 0] };
};
function groundPlane(v, aspect) {
  const [, , R, x, , z, fov] = MOVES[v][0].slice(1), hh = R * Math.tan(fov * Math.PI / 360), hw = hh * aspect;
  return { o: [x - hw, 0, z - hh], w: [2 * hw, 0, 0], h: [0, 0, 2 * hh] };
}
function cover(bw, bh, aspect, ax = 0.5, ay = 0) {
  const w = Math.max(bw, bh * aspect), h = w / aspect;
  return { w, h, x: (bw - w) * ax, y: (bh - h) * ay };
}
function lay(cam, p, ew, eh, fit) {
  const col = (v, point) => {
    const d = point ? [v[0] - cam.pos[0], v[1] - cam.pos[1], v[2] - cam.pos[2]] : v;
    const X = dot(d, cam.r) / (cam.tan * cam.aspect), Y = dot(d, cam.u) / cam.tan, Z = dot(d, cam.f);
    return [fit.w * 0.5 * (X + Z) + fit.x * Z, fit.h * 0.5 * (Z - Y) + fit.y * Z, Z];
  };
  const a = col([p.w[0] / ew, p.w[1] / ew, p.w[2] / ew], false), b = col([p.h[0] / eh, p.h[1] / eh, p.h[2] / eh], false), c = col(p.o, true), k = 1 / c[2];
  const n = (x) => +(x * k).toPrecision(8);
  return `matrix3d(${n(a[0])},${n(a[1])},0,${n(a[2])},${n(b[0])},${n(b[1])},0,${n(b[2])},0,0,1,0,${n(c[0])},${n(c[1])},0,1)`;
}
function layQuad(q, ew, eh, fit) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(([x, y]) => [fit.x + x * fit.w, fit.y + y * fit.h]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / D, h = (dx1 * dy3 - dx3 * dy1) / D;
  return `matrix3d(${(x1 - x0 + g * x1) / ew},${(y1 - y0 + g * y1) / ew},0,${g / ew},${(x3 - x0 + h * x3) / eh},${(y3 - y0 + h * y3) / eh},0,${h / eh},0,0,1,0,${x0},${y0},0,1)`;
}
export {
  ME,
  MOVES,
  camera,
  cameraAt,
  cover,
  groundPlane,
  lay,
  layQuad,
  lerp,
  project,
  riseAt,
  roofPlane,
  roofY,
  sat,
  signPlane,
  spline,
  ss
};
