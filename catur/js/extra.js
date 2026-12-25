(() => {
  const box = document.createElement('div'), mini = document.createElement('button'), css = document.createElement('style'), bar = document.createElement('div');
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
#xm::after{content:"";width:12px;height:12px;border-radius:50%;background:#0d2a24;opacity:.55}
#xt .r:not([role]) span{padding:9px 0}#xt .r b{font:400 17px var(--disp);color:#ff7be3}
#xb{position:absolute;left:-4px;top:0;bottom:0;width:4px;z-index:2;background:#2f2438;pointer-events:none}#xb i{position:absolute;left:0;right:0;bottom:0;background:#fff;transition:height .3s}`;
  box.id = 'xt'; box.hidden = true; mini.id = 'xm'; mini.hidden = true; mini.setAttribute('aria-label', 'Buka lagi'); bar.id = 'xb'; bar.hidden = true; bar.innerHTML = '<i></i>';
  box.innerHTML = '<header><b>Mod menu</b><button aria-label="Kecilkan">–</button><button aria-label="Tutup">×</button></header>';
  document.head.append(css); document.body.append(box, mini); document.querySelector('#frame').append(bar);
  const [small, close] = box.querySelectorAll('header button'), mod = { tip: false, loud: false, soft: true, bar: false };

  const toggle = (text, key) => {
    const b = document.createElement('button'); b.className = 'r'; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = text; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', mod[key]);
    b.onclick = () => { mod[key] = !mod[key]; b.setAttribute('aria-checked', mod[key]); const g = Many.on ? Many.G : M; if (key === 'loud' && g.hint) { g.hint.loud = mod.loud; draw(); Many.draw(); } else turn(); }; box.append(b);
  };
  toggle('Petunjuk langkah', 'tip'); toggle('Petunjuk mencolok', 'loud'); toggle('Main halus', 'soft'); toggle('Bilah peluang', 'bar');
  const info = document.createElement('div'); info.className = 'r'; info.innerHTML = '<span></span><b></b>'; box.append(info);
  const tell = (a, b = '') => { info.firstChild.textContent = a; info.lastChild.textContent = b; };
  tell('Belum aktif');

  // Dihitung ulang tiap giliran. Lawan bot: hanya di giliranku, supaya tidak berebut engine dengan bot
  let run = 0;
  async function turn() {
    const id = ++run, use = mod.tip || mod.bar; bar.hidden = !mod.bar || !M.on;
    if (M.hint) { M.hint = null; draw(); }
    if (Many.on) { crowd(id); return; }
    if (!use || !M.on || M.over) { Engine.cancel('hint'); tell(use ? 'Siap' : 'Belum aktif'); return; }
    const mine = myTurn(); if (!mine && (M.mode === 'bot' || !mod.bar)) { Engine.cancel('hint'); return; }
    tell('Menghitung…'); const left = M.min ? leftNow(0) : 6e4; let r = null;
    try { r = await Engine.ask('hint', { moves: M.uci.slice(), ms: Math.max(80, Math.min(800, left / 50)), multi: 3 }); } catch { if (id === run) tell('Engine gagal dimuat'); return; }
    if (id !== run || !r || !r.lines.length) return;
    const top = r.lines[0], cp = mine ? top.cp : -top.cp, win = Math.round(100 / (1 + Math.exp(-.00368 * cp))); bar.firstChild.style.height = win + '%'; tell('Peluang menang', win + '%');
    if (!mine || !mod.tip) return;
    // Main halus: sesekali pilih langkah kedua atau ketiga yang masih hampir sama bagusnya, dan jangan pernah membuang kemenangan
    let m = top.m; if (mod.soft && top.mate == null) { const near = r.lines.filter(l => top.cp - l.cp <= (top.cp > 300 ? 90 : 35)); if (Math.random() < .35) m = near[Math.floor(Math.random() * near.length)].m; }
    M.hint = { from: m.slice(0, 2), to: m.slice(2, 4), loud: mod.loud }; draw();
  }
  // Papan 3 dan 4 pemain memakai otak bot, dan hanya petunjuk langkah yang tersedia
  async function crowd(id) {
    const G = Many.G; bar.hidden = true; if (G.hint) { G.hint = null; Many.draw(); } if (!mod.tip || G.over) { tell(mod.bar && !mod.tip ? 'Bilah hanya 2 pemain' : 'Belum aktif'); return; } if (!Many.myTurn()) { tell('Siap'); return; }
    tell('Menghitung…'); const left = G.min ? G.left[G.me] : 6e4, m = await Brain.ask(G.s, mod.soft && Math.random() < .2 ? 'hard' : 'hell', Math.max(80, Math.min(900, left / 40)));
    if (id !== run || !m || !Many.myTurn()) return; tell('Langkah siap'); G.hint = { from: m[0], to: m[1], loud: mod.loud }; Many.draw();
  }
  Hook.turn = turn;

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
  const spots = ['#s-home h1', '#bar0', '#mine'], over = (e, p) => [...document.querySelectorAll(p)].some(n => { const r = n.getBoundingClientRect(); return r.width && e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
  addEventListener('pointerdown', e => {
    if (document.querySelector('dialog[open]') || box.contains(e.target) || !spots.some(p => over(e, p))) return; const now = performance.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
    if (taps.length >= 5) { taps = []; if (typeof Akun === 'undefined') return; if (!Akun.name) Akun.login(); else Akun.role().then(r => { if (r === 'admin') open(); }); }
  }, true);
})();
