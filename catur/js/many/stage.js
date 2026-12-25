// Papan 3 dan 4 pemain: bentuk petak, gambar bidak, sorotan, dan sentuhan. Tidak tahu aturan; game.js yang memberi tahu.
// Kursi yang sedang melihat selalu di bawah.
const Stage = (() => {
  const KIND = ['', 'p', 'n', 'b', 'r', 'q', 'k', 'q'], COLORS = { 3: ['w', 'r', 'u'], 4: ['w', 'r', 'b', 'u'] }, TINT = { w: '#fff4dc', r: '#e2493f', b: '#4a3d55', u: '#3b82e0' }, HUE = { w: 'Putih', r: 'Merah', b: 'Hitam', u: 'Biru' };
  const root = document.querySelector('#ring'), still = matchMedia('(prefers-reduced-motion:reduce)'); root.innerHTML = '<svg class="petak" aria-hidden="true"></svg><svg class="tanda" aria-hidden="true"></svg><div class="layer"></div>';
  const [cellsBox, marks, layer] = root.children;

  // ---------- bentuk ----------
  const mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], fix = v => Math.round(v * 1000) / 1000, path = l => l.map(p => p.map(fix).join()).join(' ');
  // Hasil: lebar w, tinggi h, garis luar, dan tiap petak {p: titik sudut, x, y, s: ukuran bidak}
  function shape(n, seat) {
    const T = Arena.board(n), cells = []; let w = 100, h = 100, edge;
    if (n === 4) {
      const g = 2.2, u = (w - 2 * g) / 14, back = [(x, y) => [x, y], (x, y) => [13 - y, x], (x, y) => [13 - x, 13 - y], (x, y) => [y, 13 - x]][seat], at = (x, y) => [g + x * u, g + y * u];
      T.list.forEach(([x, y]) => { const [f, r] = back(x, y), a = f, b = 13 - r; cells.push({ p: [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)], x: g + (a + .5) * u, y: g + (b + .5) * u, s: u * 1.02 }); });
      edge = [[3, 0], [11, 0], [11, 3], [14, 3], [14, 11], [11, 11], [11, 14], [3, 14], [3, 11], [0, 11], [0, 3], [3, 3]].map(p => at(...p));
    } else {
      // Segi enam: tiga sisi pemain sedikit lebih panjang daripada tiga sisi kosong. Tiap pemain punya dua bidang yang bertemu di titik tengah
      const g = 2.6, L = (w - 2 * g) * .52, S = (w - 2 * g) * .48, k = 2 * Math.sqrt(3), low = (L + 2 * S) / k, top = (S + 2 * L) / k, O = [w / 2, g + top]; h = low + top + 2 * g;
      const BL = [-L / 2, low], N = [BL[0] - S / 4, low - S * Math.sqrt(3) / 4], M = [0, low], C = [0, 0], cut = [0, .283, .543, .783, 1], spin = ([x, y], q) => { const a = q * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a); return [O[0] + x * c - y * s, O[1] + x * s + y * c]; };
      const pt = (f, r) => { const flip = f > 4, t = cut[flip ? 8 - f : f], v = cut[r], a = mid(mid(BL, M, t), mid(N, C, t), v); return [flip ? -a[0] : a[0], a[1]]; };
      for (let p = 0; p < 3; p++) for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) {
        const q = (p - seat + 3) % 3, c = [pt(f, r), pt(f + 1, r), pt(f + 1, r + 1), pt(f, r + 1)].map(a => spin(a, q)), x = c.reduce((a, b) => a + b[0], 0) / 4, y = c.reduce((a, b) => a + b[1], 0) / 4;
        const gap = Math.min(...c.map((a, i) => { const b = c[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / l; })); cells.push({ p: c, x, y, s: Math.min(8.6, gap * 2.22) });
      }
      const R = [BL[0] - S / 2, low - S * Math.sqrt(3) / 2]; edge = [0, 1, 2].flatMap(q => [spin(BL, q), spin(R, q)]);
    }
    return { n, w, h, edge, cells, shade: T.shade };
  }

  // ---------- papan ----------
  let G = null, men = {}, codes = [], st = [], sel = -1, drag = null, extra = {}, on = { can: () => false, targets: () => [], go() {}, empty() {} };
  const poly = (c, cls, style = '') => `<polygon class="${cls}" points="${path(G.cells[c].p)}"${style ? ` style="${style}"` : ''}/>`;
  function setup(n, seat) {
    G = shape(n, seat); reset(); root.style.setProperty('--ratio', G.h / G.w); document.querySelector('#arena').style.setProperty('--ratio', G.h / G.w);
    for (const s of [cellsBox, marks]) s.setAttribute('viewBox', `0 0 ${G.w} ${fix(G.h)}`);
    const rim = `points="${path(G.edge)}"`; cellsBox.innerHTML = `<polygon class="rim1" ${rim}/><polygon class="rim2" ${rim}/><polygon class="rim3" ${rim}/>` + G.cells.map((_, c) => poly(c, G.shade[c] ? 'lt' : 'dk')).join('') + `<polygon class="rim4" ${rim}/>`;
  }
  const colorOf = p => COLORS[G.n][p], grey = q => st[q >> 3] === 2 || st[q >> 3] === 1 && (q & 7) !== Arena.K;
  function skin(m) { const g = grey(m.q), scared = (extra.checks || []).includes(m.c) || st[m.q >> 3] === 1, smug = extra.lead === m.q >> 3; m.el.style.backgroundImage = `url("${Pieces.uri(g ? 'g' : colorOf(m.q >> 3), KIND[m.q & 7], g ? 'x' : scared ? 'p' : smug ? 's' : 'n')}")`; m.el.classList.toggle('one', (m.q & 7) === Arena.X); m.el.classList.toggle('gone', g); }
  function put(m) { const c = G.cells[m.c], e = m.el.style; e.left = c.x / G.w * 100 + '%'; e.top = c.y / G.h * 100 + '%'; e.width = c.s / G.w * 100 + '%'; }
  function man(c, q) { const el = document.createElement('div'), m = { el, c, q }; el.className = 'pc'; skin(m); put(m); layer.append(el); return m; }
  function fling(m) {
    const e = m.el; if (still.matches || document.hidden) { e.remove(); return; } e.style.backgroundImage = `url("${Pieces.uri(grey(m.q) ? 'g' : colorOf(m.q >> 3), KIND[m.q & 7], 'x')}")`; e.classList.add('dead'); const s = Math.random() < .5 ? -1 : 1, far = 90 + Math.random() * 120;
    const a = e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${s * far * .5}%,-150%) rotate(${s * 300}deg) scale(1.3)`, opacity: 1, offset: .4, easing: 'ease-in' }, { transform: `translate(${s * far}%,260%) rotate(${s * 760}deg)`, opacity: 0 }], { duration: 950, easing: 'ease-out' }); a.onfinish = a.oncancel = () => e.remove();
  }
  // Samakan dengan isi papan. moves = [[asal, tujuan]..] supaya bidak yang benar yang bergeser
  function sync(b, status, { moves = [], fx = false, instant = false } = {}) {
    codes = b; st = status; const old = men; men = {}; const gone = []; let act = null, was = -1;
    for (const [a, z] of moves) { const m = old[a]; if (m && b[z] && b[z] >> 3 === m.q >> 3) { delete old[a]; if (m.anim) m.anim.cancel(); if (fx && !act && Brawl.ok()) { act = m; was = a; } m.c = z; m.q = b[z]; men[z] = m; m.el.classList.toggle('jump', instant || still.matches || m === act); m.el.classList.add('top'); setTimeout(() => m.el.classList.remove('top'), 260); if (!drag || drag.m !== m) put(m); } }
    for (const c in old) { const m = old[c]; if (!men[c] && b[c] === m.q) men[c] = m; else gone.push(m); }
    b.forEach((q, c) => { if (!q || men[c]) return; const i = gone.findIndex(m => m.q === q); if (i >= 0) { const m = gone.splice(i, 1)[0]; m.c = c; m.el.classList.add('jump'); men[c] = m; put(m); } else men[c] = man(c, q); });
    const prey = act && gone.filter(g => g.q >> 3 !== act.q >> 3).sort((x, y) => (y.c === act.c) - (x.c === act.c))[0], held = act && drag && drag.m === act;
    for (const m of gone) { if (drag && drag.m === m) stopDrag(); if (m === prey) { const o = G.cells[was], c = G.cells[m.c], g = grey(m.q) ? 'g' : colorOf(m.q >> 3), t = KIND[m.q & 7]; Brawl.hit(held ? null : act, m, { t: KIND[act.q & 7], base: [0, 0], from: [(o.x - c.x) / c.s, (o.y - c.y) / c.s], look: (v, mood) => { v.el.style.backgroundImage = `url("${Pieces.uri(g, t, mood)}")`; }, box: layer, at: [c.x / G.w * 100, (c.y - c.s * .4) / G.h * 100], dragged: instant }); } else if (fx) fling(m); else m.el.remove(); }
    for (const c in men) skin(men[c]); if (sel >= 0 && !men[sel]) sel = -1;
  }
  // state: {lasts: [{a, z, p}], checks: [petak], pre: [[a, z]], hint: {from, to, loud}}
  function mark(state) {
    if (!G) return; if (state) { extra = state; for (const c in men) skin(men[c]); } const out = [], dot = (c, r, cls) => `<circle class="${cls}" cx="${fix(G.cells[c].x)}" cy="${fix(G.cells[c].y)}" r="${fix(G.cells[c].s * r)}"/>`;
    (extra.lasts || []).forEach(({ a, z, p }) => { const f = `fill:${TINT[colorOf(p)]}`; out.push(poly(a, 'from', f), poly(z, 'last', f)); }); (extra.pre || []).forEach(([a, z]) => out.push(poly(a, 'pre'), poly(z, 'pre'))); (extra.checks || []).forEach(c => out.push(poly(c, 'chk')));
    if (sel >= 0) { out.push(poly(sel, 'sel')); for (const t of on.targets(sel)) out.push(codes[t] ? dot(t, .47, 'cap') : dot(t, .17, 'dot')); } if (drag && drag.over >= 0) out.push(poly(drag.over, 'over'));
    if (extra.hint) { const l = extra.hint.loud; for (const c of [extra.hint.from, extra.hint.to]) out.push(l ? poly(c, 'tip') : `<circle class="spy" cx="${fix(G.cells[c].x + G.cells[c].s * .33)}" cy="${fix(G.cells[c].y - G.cells[c].s * .33)}" r=".55"/>`); }
    if (extra.arrow) { const [a, z] = extra.arrow.map(c => G.cells[c]); out.push(`<g class="panah">${Board.arrow([a.x, a.y], [z.x, z.y], a.s)}</g>`); }
    marks.innerHTML = out.join('');
  }

  // ---------- sentuhan ----------
  const pos = e => { const r = root.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * G.w, (e.clientY - r.top) / r.height * G.h]; };
  const inside = (p, [x, y]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], v = Math.sign((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])); if (v && s && v !== s) return false; if (v) s = v; } return true; };
  // Petak di bawah jari. Meleset sedikit dari tepi papan masih dihitung
  function cellAt(e) { const q = pos(e), i = G.cells.findIndex(c => inside(c.p, q)); if (i >= 0) return i; let best = -1, far = 5; G.cells.forEach((c, k) => { const d = Math.hypot(c.x - q[0], c.y - q[1]); if (d < far) { far = d; best = k; } }); return best; }
  function stopDrag() { if (!drag) return; const m = drag.m; drag = null; m.el.classList.remove('held', 'finger'); m.el.classList.add('jump'); put(m); }
  root.addEventListener('pointerdown', e => {
    if (!G) return; if (e.button === 2) { e.preventDefault(); sel = -1; stopDrag(); on.empty(); mark(); return; } if (e.button || drag) return; const c = cellAt(e); if (c < 0) return; e.preventDefault();
    if (sel >= 0 && sel !== c && !on.can(c) && on.targets(sel).includes(c)) { const a = sel; sel = -1; on.go(a, c, false); mark(); return; }
    if (!on.can(c)) { const had = sel >= 0; sel = -1; if (!had) on.empty(); mark(); return; }
    const again = sel === c; sel = c; drag = { m: men[c], id: e.pointerId, x: e.clientX, y: e.clientY, live: false, again, over: -1, touch: e.pointerType !== 'mouse' }; try { root.setPointerCapture(e.pointerId); } catch { /* pointer sudah lepas */ } mark();
  });
  root.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return; const m = drag.m; if (!drag.live) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; drag.live = true; if (m.anim) m.anim.cancel(); m.el.classList.add('held'); m.el.classList.remove('jump'); if (drag.touch) m.el.classList.add('finger'); }
    const [x, y] = pos(e); m.el.style.left = x / G.w * 100 + '%'; m.el.style.top = (y - (drag.touch ? 7 : 0)) / G.h * 100 + '%'; const c = cellAt(e); if (c !== drag.over) { drag.over = c; mark(); }
  });
  const drop = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag, a = d.m.c, z = cellAt(e); if (!d.live) { drag = null; if (d.again) sel = -1; mark(); return; } const ok = e.type === 'pointerup' && z >= 0 && z !== a && on.targets(a).includes(z); stopDrag(); if (ok) { sel = -1; on.go(a, z, true); } mark(); };
  root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop); root.addEventListener('contextmenu', e => e.preventDefault());

  function reset() { sel = -1; stopDrag(); Object.values(men).forEach(m => m.el.remove()); men = {}; extra = {}; marks.textContent = ''; layer.textContent = ''; }
  return {
    setup, sync, mark, shape, reset, colorOf, KIND, COLORS, TINT, HUE, listen(h) { on = h; }, clear() { sel = -1; stopDrag(); mark(); },
    // Letak dan lebar petak c dalam persen, untuk kucing
    spot(c) { const q = G.cells[c], w = q.s * 2.2; return { x: Math.min(100 - w, Math.max(0, q.x - w / 2)) / G.w * 100, y: Math.min(G.h - w, Math.max(0, q.y - w / 2)) / G.h * 100, w: w / G.w * 100 }; }, get size() { return G ? G.cells.length : 0; },
    // Bingkai papan memakai warna pemain yang sedang jalan
    glow(p) { root.style.setProperty('--now', p == null ? '#6d3f1f' : TINT[colorOf(p)]); },
    // Angka poin melayang dari petak
    pop(c, text, p) { const e = document.createElement('b'); e.className = 'poin'; e.textContent = text; e.style.cssText = `left:${G.cells[c].x / G.w * 100}%;top:${G.cells[c].y / G.h * 100}%;color:${colorOf(p) === 'b' ? '#d9c4ec' : TINT[colorOf(p)]}`; layer.append(e); setTimeout(() => e.remove(), 1500); },
    topple(c) { const m = men[c]; if (m && !still.matches) m.el.animate([{ transform: 'none' }, { transform: 'rotate(-14deg)', offset: .25 }, { transform: 'translateY(8%) rotate(98deg)', offset: .75 }, { transform: 'translateY(8%) rotate(88deg)' }, { transform: 'none' }], { duration: 1500, easing: 'ease-in' }); },
  };
})();
