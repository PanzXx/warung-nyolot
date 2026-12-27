// Setelan grafis dan kendali. Milik perangkat: kunci sendiri (adidaya-setelan), tidak ikut akun, tidak pernah menyentuh aturan main.
// Pilihan rinci bernilai -1 = ikut tingkat. Auto = tebak dari perangkat, lalu menjaga fps: resolusi turun dulu, baru tingkatnya.
const Grafis = (() => {
  const KUNCI = 'adidaya-setelan', NAMA = { auto: 'Auto', 0: 'Kentang', 1: 'Rendah', 2: 'Sedang', 3: 'Tinggi' }, hp = matchMedia('(pointer:coarse)').matches, diam = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const D = { mode: 'auto', tk: -1, skala: 0, fps: 0, bayang: -1, tekstur: -1, efek: -1, aa: -1, lihat: -1, garis: -1, peka: 100, pekaY: 100, bantu: 1, otomatis: 0, balik: 0, kiri: 0, besar: 'sedang', pekat: 80, fov: 62, jarak: 100, guncang: diam ? 0 : 100, getar: 1, stik: 'ikut', bidikSkill: 'tahan', angka: 1, tampilFps: 0 }, AWAL = { ...D };
  const TK = { bayang: [0, 1, 2, 2], tekstur: [0, 1, 1, 2], efek: [0, 1, 2, 3], garis: [0, 1, 1, 1], lihat: [0, 1, 1, 1], aa: [0, 0, 0, 1] };
  try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'); for (const k in D) if (typeof d[k] === typeof D[k]) D[k] = d[k]; if (!(D.mode in NAMA)) D.mode = 'auto'; D.peka = Math.min(300, Math.max(20, D.peka)); D.fov = Math.min(80, Math.max(50, D.fov)); } catch { /* mode privat */ }
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { /* abaikan */ } };
  function tebak(gl) { let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { /* disembunyikan */ } const inti = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 0; let n = 2; if (/swiftshader|llvmpipe|software|basic render/i.test(g)) return 0; if (/Mali-(G3|T|4)|Adreno \(TM\) ([2-5]\d\d)|PowerVR/i.test(g)) n = 0; else if (/Mali-G5[12]|Adreno \(TM\) 6[01]\d/i.test(g)) n = 1; else if (/Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]\d|Immortalis|Apple|NVIDIA|Radeon/i.test(g)) n = 3; else if (/Intel.*HD Graphics [2-5]\d{2,3}\b/i.test(g)) n = 1; if (inti <= 2 || ram && ram <= 2) n = 0; else if (ram && ram <= 3) n = Math.min(n, 1); else if (inti <= 4 && ram && ram <= 4) n = Math.min(n, 1); return n; }
  const L = { lapang: 1, n: 0, t: 0, fps: 60, buruk: 0, baik: 0, diam: 1, sabar: 8, coba: 0 }; let gl0 = null;
  const tk = () => D.mode === 'auto' ? Math.max(0, D.tk) : +D.mode, pakai = k => D[k] < 0 ? TK[k][tk()] : D[k];
  const dasar = () => { const r = Math.min(devicePixelRatio || 1, 3), maks = hp ? [.85, 1.15, 1.5, 2][tk()] : [.7, .9, 1, 1.5][tk()]; return D.skala ? r * D.skala / 100 : Math.min(r, maks); }, skala = () => dasar() * (D.mode === 'auto' ? L.lapang : 1);
  function mulai(gl) { gl0 = gl; if (D.tk < 0) { D.tk = tebak(gl); simpan(); } }
  function nilai(dt) {
    if (dt > .5) return false; L.n++; L.t += dt; if (L.t < .9) return false; L.fps = L.n / L.t; const w = L.t; L.n = L.t = 0; if (D.mode !== 'auto' || document.hidden) return false; if (L.diam > 0) { L.diam--; return false; } const s = Math.min(60, D.fps || 60);
    if (L.coba > 0) { L.coba -= w; if (L.fps < s * .9) { L.lapang = L.lalu; L.coba = 0; L.sabar = Math.min(240, L.sabar * 3); L.baik = 0; L.diam = 1; return false; } if (L.coba <= 0) L.sabar = Math.max(4, L.sabar * .6); }
    if (L.fps < s * .88) { L.baik = 0; if (++L.buruk >= (L.fps < s * .65 ? 1 : 2)) { L.buruk = 0; L.diam = 1; if (L.lapang > .66) L.lapang = Math.max(.62, L.lapang * (L.fps < s * .65 ? .78 : .88)); else if (D.tk > 0) { D.tk--; L.lapang = .85; simpan(); return true; } else if (L.lapang > .5) L.lapang = .5; } return false; }
    L.buruk = 0; if (L.fps < s * .95) { L.baik = 0; return false; } L.baik += w; if (L.baik > L.sabar && L.lapang < 1) { L.lalu = L.lapang; L.lapang = Math.min(1, L.lapang / .88); L.coba = 4; L.baik = 0; L.diam = 1; } return false;
  }
  return { D, AWAL, L, NAMA, TK, hp, simpan, mulai, nilai, tk, pakai, skala, tingkat: () => NAMA[tk()], ulang() { L.lapang = 1; L.diam = 2; L.sabar = 8; if (D.mode === 'auto' && gl0) D.tk = tebak(gl0); } };
})();
