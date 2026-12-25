// Pemandangan dan adegan: langit yang makin magrib, kampung, dua pemain di atas dak, layangan, benang, burung, dan layangan yang lepas.
// Satuan: tanah ada di y = 1000, atas layar di y = -ATAS, lebar = W. MUNDUR = seberapa jauh kameranya (1 = dekat). Indeks 0 = aku (kiri), 1 = lawan (kanan). File ini hanya memainkan hasil dari Aturan, tidak menghitung apa pun yang memengaruhi skor.
const Langit = (() => {
  const INK = Kulit.INK, PI2 = Math.PI * 2, jepit = (v, a, b) => Math.max(a, Math.min(b, v)), acak = (a, b) => a + Math.random() * (b - a), P = d => new Path2D(d), halus = u => (u = jepit(u, 0, 1), u * u * (3 - 2 * u));
  let cv, g, k = 1, W = 1800, dpr = 1, latar = null, latarP = -1, jam = 0, magrib = 0, magribTuju = 0, angin = 0, anginTuju = 0, goyang = 0, mode = 'menu', kotor = true, batasDpr = 2;
  const H = 1000, MUNDUR = 1.200, ATAS = H * (MUNDUR - 1), DAK = 770, TINGGI = [545, 385, 215], BERDIRI = .265, TERBANG = .37;
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), campur = (a, b, p) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join()})`; };
  const tiga = (a, b, c, p) => p < .5 ? campur(a, b, p * 2) : campur(b, c, p * 2 - 1);

  const pem = [0, 1].map(i => ({ i, muka: 'kasual', kulit: 'klasik', benang: 'putih', raut: 'biasa', benjol: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, skala: 1, tx: 0, ty: 0, h: 1, sisa: 100, tegang: .4, mode: 'terbang', ekor: [], tarik: 0, loncat: 0, putusT: 0, tampil: true }));
  const bit = [], angka = [], garisAngin = [], awan = []; let burung = null, naskah = [], jamNaskah = 0, jalur = null, gesek = null, kilat = 0, efekAcara = null;

  // ---------- gambar dasar ----------
  const isi = (c, j, warna, w = 5) => { c.fillStyle = warna; c.fill(j); if (w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(j); } };
  const kotak = (c, x, y, w, h, warna, t = 5, r = 0) => { const j = new Path2D(); if (r && j.roundRect) j.roundRect(x, y, w, h, r); else j.rect(x, y, w, h); isi(c, j, warna, t); };
  const lingkar = (c, x, y, r, warna, w = 5) => { c.beginPath(); c.arc(x, y, r, 0, PI2); c.fillStyle = warna; c.fill(); if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); } };
  const gradasi = (c, x0, y0, x1, y1, ...w) => { const l = c.createLinearGradient(x0, y0, x1, y1); w.forEach((q, i) => l.addColorStop(i / (w.length - 1), q)); return l; };

  function pohon(c, x, y, r, a, b) { // mahkota pohon dari beberapa gumpalan, bayangan di bawah dan kilap di atas
    const G = [[-.62, .18, .5], [.62, .16, .52], [-.32, -.3, .56], [.34, -.32, .54], [0, .1, .72]], j = new Path2D(); for (const [u, v, s] of G) { j.moveTo(x + u * r + s * r, y + v * r); j.arc(x + u * r, y + v * r, s * r, 0, PI2); }
    c.lineWidth = 11; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(j); c.fillStyle = b; c.fill(j); c.save(); c.clip(j); c.fillStyle = a; for (const [u, v, s] of G) { c.beginPath(); c.arc(x + u * r - r * .07, y + v * r - r * .13, s * r * .92, 0, PI2); c.fill(); } c.fillStyle = '#ffffff3a'; for (const [u, v, s] of G) { c.beginPath(); c.ellipse(x + u * r - s * r * .3, y + v * r - s * r * .5, s * r * .34, s * r * .2, -.5, 0, PI2); c.fill(); }
    c.strokeStyle = b; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const u = Math.sin(i * 2.4) * .8 * r, v = Math.cos(i * 3.7) * .5 * r; c.beginPath(); c.moveTo(x + u - 9, y + v); c.quadraticCurveTo(x + u, y + v + 9, x + u + 9, y + v); c.stroke(); } c.restore();
  }
  function kelapa(c, x, y, t, miring) { c.lineCap = 'round'; for (const [w, q] of [[17, INK], [9, '#9a6a3c']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + miring * .2, y - t * .6, x + miring, y - t); c.stroke(); } for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6, X = x + miring + Math.cos(a) * 86, Y = y - t + Math.sin(a) * 54 + 34; for (const [w, q] of [[17, INK], [9, i % 2 ? '#3f9a45' : '#57b84d']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(x + miring, y - t); c.quadraticCurveTo(x + miring + Math.cos(a) * 46, y - t + Math.sin(a) * 74 - 12, X, Y); c.stroke(); } } for (const q of [-9, 9]) lingkar(c, x + miring + q, y - t + 9, 9, '#c98a3c', 4); }
  function genteng(c, x, y, w, t, warna, gelap, over = 24) { // atap limasan: baris genteng bergelombang
    const j = P(`M${x - over} ${y}L${x + w * .16} ${y - t}H${x + w * .84}L${x + w + over} ${y}z`); isi(c, j, warna, 0); c.save(); c.clip(j); c.strokeStyle = gelap; c.lineWidth = 4; for (let b = 0, q = y; q > y - t; q -= 19, b++) { c.beginPath(); for (let u = x - over - (b % 2) * 13; u < x + w + over; u += 26) { c.moveTo(u, q - 6); c.quadraticCurveTo(u + 13, q + 5, u + 26, q - 6); } c.stroke(); } c.fillStyle = gradasi(c, 0, y - t, 0, y, '#ffffff4d', '#ffffff00', '#00000030'); c.fillRect(x - 60, y - t, w + 120, t); c.restore(); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(j); kotak(c, x + w * .15, y - t - 6, w * .7, 12, gelap, 5, 6);
  }
  function rumah(c, x, y, w, t, tembok, atap, gelap, nyala) { kotak(c, x, y - t, w, t + 200, tembok); c.fillStyle = '#00000018'; c.fillRect(x + w * .72, y - t + 3, w * .28 - 3, t + 200); const jen = (u, s) => { kotak(c, u, y - t * .72, s, s * 1.05, nyala ? '#ffd95c' : '#7fc6dd', 5, 4); c.lineWidth = 4; c.beginPath(); c.moveTo(u + s / 2, y - t * .72); c.lineTo(u + s / 2, y - t * .72 + s * 1.05); c.stroke(); if (!nyala) { c.fillStyle = '#ffffff70'; c.fill(P(`M${u + 5} ${y - t * .72 + 5}h${s * .26}l-${s * .26} ${s * .4}z`)); } }; jen(x + w * .14, w * .2); jen(x + w * .6, w * .2); genteng(c, x, y - t, w, t * .78, atap, gelap); }

  function lukisLatar(p) {
    const c = latar.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, latar.width, latar.height); c.setTransform(k, 0, 0, k, 0, ATAS * k); const malam = p > .62, lapis = (warna, f) => { const t = document.createElement('canvas'); t.width = latar.width; t.height = latar.height; const q = t.getContext('2d'); q.setTransform(k, 0, 0, k, 0, ATAS * k); f(q); if (warna) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = warna; q.fillRect(0, 0, t.width, t.height); } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); c.setTransform(k, 0, 0, k, 0, ATAS * k); };
    const ungu = a => `rgba(${p < .5 ? '190,90,60' : '52,24,88'},${a * (p < .5 ? p * .7 : p)})`;
    // Jauh: bukit, kubah, menara listrik, deretan atap
    const jauh1 = tiga('#9ed3dd', '#e59a7c', '#6b3f7d', p), jauh2 = tiga('#7dbfae', '#c97a6a', '#53306d', p), jauh3 = tiga('#5fa58e', '#a35f61', '#3f255c', p);
    c.fillStyle = jauh1; c.beginPath(); c.moveTo(0, 760); for (let x = 0; x <= W + 60; x += 60) c.lineTo(x, 640 - Math.sin(x * .0031 + .8) * 70 - Math.sin(x * .0107) * 18); c.lineTo(W, 1000); c.lineTo(0, 1000); c.fill();
    c.fillStyle = jauh2; c.beginPath(); c.moveTo(0, 800); for (let x = 0; x <= W + 60; x += 50) c.lineTo(x, 716 - Math.sin(x * .0044 + 2.600) * 34 - Math.sin(x * .017) * 9); c.lineTo(W, 1000); c.lineTo(0, 1000); c.fill();
    c.strokeStyle = jauh2; c.lineCap = 'round'; for (const x of [W * .1, W * .87]) { c.lineWidth = 5; c.beginPath(); c.moveTo(x - 30, 720); c.lineTo(x, 500); c.lineTo(x + 30, 720); c.moveTo(x - 40, 560); c.lineTo(x + 40, 560); c.moveTo(x - 50, 596); c.lineTo(x + 50, 596); c.moveTo(x - 24, 680); c.lineTo(x + 14, 620); c.moveTo(x + 24, 680); c.lineTo(x - 14, 620); c.stroke(); } c.lineWidth = 2.5; c.beginPath(); c.moveTo(W * .1 + 50, 598); c.quadraticCurveTo(W * .48, 700, W * .87 - 50, 598); c.moveTo(W * .1 - 50, 598); c.lineTo(-20, 640); c.moveTo(W * .87 + 50, 598); c.lineTo(W + 20, 640); c.stroke();
    c.fillStyle = jauh3; const mx = W * .655; c.fillRect(mx - 60, 690, 120, 110); c.beginPath(); c.arc(mx, 690, 46, Math.PI, 0); c.fill(); c.fillRect(mx - 3, 620, 6, 30); c.beginPath(); c.arc(mx, 618, 9, .6, 5.200); c.fill(); c.fillRect(mx + 84, 590, 22, 200); c.beginPath(); c.moveTo(mx + 78, 592); c.lineTo(mx + 95, 552); c.lineTo(mx + 112, 592); c.fill(); c.fillRect(mx + 76, 640, 38, 9);
    for (let x = -40, i = 0; x < W + 60; i++) { const w = 90 + (i * 37 % 60), t = 40 + (i * 53 % 44); c.fillRect(x, 790 - t, w, 220); c.beginPath(); c.moveTo(x - 12, 791 - t); c.lineTo(x + w / 2, 748 - t); c.lineTo(x + w + 12, 791 - t); c.fill(); if (malam) { c.fillStyle = '#ffd95c'; c.fillRect(x + w * .3, 802 - t, 14, 15); c.fillStyle = jauh3; } x += w + 14; }
    // Tengah: rumah berwarna, kelapa, tandon
    lapis(ungu(.5), q => {
      kelapa(q, W * .225, 900, 290, -36); kelapa(q, W * .795, 900, 330, 44); kelapa(q, W * .985, 900, 260, -20);
      const R = [[-.02, 200, 96, '#f4d9a8', '#c5533a', '#93331f'], [.115, 176, 80, '#a9dcc9', '#b86a3a', '#874524'], [.375, 168, 74, '#ffd3c2', '#c5533a', '#93331f'], [.545, 172, 78, '#f7e6a6', '#7a8fae', '#566a88'], [.83, 190, 92, '#bcd9f2', '#c5533a', '#93331f'], [.95, 170, 84, '#f4d9a8', '#8b5fa8', '#66417f']]; for (const [u, w, t, a, b, d] of R) rumah(q, W * u, 900, w, t, a, b, d, malam);
    });
    // Depan: tiang listrik, pohon mangga di tengah, dan dak tempat pemain berdiri
    lapis(ungu(.36), q => {
      const cx = W / 2; for (const [w, a] of [[46, INK], [34, '#8a5a34']]) { q.lineWidth = w; q.lineCap = 'round'; q.strokeStyle = a; q.beginPath(); q.moveTo(cx, 1020); q.lineTo(cx - 4, 820); q.moveTo(cx, 900); q.lineTo(cx + 62, 838); q.moveTo(cx, 910); q.lineTo(cx - 66, 846); q.stroke(); }
      pohon(q, cx, 812, 128, '#5cb84a', '#2f7d3a'); for (const [u, v] of [[-84, 846], [-34, 792], [38, 836], [92, 800], [4, 742]]) { q.lineWidth = 3; q.strokeStyle = INK; q.beginPath(); q.moveTo(cx + u, v - 24); q.lineTo(cx + u, v - 10); q.stroke(); q.beginPath(); q.ellipse(cx + u, v, 12, 16, .3, 0, PI2); q.fillStyle = '#ffc12e'; q.fill(); q.lineWidth = 4; q.stroke(); }
      for (const s of [0, 1]) dak(q, s, malam);
      const l = q.createLinearGradient(0, 860, 0, 1000); l.addColorStop(0, '#1a0d2600'); l.addColorStop(1, '#1a0d26b0'); q.fillStyle = l; q.fillRect(0, 860, W, 140);
    });
    latarP = p;
  }
  // Rumah setengah jadi: dak cor dengan besi yang dibiarkan mencuat dan botol bekas di ujungnya
  const dakX = s => W * (s ? 1 - BERDIRI : BERDIRI);
  function dak(q, s, malam) {
    const x = dakX(s), a = s ? -1 : 1, w = 330, l = s ? x - 105 : x - w + 105; kotak(q, l + 14, DAK + 26, w - 28, 260, s ? '#f3a7b9' : '#7fd3c4', 6); q.fillStyle = '#ffffff30'; q.fillRect(l + 18, DAK + 30, w - 36, 12); q.fillStyle = '#00000022'; q.fillRect(l + 17, DAK + 42, w - 34, 14);
    q.fillStyle = '#c96b4a'; for (const [u, v] of [[34, 90], [70, 90], [52, 108], [250, 150], [230, 168]]) { q.fillRect(l + u, DAK + v, 32, 14); q.lineWidth = 3; q.strokeStyle = INK; q.strokeRect(l + u, DAK + v, 32, 14); } const jx = s ? l + 60 : l + w - 118; kotak(q, jx, DAK + 78, 58, 66, malam ? '#ffd95c' : '#8fd6ea', 6, 5); q.lineWidth = 5; q.beginPath(); q.moveTo(jx + 29, DAK + 78); q.lineTo(jx + 29, DAK + 144); q.moveTo(jx, DAK + 108); q.lineTo(jx + 58, DAK + 108); q.stroke();
    const besi = s ? [l + w - 26, l + w - 60, l + w - 92] : [l + 26, l + 60, l + 92]; besi.forEach((u, i) => { for (const [t, c] of [[9, INK], [4, '#b5683c']]) { q.lineWidth = t; q.strokeStyle = c; q.lineCap = 'round'; q.beginPath(); q.moveTo(u, DAK + 4); q.lineTo(u + a * (i - 1) * 5, DAK - 74 - i * 9); q.stroke(); } const v = u + a * (i - 1) * 5; if (i !== 1) { kotak(q, v - 11, DAK - 106 - i * 9, 22, 40, i ? '#7fd08a' : '#a9dcf5', 4, 7); kotak(q, v - 6, DAK - 68 - i * 9, 12, 9, i ? '#7fd08a' : '#a9dcf5', 3.500, 2); q.fillStyle = '#ffffff90'; q.fillRect(v - 7, DAK - 101 - i * 9, 4, 24); } });
    kotak(q, l, DAK, w, 30, '#c9c6bd', 6, 4); q.fillStyle = '#ffffff70'; q.fillRect(l + 5, DAK + 4, w - 10, 6); q.fillStyle = '#8f8b80'; for (const [u, v] of [[60, 18], [120, 15], [200, 20], [262, 16]]) q.fillRect(l + u, DAK + v, 16, 4);
  }

  // ---------- ukuran ----------
  function ukur() {
    dpr = Math.min(devicePixelRatio || 1, batasDpr); const w = innerWidth, h = innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; k = cv.height / (H * MUNDUR); W = cv.width / k; latar = document.createElement('canvas'); latar.width = cv.width; latar.height = cv.height; latarP = -1;
    awan.length = 0; for (let i = 0; i < 6; i++) awan.push({ x: (i + .4) / 6 * (W + 400) - 200, y: [-40, 190, 60, 290, -70, 130][i], s: [1.150, .8, 1, .66, .9, 1.200][i], l: .5 + i % 3 * .25, j: i % 3 }); for (const p of pem) { const [x, y] = rumahnya(p); if (p.mode === 'terbang') { p.x = x; p.y = y; p.vx = p.vy = 0; } p.ekor = []; }
  }
  const rumahnya = p => [W * (p.i ? 1 - TERBANG : TERBANG) + angin * 26, TINGGI[p.h]];
  const tangan = p => { const s = p.i ? -1 : 1, x = dakX(p.i); return [x + s * (72 - p.tarik * 30), DAK - 128 - p.loncat * 46 + p.tarik * 20]; };

  // ---------- layangan ----------
  const AWAN = [[[-90, 8, 46], [-34, -22, 58], [34, -12, 52], [88, 12, 40]], [[-70, 6, 40], [-14, -20, 50], [48, 4, 44]], [[-104, 10, 38], [-56, -14, 48], [8, -30, 60], [70, -8, 48], [112, 12, 34]]];
  function lukisAwan(a, p) { const j = new Path2D(); for (const [x, y, r] of AWAN[a.j]) { j.moveTo(x + r, y); j.arc(x, y, r, 0, PI2); } const x0 = AWAN[a.j][0][0], n = AWAN[a.j].at(-1); j.rect(x0, 0, n[0] - x0, 48); g.save(); g.translate(a.x, a.y); g.scale(a.s, a.s); g.beginPath(); g.rect(-190, -130, 380, 178); g.clip(); g.fillStyle = tiga('#cfe9f7', '#f0a08c', '#5a3a78', p); g.fill(j); g.save(); g.clip(j); g.translate(-7, -15); g.fillStyle = tiga('#ffffff', '#ffe0c4', '#9a6a9f', p); g.fill(j); g.restore(); g.restore(); }
  // Benang = lengkung dari tangan ke layangan. Makin kencang makin lurus
  function lengkung(p) { const [x0, y0] = tangan(p), x1 = p.x, y1 = p.y + 4, kendur = (1 - p.tegang) * 120 + 8, mx = (x0 + x1) / 2 + angin * (1 - p.tegang) * 46, my = (y0 + y1) / 2 + kendur + Math.sin(jam * (4 + p.tegang * 22) + p.i) * (3 + (1 - p.tegang) * 6); return [x0, y0, mx, my, x1, y1]; }
  const titik = (q, u) => { const v = 1 - u; return [v * v * q[0] + 2 * u * v * q[2] + u * u * q[4], v * v * q[1] + 2 * u * v * q[3] + u * u * q[5]]; };
  function lukisBenang(p, q, ujung = 1) {
    const B = Kulit.benang(p.benang).warna, bahaya = p.sisa <= 25, n = 22, titikan = []; for (let i = 0; i <= n; i++) titikan.push(titik(q, i / n * ujung)); const gambar = () => { g.beginPath(); titikan.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }; g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 8; g.strokeStyle = '#2a1610c0'; gambar(); g.lineWidth = 4.2;
    if (bahaya && Math.sin(jam * 16) > 0) { g.strokeStyle = '#ff4a3a'; gambar(); } else if (B.length === 1) { g.strokeStyle = B[0]; gambar(); } else for (let i = 0; i < n; i++) { g.strokeStyle = B[Math.floor(i + jam * 9) % B.length]; g.beginPath(); g.moveTo(...titikan[i]); g.lineTo(...titikan[i + 1]); g.stroke(); }
    // Serabut di benang yang sudah aus
    if (p.sisa < 75) { const banyak = Math.round((75 - p.sisa) / 6); g.lineWidth = 2.6; g.strokeStyle = bahaya ? '#ffb0a0' : '#fff'; for (let i = 0; i < banyak; i++) { const [x, y] = titik(q, (.16 + i * .618 % .74) * ujung), a = i * 2.4 + Math.sin(jam * 7 + i) * .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 13); g.stroke(); } }
  }
  function lukisEkor(p) {
    const K = Kulit.cari(p.kulit), E = p.ekor; if (!E.length) return;
    g.lineCap = 'round'; for (const [w, tinta] of [[15, 1], [8, 0]]) for (let i = 0; i < E.length - 1; i++) { g.lineWidth = (w - i * (tinta ? .85 : .6)) * p.skala; g.strokeStyle = tinta ? INK : K.ekor[i % 2]; g.beginPath(); g.moveTo(E[i].x, E[i].y); g.lineTo(E[i + 1].x, E[i + 1].y); g.stroke(); }
    const e = E.at(-1), d = E.at(-2), a = Math.atan2(e.y - d.y, e.x - d.x); g.save(); g.translate(e.x, e.y); g.rotate(a); g.scale(p.skala, p.skala); isi(g, P('M0 0C6-14 20-16 24-12 20-2 8 2 0 0zM0 0C6 14 20 16 24 12 20 2 8-2 0 0z'), K.ekor[1], 3.500); g.restore();
  }
  function lukisLayangan(p) { const s = 172 * p.skala, z = Kulit.sprite(p.kulit, 256); if (p.kulit === 'api') { const l = g.createRadialGradient(p.x, p.y, 10, p.x, p.y, 110); l.addColorStop(0, `rgba(255,190,60,${.42 + Math.sin(jam * 13) * .1})`); l.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = l; g.fillRect(p.x - 110, p.y - 110, 220, 220); } g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.drawImage(z, -s / 2, -s / 2, s, s); g.restore(); }

  // ---------- pemain ----------
  const BAJU = { kasual: ['#ff6f91', '#3b6fd1'], jelajah: ['#fff3d6', '#a34a28'], hansip: ['#4f7a3a', '#3d5f2e'], bapak: ['#fdfdfd', '#8c2f4b', 1], ninja: ['#3a3a50', '#23232e'], pocong: ['#efeee4', '#efeee4', 2], badut: ['#ffd23c', '#2f7de0'] }, kepala = {};
  function ambilKepala(id, raut, b) { const q = id + raut + b; if (!kepala[q]) { const i = kepala[q] = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(Muka.kepala(id, raut, b)); } return kepala[q]; }
  let kepalaAkhir = [null, null]; const SK = 1.240;
  function lukisPemain(p) {
    const s = p.i ? -1 : 1, A = Muka.daftar.find(a => a.id === p.muka) || Muka.daftar[0], [atas, bawah, jenis] = BAJU[A.id], [hx, hy] = tangan(p), napas = Math.sin(jam * 2.600 + p.i * 2) * 2; g.save(); g.fillStyle = '#00000038'; g.beginPath(); g.ellipse(dakX(p.i), DAK + 8, 50 - p.loncat * 14, 9, 0, 0, PI2); g.fill();
    g.translate(dakX(p.i), DAK + 2 - p.loncat * 46); g.scale(s * SK, SK); const mir = -.05 - p.tarik * .3, ux = (hx - dakX(p.i)) * s / SK, uy = (hy - DAK - 2 + p.loncat * 46) / SK, hxl = ux * Math.cos(mir) + uy * Math.sin(mir), hyl = -ux * Math.sin(mir) + uy * Math.cos(mir); g.rotate(mir); const tarik = (w, c, d) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d)); };
    const lengan = (bx, by, ex, ey, t) => { const d = `M${bx} ${by}Q${(bx + ex) / 2 + 4} ${Math.max(by, ey) + 16} ${ex} ${ey}`; tarik(24, INK, d); tarik(14, t, d); };
    if (jenis === 2) isi(g, P('M-30-6C-38-50-34-108 0-108S38-50 30-6C20 4-20 4-30-6z'), atas, 6);
    else {
      const buka = p.tarik * 10; if (jenis) isi(g, P(`M-26-50H26L${30 + buka}-6H${-30 - buka}z`), bawah, 6); else { for (const u of [-1, 1]) { const d = `M${u * 11}-44L${u * (15 + buka)}-6`; tarik(27, INK, d); tarik(16, A.skin, d); tarik(27, INK, `M${u * 11}-46L${u * (13 + buka * .4)}-28`); tarik(18, bawah, `M${u * 11}-46L${u * (13 + buka * .4)}-28`); } }
      for (const u of [-1, 1]) { g.beginPath(); g.ellipse(u * (17 + buka) + 5, -3, 17, 8.500, 0, 0, PI2); g.fillStyle = A.shoe; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
      isi(g, P('M-27-46C-31-78-28-104 0-104S31-78 27-46C14-40-14-40-27-46z'), atas, 6); g.fillStyle = '#ffffff40'; g.beginPath(); g.ellipse(-13, -80, 7, 16, .2, 0, PI2); g.fill(); if (jenis) { g.lineWidth = 5; g.strokeStyle = '#5f1c31'; g.stroke(P('M-18-40l-4 30M4-40v32')); }
    }
    const i = ambilKepala(p.muka, p.raut, p.benjol), lama = i.complete && i.naturalWidth ? i : kepalaAkhir[p.i]; if (i.complete && i.naturalWidth) kepalaAkhir[p.i] = i; if (lama) { g.save(); g.translate(2, -138 + napas); g.rotate(-.1 - p.tarik * .12); g.scale(s, 1); g.drawImage(lama, -60, -62, 120, 120); g.restore(); }
    // Gulungan kaleng di tangan
    lengan(-18, -88, hxl - 16, hyl + 10, jenis === 2 ? atas : atas); lengan(20, -88, hxl + 6, hyl + 12, atas); lingkar(g, hxl + 8, hyl + 14, 9, A.skin, 4.500); lingkar(g, hxl - 17, hyl + 12, 9, A.skin, 4.500); g.save(); g.translate(hxl - 4, hyl + 6); g.rotate(-.35); kotak(g, -15, -17, 30, 34, '#e8413b', 5, 5); g.fillStyle = Kulit.benang(p.benang).warna[0]; g.fillRect(-12, -8, 24, 16); g.fillStyle = '#ffffff80'; g.fillRect(-10, -14, 5, 28); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(P('M-13-9h26M-13-2h26M-13 5h26M-13 10h26')); g.restore(); g.restore();
  }

  // ---------- burung dan pohon ----------
  function lukisBurung() { const b = burung; if (!b) return; const f = Math.sin(jam * 24) * 26; g.save(); g.translate(b.x, b.y); g.scale(b.vx < 0 ? -1.250 : 1.250, 1.250); isi(g, P(`M-6-6C-22 ${-22 - f}-46 ${-26 - f}-60 ${-14 - f}-44 ${-10 - f * .6}-34 0-14 8z`), '#2f2b3d'); isi(g, P('M-34 4-66 0-58 12-68 20-36 18z'), '#2f2b3d'); g.beginPath(); g.ellipse(0, 6, 40, 24, 0, 0, PI2); g.fillStyle = '#474058'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); lingkar(g, 34, -6, 20, '#474058'); isi(g, P('M50-12 78 -2 50 6z'), '#ffb52e', 4.500); lingkar(g, 38, -11, 7.500, '#fff', 3); lingkar(g, 40, -10, 3.200, INK, 0); g.lineWidth = 5; g.beginPath(); g.moveTo(29, -22); g.lineTo(46, -16); g.stroke(); isi(g, P(`M4 0C-4 ${-26 - f * 1.300} 16 ${-44 - f * 1.300} 30 ${-46 - f * 1.300} 26 ${-26 - f} 26-6 18 6z`), '#5b5270'); g.restore(); }

  // ---------- serpihan ----------
  function serpih(x, y, n, jenis) { for (let i = 0; i < n; i++) { const a = acak(0, PI2), v = acak(60, jenis === 'api' ? 620 : 300); if (bit.length > 220) bit.shift(); bit.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (jenis === 'daun' ? 120 : 60), r: acak(0, PI2), vr: acak(-8, 8), t: 0, u: jenis === 'api' ? acak(.18, .5) : acak(.9, 1.800), jenis, c: jenis === 'api' ? ['#fff7c2', '#ffd23f', '#ff8a2b'][i % 3] : jenis === 'daun' ? ['#5cb84a', '#3f9a45', '#ffc12e'][i % 3] : jenis === 'pesta' ? ['#ff5a5f', '#ffd23f', '#5ab8ff', '#6fe06a', '#ff8fd0'][i % 5] : ['#5b5270', '#474058', '#8a80a3'][i % 3], s: acak(.6, 1.300) }); } }
  function tulisAngka(x, y, t, c = '#ff5a4a', s = 58) { for (const a of angka) if (a.x === x) a.y -= 62; angka.push({ x, y, t, c, s, u: 0 }); }

  // ---------- naskah adegan ----------
  const nanti = (t, f) => { naskah.push([t, f]); naskah.sort((a, b) => a[0] - b[0]); };
  function putus(p, sendiri) { p.mode = 'lepas'; p.putusT = 0; p.sisaBenang = lengkung(p); p.vx = angin * 90 + (p.i ? 1 : -1) * (sendiri ? 260 : 200) + acak(-40, 40); p.vy = -430; p.vr = acak(3, 5) * (Math.random() < .5 ? -1 : 1); p.tegang = 0; p.sisa = 0; p.raut = 'nangis'; p.tarik = 0; const [x, y] = titik(p.sisaBenang, .55); serpih(x, y, 16, 'api'); goyang = 1; kilat = .5; }

  // Mainkan satu ronde. o: { info, sebelum, sesudah, unggul, sinyal(nama, data), nyasar: [n0, n1] }
  function main(o) {
    const { info, sesudah } = o, sinyal = o.sinyal || (() => {}); mode = 'adegan'; naskah = []; jamNaskah = 0; gesek = null; const acara = info.acara, T = 1.250; for (const p of pem) p.h0 = p.h;
    const titikTemu = [W * .5, 410], C = titikTemu;
    jalur = (i, t) => { // tempat yang dituju layangan i pada detik t
      const p = pem[i], s = i ? -1 : 1, q = info.c[i], [hx, hy] = rumahnya(p), a = halus(t / .45), b = halus((t - .5) / .55), kikir = t > T - .1 && t < 2.350 ? Math.sin((t - T) * 19 + i * Math.PI) * 34 : 0, pulang = halus((t - 2.400) / .5); let x, y;
      if (q.g === 'cabut') { const n = halus((t - 1.500) / .7); x = p.sangkut ? p.sangkut[0] : hx; y = p.sangkut ? p.sangkut[1] : hy; return [x + Math.sin(t * 34) * 7 * (1 - n) + (hx - x) * n, y + (hy - y) * n]; }
      if (q.g === 'naik') { x = hx + (C[0] + s * W * .055 - hx) * b; y = hy + 40 * a * (1 - b) + (C[1] - 150 - hy) * b + kikir * .8; } else if (q.g === 'sambar') { x = hx - s * 40 * a * (1 - b) + (C[0] + s * W * .1 - hx) * b; y = hy - 110 * a * (1 - b) + (C[1] + 50 - hy) * b + kikir; } else { const d = q.g === 'kanan' ? 1 : -1; x = hx + (C[0] - d * W * .13 - hx) * a * (1 - b) + (C[0] + s * W * .07 + d * W * .045 - hx) * b + kikir * 1.300; y = hy + (C[1] - 70 - hy) * Math.max(a * .7, b) + (d === s ? -24 : 34) * b; }
      const [px, py] = [W * (i ? 1 - TERBANG : TERBANG) + angin * 26, TINGGI[sesudah.pem[i].h]]; return [x + (px - x) * pulang, y + (py - y) * pulang];
    };
    [0, 1].forEach(i => { const p = pem[i], q = info.c[i]; p.tujuTegang = q.g === 'cabut' ? .1 : .25 + q.t / 100 * .75; nanti(.05, () => { p.raut = q.t > 80 ? 'sombong' : 'biasa'; }); });
    if (acara === 'labil') nanti(.12, () => { if (info.balik) { sinyal('balik'); goyang = .5; } anginTuju = info.angin; if (info.balik) for (let i = 0; i < 14; i++) tambahAngin(true); }); else anginTuju = info.angin;
    nanti(.42, () => sinyal('ayun')); const adu = !info.sendiri[0] && !info.sendiri[1] && info.c.some(q => q.g !== 'cabut');
    if (adu) { nanti(T, () => { gesek = { sampai: 2.300 }; goyang = .55; sinyal('gesek'); }); nanti(1.900, () => sinyal('kena')); }
    [0, 1].forEach(i => {
      const p = pem[i]; if (info.sendiri[i]) { nanti(1.050, () => { sinyal('mentok', i); goyang = .4; }); nanti(1.550, () => { putus(p, true); sinyal('putus', i); pem[1 - i].raut = info.sendiri[1 - i] ? 'nangis' : 'sombong'; pem[1 - i].loncat = info.sendiri[1 - i] ? 0 : 1; }); }
      nanti(2.350, () => { p.h = sesudah.pem[i].h; });
    });
    let akhir = 3.050;
    if (info.burung[0] || info.burung[1]) { akhir = 3.900; [0, 1].filter(i => info.burung[i]).forEach((i, n) => { nanti(2.500 + n * .12, () => { burung = { x: i ? W + 80 : -80, y: 160, vx: i ? -1 : 1, t: 0, i }; sinyal('burung', i); }); nanti(3.080 + n * .12, () => { serpih(pem[i].x, pem[i].y, 14, 'bulu'); goyang = .3; pem[i].vy += 260; sinyal('patuk', i); }); }); }
    if (acara === 'turun') nanti(1.950, () => { efekAcara = { n: 'turun', t: 0 }; sinyal('turun'); });
    if (info.nyangkut[0] || info.nyangkut[1]) { akhir = Math.max(akhir, 3.700); [0, 1].filter(i => info.nyangkut[i]).forEach(i => { nanti(2.300, () => { const p = pem[i]; p.sangkut = [W / 2 + (i ? 62 : -62), 752]; p.mode = 'sangkut'; }); nanti(2.800, () => { serpih(pem[i].x, pem[i].y, 22, 'daun'); goyang = .5; pem[i].raut = 'panik'; sinyal('nyangkut', i); }); }); }
    [0, 1].forEach(i => { if (info.c[i].g === 'cabut') { nanti(1.350, () => { serpih(pem[i].x, pem[i].y, 10, 'daun'); }); nanti(1.500, () => { pem[i].mode = 'terbang'; pem[i].sangkut = null; sinyal('cabut', i); }); } });
    const tPutus = acara === 'burung' || info.nyangkut[0] || info.nyangkut[1] ? akhir - .35 : 2.330; [0, 1].forEach(i => { if (info.putus[i] && !info.sendiri[i]) nanti(tPutus, () => { putus(pem[i], false); sinyal('putus', i); const j = 1 - i; if (!info.putus[j]) { pem[j].raut = 'sombong'; pem[j].loncat = 1; } }); });
    const siapa = [0, 1].filter(i => info.putus[i]); if (siapa.length) { const t0 = info.sendiri[siapa[0]] ? 1.550 : tPutus; nanti(t0 + 1.150, () => sinyal('nyasar', siapa)); akhir = t0 + 4.300; }
    nanti(akhir, () => { mode = 'diam'; jalur = null; sinyal('selesai'); });
  }

  function tambahAngin(kuat) { if (garisAngin.length > 26) return; const a = Math.abs(angin) + (kuat ? 1.500 : 0), d = Math.sign(angin) || 1; garisAngin.push({ x: d > 0 ? acak(-300, W * .7) : acak(W * .3, W + 300), y: acak(90, 640), t: 0, u: acak(.8, 1.300), v: 340 + a * 260, l: 110 + a * 60, d, b: acak(8, 22) }); }

  // ---------- satu gambar ----------
  function langkah(dt) {
    jam += dt; magrib += (magribTuju - magrib) * Math.min(1, dt * .9); angin += (anginTuju - angin) * Math.min(1, dt * 2.500); goyang = Math.max(0, goyang - dt * 1.700); kilat = Math.max(0, kilat - dt * 2.500);
    if (mode === 'adegan') { jamNaskah += dt; while (naskah.length && naskah[0][0] <= jamNaskah) naskah.shift()[1](); }
    for (const a of awan) { a.x += (angin * 16 + 5) * a.l * dt; if (a.x > W + 220) a.x = -210; if (a.x < -220) a.x = W + 210; }
    if (Math.random() < dt * Math.abs(angin) * 3.200) tambahAngin(); for (let i = garisAngin.length; i--;) { const w = garisAngin[i]; w.t += dt; w.x += w.d * w.v * dt; if (w.t > w.u) garisAngin.splice(i, 1); }
    for (const p of pem) {
      const [rx, ry] = rumahnya(p); let tx = rx + Math.sin(jam * 1.150 + p.i * 2.300) * 22, ty = ry + Math.sin(jam * 1.700 + p.i) * 15;
      if (p.mode === 'lepas') { p.putusT += dt; p.vx += (angin * 190 + (p.i ? 60 : -60)) * dt; p.vy += (p.putusT < .5 ? 520 : -260) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.skala = Math.max(.12, 1 - p.putusT * .3); }
      else {
        if (jalur && mode === 'adegan' && !(p.mode === 'sangkut' && jamNaskah > 2.300 && !p.cabut)) { const t = jalur(p.i, jamNaskah); tx = t[0]; ty = t[1]; } if (p.mode === 'sangkut' && p.sangkut && !(jalur && mode === 'adegan' && jamNaskah < 2.300)) { tx = p.sangkut[0]; ty = p.sangkut[1] + Math.sin(jam * 2) * 3; }
        const keras = jalur ? 95 : 26, redam = jalur ? 15 : 7; p.vx += ((tx - p.x) * keras - p.vx * redam) * dt; p.vy += ((ty - p.y) * keras - p.vy * redam) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const tuju = p.mode === 'sangkut' ? (p.i ? 2.500 : -2.500) : jepit(p.vx * .0011 + (p.x - dakX(p.i)) * .0004 + Math.sin(jam * 2.200 + p.i) * .05, -1.100, 1.100); p.rot += (tuju - p.rot) * Math.min(1, dt * 9); p.skala += (1 - p.skala) * Math.min(1, dt * 6);
        const tg = p.tujuTegang ?? .45; p.tegang += (tg - p.tegang) * Math.min(1, dt * 6);
      }
      const giat = mode === 'adegan' && jamNaskah > .4 && jamNaskah < 2.300 && p.mode !== 'lepas'; p.tarik += ((giat ? .45 + p.tegang * .5 + Math.sin(jam * 21) * .16 : p.mode === 'lepas' ? -.25 : p.tegang * .25) - p.tarik) * Math.min(1, dt * 10); if (p.loncat) { p.fase = (p.fase || 0) + dt * 9; p.tinggi = Math.abs(Math.sin(p.fase)); }
      // Ekor: rantai titik yang ditarik angin
      const S = 60 * p.skala, ax = p.x - Math.sin(p.rot) * S, ay = p.y + Math.cos(p.rot) * S; if (p.ekor.length !== 11) p.ekor = Array.from({ length: 11 }, (_, i) => ({ x: ax, y: ay + i * 13 })); const E = p.ekor; E[0].x = ax; E[0].y = ay; for (let i = 1; i < E.length; i++) { const a = E[i - 1], b = E[i]; b.x += (angin * 42 + Math.sin(jam * 6 + i * .8 + p.i) * 26 - p.vx * .05) * dt * 2; b.y += (170 + (p.mode === 'lepas' ? -60 : 0)) * dt; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, L = 14 * p.skala; b.x = a.x + dx / d * L; b.y = a.y + dy / d * L; }
    }
    gesekTitik = null; if (gesek && jamNaskah < gesek.sampai) { gesekTitik = potong(lengkung(pem[0]), lengkung(pem[1])); if (Math.random() < dt * 60) serpih(gesekTitik[0], gesekTitik[1], 3, 'api'); goyang = Math.max(goyang, .22); } else if (gesek) gesek = null;
    if (burung) { const b = burung, p = pem[b.i]; b.t += dt; const u = b.t / .58; if (u < 1) { const s = b.i ? W + 80 : -80; b.x = s + (p.x - Math.sign(b.vx) * 66 - s) * halus(u); b.y = 120 + (p.y - 10 - 120) * halus(u) - Math.sin(u * Math.PI) * 90; } else { b.x += b.vx * 760 * dt; b.y -= 420 * dt; if (b.t > 2) burung = null; } }
    if (efekAcara && (efekAcara.t += dt) > 1.300) efekAcara = null;
    for (let i = bit.length; i--;) { const b = bit[i]; b.t += dt; if (b.t > b.u) { bit.splice(i, 1); continue; } if (b.jenis === 'api') b.vy += 900 * dt; else { b.vx += (angin * 70 - b.vx * 1.500) * dt; b.vy += (120 - b.vy * 1.200) * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; } for (let i = angka.length; i--;) if ((angka[i].u += dt) > 1.500) angka.splice(i, 1);
  }
  let gesekTitik = null;
  function potong(a, b) { let best = 1e9, r = [W / 2, 420]; const n = 16, A = [], B = []; for (let i = 3; i <= n; i++) { A.push(titik(a, i / n)); B.push(titik(b, i / n)); } for (const p of A) for (const q of B) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < best) { best = d; r = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } } return r; }

  function lukis() {
    if (latarP < 0 || Math.abs(latarP - magrib) > .07 && (mode !== 'adegan' || Math.abs(latarP - magrib) > .3)) lukisLatar(magrib); const p = magrib; g.setTransform(k, 0, 0, k, 0, ATAS * k);
    g.fillStyle = gradasi(g, 0, -ATAS, 0, 800, tiga('#2f9fe0', '#5668bd', '#1f1a49', p), tiga('#8ed8f5', '#f59d78', '#7d3b7c', p), tiga('#fff0c2', '#ffd884', '#ff7a4d', p)); g.fillRect(0, -ATAS, W, H + ATAS);
    if (p > .55) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = (p - .55) * 2 * (.5 + .5 * Math.sin(jam * 2 + i * 1.700)); g.beginPath(); g.arc(i * 173.300 % W, i * 97.700 % (380 + ATAS) + 10 - ATAS, 1.600 + i % 3, 0, PI2); g.fill(); } g.globalAlpha = 1; }
    const sx = W * .5, sy = 230 + p * 490, l = g.createRadialGradient(sx, sy, 60, sx, sy, 460); l.addColorStop(0, tiga('#fffbe0', '#ffe28a', '#ffb05a', p)); l.addColorStop(.18, 'rgba(255,225,130,.55)'); l.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = l; g.fillRect(sx - 460, sy - 460, 920, 920); g.beginPath(); g.arc(sx, sy, 84, 0, PI2); g.fillStyle = tiga('#fff6c9', '#ffd75a', '#ff8a3d', p); g.fill();
    for (const a of awan) lukisAwan(a, p);
    const gx = Math.sin(jam * 61) * goyang * 12, gy = Math.cos(jam * 53) * goyang * 12; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(latar, gx * k * .5, gy * k * .5); g.setTransform(k, 0, 0, k, gx * k, (gy + ATAS) * k);
    // Layangan anak kampung di kejauhan
    g.strokeStyle = '#ffffff80'; g.lineWidth = 1.5; for (const [u, y, c] of [[.16, 330, '#ff6f61'], [.86, 290, '#5ab8ff']]) { const x = W * u + Math.sin(jam * .7 + u * 9) * 20 + angin * 12, q = y + Math.cos(jam * .9 + u * 5) * 12; g.beginPath(); g.moveTo(x, q); g.quadraticCurveTo(x - 30, q + 220, W * u - 40, 740); g.stroke(); g.save(); g.translate(x, q); g.rotate(.2 + angin * .1); isi(g, P('M0-18 14-3 0 18-14-3z'), c, 3); g.restore(); }
    // Angin
    g.lineCap = 'round'; for (const w of garisAngin) { const u = w.t / w.u; g.globalAlpha = Math.sin(u * Math.PI) * .75; g.strokeStyle = '#fff'; g.lineWidth = 5; const e = w.x + w.d * w.l; g.beginPath(); g.moveTo(w.x, w.y); g.bezierCurveTo(w.x + w.d * w.l * .4, w.y - w.b, w.x + w.d * w.l * .6, w.y + w.b, e, w.y); if (w.b > 15) g.bezierCurveTo(e + w.d * 40, w.y - 6, e + w.d * 34, w.y - 46, e + w.d * 4, w.y - 34); g.stroke(); } g.globalAlpha = 1;
    if (efekAcara) { g.globalAlpha = Math.sin(jepit(efekAcara.t / 1.300, 0, 1) * Math.PI) * .8; g.strokeStyle = '#fff'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const x = W * (.24 + i * .065), y = 130 + (i * 137 + efekAcara.t * 900) % 460; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 90); g.moveTo(x - 15, y + 70); g.lineTo(x, y + 92); g.lineTo(x + 15, y + 70); g.stroke(); } g.globalAlpha = 1; }
    for (const q of pem) if (q.tampil) { if (q.loncat) q.loncat = .15 + (q.tinggi || 0) * .85; lukisPemain(q); }
    const urut = pem[0].y < pem[1].y ? [0, 1] : [1, 0]; for (const i of urut) { const q = pem[i]; if (q.tampil) { if (q.mode === 'lepas') { const s = jepit(1 - q.putusT * 1.100, 0, 1), z = q.sisaBenang.slice(); z[5] += q.putusT * 700; z[3] += q.putusT * 520; if (s > 0) { g.globalAlpha = s; lukisBenang({ ...q, sisa: 100 }, z, .55); g.globalAlpha = 1; } g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo(q.x - q.vx * .1, q.y + 90 * q.skala, q.x - q.vx * .22 + Math.sin(jam * 9) * 16, q.y + 190 * q.skala); g.stroke(); } else lukisBenang(q, lengkung(q)); } }
    for (const i of urut) { const q = pem[i]; if (q.tampil && (q.mode !== 'lepas' || q.putusT < 3.200)) { lukisEkor(q); lukisLayangan(q); } }
    lukisBurung(); if (gesekTitik) { const [x, y] = gesekTitik, r = 26 + Math.sin(jam * 60) * 12; g.save(); g.translate(x, y); g.rotate(jam * 9); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * PI2, q = i % 2 ? r * .45 : r * 1.700; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(0, 0, r * .42, 0, PI2); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    for (const b of bit) { const u = 1 - b.t / b.u; if (b.jenis === 'api') { g.strokeStyle = b.c; g.lineWidth = 5 * u + 1; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .035, b.y - b.vy * .035); g.stroke(); } else { g.save(); g.globalAlpha = Math.min(1, u * 2); g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.s, b.s); if (b.jenis === 'pesta') { g.fillStyle = b.c; g.fillRect(-7, -4, 14, 8); } else isi(g, P(b.jenis === 'daun' ? 'M-14 0Q0-11 14 0 0 11-14 0z' : 'M-16 0Q-2-9 16-2 2 9-16 0z'), b.c, 3); g.restore(); } }
    for (const a of angka) { const u = a.u, s = a.s * (u < .16 ? .5 + u / .16 * .7 : u < .26 ? 1.200 - (u - .16) * 2 : 1); g.globalAlpha = u > 1.100 ? (1.500 - u) / .4 : 1; g.font = `${s}px "Lilita One","Arial Black",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * .26; g.strokeStyle = INK; g.strokeText(a.t, a.x, a.y - u * 46); g.fillStyle = a.c; g.fillText(a.t, a.x, a.y - u * 46); g.globalAlpha = 1; }
    if (kilat > 0) { g.fillStyle = `rgba(255,255,255,${kilat * .7})`; g.fillRect(-40, -ATAS - 40, W + 80, H + ATAS + 80); }
  }
  let terakhir = 0, lambat = 0, hitung = 0;
  function putar(t) { requestAnimationFrame(putar); const dt = Math.min(.05, (t - terakhir) / 1000 || .016); terakhir = t; if (!cv || document.hidden || Langit.beku) return; langkah(dt); lukis(); if (dt < .05) { lambat += dt; if (++hitung >= 90) { if (lambat / hitung > .026 && batasDpr > 1) { batasDpr = batasDpr > 1.500 ? 1.500 : 1; ukur(); } lambat = hitung = 0; } } }
  function mulai(c) { cv = c; g = cv.getContext('2d', { alpha: false }); ukur(); let tunda = 0; addEventListener('resize', () => { clearTimeout(tunda); tunda = setTimeout(ukur, 120); }); if (document.fonts) document.fonts.load('20px "Lilita One"').then(() => Kulit.segar()).catch(() => {}); requestAnimationFrame(putar); }
  return {
    beku: false, pem, mulai, main, serpih: (i, n, j) => serpih(pem[i].x, pem[i].y, n, j), pesta: () => { for (let i = 0; i < 8; i++) serpih(acak(W * .2, W * .8), acak(120, 380), 9, 'pesta'); }, tulisAngka: (i, t, c, s) => tulisAngka(dakX(i) + (i ? 150 : -150), DAK - 215, t, c, s || 84),
    // Pasang tampilan pemain i
    pasang(i, o) { Object.assign(pem[i], o); }, tegang(i, v) { pem[i].tujuTegang = .25 + v / 100 * .75; },
    // Mulai duel: layangan masuk dari bawah
    segarkan(L) { mode = 'diam'; jalur = null; naskah = []; burung = null; gesek = null; for (const p of pem) { const s = L ? L.pem[p.i] : { benang: 100, h: 1 }; Object.assign(p, { mode: s.nyangkut ? 'sangkut' : 'terbang', sangkut: s.nyangkut ? [W / 2 + (p.i ? 62 : -62), 752] : null, h: s.h, sisa: s.benang, raut: 'biasa', loncat: 0, skala: .4, rot: 0, vx: 0, vy: -300, x: dakX(p.i) + (p.i ? -60 : 60), y: 620, ekor: [], putusT: 0, tujuTegang: .45 }); } },
    cuaca(a, m) { anginTuju = a; magribTuju = m; }, langsung() { angin = anginTuju; magrib = magribTuju; }, maju(dt) { langkah(dt); }, lukis, posisi: i => ({ x: dakX(i) * k / dpr, y: (DAK - 232 + ATAS) * k / dpr }), get sibuk() { return mode === 'adegan'; }, get uji() { return { W, k, dpr, magrib, angin, mode, jamNaskah }; }
  };
})();
