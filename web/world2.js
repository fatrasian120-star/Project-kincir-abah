'use strict';
// ============================================================================
// world2.js — dunia "sungai": tepian sungai berbatu, hutan bambu di seberang, lereng kampung berumah
// (jendela dinyalakan dinamis oleh LampuProp), kincir air + talang bambu + dinamo + kabel + tiang lampu.
// Satu dunia, tiga suasana (senja / petang / malam) lewat world.looks; dipakai story 003.
// ============================================================================
const SG = { KX: 0.6, KZ: -2.6, KY: 1.05, KR: 1.05, BANK: 0.10, RIVER0: -1.3, RIVER1: -10.5, DX: -1.3, DY: 1.0, DZ: -2.05 };
// tanah: datar di tepian (tempat tokoh berdiri), lalu menanjak jadi lereng kampung
const sgH = (x, z) => {
  if (z < SG.RIVER0) return z > SG.RIVER1 ? -0.35 : Math.max(.15, .15 + (SG.RIVER1 - z) * .22);   // dasar sungai & tebing seberang
  const k = clamp((z - 6.5) / 36), n = Math.sin(x * .21 + 1.3) * .35 + Math.sin(x * .09 + z * .13) * .5;
  return SG.BANK + k * k * 3.4 * 2.6 + k * 1.1 * 2.4 + n * k * 1.6;
};
// rumah: [x, z, rotasi, skala, warnaAtap, milikAbah]
const SG_HOUSES = [[-6.8, 6.4, .12, 1.15, [.62, .27, .19], true], [-14, 11, -.25, 1.1, [.45, .30, .20]], [3.5, 14, .2, 1.1, [.60, .26, .18]], [11, 17, -.3, 1.15, [.42, .30, .20]],
  [-3, 21, .1, 1.1, [.55, .28, .19]], [-12, 26, .3, 1.15, [.40, .28, .19]], [8, 29, -.15, 1.1, [.62, .27, .19]], [17, 24, .25, 1.1, [.44, .30, .20]],
  [-20, 20, -.2, 1.1, [.58, .28, .18]], [0, 36, .05, 1.2, [.40, .28, .19]], [-9, 40, -.1, 1.1, [.60, .26, .18]], [14, 38, .2, 1.1, [.45, .30, .20]]];
const SG_POLES = [[SG.KX - 3.0, -.55], [SG.KX - 5.6, 1.6], [-8.2, 3.9], [-7.2, 5.6]];   // tiang kabel dari dinamo ke rumah Abah

