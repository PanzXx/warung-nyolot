(() => {
  const box = document.createElement('div'), mini = document.createElement('button'), css = document.createElement('style');
  css.textContent = `
#xt{position:fixed;left:12px;top:72px;width:228px;z-index:30;background:#14121bee;color:#f3eefc;border:2px solid #ff2fd0;border-radius:12px;font:700 14px Nunito,system-ui,sans-serif;overflow:hidden}
#xt header{display:flex;align-items:center;gap:4px;padding:2px 4px 2px 12px;background:#2a1f38;touch-action:none;cursor:grab}
#xt header b{flex:1;font:400 17px var(--disp)}
#xt button{background:none;border:0;color:inherit;min-height:44px}
#xt header button{width:40px;font-size:20px;line-height:1}
#xt .r{display:flex;align-items:center;width:100%;padding:0 12px;text-align:left;border-top:1px solid #ffffff1f}
#xt .r span{flex:1}
#xt .r i{width:40px;height:22px;border-radius:11px;background:#4a4458;position:relative;transition:background .12s}
#xt .r i::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .12s}
#xt .r[aria-checked=true] i{background:#ff2fd0}#xt .r[aria-checked=true] i::after{transform:translateX(18px)}
#xt button:hover{background:#ffffff14}#xt .r:disabled{opacity:.55}
#xm{position:fixed;z-index:30;width:44px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center}
#xm::after{content:"";width:12px;height:12px;border-radius:50%;background:#24140f;opacity:.55}
#xt .r:not([role]) span{padding:9px 0}#xt .r b{font:400 17px var(--disp);color:#ff7be3}`;
  box.id = 'xt'; box.hidden = true; mini.id = 'xm'; mini.hidden = true; mini.setAttribute('aria-label', 'Buka lagi');
  box.innerHTML = '<header><b>Mod menu</b><button aria-label="Kecilkan">–</button><button aria-label="Tutup">×</button></header>'; document.head.append(css); document.body.append(box, mini);
  const [small, close] = box.querySelectorAll('header button'), mod = { kick: false, keep: false, full: false };
  const toggle = (text, key) => { const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = text; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', mod[key]); b.onclick = () => { mod[key] = !mod[key]; b.setAttribute('aria-checked', mod[key]); }; box.append(b); };
  toggle('Arah tendangan lawan', 'kick'); toggle('Arah loncat kiper', 'keep'); toggle('Tampilkan jangkauan', 'full');
  const info = document.createElement('div'); info.className = 'r'; info.innerHTML = '<span></span><b></b>'; box.append(info); const tell = (a, b = '') => { setText(info.firstChild, a); setText(info.lastChild, b); };

  // Penanda digambar di gawang. Begitu lawan mengunci, titik tendangannya dihitung persis sampai belokan bolanya
  Hook.frame = () => {
    const it = M.its, on = M.on && M.phase === 'pick', r = on ? role(1) : ''; if (!on || !(r === 'kick' ? mod.kick : mod.keep)) { View.mark(null); tell(!mod.kick && !mod.keep ? 'Belum aktif' : on ? 'Giliran ini mati' : 'Nunggu giliran'); return; }
    if (!it.set) { View.mark(null); tell('Lawan belum milih'); return; }
    let p = it.lock || it, note = ''; const B = Rules.BALLS[M.ball], lem = M.fx.lem ? .58 : 1;
    if (r === 'kick' && it.lock) { const o = Rules.solve(it.lock, { x: 9, y: 9 }, M.ball, M.seed, M.n, M.mak); p = o; note = o.type === 'goal' ? '' : 'Meleset!'; }
    View.mark(p, mod.full ? r === 'kick' ? [.5, .4] : [1.12 * B.reach * lem, .92 * B.reach * lem] : null); const s = Rules.zone(p.x); tell(it.lock ? 'Terkunci' : 'Masih bisa pindah', note || (s === 0 ? 'Tengah' : sideOf(s, 0) === 'kiri' ? 'Kiri' : 'Kanan'));
  };

  // Posisi: bisa digeser lewat judulnya
  let pos = { x: 12, y: 72 }, grab = null;
  function place() {
    pos.x = clamp(pos.x, 4, Math.max(4, innerWidth - 232)); pos.y = clamp(pos.y, 4, Math.max(4, innerHeight - (box.offsetHeight || 60) - 4));
    box.style.left = mini.style.left = pos.x + 'px'; box.style.top = mini.style.top = pos.y + 'px';
  }
  const head = box.querySelector('header');
  head.onpointerdown = e => { if (e.target.closest('button')) return; grab = { x: e.clientX - pos.x, y: e.clientY - pos.y }; head.setPointerCapture(e.pointerId); };
  head.onpointermove = e => { if (grab) { pos = { x: e.clientX - grab.x, y: e.clientY - grab.y }; place(); } };
  head.onpointerup = head.onpointercancel = () => { grab = null; };
  addEventListener('resize', () => { if (!box.hidden) place(); });
  const open = () => { mini.hidden = true; box.hidden = false; place(); };
  small.onclick = () => { box.hidden = true; mini.hidden = false; };
  close.onclick = () => { box.hidden = mini.hidden = true; };
  mini.onclick = open;

  // 5 ketukan dalam 2,5 detik
  // Dihitung dari letak sentuhannya, bukan dari klik, supaya tetap jalan di iPhone dan tidak menghalangi permainan
  let taps = [];
  const spots = ['#s-home h1', '#bar0', '#score'], over = (e, p) => [...document.querySelectorAll(p)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !spots.some(p => over(e, p))) return; const now = performance.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
    if (taps.length >= 5) { taps = []; if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') open(); }); }
  }, true);
})();
