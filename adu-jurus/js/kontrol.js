// Tombol: jari di layar (tongkat melayang di kiri, tombol di kanan) dan papan ketik. Hasilnya satu angka bit yang sama dengan yang dibaca simulasi.
// Arah tongkat mengikuti kamera di HP ini (Kamera.sudut), lalu dibulatkan ke 16 arah arena. Yang dikirim ke lawan hanya angka arah itu.
const Kontrol = (() => {
  const { IN } = Laga, $ = s => document.querySelector(s), KUNCI = { KeyJ: IN.SERANG, KeyK: IN.LOMPAT, Space: IN.LOMPAT, KeyL: IN.TAHAN, ShiftLeft: IN.HINDAR, ShiftRight: IN.HINDAR, Semicolon: IN.HINDAR, KeyU: IN.J1, KeyI: IN.J2, KeyO: IN.J3, KeyP: IN.ULTI, KeyQ: IN.CAKRA, KeyE: IN.LEMPAR, KeyR: IN.BANGKIT }, ARAHK = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };
  const ketik = new Set(), jari = new Map(), stik = { x: 0, y: 0 }; let kilat = 0, pakai = false, sentuh = matchMedia('(pointer: coarse)').matches, dasar = null, arahLalu = -1; const tekanBaru = b => { kilat |= b; };
  // ---------- adu ketuk: ketukan di mana saja dihitung, jari mana pun dan tombol huruf apa pun ----------
  const A = { nyala: false, antre: 0, angkat: false, jari: new Set(), jeda: 0, tahan: false }, tambah = () => { if (A.nyala && !A.tahan) A.antre = Math.min(3, A.antre + 1); };
  addEventListener('pointerdown', e => { if (!pakai) return; A.jari.add(e.pointerId); if (A.nyala && !(e.target.closest && e.target.closest('#waktu'))) { tambah(); e.preventDefault(); } }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => A.jari.delete(e.pointerId), true);
  addEventListener('keydown', e => { const b = KUNCI[e.code], a = ARAHK[e.code]; if (!b && !a && !(A.nyala && e.code === 'Enter') || !pakai || e.target.matches && e.target.matches('input,textarea')) return; e.preventDefault(); if (e.repeat) return; tambah(); if (!b && !a) return; ketik.add(e.code); if (b) tekanBaru(b); if (sentuh) { sentuh = false; rupa(); } });
  addEventListener('keyup', e => ketik.delete(e.code)); addEventListener('blur', () => lepasSemua());
  function lepasSemua() { ketik.clear(); for (const [, j] of jari) if (j.el) j.el.classList.remove('tekan'); jari.clear(); A.jari.clear(); stik.x = stik.y = 0; arahLalu = -1; dasar = null; const s = $('#stik'); if (s) { s.classList.remove('pegang'); s.style.transform = s.firstElementChild.style.transform = ''; } }
  // ---------- tongkat melayang: letaknya mengikuti jempol, dan ikut terseret kalau jempolnya kejauhan ----------
  const R = 46; function gerakStik(x, y) {
    let dx = x - dasar.x, dy = y - dasar.y; const d = Math.hypot(dx, dy); if (d > R * 1.25) { const s = (d - R * 1.25) / d; dasar.x += dx * s; dasar.y += dy * s; dx = x - dasar.x; dy = y - dasar.y; } const l = Math.hypot(dx, dy), k = l > R ? R / l : 1, s = $('#stik'); s.style.transform = `translate3d(${dasar.x}px,${dasar.y}px,0)`; s.firstElementChild.style.transform = `translate3d(${dx * k}px,${dy * k}px,0)`; if (l > 11) { stik.x = dx / l; stik.y = dy / l; } else stik.x = stik.y = 0;
  }
  function sentuhan(e) { e.preventDefault(); if (e.pointerType !== 'mouse' && !sentuh) { sentuh = true; rupa(); } }
  function pasang() {
    const area = $('#area'); area.addEventListener('pointerdown', e => { if (dasar || e.pointerType === 'mouse' && !sentuh) return; sentuhan(e); dasar = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { area.setPointerCapture(e.pointerId); } catch { /* jarinya sudah lepas */ } $('#stik').classList.add('pegang'); gerakStik(e.clientX, e.clientY); });
    area.addEventListener('pointermove', e => { if (dasar && dasar.id === e.pointerId) gerakStik(e.clientX, e.clientY); });
    const naik = e => { if (!dasar || dasar.id !== e.pointerId) return; dasar = null; stik.x = stik.y = 0; const s = $('#stik'); s.classList.remove('pegang'); s.style.transform = s.firstElementChild.style.transform = ''; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, naik);
    for (const id of ['#kanan', '#kiri']) kotak($(id)); for (const n of ['contextmenu', 'selectstart']) $('#tombol').addEventListener(n, e => e.preventDefault()); rupa();
  }
  // Jari boleh digeser dari satu tombol ke tombol lain tanpa diangkat
  function kotak(K) {
    const cari = (x, y) => { let hasil = null, dekat = 1.32; for (const b of K.querySelectorAll('button:not([hidden])')) { const r = b.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2); if (q < dekat) { dekat = q; hasil = b; } } return hasil; }, set = (j, b) => { if (j.el === b) return; if (j.el) j.el.classList.remove('tekan'); j.el = b; j.bit = b ? IN[b.dataset.t] : 0; if (b) { b.classList.add('tekan'); tekanBaru(j.bit); } };
    K.addEventListener('pointerdown', e => { sentuhan(e); const j = { el: null, bit: 0 }; jari.set(e.pointerId, j); set(j, cari(e.clientX, e.clientY)); try { K.setPointerCapture(e.pointerId); } catch { /* jarinya sudah lepas */ } });
    K.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; const b = cari(e.clientX, e.clientY); if (b) set(j, b); });
    const lepas = e => { const j = jari.get(e.pointerId); if (!j) return; if (j.el) j.el.classList.remove('tekan'); jari.delete(e.pointerId); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) K.addEventListener(n, lepas);
  }
  function rupa() { document.documentElement.classList.toggle('sentuh', sentuh); }
  // 16 arah, dengan sedikit "lengket" supaya tidak bergetar di antara dua arah (tiap perubahan = tebakan lawan meleset di duel online)
  function arah() {
    let x = stik.x, y = stik.y; if (!dasar) { x = y = 0; for (const c of ketik) if (ARAHK[c]) { x += ARAHK[c][0]; y += ARAHK[c][1]; } } if (!x && !y) { arahLalu = -1; return 0; }
    const s = Kamera.sudut(x, y), beda = arahLalu < 0 ? 9 : Math.abs(((s - arahLalu + 24) % 16) - 8); if (beda > .78) arahLalu = Math.round(s) & 15; return IN.GERAK | arahLalu;
  }
  // Waktu adu ketuk, tiap ketukan jadi satu tekanan yang utuh (tekan, lalu lepas), walau jempolnya saling menyusul. Pilihan "tahan" mengetuk sendiri 7 kali per detik
  function ambilAdu() { kilat = 0; if (A.angkat) { A.angkat = false; if (A.jeda > 0) A.jeda--; return 0; } if (A.tahan) { if (A.jeda > 0) A.jeda--; else if (A.jari.size || ketik.size) { A.antre = 1; A.jeda = 7; } } if (A.antre <= 0) return 0; A.antre--; A.angkat = true; return IN.SERANG; }
  // Dibaca sekali tiap langkah simulasi. Ketukan yang lebih pendek dari satu langkah tetap terhitung
  function ambil() { if (!pakai) return 0; if (A.nyala) return ambilAdu(); let b = arah() | kilat; kilat = 0; for (const c of ketik) b |= KUNCI[c] || 0; for (const [, j] of jari) b |= j.bit; return b; }
  return { pasang, ambil, lepasSemua, adu(v) { A.nyala = v; A.antre = A.jeda = 0; A.angkat = false; }, get tahan() { return A.tahan; }, set tahan(v) { A.tahan = v; }, nyala(v) { pakai = v; kilat = 0; A.nyala = false; if (!v) lepasSemua(); }, get sentuh() { return sentuh; } };
})();
