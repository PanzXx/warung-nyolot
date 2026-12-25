// Bot = "lawan jarak jauh" tiruan: ia hanya mengirim pesan yang sama seperti pemain online.
const Bot = (() => {
  const LEVELS = {
    easy:   { name: 'Bot Udin',      label: 'Mudah',  react: 1.4, err: 0.5, spd: 4, settle: 0.8,  dodge: 0.0,  idle: [1.2, 2.6], crouch: 0.2, duck: 0.75, expose: 0.4, fool: 0.9, trick: 0.35 },
    normal: { name: 'Bang Jago',     label: 'Normal', react: 0.8, err: 0.27, spd: 6.5, settle: 0.45, dodge: 0.35, idle: [0.8, 2.0], crouch: 0.45, duck: 0.92, expose: 0.18, fool: 0.6, trick: 0.6 },
    hard:   { name: 'Mbah Sniper',   label: 'Sulit',  react: 0.5, err: 0.18, spd: 9,   settle: 0.32, dodge: 0.6,  idle: [0.4, 1.3], crouch: 0.6, duck: 0.98, expose: 0.06, fool: 0.4, trick: 0.8 },
    hell:   { name: 'Malaikat Maut', label: 'Neraka', react: 0.3, err: 0.1, spd: 13, settle: 0.2, dodge: 0.85,  idle: [0.2, 0.8], crouch: 0.7, duck: 1, expose: 0, fool: 0.25, trick: 1 },
  };
  const R = (a, b) => a + Math.random() * (b - a);

  function create(level, emit, resolveShot) {
    const L = LEVELS[level];
    let n = -1, v = 0, x = 0, c = 0, tx = 0, tc = 0, wait = 0, dodgeCd = 0;
    let ax = 0, ay = 1.5, gx = 0, gy = 1.1, steady = 0, belief = 0, seenAgo = 9, guessT = 0, since = 0, cd = 0, show = 0, prankT = 0;

    function pickSpot(G, away) {
      let low = 0;
      const left = G.items.map((it, i) => ({ ...it, i })).filter(it => !it.taken);
      if (left.length && Math.random() < (G.phase === 'count' ? 0.85 : 0.25))
        tx = left.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0].x;
      else if (Math.random() < L.expose) tx = R(-1, 1);
      else {
        // Tempat berlindung dihitung dari bentuk tembok map; yang pendek mengharuskan jongkok
        const o = World.cover.filter(s => away == null || Math.abs(s.x - away) > 1.6);
        o.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
        const s = o[Math.floor(Math.random() * Math.min(16, o.length))]; tx = s.x + R(-0.12, 0.12); low = s.c;
      }
      tc = (low ? Math.random() < L.duck : Math.random() < L.crouch) ? 1 : 0;
      wait = R(...L.idle);
    }

    // Item iseng dipakai beberapa saat setelah GO
    function prank(G, dt, kinds) {
      const k = (G.prank ? G.prank[1] : []).find(p => kinds.includes(p));
      if (k && G.phase === 'aim' && (prankT -= dt) <= 0) { prankT = R(3, 6); emit({ t: 'prank', n: G.n, k }); }
    }

    function hide(G, dt) {
      dodgeCd -= dt; prank(G, dt, ['blur']);
      // Pamer: berdiri joget di tempat terbuka sampai selesai
      if (G.taunting) { v = 0; c = Math.max(0, c - dt * 6); emit({ t: 'pos', n: G.n, x, c }); show = 1; return; }
      if (show) { show = 0; pickSpot(G, x); }
      if (G.phase === 'aim' && World.visible(x, c, G.holes[1])) {
        if (!G.tauntUsed && World.visible(x, 0, G.holes[1]) && Math.random() < dt * L.trick * .12) { emit({ t: 'taunt', n: G.n }); return; }
        // Umpan paling berguna di tempat yang kelihatan, lalu bot kabur
        if (G.decoys && G.decoys[1] > 0 && !G.decoy && Math.random() < dt * L.trick * 1.2) { emit({ t: 'decoy', n: G.n, x, c }); pickSpot(G, x); }
      }
      if (G.laser && G.phase === 'aim' && dodgeCd <= 0 && Math.abs(G.aim.x - x) < 0.9) {
        dodgeCd = L.react + R(0.2, 0.7);
        if (Math.random() < L.dodge) pickSpot(G, G.aim.x);
      }
      const d = tx - x, sp = World.mix(World.RUN, World.CRAWL, c);
      const far = Math.abs(d) > 0.06, go = far ? Math.sign(d) * Math.min(sp, Math.abs(d) * (World.map.slip || G.ice > 0 ? 2.4 : 1 / dt)) : 0;
      v = World.slide(v, go, dt, G.ice > 0); x = World.clamp(x + v * dt, -World.LIM, World.LIM);
      if (far) { /* masih lari */ }
      else if (G.phase === 'count' && G.t > .8) pickSpot(G);
      else if ((wait -= dt) <= 0) {
        // Bot yang santai suka pamer di tempat terbuka
        if (Math.abs(x) < 1 && Math.random() < 0.6) emit({ t: 'dance' });
        pickSpot(G);
      }
      const want = G.phase === 'count' && Math.abs(d) > 1 ? 0 : tc; // sebelum GO lari dulu, jongkok belakangan
      c += World.clamp(want - c, -dt * 6, dt * 6);
      emit({ t: 'pos', n: G.n, x, c });
      G.items.forEach((it, i) => { if (!it.taken && Math.abs(it.x - x) < 0.5) emit({ t: 'pick', n: G.n, i }); });
    }

    function shoot(G, dt) {
      if (G.phase !== 'aim') return;
      since += dt; cd -= dt; seenAgo += dt; guessT -= dt;
      prank(G, dt, ['fart', 'ice']);
      let p = G.P[0]; const f = G.decoy, blind = G.blur > 0;
      if (f && !f.out) { if (f.fool === undefined) f.fool = Math.random() < L.fool; if (f.fool && World.visible(f.x, f.c, G.holes[0])) p = f; }
      const smell = G.fart > 0; if (smell) p = G.P[0]; // asap kentut membocorkan posisi asli
      if (!blind && (smell || World.visible(p.x, p.c, G.holes[0])) && Math.random() < dt / Math.max(0.05, L.react * 0.35)) {
        belief = p.x; seenAgo = 0; guessT = R(0.7, 1.5);
        gx = p.x + R(-L.err, L.err); gy = World.mix(1.15, 0.7, p.c) + R(-L.err, L.err) * 0.5;
      } else if (guessT <= 0) {
        // Menebak: kemungkinan ada di balik tembok dekat posisi terakhir terlihat
        guessT = R(1.0, 2.2);
        const near = World.cover.filter(s => Math.abs(s.x - belief) < 1.2 + Math.min(seenAgo, 6));
        const s = near.length ? near[Math.floor(Math.random() * near.length)] : { x: R(-7, 7), c: 0 };
        gx = s.x + R(-0.3, 0.3); gy = s.c ? R(0.45, 0.95) : R(0.7, 1.3);
      }
      const dx = gx - ax, dy = gy - ay, d = Math.hypot(dx, dy), s = Math.min(d, L.spd * dt);
      if (d > 1e-4) { ax += dx / d * s; ay += dy / d * s; }
      steady = d < 0.12 ? steady + dt : 0;
      emit({ t: 'aim', n: G.n, x: ax, y: ay });
      const sure = seenAgo < 1.2, last = G.ammo[1] <= 1;
      const may = sure || G.t < 5 || (!last && since > 3) || since > 9;
      if (since > L.react && cd <= 0 && may && steady > L.settle * (sure ? 1 : 1.6)) {
        cd = 1.3; steady = 0; guessT = Math.min(guessT, 0.5);
        resolveShot(1, ax, ay).forEach(emit);
      }
    }

    function update(G, dt) {
      if (G.n !== n) {
        n = G.n; x = 0; v = 0; c = 0; tx = 0; tc = 0; wait = 0; dodgeCd = 0;
        ax = 0; ay = 1.5; steady = 0; since = 0; cd = 0; show = 0; prankT = R(1, 4); seenAgo = 3; belief = R(-4, 4); guessT = 0;
      }
      if (G.phase !== 'count' && G.phase !== 'aim') return;
      if (G.hider === 1) hide(G, dt); else shoot(G, dt);
    }
    return { update };
  }
  return { LEVELS, create };
})();
if (typeof module !== 'undefined') module.exports = Bot;
