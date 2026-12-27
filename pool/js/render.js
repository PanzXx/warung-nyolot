// Gambar permainan. Dua kanvas bertumpuk: #meja (ruangan dan meja, digambar sekali tiap ukuran atau warna kain berubah)
// dan #game (bayangan, bola, garis bidik, stik, partikel; digambar tiap frame).
// Bola dihitung per piksel sebagai bola 3D: tiap bola punya matriks arah, jadi nomor dan belangnya ikut menggelinding.
// Koordinat dunia dalam mm (Fisika), diubah ke piksel lewat S (piksel per mm), OX, dan OY.
const Gambar = (() => {
  const { W, H, R, LUBANG, CS, CT } = Fisika, RAIL = 118, KARET = 46, TAU = Math.PI * 2;
  const WARNA = { 1: '#f5b800', 2: '#1746c7', 3: '#d81e26', 4: '#5b2a9e', 5: '#f2670f', 6: '#0c7a43', 7: '#7d1420', 8: '#141416' }, warnaBola = i => WARNA[i > 8 ? i - 8 : i] || '#f7f1e1';
  const KAIN = {
    hijau: { a: '#2fae6c', b: '#0f6b3f', c: '#073d25', kayu: ['#9a5a2b', '#6e3a18', '#3c1c0a'], ruang: ['#17374a', '#081521'] },
    biru: { a: '#3a9be0', b: '#155a9c', c: '#0a3158', kayu: ['#8a5230', '#5c3119', '#30170b'], ruang: ['#1b3355', '#080f1e'] },
    marun: { a: '#d0485a', b: '#8a1b2e', c: '#4a0c18', kayu: ['#7b4a33', '#4a2718', '#241009'], ruang: ['#3c2130', '#140a12'] },
    ungu: { a: '#8a5be0', b: '#47258f', c: '#210f4c', kayu: ['#4d4a5c', '#2b2935', '#121118'], ruang: ['#2e1d4d', '#0c0716'] }
  };
  let cv, cx, mv, mx, S = .3, OX = 0, OY = 0, cw = 0, ch = 0, dpr = 1, kain = 'hijau', partikel = [], hemat = false, guncang = 0;
  const px = x => OX + x * S, py = y => OY + y * S, rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const campur = (a, b, k) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
  // Angka acak yang selalu sama untuk benih yang sama, supaya serat kayu dan motif stik tidak berubah tiap digambar ulang
  const acakan = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  function init(canvas) { cv = canvas; cx = cv.getContext('2d'); mv = document.getElementById('meja'); mx = mv.getContext('2d'); hemat = matchMedia('(pointer: coarse)').matches; for (let i = 0; i < 16; i++) rot[i] = arahAwal(i); size(); }
  // Tepi aman (poni iPhone) dibaca dari CSS
  function aman() { const c = getComputedStyle(document.getElementById('aman')), v = k => parseFloat(c['padding' + k]) || 0; return { t: v('Top'), r: v('Right'), b: v('Bottom'), l: v('Left') }; }
  function size() {
    dpr = Math.min(hemat ? 2.5 : 2, window.devicePixelRatio || 1); cw = innerWidth; ch = innerHeight; const a = aman(), kecil = ch < 430, atas = (kecil ? 50 : ch < 600 ? 62 : 82) + a.t, bawah = Math.max(kecil ? 5 : 16, a.b * .5), sisi = kecil ? 62 : cw < 1100 ? 78 : 96;
    for (const c of [cv, mv]) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; }
    const tw = W + RAIL * 2, th = H + RAIL * 2, l = Math.max(a.l, a.r) + sisi;
    S = Math.max(.05, Math.min((cw - l * 2) / tw, (ch - atas - bawah) / th)); OX = (cw - tw * S) / 2 + RAIL * S; OY = atas + (ch - atas - bawah - th * S) / 2 + RAIL * S;
    const st = document.documentElement.style; st.setProperty('--mk', px(-RAIL) + 'px'); st.setProperty('--ma', py(-RAIL) + 'px'); st.setProperty('--mt', th * S + 'px'); st.setProperty('--al', Math.max(a.l, a.r) + 'px');
    siapBola(); tekCache.clear(); lukis();
  }
  function tema(k) { if (KAIN[k] && k !== kain) { kain = k; siapBola(); lukis(); } }

  // ---------- meja (sekali) ----------
  const jalan = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  function kotak(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lukis() {
    if (!mx) return; const c = mx, K = KAIN[kain], acak = acakan(7), s = dpr * S, layar = () => c.setTransform(dpr, 0, 0, dpr, 0, 0), meja = () => c.setTransform(s, 0, 0, s, dpr * OX, dpr * OY), bayang = (warna, blur, y = 0) => { c.shadowColor = warna; c.shadowBlur = blur * s; c.shadowOffsetY = y * s; };
    // Ruangan: lantai papan gelap, terang di bawah lampu
    layar(); let g = c.createRadialGradient(cw / 2, ch * .5, 0, cw / 2, ch * .5, Math.max(cw, ch) * .72); g.addColorStop(0, K.ruang[0]); g.addColorStop(1, K.ruang[1]); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const papan = Math.max(26, ch / 11); for (let y = 0, b = 0; y < ch; y += papan, b++) { for (let x = -acak() * 200; x < cw;) { const w = 150 + acak() * 170; c.fillStyle = `rgba(${acak() < .5 ? '255,255,255' : '0,0,0'},${acak() * .045})`; c.fillRect(x, y, w, papan); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x, y, 1, papan); x += w; } c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, y, cw, 1); }
    // Bingkai kayu
    meja(); const X = -RAIL, Y = -RAIL, TW = W + RAIL * 2, TH = H + RAIL * 2;
    c.save(); bayang('rgba(0,0,0,.75)', 110, 46); kotak(c, X, Y, TW, TH, 74); c.fillStyle = K.kayu[2]; c.fill(); c.restore();
    c.save(); kotak(c, X, Y, TW, TH, 74); c.clip();
    for (const [p, tegak] of [[[[X, Y], [X + TW, Y], [W + KARET, -KARET], [-KARET, -KARET]], 0], [[[X, Y + TH], [X + TW, Y + TH], [W + KARET, H + KARET], [-KARET, H + KARET]], 0], [[[X, Y], [X, Y + TH], [-KARET, H + KARET], [-KARET, -KARET]], 1], [[[X + TW, Y], [X + TW, Y + TH], [W + KARET, H + KARET], [W + KARET, -KARET]], 1]]) {
      c.save(); jalan(c, p); c.clip(); const a = p[0], d = p[3], gw = tegak ? c.createLinearGradient(a[0], 0, d[0], 0) : c.createLinearGradient(0, a[1], 0, d[1]); gw.addColorStop(0, K.kayu[2]); gw.addColorStop(.16, K.kayu[0]); gw.addColorStop(.5, K.kayu[1]); gw.addColorStop(.88, K.kayu[0]); gw.addColorStop(1, K.kayu[2]); c.fillStyle = gw; c.fillRect(X, Y, TW, TH);
      const dari = tegak ? Math.min(a[0], d[0]) : Math.min(a[1], d[1]); for (let i = 0; i < 26; i++) { const o = dari + acak() * (RAIL - KARET), f = 200 + acak() * 500, m = 1 + acak() * 5, ph = acak() * 9; c.beginPath(); for (let q = -RAIL; q <= (tegak ? H : W) + RAIL; q += 40) { const z = o + Math.sin(q / f + ph) * m; tegak ? c.lineTo(z, q) : c.lineTo(q, z); } c.strokeStyle = acak() < .6 ? `rgba(20,6,0,${.1 + acak() * .2})` : `rgba(255,205,150,${.05 + acak() * .1})`; c.lineWidth = .8 + acak() * 2.4; c.stroke(); }
      c.restore();
    }
    for (const [x, y, qx, qy] of [[X, Y, -KARET, -KARET], [X + TW, Y, W + KARET, -KARET], [X, Y + TH, -KARET, H + KARET], [X + TW, Y + TH, W + KARET, H + KARET]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(qx, qy); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke(); }
    c.restore();
    kotak(c, X + 3, Y + 3, TW - 6, TH - 6, 71); c.lineWidth = 5; g = c.createLinearGradient(0, Y, 0, Y + TH); g.addColorStop(0, 'rgba(255,225,180,.6)'); g.addColorStop(.3, 'rgba(255,225,180,.1)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.strokeStyle = g; c.stroke();
    // Mata bidik dari kerang
    const mata = (x, y) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); bayang('rgba(0,0,0,.6)', 4, 1.5); const m = c.createLinearGradient(-6, -6, 6, 6); m.addColorStop(0, '#ffffff'); m.addColorStop(.5, '#e9dfc6'); m.addColorStop(1, '#a89a76'); c.fillStyle = m; c.fillRect(-6, -6, 12, 12); c.restore(); }, tm = -(RAIL + KARET) / 2 - 3;
    for (let i = 1; i < 8; i++) if (i !== 4) for (const y of [tm, H - tm]) mata(W * i / 8, y); for (let i = 1; i < 4; i++) for (const x of [tm, W - tm]) mata(x, H * i / 4);
    // Cincin logam tiap lubang, lalu kain
    for (const [x, y, r] of LUBANG) { c.save(); bayang('rgba(0,0,0,.7)', 14, 4); c.beginPath(); c.arc(x, y, r + 13, 0, TAU); const m = c.createLinearGradient(x - r, y - r, x + r, y + r); m.addColorStop(0, '#fff0c0'); m.addColorStop(.25, '#c9963a'); m.addColorStop(.5, '#7a4f14'); m.addColorStop(.72, '#e5b95a'); m.addColorStop(1, '#5a370c'); c.fillStyle = m; c.fill(); c.restore(); c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.fillStyle = '#1a0f08'; c.fill(); }
    g = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * .62); g.addColorStop(0, K.a); g.addColorStop(.62, K.b); g.addColorStop(1, K.c); c.fillStyle = g; c.fillRect(-KARET, -KARET, W + KARET * 2, H + KARET * 2);
    const bulu = kanvas(160, 160), bc = bulu.getContext('2d'), im = bc.createImageData(160, 160); for (let i = 0; i < im.data.length; i += 4) { const v = acak() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = acak() * 17; } bc.putImageData(im, 0, 0); c.save(); c.beginPath(); c.rect(-KARET, -KARET, W + KARET * 2, H + KARET * 2); c.clip(); layar(); c.scale(1 / dpr, 1 / dpr); c.fillStyle = c.createPattern(bulu, 'repeat'); c.fillRect(0, 0, cw * dpr, ch * dpr); c.restore(); meja();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 4, 0); c.lineTo(W / 4, H); c.stroke(); c.beginPath(); c.arc(W / 4, H / 2, 150, Math.PI / 2, -Math.PI / 2); c.stroke(); for (const x of [W / 4, W * .75]) { c.beginPath(); c.arc(x, H / 2, 7, 0, TAU); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); }
    c.save(); c.translate(W / 2, H / 2); c.fillStyle = 'rgba(255,255,255,.055)'; c.font = '400 128px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PHOENIX ARCADE', 0, 6); c.restore();
    // Lubang
    for (const [x, y, r] of LUBANG) { const ux = x < 1 ? 1 : x > W - 1 ? -1 : 0, uy = y < 1 ? 1 : -1; c.beginPath(); c.arc(x, y, r, 0, TAU); const h = c.createRadialGradient(x + ux * 20, y + uy * 22, r * .35, x, y, r); h.addColorStop(0, '#000'); h.addColorStop(.8, '#020101'); h.addColorStop(1, '#1c110a'); c.fillStyle = h; c.fill(); c.save(); c.clip(); c.beginPath(); c.arc(x + ux * 9, y + uy * 11, r + 3, 0, TAU); c.lineWidth = 9; c.strokeStyle = 'rgba(150,104,60,.3)'; c.stroke(); c.restore(); }
    // Bantalan karet: bayangan ke kain, badan, lalu bibir terang
    const F = KARET, sud = F * 1.11, teng = F * .225, B = [[[CS, 0], [W / 2 - CT, 0], [W / 2 - CT + teng, -F], [CS - sud, -F]], [[W / 2 + CT, 0], [W - CS, 0], [W - CS + sud, -F], [W / 2 + CT - teng, -F]], [[CS, H], [W / 2 - CT, H], [W / 2 - CT + teng, H + F], [CS - sud, H + F]], [[W / 2 + CT, H], [W - CS, H], [W - CS + sud, H + F], [W / 2 + CT - teng, H + F]], [[0, CS], [0, H - CS], [-F, H - CS + sud], [-F, CS - sud]], [[W, CS], [W, H - CS], [W + F, H - CS + sud], [W + F, CS - sud]]];
    c.save(); bayang('rgba(0,0,0,.62)', 26, 12); c.fillStyle = K.c; for (const p of B) { jalan(c, p); c.fill(); } c.restore();
    B.forEach((p, i) => { const [a, , , d] = p, q = i < 4 ? c.createLinearGradient(0, d[1], 0, a[1]) : c.createLinearGradient(d[0], 0, a[0], 0), gelap = i === 2 || i === 3 ? .25 : 0; q.addColorStop(0, campur(K.c, '#000000', .35)); q.addColorStop(.55, campur(K.b, '#000000', gelap)); q.addColorStop(.9, campur(K.a, '#ffffff', .08 - gelap * .3)); q.addColorStop(1, campur(K.b, '#000000', .1)); jalan(c, p); c.fillStyle = q; c.fill(); c.beginPath(); c.moveTo(...p[0]); c.lineTo(...p[1]); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2.5; c.stroke(); });
    // Garis emas tipis antara kayu dan karet, terputus di tiap lubang
    c.strokeStyle = 'rgba(232,190,100,.75)'; c.lineWidth = 3; for (const p of B) { c.beginPath(); c.moveTo(...p[2]); c.lineTo(...p[3]); c.stroke(); }
    // Cahaya lampu di atas meja, pinggirnya redup
    layar(); g = c.createRadialGradient(px(W / 2), py(H / 2) - 6, 0, px(W / 2), py(H / 2), W * S * .7); g.addColorStop(0, 'rgba(255,246,214,.15)'); g.addColorStop(.5, 'rgba(255,240,200,.03)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); c.beginPath(); c.rect(0, 0, cw, ch); for (const [x, y, r] of LUBANG) { c.moveTo(px(x) + r * S, py(y)); c.arc(px(x), py(y), r * S, 0, TAU); } c.fillStyle = g; c.fill('evenodd'); // lubang tidak ikut diterangi
  }

  // ---------- bola 3D ----------
  // rot[i] = matriks 3x3 (lokal ke dunia; z menghadap pemain). Nomor ada di kutub +z dan -z, belang melingkari sumbu y.
  const rot = [], gbr = []; let D = 0, peta = null;
  const kali = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
  function putaran(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; }
  function arahAwal(i) { const r = Math.random, a = r() * TAU, m = i ? .25 + r() * .55 : r() * 3; return kali(putaran(Math.cos(a), Math.sin(a), 0, m), putaran(0, 0, 1, (r() - .5) * 1.1)); }
  function putar(i, wx, wy, wz, dt) { const w = Math.hypot(wx, wy, wz); if (w < .02) return; rot[i] = kali(putaran(wx / w, wy / w, wz / w, w * dt), rot[i]); if (gbr[i]) gbr[i].ok = false; }
  const susunArah = () => { for (let i = 0; i < 16; i++) { rot[i] = arahAwal(i); if (gbr[i]) gbr[i].ok = false; } };
  // Tulisan nomor sebagai peta gelap-terang 64x64
  const angka = {}; function petaAngka(i) { if (angka[i]) return angka[i]; const k = kanvas(64, 64), c = k.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${i > 9 ? 42 : 47}px Nunito,"Arial Black",Arial,sans-serif`; const l = Math.max(1, c.measureText(i).width / 41); c.setTransform(1 / l, 0, 0, 1, 32 - 32 / l, 0); c.fillText(i, 32, 35); c.setTransform(1, 0, 0, 1, 0, 0); if (i === 6 || i === 9) c.fillRect(20, 54, 24, 4); const d = c.getImageData(0, 0, 64, 64).data, o = new Float32Array(4096); for (let j = 0; j < 4096; j++) o[j] = d[j * 4 + 3] / 255; return (angka[i] = o); }
  function petaCahaya(n) {
    const o = { n, x: new Float32Array(n * n), y: new Float32Array(n * n), z: new Float32Array(n * n), a: new Float32Array(n * n), d: new Float32Array(n * n), s: new Float32Array(n * n), m: new Float32Array(n * n) }, r = n / 2 - .6, lx = -.38, ly = -.56, lz = .735;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      let x = (i + .5 - n / 2) / r, y = (j + .5 - n / 2) / r; const l = Math.hypot(x, y); o.a[k] = Math.max(0, Math.min(1, (1 - l) * r + .5)); if (l > .999) { x *= .999 / l; y *= .999 / l; } const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), nl = Math.max(0, x * lx + y * ly + z * lz);
      o.x[k] = x; o.y[k] = y; o.z[k] = z; o.d[k] = (.3 + .82 * nl) * (.62 + .38 * Math.pow(z, .55)); const kx = (x + .43) * .82 + (y + .57) * -.57, ky = (x + .43) * .57 + (y + .57) * .82, e = kx * kx / .034 + ky * ky / .011; o.s[k] = Math.exp(-e) * 250 + Math.exp(-e * .13) * 30; o.m[k] = Math.max(0, x * .35 + y * .6 - z * .2) * .34; // m = pantulan warna kain di sisi bawah
    } return o;
  }
  function siapBola() { D = Math.max(8, Math.ceil(2 * R * S * dpr) + 1); peta = petaCahaya(D); for (let i = 0; i < 16; i++) { gbr[i] = gbr[i] || {}; gbr[i].c = kanvas(D, D); gbr[i].ok = false; } }
  const CAT = Array.from({ length: 16 }, (_, i) => rgb(warnaBola(i))), GADING = [250, 244, 228];
  function catBola(c, i, M, P) {
    const n = P.n, g = c.getContext('2d'), im = g.createImageData(n, n), o = im.data, w = CAT[i], A = i ? petaAngka(i) : null, t = 2.2 / n, K = rgb(KAIN[kain].b), lembut = (v, e) => v < -e ? 0 : v > e ? 1 : (v + e) / (2 * e);
    for (let k = 0, q = 0; k < n * n; k++, q += 4) {
      const al = P.a[k]; if (!al) continue; const x = P.x[k], y = P.y[k], z = P.z[k], lx = M[0] * x + M[3] * y + M[6] * z, ly = M[1] * x + M[4] * y + M[7] * z, lz = M[2] * x + M[5] * y + M[8] * z; let r = w[0], gr = w[1], b = w[2];
      if (!i) { const mx = Math.max(Math.abs(lx), Math.abs(ly), Math.abs(lz)), v = lembut(mx - .972, t * .5); r += (206 - r) * v; gr += (30 - gr) * v; b += (38 - b) * v; } // bola putih: enam titik merah supaya putarannya terlihat
      else {
        if (i > 8) { const v = lembut(Math.abs(ly) - .55, t); r += (GADING[0] - r) * v; gr += (GADING[1] - gr) * v; b += (GADING[2] - b) * v; }
        const v = lembut(.5 - Math.hypot(lx, ly), t); if (v > 0) {
          r += (GADING[0] - r) * v; gr += (GADING[1] - gr) * v; b += (GADING[2] - b) * v; const u = (lx * (lz < 0 ? -1 : 1) / .5 * .5 + .5) * 63, s = (ly / .5 * .5 + .5) * 63;
          if (u > 0 && s > 0 && u < 63 && s < 63) { const ui = u | 0, si = s | 0, fu = u - ui, fs = s - si, e = si * 64 + ui, h = (A[e] * (1 - fu) + A[e + 1] * fu) * (1 - fs) + (A[e + 64] * (1 - fu) + A[e + 65] * fu) * fs, j = 1 - h * .93; r *= j; gr *= j; b *= j; }
        }
      }
      const d = P.d[k], s = P.s[k], m = P.m[k]; o[q] = r * d + s + K[0] * m; o[q + 1] = gr * d + s + K[1] * m; o[q + 2] = b * d + s * .96 + K[2] * m; o[q + 3] = al * 255;
    }
    g.putImageData(im, 0, 0);
  }
  // Bayangan lembut: satu gambar dipakai semua bola, bergeser menjauh dari lampu di tengah meja
  let noda = null; function bayangan(x, y, k = 1) {
    if (!noda) { noda = kanvas(64, 64); const c = noda.getContext('2d'), g = c.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.78)'); g.addColorStop(.55, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
    const r = R * S * 1.42 * k, dx = (x - W / 2) / W * 22 * S, dy = (y - H / 2) / H * 16 * S + 7 * S; cx.drawImage(noda, px(x) - r + dx, py(y) - r + dy, r * 2, r * 2);
  }
  // jatuh 0..1 = sedang masuk lubang (mengecil dan menggelap)
  function bola(i, x, y, jatuh = 0, alpha = 1) {
    const g = gbr[i]; if (!g.ok) { catBola(g.c, i, rot[i], peta); g.ok = true; } const k = 1 - jatuh * .3, u = D / dpr * k; cx.globalAlpha = alpha; cx.drawImage(g.c, px(x) - u / 2, py(y) - u / 2, u, u);
    if (jatuh > 0) { cx.globalAlpha = Math.min(1, jatuh * 1.1); cx.beginPath(); cx.arc(px(x), py(y), u / 2 + .4, 0, TAU); cx.fillStyle = '#000'; cx.fill(); } cx.globalAlpha = 1;
  }
  // Bola kecil diam untuk HUD dan menu (hasilnya kanvas, disimpan)
  const ikonCache = {}; function ikonBola(i, n = 64, miring = .22) { const k = i + '/' + n + '/' + miring; if (!ikonCache[k]) { const c = kanvas(n, n), simpan = kain; kain = 'hijau'; catBola(c, i, kali(putaran(1, 0, 0, i ? miring : .7), putaran(0, 0, 1, i ? -.12 : .5)), petaCahaya(n)); kain = simpan; ikonCache[k] = c.toDataURL(); } return ikonCache[k]; }

  // ---------- stik ----------
  // Motif gagang tiap bahan digambar di kain gambar datar (ujung di kiri), lalu dibentuk meruncing dan diberi kilap silinder.
  // m = gagang, r = cincin, w = lilitan, s = batang depan, g = warna menyala
  const BAHAN = {
    kayu: { s: ['#f0d19b', '#dbb074'], m: ['#8a4b22', '#5c2d12'], r: '#e9d9ae', w: '#2a1a12' }, bambu: { s: ['#e9d988', '#c8b05a'], m: ['#c2b04e', '#8d7d2c'], r: '#5f5420', w: '#6d5f23' }, rotan: { s: ['#efd2a0', '#d5a869'], m: ['#cf9c5c', '#8d5a2a'], r: '#5b3517', w: '#8d5a2a' },
    besi: { s: ['#d6dce1', '#98a3ac'], m: ['#8c969e', '#4b545b'], r: '#2c3338', w: '#33393e' }, plastik: { s: ['#fff3fa', '#ffc4e2'], m: ['#ff5aa5', '#e0277c'], r: '#ffe14d', w: '#2bb6f0' }, karbon: { s: ['#eceff3', '#b9c1ca'], m: ['#2b3037', '#101317'], r: '#e02c3c', w: '#0c0e11' },
    kristal: { s: ['#eafaff', '#a9ddf5'], m: ['#58c1f2', '#1767a8'], r: '#ffffff', w: '#0e4a7c' }, marmer: { s: ['#fffdf8', '#dcd5c8'], m: ['#f6f3ee', '#cfc8bb'], r: '#d9a531', w: '#3b3631' }, neon: { s: ['#ffe3f6', '#ff9edb'], m: ['#23101f', '#0e050c'], r: '#ff3fb4', w: '#17070f', g: '#ff3fb4' },
    api: { s: ['#ffe2ac', '#ff9d3a'], m: ['#3a0b06', '#170302'], r: '#ffb02e', w: '#120302', g: '#ff6a1f' }, listrik: { s: ['#eaf6ff', '#8fd0ff'], m: ['#10275e', '#060f2c'], r: '#ffe94a', w: '#050b1f', g: '#58c8ff' }, galaksi: { s: ['#e6dcff', '#a48cf0'], m: ['#31186f', '#0d0630'], r: '#c8a6ff', w: '#0a0424', g: '#a06bff' },
    futur: { s: ['#f4fdff', '#a8dcea'], m: ['#e9f1f4', '#9fb2bb'], r: '#16e0ff', w: '#12242c', g: '#22e6ff' }, emas: { s: ['#fff4c4', '#eec04a'], m: ['#ffd95c', '#b3780c'], r: '#fffbe0', w: '#6b0f1c', g: '#ffd24a' }, es: { s: ['#ffffff', '#c3efff'], m: ['#d8f6ff', '#66bfe4'], r: '#ffffff', w: '#2b7fae', g: '#a9ecff' },
    naga: { s: ['#eadfb4', '#b7a765'], m: ['#4b9a48', '#16451f'], r: '#f0c24b', w: '#0c2912', g: '#7be35a' }, ultima: { s: ['#fff0ff', '#ffb3f3'], m: ['#ff4fc8', '#4a1a9c'], r: '#ffe27a', w: '#1c0633', g: '#ff62dc' }
  };
  function motif(c, b, x0, x1, T, a) {
    const L = x1 - x0, grs = (p, warna, w = 1, menyala) => { c.save(); if (menyala) { c.shadowColor = menyala; c.shadowBlur = T * .45; } c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = warna; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); c.restore(); }, isi = (p, warna) => { jalan(c, p); c.fillStyle = warna; c.fill(); };
    const lancip = (warna, k) => { for (const y of [T * .27, T * .73]) isi([[x0 + L * .92, y - T * .24 * k], [x0 + L * .04 + L * (1 - k) * .25, y], [x0 + L * .92, y + T * .24 * k]], warna); };
    if (b === 'kayu') { lancip('#e8c98d', 1); lancip('#2a140a', .78); lancip('#b56a31', .52); }
    else if (b === 'bambu') { for (let x = x0; x < x1; x += L * .19) { c.fillStyle = '#6d5f23'; c.fillRect(x, 0, T * .12, T); c.fillStyle = '#f4e9a8'; c.fillRect(x + T * .14, 0, T * .14, T); } for (let i = 0; i < 7; i++) grs([[x0, a() * T], [x1, a() * T]], 'rgba(80,70,20,.25)', 1); }
    else if (b === 'rotan') { const s = T * .34; for (let x = x0; x < x1; x += s) for (let y = 0; y < T; y += s) { const k = ((x - x0) / s + y / s | 0) % 2; c.fillStyle = k ? '#e2b273' : '#7d4d22'; c.fillRect(x, y, s * .9, s * .9); c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(x, y, s * .9, s * .2); } }
    else if (b === 'besi') { for (let i = 0; i < 40; i++) grs([[x0 + a() * L, a() * T], [x0 + a() * L, a() * T]].map((p, j, q) => [p[0], q[0][1]]), `rgba(255,255,255,${a() * .25})`, .8); for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(x0 + a() * L, a() * T, T * (.2 + a() * .6), T * .16, 0, 0, TAU); c.fillStyle = `rgba(165,78,28,${.2 + a() * .3})`; c.fill(); } for (let i = 1; i < 7; i++) { c.beginPath(); c.arc(x0 + L * i / 7, T * .5, T * .13, 0, TAU); c.fillStyle = '#d9e0e5'; c.fill(); c.strokeStyle = '#30373c'; c.lineWidth = 1; c.stroke(); } }
    else if (b === 'plastik') { const s = T * .8, w = ['#ffe14d', '#2bb6f0', '#ffffff']; for (let x = x0 - T, i = 0; x < x1; x += s, i++) isi([[x, T], [x + T, 0], [x + T + s * .5, 0], [x + s * .5, T]], w[i % 3]); }
    else if (b === 'karbon') { const s = Math.max(2, T * .17); for (let x = x0, i = 0; x < x1; x += s, i++) for (let y = 0, j = 0; y < T; y += s, j++) { c.fillStyle = (i + j) % 4 < 2 ? 'rgba(150,165,185,.32)' : 'rgba(0,0,0,.35)'; c.fillRect(x, y, s, s); } grs([[x0, T * .5], [x1, T * .5]], '#e02c3c', T * .09); }
    else if (b === 'kristal' || b === 'es') { let x = x0; while (x < x1) { const w = T * (.7 + a() * .9), m = T * (.25 + a() * .5); isi([[x, 0], [x + w, 0], [x + w * .5, m]], `rgba(255,255,255,${.25 + a() * .5})`); isi([[x, T], [x + w * .5, m], [x + w, T]], `rgba(10,70,140,${b === 'es' ? a() * .16 : .12 + a() * .3})`); grs([[x, 0], [x + w * .5, m], [x + w, 0]], 'rgba(255,255,255,.75)', .9); x += w * .82; } if (b === 'es') for (let i = 0; i < 16; i++) { const q = x0 + a() * L, l = T * (.5 + a()); isi([[q, 0], [q + T * .2, 0], [q + T * .1, l]], 'rgba(255,255,255,.8)'); } }
    else if (b === 'marmer') { for (let i = 0; i < 12; i++) { let x = x0 + a() * L, y = a() * T; const p = [[x, y]]; for (let j = 0; j < 6; j++) p.push([x += T * (.3 + a() * .7), y += (a() - .5) * T * .7]); grs(p, `rgba(95,90,100,${.2 + a() * .35})`, .6 + a() * 1.4); } for (const k of [.3, .66]) { c.fillStyle = '#d9a531'; c.fillRect(x0 + L * k, 0, T * .22, T); } }
    else if (b === 'neon') { for (const [y, f] of [[.32, 0], [.68, 1.6]]) { const p = []; for (let x = x0; x <= x1; x += 3) p.push([x, T * (y + Math.sin((x - x0) / T * 1.5 + f) * .16)]); grs(p, f ? '#3fe9ff' : '#ff6fd0', T * .1, f ? '#1fd4ff' : '#ff2fae'); } }
    else if (b === 'api') { for (const [w, k] of [['#b51d08', 1], ['#ff6a12', .72], ['#ffd23f', .42]]) for (let i = 0; i < 9; i++) { const y = T * (i + .5) / 9, l = L * k * (.55 + a() * .45); c.beginPath(); c.moveTo(x1, y - T * .13); c.bezierCurveTo(x1 - l * .4, y - T * .24, x1 - l * .7, y + T * .16, x1 - l, y); c.bezierCurveTo(x1 - l * .6, y + T * .3, x1 - l * .3, y + T * .02, x1, y + T * .13); c.fillStyle = w; c.fill(); } }
    else if (b === 'listrik') { for (const w of ['#ffe94a', '#7fdcff', '#ffffff']) { let x = x0, y = T * .5; const p = [[x, y]]; while (x < x1) p.push([x += T * (.2 + a() * .55), y = T * (.12 + a() * .76)]); grs(p, w, w === '#ffffff' ? .8 : T * .08, '#38b8ff'); } }
    else if (b === 'galaksi') { for (const w of ['#ff5fc4', '#3f7dff', '#8f4dff', '#28d7ff', '#ff8a5f']) for (let i = 0; i < 3; i++) { const x = x0 + a() * L, y = a() * T, r = T * (.8 + a() * 1.6), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, w + '99'); g.addColorStop(1, w + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 46; i++) { c.beginPath(); c.arc(x0 + a() * L, a() * T, .4 + a() * T * .06, 0, TAU); c.fillStyle = `rgba(255,255,255,${.4 + a() * .6})`; c.fill(); } }
    else if (b === 'futur') { for (let i = 0; i < 6; i++) { const x = x0 + L * i / 6; isi([[x, 0], [x + L * .09, 0], [x + L * .06, T], [x - L * .03, T]], i % 2 ? '#2b3a42' : '#c8d6dc'); } grs([[x0, T * .5], [x0 + L * .3, T * .5], [x0 + L * .34, T * .24], [x0 + L * .66, T * .24], [x0 + L * .7, T * .62], [x1, T * .62]], '#7ff4ff', T * .1, '#16e0ff'); }
    else if (b === 'emas') { for (let i = 0; i < 9; i++) { const x = x0 + L * (i + .5) / 9; for (const f of [1, -1]) { c.beginPath(); c.arc(x, T * .5 + f * T * .2, T * .19, 0, TAU); c.strokeStyle = 'rgba(110,62,0,.7)'; c.lineWidth = T * .055; c.stroke(); } } for (const k of [.2, .5, .8]) { const x = x0 + L * k; isi([[x - T * .3, T * .5], [x, T * .22], [x + T * .3, T * .5], [x, T * .78]], '#c0122f'); isi([[x - T * .3, T * .5], [x, T * .22], [x, T * .5]], '#ff6d85'); } }
    else if (b === 'naga') { const s = T * .36; for (let j = 4; j >= -1; j--) for (let x = x1 + s; x > x0 - s; x -= s) { const y = j * s * .72; c.beginPath(); c.arc(x + (j & 1 ? s / 2 : 0), y, s * .56, 0, Math.PI); c.fillStyle = `rgb(${50 + a() * 40},${130 + a() * 50},${60 + a() * 20})`; c.fill(); c.strokeStyle = '#0d3216'; c.lineWidth = 1; c.stroke(); } grs([[x0, T * .06], [x1, T * .06]], '#f0c24b', T * .1); }
    else if (b === 'ultima') { const g = c.createLinearGradient(x0, 0, x1, 0); ['#26d9ff', '#7a4dff', '#ff3fc0', '#ff7a3d', '#ffe14d'].forEach((w, i) => g.addColorStop(i / 4, w)); c.fillStyle = g; c.fillRect(x0, 0, L, T); for (let i = 0; i < 10; i++) { const x = x0 + L * i / 10; isi([[x, 0], [x + T * .7, T * .5], [x, T], [x + T * .3, T], [x + T, T * .5], [x + T * .3, 0]], i % 2 ? 'rgba(20,0,50,.62)' : 'rgba(255,255,255,.4)'); } for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(x0 + a() * L, a() * T, T * (.02 + a() * .05), 0, TAU); c.fillStyle = '#fff'; c.fill(); } }
  }
  const tekCache = new Map();
  function tekstur(id, L, T) {
    const kunci = id + '|' + Math.round(L) + '|' + Math.round(T); if (tekCache.has(kunci)) return tekCache.get(kunci);
    const b = (Skin.BY[id] || Skin.BY[Skin.START]).bahan, B = BAHAN[b], pad = Math.ceil(T * .5), k = kanvas(L, T + pad * 2), c = k.getContext('2d'), a = acakan(id.length * 97 + id.charCodeAt(0)), tb = x => T * (.21 + .29 * Math.pow(x, .82)), blok = (x0, x1, w) => { c.fillStyle = w; c.fillRect(L * x0, 0, L * (x1 - x0) + 1, T); }, gr = (x0, x1, w) => { const g = c.createLinearGradient(L * x0, 0, L * x1, 0); w.forEach((v, i) => g.addColorStop(i / (w.length - 1), v)); return g; };
    c.translate(0, pad); c.save(); c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(L * i / 40, T / 2 - tb(i / 40)); for (let i = 40; i >= 0; i--) c.lineTo(L * i / 40, T / 2 + tb(i / 40)); c.closePath(); c.save(); c.clip();
    blok(0, .6, gr(0, .6, B.s)); for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(90,50,10,${a() * .12})`; c.fillRect(L * .03, a() * T, L * .55, 1); }
    blok(.6, .985, gr(.6, .985, [B.m[0], B.m[1], B.m[0]])); c.save(); c.beginPath(); c.rect(L * .6, 0, L * .19, T); c.clip(); motif(c, b, L * .6, L * .79, T, a); c.restore(); c.save(); c.beginPath(); c.rect(L * .915, 0, L * .07, T); c.clip(); motif(c, b, L * .915, L * .985, T, a); c.restore();
    blok(.79, .915, B.w); for (let x = L * .79; x < L * .915; x += Math.max(2, T * .16)) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x, 0, Math.max(1, T * .05), T); }
    blok(0, .007, '#2f86d8'); blok(.007, .026, '#fffdf4'); blok(.026, .029, 'rgba(0,0,0,.55)'); for (const [x, w] of [[.588, .006], [.598, .004], [.786, .006], [.913, .006]]) blok(x, x + w, B.r); blok(.594, .598, '#1a1a1a'); blok(.985, 1, '#15110f');
    const h = c.createLinearGradient(0, 0, 0, T); [[0, 'rgba(0,0,0,.6)'], [.2, 'rgba(0,0,0,.12)'], [.33, 'rgba(255,255,255,.55)'], [.43, 'rgba(255,255,255,.08)'], [.68, 'rgba(0,0,0,.16)'], [1, 'rgba(0,0,0,.72)']].forEach(([o, w]) => h.addColorStop(o, w)); c.fillStyle = h; c.fillRect(0, 0, L, T); c.restore(); c.restore();
    k.pad = pad; if (tekCache.size > 60) tekCache.clear(); tekCache.set(kunci, k); return k;
  }
  const PANJANG = 1420, TEBAL = 50;
  // Stik di meja. tarik = jarak ujung stik dari bola putih (mm)
  function tongkat(x, y, dx, dy, tarik, id, t, alpha = 1) {
    const L = PANJANG * S * dpr, T = Math.max(9 * dpr, TEBAL * S * dpr), k = tekstur(id, L, T), B = BAHAN[(Skin.BY[id] || Skin.BY[Skin.START]).bahan], jarak = (R + 9 + tarik) * S, h = k.height / dpr; cx.save(); cx.globalAlpha = alpha; cx.translate(px(x), py(y)); cx.rotate(Math.atan2(-dy, -dx));
    cx.save(); cx.globalAlpha = alpha * .34; cx.fillStyle = '#000'; const a = Math.atan2(-dy, -dx), sx = Math.sin(a) * 9 * S * 2.2, sy = Math.cos(a) * 9 * S * 2.2; cx.beginPath(); cx.moveTo(jarak + sx, sy - T / dpr * .2); cx.lineTo(jarak + L / dpr + sx, sy - T / dpr * .46); cx.lineTo(jarak + L / dpr + sx, sy + T / dpr * .46); cx.lineTo(jarak + sx, sy + T / dpr * .2); cx.fill(); cx.restore();
    if (B.g) { cx.shadowColor = B.g; cx.shadowBlur = (9 + Math.sin(t * 5) * 4) * dpr; } cx.drawImage(k, jarak, -h / 2, L / dpr, h); cx.restore();
    if (B.g && Math.random() < (hemat ? .3 : .55)) { const q = R + tarik + PANJANG * (.6 + Math.random() * .38); percik(x - dx * q, y - dy * q, 1, B.g, { v: 60, hidup: .7, r: 7, naik: -50 }); }
  }
  // Pratinjau stik untuk kartu toko. zoom = perlihatkan gagangnya saja, besar
  function stikKe(c, id, zoom) { const w = c.width, h = c.height, x = c.getContext('2d'); x.clearRect(0, 0, w, h); const T = h * (zoom ? .5 : .42), L = zoom ? w * 2.05 : w * .97, k = tekstur(id, L, T), B = BAHAN[Skin.BY[id].bahan]; x.save(); if (B.g) { x.shadowColor = B.g; x.shadowBlur = h * .16; } x.drawImage(k, zoom ? w * .985 - L : w * .015, h / 2 - k.height / 2); x.restore(); }

  // ---------- garis bidik ----------
  const garis = (x0, y0, x1, y1, w, warna) => { cx.beginPath(); cx.moveTo(px(x0), py(y0)); cx.lineTo(px(x1), py(y1)); cx.lineCap = 'round'; cx.strokeStyle = 'rgba(0,0,0,.28)'; cx.lineWidth = w + 1.6; cx.stroke(); cx.strokeStyle = warna; cx.lineWidth = w; cx.stroke(); };
  function bidikan(j, dx, dy, sah = true) {
    const w = Math.max(1.4, 5 * S), s0 = j.seg[0]; for (const s of j.seg) { const l = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) || 1, ux = (s.x1 - s.x0) / l, uy = (s.y1 - s.y0) / l, a = s === s0 ? R + 5 : 0, b = s === j.seg.at(-1) && j.kena ? R : 0; if (l > a + b) garis(s.x0 + ux * a, s.y0 + uy * a, s.x1 - ux * b, s.y1 - uy * b, w, 'rgba(255,255,255,.92)'); }
    const e = j.kena ? [j.kena.gx, j.kena.gy] : [j.seg.at(-1).x1, j.seg.at(-1).y1]; cx.beginPath(); cx.arc(px(e[0]), py(e[1]), R * S - w / 2, 0, TAU); cx.strokeStyle = sah ? '#fff' : '#ff4b4b'; cx.lineWidth = w; cx.stroke(); if (!j.kena) return;
    if (!sah) { const k = R * S * .45; cx.beginPath(); cx.moveTo(px(e[0]) - k, py(e[1]) - k); cx.lineTo(px(e[0]) + k, py(e[1]) + k); cx.moveTo(px(e[0]) + k, py(e[1]) - k); cx.lineTo(px(e[0]) - k, py(e[1]) + k); cx.stroke(); return; }
    const c = Math.max(0, dx * j.objDir.x + dy * j.objDir.y), ox = e[0] + j.objDir.x * R * 2, oy = e[1] + j.objDir.y * R * 2, a = R + 4, l1 = 60 + 260 * c, l2 = 40 + 190 * Math.sqrt(Math.max(0, 1 - c * c));
    garis(ox + j.objDir.x * a, oy + j.objDir.y * a, ox + j.objDir.x * (a + l1), oy + j.objDir.y * (a + l1), w * 1.15, '#ffe27a'); if (j.cueDir && c < .995) garis(e[0] + j.cueDir.x * a, e[1] + j.cueDir.y * a, e[0] + j.cueDir.x * (a + l2), e[1] + j.cueDir.y * (a + l2), w, 'rgba(255,255,255,.75)');
  }
  // Lintasan hasil simulasi: { id, p: [[x,y]...], masuk }
  function lintasan(list) { for (const o of list) { const w = o.id ? (o.id === 8 ? '#ffffff' : warnaBola(o.id)) : '#ffffff'; cx.save(); cx.globalAlpha = o.id ? .95 : .7; cx.setLineDash(o.id ? [] : [5, 5]); cx.beginPath(); o.p.forEach(([x, y], i) => i ? cx.lineTo(px(x), py(y)) : cx.moveTo(px(x), py(y))); cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(0,0,0,.4)'; cx.lineWidth = 4; cx.stroke(); cx.strokeStyle = w; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); const [x, y] = o.p.at(-1); cx.beginPath(); cx.arc(px(x), py(y), R * S, 0, TAU); if (o.masuk) { cx.fillStyle = 'rgba(110,255,140,.5)'; cx.fill(); cx.strokeStyle = '#8bff9f'; } cx.stroke(); cx.restore(); } }
  // Cincin berdenyut di bola yang boleh dipukul
  function tanda(x, y, t, warna = '#ffe27a') { cx.beginPath(); cx.arc(px(x), py(y), R * S * (1.25 + Math.sin(t * 7) * .1), 0, TAU); cx.strokeStyle = warna; cx.lineWidth = Math.max(1.3, 4 * S); cx.stroke(); }
  // Tangan di bola putih yang boleh dipindah
  function tangan(x, y, t) { const r = Math.max(11, R * S * 1.05), X = px(x), Y = py(y) + R * S + r * .7 + Math.sin(t * 5) * 2; cx.save(); cx.beginPath(); cx.arc(px(x), py(y), R * S * 1.55, 0, TAU); cx.setLineDash([4, 5]); cx.lineDashOffset = -t * 14; cx.strokeStyle = '#fff'; cx.lineWidth = 1.6; cx.stroke(); cx.setLineDash([]); cx.translate(X, Y); cx.scale(r / 12, r / 12); cx.fillStyle = '#fff'; cx.strokeStyle = '#10202c'; cx.lineWidth = 1.6; cx.lineJoin = 'round'; cx.fill(TANGAN); cx.stroke(TANGAN); cx.restore(); }
  const TANGAN = new Path2D('M-3 10C-6 7-9 3-9.500 1c-.4-1.600 1.500-2.600 2.700-1.200L-4.500 2V-8c0-2 3-2 3 0v5c.2-1.800 2.900-1.800 3 .2.400-1.600 2.900-1.400 2.900.5.5-1.300 2.600-1 2.600.8V4c0 3-1 4.500-2 6z');

  // ---------- partikel ----------
  const nyala = {}; function cahaya(w) { if (nyala[w]) return nyala[w]; const k = kanvas(32, 32), c = k.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16), [r, gg, b] = rgb(w); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, `rgba(${r},${gg},${b},.95)`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return (nyala[w] = k); }
  const batas = () => hemat ? 140 : 320;
  function percik(x, y, n, warna, { v = 420, hidup = .45, r = 9, naik = 0, arah = null, jenis = 'cahaya' } = {}) { for (let i = 0; i < n && partikel.length < batas(); i++) { const a = arah == null ? Math.random() * TAU : arah + (Math.random() - .5) * 1.4, s = v * (.25 + Math.random() * .75); partikel.push({ jenis, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + naik, t: 0, h: hidup * (.6 + Math.random() * .7), warna, r: r * (.5 + Math.random() * .8), a: Math.random() * TAU, va: (Math.random() - .5) * 14 }); } }
  function cincin(x, y, warna, r = 120, hidup = .5) { if (partikel.length < batas()) partikel.push({ jenis: 'cincin', x, y, vx: 0, vy: 0, t: 0, h: hidup, warna, r }); }
  function konfeti(n = 110) { const w = ['#ffd23f', '#ff4d6d', '#38b6ff', '#5fe08a', '#c58bff']; for (let i = 0; i < n; i++) partikel.push({ jenis: 'kertas', x: Math.random() * W, y: -RAIL - Math.random() * 500, vx: (Math.random() - .5) * 260, vy: 380 + Math.random() * 420, t: 0, h: 3.6, warna: w[i % 5], r: 9 + Math.random() * 8, a: Math.random() * TAU, va: (Math.random() - .5) * 12 }); }
  function partikelJalan(dt) { for (const p of partikel) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.jenis !== 'kertas') { const k = Math.pow(.04, dt); p.vx *= k; p.vy *= k; } p.a += (p.va || 0) * dt; } partikel = partikel.filter(p => p.t < p.h); guncang = Math.max(0, guncang - dt * 3); }
  function gambarPartikel() {
    for (const p of partikel) {
      const k = 1 - p.t / p.h; cx.globalAlpha = p.jenis === 'kertas' ? Math.min(1, k * 4) : k;
      if (p.jenis === 'cahaya') { cx.globalCompositeOperation = 'lighter'; const r = Math.max(1.5, p.r * S * (1 + k)); cx.drawImage(cahaya(p.warna), px(p.x) - r, py(p.y) - r, r * 2, r * 2); cx.globalCompositeOperation = 'source-over'; }
      else if (p.jenis === 'debu') { const r = p.r * S * (2 - k); cx.globalAlpha = k * .3; cx.beginPath(); cx.arc(px(p.x), py(p.y), r, 0, TAU); cx.fillStyle = p.warna; cx.fill(); }
      else if (p.jenis === 'cincin') { cx.beginPath(); cx.arc(px(p.x), py(p.y), (R + (1 - k) * p.r) * S, 0, TAU); cx.strokeStyle = p.warna; cx.lineWidth = Math.max(1, 9 * S * k); cx.stroke(); }
      else { cx.save(); cx.translate(px(p.x), py(p.y)); cx.rotate(p.a); cx.scale(1, Math.cos(p.a * 1.7)); cx.fillStyle = p.warna; cx.fillRect(-p.r * S, -p.r * S * .6, p.r * 2 * S, p.r * 1.2 * S); cx.restore(); }
    } cx.globalAlpha = 1;
  }
  // Mati lampu: gelap, hanya terang di sekitar satu titik. k = 0..1
  function gelap(k, x, y) { if (k <= 0) return; const r = 330 * S, g = cx.createRadialGradient(px(x), py(y), r * .3, px(x), py(y), r); g.addColorStop(0, `rgba(4,7,14,${.12 * k})`); g.addColorStop(1, `rgba(4,7,14,${.93 * k})`); cx.fillStyle = g; cx.fillRect(-20, -20, cw + 40, ch + 40); }
  // Kucing yang jalan di bingkai bawah meja (yang atas tertutup kartu pemain). t = 0..1 dari kiri ke kanan
  function kucing(t, w) {
    const u = 86 * S, x = px(-RAIL) - u * 2 + (W + RAIL * 2) * S * t + u * 4 * t, y = py(H + RAIL) - 14 * S, a = Math.sin(w * 11) * .5; cx.save(); cx.translate(x, y - Math.abs(Math.sin(w * 11)) * u * .04); cx.scale(u / 40, u / 40); cx.lineJoin = cx.lineCap = 'round'; cx.strokeStyle = '#1b110c'; cx.lineWidth = 3;
    const kaki = (kx, s) => { cx.beginPath(); cx.moveTo(kx, -16); cx.lineTo(kx + s * 11, 0); cx.lineWidth = 10; cx.stroke(); cx.strokeStyle = '#e88a2a'; cx.lineWidth = 5; cx.stroke(); cx.strokeStyle = '#1b110c'; cx.lineWidth = 3; }; kaki(-20, a); kaki(-13, -a); kaki(16, -a); kaki(23, a);
    cx.beginPath(); cx.moveTo(-26, -26); cx.quadraticCurveTo(-48, -30, -42, -54 + Math.sin(w * 4) * 5); cx.lineWidth = 11; cx.stroke(); cx.strokeStyle = '#e88a2a'; cx.lineWidth = 6; cx.stroke(); cx.strokeStyle = '#1b110c'; cx.lineWidth = 3;
    const isi = (f, w2) => { cx.beginPath(); f(); cx.fillStyle = w2; cx.fill(); cx.stroke(); }; isi(() => cx.ellipse(0, -25, 30, 14, 0, 0, TAU), '#f29a38'); cx.lineWidth = 4; cx.strokeStyle = '#b85f14'; for (const s of [-12, -2, 8]) { cx.beginPath(); cx.moveTo(s, -37); cx.lineTo(s - 2, -28); cx.stroke(); } cx.strokeStyle = '#1b110c'; cx.lineWidth = 3;
    isi(() => { cx.moveTo(22, -44); cx.lineTo(24, -62); cx.lineTo(34, -52); cx.lineTo(43, -52); cx.lineTo(52, -62); cx.lineTo(54, -43); cx.ellipse(38, -39, 16, 13, 0, -.2, Math.PI + .2); cx.closePath(); }, '#f29a38'); cx.fillStyle = '#fff'; for (const e of [32, 45]) { cx.beginPath(); cx.arc(e, -42, 4.4, 0, TAU); cx.fill(); cx.stroke(); } cx.fillStyle = '#111'; for (const e of [33.5, 46.5]) { cx.beginPath(); cx.arc(e, -41.500, 1.900, 0, TAU); cx.fill(); } cx.beginPath(); cx.moveTo(36, -34); cx.quadraticCurveTo(39, -31, 42, -34); cx.stroke(); cx.restore();
  }
  function mulai() { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cw, ch); if (guncang > 0) cx.translate((Math.random() - .5) * guncang * 5, (Math.random() - .5) * guncang * 5); }
  return {
    init, size, tema, mulai, putar, susunArah, bayangan, bola, ikonBola, warnaBola, tongkat, stikKe, bidikan, lintasan, tanda, tangan, percik, cincin, konfeti, partikelJalan, gambarPartikel, gelap, kucing, px, py, RAIL,
    goyang: v => { guncang = Math.max(guncang, v); }, bersihEfek: () => { partikel = []; guncang = 0; }, get S() { return S; }, get cw() { return cw; }, get ch() { return ch; }, get ctx() { return cx; }, get kain() { return kain; }, get jumlahEfek() { return partikel.length; }
  };
})();
