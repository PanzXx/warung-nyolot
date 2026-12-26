// Tombol: jari di layar (stik melayang di kiri, tombol di kanan) dan papan ketik. Hasilnya satu angka bit yang sama dengan yang dibaca simulasi.
const Tombol = (() => {
  const { IN } = Tarung, $ = s => document.querySelector(s), KUNCI = { KeyA: IN.KIRI, ArrowLeft: IN.KIRI, KeyD: IN.KANAN, ArrowRight: IN.KANAN, KeyW: IN.ATAS | IN.LOMPAT, ArrowUp: IN.ATAS | IN.LOMPAT, Space: IN.LOMPAT, KeyS: IN.BAWAH, ArrowDown: IN.BAWAH, KeyJ: IN.SERANG, KeyK: IN.HINDAR, KeyL: IN.TAHAN, KeyU: IN.J1, KeyI: IN.J2, KeyO: IN.J3, KeyP: IN.ULTI, ShiftLeft: IN.HINDAR };
  const ketik = new Set(), jari = new Map(); let stik = 0, kilat = 0, pakai = false, sentuh = matchMedia('(pointer: coarse)').matches, dasar = null; const tekanBaru = b => { kilat |= b; };
  // ---------- adu ketuk: ketukan di mana saja dihitung, jari mana pun dan tombol huruf apa pun ----------
  const A = { nyala: false, antre: 0, angkat: false, jari: new Set(), jeda: 0, tahan: false }, tambah = () => { if (A.nyala && !A.tahan) A.antre = Math.min(3, A.antre + 1); };
  addEventListener('pointerdown', e => { if (!pakai) return; A.jari.add(e.pointerId); if (A.nyala && !(e.target.closest && e.target.closest('#waktu'))) { tambah(); e.preventDefault(); } }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => A.jari.delete(e.pointerId), true);
  addEventListener('keydown', e => { const b = KUNCI[e.code]; if (!b && !(A.nyala && e.code === 'Enter') || !pakai || e.target.matches && e.target.matches('input,textarea')) return; e.preventDefault(); if (!e.repeat) { tambah(); if (!b) return; ketik.add(e.code); tekanBaru(b); if (sentuh) { sentuh = false; rupa(); } } });
  addEventListener('keyup', e => ketik.delete(e.code)); addEventListener('blur', () => { ketik.clear(); lepasSemua(); });
  function lepasSemua() { for (const [, j] of jari) if (j.el) j.el.classList.remove('tekan'); jari.clear(); A.jari.clear(); stik = 0; dasar = null; const s = $('#stik'); if (s) s.classList.remove('pegang'); }
  // ---------- stik melayang: letaknya mengikuti jempol, dan ikut terseret kalau jempolnya kejauhan ----------
  const R = 46; function gerakStik(x, y) {
    let dx = x - dasar.x, dy = y - dasar.y; const d = Math.hypot(dx, dy); if (d > R * 1.25) { const s = (d - R * 1.25) / d; dasar.x += dx * s; dasar.y += dy * s; dx = x - dasar.x; dy = y - dasar.y; } const l = Math.hypot(dx, dy), k = l > R ? R / l : 1, s = $('#stik'); s.style.transform = `translate3d(${dasar.x}px,${dasar.y}px,0)`; s.firstElementChild.style.transform = `translate3d(${dx * k}px,${dy * k}px,0)`;
    let b = 0; if (l > 11) { if (Math.abs(dx) > Math.abs(dy) * .42 && Math.abs(dx) > 9) b |= dx > 0 ? IN.KANAN : IN.KIRI; if (dy < -20 && -dy > Math.abs(dx) * .75) b |= IN.ATAS; if (dy > 20 && dy > Math.abs(dx) * .75) b |= IN.BAWAH; } stik = b;
  }
  function pasang() {
    const area = $('#area'), kotak = $('#kanan');
    area.addEventListener('pointerdown', e => { if (dasar || e.pointerType === 'mouse' && !sentuh) return; e.preventDefault(); if (e.pointerType !== 'mouse' && !sentuh) { sentuh = true; rupa(); } dasar = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { area.setPointerCapture(e.pointerId); } catch { /* jarinya sudah lepas */ } $('#stik').classList.add('pegang'); gerakStik(e.clientX, e.clientY); });
    area.addEventListener('pointermove', e => { if (dasar && dasar.id === e.pointerId) gerakStik(e.clientX, e.clientY); });
    const naik = e => { if (!dasar || dasar.id !== e.pointerId) return; dasar = null; stik = 0; const s = $('#stik'); s.classList.remove('pegang'); s.style.transform = s.firstElementChild.style.transform = ''; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, naik);
    // Jari boleh digeser dari satu tombol ke tombol lain tanpa diangkat
    const cari = (x, y) => { let hasil = null, dekat = 1.32; for (const b of kotak.querySelectorAll('button')) { const r = b.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2); if (q < dekat) { dekat = q; hasil = b; } } return hasil; }, set = (j, b) => { if (j.el === b) return; if (j.el) j.el.classList.remove('tekan'); j.el = b; j.bit = b ? +b.dataset.bit : 0; if (b) { b.classList.add('tekan'); tekanBaru(j.bit); } };
    kotak.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType !== 'mouse' && !sentuh) { sentuh = true; rupa(); } const j = { el: null, bit: 0 }; jari.set(e.pointerId, j); set(j, cari(e.clientX, e.clientY)); try { kotak.setPointerCapture(e.pointerId); } catch { /* jarinya sudah lepas */ } });
    kotak.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; const b = cari(e.clientX, e.clientY); if (b) set(j, b); });
    const lepas = e => { const j = jari.get(e.pointerId); if (!j) return; if (j.el) j.el.classList.remove('tekan'); jari.delete(e.pointerId); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) kotak.addEventListener(n, lepas); for (const n of ['contextmenu', 'selectstart']) $('#tombol').addEventListener(n, e => e.preventDefault()); rupa();
  }
  function rupa() { document.documentElement.classList.toggle('sentuh', sentuh); }
  // Waktu adu ketuk, tiap ketukan jadi satu tekanan yang utuh (tekan, lalu lepas), walau jempolnya saling menyusul. Pilihan "tahan" mengetuk sendiri 7 kali per detik
  function ambilAdu() { kilat = 0; if (A.angkat) { A.angkat = false; if (A.jeda > 0) A.jeda--; return 0; } if (A.tahan) { if (A.jeda > 0) A.jeda--; else if (A.jari.size || ketik.size) { A.antre = 1; A.jeda = 7; } } if (A.antre <= 0) return 0; A.antre--; A.angkat = true; return IN.SERANG; }
  // Dibaca sekali tiap langkah simulasi. Ketukan yang lebih pendek dari satu langkah tetap terhitung
  function ambil() { if (!pakai) return 0; if (A.nyala) return ambilAdu(); let b = stik | kilat; kilat = 0; for (const c of ketik) b |= KUNCI[c]; for (const [, j] of jari) b |= j.bit; if (b & IN.KIRI && b & IN.KANAN) b &= ~(IN.KIRI | IN.KANAN); return b; }
  return { pasang, ambil, adu(v) { A.nyala = v; A.antre = A.jeda = 0; A.angkat = false; }, get tahan() { return A.tahan; }, set tahan(v) { A.tahan = v; }, nyala(v) { pakai = v; kilat = 0; A.nyala = false; if (!v) { ketik.clear(); lepasSemua(); } }, get sentuh() { return sentuh; } };
})();
