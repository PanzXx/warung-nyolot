// Setelan grafis dan kendali. Milik perangkat: disimpan di kunci sendiri (sergap-setelan), tidak ikut akun. Tidak pernah menyentuh aturan main.
// Auto = tebak dari perangkat, lalu menjaga fps: resolusi dulu yang diturunkan, baru tingkat gambarnya.
const Grafis = (() => {
  const KUNCI = 'sergap-setelan', NAMA = { auto: 'Auto', 0: 'Rendah', 1: 'Sedang', 2: 'Tinggi' }, hp = matchMedia('(pointer:coarse)').matches;
  const D = { mode: 'auto', tk: -1, skala: 0, fps: 0, lihat: 0, peka: 100, bidik: 100, teropong: 100, gyro: 0, pekaGyro: 100, gyroKapan: 'selalu', bantu: 1, otomatis: 0, kiri: 0, besar: 'sedang', bayang: 70, fov: 74, guncang: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 100, getar: 1, balik: 0, tahan: hp ? 0 : 1,
    tahanT: hp ? 0 : 1, tahanJ: 1, lepasT: 0, tembakBidik: 0, isiOto: 1, stik: 'diam', usap: 1, pekaY: 100, pekaTembak: 100, goyang: matchMedia('(prefers-reduced-motion:reduce)').matches ? 40 : 100, bidikan: 'silang', warnaB: 'putih', angka: 1, hpAngka: 0, tata: '{}' }, AWAL = { ...D };
  try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'); for (const k in D) if (typeof d[k] === typeof D[k]) D[k] = d[k]; if (!(D.mode in NAMA)) D.mode = 'auto'; D.peka = Math.min(300, Math.max(20, D.peka)); D.fov = Math.min(90, Math.max(60, D.fov)); } catch { /* mode privat */ }
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { /* abaikan */ } };
  function tebak(gl) {
    let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { /* disembunyikan */ }
    const inti = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 0; let n = hp ? 1 : 2; if (/swiftshader|llvmpipe|software|basic render/i.test(g)) n = 0; else if (/Mali-(G3|G5[12]|T|4)|Adreno \(TM\) ([2-5]\d\d|6[01]\d)|PowerVR/i.test(g)) n = 0; else if (/Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]\d|Immortalis|Apple/i.test(g)) n = 2; else if (/Intel.*HD Graphics [2-5]\d{2,3}\b/i.test(g)) n = 1; if (inti <= 2 || ram && ram <= 2) n = 0; else if (ram && ram <= 3) n = Math.min(n, 0); else if (inti <= 4 && ram && ram <= 4) n = Math.min(n, 1); return n;
  }
  const L = { lapang: 1, n: 0, t: 0, fps: 60, buruk: 0, baik: 0, diam: 1, sabar: 8, coba: 0 }; let gl0 = null;
  const tk = () => D.mode === 'auto' ? Math.max(0, D.tk) : +D.mode, dasar = () => { const r = Math.min(devicePixelRatio || 1, 3), t = tk(), maks = hp ? [1.05, 1.5, 2][t] : [.8, 1, 1.5][t]; return D.skala ? r * D.skala / 100 : Math.min(r, maks); }, skala = () => dasar() * (D.mode === 'auto' ? L.lapang : 1);
  function mulai(gl) { gl0 = gl; if (D.tk < 0) { D.tk = tebak(gl); simpan(); } }
  // Dipanggil tiap bingkai. true = tingkat berubah, shader dan tekstur perlu disesuaikan
  function nilai(dt) {
    if (dt > .5) return false; L.n++; L.t += dt; if (L.t < .9) return false; L.fps = L.n / L.t; const w = L.t; L.n = L.t = 0; if (D.mode !== 'auto' || document.hidden) return false; if (L.diam > 0) { L.diam--; return false; } const s = Math.min(60, D.fps || 60);
    if (L.coba > 0) { L.coba -= w; if (L.fps < s * .9) { L.lapang = L.lalu; L.coba = 0; L.sabar = Math.min(240, L.sabar * 3); L.baik = 0; L.diam = 1; return false; } if (L.coba <= 0) L.sabar = Math.max(4, L.sabar * .6); }
    if (L.fps < s * .88) { L.baik = 0; if (++L.buruk >= (L.fps < s * .65 ? 1 : 2)) { L.buruk = 0; L.diam = 1; if (L.lapang > .62) L.lapang = Math.max(.6, L.lapang * (L.fps < s * .65 ? .78 : .88)); else if (D.tk > 0) { D.tk--; L.lapang = .85; simpan(); return true; } else if (L.lapang > .5) L.lapang = .5; } return false; }
    L.buruk = 0; if (L.fps < s * .95) { L.baik = 0; return false; } L.baik += w; if (L.baik > L.sabar && L.lapang < 1) { L.lalu = L.lapang; L.lapang = Math.min(1, L.lapang / .88); L.coba = 4; L.baik = 0; L.diam = 1; } return false;
  }
  return { D, AWAL, L, NAMA, hp, simpan, mulai, nilai, tk, skala, tingkat: () => NAMA[tk()], ulang() { L.lapang = 1; L.diam = 2; L.sabar = 8; if (D.mode === 'auto' && gl0) D.tk = tebak(gl0); } };
})();
