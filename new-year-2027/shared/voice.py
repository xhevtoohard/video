"""Lays the recorded lines of the Rafuna SEO voice on the film's beats. The delivery is untouched: cuts fall in the pauses only.
   python3 shared/voice.py take.wav  -> out/rafuna-seo-voice-synced.wav (48 kHz, 27 s)"""
import sys, subprocess, numpy as np
SR, DUR = 48000, 27
LINES = [(0.00, 2.30, .40, 'Sa veta'), (2.84, 4.842, 3.80, 'E sa prej tyne'), (4.842, 8.92, 7.60, 'Në vitin'), (9.50, 10.45, 13.15, 'Hajt tash'), (11.32, 11.80, 15.00, 'Tre'), (12.64, 13.25, 15.97, 'Dy'), (14.28, 14.90, 16.98, 'Nji'), (15.74, 19.25, 18.30, 'Gëzuar'), (19.80, 22.14, 23.70, 'Rafuna Seo')] # from, to, at
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', 'highpass=f=70', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float); out = np.zeros(DUR * SR)
for s, e, at, n in LINES:
    x = a[int(s * SR):int(e * SR)].copy(); k = int(.008 * SR); r = min(int(.03 * SR), len(x)); x[:k] *= np.linspace(0, 1, k); x[-r:] *= np.linspace(1, 0, r); i = int(at * SR); out[i:i + len(x)] += x; print(f'{n:16s} {at:5.2f} -> {at + e - s:5.2f}  edges {20*np.log10(abs(a[int(s*SR):int(s*SR)+240]).max()+1e-6):.0f} / {20*np.log10(abs(a[int(e*SR)-240:int(e*SR)]).max()+1e-6):.0f} dB')
p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'volume=1.5dB,alimiter=limit=0.84:level=false:attack=3:release=60', '-c:a', 'pcm_s16le', 'out/rafuna-seo-voice-synced.wav'], input=out.astype('<f4').tobytes(), check=True)
