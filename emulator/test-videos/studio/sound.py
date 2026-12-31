"""Mixes voices and background sound. python sound.py <work> (after voices.mjs)
Reads <work>/script.json, writes <work>/sound/<clip>.wav and <clip>.json with the times of every line."""
import json, sys, zlib, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
work = sys.argv[1]; R = 48000
os.makedirs(f'{work}/sound', exist_ok=True)
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
def band(x, lo=None, hi=None, order=2):
    if lo and hi: return sosfilt(butter(order, [lo, hi], 'band', fs=R, output='sos'), x)
    return sosfilt(butter(order, lo or hi, 'high' if lo else 'low', fs=R, output='sos'), x)
def load(path):
    x, r = sf.read(path, dtype='float32'); x = resample_poly(x, R // 1000, r // 1000)
    loud = np.where(np.abs(x) > 0.012)[0]; return x[max(0, loud[0] - 480): loud[-1] + 960]
def slow(g, n, per_second, lo, hi):  # a slowly changing number, for swells
    k = int(n / R * per_second) + 3; return np.interp(np.arange(n) / R * per_second, np.arange(k), g.uniform(lo, hi, k))
def pink(g, n):
    f = np.fft.rfft(g.standard_normal(n)); k = np.arange(len(f)); f /= np.sqrt(np.maximum(k, 20)); return np.fft.irfft(f, n)
def room(x, seconds, wet, g):
    n = int(seconds * R); ir = g.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); ir = band(ir, 150, 6000); ir /= np.sqrt((ir ** 2).sum()); return x + wet * fftconvolve(x, ir)[:len(x)]
def put(out, at, x):
    i = int(at * R); x = x[:max(0, len(out) - i)]; out[i:i + len(x)] += x
def tone(f, s, decay): t = np.arange(int(s * R)) / R; return np.sin(2 * np.pi * f * t) * np.exp(-t * decay)

