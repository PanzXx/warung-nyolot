(() => {
  const box = document.createElement('div'), mini = document.createElement('button'), css = document.createElement('style');
  css.textContent = `
#xt{position:fixed;left:12px;top:60px;width:236px;max-height:calc(100dvh - 16px);z-index:60;display:flex;flex-direction:column;background:#14121b;color:#f3eefc;border:2px solid #ff2fd0;border-radius:12px;font:700 14px 'Barlow Semi Condensed',system-ui,sans-serif;overflow:hidden}#xt[hidden],#xm[hidden]{display:none}
#xt header{display:flex;align-items:center;gap:4px;padding:2px 4px 2px 12px;background:#2a1f38;touch-action:none;cursor:grab}
#xt header b{flex:1;font:400 15px 'Dela Gothic One',sans-serif}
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
  const saklar = (teks, baca, tulis) => { const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = teks; b.setAttribute('role', 'switch'); const lihat = () => b.setAttribute('aria-checked', !!baca()); lihat(); b.onclick = () => { tulis(!baca()); lihat(); }; isi.append(b); };
  // Otaknya di otak.js, baru dimuat waktu pertama dinyalakan. Menekan tombol sendiri mengambil alih sebentar
  const mod = { auto: false }; let otak = null, main = null, tangan = 0, muat = false;
  const ambil = () => { if (muat || typeof Otak !== 'undefined') return; muat = true; const s = document.createElement('script'); s.src = 'js/otak.js?v=1'; s.onerror = () => { muat = false; s.remove(); }; document.head.append(s); };
  Kait.tombol = (S, M, a) => { if (!mod.auto || typeof Otak === 'undefined') { otak = null; return a; } if (!otak || main !== M) { main = M; otak = Otak.buat(S.r, M.G ? Gulung.JEDA : 0); if (M.G) otak.antre.fill(S.P[M.aku].in); tangan = 0; } if (a && S.as !== 1) tangan = 14; if (tangan > 0) { tangan--; Otak.lewat(otak, a); return a; } return Otak.pikir(otak, S, M.aku); };
  saklar('Auto play', () => mod.auto, v => { mod.auto = v; if (v) ambil(); });

  // Posisi: bisa digeser lewat judulnya
  let pos = { x: 12, y: 60 }, grab = null; const kep = box.firstChild, jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  function taruh() { pos.x = jepit(pos.x, 4, Math.max(4, innerWidth - 240)); pos.y = jepit(pos.y, 4, Math.max(4, innerHeight - (box.offsetHeight || 60) - 4)); box.style.left = mini.style.left = pos.x + 'px'; box.style.top = mini.style.top = pos.y + 'px'; }
  kep.onpointerdown = e => { if (e.target.closest('button')) return; grab = { x: e.clientX - pos.x, y: e.clientY - pos.y }; kep.setPointerCapture(e.pointerId); }; kep.onpointermove = e => { if (grab) { pos = { x: e.clientX - grab.x, y: e.clientY - grab.y }; taruh(); } }; kep.onpointerup = kep.onpointercancel = () => { grab = null; };
  addEventListener('resize', () => { if (!box.hidden) taruh(); }); let sejak = 0; const buka = () => { mini.hidden = true; box.hidden = false; sejak = performance.now(); taruh(); };
  box.addEventListener('click', e => { if (performance.now() - sejak < 500) { e.stopPropagation(); e.preventDefault(); } }, true); // jari yang barusan membuka tidak ikut menekan isinya
  kecil.onclick = () => { box.hidden = true; mini.hidden = false; }; tutup.onclick = () => { box.hidden = mini.hidden = true; }; mini.onclick = buka;

  // Dihitung dari letak sentuhannya, bukan dari klik, supaya tetap jalan di iPhone dan tidak menghalangi permainan
  let ketuk = []; const TEMPAT = () => ['#menu h1', '#pilih header h2', '#s' + Main.M.aku], kena = (e, q) => [...document.querySelectorAll(q)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !TEMPAT().some(q => kena(e, q))) return; const now = performance.now(); ketuk = ketuk.filter(t => now - t < 2500); ketuk.push(now);
    if (ketuk.length >= 5) { ketuk = []; setTimeout(() => { if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') buka(); }); }, 300); } // tunggu jarinya diangkat, supaya jendela yang muncul tidak ikut tertekan
  }, true);
})();
