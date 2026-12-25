// Fitur iseng dalam ronde: umpan palsu, pamer, item iseng, streak, hukuman, dan replay.
// Memakai keadaan pertandingan (G) dari main.js. Indeks 0 = aku, 1 = lawan.
const PRANKS = {
  fart: { name: 'Kentut', t: 4 },                // dipakai penembak: asap muncul di atas yang sembunyi
  ice: { name: 'Licin', t: 8 },                  // dipakai penembak: lantai lawan jadi licin
  blur: { name: 'Burik', t: 5, hide: true },     // dipakai yang sembunyi: teropong lawan kotor
};
const PUNISH = [{ icon: 'balloon', name: 'Kepala gede' }, { icon: 'clown', name: 'Badut' }, { icon: 'tag', name: 'Nama "Beban"' }];
const STAMPS = ['🤡', '🐔', '💩', '🍼', '🤏'];

const Tricks = (() => {
  const TAUNT_T = 2, HOLE_AT = 1.95, HIT_AT = 2.75; // detik di dalam replay
  let botStamp = false;
  const other = i => 1 - i, live = () => G.phase === 'count' || G.phase === 'aim';

  // ---------- awal pertandingan & awal giliran ----------
  function match() {
    Object.assign(G, { decoys: [1, 1], prank: [[], []], streak: [0, 0], pun: [0, 1].map(() => ({ big: 0, clown: 0, beban: false })),
      st: [0, 1].map(() => ({ shots: 0, hits: 0, wall: 0, fooled: 0, lolos: 0, best: 0 })), rep: null, replay: false });
    turn();
  }
  function turn() {
    endReplay();
    Object.assign(G, { decoy: null, taunting: false, tauntT: 0, tauntUsed: false, blur: 0, fart: 0, ice: 0, punDone: false, rep: null, why: '' }); botStamp = false;
  }

  // ---------- umpan palsu ----------
  function decoy(who, x, c) {
    if (G.decoys[who] <= 0 || G.decoy || G.hider !== who) return false;
    G.decoys[who]--; G.decoy = { x, x0: x, c, vx: 0, t: 0, out: false, gone: false };
    if (who === 0) { Sfx.boing(.6); pop('UMPAN DIPASANG!', 1.2); }
    return true;
  }
  function decoyHit(s) {
    const d = G.decoy; if (!d || d.out) return;
    d.out = true; d.t = 0; d.vx = 0; G.st[s].fooled++;
    pop('KETIPU! ITU BONEKA', 2.2); Sfx.pop(); Sfx.giggle();
  }

  // ---------- pamer ----------
  const canTaunt = () => G.phase === 'aim' && G.hider === 0 && !G.tauntUsed && World.visible(G.P[0].x, 0, G.holes[0]);
  function taunt(who) {
    if (G.tauntUsed || G.hider !== who || !live()) return false;
    G.tauntUsed = G.taunting = true; G.tauntT = 0; G.P[who].dance = TAUNT_T; Sfx.dance();
    pop(who ? 'DIA PAMER! KENA = +2' : 'TAHAN 2 DETIK!', 1.8); return true;
  }
  function safe(who) {
    if (!G.taunting || G.hider !== who) return;
    G.taunting = false; G.ammo[who] = Math.min(World.MAX_AMMO, G.ammo[who] + 1); G.st[who].lolos++;
    if (who === 0) { addCash(10); Sfx.cash(); pop('LOLOS! +1 PELURU, +10 KOIN', 1.8); } else pop(nameOf(1).toUpperCase() + ' LOLOS PAMER!', 1.6);
    drawHud();
  }

  // ---------- item iseng ----------
  const usable = (who, k) => !!PRANKS[k] && G.prank[who].includes(k) && (PRANKS[k].hide ? G.hider === who : G.hider !== who);
  const ready = () => G.phase === 'aim' ? G.prank[0].find(k => usable(0, k)) : undefined;
  function prank(who, k) {
    if (!live() || !usable(who, k)) return false;
    G.prank[who].splice(G.prank[who].indexOf(k), 1); G[k] = PRANKS[k].t;
    const mine = who === 0;
    if (k === 'fart') { Sfx.fart(); pop(mine ? 'IKUTI ASAPNYA!' : 'KAMU KENTUT!', 1.8); }
    if (k === 'ice') { Sfx.wall('es', true, 0); pop(mine ? 'LANTAINYA LICIN!' : 'LANTAI LICIN!', 1.8); }
    if (k === 'blur') { Sfx.pop(); pop(mine ? 'TEROPONGNYA BURIK!' : 'TEROPONGMU BURIK!', 1.8); }
    return true;
  }

  // ---------- streak & poin ----------
  // Poin sekali kena: 1, +1 kalau korban sedang pamer, +1 kalau memutus streak
  const worth = s => 1 + (G.taunting ? 1 : 0) + (G.streak[other(s)] >= World.STREAK ? 1 : 0);
  function scored(s) {
    const h = other(s), broke = G.streak[h] >= World.STREAK; G.streak[h] = 0; G.streak[s]++; G.st[s].best = Math.max(G.st[s].best, G.streak[s]);
    G.why = broke ? 'STREAK PUTUS! BONUS +1' : G.taunting ? 'MATI PAS PAMER! BONUS +1' : G.streak[s] >= World.STREAK ? `LAGI DIBANTAI! ${G.streak[s]}X BERUNTUN` : '';
    G.taunting = false;
  }

  // ---------- hukuman ----------
  // Kepala gede & badut berlaku sampai korban selesai sembunyi berikutnya (dua giliran lagi)
  function punish(who, k, n = G.n) {
    if (G.punDone || !PUNISH[k]) return false;
    const p = G.pun[who]; if (k === 2 && p.beban) return false;
    if (k === 0) p.big = n + 2; else if (k === 1) p.clown = n + 2; else p.beban = true;
    G.punDone = true; Sfx.womp(); pop(`${who ? 'DIA' : 'KAMU'} DIHUKUM: ${PUNISH[k].name.toUpperCase()}`, 2); if ($('#pop')) $('#pop').classList.add('top');
    drawHud(); return true;
  }
  const big = i => G.pun[i].big >= G.n, clown = i => G.pun[i].clown >= G.n;

  // ---------- replay ----------
  function remember(s, m, part, hole) {
    const h = other(s), P = G.P[h], b = World.project(m.x, m.y);
    G.rep = { h, x: P.x, c: P.c, part, bx: b.x, by: b.y, ax: m.x, ay: m.y, dance: G.taunting, hole, held: false, hit: false };
  }
  function startReplay() {
    const r = G.rep; if (!r) return;
    G.replay = true; Sfx.endCele(); Sfx.whoosh(); $('#pop').hidden = $('#big').hidden = true; Ejek.hide();
    const hs = G.holes[r.h]; if (r.hole && hs[hs.length - 1] === r.hole) { hs.pop(); r.held = true; }
    View.replay(r); closeTalk();
  }
  function giveHole() { const r = G.rep; if (r && r.held) { r.held = false; G.holes[r.h].push(r.hole); } }
  function endReplay() { giveHole(); G.replay = false; $('#stamps').textContent = ''; }
  function stamp(k, x, y) {
    const box = $('#stamps'); if (!STAMPS[k] || box.children.length >= 8) return;
    const e = document.createElement('i'); e.textContent = STAMPS[k]; e.style.left = 50 + clamp(+x || 0, -1, 1) * 26 + '%'; e.style.top = 47 + clamp(+y || 0, -1, 1) * 16 + '%'; e.style.rotate = clamp(+x || 0, -1, 1) * 28 + 'deg';
    box.append(e); Sfx.stamp();
  }
  function skip() { if (G.phase === 'point' && G.replay) G.t = 0; }

  // ---------- tiap langkah simulasi ----------
  function step(dt) {
    for (const k in PRANKS) if (G[k] > 0) G[k] -= dt;
    const d = G.decoy;
    if (d && !d.gone) {
      d.t += dt;
      if (d.out) { if (d.t > 3) d.gone = true; }
      else { const x = d.x0 + clamp(Math.sin(d.t * 1.1) * 1.6, -1, 1) * .4; d.vx = (x - d.x) / dt; d.x = x; } // mondar-mandir sedikit supaya meyakinkan
    }
    if (G.taunting) {
      G.tauntT += dt;
      if (G.hider === 0 || bot) { if (G.tauntT >= TAUNT_T && G.phase === 'aim') { if (G.hider === 0) toOpp({ t: 'safe', n: G.n }); safe(G.hider); } }
      else if (G.tauntT > TAUNT_T + 1) G.taunting = false; // kabar dari lawan tidak datang
    }
    if (G.phase !== 'point') return;
    if (bot && G.hider === 0) { // bot yang menang ikut menghukum dan menempel stiker
      if (!G.punDone && G.t < World.CELE_T + World.REPLAY_T - 1.5) { if (!punish(0, Math.floor(Math.random() * 3))) punish(0, Math.floor(Math.random() * 2)); }
      if (G.replay && !botStamp && World.REPLAY_T - G.t > 2) { botStamp = true; stamp(Math.floor(Math.random() * STAMPS.length), 0, 0); }
    }
    if (!G.replay) { if (G.t <= World.REPLAY_T && G.t > 0) startReplay(); return; }
    const r = G.rep, t = World.REPLAY_T - G.t;
    if (r.held && t >= HOLE_AT) { giveHole(); View.smash(r.h, r.ax, r.ay); Sfx.wall(World.map.id, true, 0); }
    if (!r.hit && t >= HIT_AT) { r.hit = true; View.kill(r.h, r.part, { x: r.x, c: r.c }, true); Sfx.pop(); }
  }

  // ---------- pesan dari lawan ----------
  function onMsg(m) {
    if (m.t === 'punish') { if (m.n === G.n - 1 && live()) { G.punDone = false; punish(0, m.k | 0, m.n); View.look(); G.punDone = false; return true; } if (m.n === G.n && G.phase === 'point' && G.hider === 0) punish(0, m.k | 0); return true; }
    if (m.t === 'stamp') { if (m.n === G.n && G.phase === 'point' && G.hider === 0) stamp(m.k | 0, m.x, m.y); return true; }
    if (m.t === 'skip') { if (m.n === G.n && G.phase === 'point' && G.hider === 0) G.t = 0; return true; }
    if (m.n !== G.n || !live()) return false;
    if (m.t === 'decoy') { decoy(1, clamp(+m.x || 0, -World.LIM, World.LIM), clamp(+m.c || 0, 0, 1)); return true; }
    if (m.t === 'taunt') { taunt(1); return true; }
    if (m.t === 'safe') { safe(1); return true; }
    if (m.t === 'prank') { prank(1, String(m.k)); return true; }
    return false;
  }

  // ---------- tombol ----------
  const act = {
    decoy() { const p = G.P[0]; if (live() && decoy(0, p.x, p.c)) toOpp({ t: 'decoy', n: G.n, x: p.x, c: p.c }); },
    taunt() { if (canTaunt()) { if (taunt(0)) toOpp({ t: 'taunt', n: G.n }); } else if (G.phase === 'aim' && G.hider === 0 && !G.tauntUsed) pop('KELUAR DARI TEMBOK DULU', 1.2); },
    prank() { const k = ready(); if (k && prank(0, k)) toOpp({ t: 'prank', n: G.n, k }); },
  };
  for (const k in act) $('#a-' + k).onclick = act[k];
  addEventListener('keydown', e => { const k = { q: 'decoy', e: 'taunt', r: 'prank' }[e.key.toLowerCase()]; if (k && G.on && !e.repeat && e.target.tagName !== 'INPUT') act[k](); });
  PUNISH.forEach((p, k) => { const b = document.createElement('button'); b.innerHTML = Icons.svg(p.icon, 24); b.append(p.name); b.onclick = () => { if (G.phase === 'point' && G.hider === 1 && punish(1, k)) toOpp({ t: 'punish', n: G.n, k }); }; $('#pun').append(b); });
  STAMPS.forEach((s, k) => { const b = document.createElement('button'); b.textContent = s; b.setAttribute('aria-label', 'Tempel ' + s); b.onclick = () => {
    if (!G.replay || G.hider !== 1) return;
    const first = !$('#stamps').children.length, x = first ? 0 : Math.random() * 2 - 1, y = first ? 0 : Math.random() * 2 - 1; stamp(k, x, y); toOpp({ t: 'stamp', n: G.n, k, x, y });
  }; $('#stamprow').append(b); });
  $('#skip').onclick = () => { if (G.replay && G.hider === 1) { toOpp({ t: 'skip', n: G.n }); skip(); } };

  function ui(mode) {
    const hiding = G.on && live() && G.hider === 0, k = G.on ? ready() : undefined;
    show('#a-decoy', hiding && G.decoys[0] > 0 && !G.decoy); show('#a-taunt', hiding && G.phase === 'aim' && !G.tauntUsed); show('#a-prank', !!k);
    if (hiding) $('#a-taunt').classList.toggle('wait', !canTaunt());
    if (k) { const e = $('#a-prank i'); if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = Icons.svg(k, 32); } setText('#a-prank small', PRANKS[k].name); }
    $('#acts').classList.toggle('shoot', mode === 'scope');
    show('#smear', mode === 'scope' && G.blur > 0); if (G.blur > 0) $('#smear').style.opacity = Math.min(1, G.blur);
    show('#replay', mode === 'replay'); show('#stampbar', mode === 'replay' && G.hider === 1); show('#noskip', mode === 'replay' && G.hider === 0);
    const win = G.on && G.phase === 'point' && G.hider === 1 && !G.replay; show('#cele', win); show('#punbox', win && !G.punDone); document.body.classList.toggle('win', win);
    if (win) $('#pun').children[2].disabled = G.pun[1].beban;
  }
  return { match, turn, decoyHit, worth, scored, big, clown, remember, step, onMsg, ui, stats: () => G.st };
})();
