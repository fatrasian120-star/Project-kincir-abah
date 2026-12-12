"""Sinkronisasi presisi teks narasi <-> suara (tanpa ASR, tanpa internet).

Langkah: (1) envelope energi suara 100 Hz -> deteksi "frasa" (aliran bicara dipisah jeda >= 0,12 dtk);
(2) DP mencocokkan frasa dengan kelompok kata berurutan memakai bobot suku kata + penalti bila
batas frasa jatuh bukan di tanda baca; (3) di dalam frasa, kata dibagi proporsional suku kata lalu batasnya
dipaku ke lembah energi terdekat; (4) hasil: waktu mulai tiap kata (`kt`) per scene, durasi scene memotong
di jeda tepat antar-kata, plus waktu kartu/bubble yang ditautkan ke kata tertentu (`pada`).
Pakai: python3 -m engine.cli sinkron stories/NNN-slug
"""
import json, re, sys
from pathlib import Path
import numpy as np

from . import render

HZ = 100
ANGKA = {"11,2": 7, "3.200": 8, "2007": 6, "70": 5, "19": 6, "3,2": 6, "10": 3, "PLN": 3, "1": 2, "2": 2, "3": 2}


def suku(tok):
    t = re.sub(r"^[\"“”']+|[\"“”'.,!?:;]+$", "", tok)
    if t in ANGKA: return ANGKA[t]
    t = t.lower()
    n = 0
    for g in re.findall(r"[aeiou]+", t):
        n += 1 if len(g) == 1 or g in ("ai", "au", "oi", "ei") else min(len(g), 2)
    return max(1, n)


def envelope(voice, win=0.012):
    a = render.load_audio(voice)
    n = int(len(a) / render.SR * HZ)
    hop = render.SR // HZ
    e = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop + hop // 2] ** 2) + 1e-12) for i in range(n)])
    return 20 * np.log10(e + 1e-9), len(a) / render.SR


def frasa(db, gap=0.12, min_len=0.10):
    thr = max(np.percentile(db, 96) - 30, -52)
    on = db > thr
    segs, i, n = [], 0, len(on)
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]: j += 1
            segs.append([i, j]); i = j
        else: i += 1
    merged = []
    for s in segs:
        if merged and (s[0] - merged[-1][1]) / HZ < gap: merged[-1][1] = s[1]
        else: merged.append(s)
    return [(a / HZ, b / HZ) for a, b in merged if (b - a) / HZ >= min_len]


def dp(durs, words, r):
    P, W = len(durs), len(words)
    syl = np.array([suku(w) + 0.35 for w in words]); cs = np.concatenate([[0], np.cumsum(syl)])
    punct = [bool(re.search(r"[.,!?:;\"”]$", w)) for w in words]
    INF = 1e18
    best = np.full((P + 1, W + 1), INF); back = np.zeros((P + 1, W + 1), int); best[0, 0] = 0
    for j in range(1, P + 1):
        d = durs[j - 1]
        for i1 in range(j, W - (P - j) + 1):
            for i0 in range(j - 1, i1):
                if best[j - 1, i0] >= INF: continue
                c = (d - (cs[i1] - cs[i0]) * r) ** 2 / (d + .25)
                if i1 < W and not punct[i1 - 1]: c += 0.5
                v = best[j - 1, i0] + c
                if v < best[j, i1]: best[j, i1] = v; back[j, i1] = i0
    cuts, i = [], W
    for j in range(P, 0, -1):
        i0 = back[j, i]; cuts.append((i0, i)); i = i0
    return cuts[::-1], cs


def waktu_kata(db, segs, words):
    tot = sum(b - a for a, b in segs); sy = sum(suku(w) + .35 for w in words); r = tot / sy
    cuts = None
    for _ in range(3):
        cuts, cs = dp([b - a for a, b in segs], words, r)
        num = sum((b - a) * (cs[i1] - cs[i0]) for (a, b), (i0, i1) in zip(segs, cuts)); den = sum((cs[i1] - cs[i0]) ** 2 for i0, i1 in cuts)
        r = num / den if den else r
    start, end = [0.0] * len(words), [0.0] * len(words)
    sm = np.convolve(db, np.ones(3) / 3, "same")
    for (a, b), (i0, i1) in zip(segs, cuts):
        w = np.array([suku(x) + .35 for x in words[i0:i1]]); edges = a + (b - a) * np.concatenate([[0], np.cumsum(w) / w.sum()])
        for k in range(1, len(edges) - 1):          # paku ke lembah energi terdekat (+-70 ms)
            c = int(edges[k] * HZ); lo, hi = max(0, c - 7), min(len(sm), c + 8)
            m = lo + int(np.argmin(sm[lo:hi]))
            if sm[m] < sm[min(c, len(sm) - 1)] - 1.5: edges[k] = m / HZ
        edges = np.maximum.accumulate(edges)
        for k, wi in enumerate(range(i0, i1)): start[wi], end[wi] = edges[k], edges[k + 1]
    return start, end, cuts


def main(argv):
    story = Path(argv[0]); sbp = story / "storyboard.json"; sb = json.loads(sbp.read_text(encoding="utf-8"))
    voice = next((p for p in (story / "suara").glob("voice.*")), None)
    if not voice: print("tidak ada suara/voice.*"); return 1
    db, total = envelope(str(voice)); segs = frasa(db)
    words, owner = [], []
    for si, s in enumerate(sb["scenes"]):
        for w in s["narasi"].split(): words.append(w); owner.append(si)
    print(f"{len(segs)} frasa suara, {len(words)} kata, total {total:.2f} dtk")
    if len(segs) > len(words): print("frasa lebih banyak dari kata - sinkron dibatalkan"); return 1
    st, en, cuts = waktu_kata(db, segs, words)
    n = len(sb["scenes"]); first = [owner.index(i) for i in range(n)]; last = [len(owner) - 1 - owner[::-1].index(i) for i in range(n)]
    bound = [0.0]
    for i in range(1, n):
        a, b = en[last[i - 1]], st[first[i]]; bound.append((a + b) / 2)
    bound.append(total)
    for i, s in enumerate(sb["scenes"]):
        t0 = bound[i]; s["durasi"] = round(bound[i + 1] - t0, 3)
        s["kt"] = [round(max(0.0, st[k] - t0), 3) for k in range(first[i], last[i] + 1)]
        s["ke"] = [round(max(0.0, en[k] - t0), 3) for k in range(first[i], last[i] + 1)]
        ws = s["narasi"].split()
        def at(pada):   # waktu (fraksi scene) kata yang mengandung teks `pada`
            for k, w in enumerate(ws):
                if pada.lower() in w.lower(): return max(0.0, s["kt"][k] - 0.12) / s["durasi"]
            return None
        for c in s.get("kartu", []) + ([s["bubble"]] if s.get("bubble") else []) + [p for p in s.get("props", []) if p.get("jenis") == "lampu"]:
            if c.get("pada"):
                f = at(c["pada"])
                if f is not None: c["mulai"] = round(min(f, .92), 3)
    sbp.write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
    # laporan
    for i, s in enumerate(sb["scenes"], 1):
        print(f"{i:2d} {bound[i-1]:6.2f}-{bound[i]:6.2f} ({s['durasi']:.2f}s)  " + "  ".join(f"{w}@{t:.2f}" for w, t in zip(s["narasi"].split()[:6], s["kt"][:6])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
