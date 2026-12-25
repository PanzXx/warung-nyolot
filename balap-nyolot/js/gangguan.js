// Gangguan acak yang sama untuk semua pemain: dihitung dari waktu balapan dan seed, jadi tidak perlu dikirim lewat jaringan.
//   emak   = Bu RT naik hover-matic, zigzag pelan dengan sein yang salah. Menabraknya = tabrakan sungguhan
//   ayam   = rombongan ayam raksasa menyeberang. Menerobosnya hanya bikin lambat
//   jemuran = tali jemuran melintang. Kena = layar ketutup sarung sebentar
const Gangguan = (() => {
  const { di, bungkus, jepit } = Lintasan, { Matrix4, Vector3 } = THREE;
  function buat(R, seed) {
    const r = Lintasan.acak(seed ^ 0x5bd1), L = R.L, G = { R: [], isi: [], t: 0 };
    // Emak: muncul di depan rombongan, jalan 62 m/detik, lalu menepi
    for (let i = 0; i < 2; i++) { const o = { jenis: 'emak', j: 'emak', rs: 3.4, rx: 1.9, h: 6, s: 0, x: 0, dari: 14 + i * 38 + r() * 8, lama: 26, s0: (.5 + r() * .22 + i * .3) * L, f: r() * 6.28, aktif: false }; o.s0 = bungkus(o.s0, L); G.isi.push(o); }
    // Ayam: menyeberang bolak-balik di satu tempat sepanjang balapan
    for (let i = 0; i < 2; i++) { const s = bungkus((i ? .84 : .36) * L + r() * 220, L), n = 5; for (let q = 0; q < n; q++) G.isi.push({ jenis: 'ayam', j: 'ayam', lembut: .86, rs: 2, rx: 1.7, h: 5, s: s + q * 5.5 - 11 + r() * 3, s0: s, x: 0, f: r() * .16 + q * .05, k: .085 + i * .012, aktif: true, u: .8 + r() * .5 }); }
    // Jemuran: separuh lebar lintasan, jadi selalu ada sisi yang bisa dilewati
    for (let i = 0; i < 2; i++) { const s = bungkus((i ? .62 : .17) * L + r() * 260, L), w = di(R.w, s), z = r() < .5 ? 1 : -1; G.isi.push({ jenis: 'jemuran', j: 'jemuran', lembut: .93, rs: 1.4, rx: w * .36, h: 9, s, x: z * w * .5, aktif: true, z }); }
    G.maju = t => { G.t = t; G.R.length = 0; for (const o of G.isi) { if (o.jenis === 'emak') { const u = t - o.dari; o.aktif = u > 0 && u < o.lama; if (!o.aktif) continue; o.s = bungkus(o.s0 + u * 62, L); const w = di(R.w, o.s) - 5, keluar = jepit((u - o.lama + 3) / 3, 0, 1) + jepit(1 - u / 2.5, 0, 1); o.x = Math.sin(u * .8 + o.f) * w * .62 + Math.sin(u * 2.1) * 3 + keluar * (w + 30); o.sein = Math.cos(u * .8 + o.f) > 0 ? -1 : 1; /* sein selalu ke arah yang salah */ } else if (o.jenis === 'ayam') { const w = di(R.w, o.s) + 4, u = (t * o.k + o.f) % 2; o.x = (u < 1 ? u * 2 - 1 : 3 - u * 2) * w; o.arah = u < 1 ? 1 : -1; } G.R.push(o); } };
    G.maju(0); return G;
  }

  // ---------- gambar ----------
  const WARNA = [[.9, .2, .3], [.2, .5, .9], [.95, .8, .2], [.3, .75, .45], [.95, .5, .75], [.95, .95, .9]];
  function buatJala(o, def, bahan) {
    const b = new Pesawat.Bodi(), G = new THREE.Group();
    if (o.jenis === 'emak') {
      b.gaya(1, [.5, .07, .2], { logam: .3 }).lof([[2.8, 0, .5, .16, .2], [2.1, 0, .6, .42, .5, .8], [.6, 0, .1, .62, .32, .7], [-1.2, 0, .5, .74, .62, .7], [-2.7, 0, .75, .4, .3]], 14); b.gaya(1, [.07, .07, .09]).kotak(1.1, .3, 2.1, 0, 1.25, -.9, 2); b.batang([0, .7, 2.1], [0, 2.4, 1.5], .2); b.batang([-1, 2.45, 1.4], [1, 2.45, 1.4], .16); b.gaya(3, [1, .9, .6], { pancar: 1 }).kotak(.5, .35, .1, 0, 1.8, 2);
      const M = b.M.clone(); b.M.multiply(new Matrix4().makeTranslation(0, 1.3, -.7)).multiply(new Matrix4().makeRotationX(-Math.PI / 2)); b.gaya(1, [.5, .22, .34]).lof([[0, 0, 0, .85, .75], [1.2, 0, 0, .7, .58], [2, 0, 0, .62, .46], [2.35, 0, 0, .24, .24]], 14); b.gaya(1, [.42, .26, .18]).lof([[2.3, 0, 0, .2, .2], [2.5, 0, 0, .42, .42], [3, 0, 0, .44, .44], [3.3, 0, 0, .2, .2]], 12); b.gaya(1, [.12, .4, .42], { logam: .3 }).lof([[2.75, 0, -.06, .56, .56], [3.15, 0, -.06, .54, .54], [3.5, 0, -.06, .3, .3], [3.6, 0, -.06, .05, .05]], 14); b.M.copy(M);
      for (const z of [-1, 1]) { b.gaya(1, [.42, .26, .18]).batang([z * .6, 3.1, -.6], [z * .9, 2.5, 1.3], .22); b.gaya(1, [.5, .22, .34]).kotak(.5, .5, 1.5, z * .42, 1.35, .2); } b.gaya(1, [.35, .33, .1]).kotak(.8, .9, .9, 0, 1.9, -2.3); // belanjaan
    } else if (o.jenis === 'ayam') {
      const c = o.f > .12 ? [.5, .16, .06] : [.52, .5, .45]; b.gaya(1, c).lof([[1.6, 0, 2.3, .1, .1], [1.3, 0, 2.2, .75, .7], [.3, 0, 1.9, 1.25, 1.2], [-1, 0, 2.1, 1, 1], [-1.8, 0, 2.9, .4, .6], [-2.3, 0, 3.7, .1, .3]], 14); b.lof([[1.9, 0, 4.1, .15, .15], [1.7, 0, 4, .48, .5], [1.2, 0, 3.7, .5, .6], [.7, 0, 2.9, .6, .7]], 12); b.gaya(1, [.6, .04, .04]).kotak(.14, .7, .9, 0, 4.7, 1.35); b.kotak(.16, .45, .3, 0, 3.4, 2); b.gaya(1, [.6, .32, .04]).kotak(.3, .24, .6, 0, 3.95, 2.2);
      for (const z of [-1, 1]) { b.gaya(1, [.01, .01, .01]).kotak(.1, .18, .18, z * .46, 4.2, 1.55); b.gaya(1, c.map(q => q * .75)).sirip([[z * 1.15, 2.4, .6], [z * 1.5, 2, -.4], [z * 1.4, 1.7, -1.4], [z * 1, 2.5, -1]], .12); b.gaya(1, [.6, .32, .04]).batang([z * .5, 1, 0], [z * .5, -.7, .1], .18); b.kotak(.5, .12, .8, z * .5, -.75, .3); }
    } else { const w = o.rx; b.gaya(1, [.3, .2, .1]); b.batang([-w, -3, 0], [-w, 11, 0], .5); b.batang([w, -3, 0], [w, 11, 0], .5); const y = x => 10.4 - 2 * (1 - (x / w) ** 2); for (let i = 0; i < 12; i++) { const a = -w + i * w / 6, c = a + w / 6; b.gaya(1, [.5, .5, .5]).batang([a, y(a), 0], [c, y(c), 0], .12); } const r = Lintasan.acak(o.s | 0); for (let x = -w + 1.6; x < w - 2; x += 3.6 + r() * .8) { const h = 3 + r() * 2.6, l = 1.4 + r() * .4, m = WARNA[Math.floor(r() * 6)]; for (let q = 0; q < 4; q++) { b.gaya(1, m.map(v => v * (q & 1 ? .3 : .2))); b.sirip([[x - l, y(x) - q * h / 4, Math.sin(q) * .3], [x + l, y(x) - q * h / 4, Math.sin(q) * .3], [x + l, y(x) - (q + 1) * h / 4, Math.sin(q + 1) * .3], [x - l, y(x) - (q + 1) * h / 4, Math.sin(q + 1) * .3]], .05); } } }
    const j = new THREE.Mesh(b.jadi(), bahan); j.frustumCulled = false; G.add(j); G.userData.jala = j;
    if (o.jenis === 'emak') { const s = [-1, 1].map(z => { const k = new Pesawat.Bodi(); k.gaya(3, [1, .5, .05], { pancar: 1 }).kotak(.5, .4, .3, z * .85, 1.2, -2.5); k.kotak(.4, .4, .3, z * .75, 1.6, 2.1); const m = new THREE.Mesh(k.jadi(), bahan); m.frustumCulled = false; G.add(m); return m; }); G.userData.sein = s; }
    return G;
  }
  function pasang(g, dunia) { lepas(g); const bahan = Pesawat.bahanPolos(); g.dunia = dunia; g.bahan = bahan; for (const o of g.isi) { o.G = buatJala(o, null, bahan); o.G.visible = false; dunia.sc.add(o.G); } }
  function lepas(g) { if (!g.dunia) return; for (const o of g.isi) if (o.G) { g.dunia.sc.remove(o.G); o.G.traverse(m => m.geometry && m.geometry.dispose()); o.G = null; } g.bahan.dispose(); g.dunia = null; }
  const _m = new Matrix4(); function gerak(g, t, dt) {
    if (!g.dunia) return; const R = g.dunia.R; for (const o of g.isi) { if (!o.G) continue; o.G.visible = o.aktif; if (!o.aktif) continue; const y = o.jenis === 'emak' ? 1.4 + Math.sin(t * 5) * .2 : o.jenis === 'ayam' ? .8 + Math.abs(Math.sin(t * 9 + o.f * 40)) * 1.3 : 0, a = o.jenis === 'ayam' ? -o.arah * Math.PI / 2 : o.jenis === 'emak' ? -Math.cos((t - o.dari) * .8 + o.f) * .3 : 0; Alam.letak(R, o.s, o.x, { y, putar: a, guling: o.jenis === 'emak' ? Math.cos((t - o.dari) * .8 + o.f) * .25 : 0, u: o.u || (o.jenis === 'emak' ? 1.25 : 1) }, _m); _m.decompose(o.G.position, o.G.quaternion, o.G.scale); if (o.G.userData.sein) o.G.userData.sein.forEach((m, i) => { m.visible = (i ? 1 : -1) === -o.sein && t * 3 % 1 < .55; }); }
  }
  return { buat, pasang, lepas, gerak };
})();
