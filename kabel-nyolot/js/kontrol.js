// Kendali: jempol kiri = jalan, tombol kanan = jurus. Laptop: WASD, mouse membidik, klik kiri tebas, klik kanan atau E atau spasi kabel, Q putar, R ulti.
const Kontrol = (() => {
  const { TAU, jepit } = Aturan, el = s => document.querySelector(s), tekan = new Set(), stik = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; let mouse = null, tahan = false, bidik = null, laptop = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let H = { hidup: () => false, tempat: () => ({ x: 0, y: 0, hadap: 0 }), kabel() {}, tebas() {}, putar() {}, ulti() {} }; const R = 58;
  const getar = ms => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); };
  function gayaLaptop(v) { if (laptop === v) return; laptop = v; document.documentElement.classList.toggle('laptop', v); } document.documentElement.classList.toggle('laptop', laptop);

  // ---------- jempol kiri ----------
  const alas = el('#stik'), kepala = alas.querySelector('i'); const bidang = el('#sentuh');
  function gerakStik(e) { let dx = e.clientX - stik.ox, dy = e.clientY - stik.oy; const d = Math.hypot(dx, dy); if (d > R) { stik.ox += dx / d * (d - R); stik.oy += dy / d * (d - R); dx *= R / d; dy *= R / d; } const p = Math.min(1, d / R), m = p < .16 ? 0 : Math.min(1, p * 1.25), n = Math.hypot(dx, dy) || 1; stik.x = dx / n * m; stik.y = dy / n * m; alas.style.transform = `translate(${stik.ox}px,${stik.oy}px)`; kepala.style.transform = `translate(${dx}px,${dy}px)`; }
  function lepasStik() { stik.id = null; stik.x = stik.y = 0; kepala.style.transform = ''; alas.style.transform = ''; alas.classList.remove('pegang'); }
  // Titik di arena jadi sudut dari pemain, dihitung lagi tiap bingkai karena pemainnya bergerak
  const keSudut = p => { const [x, y] = Panggung.dunia(p.x, p.y), h = H.tempat(); return Math.atan2(y + 26 - h.y, x - h.x); };
  bidang.addEventListener('pointerdown', e => {
    if (!H.hidup()) return; e.preventDefault(); if (e.pointerType === 'mouse') { gayaLaptop(true); mouse = { x: e.clientX, y: e.clientY }; if (e.button === 2) H.kabel(keSudut(mouse)); else if (e.button === 0) { tahan = true; H.tebas(); } return; }
    gayaLaptop(false); mouse = null; if (e.clientX < innerWidth * .46 && stik.id === null) { stik.id = e.pointerId; stik.ox = e.clientX; stik.oy = e.clientY; alas.classList.add('pegang'); gerakStik(e); } else if (!bidik) bidik = { id: e.pointerId, titik: { x: e.clientX, y: e.clientY } }; try { bidang.setPointerCapture(e.pointerId); } catch { /* jari sudah lepas */ }
  });
  bidang.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; return; } if (e.pointerId === stik.id) gerakStik(e); else if (bidik && bidik.titik && e.pointerId === bidik.id) bidik.titik = { x: e.clientX, y: e.clientY }; });
  const lepas = e => { if (e.pointerType === 'mouse') { tahan = false; return; } if (e.pointerId === stik.id) lepasStik(); else if (bidik && bidik.titik && e.pointerId === bidik.id) { const a = keSudut(bidik.titik); bidik = null; if (e.type === 'pointerup' && H.hidup()) H.kabel(a); } }; for (const n of ['pointerup', 'pointercancel']) bidang.addEventListener(n, lepas); addEventListener('contextmenu', e => { if (H.hidup() || e.target === bidang) e.preventDefault(); });

  // ---------- tombol kabel: tekan cepat = searah jalan, tahan dan geser = membidik ----------
  const bk = el('#b-kabel'), knop = bk.querySelector('i'); let geser = null;
  const arahCepat = () => { const g = baca(), h = H.tempat(); return Math.hypot(g.x, g.y) > .2 ? Math.atan2(g.y, g.x) : h.hadap; };
  bk.addEventListener('pointerdown', e => { e.preventDefault(); if (!H.hidup()) return; const b = bk.getBoundingClientRect(); geser = { id: e.pointerId, x: b.x + b.width / 2, y: b.y + b.height / 2, ax: e.clientX, ay: e.clientY, jauh: false }; bidik = { id: e.pointerId, a: arahCepat(), cepat: true }; bk.classList.add('tekan'); try { bk.setPointerCapture(e.pointerId); } catch { /* jari sudah lepas */ } });
  bk.addEventListener('pointermove', e => { if (!geser || e.pointerId !== geser.id) return; const dx = e.clientX - geser.ax, dy = e.clientY - geser.ay, d = Math.hypot(dx, dy); if (d > 13) geser.jauh = true; if (geser.jauh && d > 5) { bidik = { id: geser.id, a: Math.atan2(dy, dx) }; const m = Math.min(1, 34 / d); knop.style.transform = `translate(${dx * m}px,${dy * m}px)`; } });
  const lepasKabel = e => { if (!geser || e.pointerId !== geser.id) return; const a = bidik && !bidik.cepat ? bidik.a : arahCepat(); geser = null; bidik = null; knop.style.transform = ''; bk.classList.remove('tekan'); if (e.type === 'pointerup' && H.hidup()) H.kabel(a); }; for (const n of ['pointerup', 'pointercancel']) bk.addEventListener(n, lepasKabel);
  for (const [s, f, t] of [['#b-tebas', 'tebas', 1], ['#b-putar', 'putar'], ['#b-ulti', 'ulti']]) { const b = el(s); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('tekan'); if (t) tahan = true; if (H.hidup()) H[f](); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { b.classList.remove('tekan'); if (t) tahan = false; }); }

  // ---------- papan ketik ----------
  const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (e.target.matches('input') || !H.hidup()) return; if (KEY[e.code]) { gayaLaptop(true); tekan.add(e.code); e.preventDefault(); return; } if (e.repeat) return; const f = { KeyE: 'kabel', Space: 'kabel', KeyQ: 'putar', KeyR: 'ulti', KeyF: 'tebas' }[e.code]; if (!f) return; e.preventDefault(); gayaLaptop(true); if (f === 'kabel') H.kabel(mouse ? keSudut(mouse) : arahCepat()); else H[f](); });
  addEventListener('keyup', e => tekan.delete(e.code));
  function baca() { let x = stik.x, y = stik.y; for (const k of tekan) { x += KEY[k][0]; y += KEY[k][1]; } const d = Math.hypot(x, y); return d > 1 ? { x: x / d, y: y / d } : { x, y }; }
  function bersih() { lepasStik(); tekan.clear(); tahan = false; bidik = geser = null; knop.style.transform = ''; document.querySelectorAll('#tombol .tekan').forEach(b => b.classList.remove('tekan')); } addEventListener('blur', bersih); document.addEventListener('visibilitychange', () => { if (document.hidden) bersih(); });
  return {
    pasang(o) { H = o; }, baca, bersih, getar, get tahan() { return tahan; }, get laptop() { return laptop; },
    // Garis bidik: penuh saat jari menahan, samar saat memakai mouse
    get bidik() { if (bidik) return { a: bidik.titik ? keSudut(bidik.titik) : bidik.cepat ? arahCepat() : bidik.a, kuat: 1 }; return mouse && laptop ? { a: keSudut(mouse), kuat: .42 } : null; }
  };
})();
