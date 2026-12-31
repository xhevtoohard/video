"""Scores for the films, written on the picture's beat grid and played on sampled instruments (MuseScore General / FluidR3, both MIT).
   python3 shared/score.py cardio|consulting   -> work/<film>.wav (48 kHz stereo)"""
import sys, os, subprocess, numpy as np, mido
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = os.path.join(ROOT, 'work'); os.makedirs(W, exist_ok=True)
SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; rng = np.random.default_rng(27)

def play(name, prog, notes, bpm, dur, bank=0, cc=(), hum=.006):
    """notes: (beat, length in beats, midi pitch, velocity 0..1)"""
    m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm))); ch = 9 if bank == 128 else 0
    ev = [(0, 0, mido.Message('program_change', channel=ch, program=prog)), (0, 0, mido.Message('control_change', channel=ch, control=91, value=0)), (0, 0, mido.Message('control_change', channel=ch, control=93, value=0))]
    ev += [(int(b * 960), 0, mido.Message('control_change', channel=ch, control=c, value=int(v))) for b, c, v in cc]
    for b, l, p, v in notes:
        b = max(0, b + rng.normal(0, hum) * (bpm / 60)); vel = int(np.clip(v * 127 + rng.normal(0, 3), 1, 127)); ev += [(int(b * 960), 2, mido.Message('note_on', channel=ch, note=p, velocity=vel)), (int((b + l) * 960), 1, mido.Message('note_off', channel=ch, note=p))]
    ev.sort(key=lambda e: (e[0], e[1])); last = 0
    for t, _, msg in ev: msg.time = t - last; last = t; tr.append(msg)
    f = f'{W}/_{name}'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-R', '0', '-C', '0', '-r', str(SR), '-O', 'float', '-T', 'raw', '-F', f + '.raw', SF, f + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a = np.fromfile(f + '.raw', '<f4').reshape(-1, 2).astype(float); os.remove(f + '.raw'); os.remove(f + '.mid'); n = int(dur * SR); return np.vstack([a, np.zeros((max(0, n - len(a)), 2))])[:n]
def filt(a, kind, f, o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), a, axis=0)
def reverb(a, sec, pre=.02, lp=6000, hp=180):
    n = int(sec * 1.6 * SR); t = np.arange(n) / SR; ir = rng.normal(size=(n, 2)) * np.exp(-6.9 * t / sec)[:, None]; ir = filt(filt(ir, 'low', lp), 'high', hp); ir *= (1 - np.exp(-t / .012))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); out = np.stack([fftconvolve(a[:, i], ir[:, i])[:len(a)] for i in (0, 1)], 1); d = int(pre * SR); return np.vstack([np.zeros((d, 2)), out])[:len(a)]
