// Papan: menggambar bidak, sorotan, animasi, dan membaca sentuhan. Tidak tahu aturan catur;
// main.js yang memberi tahu bidak mana yang boleh dipegang dan ke mana boleh pergi.
const Board = (() => {
  const root = document.querySelector('#board'), marks = document.createElement('div'), layer = document.createElement('div'), coords = document.createElement('div');
  marks.className = 'marks'; layer.className = 'layer'; coords.className = 'coords'; const sign = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sign.setAttribute('viewBox', '0 0 8 8'); sign.setAttribute('class', 'panah'); root.append(coords, marks, layer, sign);
  const F = 'abcdefgh', still = matchMedia('(prefers-reduced-motion:reduce)');
  let flip = false, on = { can: () => false, targets: () => [], go() {}, empty() {} }, men = {}, sel = '', drag = null, extra = {}, panic = '', moods = {}, lumps = {};

  // Panah besar dari tengah kotak a ke tengah kotak z. s = lebar satu kotak
  const arrow = (a, z, s) => { const d = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, u = [(z[0] - a[0]) / d, (z[1] - a[1]) / d], w = s * .1, h = s * .27, e = d - s * .42, at = (k, v) => ((a[0] + u[0] * k - u[1] * v).toFixed(3) + ' ' + (a[1] + u[1] * k + u[0] * v).toFixed(3)); return `<path stroke-width="${(s * .07).toFixed(3)}" stroke-linejoin="round" d="M${at(s * .1, -w)}L${at(e, -w)}L${at(e, -h)}L${at(d + s * .04, 0)}L${at(e, h)}L${at(e, w)}L${at(s * .1, w)}Z"/>`; };
  // Kotak <-> posisi di layar (0..7 dari kiri atas)
  const xy = sq => { const x = F.indexOf(sq[0]), y = 8 - sq[1]; return flip ? [7 - x, 7 - y] : [x, y]; };
  const sqAt = (cx, cy) => { const r = root.getBoundingClientRect(), x = Math.floor((cx - r.left) / r.width * 8), y = Math.floor((cy - r.top) / r.height * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return ''; return flip ? F[7 - x] + (y + 1) : F[x] + (8 - y); };
  const put = (e, sq) => { const [x, y] = xy(sq); e.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
  const skin = m => { m.el.style.backgroundImage = `url("${Pieces.uri(m.c, m.t, m.sq === panic ? 'p' : moods[m.c] || 'n', m.t === 'k' ? lumps[m.c] || 0 : 0)}")`; };
  const dizzy = (m, mood) => { m.el.style.backgroundImage = `url("${Pieces.uri(m.c, m.t, mood)}")`; };
  function man(sq, c, t) { const el = document.createElement('div'); el.className = 'man'; const m = { el, sq, c, t }; skin(m); put(el, sq); layer.append(el); return m; }

  // Bidak yang dimakan terlempar dari papan sambil berputar
  function fling(m, dir) {
    const e = m.el; if (still.matches) { e.remove(); return; }
    e.style.backgroundImage = `url("${Pieces.uri(m.c, m.t, 'x')}")`; e.classList.add('dead');
    const [x, y] = xy(m.sq), s = dir || (Math.random() < .5 ? -1 : 1), far = 90 + Math.random() * 130, base = `translate(${x * 100}%,${y * 100}%)`;
    const a = e.animate([{ transform: base + ' rotate(0) scale(1)', opacity: 1 }, { transform: `${base} translate(${s * far * .5}%,-150%) rotate(${s * 300}deg) scale(1.25)`, opacity: 1, offset: .4, easing: 'ease-in' }, { transform: `${base} translate(${s * far}%,260%) rotate(${s * 760}deg) scale(.9)`, opacity: 0 }], { duration: 950, easing: 'ease-out' });
    a.onfinish = a.oncancel = () => e.remove();
  }

  // Samakan papan dengan `map` (kotak -> {c,t}). move = langkah terakhir, supaya bidak yang benar yang bergeser
  function sync(map, { move = null, calm = false, fx = false, instant = false } = {}) {
    const gone = [], next = {}; let act = null, was = '';
    for (const sq in men) { const m = men[sq], w = map[sq]; if (w && w.c === m.c && w.t === m.t && !(move && move.from === sq)) next[sq] = m; else gone.push(m); }
    const take = (m, sq) => { gone.splice(gone.indexOf(m), 1); m.sq = sq; if (m.t !== map[sq].t) { m.t = map[sq].t; } next[sq] = m; skin(m); if (drag && drag.m === m) return; if (m.anim) m.anim.cancel(); m.el.classList.toggle('jump', instant || still.matches || m === act); put(m.el, sq); };
    if (move) { const m = gone.find(g => g.sq === move.from); if (m && map[move.to] && map[move.to].c === m.c) { if (next[move.to]) { gone.push(next[move.to]); delete next[move.to]; } if (fx && Brawl.ok()) { act = m; was = m.sq; } take(m, move.to); } }
    for (const sq in map) {
      if (next[sq]) continue; const w = map[sq], same = gone.filter(g => g.c === w.c && g.t === w.t);
      if (same.length && !calm) { const d = g => Math.hypot(F.indexOf(g.sq[0]) - F.indexOf(sq[0]), g.sq[1] - sq[1]); take(same.sort((a, b) => d(a) - d(b))[0], sq); } else next[sq] = man(sq, w.c, w.t);
    }
    const prey = act && gone.filter(g => g.c !== act.c).sort((a, b) => (b.sq === act.sq) - (a.sq === act.sq))[0], held = instant || act && drag && drag.m === act;
    for (const m of gone) { if (drag && drag.m === m) stopDrag(); if (m.anim) m.anim.cancel(); if (m === prey) Brawl.hit(drag && drag.m === act ? null : act, m, { t: move.piece || act.t, base: xy(m.sq), from: xy(was), look: dizzy, box: layer, at: xy(m.sq).map((v, i) => (v + (i ? .1 : .5)) * 12.5), dragged: held }); else if (fx) fling(m); else m.el.remove(); }
    men = next; if (sel && !men[sel]) sel = '';
  }

  // Sorotan. state: {last:[a,b], check:sq, pre:[[a,b]..], hint:{from,to,loud}, arrow:[a,b]}
  function mark(state) {
    if (state) extra = state;
    const out = [], add = (sq, cls) => { const [x, y] = xy(sq); out.push(`<i class="${cls}" style="left:${x * 12.5}%;top:${y * 12.5}%"></i>`); };
    (extra.last || []).forEach(s => add(s, 'last')); (extra.pre || []).forEach(([a, b]) => { add(a, 'pre'); add(b, 'pre'); });
    if (extra.check) add(extra.check, 'chk');
    if (sel) { add(sel, 'sel'); for (const t of on.targets(sel)) add(t, men[t] ? 'cap' : 'dot'); }
    if (drag && drag.over) add(drag.over, 'over');
    if (extra.hint) { const c = extra.hint.loud ? 'tip loud' : 'tip'; add(extra.hint.from, c); add(extra.hint.to, c + ' end'); }
    marks.innerHTML = out.join(''); sign.innerHTML = extra.arrow ? arrow(...extra.arrow.map(q => xy(q).map(v => v + .5)), 1) : '';
    const now = extra.check || ''; if (now !== panic) { const old = panic; panic = now; for (const s of [old, now]) if (men[s]) skin(men[s]); }
  }

  // ---------- sentuhan ----------
  function stopDrag() { if (!drag) return; const m = drag.m; drag = null; m.el.classList.remove('held', 'finger'); m.el.classList.add('jump'); put(m.el, m.sq); }
  root.addEventListener('pointerdown', e => {
    if (e.button === 2) { e.preventDefault(); sel = ''; stopDrag(); on.empty(); mark(); return; }
    if (e.button || drag) return;
    const sq = sqAt(e.clientX, e.clientY); if (!sq) return; e.preventDefault();
    if (sel && sel !== sq && !on.can(sq) && on.targets(sel).includes(sq)) { const from = sel; sel = ''; on.go(from, sq, false); mark(); return; }
    if (!on.can(sq)) { const had = sel; sel = ''; if (!had) on.empty(); mark(); return; }
    const again = sel === sq; sel = sq; drag = { m: men[sq], id: e.pointerId, x: e.clientX, y: e.clientY, live: false, again, over: '', touch: e.pointerType !== 'mouse' };
    try { root.setPointerCapture(e.pointerId); } catch { /* pointer sudah lepas */ }
    mark();
  });
  root.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.live) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; drag.live = true; if (drag.m.anim) drag.m.anim.cancel(); drag.m.el.classList.add('held'); drag.m.el.classList.remove('jump'); if (drag.touch) drag.m.el.classList.add('finger'); }
    const r = root.getBoundingClientRect(), s = r.width / 8; // di HP bidak diangkat sedikit di atas jari
    drag.m.el.style.transform = `translate(${e.clientX - r.left - s / 2}px,${e.clientY - r.top - s / 2 - (drag.touch ? s * .75 : 0)}px) scale(${drag.touch ? 1.7 : 1.12})`;
    const over = sqAt(e.clientX, e.clientY); if (over !== drag.over) { drag.over = over; mark(); }
  });
  const drop = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag, from = d.m.sq, to = sqAt(e.clientX, e.clientY);
    if (!d.live) { drag = null; if (d.again) sel = ''; mark(); return; }
    const ok = e.type === 'pointerup' && to && to !== from && on.targets(from).includes(to);
    stopDrag(); if (ok) { sel = ''; on.go(from, to, true); } mark();
  };
  root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop);
  root.addEventListener('contextmenu', e => e.preventDefault());

  function turn(black) {
    flip = black; for (const s in men) { men[s].el.classList.add('jump'); put(men[s].el, s); }
    coords.innerHTML = [...F].map((f, i) => `<b class="${i % 2 ? 'dk' : 'lt'}" style="left:${i * 12.5}%;bottom:0">${flip ? F[7 - i] : f}</b>`).join('') + [...F].map((_, i) => `<b class="n ${i % 2 ? 'lt' : 'dk'}" style="top:${i * 12.5}%">${flip ? i + 1 : 8 - i}</b>`).join('');
    mark();
  }
  turn(false);
  return {
    sync, mark, turn, xy, clear() { sel = ''; stopDrag(); mark(); }, reset() { sel = ''; stopDrag(); Object.values(men).forEach(m => m.el.remove()); men = {}; panic = ''; moods = {}; lumps = {}; extra = {}; marks.textContent = ''; layer.textContent = ''; sign.textContent = ''; }, arrow,
    // Raja yang rebah berdiri lagi (dipakai sebelum melihat riwayat)
    stand() { for (const m of Object.values(men)) { m.el.getAnimations().forEach(a => { if (!(a instanceof CSSTransition)) a.cancel(); }); skin(m); } },
    // Muka seluruh pasukan (n biasa, s sombong, p panik) dan benjol rajanya
    mood(m, l) { if (m.w === moods.w && m.b === moods.b && l.w === lumps.w && l.b === lumps.b) return; moods = m; lumps = l; Object.values(men).forEach(skin); },
    // Satu bidak di dekat (x, y) jatuh disenggol kucing, lalu berdiri lagi
    knock(x, y) { const m = Object.values(men).filter(m => !m.anim && !(drag && drag.m === m)).sort((a, b) => Math.hypot(xy(a.sq)[0] - x, xy(a.sq)[1] - y) - Math.hypot(xy(b.sq)[0] - x, xy(b.sq)[1] - y))[0]; if (!m || !Brawl.ok()) return; const [a, b] = xy(m.sq), t = `translate(${a * 100}%,${b * 100}%)`; m.el.animate([{ transform: t }, { transform: t + ' translateY(10%) rotate(96deg)', offset: .22 }, { transform: t + ' translateY(10%) rotate(88deg)', offset: .75 }, { transform: t }], { duration: 1500, easing: 'ease-in-out' }); },
    listen(h) { on = h; }, get selected() { return sel; },
    // Raja yang kalah rebah
    topple(sq) { const m = men[sq]; if (!m) return; m.el.style.backgroundImage = `url("${Pieces.uri(m.c, m.t, 'x')}")`; const [x, y] = xy(sq), b = `translate(${x * 100}%,${y * 100}%)`; m.el.animate([{ transform: b + ' rotate(0)' }, { transform: b + ' rotate(-14deg)', offset: .25 }, { transform: b + ' translateY(8%) rotate(98deg)', offset: .75 }, { transform: b + ' translateY(8%) rotate(88deg)' }], { duration: 850, easing: 'ease-in', fill: 'forwards' }); },
  };
})();
