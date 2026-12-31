// Renders a film page (window.__duration, async window.__seek(t)) to video, frame by frame.
//   node shared/render.mjs <film> out.mp4 [--scale 1] [--workers 2] [--from s] [--to s]
//   node shared/render.mjs <film> --still 1.2,3.4 outdir [--scale .5]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node-tools/')('playwright'); }
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const scale = +opt('scale', 1), workers = +opt('workers', 2), from = +opt('from', 0), to = opt('to'), stills = opt('still'), crf = opt('crf', '16'); const [film, out] = a; const FPS = 30, W = 1080, H = 1920;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(f)] ?? 'application/octet-stream'); r.end(b); }); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const open = async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--force-color-profile=srgb'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(0); p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 500))); p.on('console', (m) => { if (!/GL Driver|GPU stall/.test(m.text())) console.log('[page]', m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/${film}/index.html?scale=${scale}`); await p.waitForFunction(() => window.__ready === true); return [b, p];
};
const shot = (p) => p.screenshot({ type: 'jpeg', quality: 94 });
if (stills) {
  fs.mkdirSync(out, { recursive: true }); const ts = stills.split(',').map(Number), n = Math.min(workers, ts.length); const q = ts.map((t, i) => [i, t]);
  await Promise.all(Array.from({ length: n }, async () => { const [b, p] = await open(); while (q.length) { const [i, t] = q.shift(); await p.evaluate((x) => window.__seek(x), t); fs.writeFileSync(path.join(out, `${String(i).padStart(2, '0')}_${t.toFixed(2)}.jpg`), await shot(p)); } await b.close(); }));
} else {
  const [b0, p0] = await open(); const dur = await p0.evaluate(() => window.__duration); await b0.close(); const f0 = Math.round(from * FPS), f1 = Math.round((to ? +to : dur) * FPS), N = f1 - f0, seg = []; const w = path.join(ROOT, 'work', film); fs.mkdirSync(w, { recursive: true }); let done = 0; const T = Date.now();
  await Promise.all(Array.from({ length: workers }, async (_, k) => {
    const s = f0 + Math.floor((N * k) / workers), e = f0 + Math.floor((N * (k + 1)) / workers), file = path.join(w, `seg${k}.mp4`); seg[k] = file; const [b, p] = await open();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${Math.round(W * scale)}:${Math.round(H * scale)}:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = s; f < e; f++) { await p.evaluate((x) => window.__seek(x), f / FPS); if (!ff.stdin.write(await shot(p))) await new Promise((r) => ff.stdin.once('drain', r)); if (++done % 60 === 0) console.log(`${done}/${N} frames, ${((Date.now() - T) / 1000).toFixed(0)}s`); }
    ff.stdin.end(); await new Promise((r) => ff.once('close', r)); await b.close();
  }));
  fs.writeFileSync(path.join(w, 'list.txt'), seg.map((s) => `file '${s}'`).join('\n')); await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(w, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }).once('close', r)); console.log('wrote', out, `${((Date.now() - T) / 1000).toFixed(0)}s`);
}
srv.close(); process.exit(0);