def put(buf, s, at, g=1., pan=0.):
    i = int(round(at * SR)); s = s[:, None] * [np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414] if s.ndim == 1 else s; n = min(len(s), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += g * s[:n]
def thump(f0, f1, dec, n=.5): t = np.arange(int(n * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t * 38); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dec) * (1 - np.exp(-t / .0022))
def tap(f, dec=.012, bw=.5, n=.12): t = np.arange(int(n * SR)) / SR; x = filt(rng.normal(size=len(t)), 'band', [f * (1 - bw / 2), min(f * (1 + bw / 2), 23000)]); return x / np.abs(x).max() * np.exp(-t / dec)
def finish(mix, name, fade, lufs=-14):
    n = len(mix); k = int(fade * SR); mix[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]; mix = filt(mix, 'high', 28); mix /= np.sqrt((mix ** 2).mean()) * 7; mix = np.tanh(mix * 1.15) / 1.15; tmp = f'{W}/_{name}.f32'; mix.astype('<f4').tofile(tmp); io = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', tmp]
    q = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *io, '-af', f'loudnorm=I={lufs}:TP=-1.2:LRA=14:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; import json; j = json.loads(q[q.rindex('{'):q.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *io, '-af', f"loudnorm=I={lufs}:TP=-1.2:LRA=14:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true", '-ar', str(SR), f'{W}/{name}.wav'], check=True); os.remove(tmp); print(name, f'{n / SR:.2f}s', {k: j[k] for k in ('input_i', 'input_tp', 'input_lra')})

def cardio():
    bpm, B, D = 72, 60 / 72, 32 * 60 / 72 + .0; P = lambda *a, **k: play(*a, bpm=bpm, dur=D, **k)
    # B minor to D major: the opening on beat 16 is the first time we hear home
    pno = []; arp = lambda b, ps, v=.42, st=.5: [pno.append((b + i * st, 2.4, p, v * (1 if i % 4 == 0 else .78))) for i, p in enumerate(ps)]
    arp(0, [59, 66, 71, 74, 66, 71, 78, 74], .40); arp(4, [55, 62, 71, 74, 62, 69, 78, 74], .43); arp(8, [52, 59, 67, 71, 59, 66, 74, 71], .42); pno += [(12, 4, 54, .42), (12, 4, 61, .36), (12.02, 3, 66, .34)]
    pno += [(16, 5, p, .74) for p in (38, 50, 57, 62, 66, 74)]; arp(16.5, [69, 74, 78, 81, 78, 74, 69], .50); pno += [(20, 4, p, .58) for p in (45, 57, 61, 64)]; arp(20.5, [69, 73, 76, 81, 76, 73, 69], .46); pno += [(24, 5, p, .62) for p in (43, 50, 59, 62, 69)]; arp(24.5, [66, 71, 74, 78, 74, 71, 66], .44); pno += [(28, 4, p, .5) for p in (38, 50, 57, 62, 66)] + [(28.5, 3, 69, .36), (29, 3, 74, .36), (30, 2, 78, .32)]
    mel = [(17, 1.5, 78, .5), (18.5, 1.5, 81, .52), (20, 2.5, 76, .5), (22.5, 1.5, 73, .44), (24, 2, 74, .5), (26, 2, 78, .5), (28, 4, 74, .42)]
    piano = P('p', 0, pno); piano = filt(piano, 'low', 5200)
    ch = [(0, 4, (47, 54, 62)), (4, 4, (43, 55, 62)), (8, 4, (40, 55, 59)), (12, 4, (42, 54, 59, 61)), (16, 4, (38, 50, 57, 66, 69)), (20, 4, (37, 49, 57, 64, 69)), (24, 4, (43, 50, 59, 66, 69)), (28, 4, (38, 50, 57, 66, 69))]
    sw = [(i * .25, 11, v) for i, v in enumerate(np.interp(np.arange(0, 32, .25), [0, 3, 8, 12, 13, 15.8, 16, 18, 24, 30, 32], [34, 52, 58, 62, 50, 112, 122, 108, 104, 84, 40]))]
    strs = P('s', 48, [(b, l + .15, p, .55) for b, l, ps in ch for p in ps], cc=sw, hum=.01); cel = P('c', 42, [(0, 4, 47, .5), (4, 4, 43, .5), (8, 4, 52, .5), (12, 3.9, 54, .55), (16, 4, 57, .6), (20, 4, 52, .55), (24, 2, 55, .55), (26, 2, 57, .55), (28, 4, 50, .5)], cc=sw); vln = P('v', 49, mel, cc=[(0, 11, 92)]); cho = P('h', 52, [(16, 4, p, .5) for p in (62, 66, 69)] + [(20, 4, p, .45) for p in (61, 64, 69)] + [(24, 4, p, .45) for p in (62, 66, 71)] + [(28, 4, p, .4) for p in (62, 66, 69)]); hp = P('a', 46, [(15.5 + i * .0625, 3, p, .4 + i * .012) for i, p in enumerate((50, 54, 57, 62, 66, 69, 74, 78))] + [(24 + i * .09, 3, p, .4) for i, p in enumerate((55, 62, 66, 71, 74))])
    n = int(D * SR); heart = np.zeros((n, 2)); lub, dub = thump(92, 44, .085), thump(118, 58, .055)
    for i in range(32): # the same lub-dub that moves the picture
        g = np.interp(i, [0, 8, 12.9, 13, 15, 16, 20, 24, 31], [1.0, .95, .85, 1.35, 1.6, 1.5, .8, .6, .35]); put(heart, lub, (i + .045) * B, .9 * g); put(heart, dub, (i + .325) * B, .55 * g)
    t = np.arange(n) / SR; air = filt(rng.normal(size=(n, 2)), 'band', [220, 1500]); env = np.interp(t / B, [0, 15.7, 16.2, 17.2, 19.6, 20.6, 32], [.0, .0, .9, .45, .75, .0, 0]); air *= (env * .012)[:, None]
    dry = 1.5 * piano + .60 * strs + .75 * cel + .42 * vln + .38 * cho + .6 * hp; mix = dry + .42 * reverb(dry, 2.8, .03, 5200) + .34 * heart + .05 * reverb(heart, 1.2) + air; finish(mix, 'cardio', 1.1, -15)

def consulting():
    bpm, B, D = 120, .5, 24.; P = lambda *a, **k: play(*a, bpm=bpm, dur=D, **k); sw = lambda b: b if (b * 2) % 1 == 0 and (b * 2) % 2 == 0 else b
    piz, bas, mar, clr, brs, strn, glo, dr = [], [], [], [], [], [], [], []
    # 0-4 s: loose figures, a tick and a question
    for b, p in [(0, 62), (.75, 69), (1.5, 65), (2.5, 74), (3, 72), (3.75, 69), (4, 67), (4.75, 74), (5.5, 70), (6.5, 65), (7, 64), (7.5, 61)]: piz.append((b, .3, p, .56)); mar.append((b + .5, .3, p + 12, .3)) if p % 2 else None
    # 8-16 beats: everything drops into its row
    prog = [(8, 38, (62, 65, 69, 72)), (10, 43, (62, 65, 71, 74)), (12, 36, (60, 64, 67, 71)), (14, 45, (61, 64, 67, 73))]
    for b, r0, ps in prog:
        bas += [(b, .45, r0 + 0, .8), (b + .75, .2, r0 + 12, .55), (b + 1, .4, r0 + 7, .7), (b + 1.5, .3, r0 + 12, .62)]; piz += [(b + i * .25, .2, ps[[0, 2, 1, 3, 2, 1, 3, 2][i]], .62 if i % 4 == 0 else .42) for i in range(8)]; mar += [(b + .5, .2, p, .42) for p in ps[1:]] + [(b + 1.5, .2, p, .42) for p in ps[1:]]
    clr += [(9, .4, 74, .5), (9.5, .4, 77, .52), (10, .9, 76, .55), (11.5, .4, 74, .5), (12, .9, 72, .55), (13, .4, 71, .5), (13.5, .4, 72, .5), (14, 1.6, 73, .55)]
    piz += [(16 + i * .125, .15, p, .46 + i * .01) for i, p in enumerate((86, 84, 81, 79, 77, 74, 72, 69, 67, 65, 62, 60, 57, 55, 53))]; # the year is added up
    for b, r0, ps in [(18, 38, (57, 62, 65, 69)), (20, 34, (58, 62, 65, 69))]: bas += [(b, .9, r0, .85), (b + 1.5, .4, r0 + 12, .6)]; strn += [(b, 1.6, p, .5) for p in ps]; piz += [(b + .5 * i, .2, ps[i % 4] + 12, .5) for i in range(1, 4)]
    bas += [(22, .9, 45, .7)]; piz += [(22, .3, 61, .6), (22, .3, 64, .6), (22, .3, 67, .6)]
    strn += [(24, 3.9, p, .38) for p in (57, 61, 64, 67)]; trem = [(24 + i * .125, .12, p, .22 + .5 * (i / 32) ** 1.6) for i in range(31) for p in (69, 73, 76)]
    # 28: the digit turns, F major, everybody in
    for bar, (r0, ps, tp) in enumerate([(41, (65, 69, 72, 77), 77), (38, (62, 65, 69, 74), 74), (34, (62, 65, 70, 74), 74), (36, (60, 64, 67, 72), 76), (41, (65, 69, 72, 77), 77), (38, (62, 65, 69, 74), 81)]):
        b = 28 + bar * 2; bas += [(b + o, .3, r0 + q, v) for o, q, v in ((0, 0, .95), (.5, 12, .6), (.75, 12, .5), (1, 7, .8), (1.5, 12, .66))]; brs += [(b + o, .22, p, .66) for o in (0, .75) for p in ps[:3]] + [(b + 1.5, .2, ps[2], .55), (b + 1.5, .2, ps[1], .5)]; strn += [(b, 1.95, p + 0, .6) for p in ps]; piz += [(b + i * .25, .2, ps[[0, 1, 2, 3, 2, 3, 1, 2][i]] + 12, .55) for i in range(8)]; mar += [(b + .25 + .5 * i, .2, ps[(i * 2 + 1) % 4] + 12, .46) for i in range(4)]
    tune = [(28, .75, 84), (28.75, .75, 81), (29.5, .5, 77), (30, .75, 81), (30.75, .75, 77), (31.5, .5, 74), (32, .5, 74), (32.5, .5, 77), (33, .5, 82), (33.5, .5, 81), (34, 1, 79), (35, .5, 76), (35.5, .5, 79), (36, .75, 84), (36.75, .75, 81), (37.5, .5, 77), (38, .5, 81), (38.5, .5, 82), (39, .5, 84), (39.5, .5, 86)]
    clr += [(b, l, p - 0, .72) for b, l, p in tune]; glo += [(b, .5, p, .34) for b, l, p in tune[::1]]
    # 40: the seal; two bars that wink and stop
    for b, r0, ps in [(40, 34, (62, 65, 69, 74)), (42, 36, (64, 67, 70, 76))]: bas += [(b, .8, r0, .8), (b + 1, .4, r0 + 12, .55), (b + 1.5, .4, r0 + 7, .6)]; strn += [(b, 2, p, .48) for p in ps]; piz += [(b + .5 * i, .2, ps[i % 4] + 12, .5) for i in range(4)]
    clr += [(40, .75, 82, .55), (40.75, .25, 81, .5), (41, 1, 77, .52), (42, .5, 76, .5), (42.5, .5, 79, .5), (43, 1, 82, .52), (44, 1.4, 81, .55)]; bas += [(44, .4, 41, .9), (45.5, .3, 48, .6), (46, .4, 41, .9)]; strn += [(44, 1.6, p, .5) for p in (65, 69, 72)]; piz += [(44, .3, p, .7) for p in (65, 69, 72, 77)] + [(45, .2, 72, .5), (45.25, .2, 74, .5), (45.5, .2, 76, .55), (46, .4, 77, .8), (46, .4, 69, .7), (46, .4, 65, .7), (46, .4, 53, .7)]; mar += [(46, .4, 89, .5), (46, .4, 77, .5)]
    # drums: brushes, then the band
    for i in range(16, 32): dr.append((i / 2, .1, 42, .34 if i % 2 else .22))
    for b in (8, 10, 12, 14): dr += [(b, .1, 36, .62), (b + 1, .1, 37, .5), (b + 1.75, .1, 37, .24)]
    for b in (18, 20): dr += [(b, .1, 36, .7), (b + 1, .1, 37, .45), (b + .5, .1, 42, .3), (b + 1.5, .1, 42, .3)]
    for b in np.arange(28, 40): dr += [(b, .1, 36, .92), (b + .5, .1, 46 if b % 2 else 42, .5), (b + .25, .1, 42, .28), (b + .75, .1, 42, .28)] + ([(b, .1, 39, .7), (b, .1, 38, .45)] if b % 2 else [])
    dr += [(27 + i * .125, .1, 38, .16 + i * .07) for i in range(8)] + [(28, 2, 49, .55), (36, 2, 49, .4)] + [(b, .1, 36, .6) for b in (40, 42, 44, 46)] + [(b, .1, 37, .42) for b in (41, 43, 45)] + [(40 + i / 2, .1, 42, .26) for i in range(12)]
    S = {'piz': (45, piz, 1.35), 'bas': (32, bas, 1.25), 'mar': (12, mar, .95), 'clr': (71, clr, .8), 'brs': (61, brs, .52), 'str': (48, strn, .42), 'trm': (44, trem, .7), 'glo': (9, glo, .5)}; dry = sum(g * P(k, pr, ns) for k, (pr, ns, g) in S.items()); drums = P('dr', 0, dr, bank=128); n = int(D * SR); fx = np.zeros((n, 2))
    for i in range(8): put(fx, tap(2600 if i % 2 else 2000, .006, .35), i * .5, .16, -.25 if i % 2 else .25) # the clock
    for i in range(12): put(fx, tap(1500 + 60 * i, .010, .5), 4.28 + i * .07 * .8 + .12, .30, -.5 + i / 11) # rows land
    for i in range(12): put(fx, tap(3300, .004, .3), 5.6 + i * .2, .09)
    for i, g in enumerate((.34, .4, .5, .62)): put(fx, tap(1900 if i % 2 else 2500, .010, .3), 12 + i * .5, g); put(fx, thump(300, 180, .02, .1), 12 + i * .5, g * .5)
    put(fx, tap(900, .02, .8), 13.96, .8); put(fx, thump(120, 46, .16, .7), 14.0, 1.0); [put(fx, tap(5200, .05, .8, .3), a, .06, p) for a, p in ((14.5, -.6), (14.75, .6), (15, -.6), (15.25, .6), (15.75, 0), (16.25, .8), (17, -.6), (17.5, .6), (18, -.6), (18.25, .6), (18.75, 0))]
    mix = dry + .95 * drums + .20 * reverb(dry, 1.3, .012, 7000) + .07 * reverb(drums, .7) + .55 * fx + .06 * reverb(fx, .8); mix *= (10 ** (np.interp(np.arange(n) / SR, [0, 3.7, 3.98, 12, 13.8, 13.98], [11, 11, 0, 0, 4, 0]) / 20))[:, None]; finish(mix, 'consulting', .5, -14)
globals()[sys.argv[1]]()
