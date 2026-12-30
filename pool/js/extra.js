(() => {
  const box = document.createElement('div'), mini = document.createElement('button'), css = document.createElement('style');
  css.textContent = `
#xt{position:fixed;left:12px;top:60px;width:236px;max-height:calc(100dvh - 16px);z-index:60;display:flex;flex-direction:column;background:#14121b;color:#f3eefc;border:2px solid #ff2fd0;border-radius:12px;font:700 14px Nunito,system-ui,sans-serif;overflow:hidden}#xt[hidden],#xm[hidden]{display:none}
#xt header{display:flex;align-items:center;gap:4px;padding:2px 4px 2px 12px;background:#2a1f38;touch-action:none;cursor:grab}
#xt header b{flex:1;font:400 17px "Lilita One",sans-serif}
#xt button{background:none;border:0;color:inherit;font:inherit;min-height:42px;cursor:pointer}
#xt header button{width:40px;font-size:20px;line-height:1}
#xt div{overflow:auto;overscroll-behavior:contain}
#xt .r{display:flex;align-items:center;width:100%;padding:0 12px;text-align:left;border-top:1px solid #ffffff1f}
#xt .r span{flex:1}
#xt .r i{width:40px;height:22px;border-radius:11px;background:#4a4458;position:relative;transition:background .12s}
#xt .r i::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .12s}
#xt .r[aria-checked=true] i{background:#ff2fd0}#xt .r[aria-checked=true] i::after{transform:translateX(18px)}
#xt button:hover{background:#ffffff14}
#xm{position:fixed;z-index:60;width:44px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center}
#xm::after{content:"";width:12px;height:12px;border-radius:50%;background:#ff2fd0;opacity:.6}`;
  box.id = 'xt'; box.hidden = true; mini.id = 'xm'; mini.hidden = true; mini.setAttribute('aria-label', 'Buka lagi');
  box.innerHTML = '<header><b>Mod menu</b><button aria-label="Kecilkan">–</button><button aria-label="Tutup">×</button></header><div></div>'; document.head.append(css); document.body.append(box, mini);
  const isi = box.lastChild, [kecil, tutup] = box.querySelectorAll('header button');
  const lampu = [], saklar = (teks, baca, tulis) => { const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = teks; b.setAttribute('role', 'switch'); const lihat = () => b.setAttribute('aria-checked', !!baca()); lihat(); lampu.push(lihat); b.onclick = () => { tulis(!baca()); lihat(); }; isi.append(b); };
  const dompet = (teks, k) => saklar(teks, () => Dompet.mod[k], v => Dompet.atur(k, v)), main = (teks, k) => saklar(teks, () => Game.Mod[k], v => { Game.Mod[k] = v; });
  dompet('Buka semua stik', 'semua'); dompet('Koin tak terbatas', 'koin'); dompet('Beli stik gratis', 'gratis'); main('Bantuan lintasan', 'lintas'); main('Prediksi bank shot', 'bank'); main('Wawasan fisika', 'fisika'); main('Miracle ball', 'pecah');

  // Main sendiri: pencarinya jalan di Worker, lalu bidikan, putaran, dan tenaganya digerakkan seperti orang
  let gaya = '', kerja = [], tugas = null, nomor = 0; const info = document.createElement('p'); info.hidden = true; info.style.cssText = 'margin:0;padding:9px 12px;border-top:1px solid #ffffff1f'; const tulis = t => { info.hidden = !gaya; info.textContent = t; };
  const mode = (teks, k) => saklar(teks, () => gaya === k, v => { gaya = v ? k : ''; tugas = null; for (const b of isi.querySelectorAll('[data-auto]')) b.setAttribute('aria-checked', b.dataset.auto === gaya); if (gaya) siapkan(); else { for (const w of kerja) w.terminate(); kerja = []; } tulis('Nunggu giliran'); }), tandai = k => { isi.lastChild.dataset.auto = k; };
  mode('Auto play agresif', 'agresif'); tandai('agresif'); mode('Auto play freestyle', 'freestyle'); tandai('freestyle'); isi.append(info);
  function siapkan() {
    if (kerja.length) return; const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)), v = (document.querySelector('script[src*="extra.js"]').src.split('?')[1] || '');
    for (let i = 0; i < n; i++) { const w = new Worker('js/otak.js?' + v); w.onmessage = e => { const T = tugas; if (!T || e.data.id !== T.id) return; T.hasil.push(e.data); T.sisa--; }; w.onerror = () => { kerja = kerja.filter(q => q !== w); if (tugas) tugas.sisa--; }; kerja.push(w); }
  }
  const lurus = u => (u = jepit(u, 0, 1), u * u * (3 - 2 * u));
  function langkah() {
    const G = Game.G; if (!gaya || !G || G.menang >= 0 || G.giliran !== Game.aku || Game.sibuk) { if (tugas) { tugas = null; tulis('Nunggu giliran'); } return; }
    if (!tugas || tugas.G !== G) { if (!kerja.length) return tulis('Pencarinya gagal dimuat'); tugas = { G, id: ++nomor, sisa: kerja.length, hasil: [], mulai: 0, t: performance.now() }; for (const w of kerja) w.postMessage({ id: nomor, G, gaya, ms: 1800 }); tulis('Mikir...'); return; }
    const T = tugas, now = performance.now(); if (!T.hasil.length || T.sisa > 0 && now - T.t < 14000) return; if (!Game.bebas) { T.mulai = 0; return; }
    if (!T.mulai) { T.pilih = T.hasil.reduce((a, b) => b.skor > a.skor ? b : a); T.mulai = now; const q = T.pilih.tem, c = q.cx === undefined ? null : { x: q.cx, y: q.cy }, p = Game.aim.putih || G.b[0]; T.dari = Game.aim.a; T.p0 = { x: p.x, y: p.y }; T.c = c; let s = Math.atan2(q.dy, q.dx) - T.dari; T.putar = Math.atan2(Math.sin(s), Math.cos(s)); Ui.putaran(q.sx, -q.sy); tulis(T.pilih.trik ? `Trik ${T.pilih.trik} pantulan` : T.pilih.skor > 0 ? 'Masuk ini' : 'Kunci lawan dulu'); }
    const q = T.pilih.tem, t = (now - T.mulai) / 1000, geser = T.c ? .5 : 0; if (T.c) { const u = lurus(t / .45); Game.aim.putih = { x: T.p0.x + (T.c.x - T.p0.x) * u, y: T.p0.y + (T.c.y - T.p0.y) * u }; }
    Game.aim.a = T.dari + T.putar * lurus((t - geser) / .7); Game.aim.power = q.v * lurus((t - geser - .75) / .55); Ui.tenaga(Game.aim.power); if (t < geser + 1.4) return;
    if (T.c) Game.aim.putih = { ...T.c }; Game.aim.power = q.v; tugas = null; Game.tembak(q); Ui.putaran(0, 0);
  }
  setInterval(langkah, 16);

  let tahap = 0, admin = false; const penuhi = () => { const t = Dompet.online ? 2 : 1; if (!admin || tahap >= t) return; tahap = t; if (Skin.DAFTAR.some(s => !Dompet.get().kulit[s.id]) || Dompet.mod.semua) Dompet.atur('semua', true); }; Dompet.on(penuhi);
  const hak = () => { if (typeof Akun === 'undefined') return; if (!Akun.name) { if (admin) { admin = false; tahap = 0; Dompet.atur('semua', false); } return; } Akun.role().then(r => { admin = r === 'admin'; penuhi(); }); }; addEventListener('load', hak); addEventListener('akun-ganti', hak);

  // Posisi: bisa digeser lewat judulnya
  let pos = { x: 12, y: 60 }, grab = null; const kep = box.firstChild, jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  function taruh() { pos.x = jepit(pos.x, 4, Math.max(4, innerWidth - 240)); pos.y = jepit(pos.y, 4, Math.max(4, innerHeight - (box.offsetHeight || 60) - 4)); box.style.left = mini.style.left = pos.x + 'px'; box.style.top = mini.style.top = pos.y + 'px'; }
  kep.onpointerdown = e => { if (e.target.closest('button')) return; grab = { x: e.clientX - pos.x, y: e.clientY - pos.y }; kep.setPointerCapture(e.pointerId); }; kep.onpointermove = e => { if (grab) { pos = { x: e.clientX - grab.x, y: e.clientY - grab.y }; taruh(); } }; kep.onpointerup = kep.onpointercancel = () => { grab = null; };
  addEventListener('resize', () => { if (!box.hidden) taruh(); }); let sejak = 0; const buka = () => { for (const f of lampu) f(); mini.hidden = true; box.hidden = false; sejak = performance.now(); taruh(); };
  box.addEventListener('click', e => { if (performance.now() - sejak < 500) { e.stopPropagation(); e.preventDefault(); } }, true); // jari yang barusan membuka tidak ikut menekan isinya
  kecil.onclick = () => { box.hidden = true; mini.hidden = false; }; tutup.onclick = () => { box.hidden = mini.hidden = true; }; mini.onclick = buka;

  // Dihitung dari letak sentuhannya, bukan dari klik, supaya tetap jalan di iPhone dan tidak menghalangi permainan
  let ketuk = []; const TEMPAT = ['#logo', '#p0', '#chip', '#s-profil .kepala h2'], kena = (e, q) => [...document.querySelectorAll(q)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !TEMPAT.some(q => kena(e, q))) return; const now = performance.now(); ketuk = ketuk.filter(t => now - t < 2500); ketuk.push(now);
    if (ketuk.length >= 5) { ketuk = []; setTimeout(() => { if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') buka(); }); }, 300); } // tunggu jarinya diangkat, supaya jendela yang muncul tidak ikut tertekan
  }, true);
})();
