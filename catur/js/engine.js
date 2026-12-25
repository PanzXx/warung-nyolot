// Penghubung ke Stockfish (lib/, berjalan di worker supaya layar tidak macet) dan pilihan langkah bot.
const Engine = (() => {
  let w = null, boot = null, cur = null, wait = [];
  const send = s => w.postMessage(s);
  function start() {
    if (boot) return boot;
    boot = new Promise((ok, no) => {
      w = new Worker('lib/stockfish-19-lite-single.js'); let up = false; const late = setTimeout(() => no(new Error('engine terlalu lama')), 60000);
      w.onerror = e => { clearTimeout(late); no(new Error(e.message || 'engine gagal')); if (up) fail(); };
      w.onmessage = e => { for (const s of String(e.data).split('\n')) { if (s === 'uciok') { send('setoption name Hash value 16'); send('isready'); } else if (s === 'readyok' && !up) { up = true; clearTimeout(late); ok(); } else line(s); } };
      send('uci');
    });
    boot.catch(() => { if (w) w.terminate(); w = null; boot = null; });
    return boot;
  }
  function line(s) {
    if (!cur) return;
    if (s.startsWith('info ') && s.includes(' pv ') && !/(lower|upper)bound/.test(s)) {
      const g = re => (re.exec(s) || [])[1], k = +(g(/ multipv (\d+)/) || 1), cp = g(/ score cp (-?\d+)/), mate = g(/ score mate (-?\d+)/);
      cur.lines[k - 1] = { m: g(/ pv (\S+)/), cp: mate != null ? (+mate > 0 ? 100000 - mate * 100 : -100000 - mate * 100) : +cp, mate: mate == null ? null : +mate };
    } else if (s.startsWith('bestmove')) { const j = cur, m = s.split(' ')[1]; cur = null; clearTimeout(j.guard); j.ok(j.dead || !m || m === '(none)' ? null : { best: m, lines: j.lines.filter(Boolean) }); next(); }
  }
  // Engine macet atau mati: tutup, jawab kosong, dan nyalakan lagi saat dibutuhkan
  function fail() { const all = [cur, ...wait].filter(Boolean); cur = null; wait = []; if (w) w.terminate(); w = null; boot = null; all.forEach(j => { clearTimeout(j.guard); j.ok(null); }); }
  function next() {
    if (cur || !wait.length || !w) return;
    cur = wait.shift(); const { moves, ms, depth, multi = 1, skill = 20 } = cur.o; cur.lines = [];
    send('setoption name MultiPV value ' + multi); send('setoption name Skill Level value ' + skill);
    send('position startpos' + (moves.length ? ' moves ' + moves.join(' ') : '')); send(depth ? 'go depth ' + depth : 'go movetime ' + Math.round(ms));
    cur.guard = setTimeout(fail, (ms || 3000) + 9000);
  }
  // Nilai (cp) selalu dari sisi yang sedang jalan. Hasil null = dibatalkan atau engine gagal
  async function ask(kind, o) {
    cancel(kind); const id = tick[kind] = (tick[kind] || 0) + 1;
    await start(); if (tick[kind] !== id) return null;
    return new Promise(ok => { wait.push({ kind, o, ok }); next(); });
  }
  const tick = {};
  function cancel(kind) { tick[kind] = (tick[kind] || 0) + 1; wait = wait.filter(j => j.kind !== kind || (j.ok(null), false)); if (cur && cur.kind === kind && !cur.dead) { cur.dead = true; send('stop'); } }

  // ---------- bot ----------
  // loss = seberapa jelek langkah yang masih mau dipilih (100 = satu pion), wild = peluang asal jalan
  const LEVELS = {
    easy: { name: 'Udin Warkop', face: 'bapak', label: 'Mudah', note: 'Sering lupa jaga bidak', depth: 3, multi: 16, loss: 330, wild: .15 },
    normal: { name: 'Bang Jago', face: 'jelajah', label: 'Normal', note: 'Lumayan, kadang bengong', depth: 5, multi: 8, loss: 170, wild: .06 },
    hard: { name: 'Mbah Catur', face: 'ninja', label: 'Sulit', note: 'Jarang salah langkah', skill: 10, ms: 260 },
    hell: { name: 'Malaikat Skak', face: 'pocong', label: 'Neraka', note: 'Hampir mustahil dikalahkan', skill: 20, ms: 900 },
  };
  async function bot(level, moves, legal, left) {
    const L = LEVELS[level], any = () => legal[Math.floor(Math.random() * legal.length)];
    if (L.wild && Math.random() < L.wild) return any();
    const r = await ask('bot', { moves, depth: L.depth, ms: L.ms && Math.max(40, Math.min(L.ms, left / 25)), multi: L.multi, skill: L.skill });
    if (!r) return null;
    if (!L.loss || r.lines.length < 2) return r.best;
    // Makin jelek langkahnya, makin kecil peluang dipilih. Skakmat tidak pernah dilewatkan begitu saja oleh Bang Jago
    const top = r.lines[0].cp; if (level !== 'easy' && r.lines[0].mate > 0) return r.best;
    const c = r.lines.filter(l => top - l.cp <= L.loss).map(l => ({ m: l.m, p: Math.exp(-(top - l.cp) / (L.loss * .4)) })); let x = Math.random() * c.reduce((a, b) => a + b.p, 0);
    for (const o of c) if ((x -= o.p) <= 0) return o.m;
    return r.best;
  }
  return { start, ask, cancel, bot, LEVELS };
})();
