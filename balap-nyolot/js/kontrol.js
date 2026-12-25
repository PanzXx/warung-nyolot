// Kendali. HP: dua tombol panah = belok, tombol api = boost, satu lagi rem, gas otomatis. Laptop: A D atau panah = setir, spasi = boost, S = rem.
const Kontrol = (() => {
  const el = s => document.querySelector(s), tekan = new Set(), tahan = { boost: new Set(), rem: new Set() }; let H = { hidup: () => false }, halus = 0, laptop = matchMedia('(hover:hover) and (pointer:fine)').matches; const A = () => Grafis.D;
  const gaya = v => { laptop = v; document.documentElement.classList.toggle('laptop', v); }; gaya(laptop);
  const getar = p => { if (A().getar && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); };
  // ---------- dua tombol panah ----------
  // Sentuhannya diterima bidang penuh di belakang tombol, jadi jempol yang meleset tetap kena. Kiri atau kanan ditentukan garis tengah kedua panah:
  // jari yang bergeser melewati garis itu langsung pindah arah tanpa diangkat. Dua jari sekaligus: yang terakhir menekan yang dipakai, lalu kembali ke jari satunya.
  const bidang = el('#sentuh'), panah = el('#panah'), P = [[-1, el('#p-kiri')], [1, el('#p-kanan')]], jari = new Map(), putar = Setir.baru(); let tengah = 0, urut = 0;
  const arah = () => { let a = 0, n = -1; for (const j of jari.values()) if (j.n > n) { n = j.n; a = j.a; } return a; }, nyala = () => { const a = arah(); for (const [k, e] of P) e.classList.toggle('tekan', k === a); };
  const lepas = e => { if (jari.delete(e.pointerId)) nyala(); };
  bidang.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); gaya(false); const r = panah.getBoundingClientRect(), kiri = A().sisi === 'kiri'; tengah = r.left + r.width / 2;
    if ((kiri ? e.clientX > Math.max(innerWidth * .5, r.right + 24) : e.clientX < Math.min(innerWidth * .5, r.left - 24)) || e.clientY < Math.min(r.top - 90, innerHeight * .45)) return;
    jari.set(e.pointerId, { a: e.clientX < tengah ? -1 : 1, n: ++urut }); nyala(); try { bidang.setPointerCapture(e.pointerId); } catch { /* jari sudah lepas */ }
  });
  bidang.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; const a = e.clientX < tengah - 6 ? -1 : e.clientX > tengah + 6 ? 1 : j.a; if (a !== j.a) { j.a = a; j.n = ++urut; nyala(); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bidang.addEventListener(n, lepas);
  for (const k of ['boost', 'rem']) { const b = el('#b-' + k); b.addEventListener('pointerdown', e => { e.preventDefault(); tahan[k].add(e.pointerId); b.classList.add('tekan'); if (e.pointerType !== 'mouse') gaya(false); try { b.setPointerCapture(e.pointerId); } catch { /* jari sudah lepas */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { tahan[k].delete(e.pointerId); if (!tahan[k].size) b.classList.remove('tekan'); }); }
  addEventListener('contextmenu', e => { if (H.hidup()) e.preventDefault(); });
  // ---------- papan ketik ----------
  const PETA = { KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'boost', ShiftLeft: 'boost', KeyW: 'boost', ArrowUp: 'boost', KeyS: 'rem', ArrowDown: 'rem' };
  addEventListener('keydown', e => { if (e.target.matches('input') || !H.hidup() || !PETA[e.code]) return; e.preventDefault(); if (!laptop) gaya(true); tekan.add(e.code); }); addEventListener('keyup', e => tekan.delete(e.code));
  const ada = k => { for (const c of tekan) if (PETA[c] === k) return true; return false; };
  // Papan ketik: setirnya berputar pelan ke sana. Tombol panah di layar: Setir, lengkap dengan bantuannya
  function baca(dt) {
    const t = (ada('kanan') ? 1 : 0) - (ada('kiri') ? 1 : 0), laju = t === 0 ? 9 : Math.sign(t) !== Math.sign(halus) ? 11 : 4.6 * A().peka / 100; halus += Math.max(-laju * dt, Math.min(laju * dt, t - halus));
    const m = { belok: halus, boost: ada('boost') || tahan.boost.size > 0, rem: ada('rem') || tahan.rem.size > 0 }, p = Setir.maju(putar, laptop ? 0 : arah(), dt, A().peka / 100); if (laptop) return m;
    m.belok = Math.max(-1, Math.min(1, p + halus)); m.bantu = Setir.K.bantu; m.lurus = Setir.K.lurus; m.miring = Setir.K.miring; return m;
  }
  function bersih() { jari.clear(); nyala(); Object.assign(putar, Setir.baru()); tekan.clear(); halus = 0; for (const k in tahan) { tahan[k].clear(); el('#b-' + k).classList.remove('tekan'); } } addEventListener('blur', bersih); document.addEventListener('visibilitychange', () => { if (document.hidden) bersih(); });
  const rupa = () => { const h = document.documentElement; h.classList.toggle('kidal', A().sisi === 'kanan'); h.style.setProperty('--u', { kecil: .86, sedang: 1, besar: 1.18 }[A().besar]); }; rupa();
  return { rupa, pasang(o) { H = o; }, baca, bersih, getar, get laptop() { return laptop; } };
})();
