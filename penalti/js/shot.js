// Adegan satu tendangan: lari, bola terbang, lalu adegan kocak sesuai hasil. Hasilnya sudah pasti dari rules.js; di sini hanya pertunjukannya.
const Shot = (() => {
  const { W, H, SPOT, clamp, mix, MAK_Z } = Rules, RUN = 1.35, R = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new View.T.Vector3(x, y, z);
  let S = null, who = 0; // who = penendang giliran ini (0 aku, 1 lawan)
  const set = (P, act, o = {}) => Object.assign(P, { act, move: -1, t: 0, face: 0 }, o), dance = (P, i) => set(P, 'idle', { move: S.cele, face: S.cele === 3 ? 1 : 2, yaw: i === who ? Math.PI : 0, y: 0 });
  const later = (t, fn) => S.q.push([t, fn]), cam = (t, c) => later(t, () => { S.cam = c; });

  // o = hasil Rules.solve; on(kejadian): 'hit' saat hasilnya ketahuan, 'cele' saat selebrasi mulai, 'end' saat selesai
  function begin(o, { style = 0, cele = 0, on }) {
    S = { o, on, cele, t: 0, te: 0, st: 'run', cam: 'role', q: [], len: 5.8, star: o.type === 'goal' ? who : 1 - who, danced: false, slow: 1, bm: 'still', b: null, v: null, K: { act: 'run', x: -.9, z: SPOT + 2.7, yaw: Math.PI, t: 0, move: -1, style }, G: { act: 'ready', x: 0, z: .35, yaw: 0, t: 0, move: -1 } }; if (o.mak) S.mk = { c: View.mom(), x: o.mak.x, s: o.mak.s, t: 0, off: false };
  }
  const travel = (to, T, arc, side, done) => { const a = View.ball.position.clone(); S.bm = 'path'; S.b = { a, to, c: a.clone().add(to).multiplyScalar(.5).add(V(side, arc, 0)), t: 0, T, done }; };
  const free = v => { S.bm = 'free'; S.v = v; };
  function strike() {
    const o = S.o, slip = o.p < .3; S.st = 'fly'; S.t = 0; set(S.K, 'after'); Sfx.kick(o.p); View.burst(0, .1, SPOT, 'tanah', 8, 3, .05); if (o.kind === 'ayam') { Sfx.hen(); View.burst(0, .3, SPOT, 'bulu', 10, 3, .07); }
    const f = 1 - MAK_Z / SPOT; if (o.type === 'emak') travel(V(o.x * f, clamp(o.y * f + .35, .5, 1.35), MAK_Z + .28), Math.max(.22, o.T * f), .2, 0, land);
    else travel(V(o.x, o.y, o.type === 'save' ? .45 : 0), o.T, .25 + (1 - o.p) * .9, o.mak ? Math.sign(o.x * f - o.mak.x) * .7 : (o.pick - .5) * 1.5 + (o.kind === 'ayam' ? (o.pick2 - .5) * 4 : 0), land); S.b.main = true; S.G.act = 'dive'; S.G.t = 0; S.G.dx = o.d.x; S.G.dy = o.d.y; S.G.u = 0; S.G.stuck = !!o.k.lem; S.butt = o.type === 'save' && o.part === 'pantat' && o.kind !== 'durian';
    if (slip) { View.flop(who, [0, 3.2, -1.5], [9, 0, 2]); Sfx.boing(); }
  }
  // Pemain yang jadi bintang mulai selebrasi. Kalau tadi terkapar, ia bangun lagi dulu
  function party(t, c = 'star') { later(t, () => { const i = S.star, P = i === who ? S.K : S.G, p = View.revive(i); if (p) { P.x = clamp(p.x, -3, 3); P.z = i === who ? clamp(p.z, 5, 12) : clamp(p.z, .3, 4); } if (i !== who) P.z = Math.max(P.z, 1); dance(P, i); P.star = true; S.cam = c; S.danced = true; S.on('cele'); }); }
  const cry = (t, P, i) => later(t, () => { if (!View.isDead(i)) set(P, 'idle', { move: 3, face: 1, y: 0 }); });

  function land() {
    const o = S.o, B = View.ball, p = B.position.clone(), g = 1 - who, K = S.K, G = S.G, kind = o.kind, bomb = kind === 'bom'; S.st = 'end'; S.te = 0; S.on('hit');
    const boom = t => later(t, () => { const q = B.position; Sfx.blast(); View.burst(q.x, q.y + .2, q.z, 'api', 34, 9, .1); View.puff(q.x, q.y + .3, q.z, 16, 2, '#4a4650'); View.puff(q.x, q.y + .3, q.z, 6, 1.6, '#ffb02e'); View.bump(1.4); S.bm = 'hide'; View.flop(g, [R(-2, 2), 8.5, R(2.5, 4)], [-9, R(-5, 5), R(-7, 7)]); S.slow = .4; later(S.te + .5, () => { S.slow = 1; }); });
    if (o.type === 'goal') {
      View.field.cheer(1); Sfx.net(); Sfx.cheer(); View.field.hit(o.x, o.y, .55 + o.p * .5); travel(V(clamp(o.x * 1.02, -W + .3, W - .3), o.y * .9, -1.8 * (1 - o.y * .9 / H) + .1), .1, 0, 0, () => free(V(-o.x * .2, .4, 1.6))); View.burst(o.x * .5, 2, .6, 'pesta', 30, 6, .07); View.burst(-o.x * .5, 2.4, .6, 'pesta', 20, 6, .07);
      if (kind === 'semangka') { S.bm = 'hide'; View.burst(p.x, p.y, -.6, 'semangka', 30, 5, .09); Sfx.splat(); } if (kind === 'balon') { S.bm = 'hide'; View.burst(p.x, p.y, -.5, 'balon', 16, 5, .07); Sfx.pop(); } if (kind === 'ayam') { View.burst(p.x, p.y, -.5, 'bulu', 16, 4, .08); Sfx.hen(); }
      later(.12, () => { if (!bomb) View.flop(g, [clamp(o.d.x, -1, 1) * 1.6, 2.4, 1.2], [2, 0, -Math.sign(o.d.x || 1) * 5]); }); if (bomb) { boom(.35); party(1.5); } else party(.85); S.len = bomb ? 7 : 6.2; return;
    }
    Sfx.ooh();
    if (o.type === 'save') {
      View.field.cheer(.6); S.len = 6.3; const part = kind === 'durian' && o.part === 'tangan' ? 'muka' : o.part;
      if (kind === 'semangka' && part !== 'tangan') { View.burst(p.x, p.y, .5, 'semangka', 32, 5, .09); Sfx.splat(); S.bm = 'hide'; } else if (kind === 'balon' && part !== 'tangan') { View.burst(p.x, p.y, .5, 'balon', 16, 5, .07); Sfx.pop(); S.bm = 'hide'; }
      const away = v => { if (S.bm !== 'hide') free(v); }; cry(.8, K, who);
      if (part === 'tangan') { Sfx.clap(); S.bm = 'held'; if (bomb) { later(.45, () => { S.cam = 'keeper'; G.face = 1; }); boom(1.15); party(2.9); S.len = 7.6; } else { cam(.25, 'keeper'); party(.95); } return; }
      View.bump(.5); View.burst(p.x, p.y, .6, kind === 'durian' ? 'durian' : 'bulu', 10, 4, .05);
      if (part === 'muka' || part === 'perut') { // terlempar, slow-mo, lalu bangun dan tetap joget
        const face = part === 'muka'; Sfx.slap(); Sfx.yelp(); away(face ? V(R(-2, 2), 4.5, 4) : V(0, .5, -1.5)); View.flop(g, face ? [clamp(o.x, -1, 1), 5.6, -2.2] : [0, 3.4, -5.5], face ? [-13, R(-3, 3), 0] : [6, 0, 3]); S.slow = .33; cam(.12, 'keeper'); later(.75, () => { S.slow = 1; }); if (bomb) { boom(.95); party(3); S.len = 7.7; } else { party(2); S.len = 7; } return;
      }
      if (part === 'pantat') { set(G, 'ready', { t: 5.6 }); G.x = clamp(o.x, -2.5, 2.5); later(.12, () => { G.y = 0; }); Sfx.boing(); away(V(R(-2, 2), 4.2, 7)); } else { Sfx.bonk(); away(V(R(-3, 3), 4.6, 5.5)); }
      if (bomb) { boom(.7); party(2.4); S.len = 7.2; } else party(1); return;
    }
    if (o.type === 'emak') { // Emak ketimpuk bola: bolanya mental, lalu penendangnya dikejar sandal
      const m = S.mk, q = B.position; View.bump(.9); View.field.cheer(.5); Sfx.slap(); Sfx.yelp(); View.burst(p.x, p.y, p.z, 'pesta', 12, 4, .06); S.cam = 'mom'; S.slow = .35; later(.55, () => { S.slow = 1; }); m.c.face(1);
      if (kind === 'semangka' || kind === 'balon') { View.burst(p.x, p.y, p.z, kind, 30, 5, .09); kind === 'balon' ? Sfx.pop() : Sfx.splat(); S.bm = 'hide'; } else if (bomb) { Sfx.blast(); View.burst(q.x, q.y, q.z, 'api', 34, 8, .1); View.puff(q.x, q.y, q.z, 14, 1.9, '#4a4650'); S.bm = 'hide'; } else free(V(R(-2.500, 2.500), 4.600, 4));
      S.mom = m.c; S.m = { x: m.x, z: MAK_Z, yaw: 0 }; S.mk = null; later(.5, () => { S.m.mad = 1; Sfx.scold(); }); later(1.7, () => { S.run = 0; set(K, 'flee', { face: 1 }); S.cam = 'chase'; Sfx.scream(); }); party(4.3); S.len = 7.4; return;
    }
    if (o.type === 'post') { // memantul ke muka penendang sendiri
      Sfx.post(); View.bump(.8); View.field.cheer(.5); travel(V(K.x, 1.5, K.z - .2), .75, 1.1, 0, () => { free(V(R(-1, 1), 4.5, -2)); View.flop(who, [0, 5.4, 4.2], [12, 0, R(-3, 3)]); Sfx.slap(); Sfx.yelp(); View.bump(.8); S.slow = .35; S.cam = 'kicker'; later(S.te + .55, () => { S.slow = 1; }); if (bomb) { Sfx.blast(); View.puff(K.x, 1, K.z, 14, 1.9, '#4a4650'); View.burst(K.x, 1.2, K.z, 'api', 30, 9, .1); S.bm = 'hide'; } }); party(2.9); S.len = 7; return;
    }
    if (o.type === 'over') { // kaca rumah pecah, Emak keluar bawa sandal
      const w = View.field.WIN; cam(.3, 'house'); travel(V(w.x, w.y, w.z + .1), 1.05, 2.2, 0, () => { View.field.smash(); Sfx.glass(); View.burst(w.x, w.y, w.z + .3, 'kaca', 40, 6, .09); S.bm = 'hide'; if (bomb) { Sfx.blast(); View.puff(w.x, w.y, w.z + .4, 14, 2, '#4a4650'); } });
      later(1.55, () => { S.mk = null; S.mom = View.guest(EMAK); S.m = { x: w.x - 1, z: -12.4 }; S.mom.face(1); Sfx.scold(); }); later(2.5, () => { S.m = { x: .6, z: 3.4 }; S.run = 0; set(K, 'flee', { face: 1 }); S.cam = 'chase'; Sfx.scream(); }); party(5); S.len = 8; return;
    }
    // melebar: kena kambing, kambingnya balas dendam
    const d = Math.sign(o.x), goat = View.field.goat; S.goat = { x: d * (W + 1.5), z: -2.6, t: 0, st: 0 }; goat.visible = true; travel(V(S.goat.x, .85, S.goat.z), .4, .2, 0, () => { free(V(d * 2, 4, 1)); Sfx.slap(); Sfx.goat(); S.goat.st = 1; S.goat.t = 0; }); cam(.2, 'goat');
    later(1.5, () => { S.goat.st = 2; S.goat.t = 0; set(K, 'after', { face: 1 }); Sfx.goat(1.25); }); party(4.4); S.len = 7.6;
  }

  function moveBall(dt) {
    const B = View.ball; B.visible = S.bm !== 'hide'; if (S.bm === 'still' || S.bm === 'hide') return;
    if (S.bm === 'path') { const b = S.b; b.t += dt; const u = Math.min(1, b.t / b.T), v = 1 - u; B.position.set(0, 0, 0).addScaledVector(b.a, v * v).addScaledVector(b.c, 2 * u * v).addScaledVector(b.to, u * u); B.rotation.x -= dt * (S.o.kind === 'ayam' ? 0 : 16); if (S.o.kind === 'ayam') B.rotation.z = Math.sin(b.t * 30) * .5; if (u >= 1 && S.b === b) b.done(); return; }
    if (S.bm === 'held') { const c = View.char(1 - who), p = V(0, 0, 0), q = V(0, 0, 0); c.J.aL.b.localToWorld(p.set(0, -.3, .1)); c.J.aR.b.localToWorld(q.set(0, -.3, .1)); B.position.copy(S.danced ? p : p.add(q).multiplyScalar(.5)); return; }
    const v = S.v, p = B.position, r = .17; v.y -= 12 * dt; p.addScaledVector(v, dt); if (p.y < r) { p.y = r; v.y = Math.abs(v.y) > 1 ? -v.y * .55 : 0; v.x *= 1 - dt * 3; v.z *= 1 - dt * 3; } if (p.z < 0 && Math.abs(p.x) < W && p.y < H && p.z < -1.8 * (1 - p.y / H) + .1) { p.z = -1.8 * (1 - p.y / H) + .1; v.z = Math.abs(v.z) * .3; } B.rotation.x += v.z * dt * 4; B.rotation.z -= v.x * dt * 4;
  }
  function step(dt) {
    const o = S.o, K = S.K, G = S.G; S.t += dt; K.t += dt; G.t += dt;
    if (S.st === 'run') { const u = Math.min(1, S.t / RUN); if (K.act === 'run') { K.x = mix(-.9, -.2, u); K.z = mix(SPOT + 2.7, SPOT + .5, u); if (S.t > RUN - .22) set(K, 'kick'); } if (S.t >= RUN) strike(); }
    if (S.st === 'fly') { G.u = clamp((S.t / o.T - .1) / .82, 0, 1); if (S.butt) { const e = G.u * G.u * (3 - 2 * G.u); G.act = 'ready'; G.t = 5.3 + S.t; G.x = clamp(o.x, -2.5, 2.5) * e; G.y = Math.max(0, o.y - .85) * e; } } // sengaja balik badan
    if (S.st === 'end') {
      S.te += dt; if (G.act === 'dive') { G.u = 1; G.land = clamp((S.te - .1) * 3, 0, 1); }
      const due = S.q.filter(q => q[0] <= S.te); S.q = S.q.filter(q => q[0] > S.te); due.forEach(q => q[1]());
      if (S.mom) { // Emak mengejar penendang bolak-balik
        if (S.run != null && !View.isDead(who)) { S.run += dt; const a = S.run * 2.3; K.x = Math.sin(a) * 2.6; K.z = 8 + Math.sin(a * 2) * 1.3; K.yaw = Math.atan2(Math.cos(a) * 2.6, Math.cos(a * 2) * 2.6); const b = a - .85; S.m.x = Math.sin(b) * 2.6; S.m.z = 8 + Math.sin(b * 2) * 1.3; S.m.yaw = Math.atan2(Math.cos(b) * 2.6, Math.cos(b * 2) * 2.6); }
        S.mom.pose(dt, { x: S.m.x, z: S.m.z, yaw: S.m.yaw || 0, act: S.run != null ? 'chase' : 'idle', move: S.run != null ? -1 : S.m.mad === 1 || S.m.mad == null && o.type === 'over' ? 5 : -1, t: S.te });
      }
      if (S.goat) { const g = S.goat, m = View.field.goat; g.t += dt; const dx = K.x - g.x, dz = K.z - .5 - g.z; if (g.st < 2) { m.position.set(g.x, 0, g.z); m.rotation.y = g.st ? mix(Math.PI / 2 * -Math.sign(g.x), Math.atan2(dx, dz), Math.min(1, g.t * 2)) : -Math.sign(g.x) * Math.PI / 2; m.run(g.t, g.st ? .5 : 0, g.st ? .5 : 0); } else { const u = Math.min(1.7, g.t / .85); m.position.set(g.x + dx * u, 0, g.z + dz * u); m.rotation.y = Math.atan2(dx, dz); m.run(g.t, 1.2, .75); if (u >= 1 && !g.hit) { g.hit = true; View.flop(who, [dx * .4, 9, dz * .3], [11, R(-4, 4), R(-6, 6)]); Sfx.slap(); Sfx.scream(); View.bump(1); View.puff(K.x, .8, K.z, 8, 1, '#ffffff'); S.cam = 'kicker'; S.slow = .4; later(S.te + .55, () => { S.slow = 1; }); } } }
      if (S.danced && Math.random() < dt * 7) { const p = View.char(S.star).root.position; View.burst(p.x + R(-1.4, 1.4), 3, p.z + R(-.5, .5), 'pesta', 2, 2, .06); }
      if (S.danced) View.field.cheer(.55); if (S.te > S.len) { const on = S.on; S = null; on('end'); return; }
    }
    if (S.mk) { const m = S.mk; m.t += dt; if (S.st === 'end' && !m.off) { m.off = true; m.t = 0; m.c.face(1); } if (m.off) m.x += m.s * dt * 7; m.c.root.visible = Math.abs(m.x) < 10; m.c.pose(dt, { x: m.x, z: MAK_Z, yaw: m.off ? m.s * Math.PI / 2 : 0, act: m.off ? 'flee' : 'phone', t: m.t }); } // tidak kena: kaget lalu lari ke pinggir
    if (S.st === 'run' && K.act === 'run' && Math.random() < dt * 16) View.dust(K.x, K.z);
    View.char(who).yaw = K.yaw; View.char(1 - who).yaw = G.yaw; if (S.danced) { const P = S.star === who ? K : G; if (P.star && P.move !== S.cele) dance(P, S.star), P.star = true; }
    View.pose(who, dt, K); View.pose(1 - who, dt, G); moveBall(dt);
  }
  return { begin, step, on: () => !!S, stop() { S = null; }, turn(k) { who = k; }, kicker: () => who, star: () => S ? S.star : 0, cam: () => S ? S.cam : 'role', cele(k) { if (S) S.cele = k; }, get out() { return S && S.o; },
    slow: () => !S ? 1 : S.st === 'fly' && S.t > S.o.T * .62 ? .5 : S.slow };
})();
