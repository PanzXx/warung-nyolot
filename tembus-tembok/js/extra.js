(() => {
  const box = document.createElement('div'), mini = document.createElement('button'), css = document.createElement('style');
  css.textContent = `
#xt{position:fixed;left:12px;top:130px;width:228px;z-index:8;background:#14121bee;color:#f3eefc;border:2px solid #ff2fd0;border-radius:12px;font:700 14px Nunito,system-ui,sans-serif;overflow:hidden}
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
#xm{position:fixed;z-index:8;width:44px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center}
#xm::after{content:"";width:16px;height:16px;border-radius:50%;background:#ff2fd0;border:2px solid #14121b;opacity:.75}`;
  box.id = 'xt'; box.hidden = true; mini.id = 'xm'; mini.hidden = true; mini.setAttribute('aria-label', 'Buka lagi');
  box.innerHTML = '<header><b>Mod menu</b><button aria-label="Kecilkan">–</button><button aria-label="Tutup">×</button></header>';
  document.head.append(css); document.body.append(box, mini);
  const [small, close] = box.querySelectorAll('header button');

  const row = (text, on) => { const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span>'; b.firstChild.textContent = text; b.onclick = () => on(b); box.append(b); return b; };
  const toggle = (text, key) => { const b = row(text, () => { mod[key] = !mod[key]; b.setAttribute('aria-checked', mod[key]); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', false); b.append(document.createElement('i')); };
  toggle('Tembus pandang', 'wall');
  toggle('Auto aim', 'aim');
  toggle('Lari cepat', 'fast');
  row('Tambah $500', () => { save.cash += 500; store(); drawShop(); });
  const all = row('Buka semua kostum', () => { save.owned = SKINS.map(s => s.id); store(); drawShop(); sync(); });
  function sync() { const done = SKINS.every(s => save.owned.includes(s.id)); all.disabled = done; all.firstChild.textContent = done ? 'Semua kostum terbuka' : 'Buka semua kostum'; }

  const hak = () => { if (typeof Akun === 'undefined' || !Akun.name) return; Akun.role().then(r => { if (r !== 'admin' || SKINS.every(s => save.owned.includes(s.id))) return; save.owned = SKINS.map(s => s.id); store(); drawShop(); sync(); }); }; addEventListener('load', hak); addEventListener('akun-ganti', hak);

  // Posisi: bisa digeser lewat judulnya
  let pos = { x: 12, y: 130 }, grab = null;
  function place() {
    pos.x = clamp(pos.x, 4, Math.max(4, innerWidth - 232)); pos.y = clamp(pos.y, 4, Math.max(4, innerHeight - (box.offsetHeight || 60) - 4));
    box.style.left = mini.style.left = pos.x + 'px'; box.style.top = mini.style.top = pos.y + 'px';
  }
  const head = box.querySelector('header');
  head.onpointerdown = e => { if (e.target.closest('button')) return; grab = { x: e.clientX - pos.x, y: e.clientY - pos.y }; head.setPointerCapture(e.pointerId); };
  head.onpointermove = e => { if (grab) { pos = { x: e.clientX - grab.x, y: e.clientY - grab.y }; place(); } };
  head.onpointerup = head.onpointercancel = () => { grab = null; };
  addEventListener('resize', () => { if (!box.hidden) place(); });
  const open = () => { mini.hidden = true; box.hidden = false; sync(); place(); };
  small.onclick = () => { box.hidden = true; mini.hidden = false; };
  close.onclick = () => { box.hidden = mini.hidden = true; };
  mini.onclick = open;

  // 5 ketukan dalam 2,5 detik
  // Dihitung dari letak sentuhannya, bukan dari klik, supaya tetap jalan di iPhone dan tidak menghalangi permainan
  let taps = [];
  const spots = ['#s-home h1', '.me .who'], over = (e, p) => [...document.querySelectorAll(p)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !spots.some(p => over(e, p))) return; const now = performance.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
    if (taps.length >= 5) { taps = []; if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') open(); }); }
  }, true);
})();
