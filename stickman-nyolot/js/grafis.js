// Setelan grafis. Milik perangkat: disimpan di kunci sendiri (stickman-grafis), tidak ikut akun. Tidak pernah menyentuh simulasinya.
// Auto = tebak dari perangkat, lalu dijaga selama bertarung: turun cepat, naik pelan.
const Grafis = (() => {
  const KUNCI = 'stickman-grafis', TK = ['rendah', 'sedang', 'tinggi', 'ultra'], NAMA = { auto: 'Auto', rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', ultra: 'Ultra', custom: 'Custom' }, KET = { auto: 'Menyesuaikan sendiri dengan HP-mu, dan turun kalau mulai berat', rendah: 'Paling enteng, buat HP yang gampang panas', sedang: 'Pendar dan pantulan nyala, tetap enteng', tinggi: 'Semua efek nyala', ultra: 'Paling tajam, tanpa batas fps', custom: 'Atur sendiri satu-satu' };
  const rapat = () => Math.min(2, devicePixelRatio || 1);
  // [kunci, nama, keterangan, [[nilai, tulisan]]]
  const YA = [[0, 'Mati'], [1, 'Nyala']], OPSI = [
    ['skala', 'Ketajaman', 'Paling berpengaruh ke kelancaran', [[45, '45%'], [60, '60%'], [75, '75%'], [90, '90%'], [100, '100%']]],
    ['fps', 'Batas fps', '30 bikin HP lebih adem', [[30, '30'], [60, '60'], [0, 'Bebas']]],
    ['partikel', 'Partikel', 'Percikan, debu, dan bara', [[35, 'Dikit'], [70, 'Sedang'], [100, 'Penuh']]],
    ['pendar', 'Pendar', 'Cahaya di sekitar tebasan', YA], ['cermin', 'Pantulan', 'Bayangan di lantai basah', YA], ['riak', 'Distorsi', 'Udara bergelombang waktu kena', YA], ['kabur', 'Blur', 'Kabur sekilas waktu benturan', YA], ['hantu', 'Bayangan gerak', 'Jejak badan waktu melesat', YA]
  ];
  function paket(n) { const r = rapat() > 1.4; return [{ skala: r ? 45 : 75, fps: 60, partikel: 35, pendar: 0, cermin: 0, riak: 0, kabur: 0, hantu: 1 }, { skala: r ? 60 : 90, fps: 60, partikel: 70, pendar: 1, cermin: 1, riak: 0, kabur: 0, hantu: 1 }, { skala: r ? 75 : 100, fps: 60, partikel: 100, pendar: 1, cermin: 1, riak: 1, kabur: 1, hantu: 1 }, { skala: 100, fps: 0, partikel: 100, pendar: 1, cermin: 1, riak: 1, kabur: 1, hantu: 1 }][Math.max(0, TK.indexOf(n))]; }
  const D = { mode: 'auto', custom: null, tk: -1, tahu: '' };
  try { const d = JSON.parse(localStorage.getItem(KUNCI) || '{}'); if (NAMA[d.mode]) D.mode = d.mode; if ([0, 1, 2, 3].includes(d.tk)) D.tk = d.tk; if ([0, 1, 2].includes(d.maks)) D.maks = d.maks; if (typeof d.tahu === 'string') D.tahu = d.tahu; if (d.custom && typeof d.custom === 'object') { D.custom = paket('sedang'); for (const [k, , , P] of OPSI) if (P.some(p => p[0] === d.custom[k])) D.custom[k] = d.custom[k]; } if (D.mode === 'custom' && !D.custom) D.mode = 'auto'; } catch { /* mode privat */ }
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { /* mode privat */ } }, kini = () => D.mode === 'custom' ? D.custom : paket(D.mode === 'auto' ? TK[Math.max(0, D.tk)] : D.mode);
  // Tebakan awal. Safari iPhone menyembunyikan nama GPU dan memorinya, jadi ini cuma titik mulai
  function kenali(gl) {
    let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { /* disembunyikan */ }
    const inti = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 0, hp = /Android|iPhone|iPad/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches; let n = 2;
    if (/swiftshader|llvmpipe|software|basic render/i.test(g)) n = 0; else if (/Mali-(G3|G5[12]|T|4)|Adreno \(TM\) ([2-5]\d\d|6[01]\d)|PowerVR|Intel.*HD Graphics [2-5]\d{2,3}\b/i.test(g)) n = 1; else if (/Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]\d|Immortalis|Apple M\d|RTX|Radeon RX|GTX 1[06]/i.test(g)) n = hp ? 2 : 3;
    if (inti <= 2 || ram && ram <= 2) n = 0; else if (ram && ram <= 3) n = Math.min(n, 1); const tahu = `${g}|${inti}|${ram}`; if (D.tk < 0 || D.tahu !== tahu) { D.tk = n; D.tahu = tahu; delete D.maks; simpan(); }
  }
  // Penjaga: lapang = pengali ketajaman, hemat = 0..3 efek yang dimatikan sementara
  const L = { lapang: 1, hemat: 0, n: 0, t: 0, buruk: 0, baik: 0, sabar: 8, coba: 0, diam: 1, fps: 60, jelek: 0, jalan: 0 };
  function pakai() { const k = kini(), a = D.mode === 'auto' ? L.hemat : 0; return { skala: k.skala / 100 * rapat() * (D.mode === 'auto' ? L.lapang : 1), fps: k.fps, partikel: k.partikel / 100 * (a > 1 ? .6 : 1), pendar: k.pendar && a < 3 ? 1 : 0, cermin: k.cermin && a < 2 ? 1 : 0, riak: k.riak && a < 1 ? 1 : 0, kabur: k.kabur && a < 1 ? 1 : 0, hantu: k.hantu }; }
  // ms = lama satu gambar. true = ada yang berubah, jadi ukurannya harus dipasang lagi
  function nilai(ms) {
    if (ms > 250) return false; L.n++; L.t += ms; if (L.t < 900) return false; const w = L.t / 1000; L.fps = L.n / w; L.n = L.t = 0; if (D.mode !== 'auto') return false; L.jalan += w; if (L.diam > 0) { L.diam--; return false; }
    if (L.coba > 0) { L.coba -= w; if (L.fps < 54) { [L.lapang, L.hemat] = L.simpan; L.coba = 0; L.sabar = Math.min(240, L.sabar * 2.5); L.diam = 1; L.baik = 0; return true; } }
    if (L.fps < 53) { L.baik = 0; L.jelek += w; if (++L.buruk < (L.fps < 38 ? 1 : 2)) return false; L.buruk = 0; L.diam = 1; const a = L.lapang, b = L.hemat; if (L.hemat < 1 + (L.lapang < .8) + (L.lapang < .65)) L.hemat++; else L.lapang = Math.max(.5, L.lapang * (L.fps < 38 ? .78 : .88)); return a !== L.lapang || b !== L.hemat; }
    L.buruk = 0; if (L.fps < 57) { L.baik = 0; return false; } L.baik += w; if (L.baik < L.sabar || L.lapang >= 1 && !L.hemat) return false; L.simpan = [L.lapang, L.hemat]; if (L.lapang < 1) L.lapang = Math.min(1, L.lapang / .88); else L.hemat--; L.coba = 4; L.baik = 0; L.diam = 1; return true;
  }
  // Sesudah satu pertandingan: kalau harus terus dibantu, tingkatnya turun; kalau selalu lancar, naik satu
  function usai() { if (D.mode !== 'auto' || L.jalan < 20) return false; const berat = L.lapang < .7 || L.hemat > 1, enteng = L.lapang === 1 && !L.hemat && L.jelek < 1; L.jalan = L.jelek = 0; if (berat && D.tk > 0) { D.tk--; L.lapang = 1; L.hemat = 0; D.maks = D.tk; } else if (enteng && D.tk < 2 && D.tk < (D.maks === undefined ? 3 : D.maks)) D.tk++; else return false; simpan(); return true; }
  function ganti(mode) { if (mode === 'custom' && !D.custom) D.custom = { ...kini() }; D.mode = mode; Object.assign(L, { lapang: 1, hemat: 0, diam: 1, buruk: 0, baik: 0, coba: 0 }); simpan(); }
  return { NAMA, KET, OPSI, D, L, paket, kini, pakai, kenali, nilai, usai, ganti, atur(k, v) { if (!D.custom) D.custom = { ...kini() }; D.custom[k] = v; D.mode = 'custom'; simpan(); } };
})();