def background(kind, n, g):
    t = np.arange(n) / R; o = np.zeros(n)
    if kind == 'room': return band(pink(g, n), hi=900) + 0.15 * np.sin(2 * np.pi * 50 * t) * 0.02
    if kind == 'fan': return band(pink(g, n), 90, 2600) + 0.02 * np.sin(2 * np.pi * 118 * t) + 0.01 * np.sin(2 * np.pi * 236 * t)
    if kind == 'fridge': return sum(a * np.sin(2 * np.pi * f * t) for f, a in ((50, 1), (100, .8), (150, .3), (200, .3))) + 2 * band(pink(g, n), hi=400) / rms(pink(g, n))
    if kind == 'wind': return band(pink(g, n), 120, 900) * slow(g, n, .7, .2, 1) ** 2
    if kind == 'rain':
        o = band(g.standard_normal(n), 1500, 9000) * .3
        for _ in range(int(n / R * 40)): put(o, g.uniform(0, n / R), tone(g.uniform(1500, 5000), .02, 250) * g.uniform(.3, 2))
        return o
    if kind == 'sizzle': return band(g.standard_normal(n), 3000) * slow(g, n, 14, .4, 1)
    if kind == 'rumble': return band(pink(g, n), 35, 220) * slow(g, n, .4, .5, 1)
    if kind == 'clock':
        for i in np.arange(.3, n / R, 1.0): put(o, i, band(g.standard_normal(1400), 1800, 6000) * np.exp(-np.arange(1400) / 160) * (1 if int(i) % 2 else .7))
        return o
    if kind == 'steps':
        for i in np.arange(.4, n / R, .56):
            s = band(g.standard_normal(5000), 80, 1400) * np.exp(-np.arange(5000) / 700) * g.uniform(.7, 1.1); put(o, i + g.uniform(-.02, .02), s)
        return o
    if kind == 'birds':
        at = .5
        while at < n / R - 1:
            for _ in range(g.integers(2, 6)):
                d = g.uniform(.06, .16); u = np.arange(int(d * R)) / R; f = g.uniform(2600, 4600); put(o, at, np.sin(2 * np.pi * (f * u + g.uniform(-4000, 6000) * u ** 2)) * np.sin(np.pi * u / d) ** 2 * g.uniform(.3, 1)); at += d + g.uniform(.03, .1)
            at += g.uniform(.5, 2.2)
        return o
    if kind == 'traffic':
        o = band(pink(g, n), 60, 1200) * .5
        o /= rms(o)
        at = g.uniform(0, 2)
        while at < n / R:
            d = g.uniform(3, 5.5); m = int(d * R); u = np.linspace(-1, 1, m); put(o, at, band(pink(g, m), 70, g.uniform(900, 2200)) * np.exp(-(u * 2.4) ** 2) * 25 * g.uniform(.5, 1.2)); at += g.uniform(1.6, 4)
        return o
    if kind in ('crowd', 'cafe', 'station'):
        many = {'crowd': 11, 'cafe': 5, 'station': 5}[kind]; V = [load(f'{work}/voices/crowd-{i}.wav') for i in range(10)]
        for i in range(many):
            at = g.uniform(-3, 0)
            while at < n / R:
                v = V[g.integers(10)]; v = resample_poly(v, 100, int(g.uniform(92, 108))); at = max(at, 0); put(o, at, v * g.uniform(.4, 1)); at += len(v) / R + g.uniform(.1, 1.2)
        o = band(room(o, 1.6 if kind == 'station' else .7, 1.6, g), 200, 2600 if kind == 'crowd' else 1800)
        if kind != 'station':  # cups and glasses
            for i in range(int(n / R * .9)): put(o, g.uniform(0, n / R), sum(tone(f * g.uniform(.95, 1.05), .3, 25) for f in (2300, 3700, 5200)) * .1 * g.uniform(.3, 1) * rms(o) * 12)
        else: o = o / rms(o) + 1.2 * background('rumble', n, g) / rms(background('rumble', n, g))
        return o
    if kind == 'music':
        beat = 60 / 104; chords = [(220, 262, 330), (175, 220, 262), (196, 247, 294), (165, 208, 247)]
        for b in range(int(n / R / beat) + 1):
            c = chords[(b // 8) % 4]; put(o, b * beat, tone(55, .22, 14) * 1.4)
            put(o, (b + .5) * beat, band(g.standard_normal(3000), 7000) * np.exp(-np.arange(3000) / 500) * .25); put(o, b * beat, tone(c[0] / 2, .5, 4) * .8)
            if b % 2: [put(o, b * beat, tone(f, .7, 5) * .35 + tone(f * 2, .7, 8) * .12) for f in c]
        return band(o, hi=5000)
    if kind == 'gym music':  # 126 beats a minute: a kick on every beat, claps, hats, a bass between the beats, and short chords
        beat = 60 / 126; chords = [(220, 262, 330), (220, 262, 330), (175, 220, 262), (196, 247, 294)]
        def kick(): u = np.arange(int(.28 * R)) / R; return np.sin(2 * np.pi * (46 * u + 7.5 * (1 - np.exp(-u * 32)))) * np.exp(-u * 11)
        def saw(f, s, decay): u = np.arange(int(s * R)) / R; return sum(np.sin(2 * np.pi * f * k * u) / k for k in range(1, 7)) * np.exp(-u * decay)
        for b in range(int(n / R / beat) + 1):
            c = chords[(b // 4) % 4]; put(o, b * beat, kick() * 2.0)
            put(o, (b + .5) * beat, band(g.standard_normal(3600), 7500) * np.exp(-np.arange(3600) / 900) * .34)
            for q in (.25, .75): put(o, (b + q) * beat, band(g.standard_normal(1200), 9000) * np.exp(-np.arange(1200) / 260) * .14)
            if b % 2: put(o, b * beat, band(g.standard_normal(7000), 900, 5200) * np.exp(-np.arange(7000) / 1300) * .8)
            for q in (.25, .5, .75): put(o, (b + q) * beat, saw(c[0] / 4, .13, 9) * .55)
            for q in ((0, .75) if b % 2 == 0 else (.5,)): [put(o, (b + q) * beat, band(saw(f * 2, .2, 13), hi=3200) * .17) for f in c]
        return room(o, .5, .5, g)
    raise ValueError(kind)

def clank(g, heavy=1.):  # an iron bar or plate that is put down
    x = sum(tone(f * g.uniform(.97, 1.03), .5, d) * a for f, d, a in ((410, 16, .5), (1130, 20, .6), (1870, 24, .5), (2960, 30, .35), (4300, 40, .2))); y = tone(62, .3, 16) * 1.6 * heavy; x[:len(y)] += y; k = band(g.standard_normal(1500), 300, 4000) * np.exp(-np.arange(1500) / 200); x[:1500] += k * .8; return x

def effect(kind, s, g):
    n = int(s * R); t = np.arange(n) / R; e = np.minimum(1, np.minimum(t / .06, (s - t) / .2)).clip(0)
    if kind == 'horn': return e * (sum(np.sign(np.sin(2 * np.pi * f * t)) * .3 + np.sin(2 * np.pi * f * t) for f in (311, 370, 466)) + 3 * band(pink(g, n), 100, 3000))
    if kind == 'drill': return e * band((np.sign(np.sin(2 * np.pi * 27 * t)) + 1) * g.standard_normal(n) + np.sign(np.sin(2 * np.pi * 95 * t)), 80, 5000)

ECHO = {'station': (1.4, .5), 'library': (.9, .3), 'underpass': (1.6, .5), 'meeting': (.4, .3), 'cafe': (.5, .2), 'bar': (.5, .2), 'party': (.5, .2)}
for clip in json.load(open(f'{work}/script.json')):
    n = int(clip['seconds'] * R); g = np.random.default_rng(zlib.crc32(clip['id'].encode())); voice = np.zeros(n); times = {}; end = 0; mouths = []
    for l in clip.get('lines', []):
        x = load(f"{work}/voices/{clip['id']}-{l['id']}.wav"); at = l['at'] if 'at' in l else end + l['gap']; end = at + len(x) / R
        assert end < clip['seconds'] - .5, (clip['id'], l['id'], end)
        x = x / rms(x) * (.075 if l['who'] == 'me' else .06); put(voice, at, x); times[l['id']] = [round(at, 2), round(end, 2)]
        step = R // 24; mouths.append({'who': l['who'], 'from': at, 'open': [round(float(min(1, rms(x[i:i + step]) / .1)), 2) for i in range(0, len(x), step)]})
    if clip['scene'].split('-')[0] in ECHO: voice = room(voice, *ECHO[clip['scene'].split('-')[0]], g)
    out = voice
    for kind, level in clip.get('sounds', []):
        gym = clip['scene'].startswith('gym'); b = background('gym music' if gym and kind == 'music' else kind, n, g); b = b / rms(b)
        out = out + b * (level if not isinstance(level, list) else np.interp(np.arange(n) / R, [p[0] for p in level], [p[1] for p in level]))
    for e in clip.get('effects', []):
        at = e['at'] if 'at' in e else times[e['after']][1] + e['plus']; x = effect(e['kind'], e['seconds'], g); put(out, at, x / rms(x) * e['level'])
    # In a gym iron is put down now and then: in the quiet one when the wearer puts the bar back, in the busy one all around
    if clip['scene'] == 'gym': [put(out, at, room(clank(g), .8, .5, g) * loud) for at, loud in ((.35, .012), (7.15, .05), (7.32, .03), (15.3, .035), (21.7, .05), (21.85, .028))]
    if clip['scene'] == 'gym-busy': [put(out, at, room(clank(g, .6), .9, .7, g) * g.uniform(.012, .032)) for at in np.cumsum(g.uniform(.8, 2.6, 40)) if at < clip['seconds'] - 1]
    fade = int(.05 * R); out[:fade] *= np.linspace(0, 1, fade); out[-fade:] *= np.linspace(1, 0, fade)
    out = np.tanh(out / .9) * .9; sf.write(f"{work}/sound/{clip['id']}.wav", out, R, subtype='PCM_16')
    json.dump({'times': times, 'mouths': mouths}, open(f"{work}/sound/{clip['id']}.json", 'w')); print(clip['id'], clip['seconds'], times, 'rms', round(float(rms(out)), 3))
