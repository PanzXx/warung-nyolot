// Setelan grafis dan kenyamanan. Milik perangkat: disimpan di kunci sendiri (balap-grafis), tidak ikut akun.
// Auto = tebak dari perangkat, ukur sungguhan sekali, lalu jaga selama balapan. Tidak pernah menyentuh fisika.
const Grafis = (() => {
  const KUNCI = 'balap-grafis', TK = ['rendah', 'sedang', 'tinggi', 'ultra'], NAMA = { auto: 'Auto', rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', ultra: 'Ultra', custom: 'Custom' };
  const ada = typeof window !== 'undefined', rapat = () => ada ? Math.min(2, devicePixelRatio || 1) : 1, tenang = ada && matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Pilihan Custom: [kunci, nama, keterangan, [[nilai, tulisan]]]
  const OPSI = [
    ['skala', 'Resolusi', 'Paling berpengaruh ke kelancaran', [[50, '50%'], [60, '60%'], [70, '70%'], [80, '80%'], [90, '90%'], [100, '100%'], [130, '130%']]],
    ['fps', 'Batas fps', '30 bikin HP lebih adem', [[30, '30'], [60, '60'], [0, 'Bebas']]],
    ['bayang', 'Bayangan', 'Bayangan benda di tanah', [[0, 'Mati'], [1024, 'Biasa'], [2048, 'Halus'], [4096, 'Tajam']]],
    ['tekstur', 'Tekstur', 'Rincian tanah dan batu', [[256, 'Rendah'], [512, 'Sedang'], [1024, 'Tinggi']]],
    ['pandang', 'Jarak pandang', 'Rintangan selalu kelihatan', [[900, 'Dekat'], [1500, 'Sedang'], [2300, 'Jauh']]],
    ['padat', 'Benda pinggir', 'Batu, semak, dan daun', [[30, 'Sedikit'], [65, 'Sedang'], [100, 'Penuh']]],
    ['partikel', 'Partikel', 'Serpihan dan percikan', [[0, 'Mati'], [1, 'Sedikit'], [2, 'Banyak']]],
    ['blur', 'Blur gerak', 'Kabur waktu ngebut', [[0, 'Mati'], [5, 'Halus'], [10, 'Kuat']]],
    ['bloom', 'Bloom', 'Pendar api dan lampu', [[0, 'Mati'], [1, 'Tipis'], [2, 'Penuh']]],
    ['pantul', 'Pantulan dan air', 'Kilap batu, logam, genangan', [[0, 'Mati'], [1, 'Kilap'], [2, 'Penuh']]],
    ['aa', 'Antialias', 'Tepi benda lebih halus', [[0, 'Mati'], [2, '2x'], [4, '4x']]],
  ];
  function paket(n) { const r = rapat() > 1.4, i = TK.indexOf(n); return [
    { skala: r ? 60 : 80, fps: 60, bayang: 1024, tekstur: 512, pandang: 900, padat: 30, partikel: 1, blur: 0, bloom: 0, pantul: 0, aa: 0 },
    { skala: r ? 70 : 100, fps: 60, bayang: 1024, tekstur: 512, pandang: 1500, padat: 65, partikel: 1, blur: 0, bloom: 1, pantul: 1, aa: 2 },
    { skala: r ? 80 : 100, fps: 60, bayang: 2048, tekstur: 1024, pandang: 2300, padat: 100, partikel: 2, blur: tenang ? 0 : 5, bloom: 2, pantul: 2, aa: 2 },
    { skala: r ? 100 : 130, fps: 0, bayang: 4096, tekstur: 1024, pandang: 2300, padat: 100, partikel: 2, blur: tenang ? 0 : 10, bloom: 2, pantul: 2, aa: 4 },
  ][i < 0 ? 1 : i]; }
  const D = { mode: 'auto', custom: null, tk: -1, tahu: '', maks: 3, maksAt: 0, hitung: 0, peka: 100, sisi: 'kiri', besar: 'sedang', guncang: tenang ? 40 : 100, getar: 1, hantu: 1, lihat: 0 };
  if (ada) try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'), pas = (k, A) => { if (A.includes(d[k])) D[k] = d[k]; }; pas('mode', Object.keys(NAMA)); pas('tk', [0, 1, 2, 3]); pas('maks', [0, 1, 2, 3]); pas('sisi', ['kiri', 'kanan']); pas('besar', ['kecil', 'sedang', 'besar']); pas('guncang', [0, 40, 100]); for (const k of ['hitung', 'getar', 'hantu', 'lihat']) pas(k, [0, 1]); if (d.peka >= 50 && d.peka <= 160) D.peka = +d.peka; if (typeof d.tahu === 'string') D.tahu = d.tahu; D.maksAt = +d.maksAt || 0; if (Date.now() - D.maksAt > 3 * 864e5) D.maks = 3; if (d.custom && typeof d.custom === 'object') { D.custom = paket('sedang'); for (const [k, , , P] of OPSI) if (P.some(p => p[0] === d.custom[k])) D.custom[k] = d.custom[k]; } if (D.mode === 'custom' && !D.custom) D.mode = 'auto'; } catch { /* mode privat */ }
  const simpan = () => { if (ada) try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { /* abaikan */ } };
  const tkKini = () => D.tk < 0 ? 1 : D.tk, kini = () => D.mode === 'custom' ? D.custom : paket(D.mode === 'auto' ? TK[tkKini()] : D.mode);

  // ---------- tebakan awal. Safari iPhone menyembunyikan nama GPU dan memori, jadi ini hanya titik mulai ----------
  function tebak(gl) {
    let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { /* disembunyikan */ }
    const inti = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 0, hp = /Android|iPhone|iPad/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches, px = innerWidth * innerHeight * rapat() ** 2; let n = hp ? 1 : 2;
    if (/swiftshader|llvmpipe|software|basic render/i.test(g)) n = 0; else if (/Mali-(G3|G5[12]|T|4)|Adreno \(TM\) ([2-5]\d\d|6[01]\d)|PowerVR|Intel.*HD Graphics [2-5]\d{2,3}\b/i.test(g)) n = 0; else if (/Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]\d|Immortalis|Apple M\d|RTX|Radeon RX|GTX 1[06]/i.test(g)) n = hp ? 2 : 3;
    if (inti <= 2 || ram && ram <= 2) n = 0; else if (inti <= 4 && ram && ram <= 4) n = Math.min(n, 1); if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) n = 0; if (px > 5e6) n = Math.max(0, n - 1); return { n, tahu: `${g}|${inti}|${ram}|${Math.round(px / 2e5)}` };
  }
  // Diukur sungguhan: milidetik per gambar di beberapa titik lintasan (Panggung.tolok). Dijalankan sekali di belakang menu
  async function kenali(P) {
    if (D.mode !== 'auto') return; const t = tebak(P.rd.getContext()); if (D.tk >= 0 && D.tahu === t.tahu) return; D.tahu = t.tahu; D.tk = t.n; D.maks = 3; await P.terap(); let naik = false;
    for (let i = 0; i < 4 && D.mode === 'auto'; i++) { let ms = P.tolok(); if (ms > 13 && ms < 60) { /* kartu grafis yang baru bangun masih lambat: pastikan dulu sebelum menurunkan */ await new Promise(r => setTimeout(r, 60)); ms = Math.min(ms, P.tolok()); } L.ms = ms; if (!ms) break; if (ms > 13 && D.tk > 0) { D.tk = ms > 45 ? 0 : D.tk - 1; await P.terap(); if (naik) break; } else if (ms < 5 && D.tk < 3 && !L.turunKenal) { D.tk++; naik = true; await P.terap(); continue; } else break; if (!naik) L.turunKenal = true; } simpan();
  }

  // ---------- penjaga selama balapan ----------
  // lapang = pengali resolusi, hemat = 0..3 efek yang dimatikan sementara. Turun cepat, naik pelan, dan kenaikan yang gagal tidak langsung diulang
  const L = { lapang: 1, hemat: 0, n: 0, t: 0, buruk: 0, baik: 0, sabar: 10, coba: 0, diam: 0, dulu: 0, sia: 0, cpu: false, fps: 60, ms: 0, jelek: 0, jalan: 0 };
  const sasar = () => Math.min(60, kini().fps || 60), LAP = .88;
  function turun(parah) { if (!L.cpu && L.lapang > .56 && L.hemat < 1 + (L.lapang < .8)) { if (L.dulu && L.fps < L.dulu * 1.05) { if (++L.sia >= 2) { L.cpu = true; L.lapang = Math.min(1, L.lapang / LAP / LAP); L.hemat = Math.min(3, L.hemat + 1); L.dulu = 0; return; } } else L.sia = 0; L.dulu = L.fps; L.lapang = Math.max(.55, L.lapang * (parah ? .78 : LAP)); } else if (L.hemat < 3) { L.hemat++; L.dulu = 0; } else if (L.lapang > .46) L.lapang = Math.max(.45, L.lapang * LAP); }
  // true = ada yang berubah
  function nilai(dt, boleh = true) {
    if (dt > 1) return false; L.n++; L.t += dt; if (L.t < .8) return false; const w = L.t; L.fps = L.n / L.t; L.n = L.t = 0; if (!boleh || D.mode !== 'auto') return false; L.jalan += w; if (L.diam > 0) { L.diam--; return false; }
    const s = sasar(); if (L.coba > 0) { L.coba -= w; if (L.coba <= 0) { L.sabar = Math.max(3, L.sabar * .45); L.lancar = true; } /* kenaikan yang berhasil mempercepat kenaikan berikutnya */ if (L.fps < s * .9) { L.lapang = L.simpan[0]; L.hemat = L.simpan[1]; L.coba = 0; L.lancar = false; L.sabar = Math.min(300, Math.max(10, L.sabar) * 2.5); L.baik = 0; L.diam = 1; return true; } }
    if (L.fps < s * .88) { L.baik = 0; L.jelek += w; const parah = L.fps < s * .62; if (++L.buruk >= (parah ? 1 : 2)) { L.buruk = 0; L.lancar = false; L.sabar = Math.max(8, L.sabar); const a = L.lapang, b = L.hemat; turun(parah); L.diam = 1; return a !== L.lapang || b !== L.hemat; } return false; }
    L.buruk = 0; if (L.fps < s * .95) { L.baik = 0; return false; } L.baik += w; if (L.baik > L.sabar && (L.lapang < 1 || L.hemat)) { L.simpan = [L.lapang, L.hemat]; if (L.hemat) L.hemat--; else L.lapang = Math.min(1, L.lapang / (L.lancar ? .78 : LAP)); L.coba = L.lancar ? 2.5 : 5; L.baik = 0; L.diam = 1; L.dulu = 0; L.sia = 0; return true; } return false;
  }
  const mulai = () => Object.assign(L, { n: 0, t: 0, buruk: 0, baik: 0, sabar: 10, coba: 0, lancar: false, diam: 1, dulu: 0, sia: 0, cpu: false, jelek: 0, jalan: 0 });
  // Sesudah balapan: kalau harus terus dibantu, tingkatnya turun. Yang perlu muat ulang hanya diganti di sini
  function usai() { if (D.mode !== 'auto' || L.jalan < 15) return false; if (D.tk > 0 && (L.lapang < .68 || L.hemat >= 2)) { D.tk--; D.maks = D.tk; D.maksAt = Date.now(); L.lapang = 1; L.hemat = 0; L.bersih = 0; simpan(); return true; } if (L.lapang === 1 && !L.hemat && L.jelek < 2) L.bersih = (L.bersih | 0) + 1; else L.bersih = 0; return false; }
  // Dua balapan mulus berturut-turut: coba satu tingkat lagi, diukur dulu
  async function tinjau(P) { if (D.mode !== 'auto' || (L.bersih | 0) < 2 || D.tk >= D.maks || D.tk < 0) return; L.bersih = 0; D.tk++; await P.terap(); const ms = Math.min(P.tolok(), P.tolok()); if (ms > 13) { D.tk--; D.maks = D.tk; D.maksAt = Date.now(); await P.terap(); } simpan(); }

  // Yang benar-benar dipakai menggambar sekarang
  const efektif = () => { const g = { ...kini(), lapang: 1 }; if (D.mode === 'auto') { g.lapang = L.lapang; if (L.hemat > 0) { g.blurMati = true; g.partikel = Math.min(1, g.partikel); } if (L.hemat > 1) { g.bloomMati = true; g.padat = Math.min(50, g.padat); } if (L.hemat > 2) { g.padat = 25; g.pandang = 900; g.aa = 0; } } return g; };
  function pilih(m) { if (m === 'custom' && !D.custom) D.custom = { ...kini() }; D.mode = m; L.lapang = 1; L.hemat = 0; simpan(); } function ubah(k, v) { if (D.mode !== 'custom') { D.custom = { ...kini() }; D.mode = 'custom'; } D.custom[k] = v; L.lapang = 1; L.hemat = 0; simpan(); }
  return { OPSI, NAMA, TK, D, L, paket, kini, efektif, pilih, ubah, simpan, kenali, tebak, nilai, mulai, usai, tinjau, tingkat: () => NAMA[TK[tkKini()]], tenang };
})();
if (typeof module !== 'undefined') module.exports = Grafis;
