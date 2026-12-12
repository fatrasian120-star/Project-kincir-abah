'use strict';
// ============================================================================
// efek2.js — prop story 003: KincirProp (roda kayu berputar + air talang + percikan + dinamo),
// LampuProp (jendela/bohlam menyala bertahap + halo), KunangFx (kunang-kunang), AliranFx (buih sungai mengalir)
// Semua fungsi waktu scene -> aman dirender acak/paralel.
// ============================================================================
Batch.prototype.merged = function () { const G = new Geo(); for (const g of this.cells.values()) G.add(g, null, null); return G; };

class KincirProp {
  constructor(gx, spec) {
    this.spec = spec; this.node = new Node(); this.extra = []; const { KX, KY, KR, KZ } = SG;
    const B = new Batch(gx), wood = [.58, .40, .26], wood2 = [.46, .31, .20], dark = [.26, .18, .13], N = 12;
    // roda: dua cincin pelek (segmen balok), 8 jari-jari per sisi, 12 bilah timba di antaranya, poros
    for (const zs of [-.34, .34]) {
      for (let i = 0; i < 24; i++) { const a0 = i / 24 * 2 * PI, a1 = (i + 1) / 24 * 2 * PI; B.tube('solid', [Math.cos(a0) * KR, Math.sin(a0) * KR, zs], [Math.cos(a1) * KR, Math.sin(a1) * KR, zs], .055, .055, wood, 6); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; B.tube('solid', [0, 0, zs], [Math.cos(a) * KR, Math.sin(a) * KR, zs], .04, .035, wood2, 6); }
    }
    for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, cx = Math.cos(a) * (KR - .02), cy = Math.sin(a) * (KR - .02);
      B.prim('solid', box(.34, .035, .7), M.mul(M.T(cx, cy, 0), M.RZ(a + 1.05)), wood2); B.prim('solid', box(.03, .2, .7), M.mul(M.T(cx + Math.cos(a) * .0, cy, 0), M.RZ(a + .3)), mulc(wood2, .85)); }
    B.tube('solid', [0, 0, -.62], [0, 0, .66], .06, .06, dark, 8);
    // pelek sepeda bekas (pulley) sebagai node terpisah: bisa "dipasang" oleh tangan Abah, lalu ikut berputar bersama roda
    { const PB = new Batch(gx);
      for (let i = 0; i < 20; i++) { const a0 = i / 20 * 2 * PI, a1 = (i + 1) / 20 * 2 * PI; PB.tube('solid', [Math.cos(a0) * .27, Math.sin(a0) * .27, 0], [Math.cos(a1) * .27, Math.sin(a1) * .27, 0], .024, .024, [.78, .80, .86], 5); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; PB.tube('solid', [0, 0, 0], [Math.cos(a) * .27, Math.sin(a) * .27, 0], .007, .007, [.72, .74, .80], 3); }
      PB.prim('solid', cylinder(.05, .05, .06, 10), M.mul(M.T(0, 0, -.03), M.RX(PI / 2)), [.5, .5, .56]);
      this.pelek = new Node(gx.mesh(PB.merged())); this.pelek.outline = .003; this.pelek.cull = false; this.node.add(this.pelek); }
    this.wheelGeo = gx.mesh(B.merged()); this.wheel = new Node(this.wheelGeo); this.wheel.outline = .0035; this.wheel.cull = true; this.wheel.p = [KX, KY, KZ]; this.node.add(this.wheel);
    // pulley dinamo kecil (berputar lebih cepat) + sabuk
    const { DX, DY, DZ } = SG, B2 = new Batch(gx);
    for (let i = 0; i < 10; i++) { const a0 = i / 10 * 2 * PI, a1 = (i + 1) / 10 * 2 * PI; B2.tube('solid', [Math.cos(a0) * .09, Math.sin(a0) * .09, 0], [Math.cos(a1) * .09, Math.sin(a1) * .09, 0], .02, .02, [.8, .8, .86], 5); }
    B2.prim('solid', box(.2, .025, .03), M.T(0, 0, 0), [.5, .5, .56]);
    this.pul = new Node(gx.mesh(B2.merged())); this.pul.p = [DX - .21, DY - .1, DZ]; this.pul.cull = true; this.pul.outline = .003; this.node.add(this.pul);
    { const c1 = [KX, KY], c2 = [DX - .21, DY - .1], r1 = .27, r2 = .09, dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy), ph = Math.atan2(dy, dx), bt = Math.acos((r1 - r2) / d), bb = new Batch(gx);
      for (const sg of [1, -1]) { const a = ph + sg * bt; bb.tube('solid', [c1[0] + Math.cos(a) * r1, c1[1] + Math.sin(a) * r1, 0], [c2[0] + Math.cos(a) * r2, c2[1] + Math.sin(a) * r2, 0], .014, .014, [.08, .07, .08], 5); }
      this.belt = new Node(gx.mesh(bb.merged())); this.belt.p = [0, 0, DZ]; this.belt.cull = true; this.node.add(this.belt); }
    // talang bambu + penyangga (muncul saat perakitan > .7)
    { const TB = new Batch(gx), bam = [.52, .46, .22], w3 = [.40, .27, .18], TX0 = KX + 7.5, TY0 = 3.05, TX1 = KX + .12, TY1 = 2.46, TZ = KZ;
      for (let k = 0; k < 8; k++) { const f0 = k / 8, f1 = (k + 1) / 8, a = [lerp(TX0, TX1, f0), lerp(TY0, TY1, f0), TZ], b = [lerp(TX0, TX1, f1), lerp(TY0, TY1, f1), TZ];
        TB.tube('solid', a, b, .115, .115, bam, 10); TB.tube('solid', [a[0], a[1] + .035, a[2]], [b[0], b[1] + .035, b[2]], .085, .085, [.30, .24, .12], 8); }
      for (let k = 0; k < 6; k++) { const f = k / 5, x = lerp(TX0 - .3, TX1 + .5, f), y = lerp(TY0, TY1, f) - .2; TB.tube('solid', [x, -.4, TZ + .05], [x, y, TZ], .06, .055, w3, 7); TB.tube('solid', [x - .22, y + .15, TZ], [x + .22, y + .15, TZ], .035, .035, w3, 5); }
      for (const zz of [KZ - .45, KZ + .45]) for (const sx of [-1, 1]) TB.tube('solid', [KX + sx * .7, -.4, zz + (zz < KZ ? -.3 : .3)], [KX + sx * .02, KY + .05, zz], .07, .06, w3, 7);
      for (const zz of [KZ - .62, KZ + .62]) TB.prim('solid', box(.3, .16, .12), M.T(KX, KY + .06, zz), [.22, .15, .12]);
      this.trough = new Node(gx.mesh(TB.merged())); this.trough.outline = .0035; this.trough.cull = true; this.node.add(this.trough); }
    this.dyn = new Node(gx.cached('dynbody', () => box(.5, .22, .22))); this.dyn.visible = false;   // placeholder getar dinamo
    // air di talang (balok biru emisif tipis) + tirai air jatuh + tetesan + percikan
    const mkn = (key, fn, o) => { const n = Object.assign(new Node(gx.cached(key, fn)), o); this.extra.push(n); return n; };
    this.flow = mkn('kc_flow', () => box(1, 1, 1), { tint: [.45, .78, .95], emis: .55, noShadow: true, alpha: .85 });
    this.curtain = mkn('kc_cur', () => box(1, 1, 1), { tint: [.7, .9, 1], emis: .6, noShadow: true, alpha: .6 });
    this.drops = []; for (let i = 0; i < 26; i++) this.drops.push(mkn('kc_drop', () => sphere(1, 6, 5), { tint: [.8, .94, 1], emis: .7, noShadow: true, alpha: .8 }));
    this.streak = []; for (let i = 0; i < 14; i++) this.streak.push(mkn('kc_st', () => box(1, 1, 1), { tint: [.9, .98, 1], emis: .8, noShadow: true, alpha: .6 }));
    this.fl = mkn('kc_fl', () => ring(.7, 1, 32), { tint: [1, .95, .7], emis: 1, noShadow: true, alpha: 0 });
    this.sp = []; for (let i = 0; i < 6; i++) this.sp.push(mkn('kc_sp', () => ring(.7, 1, 28), { tint: [1, 1, 1], emis: .8, noShadow: true, alpha: 0 }));
  }
  update(t, ts, W) {
    const s = this.spec, { KX, KY, KR, KZ } = SG, dur = W.dur, rak = s.rakit === undefined ? 1 : clamp(s.rakit + (s.rakitAkhir !== undefined ? (s.rakitAkhir - s.rakit) * clamp(ts / dur) : 0));
    const kec = s.kecepatan === undefined ? 1.15 : s.kecepatan, tau = s.tau || 1.4, tm = ts - (s.mulai || 0) * dur, on = kec > 0 && tm > 0 && rak >= .99;
    const ang = on ? kec * (tm + tau * (Math.exp(-tm / tau) - 1)) + (s.a0 || 0) : (s.a0 || 0);
    const om = on ? kec * (1 - Math.exp(-tm / tau)) : 0;                                   // kecepatan sudut saat ini
    // perakitan: roda "muncul" membesar (balik) saat rakit 0.15 -> 0.75
    const grow = back((rak - .15) / .6), g = rak < .15 ? 0.001 : Math.max(.001, grow);
    this.wheel.visible = rak > .15; this.wheel.s = [g, g, g]; this.wheel.r = [0, 0, -ang];
    { const tg = back((rak - .05) / .35); this.trough.visible = rak > .05; this.trough.s = [1, Math.max(.001, tg), 1]; this.trough.p = [0, (1 - Math.max(.001, tg)) * 0, 0]; }
    this.pul.r = [0, 0, -ang * (.27 / .09)]; this.pul.visible = rak > .6; this.belt.visible = rak > .75;
    { // pelek: sebelum 'mulai' di depan Abah, lalu melayang ke poros & terpasang (kilatan cincin), setelah itu ikut berputar
      const pm = s.pelek, hub = [KX, KY, KZ + .55]; let att = 1, pos = hub;
      if (pm) { const u = clamp((ts / dur - pm.mulai) / (pm.akhir - pm.mulai)), e = ease(u), H0 = pm.dari || [KX - .05, KY + .18, KZ + 1.15];
        att = u; pos = [lerp(H0[0], hub[0], e), lerp(H0[1], hub[1], e) + Math.sin(PI * e) * .08, lerp(H0[2], hub[2], e)]; }
      this.pelek.visible = rak > .1; this.pelek.p = pos; const spin = att < 1 ? (ts * 5.5) : -ang; this.pelek.r = [att < 1 ? .35 * (1 - att) : 0, att < 1 ? .5 * (1 - att) : 0, spin];
      const f = pm ? clamp((ts / dur - pm.akhir) / .06) : 1; this.flash = this.flash || null; this._att = att; this._f = f; }
    const showWater = on || s.air; for (const n of this.extra) n.visible = false;
    if (s.pelek && this._f > 0 && this._f < 1) { const q = this._f; this.fl.visible = true; this.fl.p = [KX, KY, KZ + .56]; this.fl.r = [PI / 2, 0, 0]; const sc = .15 + q * .8; this.fl.s = [sc, 1, sc]; this.fl.alpha = (1 - q) * .9; }
    if (!showWater || rak < .99) return;
    const TX0 = KX + 7.5, TY0 = 3.05, TX1 = KX + .12, TY1 = 2.46, wf = clamp(tm / .8);
    this.flow.visible = true; this.flow.p = [(TX0 + TX1) / 2, (TY0 + TY1) / 2 + .1, KZ]; this.flow.s = [(TX0 - TX1) * wf, .045, .2]; this.flow.p[0] = TX1 + (TX0 - TX1) * wf / 2; this.flow.r = [0, 0, Math.atan2(TY0 - TY1, TX0 - TX1)];
    this.streak.forEach((n, i) => { const u = (((tm * .9 + i / this.streak.length) % 1) + 1) % 1, x = lerp(TX0, TX1 + .1, u); n.visible = true; n.p = [x, lerp(TY0, TY1, u) + .135, KZ + Math.sin(i * 5) * .05]; n.s = [.32, .012, .06]; n.alpha = .55 * Math.sin(PI * u); });
    // tirai air jatuh dari ujung talang ke timba
    const cl = clamp(tm / 1.0); this.curtain.visible = true; this.curtain.p = [TX1 - .08, TY1 - .22 * cl, KZ]; this.curtain.s = [.16, .44 * cl, .22]; this.curtain.alpha = .55 + .1 * Math.sin(ts * 20);
    this.drops.forEach((n, i) => { const T = .5, age = (((tm * 1.0 + i * T / this.drops.length) % T) + T) % T, rr = Math.sin(i * 12.9) * .5; n.visible = true; const sx = TX1 - .08 + Math.sin(i * 7.7) * .09 + age * .1;
      n.p = [sx, TY1 - .1 - 4.9 * age * age * .9 - age * .2, KZ + rr * .26]; const sc = .028 + .01 * Math.sin(i); n.s = [sc, sc * 1.5, sc]; n.alpha = .85; });
    // percikan di bawah roda (air jatuh dari timba) & riak
    this.sp.forEach((n, i) => { const k = ((tm * .9 + i / this.sp.length) % 1 + 1) % 1, x = KX - .75 + Math.sin(i * 3.1) * .3 + om * .15; n.visible = true; n.p = [x, .012, KZ + Math.sin(i * 9) * .35]; const sc = .08 + k * .6; n.s = [sc, 1, sc]; n.alpha = (1 - k) * .55; });
  }
}

