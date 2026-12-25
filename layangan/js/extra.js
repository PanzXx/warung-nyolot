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
  const saklar = (teks, baca, tulis) => { const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = teks; b.setAttribute('role', 'switch'); const lihat = () => b.setAttribute('aria-checked', !!baca()); lihat(); b.onclick = () => { tulis(!baca()); lihat(); }; isi.append(b); };
  const mod = { semua: false, koin: false, gratis: false, waktu: false, nalar: false, licin: false, auto: false }, saklarKu = (t, k, f) => saklar(t, () => mod[k], v => { mod[k] = v; if (f) f(v); Menu.segar(); if (!$('#s-toko').hidden) Menu.toko(); });
  const bacaan = document.createElement('div'); bacaan.style.cssText = 'padding:9px 12px;border-top:1px solid #ffffff1f;line-height:1.35'; saklarKu('Buka semua barang', 'semua'); saklarKu('Koin tak terbatas', 'koin'); saklarKu('Beli gratis', 'gratis'); saklarKu('Waktu berhenti', 'waktu'); saklarKu('Kacamata peluang', 'nalar'); saklarKu('Bot mendadak bego', 'licin'); saklarKu('Auto play', 'auto'); isi.append(bacaan);
  Kait.semua = () => mod.semua; Kait.koin = () => mod.koin ? 999999 : save.cash; Kait.gratis = () => mod.gratis; Kait.waktu = () => mod.waktu && M.mode === 'bot' || mod.auto && (M.mode === 'bot' || !M.its && M.sisa <= .3 && ++sabar < 60); let sabar = 0; /* online: menunggu pilihan lawan paling lama 6 detik lewat waktunya */ Kait.bot = p => mod.licin ? { g: p.g, t: 100 } : p;
  setInterval(() => { bacaan.hidden = !mod.nalar || !M.on || M.fase !== 'pilih' || !M.L; if (bacaan.hidden || box.hidden) return; const p = M.L.pem[0], q = M.L.pem[1], duga = Bot.tebak({ ...M.S, pem: M.L.pem }, 1, []); bacaan.textContent = ''; for (const g of Aturan.GERAK) { const t = Aturan.batas(p, M.w.angin, g); let v = 0; for (const [k, b] of Object.entries(duga)) v += b * Aturan.serang(p, q, { g, t }, { g: k === 'sabet' ? 'kanan' : k, t: 55 }, M.w.angin); const d = document.createElement('p'); d.textContent = `${Aturan.NAMA[g]}: aman ${t}%, rata-rata ${Math.round(v)}`; bacaan.append(d); } }, 300);

  // Main sendiri: tunggu pilihan lawan, lalu jawab dengan penangkalnya
  let giliran = '', sejakG = 0, siap = null; setInterval(() => {
    if (!mod.auto || !M.on || M.akhir || M.fase !== 'pilih' || M.my.lock || diam()) return; const now = performance.now(), k = [M.seed, M.duel, M.log.length].join(); if (k !== giliran) { giliran = k; sejakG = now; siap = null; sabar = 0; }
    if (siap) { if (now > siap) kunci(); return; } if (now - sejakG < 700) return; if (!M.its && M.mode === 'bot') giliranBot(); if (!M.its) { if (sabar >= 55) { const p = Bot.pilih(M.S, M.aku, 'licik', M.hist, M.klaim[1], M.jujur[1] ? .5 : .6); pasangPilihan(p); } return; } pasangPilihan(Bot.balas(M.S, M.aku, M.its));
  }, 100);
  function pasangPilihan(p) { const q = resmi(p); pilih(q.g); setTegang(q.t); siap = performance.now() + 550; }

  const hak = () => { if (typeof Akun === 'undefined' || !Akun.name) return; Akun.role().then(r => { const id = [...Kulit.DAFTAR, ...Kulit.BENANG].map(k => k.id); if (r !== 'admin' || id.every(i => save.owned.includes(i))) return; save.owned = [...new Set([...save.owned, ...id])]; simpan(); Menu.segar(); if (!$('#s-toko').hidden) Menu.toko(); }); }; addEventListener('load', hak); addEventListener('akun-ganti', hak);

  // Posisi: bisa digeser lewat judulnya
  let pos = { x: 12, y: 60 }, grab = null; const kep = box.firstChild, jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  function taruh() { pos.x = jepit(pos.x, 4, Math.max(4, innerWidth - 240)); pos.y = jepit(pos.y, 4, Math.max(4, innerHeight - (box.offsetHeight || 60) - 4)); box.style.left = mini.style.left = pos.x + 'px'; box.style.top = mini.style.top = pos.y + 'px'; }
  kep.onpointerdown = e => { if (e.target.closest('button')) return; grab = { x: e.clientX - pos.x, y: e.clientY - pos.y }; kep.setPointerCapture(e.pointerId); }; kep.onpointermove = e => { if (grab) { pos = { x: e.clientX - grab.x, y: e.clientY - grab.y }; taruh(); } }; kep.onpointerup = kep.onpointercancel = () => { grab = null; };
  addEventListener('resize', () => { if (!box.hidden) taruh(); }); let sejak = 0; const buka = () => { mini.hidden = true; box.hidden = false; sejak = performance.now(); taruh(); };
  box.addEventListener('click', e => { if (performance.now() - sejak < 500) { e.stopPropagation(); e.preventDefault(); } }, true); // jari yang barusan membuka tidak ikut menekan isinya
  kecil.onclick = () => { box.hidden = true; mini.hidden = false; }; tutup.onclick = () => { box.hidden = mini.hidden = true; }; mini.onclick = buka;

  // Dihitung dari letak sentuhannya, bukan dari klik, supaya tetap jalan di iPhone dan tidak menghalangi permainan
  let ketuk = []; const TEMPAT = ['#logo', '#p0 .ket', '#s-profil header h2'], kena = (e, q) => [...document.querySelectorAll(q)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !TEMPAT.some(q => kena(e, q))) return; const now = performance.now(); ketuk = ketuk.filter(t => now - t < 2500); ketuk.push(now);
    if (ketuk.length >= 5) { ketuk = []; setTimeout(() => { if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') buka(); }); }, 300); } // tunggu jarinya diangkat, supaya jendela yang muncul tidak ikut tertekan
  }, true);
})();
