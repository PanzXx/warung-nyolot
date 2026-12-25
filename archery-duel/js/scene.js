// Empat arena. Latar diam digambar sekali ke kanvas belakang; yang bergerak (awan, umbul-umbul, daun, kabut) digambar tiap saat oleh view.js.
// Koordinat meter: x 0 di tengah, y 0 = permukaan tanah, y ke atas.
const Scene = (() => {
  const { MAPS, mix, clamp } = Rules, sin = Math.sin, cos = Math.cos; let g, S, X0, X1, TOP, LOW; // batas layar dalam meter
  const seed = n => { let a = n >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const ink = (w = .055) => { g.lineWidth = Math.max(w, 1.3 / S); g.strokeStyle = INK; g.stroke(); };
  const poly = (pts, f, w = .055) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (w) ink(w); };
  const rect = (x, y, w, h, f, o = .055) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, o), oval = (x, y, a, b, f, o = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); if (o) ink(o); };
  const line = (pts, c, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const text = (s, x, y, z, f, line = 0, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, -1); g.font = `${z * 100}px "Lilita One","Arial Black",sans-serif`; g.scale(.01, .01); g.textAlign = 'center'; g.textBaseline = 'middle'; if (line) { g.lineWidth = line * 100; g.strokeStyle = INK; g.strokeText(s, 0, 0); } g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }, full = (y0, y1, f) => { g.fillStyle = f; g.fillRect(X0 - 1, y0, X1 - X0 + 2, y1 - y0); };
  const hills = (y, h, len, f, off = 0) => { g.beginPath(); g.moveTo(X0 - 1, 0); for (let x = X0 - 1; x <= X1 + 1; x += .3) g.lineTo(x, y + sin(x / len + off) * h + sin(x / len * 2.3 + off * 2) * h * .4); g.lineTo(X1 + 1, 0); g.closePath(); g.fillStyle = f; g.fill(); };
  // Tanah sampai bawah layar, dengan barang-barang yang terkubur supaya layar tegak tidak polos
  function soil(top, body, deep, stone, r, teeth = true) {
    full(LOW - 1, 0, grad(0, Math.min(-3, LOW), body, deep)); full(-.2, .02, top); if (teeth) for (let x = Math.floor(X0) - 1; x < X1 + 1; x += .62) { const h = .1 + r() * .16; poly([[x, -.16], [x + .62, -.16], [x + .31, -.2 - h]], top, 0); }
    for (let i = 0; i < 46; i++) { const x = mix(X0, X1, r()), y = -.65 - r() * Math.max(1, -LOW); oval(x, y, .06 + r() * .13, .05 + r() * .07, stone); }
    if (LOW < -4) { bone(-3.4, -2.6, .5); sandal(3.1, -3.4); text('harga diri', -.2, -5.2, .42, '#ffffff33'); bone(5.6, -5.4, -.6); }
  }
  const bone = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); for (const [c, w] of [[INK, .24], ['#f6ecd6', .15]]) { line([[-.4, 0], [.4, 0]], c, w); for (const [i, j] of [[-.45, .09], [-.45, -.09], [.45, .09], [.45, -.09]]) oval(i, j, w * .72, w * .72, c); } g.restore(); };
  const sandal = (x, y) => { oval(x, y, .5, .2, '#1f63d8', .055); line([[x + .1, y + .12], [x + .3, y], [x + .1, y - .12]], '#ffc526', .08); };
  const cloud = (x, y, s, f = '#fff', a = 1) => { g.globalAlpha = a; g.fillStyle = f; g.beginPath(); for (const [i, j, r] of [[-.9, 0, .42], [-.35, .24, .56], [.35, .16, .62], [.95, -.02, .4], [0, -.1, .55]]) { g.moveTo(x + i * s + r * s, y + j * s); g.arc(x + i * s, y + j * s, r * s, 0, 7); } g.fill(); g.globalAlpha = 1; };
  const palm = (x, h, lean) => { const top = [x + lean, h], pts = []; for (let i = 0; i <= 8; i++) pts.push([x + lean * (i / 8) ** 2, h * i / 8]); line(pts, INK, .34); line(pts, '#a8703c', .23); for (let i = 1; i < 8; i++) line([[pts[i][0] - .1, pts[i][1]], [pts[i][0] + .1, pts[i][1] + .04]], '#7d4f28', .04); for (const [a, l] of [[.25, 1.7], [.9, 1.5], [1.7, 1.45], [2.4, 1.6], [3.05, 1.7], [-.35, 1.35], [3.6, 1.3]]) { const e = [top[0] + cos(a) * l, top[1] + sin(a) * l - .55], c = [top[0] + cos(a) * l * .5, top[1] + sin(a) * l * .5 + .5]; g.beginPath(); g.moveTo(...top); g.quadraticCurveTo(...c, ...e); g.quadraticCurveTo(c[0], c[1] - .55, ...top); g.fillStyle = '#3fa04e'; g.fill(); ink(.045); } for (const d of [-.16, .1]) oval(top[0] + d, top[1] - .16, .15, .16, '#7a4a26', .045); };

  const PAINT = {
    // Pemandangan khas gambar anak SD: dua gunung, matahari di tengah
    sawah(r) {
      full(0, TOP, grad(0, Math.min(TOP, 11), '#dff5ff', '#7dcdf8')); const y = Math.min(4.3, TOP * .62);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line([[cos(a) * 1.25, y + sin(a) * 1.25], [cos(a) * 1.7, y + sin(a) * 1.7]], '#ffcf3f', .13); } oval(0, y, 1.02, 1.02, '#ffdf6b'); line([[-.42, y + .22], [-.2, y + .16]], '#b5712a', .07); line([[.42, y + .22], [.2, y + .16]], '#b5712a', .07); g.beginPath(); g.arc(.04, y - .1, .42, 3.5, 5.9); g.lineWidth = .07; g.strokeStyle = '#b5712a'; g.stroke();
      for (const [x, w, h, a, b] of [[-3.9, 4.2, 5, '#86b9a6', '#74aa95'], [3.9, 4.2, 5, '#86b9a6', '#74aa95'], [-9, 4, 3.6, '#9cc8b6', '#8cbca9'], [9, 4, 3.6, '#9cc8b6', '#8cbca9']]) { poly([[x - w, .6], [x, .6 + h], [x + w, .6]], a, 0); poly([[x, .6 + h], [x + w, .6], [x + w * .2, .6]], b, 0); poly([[x - w * .15, .6 + h * .85], [x, .6 + h], [x + w * .15, .6 + h * .85], [x + .15, .6 + h * .78], [x - .12, .6 + h * .82]], '#ffffffcc', 0); }
      for (const [x, z] of [[-2.2, 5.9], [-1.4, 6.3], [2, 6]]) if (z < TOP - .6) line([[x - .22, z + .1], [x, z], [x + .22, z + .1]], '#3d5866', .045);
      hills(1.35, .14, 2.6, '#a6d67a', 1); hills(1, .1, 1.9, '#93ca66', 2.4); full(0, .8, '#84bf58'); for (let k = 0; k < 4; k++) for (let x = X0 - 1; x < X1 + 1; x += .42) { const q = x + (k % 2) * .2, z = .12 + k * .2; line([[q, z], [q - .07, z + .17]], '#6fae48', .035); line([[q, z], [q + .07, z + .17]], '#6fae48', .035); }
      // gubuk, kerbau, orang-orangan sawah yang sudah kena panah
      const hx = 11.3; for (const d of [-.8, .8]) line([[hx + d, .5], [hx + d, 2.1]], '#8a6a44', .12); rect(hx - .95, 1.05, 1.9, .16, '#c79a62', .04); poly([[hx - 1.35, 2], [hx, 3], [hx + 1.35, 2]], '#d8b25a', .045);
      const bx = 1.75; g.globalAlpha = .9; oval(bx, 1.02, .62, .34, '#7c7f8c', .04); oval(bx - .66, 1.18, .24, .2, '#7c7f8c', .04); line([[bx - .8, 1.32], [bx - 1.02, 1.5]], '#e9e2cc', .07); line([[bx - .56, 1.36], [bx - .42, 1.56]], '#e9e2cc', .07); for (const d of [-.4, -.2, .25, .42]) line([[bx + d, .78], [bx + d, .5]], '#5f626e', .11); g.globalAlpha = 1;
      const sx = -11.3; line([[sx, .3], [sx, 2.3]], '#8a6a44', .12); line([[sx - .8, 1.7], [sx + .8, 1.7]], '#8a6a44', .1); poly([[sx - .5, 1.95], [sx + .5, 1.95], [sx + .38, 1.05], [sx - .38, 1.05]], '#e0705a', .045); oval(sx, 2.3, .3, .3, '#f1dcae', .045); poly([[sx - .5, 2.42], [sx, 2.95], [sx + .5, 2.42]], '#d8b25a', .045);
      soil('#79bf47', '#a5713f', '#6d4526', '#8a5b32', r);
    },
    gang(r) {
      full(0, TOP, grad(0, Math.min(TOP, 11), '#ffe7b8', '#ffb874', '#f08a6a')); oval(-5.4, Math.min(5.6, TOP - 2), 1, 1, '#fff1c9'); for (let i = 0; i < 9; i++) rect(X0 - .5 + i * (X1 - X0) / 8, 0, 1.4 + r() * .8, 3.1 + r() * 1.3, '#d98f78', 0);
      const wall = ['#8fc7bf', '#f3d489', '#e8a59a', '#a9c5e6', '#f3d489', '#9fcf9a']; let x = X0 - .8, i = 0;
      while (x < X1 + .5) { const w = 2.6 + r() * .9, h = 2.45 + r() * .5; rect(x, 0, w, h, wall[i % 6], .045); poly([[x - .22, h], [x + w / 2, h + .95], [x + w + .22, h]], i % 2 ? '#c8553c' : '#b5492f', .045); for (let k = 1; k < 4; k++) line([[x - .2 + k * .22, h + k * .22], [x + w + .2 - k * .22, h + k * .22]], '#00000022', .05);
        if (i % 2) { rect(x + .35, 0, .72, 1.5, '#8a5a35', .04); oval(x + .95, .75, .05, .05, '#ffc526'); } else rect(x + .3, .95, .8, .7, '#5f7f96', .04); rect(x + w - 1.15, 1.05, .78, .66, '#5f7f96', .04); line([[x + w - .76, 1.05], [x + w - .76, 1.71]], INK, .035); if (i % 3 === 1) { for (let k = 0; k < 6; k++) rect(x + w - 1.35 + k * .2, 1.76, .2, .26, k % 2 ? '#fff' : '#dc2038', .02); } x += w + .12; i++; }
      line([[X0 - 1, 4.3], [-4, 3.95], [0, 4.4], [4, 3.95], [X1 + 1, 4.3]], '#4a3a36', .035); line([[X0 - 1, 4.05], [-3, 3.75], [1, 4.15], [5, 3.7], [X1 + 1, 4.1]], '#4a3a36', .035); // kabel ruwet
      line([[-6.6, 3.15], [-1.4, 3.1]], '#fff8e6', .035); [['#fff', 0], ['#dc2038', 1], ['#1f63d8', 2], ['#ffc526', 3]].forEach(([c, k]) => { const q = -6 + k * 1.15; if (k % 2) poly([[q, 3.13], [q + .6, 3.13], [q + .52, 2.72], [q + .36, 2.86], [q + .24, 2.86], [q + .08, 2.72]], c, .035); else poly([[q, 3.13], [q + .62, 3.13], [q + .8, 2.88], [q + .6, 2.8], [q + .58, 2.35], [q + .04, 2.35], [q + .02, 2.8], [q - .18, 2.88]], c, .035); });
      full(.3, Math.min(TOP, 4.2), '#ffd9a03d'); full(0, .32, '#b9b1a4'); line([[X0 - 1, .32], [X1 + 1, .32]], INK, .045); soil('#a39d95', '#76716c', '#4b4744', '#8f8a83', r, false); for (let q = Math.floor(X0) - 1; q < X1 + 1; q += .8) line([[q, 0], [q - .16, -.19]], '#6d6862', .035);
      const W = MAPS.gang.wall; rect(-W.w, 0, W.w * 2, W.h, '#c4643f', .07); for (let k = 0; k < W.h / .262 - .6; k++) { const y = k * .262; line([[-W.w, y], [W.w, y]], '#8f4229', .035); for (const q of k % 2 ? [-.12, .22] : [-.24, .06]) line([[q, y], [q, y + .262]], '#8f4229', .035); } rect(-W.w - .09, W.h - .13, W.w * 2 + .18, .16, '#e4d7c2', .06);
      g.save(); g.translate(0, 1.32); g.rotate(-.05); rect(-.31, -.42, .62, .84, '#fff6e2', .04); g.restore(); text('DILARANG', 0, 1.6, .115, '#dc2038', 0, -.05); text('MANAH', 0, 1.43, .15, '#dc2038', 0, -.05); text('DI SINI', 0, 1.27, .115, INK, 0, -.05); text('ttd. Pak RT', 0, 1.06, .08, '#7a4a26', 0, -.05);
    },
    pantai(r) {
      full(0, TOP, grad(0, Math.min(TOP, 11), '#dff8ff', '#58c4f3')); oval(5.6, Math.min(6.1, TOP - 1.7), .95, .95, '#fff0a0'); poly([[-7.5, 1.95], [-5.6, 3.1], [-4.3, 2.5], [-2.9, 1.95]], '#8cc3a4', 0); poly([[3, 1.95], [4.4, 2.6], [6.5, 1.95]], '#9accb0', 0);
      full(.4, 2, grad(.4, 2, '#7be0e0', '#1f9fd3')); for (let i = 0; i < 26; i++) { const x = mix(X0, X1, r()), y = .6 + r() * 1.3; line([[x, y], [x + .3 + r() * .5, y]], '#ffffff88', .04); }
      const bx = -1.9; poly([[bx - .75, 1.9], [bx + .75, 1.9], [bx + .5, 1.6], [bx - .5, 1.6]], '#c4643f', .045); line([[bx, 1.9], [bx, 3.05]], INK, .06); poly([[bx + .06, 3], [bx + .8, 2.05], [bx + .06, 2.05]], '#fff', .04); poly([[bx - .06, 2.85], [bx - .55, 2.05], [bx - .06, 2.05]], '#dc2038', .04);
      full(-.1, .5, '#f6dc97'); g.beginPath(); g.moveTo(X0 - 1, .4); for (let x = X0 - 1; x <= X1 + 1; x += .2) g.lineTo(x, .5 + sin(x * 1.7) * .06); g.lineTo(X1 + 1, .3); g.lineTo(X0 - 1, .3); g.fillStyle = '#f6dc97'; g.fill(); g.beginPath(); for (let x = X0 - 1; x <= X1 + 1; x += .2) g.lineTo(x, .53 + sin(x * 1.7) * .06); g.lineWidth = .08; g.strokeStyle = '#ffffffcc'; g.stroke();
      palm(-10.9, 4.4, 1.1); palm(11, 4.1, -1); const ux = 1.7; line([[ux, .1], [ux + .25, 1.75]], '#fff8e6', .08); for (let k = 0; k < 5; k++) poly([[ux + .25, 2.05], [ux - .8 + k * .42, 1.5 - (k === 0 ? .06 : 0)], [ux - .38 + k * .42, 1.5 - (k === 4 ? .06 : 0)]], k % 2 ? '#fff' : '#dc2038', .035);
      const cx = -.95; oval(cx, .2, .2, .13, '#e8553a', .04); for (const s of [-1, 1]) { line([[cx + s * .16, .24], [cx + s * .3, .4]], '#e8553a', .05); oval(cx + s * .32, .44, .075, .075, '#e8553a', .035); oval(cx + s * .07, .37, .04, .04, '#fff', .025); }
      soil('#f4d58a', '#e4bd6c', '#b98b45', '#cfa65a', r, false);
    },
    kuburan(r) {
      full(0, TOP, grad(0, Math.min(TOP, 12), '#5a5b94', '#262b5c', '#151936')); for (let i = 0; i < 60; i++) oval(mix(X0, X1, r()), 2.5 + r() * TOP, .018 + r() * .025, .018 + r() * .025, '#ffffffbb'); const my = Math.min(5.7, TOP - 1.9); for (const [k, a] of [[1.75, '14'], [1.4, '22']]) oval(4.7, my, k, k, '#fff3c4' + a); oval(4.7, my, 1.05, 1.05, '#fff3c4'); oval(4.4, my + .25, .2, .16, '#e6d59a'); oval(5.05, my - .3, .27, .2, '#e6d59a'); oval(4.95, my + .4, .12, .1, '#e6d59a');
      hills(2, .3, 2.9, '#2b3158', .7); hills(1.25, .2, 1.8, '#252b46', 2);
      const tree = (x, k, f) => { const b = (x, y, a, l, w) => { const e = [x + cos(a) * l, y + sin(a) * l]; line([[x, y], e], '#171b30', w); if (l > .28) { b(...e, a + .45, l * .7, w * .62); b(...e, a - .5, l * .66, w * .6); } }; b(x, 0, Math.PI / 2 + f, k, .34); }; tree(-11, 1.7, -.08); tree(10.9, 1.55, .1);
      for (let x = Math.floor(X0) - 1; x < X1 + 1; x += .5) { line([[x, .1], [x, 1]], '#3d4468', .06); poly([[x - .06, .98], [x, 1.14], [x + .06, .98]], '#3d4468', 0); } line([[X0 - 1, .75], [X1 + 1, .75]], '#3d4468', .06);
      const tomb = (x, w, h, a, b, c, f = '#98a2bd') => { g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x - w, h - w); g.arc(x, h - w, w, Math.PI, 0, true); g.lineTo(x + w, 0); g.closePath(); g.fillStyle = f; g.fill(); ink(.05); [a, b, c].forEach((s, i) => { if (s) text(s, x, h - w * .75 - i * .22, i ? .15 : .17, '#2a3152'); }); poly([[x - w - .1, 0], [x + w + .1, 0], [x + w + .1, .14], [x - w - .1, .14]], '#7d87a6', .045); };
      tomb(-1.45, .5, 1.42, 'R.I.P.', 'HARGA', 'DIRI'); tomb(1.5, .52, 1.3, 'DI SINI', 'SKILL', 'LU', '#8d97b4'); tomb(-10.6, .46, 1.1, 'KROCO', '#1'); tomb(10.7, .46, 1.15, 'NYAWA', 'AFK', '', '#8d97b4');
      soil('#456b52', '#40332f', '#231b1c', '#574642', r);
    },
  };
  // Halangan di tengah. Ukurannya dari MAPS supaya gambar dan hitungan kenanya selalu cocok (tembok gang digambar di arenanya)
  const BLOCK = {
    sawah({ w, h }) { g.beginPath(); g.moveTo(-w - .08, 0); g.lineTo(-w, h - .55); g.quadraticCurveTo(-w * .8, h - .05, 0, h); g.quadraticCurveTo(w * .8, h - .05, w, h - .55); g.lineTo(w + .08, 0); g.closePath(); g.fillStyle = '#e9b949'; g.fill(); ink(.07); for (let k = 0; k < 15; k++) { const y = .12 + k * (h - .55) / 15, x = (k * 7 % 5 - 2) * w * .34; line([[x - .12, y], [x + .03, y + .17]], k % 2 ? '#c98f27' : '#f8dc86', .045); } for (const y of [h * .34, h * .68]) { line([[-w - .03, y], [w + .03, y]], INK, .13); line([[-w - .03, y], [w + .03, y]], '#a5532f', .065); } },
    pantai({ w, h }) { const n = 4, q = h / n; for (let k = 0; k < n; k++) { const y = k * q; rect(-w, y, w * 2, q, k % 2 ? '#c98a4b' : '#dba062', .06); line([[-w + .08, y + .09], [w - .08, y + q - .09]], '#8f5a2c', .05); rect(-w + .07, y + q * .32, w * 2 - .14, q * .36, '#f3d9ae', .035); text(['KELAPA', 'IKAN', 'SKILL', 'ANGIN'][k], 0, y + q / 2, .155, '#7a3f1a'); } },
    kuburan({ w, h }) { rect(-w - .14, 0, w * 2 + .28, .18, '#6f7898', .055); g.beginPath(); g.moveTo(-w, .18); g.lineTo(-w, h - w); g.arc(0, h - w, w, Math.PI, 0, true); g.lineTo(w, .18); g.closePath(); g.fillStyle = '#8791ae'; g.fill(); ink(.07); line([[-w * .5, h * .3], [-w * .15, h * .22], [-w * .3, h * .13]], '#5b6484', .05); ['R.I.P.', 'AIM', 'LU'].forEach((s, i) => text(s, 0, h - w * .95 - i * .34, i ? .3 : .22, '#2a3152')); },
  };
  // box = { S (piksel per meter), x0, x1, top, low } batas layar dalam meter
  function paint(ctx, map, box) { g = ctx; S = box.S; X0 = box.x0; X1 = box.x1; TOP = box.top; LOW = box.low; g.lineJoin = g.lineCap = 'round'; PAINT[map](seed(77)); fence(-1); fence(1); if (BLOCK[map]) BLOCK[map](MAPS[map].wall); }
  // Pagar bambu di belakang tiap pemain, tempat yang kena panah memantul
  function fence(s) { const x = s * (-Rules.LO + .42); for (const y of [.42, .95]) { line([[x - s * .1, y], [x + s * 2, y]], INK, .17); line([[x - s * .1, y], [x + s * 2, y]], '#d9b56a', .09); } for (let k = 0; k < 5; k++) rect(x + s * k * .36 - .075, 0, .15, 1.32 + k % 2 * .1, k % 2 ? '#c99a45' : '#e6c67c', .055); }

  // ---------- yang bergerak ----------
  const SKY = { sawah: ['#ffffff', .95], gang: ['#fff0dc', .75], pantai: ['#ffffff', .95], kuburan: ['#8e93c4', .35] }, BITS = { sawah: ['#7fae3d', '#c9a43a'], gang: ['#d9d3c8', '#b9803f'], pantai: ['#fff1c4', '#ffffff'], kuburan: ['#8b7f9e', '#5d6a86'] };
  // drift = jumlah pergeseran angin sejauh ini (meter), w = angin sekarang menurut layar ini (positif ke kanan)
  function clouds(ctx, map, box, drift) { g = ctx; const [f, a] = SKY[map], W = box.x1 - box.x0 + 6; for (let i = 0; i < 4; i++) { const x = ((i * W / 4 + drift * (.1 + i * .035)) % W + W) % W + box.x0 - 3, y = Math.min(box.top - 1, 5.4 + (i * 37 % 5) * .62); if (y > 3.6) cloud(x, y, .62 + (i % 3) * .17, f, a * (.7 + i % 2 * .3)); } }
  // Umbul-umbul: makin kencang anginnya, makin mendatar kainnya. Ini petunjuk angin untuk semua pemain
  function flag(ctx, map, w, t) {
    g = ctx; const base = MAPS[map].wall.h, H = 4.75, s = Math.sign(w) || 1, k = Math.min(1.42, Math.abs(w) * .72); line([[0, base], [0, H]], INK, .15); line([[0, base], [0, H]], '#e8d7a8', .07); oval(0, H + .06, .1, .1, '#ffc526', .045);
    const n = 9, L = .2, A = [[0, H - .12]], B = []; let x = 0, y = H - .12; for (let i = 0; i < n; i++) { const a = k * (.55 + .45 * i / n) + sin(t * (4 + Math.abs(w) * 1.5) - i * .8) * (.08 + Math.min(.2, Math.abs(w) * .04)) * (i / n + .2); x += sin(a) * L * s; y -= cos(a) * L; A.push([x, y]); }
    A.forEach(([x, y], i) => { const p = A[Math.max(0, i - 1)], q = A[Math.min(n, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, h = .2 * (1 - i / n * .55); B.push([[x - (q[1] - p[1]) / d * h, y + (q[0] - p[0]) / d * h], [x + (q[1] - p[1]) / d * h, y - (q[0] - p[0]) / d * h]]); });
    poly([...B.map(b => b[0]), ...B.map(b => b[1]).reverse()], '#dc2038', .055); for (let i = 1; i < n; i += 2) poly([B[i][0], B[i + 1][0], B[i + 1][1], B[i][1]], '#fff6e2', 0);
  }
  // Daun, pasir, dan kantong kresek yang ikut angin
  function bits(ctx, map, box, drift, t) {
    g = ctx; const W = box.x1 - box.x0 + 2, col = BITS[map]; for (let i = 0; i < 13; i++) { const far = .55 + (i * 7 % 10) / 14, x = ((i * 3.7 + drift * far * 1.5) % W + W) % W + box.x0 - 1, y = .35 + (i * 1.37 % 4.6) + sin(t * 1.3 + i * 2) * .25; g.save(); g.translate(x, y); g.rotate(sin(t * 2 + i) * 1.2 + drift * .4); if (map === 'gang' && i === 4) { g.scale(.9, .9); poly([[-.16, -.2], [.16, -.2], [.2, .12], [.1, .12], [.08, .24], [.02, .13], [-.04, .13], [-.08, .24], [-.12, .12], [-.2, .12]], '#ffffffdd', .035); } else { g.globalAlpha = .75; g.beginPath(); g.ellipse(0, 0, map === 'pantai' ? .05 : .1, map === 'pantai' ? .03 : .045, 0, 0, 7); g.fillStyle = col[i % 2]; g.fill(); } g.restore(); }
  }
  // Kabut: gumpalan lembut yang digambar sekali lalu dipakai berulang
  let puff = null; function fog(ctx, box, k, t) {
    if (k <= 0) return; if (!puff) { puff = document.createElement('canvas'); puff.width = puff.height = 128; const c = puff.getContext('2d'), q = c.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(196,204,226,.95)'); q.addColorStop(.55, 'rgba(188,197,222,.6)'); q.addColorStop(1, 'rgba(188,197,222,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }
    const W = box.x1 - box.x0 + 8; for (let i = 0; i < 16; i++) { const z = 3.2 + i % 3, x = ((i * W / 16 + t * (.35 + i % 4 * .16)) % W + W) % W + box.x0 - 4, y = .35 + (i * 1.7 % 2.6); ctx.globalAlpha = k * .62; ctx.drawImage(puff, x - z, y - z * .62, z * 2, z * 1.24); } ctx.globalAlpha = 1;
  }
  return { paint, clouds, flag, bits, fog, cloud: (ctx, ...a) => { g = ctx; cloud(...a); }, text: (ctx, ...a) => { g = ctx; text(...a); }, clamp };
})();