// ---- lampu: jendela rumah + bohlam tiang; menyala bertahap sesuai waktu (nyala: 0..1 atau {mulai, selang})
class LampuProp {
  constructor(gx, spec) {
    this.spec = spec; this.node = new Node(); this.extra = []; this.items = [];
    const mk = (key, fn, o) => { const n = Object.assign(new Node(gx.cached(key, fn)), o); this.extra.push(n); return n; };
    const hs = SG_HOUSES, only = spec.rumah;   // opsional: nyalakan hanya sebagian (indeks)
    hs.forEach((h, i) => { if (only && !only.includes(i)) return; const [x, z, ry, sc] = h, y = sgH(x, z), m0 = M.mul(M.T(x, y, z), M.mul(M.RY(ry), M.S(sc, sc, sc)));
      const panes = [[.85, 1.35, -1.25, .5, .38, .05], [.85, 1.35, 1.25, .5, .38, .05], [1.55, 1.35, 0, .05, .38, .5], [-1.55, 1.35, 0, .05, .38, .5]];
      panes.forEach(([a, b, c, w, hh, d]) => { const n = mk('lp_pane', () => box(1, 1, 1), { tint: [1, .80, .42], emis: 1, noShadow: true }); const p = M.pt(m0, [a, b, c]); n.p = p; n.s = [w * sc, hh * sc, d * sc]; n.r = [0, ry, 0];
        const hl = mk('lp_halo', () => sphere(1, 10, 8), { tint: [1, .78, .4], emis: 1, noShadow: true, alpha: 0 }); hl.p = p; this.items.push({ n, hl, i, r: 1.1 * sc }); });
      const dr = M.pt(m0, [-.6, .95, -1.28]); const door = mk('lp_pane', () => box(1, 1, 1), { tint: [1, .72, .34], emis: 1, noShadow: true }); door.p = dr; door.s = [.5 * sc, .9 * sc, .03 * sc]; door.r = [0, ry, 0]; this.items.push({ n: door, hl: null, i, r: 0 });
    });
    (spec.bohlam || []).forEach((p, k) => { const cord = mk('lp_cord', () => cylinder(.008, .008, 1, 5), { tint: [.1, .1, .1], noShadow: true }); cord.p = [p[0], p[1], p[2]]; cord.s = [1, 1.4, 1];
      const n = mk('lp_bulb', () => sphere(1, 10, 8), { tint: [1, .92, .6], emis: 1, noShadow: true }); n.p = [p[0], p[1] - .02, p[2]]; n.s = [.11, .14, .11]; const hl = mk('lp_halo', () => sphere(1, 12, 9), { tint: [1, .85, .5], emis: 1, noShadow: true, alpha: 0 }); hl.p = n.p; this.items.push({ n, hl, i: -50 - k, r: 1.5 }); });
    // bohlam tiang kincir/kabel (di puncak tiang) + bohlam teras rumah Abah
    const bulbs = SG_POLES.map(([x, z]) => [x, 2.82, z]); const [hx, hz, hry] = SG_HOUSES[0]; bulbs.push([hx + .95, 2.35, hz - 1.62]);
    bulbs.forEach((p, k) => { if (only && !spec.tiang) return; const n = mk('lp_bulb', () => sphere(1, 10, 8), { tint: [1, .92, .6], emis: 1, noShadow: true }); n.p = p; n.s = [.09, .11, .09]; const hl = mk('lp_halo', () => sphere(1, 10, 8), { tint: [1, .85, .5], emis: 1, noShadow: true, alpha: 0 }); hl.p = p; this.items.push({ n, hl, i: -1 - k, r: .75 }); });
  }
  update(t, ts, W) {
    const s = this.spec, dur = W.dur, st = s.mulai || 0, sel = s.selang === undefined ? .35 : s.selang, base = s.nyala === undefined ? 1 : s.nyala;
    const hasI = this.items.length;
    this.items.forEach((it, j) => { const k = s.berurutan ? (j % 17) / 17 : (it.i < 0 ? 0 : it.i / SG_HOUSES.length);                   // rumah dinyalakan satu per satu
      const u = s.statis ? base : clamp((ts / dur - st - k * sel) / (s.naik || .035)), fl = 1 - (s.kedip || 0) * (.25 * Math.max(0, Math.sin(ts * 31 + it.i * 3.1) * Math.sin(ts * 17.3 + it.i)) ), lv = u * fl * base;
      it.n.visible = lv > .01; it.n.emis = clamp(lv); it.n.tint = [1, .72 + .1 * lv, .34 + .15 * lv].map(v => v * (.55 + .45 * lv));
      if (it.hl) { it.hl.visible = lv > .05; const sc = it.r * (.45 + .15 * lv); it.hl.s = [sc, sc, sc]; it.hl.alpha = (it.r > 1.2 ? .05 : .05) * lv * (s.halo ?? 1); } });
  }
}

