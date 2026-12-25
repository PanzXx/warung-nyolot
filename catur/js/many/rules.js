// Aturan catur 3 dan 4 pemain (semua lawan semua). Tidak menyentuh halaman, jadi dipakai juga oleh bot di worker.
// Kursi 0..n-1 berurutan searah jarum jam. Bidak = kursi * 8 + jenis; jenis 7 = menteri hasil promosi (nilainya cuma 1 poin).
const Arena = (() => {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, X = 7, POINT = [0, 1, 3, 5, 5, 9, 20, 1], HOME = [R, N, B, Q, K, B, N, R];
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], boards = {};

  // ---------- bentuk papan ----------
  // 4 pemain: 14x14 tanpa empat pojok 3x3. at(p, f, r) = petak dilihat dari kursi p (f kiri ke kanan, r menjauh dari dirinya)
  function cross() {
    const id = [], list = [], ok = (x, y) => x >= 0 && y >= 0 && x < 14 && y < 14 && !((x < 3 || x > 10) && (y < 3 || y > 10));
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (ok(x, y)) { id[y * 14 + x] = list.length; list.push([x, y]); }
    const cell = (x, y) => ok(x, y) ? id[y * 14 + x] : -1, turn = [(f, r) => [f, r], (f, r) => [r, 13 - f], (f, r) => [13 - f, 13 - r], (f, r) => [13 - r, f]], at = (p, f, r) => cell(...turn[p](f, r));
    const line = (c, [dx, dy]) => { const out = [], [x, y] = list[c]; for (let k = 1; cell(x + dx * k, y + dy * k) >= 0; k++) out.push(cell(x + dx * k, y + dy * k)); return out; };
    const T = { n: 4, size: list.length, list, at: (p, f, r) => at(p, f + 3, r), full: at, orth: [], diag: [], knight: [], king: [], fwd: [], caps: [], step: [], shade: list.map(([x, y]) => (x + y) % 2) };
    list.forEach(([x, y], c) => {
      T.orth.push(ORTH.map(d => ({ c: line(c, d), k: 0 })).filter(r => r.c.length)); T.diag.push(DIAG.map(d => ({ c: line(c, d), k: 0 })).filter(r => r.c.length));
      T.knight.push([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => cell(x + a, y + b)).filter(v => v >= 0)); T.king.push([...ORTH, ...DIAG].map(([a, b]) => cell(x + a, y + b)).filter(v => v >= 0));
    });
    for (let p = 0; p < 4; p++) { T.fwd.push(new Int16Array(T.size).fill(-1)); T.caps.push(Array.from({ length: T.size }, () => [])); T.step.push(new Int8Array(T.size)); for (let f = 0; f < 14; f++) for (let r = 0; r < 14; r++) { const c = at(p, f, r); if (c < 0) continue; T.step[p][c] = r; T.fwd[p][c] = at(p, f, r + 1); T.caps[p][c] = [at(p, f - 1, r + 1), at(p, f + 1, r + 1)].filter(v => v >= 0); } }
    return T;
  }
  // 3 pemain: tiap kursi punya 8 lajur x 4 baris. Separuh kiri baris keempat menyambung ke tetangga kiri, separuh kanan ke tetangga kanan
  function hexagon() {
    const cell = (p, f, r) => p * 32 + r * 8 + f, side = (p, f) => (p + (f < 4 ? 1 : 2)) % 3;
    // Satu langkah lurus. Begitu masuk wilayah lain, arahnya berbalik karena dilihat dari kursi seberang
    const go = ([p, f, r, s], [dx, dy]) => { const a = f + dx * s, b = r + dy * s; if (a < 0 || a > 7 || b < 0) return null; return b > 3 ? [side(p, f), 7 - f, 3, -s] : [p, a, b, s]; };
    // Langkah miring = lurus lalu belok. Di titik tengah papan hasilnya bisa dua petak, jadi jalurnya bercabang
    const skew = (at, [dx, dy]) => { const out = []; for (const w of [[[dx, 0], [0, dy]], [[0, dy], [dx, 0]]]) { const a = go(at, w[0]), z = a && go(a, w[1]); if (z && !out.some(o => key(o) === key(z))) out.push(z); } return out; }, key = a => cell(a[0], a[1], a[2]), uniq = l => [...new Set(l)];
    const paths = (at, d) => { const next = skew(at, d); return next.length ? next.flatMap(a => { const more = paths(a, d); return more.length ? more.map(m => [key(a), ...m]) : [[key(a)]]; }) : []; };
    const T = { n: 3, size: 96, list: null, at: cell, orth: [], diag: [], knight: [], king: [], fwd: [], caps: [], step: [], shade: [] };
    for (let p = 0; p < 3; p++) for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) {
      const at = [p, f, r, 1]; T.shade.push((f + r) % 2);
      T.orth.push(ORTH.map(d => { const c = []; for (let a = go(at, d); a; a = go(a, d)) c.push(key(a)); return { c, k: 0 }; }).filter(x => x.c.length));
      T.diag.push(DIAG.flatMap(d => { const all = paths(at, d); return all.map((c, i) => { let k = 0; if (i) while (c[k] === all[0][k]) k++; return { c, k }; }); })); // k = awal cabang, supaya petak yang sama tidak dihitung dua kali
      T.knight.push(uniq(ORTH.flatMap(a => ORTH.filter(b => a[0] * b[0] + a[1] * b[1] === 0).flatMap(b => [[a, a, b], [b, a, a]].map(w => { let z = at; for (const d of w) z = z && go(z, d); return z ? key(z) : -1; })))).filter(v => v >= 0 && v !== key(at)));
      T.king.push(uniq([...ORTH.map(d => go(at, d)).filter(Boolean), ...DIAG.flatMap(d => skew(at, d))].map(key)));
    }
    for (let p = 0; p < 3; p++) {
      T.fwd.push(new Int16Array(96).fill(-1)); T.caps.push([]); T.step.push(new Int8Array(96));
      for (let h = 0; h < 3; h++) for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) { const c = cell(h, f, r), at = [h, f, r, 1], d = h === p ? 1 : -1, a = go(at, [0, d]); T.step[p][c] = h === p ? r : 7 - r; T.fwd[p][c] = a ? key(a) : -1; T.caps[p][c] = uniq([...skew(at, [-1, d]), ...skew(at, [1, d])].map(key)); }
    }
    return T;
  }
  function board(n) {
    if (boards[n]) return boards[n]; const T = boards[n] = n === 3 ? hexagon() : cross(); T.from = []; T.castle = [];
    for (let p = 0; p < n; p++) {
      const from = Array.from({ length: T.size }, () => []); T.caps[p].forEach((l, c) => l.forEach(t => from[t].push(c))); T.from.push(from); // petak asal pion yang mengancam sebuah petak
      const h = f => T.at(p, f, 0); T.castle.push([{ a: h(4), z: h(6), ra: h(7), rz: h(5), free: [h(5), h(6)], safe: [h(4), h(5), h(6)] }, { a: h(4), z: h(2), ra: h(0), rz: h(3), free: [h(1), h(2), h(3)], safe: [h(4), h(3), h(2)] }]);
    }
    return T;
  }

  // ---------- keadaan ----------
  // st: 0 = main, 1 = sudah nyerah (pasukannya mati, rajanya masih jalan sendiri), 2 = tumbang
  function create(n) {
    const T = board(n), s = { n, b: new Int8Array(T.size), turn: 0, st: Array(n).fill(0), pts: Array(n).fill(0), kings: [], cr: (1 << 2 * n) - 1, ep: Array(n).fill(-1), epw: Array(n).fill(-1), half: 0, ply: 0, out: [], rep: {}, over: '' };
    for (let p = 0; p < n; p++) for (let f = 0; f < 8; f++) { s.b[T.at(p, f, 0)] = p * 8 + HOME[f]; s.b[T.at(p, f, 1)] = p * 8 + P; if (HOME[f] === K) s.kings.push(T.at(p, f, 0)); }
    return s;
  }
  const live = (s, q) => q && (s.st[q >> 3] === 0 || s.st[q >> 3] === 1 && (q & 7) === K);

  // Apakah petak c diserang musuh kursi p yang masih hidup
  function unsafe(s, c, p) {
    const T = boards[s.n], b = s.b, st = s.st;
    for (const r of T.orth[c]) for (const z of r.c) { const q = b[z]; if (!q) continue; const t = q & 7; if (q >> 3 !== p && (t === R || t === Q || t === X) && !st[q >> 3]) return true; break; }
    for (const r of T.diag[c]) for (const z of r.c) { const q = b[z]; if (!q) continue; const t = q & 7; if (q >> 3 !== p && (t === B || t === Q || t === X) && !st[q >> 3]) return true; break; }
    for (const z of T.knight[c]) { const q = b[z]; if (q && (q & 7) === N && q >> 3 !== p && !st[q >> 3]) return true; }
    for (const z of T.king[c]) { const q = b[z]; if (q && (q & 7) === K && q >> 3 !== p && st[q >> 3] < 2) return true; }
    for (let o = 0; o < s.n; o++) if (o !== p && !st[o]) for (const z of T.from[o][c]) if (b[z] === o * 8 + P) return true;
    return false;
  }
  // Siapa saja yang menyerang petak c: satu bit per kursi
  function mask(s, c) {
    const T = boards[s.n], b = s.b, st = s.st; let m = 0; const look = (rays, t2) => { for (const r of rays) for (const z of r.c) { const q = b[z]; if (!q) continue; const t = q & 7; if ((t === t2 || t === Q || t === X) && !st[q >> 3]) m |= 1 << (q >> 3); break; } }; look(T.orth[c], R); look(T.diag[c], B);
    for (const z of T.knight[c]) if ((b[z] & 7) === N && !st[b[z] >> 3]) m |= 1 << (b[z] >> 3); for (const z of T.king[c]) if ((b[z] & 7) === K && st[b[z] >> 3] < 2) m |= 1 << (b[z] >> 3);
    for (let o = 0; o < s.n; o++) if (!st[o]) for (const z of T.from[o][c]) if (b[z] === o * 8 + P) m |= 1 << o;
    return m;
  }

  // Langkah = asal | tujuan << 8 | tanda << 16. Tanda: 1 maju dua, 2 en passant, 3/4 rokade, 5 promosi
  // Belum memeriksa keselamatan raja sendiri. eat = hanya yang memakan
  function gen(s, p, eat = false, out = []) {
    const T = boards[s.n], b = s.b, only = s.st[p] === 1;
    for (let c = 0; c < T.size; c++) {
      const q = b[c]; if (!q || q >> 3 !== p) continue; const t = q & 7; if (only && t !== K) continue;
      if (t === P) {
        const f = T.fwd[p][c]; if (!eat && f >= 0 && !b[f]) { out.push(c | f << 8 | (T.step[p][f] === 7 ? 5 << 16 : 0)); const g = T.step[p][c] === 1 ? T.fwd[p][f] : -1; if (g >= 0 && !b[g]) out.push(c | g << 8 | 1 << 16); }
        else if (eat && f >= 0 && !b[f] && T.step[p][f] === 7) out.push(c | f << 8 | 5 << 16);
        for (const z of T.caps[p][c]) { const v = b[z]; if (v) { if (v >> 3 !== p) out.push(c | z << 8 | (T.step[p][z] === 7 ? 5 << 16 : 0)); } else for (let o = 0; o < s.n; o++) if (o !== p && s.ep[o] === z && b[s.epw[o]] === o * 8 + P) { out.push(c | z << 8 | 2 << 16); break; } }
      } else if (t === N || t === K) { for (const z of (t === N ? T.knight : T.king)[c]) { const v = b[z]; if (v ? v >> 3 !== p : !eat) out.push(c | z << 8); } }
      else { if (t !== B) slide(T.orth[c]); if (t !== R) slide(T.diag[c]); }
      function slide(rays) { for (const r of rays) for (let i = 0; i < r.c.length; i++) { const z = r.c[i], v = b[z]; if (v) { if (i >= r.k && v >> 3 !== p) out.push(c | z << 8); break; } if (i >= r.k && !eat) out.push(c | z << 8); } }
    }
    if (!eat && !s.st[p]) for (const w of [0, 1]) if (s.cr >> 2 * p + w & 1) { const k = T.castle[p][w]; if (b[k.a] === p * 8 + K && b[k.ra] === p * 8 + R && k.free.every(z => !b[z]) && !k.safe.some(z => unsafe(s, z, p))) out.push(k.a | k.z << 8 | 3 + w << 16); }
    return out;
  }

  // Jalankan dan batalkan langkah tanpa memeriksa giliran (dipakai juga saat bot berpikir)
  function make(s, m) {
    const a = m & 255, z = m >> 8 & 255, f = m >> 16, b = s.b, q = b[a], p = q >> 3, t = q & 7, at = f === 2 ? s.epw.find((w, o) => o !== p && s.ep[o] === z && b[w] === o * 8 + P) : z, x = b[at], o = x >> 3;
    const u = { a, z, f, q, at, x, o, p, cr: s.cr, ep: s.ep[p], epw: s.epw[p], king: s.kings[p], pts: s.pts[p], st: x ? s.st[o] : 0 };
    if (x) { if (live(s, x)) { if (!s.st[p]) s.pts[p] += POINT[x & 7]; if ((x & 7) === K) s.st[o] = 2; } b[at] = 0; }
    b[a] = 0; b[z] = f === 5 ? p * 8 + X : q; s.ep[p] = s.epw[p] = -1; const T = boards[s.n];
    if (t === K) { s.kings[p] = z; s.cr &= ~(3 << 2 * p); if (f === 3 || f === 4) { const k = T.castle[p][f - 3]; b[k.ra] = 0; b[k.rz] = p * 8 + R; } }
    else if (f === 1) { s.ep[p] = T.fwd[p][a]; s.epw[p] = z; }
    if (t === R) for (const w of [0, 1]) if (a === T.castle[p][w].ra) s.cr &= ~(1 << 2 * p + w);
    if (x && (x & 7) === R) for (const w of [0, 1]) if (at === T.castle[o][w].ra) s.cr &= ~(1 << 2 * o + w);
    return u;
  }
  function undo(s, u) {
    const b = s.b, p = u.p; b[u.z] = 0; b[u.a] = u.q; if (u.x) { b[u.at] = u.x; s.st[u.o] = u.st; } s.cr = u.cr; s.ep[p] = u.ep; s.epw[p] = u.epw; s.kings[p] = u.king; s.pts[p] = u.pts;
    if (u.f === 3 || u.f === 4) { const k = boards[s.n].castle[p][u.f - 3]; b[k.rz] = 0; b[k.ra] = p * 8 + R; }
  }
  function legal(s, p = s.turn) { return gen(s, p).filter(m => { const u = make(s, m), ok = !unsafe(s, s.kings[p], p); undo(s, u); return ok; }); }

  // ---------- menjalankan pertandingan ----------
  const alive = s => s.st.filter(v => v === 0).length;
  // Tamatkan pertandingan. Yang bertahan terakhir dapat 20 poin untuk tiap raja yang masih berkeliaran
  function close(s, why, ev) {
    if (why === 'last') { const p = s.st.indexOf(0), k = s.st.filter(v => v === 1).length; if (p >= 0 && k) { s.pts[p] += 20 * k; ev.push({ e: 'last', p, pts: 20 * k }); } } else s.st.forEach((v, p) => { if (!v) s.pts[p] += 10; });
    s.over = why; ev.push({ e: 'end', why });
  }
  function drop(s, p) { s.st[p] = 2; s.out.push(p); s.cr &= ~(3 << 2 * p); }
  // Pindah ke pemain berikutnya. Skakmat baru dihitung waktu giliran korbannya tiba
  function settle(s, ev) {
    for (;;) {
      if (alive(s) < 2) return close(s, 'last', ev);
      const p = s.turn;
      if (s.st[p] < 2) {
        if (legal(s, p).length) break;
        const at = s.kings[p], m = mask(s, at) & ~(1 << p);
        if (m) { // yang paling baru jalan dapat poinnya
          let by = -1; for (let k = 1; k < s.n && by < 0; k++) { const o = (p + s.n - k) % s.n; if (m >> o & 1) by = o; }
          const pts = by >= 0 && !s.st[by] ? 20 : 0; if (pts) s.pts[by] += 20; drop(s, p); ev.push({ e: 'mate', p, by, pts, at });
        } else if (!s.st[p]) { s.pts[p] += 20; drop(s, p); ev.push({ e: 'stale', p, by: p, pts: 20, at }); }
        else { drop(s, p); const pts = Math.round(20 / alive(s)); s.st.forEach((v, o) => { if (!v) s.pts[o] += pts; }); ev.push({ e: 'stale', p, by: -1, pts, at }); }
      }
      s.turn = (s.turn + 1) % s.n;
    }
    const left = []; s.b.forEach(q => { if (q && !s.st[q >> 3] && (q & 7) !== K) left.push(q & 7); });
    if (!left.length || left.length === 1 && (left[0] === N || left[0] === B)) return close(s, 'mat', ev);
    if (s.half >= 50 * s.st.filter(v => v < 2).length) return close(s, 'fifty', ev);
    const k = s.b.join() + '/' + s.turn + '/' + s.cr; s.rep[k] = (s.rep[k] || 0) + 1; if (s.rep[k] > 2) close(s, 'rep', ev);
  }
  const find = (s, a, z) => legal(s).find(m => (m & 255) === a && (m >> 8 & 255) === z);
  // Tindakan: 'asal-tujuan', atau 'R' + kursi + alasan (r nyerah, t waktu habis, l pergi). Hasil: daftar kejadian, atau null kalau tidak sah
  function act(s, a) {
    if (s.over || typeof a !== 'string') return null; const ev = [], quit = /^R([0-3])([rtl])$/.exec(a);
    if (quit) { const p = +quit[1]; if (p >= s.n || s.st[p]) return null; s.st[p] = 1; s.cr &= ~(3 << 2 * p); ev.push({ e: 'quit', p, why: quit[2] }); if (s.turn === p || alive(s) < 2) settle(s, ev); return ev; }
    const g = /^(\d{1,3})-(\d{1,3})$/.exec(a); if (!g) return null; const m = find(s, +g[1], +g[2]); if (m == null) return null;
    const p = s.turn, had = s.pts[p], u = make(s, m), t = u.q & 7, k = u.f > 2 && u.f < 5 ? board(s.n).castle[p][u.f - 3] : null; s.ply++; s.half = u.x || t === P ? 0 : s.half + 1; if (u.x) s.rep = {};
    ev.push({ e: 'move', p, t, from: u.a, to: u.z, f: u.f, rook: k ? [k.ra, k.rz] : null });
    if (u.x) { const pts = s.pts[p] - had, alive0 = u.st === 0 || u.st === 1 && (u.x & 7) === K; ev.push({ e: 'take', p, who: u.o, t: u.x & 7, at: u.at, pts, dead: !alive0, free: alive0 && !(mask(s, u.z) & ~(1 << p)) }); if ((u.x & 7) === K && alive0) { s.out.push(u.o); s.cr &= ~(3 << 2 * u.o); ev.push({ e: 'king', p: u.o, by: p }); } }
    // Skak ke beberapa raja sekaligus dapat bonus
    const hit = s.st.map((v, o) => o).filter(o => o !== p && s.st[o] < 2 && !s.st[p] && mask(s, s.kings[o]) >> p & 1), q = t === Q || t === X, pts = hit.length > 2 ? (q ? 5 : 20) : hit.length > 1 ? (q ? 1 : 5) : 0; if (hit.length) { s.pts[p] += pts; ev.push({ e: 'check', p, who: hit, pts }); }
    s.turn = (p + 1) % s.n; settle(s, ev); return ev;
  }
  // Peringkat: poin terbanyak; kalau sama, yang bertahan lebih lama di atas
  function rank(s) { const when = p => { const i = s.out.indexOf(p); return i < 0 ? s.st[p] ? 98 : 99 : i; }; return s.st.map((_, p) => p).sort((a, b) => s.pts[b] - s.pts[a] || when(b) - when(a)); }
  return { board, create, gen, legal, make, undo, unsafe, mask, act, find, rank, live, POINT, P, N, B, R, Q, K, X };
})();