function buildSungai(gx) {
  const B = new Batch(gx), R = rng(20261207), rr = (a, b) => a + (b - a) * R();
  const mk = (base, k) => mixc(base, [1, .75, .55], k);
  const sunset = { zen: [.10, .09, .32], mid: [.44, .30, .58], hor: [1, .66, .40], sunCol: [1, .86, .58], sunDir: V.norm([.13, .15, -.98]), keyDir: V.norm([-.5, .58, .64]), keyCol: [1.15, .98, .80], amb: [.52, .54, .80],
    ground: [.44, .34, .38], rimDir: V.norm([.13, .15, -.98]), rimCol: [1, .72, .42], fogCol: [.82, .58, .60], fogD: .0150, waterDeep: [.07, .20, .24], rayCol: [1, .76, .5], ink: [.11, .07, .15], stars: 0 };
  const petang = Object.assign({}, sunset, { zen: [.05, .06, .22], mid: [.22, .18, .45], hor: [.78, .42, .42], sunCol: [1, .6, .42], sunDir: V.norm([.13, .05, -.98]), keyDir: V.norm([-.5, .45, .7]), keyCol: [.95, .80, .90],
    amb: [.54, .54, .86], ground: [.34, .30, .42], rimCol: [.9, .5, .45], fogCol: [.45, .34, .52], fogD: .0155, waterDeep: [.05, .12, .22], stars: .35 });
  const malam = Object.assign({}, sunset, { zen: [.008, .016, .06], mid: [.04, .07, .17], hor: [.12, .17, .32], sunCol: [.78, .86, 1], sunDir: V.norm([.30, .30, -.9]), keyDir: V.norm([-.35, .62, .7]), keyCol: [.78, .92, 1.3],
    amb: [.44, .52, .84], ground: [.20, .24, .36], rimDir: V.norm([.3, .3, -.9]), rimCol: [.45, .60, 1], fogCol: [.06, .10, .21], fogD: .0125, waterDeep: [.015, .04, .09], rayCol: [.5, .65, 1], ink: [.02, .03, .08], stars: 1 });
  const lampu = Object.assign({}, malam, { keyDir: V.norm([-.55, .35, .75]), keyCol: [1.1, .78, .46], amb: [.30, .34, .58], rimCol: [1, .66, .35] });
  const subuh = Object.assign({}, sunset, { zen: [.20, .26, .50], mid: [.62, .56, .72], hor: [1, .80, .62], keyCol: [1.05, .92, .85], amb: [.58, .62, .86], fogCol: [.88, .76, .76], fogD: .0170, stars: 0 });

  // ------------------------------------------------------------ tanah: tepian, lereng kampung, dasar & tebing seberang
  const col = (x, z, h) => { const n = Math.sin(x * .6) * Math.cos(z * .5) * .5 + .5, m = Math.sin(x * 1.9 + z * 1.3) * .5 + .5;
    if (z < SG.RIVER0 && z > SG.RIVER1 + .5) return mixc([.20, .17, .15], [.30, .26, .22], n);
    if (z < SG.RIVER0 + .9 && z >= SG.RIVER0 - .3) return mixc([.40, .30, .22], [.46, .36, .26], n);
    return mixc(mixc([.30, .46, .22], [.42, .52, .24], n), [.42, .32, .22], m * .35 + (z < 5 ? .12 : 0)); };
  const quad = (x0, z0, x1, z1) => { const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], g = B.geo('solid', (x0 + x1) / 2, (z0 + z1) / 2), ids = P.map(([x, z]) => {
      const h = sgH(x, z), dx = sgH(x + .5, z) - sgH(x - .5, z), dz = sgH(x, z + .5) - sgH(x, z - .5), n = V.norm([-dx, 1, -dz]); return g.vert([x, h, z], n, col(x, z, h), 0, 0); });
    g.tri(ids[0], ids[2], ids[1]); g.tri(ids[0], ids[3], ids[2]); };
  for (let x = -70; x < 70; x += 1.4) for (let z = SG.RIVER1 - 14; z < 70; z += (z < 30 ? 1.2 : 2.4)) quad(x, z, x + 1.4, z + (z < 30 ? 1.2 : 2.4));
  B.prim('solid', box(300, .4, 90), M.T(0, -.55, -6), [.12, .10, .10]);       // dasar sungai
  // lantai tepian: jalur setapak + kerikil
  B.prim('solid', box(80, .012, 1.9), M.T(-4, SG.BANK + .012, 1.1), [.50, .41, .31]);
  for (let i = 0; i < 520; i++) B.prim('solid', sphere(1, 6, 4), M.mul(M.T(rr(-30, 30), SG.BANK + .01, rr(-1.2, 4.2)), M.S(rr(.04, .14), rr(.03, .06), rr(.04, .12))), mixc([.5, .46, .42], [.7, .66, .6], R()));
  for (let i = 0; i < 1100; i++) { const x = rr(-28, 28), z = rr(-1.1, 5.2); if (Math.abs(z - 1.1) < .75 && R() < .85) continue; const h0 = rr(.08, .3);
    for (let j = 0; j < 4; j++) blade(B, 'foliage', x + rr(-.06, .06), z + rr(-.06, .06), h0 * rr(.6, 1.2), rr(.012, .02), rr(0, 6.28), [.14, .30, .12], [rr(.46, .62), rr(.72, .86), rr(.2, .3)], .4, SG.BANK); }
  // batu-batu di tepi & dalam sungai (bagian atas muncul dari air)
  for (let i = 0; i < 70; i++) { const x = rr(-34, 34), z = rr(SG.RIVER1 + 1.5, SG.RIVER0 - .25); if (Math.abs(x - SG.KX) < 2.4 && z > SG.KZ - 1.4 && z < SG.KZ + 1.1) continue;
    const s = rr(.15, .6); B.prim('solid', sphere(1, 9, 6), M.mul(M.T(x, -.05 + s * .18, z), M.mul(M.RY(rr(0, 6)), M.S(s * 1.3, s * .62, s))), mixc([.36, .35, .40], [.58, .55, .56], R())); }
  for (let i = 0; i < 40; i++) { const x = rr(-30, 30), s = rr(.2, .5); B.prim('solid', sphere(1, 9, 6), M.mul(M.T(x, SG.BANK + s * .12, SG.RIVER0 + rr(-.1, .35)), M.S(s * 1.4, s * .6, s)), mixc([.34, .33, .38], [.55, .52, .54], R())); }
  // ------------------------------------------------------------ air sungai (dua petak supaya riak tidak seragam)
  const water = [];
  { const g = new Geo(), y = 0, z0 = SG.RIVER0 - .1, z1 = SG.RIVER1 - 1.5, a = g.vert([-130, y, z0], [0, 1, 0], [1, 1, 1]), b = g.vert([130, y, z0], [0, 1, 0], [1, 1, 1]), c = g.vert([130, y, z1], [0, 1, 0], [1, 1, 1]), d = g.vert([-130, y, z1], [0, 1, 0], [1, 1, 1]);
    g.tri(a, b, c, false); g.tri(a, c, d, false); const n = new Node(gx.mesh(g)); n.world = M.id(); water.push(n); }
  // ------------------------------------------------------------ tumbuhan: pohon rindang, bambu, pisang, kelapa
  const tree = (x, z, h, rad, tint) => { const y = sgH(x, z); B.tube('trunk', [x, y - .1, z], [x + rr(-.2, .2), y + h, z + rr(-.2, .2)], .16, .10, [.38, .27, .19], 7);
    for (let k = 0; k < 4; k++) B.prim('foliage', sphere(rad * rr(.7, 1), 9, 7), M.mul(M.T(x + rr(-rad * .7, rad * .7), y + h + rr(-.2, rad * .8), z + rr(-rad * .7, rad * .7)), M.S(1.15, .85, 1.15)), mixc(tint, [.30, .50, .22], R() * .5), 0, 0); };
  const bambu = (x, z, nb) => { const y = sgH(x, z);
    for (let k = 0; k < nb; k++) { const h = rr(5.5, 9.5), lx = rr(-.12, .12) * h, lz = rr(-.1, .1) * h, bx = x + rr(-.5, .5), bz = z + rr(-.5, .5), c = k % 2 ? [.56, .62, .24] : [.46, .56, .22];
      B.tube('trunk', [bx, y - .1, bz], [bx + lx, y + h, bz + lz], .055, .035, c, 6);
      for (let j = 0; j < 7; j++) { const f = rr(.5, 1), px = bx + lx * f, py = y + h * f, pz = bz + lz * f;
        for (let l = 0; l < 3; l++) blade(B, 'foliage', px, pz, rr(.9, 1.5), .11, rr(0, 6.28), [.16, .38, .16], [.46, .68, .24], .85, py); } } };
  const banana = (x, z) => { const y = sgH(x, z), n = 6 + Math.floor(R() * 3), h = rr(1.7, 2.6); B.tube('trunk', [x, y, z], [x + rr(-.05, .05), y + h * .7, z], .11, .08, [.46, .52, .28], 7);
    for (let k = 0; k < n; k++) blade(B, 'foliage', x, z, h * rr(.75, 1.05), .32, k / n * 6.28 + rr(-.3, .3), [.14, .36, .14], [.40, .64, .22], .95, y + h * .55); };
  const palm = (x, z, h, lean, seed) => { const r = rng(seed), y0 = sgH(x, z), N = 10, pts = [[x, y0 - .1, z]];
    for (let i = 1; i <= N; i++) { const s = i / N; pts.push([x + lean * h * s * s, y0 + h * s, z + (r() - .5) * .08 * h * s * s]); }
    for (let i = 0; i < N; i++) B.tube('trunk', pts[i], pts[i + 1], .20 - .08 * i / N, .20 - .08 * (i + 1) / N, i % 2 ? [.40, .28, .20] : [.49, .36, .26], 8);
    const top = pts[N]; for (let f = 0; f < 10; f++) { const th = f / 10 * 6.28 + r() * .5, L = 2.8 + r() * .9, droop = .55 + r() * .45, up = .5 + r() * .5, dx = Math.cos(th), dz = Math.sin(th), rib = [];
      for (let i = 0; i <= 14; i++) { const s = i / 14; rib.push([top[0] + dx * L * s * .82, top[1] + .15 + L * (up * s - droop * s * s * .95) * .85, top[2] + dz * L * s * .82]); }
      for (let i = 1; i <= 14; i++) { const s = i / 14, p = rib[i], q = rib[i - 1], ll = (.5 + 1.1 * Math.sin(PI * clamp(s * .9 + .1))) * (1 - .15 * s), al = V.norm(V.sub(p, q));
        for (const sd of [-1, 1]) { const out = V.norm(V.add(V.mul([-dz * sd, 0, dx * sd], .85), [0, -.52, 0])), tip = V.add(V.add(p, V.mul(out, ll)), V.mul(al, ll * .45)), c1 = mixc([.34, .56, .26], [.55, .72, .32], s * .8);
          B.tri('foliage', p, V.add(p, V.mul(al, .22)), tip, [.10, .27, .16], [.10, .27, .16], c1, V.norm([0, .9, 0]), .3 * s, .3 * s, .55 + .6 * s); } } } };
  // seberang sungai: hutan bambu & pohon rapat
  const clr = (x, z) => Math.abs(x) < 14 && z > SG.RIVER1 - 5.5;
  for (let i = 0; i < 46; i++) { const x = rr(-48, 48), z = rr(SG.RIVER1 - 14, SG.RIVER1 + .6); if (!clr(x, z)) bambu(x, z, 4 + Math.floor(R() * 4)); }
  for (let i = 0; i < 54; i++) { const x = rr(-60, 60), z = rr(SG.RIVER1 - 26, SG.RIVER1 + 2); if (!clr(x, z)) tree(x, z, rr(2.2, 5), rr(1.6, 2.8), [.14, .30, .17]); }
  for (let i = 0; i < 18; i++) { const x = rr(-46, 46), z = rr(SG.RIVER1 - 12, SG.RIVER1 + 1), sd = 300 + i * 31, h = rr(8, 11.5), l = (R() - .5) * .12; if (!clr(x, z)) palm(x, z, h, l, sd); }
  for (let i = 0; i < 60; i++) { const x = rr(-40, 40), z = rr(SG.RIVER1 - 6, SG.RIVER1 + 2.4); B.prim('foliage', sphere(rr(.5, 1.1), 8, 6), M.mul(M.T(x, sgH(x, z) + .4, z), M.S(1.4, .8, 1)), mixc([.16, .36, .18], [.28, .52, .22], R()), 0, 0); }
  // sisi tepian: semak, pisang, pohon di sela rumah
  for (let i = 0; i < 40; i++) banana(rr(-34, 34), rr(4.8, 22));
  for (let i = 0; i < 26; i++) palm(rr(-40, 40), rr(9, 44), rr(8, 11.5), (R() - .5) * .12, 700 + i * 29);
  for (let i = 0; i < 34; i++) tree(rr(-38, 38), rr(8, 46), rr(2.2, 4), rr(1.4, 2.4), [.16, .34, .18]);
  for (let i = 0; i < 12; i++) bambu(rr(-34, 34), rr(6, 40), 5);
  for (let i = 0; i < 90; i++) { const x = rr(-30, 30), z = rr(4.6, 7.6); if (Math.abs(x + 6.8) < 3 && z > 5 && z < 7.8) continue; B.prim('foliage', sphere(rr(.3, .7), 8, 6), M.mul(M.T(x, SG.BANK + .25, z), M.S(1.4, .8, 1)), mixc([.16, .36, .17], [.30, .52, .22], R()), 0, 0);
    if (R() < .6) for (let f = 0; f < 4; f++) B.prim('solid', sphere(.055, 6, 5), M.T(x + rr(-.35, .35), SG.BANK + rr(.3, .55), z + rr(-.25, .25)), [[.98, .86, .25], [.96, .96, .92], [.95, .45, .55]][Math.floor(R() * 3)]); }
  // rumput tinggi di bingkai depan (diburamkan DOF)
  for (const sx of [-1, 1]) for (let i = 0; i < 40; i++) { const x = sx * rr(1.6, 3), z = rr(3.4, 4.8), h0 = rr(.45, .95); for (let k = 0; k < 6; k++) blade(B, 'foliage', x + rr(-.08, .08), z + rr(-.08, .08), h0 * rr(.6, 1.2), rr(.012, .022), rr(0, 6.28), [.14, .30, .12], [rr(.5, .68), rr(.74, .88), .26], .4, SG.BANK); }
  // ------------------------------------------------------------ rumah
  const rumah = (x, z, ry, sc, roofCol, ownr) => { const y = sgH(x, z), m0 = M.mul(M.T(x, y, z), M.mul(M.RY(ry), M.S(sc, sc, sc))), P = (a, b, c) => M.pt(m0, [a, b, c]);
    const put = (g, a, b, c, col, rot) => { let m = M.T(a, b, c); if (rot) m = M.mul(m, M.mul(M.RY(rot[1] || 0), M.mul(M.RX(rot[0] || 0), M.RZ(rot[2] || 0)))); B.prim('solid', g, M.mul(m0, m), col); };
    const wood = [.62, .46, .30], dark = [.30, .20, .14];
    put(box(3.3, .3, 2.8), 0, .1, 0, [.42, .38, .34]);                                  // pondasi batu
    put(box(3.0, 1.9, 2.4), 0, 1.15, 0, wood);
    for (let i = 0; i < 9; i++) put(box(3.02, .04, 2.42), 0, .35 + i * .21, 0, [.54, .38, .25]);
    put(box(.8, 1.3, .06), -.6, .95, -1.21, dark);                                         // pintu (menghadap -z)
    for (const sd of [-1, 1]) put(box(.7, .6, .08), .85, 1.35, sd * 1.21, [.22, .15, .10]);   // kosen jendela depan/belakang
    put(box(.08, .6, .7), 1.51, 1.35, 0, [.22, .15, .10]); put(box(.08, .6, .7), -1.51, 1.35, 0, [.22, .15, .10]);
    put(box(3.6, .12, 1.2), 0, .3, -1.9, [.50, .35, .24]);                                // teras
    for (const sd of [-1, 1]) put(box(4.0, .14, 2.05), 0, 2.45, sd * .95, roofCol, [sd * -.55, 0, 0]);
    put(box(4.05, .16, .22), 0, 3.0, 0, mulc(roofCol, .8));
    B.tri('solid', P(-1.5, 2.1, -1.2), P(1.5, 2.1, -1.2), P(0, 2.95, -1.2), wood, wood, wood, V.norm(M.nrm(M.nm(m0), [0, 0, -1])));
    B.tri('solid', P(-1.5, 2.1, 1.2), P(1.5, 2.1, 1.2), P(0, 2.95, 1.2), wood, wood, wood, V.norm(M.nrm(M.nm(m0), [0, 0, 1])));
    if (ownr) { B.tube('solid', P(-1.6, .4, -2.4), P(-1.6, 1.8, -2.4), .05 * sc, .05 * sc, dark, 6); B.tube('solid', P(1.6, .4, -2.4), P(1.6, 1.8, -2.4), .05 * sc, .05 * sc, dark, 6);
      for (let i = 0; i < 4; i++) put(box(.55, .04, .5), 1.0, .06 + i * .08, -2.3 - (3 - i) * .15, [.5, .5, .46]); }
  };
  SG_HOUSES.forEach(h => rumah(h[0], h[1], h[2], h[3], h[4], h[5]));
  // tumpukan kayu bakar & jemuran di rumah Abah
  { const [hx, hz] = SG_HOUSES[0]; for (let i = 0; i < 9; i++) B.tube('solid', [hx + 2.6, SG.BANK + .07 + Math.floor(i / 3) * .13, hz - 1.4 + (i % 3) * .14], [hx + 3.6, SG.BANK + .07 + Math.floor(i / 3) * .13, hz - 1.4 + (i % 3) * .14], .06, .06, [.45, .30, .18], 6);
    for (const sx of [-1, 1]) B.tube('solid', [hx - 1.2 + sx * 1.6, SG.BANK, hz - 3.2], [hx - 1.2 + sx * 1.6, 1.8, hz - 3.2], .035, .035, [.40, .30, .2], 5); B.tube('solid', [hx - 2.8, 1.7, hz - 3.2], [hx + .4, 1.7, hz - 3.2], .015, .015, [.30, .22, .16], 4); }
  // ------------------------------------------------------------ kincir: rangka, talang bambu, dinamo, kabel, tiang (bagian yang diam)
  const { KX, KZ, KY, KR } = SG, wood2 = [.50, .34, .22], wood3 = [.40, .27, .18], bam = [.78, .70, .34];
  for (const zz of [KZ - .5, KZ + .5]) for (const sx of [-1, 1]) { B.tube('solid', [KX + sx * .7, -.4, zz + (zz < KZ ? -.35 : .35)], [KX + sx * .02, KY + .05, zz], .07, .06, wood3, 7); }   // kaki A-frame
  for (const zz of [KZ - .5, KZ + .5]) { B.prim('solid', box(.3, .16, .12), M.T(KX, KY + .06, zz), [.22, .15, .12]); }                                                      // bantalan poros
  
  // dinamo + dudukan
  const { DX, DY, DZ } = SG;
  B.prim('solid', box(.8, .09, .6), M.T(DX, DY - .28, DZ), wood2); for (const sx of [-1, 1]) B.tube('solid', [DX + sx * .32, -.4, DZ], [DX + sx * .32, DY - .28, DZ], .05, .05, wood3, 6);
  B.prim('solid', cylinder(.16, .16, .34, 14), M.mul(M.T(DX, DY - .1, DZ), M.RZ(PI / 2)), [.34, .38, .46]);
  B.prim('solid', cylinder(.17, .17, .05, 14), M.mul(M.T(DX - .2, DY - .1, DZ), M.RZ(PI / 2)), [.78, .62, .22]);
  B.prim('solid', box(.12, .1, .12), M.T(DX, DY + .1, DZ), [.12, .12, .14]);
  // kabel: dinamo -> tiang pertama -> ... -> rumah Abah, melengkung (catenary)
  const wire = (a, b, sag) => { let prev = a; for (let k = 1; k <= 8; k++) { const f = k / 8, p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * PI) * sag, lerp(a[2], b[2], f)]; B.tube('solid', prev, p, .012, .012, [.09, .08, .09], 4); prev = p; } };
  const poleTop = SG_POLES.map(([x, z]) => [x, 3.0, z]);
  SG_POLES.forEach(([x, z], i) => { B.tube('trunk', [x, -.1, z], [x + (i % 2 ? .03 : -.03), 3.1, z], .07, .05, [.55, .50, .26], 6); B.prim('solid', box(.7, .05, .05), M.T(x, 2.95, z), [.40, .30, .2]); });
  wire([DX, DY + .12, DZ], poleTop[0], .15); for (let i = 0; i < poleTop.length - 1; i++) wire(poleTop[i], poleTop[i + 1], .3);
  { const [hx, hz] = SG_HOUSES[0]; wire(poleTop[poleTop.length - 1], [hx + 1.0, 2.55, hz - 1.5], .2); }
  // jaring kabel ke rumah-rumah lain di lereng (tiang bayangan, ditarik dari tiang terakhir)
  const lines = [[-8.2, 3.9], [-12, 9], [-14, 14], [-3, 16], [3.5, 12], [11, 15]];
  for (let i = 0; i < lines.length - 1; i++) wire([lines[i][0], 3.0 + (lines[i][1] > 8 ? sgH(lines[i][0], lines[i][1]) - .1 : 0), lines[i][1]], [lines[i + 1][0], 3.0 + sgH(lines[i + 1][0], lines[i + 1][1]) - .1, lines[i + 1][1]], .25);
  for (const [x, z] of lines.slice(1)) B.tube('trunk', [x, sgH(x, z) - .1, z], [x, sgH(x, z) + 3.0, z], .07, .05, [.55, .50, .26], 6);
  // ------------------------------------------------------------ perbukitan berlapis (dua arah: seberang sungai & atas kampung)
  const ridge = (z, amp, c, ph, dir = 1, step = 4) => { const g = B.geo('far', 0, z), pts = [];
    for (let x = -210; x <= 210; x += step) { const h = amp * (.45 + .30 * Math.sin(x * .021 + ph) + .20 * Math.sin(x * .057 + ph * 2.3) + .10 * Math.sin(x * .14 + ph * 5)); pts.push([x, Math.max(h, 2)]); }
    for (let i = 0; i < pts.length - 1; i++) { const [x0, h0] = pts[i], [x1, h1] = pts[i + 1], b = g.n, cT = mixc(c, [1, .75, .6], .22);
      g.v.push(x0, -4, z, 0, .4, dir, c[0], c[1], c[2], 0, 0, x0, h0, z, 0, .4, dir, cT[0], cT[1], cT[2], 0, 0, x1, h1, z, 0, .4, dir, cT[0], cT[1], cT[2], 0, 0, x1, -4, z, 0, .4, dir, c[0], c[1], c[2], 0, 0); g.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
  ridge(-100, 17, [.18, .26, .32], 1.0); ridge(-135, 26, [.26, .30, .44], 2.4); ridge(-180, 36, [.34, .36, .54], 4.1);
  ridge(110, 20, [.22, .30, .30], 3.3, -1); ridge(150, 30, [.30, .34, .44], 5.2, -1); ridge(200, 40, [.38, .38, .54], 1.7, -1);
  const statics = B.nodes();
  return { look: sunset, looks: { senja: sunset, petang, malam, lampu, subuh }, statics, water, shadowCenter: [0, 0, 2], shadowR: 11, clumps: 0, levY: SG.BANK, name: 'sungai' };
}
