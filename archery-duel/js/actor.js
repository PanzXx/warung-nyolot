// Karakter 2D: menghitung letak sendi dari sebuah pose, lalu menggambarnya. Tidak tahu apa-apa soal aturan main.
// Koordinat meter, y ke atas, selalu menghadap ke kanan. Musuh digambar dengan kanvas yang dicerminkan.
const Actor = (() => {
  const { mix } = Rules, sin = Math.sin, cos = Math.cos, PI = Math.PI, THIGH = .4, SHIN = .38, ARM = [.35, .34], K = .41 / 11.1; let LINE = .055;
  // Dua ruas dari a ke b; side menentukan arah tekuknya. Hasil: [sendi tengah, ujung]
  function reach(a, b, l1, l2, side) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, m = Math.min(d, (l1 + l2) * .998), ux = dx / d, uy = dy / d, c = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)) * side;
    return [{ x: a.x + ux * c - uy * h, y: a.y + uy * c + ux * h }, { x: a.x + ux * m, y: a.y + uy * m }];
  }

  // ---------- selebrasi ----------
  // hx, hy = pinggul; lean = miring badan; tilt = miring kepala; hF, hB = tangan dari bahu; fF, fB = kaki; up = naik; rot = putar badan; sx = pipih (berputar)
  const DANCE = [
    t => { const w = sin(t * 9), h = sin(t * 4.5); return { hx: w * .13, hy: .73 - Math.abs(w) * .06, lean: -w * .17, tilt: w * .22, hF: [.36, .1 + w * .32], hB: [-.36, .1 - w * .32], fF: [.2, .07 + Math.max(0, h) * .14], fB: [-.2, .07 + Math.max(0, -h) * .14] }; },
    t => { const s = Math.floor(t * 2.4) % 2 ? 1 : -1, k = Math.min(1, t * 2.4 % 1 * 5); return { hy: .7 + .04 * k, lean: s * .16 * k, tilt: s * .5 * k, hF: s > 0 ? [.1 + .55 * k, .42 * k] : [.2, .34], hB: s > 0 ? [.14, .34] : [-.1 - .55 * k, .42 * k], fF: [.25, .07], fB: [-.25, .07] }; },
    t => { const q = sin(t * 15); return { rot: PI / 2 + sin(t * 2.6) * .32, up: -.42, hy: .76, lean: .2 + Math.abs(sin(t * 13)) * .2, tilt: q * .1, hF: [.3, -.32], hB: [.26, -.4], fF: [.42 + q * .2, .28 + q * .1], fB: [.42 - q * .2, .28 - q * .1] }; },
    t => { const w = sin(t * 16) * .05; return { hy: .64 + Math.abs(sin(t * 7)) * .05, lean: .2, tilt: .12 + sin(t * 7) * .16, hF: [.34, .42 + w], hB: [.2, .44 - w], fF: [.18, .07], fB: [-.18, .07] }; },
    t => ({ up: Math.min(1.5, t * 1.1) + sin(t * 5) * .08, sx: cos(t * 17), hy: .74, lean: 0, tilt: 0, hF: [.68, .05], hB: [-.68, .05], fF: [.1 + sin(t * 10) * .14, .12], fB: [-.1 - sin(t * 10) * .14, .12] }),
    t => { const w = sin(t * 5.5); return { hx: w * .08, hy: .75 - Math.abs(w) * .03, lean: -w * .12, tilt: w * .2, hF: [.3, -.36], hB: [-.24 + sin(t * 11) * .18, .6], fF: [.18, .07], fB: [-.18, .07] }; },
  ];

  // o = { x, y, c (jongkok 0..1), phi, amp (langkah), air (0..1), lean, aim (derajat atau null), pull, arrow (ada panah di busur), rest (0..1 sejak menembak), squash, t, move, mt, hop }
  function pose(o) {
    const c = o.c || 0, danc = o.move >= 0, w = o.amp || 0, f = o.phi || 0, A = o.air || 0, br = sin((o.t || 0) * 2.4) * .012; let P, bow = null;
    if (danc) P = DANCE[o.move](o.mt);
    else {
      const foot = q => [sin(q) * .34 * w, .07 + Math.max(0, cos(q)) * .2 * w], a = foot(f), b = foot(f + PI), hop = o.hop ? Math.abs(sin(f / 2)) * .17 * w : 0;
      P = { hy: mix(.76, .39, c) - (o.squash || 0) * .16, lean: (o.lean || 0) + mix(0, .1, c), tilt: 0, up: hop, fF: [mix(mix(.15, .27, c) + a[0], .2, A), mix(a[1], .3, A)], fB: [mix(b[0] - mix(.15, .22, c), -.16, A), mix(b[1], .16, A)] };
      if (o.hop) { P.fF = [.09, .07]; P.fB = [-.09, .07]; }
    }
    const lean = P.lean, TL = mix(.76, .57, danc ? 0 : c) + br, hip = { x: P.hx || 0, y: P.hy }, up = [sin(lean), cos(lean)], neck = { x: hip.x + up[0] * TL, y: hip.y + up[1] * TL }, sh = { x: neck.x - up[0] * .15, y: neck.y - up[1] * .15 }, ha = lean * .6 + P.tilt;
    const J = { hip, neck, head: { x: neck.x + sin(ha) * .41, y: neck.y + cos(ha) * .41, a: -ha } }; let hF, hB;
    if (danc) { hF = { x: sh.x + P.hF[0], y: sh.y + P.hF[1] }; hB = { x: sh.x + P.hB[0], y: sh.y + P.hB[1] }; }
    else if (o.aim != null) {
      const a = o.aim * PI / 180, d = [cos(a), sin(a)], p = o.pull || 0; hF = { x: .62 * d[0], y: mix(1.36, .82, c) + .62 * d[1] }; bow = { a, p, arrow: o.arrow }; const back = o.arrow ? .16 + .46 * p : .74; hB = { x: hF.x - d[0] * back, y: hF.y - d[1] * back }; J.head.a += a * .35;
    } else { const r = o.rest ?? 1, q = r < .5 ? sin(r * 2 * PI / 2) : 1 - (r - .5) * 2; hF = { x: sh.x + .43, y: sh.y - .3 + br * 2 }; bow = { a: -.42, p: 0, arrow: r >= .6 }; hB = { x: mix(hF.x - .15, sh.x - .24, Math.max(0, q)), y: mix(hF.y + .06, sh.y + .12, Math.max(0, q)) }; }
    [J.eF, J.hF] = reach(sh, hF, ...ARM, -1); if (bow && o.aim != null) { J.hB = hB; J.eB = { x: hB.x - cos(bow.a) * .3, y: hB.y - sin(bow.a) * .3 - .05 }; } else [J.eB, J.hB] = reach({ x: sh.x - .1, y: sh.y }, hB, ...ARM, danc && P.hB[0] >= 0 ? 1 : -1);
    [J.kF, J.fF] = reach(hip, { x: P.fF[0], y: P.fF[1] }, THIGH, SHIN, 1); [J.kB, J.fB] = reach(hip, { x: P.fB[0], y: P.fB[1] }, THIGH, SHIN, 1);
    if (P.rot || P.sx != null) { const s = sin(P.rot || 0), k = cos(P.rot || 0), sx = P.sx ?? 1, hx = hip.x, hy = hip.y; for (const j of Object.values(J)) { const x = j.x - hx, y = j.y - hy; j.x = hx + (x * k - y * s) * sx; j.y = hy + x * s + y * k; } J.head.a += P.rot || 0; if (sx < 0) J.back = true; J.thin = Math.abs(sx); }
    for (const j of [J.hip, J.neck, J.head, J.eF, J.hF, J.eB, J.hB, J.kF, J.fF, J.kB, J.fB]) { j.x += o.x; j.y += o.y + (P.up || 0); }
    if (bow) J.bow = { ...bow, x: J.hF.x, y: J.hF.y }; return J;
  }

  // ---------- menggambar ----------
  let rim = null; // garis terang di luar, supaya kelihatan di arena malam
  function tube(g, pts, w, col) { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); if (rim) { g.lineWidth = w + LINE * 2 + .09; g.strokeStyle = rim; g.stroke(); } g.lineWidth = w + LINE * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
  function shape(g, pts, col) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); if (rim) { g.lineWidth = LINE * 2 + .09; g.strokeStyle = rim; g.stroke(); } g.lineWidth = LINE * 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = col; g.fill(); }
  const add = (p, d, k, q = [0, 0], m = 0) => ({ x: p.x + d[0] * k + q[0] * m, y: p.y + d[1] * k + q[1] * m }), dir = (a, b) => { const x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1e-6; return [x / d, y / d]; };
  const cache = {}; const headOf = (id, look, nose, bump) => cache[id + look + nose + bump] || (cache[id + look + nose + bump] = Icons.parts(id, look, nose, bump).map(([d, f, w, c, near]) => ({ p: new Path2D(d), f, w, c, near })));
  function head(g, id, at, look = 'biasa', nose = false, bump = 0) {
    g.save(); g.translate(at.x, at.y); g.rotate(at.a || 0); g.scale(K, -K); g.translate(-24, -24.5); g.lineJoin = g.lineCap = 'round'; const list = headOf(id, look, nose, bump); if (rim) { g.strokeStyle = rim; g.lineWidth = 5; for (const q of list) if (!q.near && q.w) g.stroke(q.p); }
    for (const q of list) { const s = q.near ? 2.6 : 0; if (s) g.translate(s, 0); if (q.f) { g.fillStyle = q.f; g.fill(q.p, 'evenodd'); } if (q.w) { g.strokeStyle = q.c; g.lineWidth = q.w; g.stroke(q.p); } if (s) g.translate(-s, 0); } g.restore();
  }
  function bowAt(g, B, type) {
    const d = [cos(B.a), sin(B.a)], n = [-d[1], d[0]], G = B, tip = s => add(G, d, -.14 - B.p * .17, n, s * (.68 - B.p * .09)), a = tip(1), b = tip(-1), m = add(G, d, -.16 - B.p * .46), limb = () => { g.beginPath(); g.moveTo(a.x, a.y); let c = add(G, d, .17, n, .36); g.quadraticCurveTo(c.x, c.y, G.x, G.y); c = add(G, d, .17, n, -.36); g.quadraticCurveTo(c.x, c.y, b.x, b.y); };
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(m.x, m.y); g.lineTo(b.x, b.y); g.lineWidth = .05; g.strokeStyle = INK; g.stroke(); g.lineWidth = .022; g.strokeStyle = '#fff8e0'; g.stroke();
    limb(); g.lineWidth = .085 + LINE * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = .085; g.strokeStyle = '#b8692f'; g.stroke(); tube(g, [add(G, n, .1), add(G, n, -.1)], .1, '#dc2038'); if (B.arrow) { const t = add(m, d, .95); g.save(); g.translate(t.x, t.y); g.rotate(B.a); arrow(g, type); g.restore(); }
  }
  // look = raut muka, nose = hidung badut, stuck = panah yang menancap
  function paint(g, skin, J, { look, nose, bump = 0, stuck = [], type = 'kayu', glow = null, line = .055 } = {}) {
    const s = skin; rim = glow; LINE = line; g.lineJoin = g.lineCap = 'round'; const thin = J.thin ?? 1, ax = dir(J.hip, J.neck), q = [ax[1], -ax[0]].map(v => v * Math.max(.25, thin)), W = .54 * Math.max(.35, thin), long = s.robe === 'panjang';
    const leg = (k, f) => { tube(g, [J.hip, k, f], .19, s.legs); const d = dir(k, f), e = [-d[1], d[0]]; if (!s.hop) tube(g, [add(f, e, -.04), add(f, e, .14 * thin)], .12, s.shoe); };
    if (!J.back) { const a = add(J.neck, ax, -.62, q, -.24), b = add(J.neck, ax, -.02, q, -.3); if (!J.thin) { for (const k of [-.06, .02, .1]) { const e = add(b, ax, .2, q, k - .05), h = add(b, ax, 0, q, k); g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(e.x, e.y); g.lineWidth = .1; g.strokeStyle = INK; g.stroke(); g.lineWidth = .05; g.strokeStyle = k ? '#dc2038' : '#fff'; g.stroke(); } tube(g, [a, b], .15, '#8a5230'); } }
    leg(J.kB, J.fB); leg(J.kF, J.fF);
    if (s.robe) { const end = long ? { x: (J.fF.x + J.fB.x) / 2, y: (J.fF.y + J.fB.y) / 2 } : { x: (J.kF.x + J.kB.x) / 2, y: (J.kF.y + J.kB.y) / 2 }, d0 = dir(J.hip, end), d = long ? d0 : dir({ x: 0, y: 0 }, { x: d0[0] - ax[0] * .9, y: d0[1] - ax[1] * .9 }), e = [-d[1], d[0]], len = long ? Math.hypot(end.x - J.hip.x, end.y - J.hip.y) : .44, wide = p => Math.abs((p.x - end.x) * e[0] + (p.y - end.y) * e[1]), open = long ? Math.max(s.hop ? .2 : .28, wide(J.fF) + .1, wide(J.fB) + .1) * thin : .4 * thin, top = add(J.hip, ax, .16); shape(g, [add(top, e, -W * .5), add(top, e, W * .5), add(J.hip, d, len, e, open), add(J.hip, d, len, e, -open)], s.cloth); if (s.id === 'bapak') { g.lineWidth = .035; g.strokeStyle = '#ffffff66'; g.beginPath(); for (const k of [.3, .62]) { const a = add(J.hip, d, len * k, e, -open * .9), b = add(J.hip, d, len * k, e, open * .9); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke(); } }
    tube(g, [add(J.hip, ax, .16), add(J.neck, ax, -.26)], W, s.top);
    if (s.belt) { const a = add(J.hip, ax, .05, q, -.23), b = add(J.hip, ax, .05, q, .23); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineWidth = .09; g.strokeStyle = s.belt; g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round'; }
    if (s.hop) { g.lineWidth = .05; g.strokeStyle = '#b3aa8e'; g.beginPath(); for (const [p, k, w] of [[J.neck, -.08, .24], [J.hip, .1, .27], [{ x: (J.fF.x + J.fB.x) / 2, y: (J.fF.y + J.fB.y) / 2 }, .16, .2]]) { const a = add(p, ax, k, q, -w), b = add(p, ax, k, q, w); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke(); }
    const sh = add(J.neck, ax, -.17), hand = h => { g.beginPath(); g.arc(h.x, h.y, .075, 0, 7); g.lineWidth = LINE * 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = s.skin; g.fill(); };
    tube(g, [add(sh, q, .06), J.eF, J.hF], .15, s.arm); const high = J.bow && J.bow.a > .75, hold = () => { bowAt(g, J.bow, type); hand(J.hF); }; if (!J.bow) hand(J.hF); else if (!high) hold(); head(g, s.id, J.head, J.back ? 'kedip' : look, nose, bump); if (high) hold(); tube(g, [add(sh, q, -.08), J.eB, J.hB], .15, s.arm); hand(J.hB);
    for (const k of stuck) { const F = frame(J, k.b), s = sin(F.a), c = cos(F.a); g.save(); g.translate(F.x + k.x * c - k.y * s, F.y + k.x * s + k.y * c); g.rotate(F.a + k.a); g.beginPath(); g.rect(-2, -1, 1.76, 2); g.clip(); arrow(g, k.type); g.restore(); }
    rim = null;
  }
  // Kerangka acuan bagian badan, supaya panah yang menancap ikut bergerak
  function frame(J, b) { if (b === 'head') return J.head; const [p, q] = b === 'leg' ? [J.fF, J.hip] : [J.hip, J.neck]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, a: Math.atan2(q.y - p.y, q.x - p.x) - PI / 2 }; }
  function stick(J, z, x, y, ang, type) { const b = [0, 'leg', 'leg', 'chest', 'chest', 'chest', 'head'][z], F = frame(J, b), dx = x + cos(ang) * .24 - F.x, dy = y + sin(ang) * .24 - F.y, s = sin(-F.a), c = cos(-F.a); return { b, x: dx * c - dy * s, y: dx * s + dy * c, a: ang - F.a, type }; }

  // ---------- panah: ujungnya di (0, 0), menghadap ke kanan, ekornya di -0,95 ----------
  const poly = (g, pts, f, w = .035) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = w * 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = f; g.fill(); };
  const rod = (g, a, b, w, f, o = .035) => { g.beginPath(); g.moveTo(a, 0); g.lineTo(b, 0); g.lineWidth = w + o * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = f; g.stroke(); };
  const tail = (g, f, h = .1, l = .2) => { for (const s of [1, -1]) poly(g, [[-.95, s * .02], [-1.02, s * h], [-1.02 + l * .75, s * h], [-.95 + l, s * .02]], f, .028); };
  const TYPES = {
    kayu(g) { rod(g, -.95, -.12, .045, '#c98a4b'); tail(g, '#dc2038'); poly(g, [[0, 0], [-.19, .085], [-.14, 0], [-.19, -.085]], '#dfe5ec'); },
    lidi(g) { g.lineWidth = .02; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, i * .012); g.lineTo(-.6, i * .014); g.lineTo(-1.02, i * .05); g.lineWidth = .05; g.strokeStyle = INK; g.stroke(); } for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-.01, i * .012); g.lineTo(-.6, i * .014); g.lineTo(-1.01, i * .05); g.lineWidth = .02; g.strokeStyle = i % 2 ? '#e3bb63' : '#c99a45'; g.stroke(); } rod(g, -.68, -.6, .12, '#dc2038'); },
    sate(g) { rod(g, -.98, 0, .035, '#e8cf94'); for (const x of [-.2, -.36, -.52, -.68]) { g.beginPath(); g.ellipse(x, 0, .075, .095, .3, 0, 7); g.lineWidth = .06; g.strokeStyle = INK; g.stroke(); g.fillStyle = x === -.36 ? '#7a3d1c' : '#a65a2a'; g.fill(); } },
    pentung(g) { rod(g, -.9, -.07, .13, '#4a2f22'); rod(g, -.78, -.72, .13, '#ffc526', 0); g.beginPath(); g.moveTo(-.6, .03); g.lineTo(-.15, .03); g.lineWidth = .025; g.strokeStyle = '#8a6047'; g.stroke(); },
    ikan(g) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-.35, .2, -.76, .03); g.lineTo(-1, .15); g.lineTo(-.93, 0); g.lineTo(-1, -.15); g.lineTo(-.76, -.03); g.quadraticCurveTo(-.35, -.2, 0, 0); g.lineWidth = .07; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#d9b27a'; g.fill(); g.beginPath(); for (const x of [-.32, -.44, -.56]) { g.moveTo(x, .07); g.lineTo(x - .04, -.07); } g.lineWidth = .025; g.strokeStyle = '#8f6a3c'; g.stroke(); g.beginPath(); g.arc(-.14, .02, .025, 0, 7); g.fillStyle = INK; g.fill(); },
    cabe(g) { g.beginPath(); g.moveTo(0, .02); g.quadraticCurveTo(-.4, .11, -.76, .08); g.quadraticCurveTo(-.84, 0, -.76, -.08); g.quadraticCurveTo(-.35, -.13, 0, .02); g.lineWidth = .07; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#e8281e'; g.fill(); rod(g, -.98, -.82, .05, '#4f9e2f'); g.beginPath(); g.moveTo(-.65, .04); g.lineTo(-.3, .035); g.lineWidth = .025; g.strokeStyle = '#ff9a8c'; g.stroke(); },
    elang(g) { rod(g, -.95, -.12, .04, '#5b3a24'); tail(g, '#fff', .15, .36); tail(g, '#5b3a24', .15, .12); poly(g, [[0, 0], [-.22, .075], [-.16, 0], [-.22, -.075]], '#3b3b46'); },
    keris(g) { rod(g, -.98, -.76, .08, '#ffc526'); const w = []; for (let i = 0; i <= 12; i++) { const x = -.74 + i * .0617; w.push([x, sin(i * 1.55) * .035 + .055 * (1 - i / 12.5)]); } for (let i = 12; i >= 0; i--) { const x = -.74 + i * .0617; w.push([x, sin(i * 1.55) * .035 - .055 * (1 - i / 12.5)]); } poly(g, w, '#cfd8e3'); poly(g, [[-.78, .13], [-.7, .11], [-.7, -.11], [-.78, -.13]], '#8a5230', .025); },
    emas(g) { rod(g, -.95, -.12, .055, '#ffd23c'); tail(g, '#fff3b0', .12, .24); poly(g, [[.02, 0], [-.22, .1], [-.15, 0], [-.22, -.1]], '#ffb400'); },
    petir(g) { poly(g, [[0, 0], [-.42, .1], [-.36, .025], [-.98, .1], [-.55, -.09], [-.62, -.015]], '#ffe93b'); g.beginPath(); g.moveTo(-.12, .012); g.lineTo(-.36, .05); g.lineWidth = .025; g.strokeStyle = '#fff'; g.stroke(); },
  };
  function arrow(g, type, hot = 0) {
    g.lineJoin = g.lineCap = 'round'; (TYPES[type] || TYPES.kayu)(g);
    if (hot) for (const [w, c, l] of [[.17, '#ff5a1f', .62], [.11, '#ffc526', .42], [.055, '#fff4b8', .24]]) { const z = 1 + sin(hot * 40 + w * 90) * .22; g.beginPath(); g.moveTo(.06, 0); g.quadraticCurveTo(-.02, w * 1.25, -l * z, sin(hot * 31) * .05); g.quadraticCurveTo(-.02, -w * 1.25, .06, 0); g.fillStyle = c; g.fill(); }
  }
  return { pose, paint, head, arrow, stick, frame, DANCE };
})();
