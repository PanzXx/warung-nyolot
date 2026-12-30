// Bot 8-ball empat tingkat. Bot menyusun kandidat tembakan (bola ke lubang), mencobanya lewat Fisika.sim, lalu menilai hasilnya
// dengan Aturan.hitung. Pencariannya bertahap (generator) supaya layar tetap lancar.
// Tingkat mengatur jumlah kandidat, ketelitian, dan seberapa jauh tangannya gemetar. Bot tidak mengubah fisika.
const Bot = (() => {
  const { R, W, H, MULUT } = Fisika, D = 2 * R;
  // pilih = banyak kandidat, halus = mengoreksi sudut, posisi = memikirkan tembakan berikutnya, sudut (radian) dan daya = gemetar
  const LV = {
    mudah: { nama: 'Kroco', pilih: 4, bank: false, putar: false, halus: false, posisi: 0, sudut: .05, daya: .22, ngasal: .15 },
    sedang: { nama: 'Kacung', pilih: 7, bank: false, putar: false, halus: false, posisi: .2, sudut: .017, daya: .1, ngasal: .04 },
    susah: { nama: 'Juragan', pilih: 9, bank: false, putar: true, halus: true, posisi: .6, sudut: .0055, daya: .05, ngasal: 0 },
    iblis: { nama: 'Setan Warung', pilih: 12, bank: true, putar: true, halus: true, posisi: 1, sudut: .0009, daya: .012, ngasal: 0 }
  };
  const PAGAR = [[W - R, 'x'], [R, 'x'], [H - R, 'y'], [R, 'y']], jarak = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  // Titik bola putih boleh dipakai kalau di dalam meja dan tidak menimpa bola lain
  const bebas = (G, x, y) => { const r = R + 2; if (x < r || x > W - r || y < r || y > H - r) return false; for (let i = 1; i < 16; i++) { const b = G.b[i]; if (b.on && jarak(b.x, b.y, x, y) < D + 2) return false; } return true; };
  // Titik kosong terdekat ke (x, y)
  function spotBebas(G, x, y) {
    if (bebas(G, x, y)) return [x, y];
    for (let r = 20; r < W; r += 20) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * Math.PI / 8) * r, py = y + Math.sin(a * Math.PI / 8) * r; if (bebas(G, px, py)) return [px, py]; }
    return [W / 4, H / 2];
  }
  // Ada bola yang menghalangi jalur selebar satu bola dari a ke b?
  function halang(bola, ax, ay, bx, by, abaikan) {
    const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
    for (let i = 1; i < 16; i++) {
      if (i === abaikan || !bola[i].on) continue; let t = ((bola[i].x - ax) * vx + (bola[i].y - ay) * vy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (jarak(ax + vx * t, ay + vy * t, bola[i].x, bola[i].y) < D * .985) return true;
    }
    return false;
  }

  // Kandidat dari satu bola sasaran ke satu titik tujuan (lubang, atau lubang yang dicerminkan lewat bantalan)
  function satu(G, t, tx, ty, jauh, bank, k, out) {
    const tb = G.b[t], c = G.b[0], d = jarak(tb.x, tb.y, tx, ty) || 1, ux = (tx - tb.x) / d, uy = (ty - tb.y) / d, gx = tb.x - ux * D, gy = tb.y - uy * D;
    if (gx < R - 1 || gx > W - R + 1 || gy < R - 1 || gy > H - R + 1) return;
    const asal = [];
    if (G.cit) for (const [s, a] of [[240, 0], [340, .3], [340, -.3], [420, .6], [420, -.6]]) { const ca = Math.cos(a), sa = Math.sin(a), x = gx - (ux * ca - uy * sa) * s, y = gy - (ux * sa + uy * ca) * s; if (bebas(G, x, y)) asal.push([x, y]); }
    else if (c.on) asal.push([c.x, c.y]);
    for (const [cx, cy] of asal) {
      const dC = jarak(cx, cy, gx, gy); if (dC < 1) continue; const dx = (gx - cx) / dC, dy = (gy - cy) / dC, potong = dx * ux + dy * uy;
      if (potong < .2 || halang(G.b, cx, cy, gx, gy, t)) continue;
      out.push({ dx, dy, dT: jauh, dC, potong, t, k, bank, cx: G.cit ? cx : undefined, cy: G.cit ? cy : undefined, base: (bank ? 45 : 100) - dC * .018 - jauh * .03 - (1 - potong) * 60 });
    }
  }
  function kandidat(G, L) {
    const out = [];
    for (const t of Aturan.sasaran(G)) for (let k = 0; k < 6; k++) {
      const tb = G.b[t], P = MULUT[k], tengah = k % 3 === 1, lurus = jarak(tb.x, tb.y, P[0], P[1]);
      if (!(tengah && Math.abs(P[0] - tb.x) > 1.7 * Math.abs(P[1] - tb.y)) && !halang(G.b, tb.x, tb.y, P[0], P[1], t)) satu(G, t, P[0], P[1], lurus, false, k, out);
      if (!L.bank) continue;
      for (const [rail, ax] of PAGAR) { // bank shot: lubang dicerminkan di garis pantul bola
        const mx = ax === 'x' ? 2 * rail - P[0] : P[0], my = ax === 'y' ? 2 * rail - P[1] : P[1], lam = ax === 'x' ? (rail - tb.x) / (mx - tb.x) : (rail - tb.y) / (my - tb.y);
        if (!(lam > .05 && lam < .95) || (ax === 'x' ? Math.abs(P[0] - rail) < 60 : Math.abs(P[1] - rail) < 60)) continue;
        const bx = tb.x + (mx - tb.x) * lam, by = tb.y + (my - tb.y) * lam; if (ax === 'x' ? by < 110 || by > H - 110 : bx < 110 || bx > W - 110 || Math.abs(bx - W / 2) < 100) continue;
        if (tengah && Math.abs(P[0] - bx) > 1.7 * Math.abs(P[1] - by) || halang(G.b, tb.x, tb.y, bx, by, t) || halang(G.b, bx, by, P[0], P[1], t)) continue;
        satu(G, t, mx, my, jarak(tb.x, tb.y, mx, my), true, k, out);
      }
    }
    return out.sort((a, b) => b.base - a.base).slice(0, L.pilih);
  }
  // Tenaga yang cukup supaya bola sasaran sampai ke lubang dengan sisa kecepatan (perkiraan dari gesekan)
  function tenaga(k) {
    const roll = 2 * Fisika.MU_R * Fisika.G, vT = Math.sqrt(520 * 520 + roll * k.dT) * (k.bank ? 1.5 : 1.2), vC = vT / Math.max(.25, k.potong) / .97;
    return Fisika.daya(Math.sqrt(vC * vC + roll * 2.2 * k.dC));
  }
  // Nilai satu hasil simulasi, dari sudut pandang pemain s
  function nilai(G, res, s, L) {
    const { info, G: G2 } = Aturan.hitung(G, res); if (G2.menang === s) return 1e5; if (G2.menang === 1 - s) return -1e5;
    if (info.foul) return -400 - (info.putih ? 60 : 0);
    if (G2.giliran !== s) { if (!L.posisi) return 0; const m = kandidat(G2, { pilih: 1 })[0]; return -(m ? Math.max(0, m.base) * .5 : 0) * L.posisi; } // giliran lawan: makin susah posisinya makin baik
    const next = L.posisi ? kandidat(G2, { pilih: 1 })[0] : null;
    return 200 + 40 * (info.punya || 0) + L.posisi * (next ? next.base * .9 : -40);
  }
  const uji = (G, tem) => Fisika.sim(G.b, tem, { dt: 1 / 400, tmax: 9 });

  // Pencarian bertahap. Hasilnya { dx, dy, v, sx, sy, cx?, cy? } setelah generator selesai
  function* cari(G, kunci) {
    const L = LV[kunci] || LV.sedang, s = G.giliran, acak = () => Math.random() * 2 - 1; let best = null, sc = -1e18;
    if (G.pertama) { // pecah: keras ke bola depan, sedikit digeser
      const c = G.b[0], a = Math.atan2(G.b[1].y - c.y, G.b[1].x - c.x) + acak() * (.004 + L.sudut * .4); yield 0;
      return { dx: Math.cos(a), dy: Math.sin(a), v: Math.min(1, .97 - Math.random() * (.04 + L.daya)), sx: 0, sy: 0 };
    }
    const daftar = kandidat(G, L), coba = tem => { const v = nilai(G, uji(G, tem), s, L); if (v > sc) { sc = v; best = tem; } return v; };
    for (const k of daftar) {
      const p = tenaga(k), semua = L.putar ? [[1, 0], [1.25, 0], [1.1, -.6], [1.2, .6]] : [[1, 0], [1.3, 0]]; let kena = false;
      for (const [f, sy] of semua) { if (coba({ dx: k.dx, dy: k.dy, v: Math.max(.06, Math.min(1, p * f)), sx: 0, sy, cx: k.cx, cy: k.cy }) > 100) kena = true; yield 0; }
      if (!kena && L.halus) for (const g of [.004, -.004, .009, -.009]) { const v = coba({ dx: k.dx - k.dy * g, dy: k.dy + k.dx * g, v: Math.max(.06, Math.min(1, p * 1.1)), sx: 0, sy: 0, cx: k.cx, cy: k.cy }); yield 0; if (v > 100) break; }
      if (sc > 9e4) break;
    }
    if (sc < 0) { // tidak ada yang masuk: cari tembakan aman ke segala arah, lewat pantulan juga boleh
      const [cx, cy] = G.cit ? spotBebas(G, W / 4, H / 2) : [G.b[0].x, G.b[0].y], n = L.halus ? 44 : L.posisi ? 26 : 14, mulai = Math.random() * 6.283, arah = [];
      for (const t of Aturan.sasaran(G)) if (!halang(G.b, cx, cy, G.b[t].x, G.b[t].y, t)) arah.push(Math.atan2(G.b[t].y - cy, G.b[t].x - cx));
      for (let i = 0; i < n; i++) arah.push(mulai + i * 6.283 / n);
      for (const a of arah) { coba({ dx: Math.cos(a), dy: Math.sin(a), v: .42, sx: 0, sy: 0, cx: G.cit ? cx : undefined, cy: G.cit ? cy : undefined }); yield 0; }
    }
    if (Math.random() < L.ngasal) { const t = G.b[Aturan.sasaran(G)[0]], x = best.cx ?? G.b[0].x, y = best.cy ?? G.b[0].y; best = { ...best, dx: t.x - x, dy: t.y - y }; }
    const l = Math.hypot(best.dx, best.dy) || 1, r = (acak() + acak()) * .5 * L.sudut, dx = best.dx / l, dy = best.dy / l; // gemetar
    return { ...best, dx: dx - dy * r, dy: dy + dx * r, v: Math.max(.04, Math.min(1, best.v * (1 + acak() * L.daya))) };
  }
  function pilih(G, kunci) { const it = cari(G, kunci); let r; do r = it.next(); while (!r.done); return r.value; }
  return { LV, cari, pilih, kandidat, tenaga, bebas, spotBebas, nama: k => (LV[k] || LV.sedang).nama };
})();
if (typeof module !== 'undefined') module.exports = Bot;