// ---- kunang-kunang melayang & berkedip
class KunangFx {
  constructor(gx, spec) { this.spec = spec; this.node = new Node(); this.extra = []; this.f = []; const R = rng(4242), c = spec.pusat || [0, 1.2, 0], r = spec.radius || [6, 1.2, 4];
    for (let i = 0; i < (spec.jumlah || 26); i++) { const n = Object.assign(new Node(gx.cached('kk', () => sphere(1, 6, 5))), { tint: [.8, 1, .4], emis: 1, noShadow: true, alpha: .9 }); const h = Object.assign(new Node(gx.cached('kk', () => sphere(1, 6, 5))), { tint: [.7, 1, .35], emis: 1, noShadow: true, alpha: .15 }); this.extra.push(n, h);
      this.f.push({ n, h, p: [c[0] + (R() - .5) * 2 * r[0], c[1] + (R() - .3) * r[1], c[2] + (R() - .5) * 2 * r[2]], ph: R() * 6.28, sp: .4 + R() * .6 }); } }
  update(t, ts, W) { for (const q of this.f) { const a = ts * q.sp + q.ph, x = q.p[0] + Math.sin(a * 1.3) * .5, y = q.p[1] + Math.sin(a * 1.9) * .25, z = q.p[2] + Math.cos(a) * .4, bl = Math.max(0, Math.sin(ts * 2.2 * q.sp + q.ph * 3)) ** 1.5;
    q.n.p = [x, y, z]; q.h.p = [x, y, z]; q.n.s = [.018, .018, .018]; q.h.s = [.07, .07, .07]; q.n.alpha = .15 + .85 * bl; q.h.alpha = .22 * bl; q.n.visible = q.h.visible = true; } }
}

// ---- buih/riak sungai mengalir dari kanan ke kiri
class AliranFx {
  constructor(gx, spec) { this.spec = spec; this.node = new Node(); this.extra = []; this.s = []; const R = rng(777);
    for (let i = 0; i < (spec.jumlah || 36); i++) { const n = Object.assign(new Node(gx.cached('al', () => ring(.6, 1, 14))), { tint: [1, 1, 1], emis: .7, noShadow: true, alpha: .4 }); this.extra.push(n); this.s.push({ n, x0: R() * 40 - 20, z: SG.RIVER0 - .4 - R() * 8.4, v: .5 + R() * .6, w: .25 + R() * .5, ph: R() }); } }
  update(t, ts, W) { for (const q of this.s) { const k = (((ts * q.v * .25 + q.ph) % 1) + 1) % 1, x = q.x0 - k * 7; q.n.visible = true; q.n.p = [x, .014, q.z]; q.n.s = [q.w * 1.6, 1, q.w * .35]; q.n.alpha = .42 * Math.sin(PI * k); } }
}
