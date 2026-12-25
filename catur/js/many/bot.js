// Otak bot untuk 3 dan 4 pemain. Berjalan di worker; kalau worker tidak bisa dipakai, berpikir singkat di halaman.
// Cara pikir: langkahku, lalu satu balasan terburuk dari semua lawan, lalu langkahku lagi.
if (typeof document === 'undefined' && typeof importScripts === 'function') importScripts('rules.js' + self.location.search);
const Brain = (() => {
  // ms = batas mikir, deep = kedalaman, soft = seberapa sering memilih langkah yang agak jelek (100 = satu pion), wild = peluang asal jalan
  const LEVELS = { easy: { ms: 150, deep: 1, calm: false, soft: 130, wild: .12 }, normal: { ms: 300, deep: 1, calm: true, soft: 45, wild: .03 }, hard: { ms: 400, deep: 2, calm: true, soft: 22, wild: 0 }, hell: { ms: 1300, deep: 8, calm: true, soft: 0, wild: 0 } };
  const VAL = [0, 100, 300, 410, 500, 950, 0, 820], MARCH = [0, 0, 5, 14, 34, 80, 190, 0], tables = {}, LOST = 60000;
  let T, s, me, stop = 0, nodes = 0, out = false, few = false;

  // Nilai tempat: tengah papan untuk perwira, maju untuk pion, sudut belakang untuk raja
  function table(n) {
    if (tables[n]) return tables[n]; const T = Arena.board(n), reach = T.knight.map((l, c) => l.length * 3 + T.king[c].length * 2), top = Math.max(...reach);
    return tables[n] = Array.from({ length: n }, (_, p) => Array.from({ length: 8 }, (_, t) => T.king.map((_, c) => {
      const mid = reach[c] / top, r = T.step[p][c]; if (t === 1) return MARCH[Math.min(7, r)] + mid * 8; if (t === 2) return mid * 50 - 35 - (r ? 0 : 14); if (t === 3) return mid * 26 - 18 - (r ? 0 : 16); if (t === 6) return c === T.castle[p][0].z || c === T.castle[p][1].z ? 45 : r ? -30 * Math.min(4, r) : 0; return t === 4 ? 0 : mid * 12 - 6;
    })));
  }
  // Nilai papan dari sudut pandangku: poin sendiri paling penting, lalu bidak sendiri, lalu lemahnya lawan
  function score() {
    const b = s.b, st = s.st; let v = 95 * s.pts[me], lead = 0; for (let p = 0; p < s.n; p++) if (p !== me && s.pts[p] > lead) lead = s.pts[p]; v -= 22 * lead;
    for (let c = 0; c < b.length; c++) { const q = b[c]; if (!q) continue; const p = q >> 3, t = q & 7; if (p === me) v += VAL[t] + T.pst[p][t][c]; else if (!st[p]) v -= .2 * VAL[t] + .1 * T.pst[p][t][c]; }
    return few ? v + hunt() : v;
  }
  // Papan sudah sepi: kurung raja lawan sampai skakmat, dan jangan sampai buntu karena buntu memberi dia poin
  function hunt() {
    let v = 0; const own = s.kings[me];
    for (let p = 0; p < s.n; p++) {
      if (p === me || s.st[p] === 2) continue; const k = s.kings[p]; let free = 0, army = 0; for (const c of T.king[k]) { const q = s.b[c]; if (!(q && q >> 3 === p) && !Arena.unsafe(s, c, p)) free++; } if (!s.st[p]) for (let c = 0; c < s.b.length; c++) if (s.b[c] >> 3 === p && s.b[c] && c !== k) army++;
      v -= free * 14; if (!free) { if (Arena.mask(s, k) & ~(1 << p)) v += 700; else if (!army) v -= 500; } if (!army && T.list) v -= 6 * Math.hypot(T.list[own][0] - T.list[k][0], T.list[own][1] - T.list[k][1]);
    }
    return v;
  }
  const late = () => { if (!(++nodes & 255) && Date.now() > stop) out = true; return out; };
  // Yang mahal dimakan yang murah dicoba lebih dulu
  const order = (l, first = -1) => { const b = s.b, w = m => { const x = b[m >> 8 & 255]; return m === first ? 1e6 : (x && Arena.live(s, x) ? 8000 + ((x & 7) === 6 ? 5000 : VAL[x & 7] * 10) - VAL[b[m & 255] & 7] : 0) + (m >> 16 === 5 ? 3000 : 0); }; const k = new Map(l.map(m => [m, w(m)])); return l.sort((a, c) => k.get(c) - k.get(a)); };
  const foes = f => { for (let k = 1; k < s.n; k++) { const p = (me + k) % s.n; if (!s.st[p]) f(p); } };

  function mine(d, al, be, q) {
    if (s.st[me] === 2) return -LOST - d; if (late()) return 0;
    let best = -1e9; if (d <= 0) { best = score(); if (q <= 0 || best >= be) return best; if (best > al) al = best; }
    for (const m of order(Arena.gen(s, me, d <= 0))) { const u = Arena.make(s, m), v = theirs(d - 1, al, be, q - 1); Arena.undo(s, u); if (out) return 0; if (v > best) best = v; if (best > al) al = best; if (al >= be) break; }
    return best === -1e9 ? score() : best;
  }
  // Semua lawan dianggap satu regu yang hanya boleh jalan sekali
  function theirs(d, al, be, q) {
    if (late()) return 0; let best = 1e9; if (d <= 0) { best = score(); if (q <= 0 || best <= al) return best; if (best < be) be = best; }
    const l = []; foes(p => { for (const m of Arena.gen(s, p, d <= 0)) if (d > 0 || s.b[m >> 8 & 255] >> 3 === me && s.b[m >> 8 & 255]) l.push(m); });
    for (const m of order(l)) { const u = Arena.make(s, m), v = mine(d - 1, al, be, q - 1); Arena.undo(s, u); if (out) return 0; if (v < best) best = v; if (best < be) be = best; if (al >= be) break; }
    return best === 1e9 ? score() : best;
  }
  // state = keadaan dari Arena, ms = batas waktu (opsional). Hasil: [asal, tujuan]
  function think(state, level, ms) {
    const L = LEVELS[level] || LEVELS.normal; s = state; me = s.turn; T = Arena.board(s.n); T.pst = table(s.n); few = s.b.filter(q => q && !s.st[q >> 3]).length < 13; const list = Arena.legal(s), any = () => list[Math.floor(Math.random() * list.length)], pair = m => [m & 255, m >> 8 & 255]; if (!list.length) return null;
    if (s.st[me] || list.length < 2 || Math.random() < L.wild) return pair(any());
    const wide = L.soft * 3; let pickd = any(), rows = order(list).map(m => ({ m, v: 0 })); stop = Date.now() + (ms || L.ms); nodes = 0; out = false;
    for (let d = 1; d <= L.deep; d++) {
      let al = -1e9; const done = [];
      for (const r of rows) { const u = Arena.make(s, r.m), v = L.calm || d > 1 ? theirs(d - 1, al - wide, 1e9, 4) : score(); Arena.undo(s, u); if (out) break; done.push({ m: r.m, v: v + Math.random() * 3 }); if (v > al) al = v; }
      if (out && done.length < 2) break; // putaran yang terpotong tetap berguna, karena langkah terbaik sebelumnya dicoba duluan
      done.sort((a, b) => b.v - a.v); rows = [...done, ...rows.filter(r => !done.some(x => x.m === r.m))]; const near = done.filter(r => done[0].v - r.v <= wide);
      if (L.soft) { let x = Math.random() * near.reduce((a, r) => a + Math.exp((r.v - done[0].v) / L.soft), 0); pickd = near[0].m; for (const r of near) if ((x -= Math.exp((r.v - done[0].v) / L.soft)) <= 0) { pickd = r.m; break; } } else pickd = done[0].m;
      if (out) break;
    }
    return pair(pickd);
  }

  // ---------- jembatan ke worker ----------
  let w = null, dead = false, id = 0; const wait = {};
  const fallback = j => { let r = null; try { r = think(structuredClone(j.state), j.level, Math.min(200, j.ms || 200)); } catch (e) { console.warn(e); } j.ok(r); };
  function fail() { dead = true; if (w) w.terminate(); w = null; for (const k in wait) { const j = wait[k]; delete wait[k]; clearTimeout(j.guard); fallback(j); } }
  function start() { if (w || dead) return; try { w = new Worker('js/many/bot.js' + ((document.querySelector('script[src*="many/bot.js"]') || {}).src || '').replace(/^[^?]*/, '')); w.onmessage = e => { const j = wait[e.data.id]; if (j) { delete wait[e.data.id]; clearTimeout(j.guard); j.ok(e.data.m); } }; w.onerror = fail; } catch { dead = true; } }
  function ask(state, level, ms) { start(); return new Promise(ok => { const j = { state: { ...state, rep: {} }, level, ms, ok }; if (!w) { setTimeout(() => fallback(j), 0); return; } wait[++id] = j; j.guard = setTimeout(fail, 12000); w.postMessage({ id, state: j.state, level, ms }); }); }
  return { think, ask, start, LEVELS, get nodes() { return nodes; } };
})();
if (typeof document === 'undefined' && typeof importScripts === 'function') onmessage = e => { const { id, state, level, ms } = e.data; let m = null; try { m = Brain.think(state, level, ms); } catch (x) { console.warn(x); } postMessage({ id, m }); };
