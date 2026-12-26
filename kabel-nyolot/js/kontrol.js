// Kendali: jempol kiri = jalan, tombol kanan = jurus. Laptop: WASD, mouse membidik, klik kiri tebas, klik kanan atau E atau spasi kabel, Q putar, R ulti.
const Kontrol = (() => {
  const { TAU, jepit } = Aturan, el = s => document.querySelector(s), tekan = new Set(), stik = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; let mouse = null, tahan = false, bidik = null, laptop = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let H = { hidup: () => false, amati: () => false, tempat: () => ({ x: 0, y: 0, hadap: 0 }), kabel() {}, tebas() {}, putar() {}, ulti() {} }; const R = 58;
  const getar = ms => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); };
  function gayaLaptop(v) { if (laptop === v) return; laptop = v; document.documentElement.classList.toggle('laptop', v); } document.documentElement.classList.toggle('laptop', laptop);

  // ---------- jempol kiri ----------
  const alas = el('#stik'), kepala = alas.querySelector('i'); const bidang = el('#sentuh');
  function gerakStik(e) { let dx = e.clientX - stik.ox, dy = e.clientY - stik.oy; const d = Math.hypot(dx, dy); if (d > R) { stik.ox += dx / d * (d - R); stik.oy += dy / d * (d - R); dx *= R / d; dy *= R / d; } const p = Math.min(1, d / R), m = p < .16 ? 0 : Math.min(1, p * 1.25), n = Math.hypot(dx, dy) || 1; stik.x = dx / n * m; stik.y = dy / n * m; alas.style.transform = `translate(${stik.ox}px,${stik.oy}px)`; kepala.style.transform = `translate(${dx}px,${dy}px)`; }
  function lepasStik() { stik.id = null; stik.x = stik.y = 0; kepala.style.transform = ''; alas.style.transform = ''; alas.classList.remove('pegang'); }
  // Titik di arena jadi sudut dari pemain, dihitung lagi tiap bingkai karena pemainnya bergerak
  const keSudut = p => { const [x, y] = Panggung.dunia(p.x, p.y), h = H.tempat(); return Math.atan2(y + 26 - h.y, x - h.x); };
  // Tiap jari punya bidikannya sendiri, jadi dua jari bergantian atau bersamaan sama-sama mengeluarkan kabel. bidik = yang terakhir, untuk garis bidiknya
  const jari = new Map(), terakhir = () => { bidik = [...jari.values()].filter(j => !j.geser).at(-1) || null; };
  // ---------- mengintip: geser arena atau peta kecil = kamera ikut, lepas = balik ke tokoh ----------
  // Peta mengikuti jari, sedikit lebih jauh dari gerak jarinya supaya sekali geser sudah kelihatan banyak
  const GESER = 18, DERAS = 1.7, peta = el('#mini'); let intip = null, tengah = null;
  function geserArena(dx, dy) { const h = H.tempat(), z = Panggung.skala, p = intip && intip.dx !== undefined ? intip : { dx: Panggung.tengah.x - h.x, dy: Panggung.tengah.y - h.y + 30 }, [x, y] = Panggung.batas(h.x + p.dx - dx * DERAS / z, h.y - 30 + p.dy - dy * DERAS / z); intip = { dx: x - h.x, dy: y - h.y + 30 }; }
  const selesaiGeser = () => { if (![...jari.values()].some(j => j.geser) && !tengah) intip = null; };
  function tunjukPeta(e) { const b = peta.getBoundingClientRect(), [x, y] = Panggung.batas(jepit((e.clientX - b.x) / b.width, 0, 1) * Aturan.L, jepit((e.clientY - b.y) / b.height, 0, 1) * Aturan.T); intip = { x, y }; }
  let diPeta = null; peta.addEventListener('pointerdown', e => { if (e.button || diPeta !== null || !H.amati()) return; e.preventDefault(); diPeta = e.pointerId; pegang(peta, e); tunjukPeta(e); }); peta.addEventListener('pointermove', e => { if (e.pointerId === diPeta) tunjukPeta(e); });
  for (const n of ['pointerup', 'pointercancel']) peta.addEventListener(n, e => { if (e.pointerId === diPeta) { diPeta = null; intip = null; } });
  const pegang = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* jari sudah lepas */ } };
  // Tombol kabel: ketuk = searah jalan, geser = membidik. Letak lepasnya ikut dibaca, karena geseran kilat kadang tidak sempat mengirim pointermove
  const bk = el('#b-kabel'), knop = bk.querySelector('i'), arahCepat = () => { const g = baca(), h = H.tempat(); return Math.hypot(g.x, g.y) > .2 ? Math.atan2(g.y, g.x) : h.hadap; };
  function mulaiKabel(e, di) { jari.set(e.pointerId, { ax: e.clientX, ay: e.clientY, a: arahCepat(), cepat: true }); terakhir(); bk.classList.add('tekan'); pegang(di, e); }
  const dekatTombol = e => { const b = bk.getBoundingClientRect(); return Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2) < b.width / 2 + 60; };
  function gerakJari(e) { const j = jari.get(e.pointerId); if (!j) return; if (j.geser) { geserArena(e.clientX - j.x, e.clientY - j.y); j.x = e.clientX; j.y = e.clientY; return; }
    // Sentuhan di arena: diam = membidik titik itu, digeser = menggeser arenanya
    if (j.titik) { if (Math.hypot(e.clientX - j.ax, e.clientY - j.ay) > GESER) { j.geser = true; j.x = e.clientX; j.y = e.clientY; terakhir(); } return; } const dx = e.clientX - j.ax, dy = e.clientY - j.ay, d = Math.hypot(dx, dy); if (d > (j.cepat ? 10 : 5)) { j.a = Math.atan2(dy, dx); j.cepat = false; const m = Math.min(1, 34 / d); knop.style.transform = `translate(${dx * m}px,${dy * m}px)`; } }
  // Jari yang dibatalkan sistem (pointercancel) tetap menembak: geserannya sudah terjadi
  function lepasJari(e) { const j = jari.get(e.pointerId); if (!j) return; if (e.type === 'pointerup') gerakJari(e); jari.delete(e.pointerId); terakhir(); if (j.geser) { selesaiGeser(); if (!j.titik || e.type !== 'pointerup' || performance.now() - j.mulai > 170 || Math.hypot(e.clientX - j.ax, e.clientY - j.ay) > 42) return; j.titik = Panggung.layar(...j.dunia); j.titik = { x: j.titik[0], y: j.titik[1] }; } /* ketukan kilat yang jarinya terseret sedikit tetap mengeluarkan kabel */ if (![...jari.values()].some(q => !q.titik)) { knop.style.transform = ''; bk.classList.remove('tekan'); } if (H.hidup()) H.kabel(j.titik ? keSudut(j.titik) : j.cepat ? arahCepat() : j.a); }

  bidang.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); if (!H.hidup()) { if (H.amati()) { jari.set(e.pointerId, { geser: true, x: e.clientX, y: e.clientY }); pegang(bidang, e); } return; } gayaLaptop(false); mouse = null;
    if (e.clientX < innerWidth * .46 && stik.id === null) { stik.id = e.pointerId; stik.ox = e.clientX; stik.oy = e.clientY; alas.classList.add('pegang'); gerakStik(e); pegang(bidang, e); } else if (dekatTombol(e)) mulaiKabel(e, bidang); else { jari.set(e.pointerId, { titik: { x: e.clientX, y: e.clientY }, ax: e.clientX, ay: e.clientY, mulai: performance.now(), dunia: Panggung.dunia(e.clientX, e.clientY) }); terakhir(); pegang(bidang, e); }
  });
  bidang.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; if (tengah) { geserArena(e.clientX - tengah.x, e.clientY - tengah.y); tengah = mouse; } } else if (e.pointerId === stik.id) gerakStik(e); else gerakJari(e); });
  for (const n of ['pointerup', 'pointercancel']) bidang.addEventListener(n, e => { if (e.pointerId === stik.id) lepasStik(); else lepasJari(e); });
  // Mouse memakai mousedown, bukan pointerdown: tombol kedua yang ditekan selagi tombol pertama ditahan tidak mengirim pointerdown
  bidang.addEventListener('mousedown', e => { e.preventDefault(); if (H.amati() && (e.button === 1 || e.button === 0 && !H.hidup())) { tengah = { x: e.clientX, y: e.clientY }; return; } if (!H.hidup()) return; gayaLaptop(true); mouse = { x: e.clientX, y: e.clientY }; if (e.button === 2) H.kabel(keSudut(mouse)); else if (e.button === 0) { tahan = true; H.tebas(); } }); addEventListener('mouseup', e => { if (e.button === 0) tahan = false; if (tengah && e.button !== 2) { tengah = null; selesaiGeser(); } });
  addEventListener('contextmenu', e => { if (H.hidup() || e.target === bidang) e.preventDefault(); });

  // ---------- tombol jurus ----------
  bk.addEventListener('pointerdown', e => { e.preventDefault(); if (H.hidup()) mulaiKabel(e, bk); }); bk.addEventListener('pointermove', gerakJari); for (const n of ['pointerup', 'pointercancel']) bk.addEventListener(n, lepasJari);
  for (const [s, f, t] of [['#b-tebas', 'tebas', 1], ['#b-putar', 'putar'], ['#b-ulti', 'ulti']]) { const b = el(s); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('tekan'); if (t) tahan = true; if (H.hidup()) H[f](); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { b.classList.remove('tekan'); if (t) tahan = false; }); }

  // ---------- papan ketik ----------
  const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (e.target.matches('input') || !H.hidup()) return; if (KEY[e.code]) { gayaLaptop(true); tekan.add(e.code); e.preventDefault(); return; } if (e.repeat) return; const f = { KeyE: 'kabel', Space: 'kabel', KeyQ: 'putar', KeyR: 'ulti', KeyF: 'tebas' }[e.code]; if (!f) return; e.preventDefault(); gayaLaptop(true); if (f === 'kabel') H.kabel(mouse ? keSudut(mouse) : arahCepat()); else H[f](); });
  addEventListener('keyup', e => tekan.delete(e.code));
  function baca() { let x = stik.x, y = stik.y; for (const k of tekan) { x += KEY[k][0]; y += KEY[k][1]; } const d = Math.hypot(x, y); return d > 1 ? { x: x / d, y: y / d } : { x, y }; }
  function bersih() { lepasStik(); tekan.clear(); tahan = false; bidik = intip = tengah = diPeta = null; jari.clear(); knop.style.transform = ''; document.querySelectorAll('#tombol .tekan').forEach(b => b.classList.remove('tekan')); } addEventListener('blur', bersih); document.addEventListener('visibilitychange', () => { if (document.hidden) bersih(); });
  return {
    pasang(o) { H = o; }, baca, bersih, getar, get tahan() { return tahan; }, get intip() { return intip; }, get laptop() { return laptop; },
    // Garis bidik: penuh saat jari menahan, samar saat memakai mouse
    get bidik() { if (bidik) return { a: bidik.titik ? keSudut(bidik.titik) : bidik.cepat ? arahCepat() : bidik.a, kuat: 1 }; return mouse && laptop ? { a: keSudut(mouse), kuat: .42 } : null; }
  };
})();
