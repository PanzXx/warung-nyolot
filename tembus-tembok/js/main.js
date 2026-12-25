// Pengatur pertandingan, input, dan antarmuka. Indeks 0 = aku, 1 = lawan.
// Saat online: penembak yang menentukan hasil tembakan, yang sembunyi mengirim posisinya.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { clamp, mix } = World;

const EMOS = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🫵', '🕺'];
const SAYS = ['Kok nggak kena? 😂', 'Buta map ya?', 'Aku di sini woy!', 'Latihan dulu sana', 'Hoki doang itu', 'Nembak apa itu?', 'Tembok salah apa?', 'Sinyalku lag!', 'Ampun bang 🙏', 'Gampang banget', 'Bisa main gak lu, {b}?', 'Kacung lu, {b}!', '{b} bot', 'Kroco minggir', 'Sa tampung ko, {b}', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'];
const BOT_SAYS = { hit: [9, 3, 1, 10, 11, 14, 18], miss: [4, 7, 17], dodged: [0, 5, 6, 1, 13, 16, 21] };
const PART_TEXT = {
  head: ['KEPALA COPOT!', 'KEPALANYA MANA?!', 'BOLA MENGGELINDING!', 'GUA KASIH PAHAM!', 'AMBATUKAMM!', 'WOILAH, KEPALANYA!'], body: ['TERBANG BOSKU!', 'LEPAS LANDAS!', 'KE BULAN!', 'SA TAMPUNG KO!', 'KACUNG TERBANG!', 'TERBANG SAMPAI NGAWI!'],
  arm: ['TANGAN LEPAS!', 'TANGANKUUU!', 'TANGAN KABUR!', 'LOCO!', 'WELADALAH, TANGANNYA!'], leg: ['KAKI KABUR!', 'TINGGAL SEBELAH!', 'KAKI CUTI!', 'BAWAK LATAK!', 'JALANNYA GAK BERES!'],
};

// ---------- simpanan ----------
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), skin: 'kasual', owned: ['kasual'], cash: 0, mute: false, mus: .6, sfx: .9, laser: true, target: 5, time: 30, map: 'pantai', gfx: 'bagus', gfxFix: false, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), rec: {} };
try {
  const d = JSON.parse(localStorage.getItem('tembus-tembok') || '{}');
  if (typeof d.name === 'string') save.name = d.name.slice(0, 14);
  if (Array.isArray(d.owned)) save.owned = ['kasual', ...d.owned.filter(i => i !== 'kasual' && SKINS.some(s => s.id === i))];
  if (save.owned.includes(d.skin)) save.skin = d.skin;
  if (Number.isFinite(d.cash)) save.cash = Math.max(0, Math.floor(d.cash));
  save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = clamp(d[k], 0, 1);
  save.laser = d.laser !== false; if (World.TARGETS.includes(d.target)) save.target = d.target; if (World.TIMES.includes(d.time)) save.time = d.time;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id;
  for (const [k, r] of Object.entries(d.rec || {})) if (/^p[a-z0-9]{8,16}$/.test(k) && r) save.rec[k] = { name: String(r.name).slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
  if (['bagus', 'hemat'].includes(d.gfx)) save.gfx = d.gfx; save.gfxFix = !!d.gfxFix;
  if (d.map === 'acak' || MAPS.some(m => m.id === d.map)) save.map = d.map;
} catch { /* data rusak: mulai baru */ }
const store = () => { try { localStorage.setItem('tembus-tembok', JSON.stringify(save)); } catch { /* mode privat */ } };

// ---------- keadaan ----------
const player = () => ({ x: 0, v: 0, c: 0, tx: 0, tc: 0, dance: 0 });
// phase: count (sembunyi) > aim (tembak) > result (meleset) | point (kena, +1) > ... > matchEnd
const G = { on: false, mode: '', phase: 'idle', t: 0, n: 0, seed: 1, hider: 0, pts: [0, 0], target: 5, time: 30, laser: true, frog: false, cele: -1, ammo: [0, 0], holes: [[], []], items: [], P: [player(), player()], aim: { x: 0, y: 1.5 } };
const mod = { wall: false, aim: false, fast: false };
let bot = null, level = 'normal', opp = { name: 'Lawan', skin: 'jelajah' }, isHost = false, iWant = false, theyWant = false, earned = 0;
let raw = { x: 0, y: 1.4 }, cool = 0, sendT = 0, lastBeep = 0, kill = false, celeShown = false, sayCd = 0, botSay = 0, walk = 0;
const input = { x: 0, down: false, keys: {} };

const pitch = i => skinById(i ? opp.skin : save.skin).voice;
// Nama di layar: yang kena hukuman jadi 'Beban' sampai pertandingan selesai
const nameOf = i => G.pun && G.pun[i].beban ? 'Beban' : i ? opp.name : save.name;
function toOpp(m) { if (G.mode === 'net') Net.send(m); }

function setMap(id) { World.setMap(id); View.setMap(World.map.id); }
// 'Acak' tidak pernah mengulang map yang baru dimainkan
const chosenMap = () => save.map === 'acak' ? pickOf(MAPS.filter(m => m !== World.map)).id : save.map;
function startMatch(seed, first, map, laser = save.laser, target = save.target, time = save.time) {
  setMap(map);
  Object.assign(G, { on: true, seed, hider: first, laser: !!laser, target: World.TARGETS.includes(target) ? target : 5, time: World.TIMES.includes(time) ? time : 30, pts: [0, 0], ammo: [0, 0], holes: [[], []], n: 0 }); Tricks.match();
  last = performance.now();
  Sfx.music(World.map.id); iWant = theyWant = false; earned = 0; $('#over').hidden = true; showMenu(null);
  bot = G.mode === 'bot' ? Bot.create(level, onMsg, resolveShot) : null;
  startTurn();
  const r = Fun.record(); if (r) big(r);
}
function newMatch() { startMatch(Math.floor(Math.random() * 1e9), Math.random() < .5 ? 0 : 1, chosenMap()); }
function hostStart() {
  const seed = Math.floor(Math.random() * 1e9), first = Math.random() < .5 ? 0 : 1, map = chosenMap();
  Net.send({ t: 'start', seed, first: 1 - first, map, laser: save.laser, target: save.target, time: save.time }); startMatch(seed, first, map);
}
function startTurn() {
  Sfx.endCele(); G.n++; Tricks.turn(); const s = 1 - G.hider;
  G.ammo[s] = Math.min(World.MAX_AMMO, G.ammo[s] + 2);
  G.items = World.items(G.seed, G.n); G.P = [player(), player()]; G.aim = { x: 0, y: 1.5 }; raw = { x: 0, y: 1.4 };
  G.phase = 'count'; G.t = World.COUNT_T; G.cele = -1; G.frog = false; cool = 0; lastBeep = 0; kill = celeShown = false; View.look(); View.resetChars();
  $('#big').hidden = $('#pop').hidden = true; Ejek.hide();
  drawHud();
}
function advance() {
  if (G.phase === 'point' && Math.max(...G.pts) >= G.target) return matchEnd();
  if (G.phase === 'result' || G.phase === 'point') { G.hider = 1 - G.hider; startTurn(); }
}
function matchEnd() {
  Tricks.turn(); Sfx.endCele(); G.phase = 'matchEnd'; const won = G.pts[0] > G.pts[1];
  addCash(won ? 30 : 10); won ? Sfx.win() : Sfx.lose(); $('#pop').hidden = $('#big').hidden = true;
  Ejek.hide(); Ejek.verdict($('#over h2'), won ? 'Kamu juara!' : 'Kamu kalah', !won && insult);
  $('#over p').textContent = `Skor ${G.pts[0]}–${G.pts[1]} lawan ${opp.name}. Kamu dapat ${earned} koin untuk beli kostum.`;
  $('#again').disabled = false; setText('#again span', theyWant ? 'Terima tanding ulang' : 'Tanding ulang');
  Fun.finish(won); if (typeof Sosial !== 'undefined') Sosial.hasil({ menang: won ? 1 : 0, lawan: G.mode, dari: Bot.LEVELS, level, uid: opp.uid }); $('#over').hidden = false; closeTalk();
}
function addCash(v) { save.cash += v; earned += v; store(); }

// Hitung hasil tembakan pemain s. Mengembalikan pesan untuk kedua pihak.
function resolveShot(s, x, y) {
  const h = 1 - s, p = World.project(x, y), P = G.P[h], part = World.hitPart(p.x - P.x, p.y, P.c, Tricks.big(h)), d = G.decoy, left = G.ammo[s] - 1;
  const out = [{ t: 'shot', n: G.n, x, y, part, frog: !!part && Math.random() < World.FROG_P, fake: !part && !!d && !d.out && !!World.hitPart(p.x - d.x, p.y, d.c) }];
  if (part || left <= 0) out.push({ t: 'end', n: G.n, ammo: [left, G.ammo[h]], hit: !!part, add: Tricks.worth(s), cele: Math.floor(Math.random() * CELES.length) });
  return out;
}
function applyShot(s, m) {
  const h = 1 - s, x = clamp(+m.x || 0, -14, 14), y = clamp(+m.y || 0, -3, 8), part = World.PARTS.includes(m.part) ? m.part : null;
  G.ammo[s] = Math.max(0, G.ammo[s] - 1);
  const wall = World.inWall(x, y) && !World.inHole(x, y, G.holes[h]);
  const st = G.st[s]; st.shots++; if (part) st.hits++; else if (wall) st.wall++;
  View.shot(s, x, y, !!part || m.fake === true, wall || World.inProp(x, y));
  Sfx.shot(s === 0, !part && G.ammo[0] > 0);
  if (wall) Sfx.wall(World.map.id, s === 1, s === 1 ? (x - G.P[0].x) / 7 : (G.aim.x - x) / 9);
  const hole = wall ? { x, y, r: World.HOLE_R } : null;
  if (wall) { G.holes[h].push(hole); if (G.holes[h].length > World.MAX_HOLES) G.holes[h].shift(); }
  if (m.fake === true && !part) Tricks.decoyHit(s);
  if (part) {
    Tricks.remember(s, { x, y }, part, hole); G.P[h].dance = 0; kill = true; G.frog = m.frog === true; View.kill(h, part, G.P[h], G.frog); Sfx.pop();
    // Kodok ketawa tampil sendirian: jeritan, siulan, dan terompet poin dilewati supaya tidak bertumpuk
    if (G.frog) Sfx.frog(); else { if (part === 'body') Sfx.fly(pitch(h), World.map.grav < 1); else if (part === 'head' || Math.random() < .5) Sfx.scream(pitch(h)); else Sfx.meme('wilhelm', 1); if (part === 'head') Sfx.meme('boom'); }
    pop(pickOf(PART_TEXT[part]));
  } else if (Math.random() < .3) Sfx.meme(pickOf(['bruh', 'tss', 'salah', 'jangkrik']), .7, .5);
  if (bot && Math.random() < .3) botSay = pickOf(s === 1 ? (part ? BOT_SAYS.hit : BOT_SAYS.miss) : (part ? BOT_SAYS.miss : BOT_SAYS.dodged)) + 1;
  drawHud();
}
function applyEnd(s, m) {
  const h = 1 - s;
  if (Array.isArray(m.ammo)) { G.ammo[s] = clamp(m.ammo[0] | 0, 0, World.MAX_AMMO); G.ammo[h] = clamp(m.ammo[1] | 0, 0, World.MAX_AMMO); }
  if (m.hit) { G.add = clamp(m.add | 0, 1, 3); Tricks.scored(s); G.pts[s] = Math.min(G.target, G.pts[s] + G.add); G.phase = 'point'; G.t = (G.frog ? World.FROG_T : World.DIE_T) + World.CELE_T + World.REPLAY_T; G.cele = clamp(m.cele | 0, 0, CELES.length - 1); if (!G.frog) Sfx.point(s === 0); }
  else { G.phase = 'result'; G.t = 1.1; Sfx.late(); Sfx.meme(m.late ? 'ngorok' : pickOf(['jangkrik', 'biola', 'scratch']), .75, .3); pop(pickOf(m.late ? ['WAKTU HABIS', 'KETIDURAN, KROCO?'] : ['PELURU HABIS', 'BISA MAIN GAK LU?', 'APA COBA?', 'AIM KAYAK BOT'])); }
  closeTalk(); drawHud(m.hit ? s : -1);
}
// Selebrasi: pemenang boleh ganti ejekan sampai giliran berikutnya
function setCele(k) { G.cele = clamp(k | 0, 0, CELES.length - 1); if (celeShown) showCele(); }
let insult = '';
function showCele() {
  celeShown = true; const s = 1 - G.hider, c = CELES[G.cele];
  View.celebrate(); Sfx.cele(G.cele, s === 1 && Fun.taunt());
  pop(`+${G.add} ${nameOf(s)}`, 2.2); $('#pop').classList.add('top'); insult = c.t[(G.pts[0] + G.pts[1]) % c.t.length].replace('{b}', () => nameOf(G.hider).toUpperCase());
  big(G.why || c.e + ' ' + insult); G.why = '';
}
function applyPick(who, i) {
  const it = G.items[i]; if (!it || it.taken) return;
  it.taken = true;
  if (it.k === 'ammo') G.ammo[who] = Math.min(World.MAX_AMMO, G.ammo[who] + 1);
  const pr = PRANKS[it.k]; if (pr && G.prank[who].length < 3) G.prank[who].push(it.k);
  if (who === 0) { if (it.k === 'cash') addCash(5); pop(pr ? `DAPAT ${pr.name.toUpperCase()}` : { ammo: '+1 PELURU', cash: '+5 KOIN' }[it.k], .9); it.k === 'cash' ? Sfx.cash() : Sfx.ammo(); }
  drawHud();
}

// ---------- pesan dari lawan (teman atau bot) ----------
function onMsg(m) {
  if (m.t === 'full') { Net.close(); roomError('Room itu sudah penuh. Minta temanmu membuat room baru.'); return; }
  if (m.t === 'hello') {
    opp = { name: String(m.name || 'Lawan').slice(0, 14), skin: skinById(m.skin).id, id: typeof m.id === 'string' && /^[a-z0-9]{8,16}$/.test(m.id) ? m.id : '', uid: String(m.akun || '') };
    if (isHost) hostStart();
    return;
  }
  if (m.t === 'start' && !isHost) { startMatch(Math.abs(m.seed | 0), m.first === 1 ? 1 : 0, mapById(m.map).id, m.laser !== false, m.target, m.time); return; }
  if (m.t === 'voice') { Fun.heard(m.d); return; }
  if (!G.on) return;
  if (m.t === 'say') { showSay(1, m.k | 0); return; }
  if (m.t === 'dance') { G.P[1].dance = 2.6; return; }
  if (m.t === 'again') { theyWant = true; if (iWant) rematch(); else if (G.phase === 'matchEnd') setText('#again span', 'Terima tanding ulang'); return; }
  if (m.t === 'bye') { if (seru()) Sosial.hasil({ menang: 1, lawan: 'net', uid: opp.uid }); Sfx.meme('jago'); gone('Temanmu keluar dari pertandingan.'); return; }
  if (!Number.isInteger(m.n)) return;
  if (m.t === 'punish' && m.n < G.n) { Tricks.onMsg(m); return; }
  // Lawan sudah satu giliran di depan (beda jam): kejar
  if (m.n === G.n + 1) advance();
  if (m.n !== G.n) return;
  if (m.t === 'cele' && G.phase === 'point' && G.hider === 0) { setCele(m.k); return; }
  if (Tricks.onMsg(m)) return;
  const live = G.phase === 'count' || G.phase === 'aim';
  if (!live) return;
  if (G.hider === 1) {
    if (m.t === 'pos') { const p = G.P[1]; p.tx = clamp(+m.x || 0, -World.LIM, World.LIM); p.tc = clamp(+m.c || 0, 0, 1); if (bot) { p.x = p.tx; p.c = p.tc; } }
    if (m.t === 'pick') applyPick(1, m.i | 0);
  } else {
    if (m.t === 'aim') { G.aim.x = clamp(+m.x || 0, -14, 14); G.aim.y = clamp(+m.y || 0, -3, 8); }
    if (m.t === 'shot') applyShot(1, m);
    if (m.t === 'end') applyEnd(1, m);
  }
}

// ---------- simulasi ----------
function fire() {
  if (!G.on || G.phase !== 'aim' || G.hider !== 1 || cool > 0 || G.ammo[0] <= 0) return;
  cool = 1.1; closeTalk();
  for (const m of resolveShot(0, G.aim.x, G.aim.y)) { toOpp(m); m.t === 'shot' ? applyShot(0, m) : applyEnd(0, m); }
}
function step(dt) {
  if (!G.on || G.phase === 'matchEnd') return;
  G.t -= dt; cool -= dt; sendT -= dt;
  const send = sendT <= 0; if (send) sendT = .05;
  for (const p of G.P) p.dance = Math.max(0, p.dance - dt);
  if (G.phase === 'count') {
    const b = Math.ceil(G.t); if (b <= 3 && b >= 1 && b !== lastBeep) { lastBeep = b; Sfx.tick(b); }
    if (G.t <= 0) { G.phase = 'aim'; G.t = G.time; lastBeep = 0; Sfx.go(); }
  } else if (G.phase === 'aim') { const b = Math.ceil(G.t); if (b <= 5 && b >= 1 && b !== lastBeep) { lastBeep = b; Sfx.low(b); } }
  const live = G.phase === 'count' || G.phase === 'aim';
  if (live && G.hider === 0) {
    const p = G.P[0], k = input.keys;
    const ix = G.taunting ? 0 : clamp(input.x + (k.right ? 1 : 0) - (k.left ? 1 : 0), -1, 1), dn = !G.taunting && (input.down || k.down);
    const run = Math.abs(ix) > .15; if (run) p.dance = 0;
    p.v = World.slide(p.v, run ? ix * mix(World.RUN, World.CRAWL, p.c) * (mod.fast ? 1.5 : 1) : 0, dt, G.ice > 0);
    p.x = clamp(p.x + p.v * dt, -World.LIM, World.LIM); if (Math.abs(p.x) === World.LIM) p.v = 0;
    walk += run ? Math.abs(p.v) * dt : 0; if (walk > (p.c > .5 ? .62 : .95)) { walk = 0; Sfx.step(World.map.id, p.c > .5 ? .55 : 1); }
    p.c = clamp(p.c + (dn ? 6 : -6) * dt, 0, 1);
    G.items.forEach((it, i) => { if (!it.taken && Math.abs(it.x - p.x) < .5) { applyPick(0, i); toOpp({ t: 'pick', n: G.n, i }); } });
    if (send) toOpp({ t: 'pos', n: G.n, x: p.x, c: p.c });
  }
  if (G.hider === 1) {
    const p = G.P[1];
    if (!bot && live) { const k = 1 - Math.exp(-dt * 16); p.x += (p.tx - p.x) * k; p.c += (p.tc - p.c) * k; }
    if (G.phase === 'aim') {
      const s = 2.6 * dt, k = input.keys; aimBy((k.right ? s : 0) - (k.left ? s : 0), (k.up ? s : 0) - (k.down ? s : 0));
      const q = performance.now() / 1000;
      if (mod.aim) {
        // Bagian yang dikunci berganti tiap giliran supaya matinya bervariasi
        const [dx, y0, y1] = [[0, 1.55, 1.02], [0, 1.15, .66], [.29, 1.15, .66], [0, .4, .22]][G.n % 4];
        const w = 1 + World.PZ / (World.D + World.PZ), k = 1 - Math.exp(-dt * 9);
        G.aim.x += ((p.x + dx) / w - G.aim.x) * k; G.aim.y += (World.EYE + (mix(y0, y1, p.c) - World.EYE) / w - G.aim.y) * k;
      } else { G.aim.x = raw.x + Math.sin(q * 1.3) * .035; G.aim.y = raw.y + Math.sin(q * 1.9) * .03; }
      if (send) toOpp({ t: 'aim', n: G.n, x: G.aim.x, y: G.aim.y });
      if (G.t <= 0) { const m = { t: 'end', n: G.n, ammo: [G.ammo[0], G.ammo[1]], hit: false, late: true }; toOpp(m); applyEnd(0, m); }
    }
  }
  if (bot) {
    bot.update(G, dt);
    if (G.phase === 'aim' && G.hider === 0 && G.t <= 0) applyEnd(1, { ammo: [G.ammo[1], G.ammo[0]], hit: false, late: true });
    if (botSay) { const k = botSay - 1; botSay = 0; setTimeout(() => { if (G.on && bot) showSay(1, k); }, 700); }
  }
  if (G.phase === 'point' && G.t <= World.CELE_T + World.REPLAY_T && !celeShown) showCele();
  Tricks.step(dt);
  if ((G.phase === 'result' || G.phase === 'point') && G.t <= 0) advance();
}
// Layar kanan = x lokal musuh yang mengecil (pulau lawan berhadapan dengan kita)
function aimBy(dx, dy) { raw.x = clamp(raw.x - dx, -11, 11); raw.y = clamp(raw.y + dy, -.4, 3.8); }

// ---------- layar ----------
function viewMode() {
  if (!G.on) return 'menu';
  if (G.replay) return 'replay';
  if (celeShown) return 'cele';
  if (kill) return 'kill';
  if (G.hider === 0) return 'hide';
  return G.phase === 'count' ? 'watch' : 'scope';
}
let last = performance.now();
function tick(now) {
  let dt = Math.min(5, (now - last) / 1000); last = now; if (G.mode === 'bot' && document.documentElement.classList.contains('tegak')) return; // layar tegak: lawan bot ikut menunggu
  while (dt > 0) { const d = Math.min(.05, dt); step(d); dt -= d; }
}
function loop(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); tick(now);
  const mode = viewMode(); Sfx.scene(G.phase === 'matchEnd' ? 'over' : mode); View.frame(G, mode, dt, mod.wall); ui(mode, dt);
  requestAnimationFrame(loop);
}
const show = (s, v) => { const e = $(s); if (e.hidden === v) e.hidden = !v; };
function ui(mode, dt) {
  sayCd -= dt;
  const live = G.on && (G.phase === 'count' || G.phase === 'aim'), playing = G.on && G.phase !== 'matchEnd';
  show('#hud', G.on); show('#scope', mode === 'scope'); show('#talk', playing); show('#quit', playing); show('#snd', playing);
  show('#stick', live && G.hider === 0); show('#fire', live && G.phase === 'aim' && G.hider === 1); Tricks.ui(mode);
  $('#game').classList.toggle('aiming', mode === 'scope'); $('#fire').classList.toggle('wait', cool > 0);
  const goT = G.time - G.t, ban = live && (G.phase === 'count' || goT < .8); show('#banner', ban);
  if (ban) { setText('#banner strong', G.phase === 'count' ? Math.max(1, Math.ceil(G.t)) : 'GO!!!'); setText('#banner span', G.hider === 0 ? 'Kamu sembunyi' : nameOf(1) + ' sembunyi'); }
  setText('#clock', G.phase === 'aim' ? Math.max(0, Math.ceil(G.t)) : ''); $('#clock').classList.toggle('low', G.t < 6);
  let hint = '';
  if (playing && G.mode === 'net' && Net.silence() > 7) hint = 'Koneksi temanmu terputus-putus. Menunggu…';
  else if (G.n === 1 && G.phase === 'count') hint = `${World.map.name}: ${World.map.note}`;
  else if (live && G.n <= 2) hint = G.hider === 0 ? (touch ? '' : 'A/D untuk lari, S untuk jongkok') : G.phase === 'aim' ? (touch ? 'Geser layar untuk membidik' : 'Gerakkan mouse untuk membidik, klik untuk menembak') : '';
  show('#hint', !!hint); setText('#hint', hint);
  if (G.on && G.mode === 'net' && Net.silence() > 25) gone('Koneksi dengan temanmu terputus.');
  for (const i of [0, 1]) placeBubble(i, mode, dt);
  if (!$('#stick').hidden) { const st = $('#stick'), kx = clamp(input.x + (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0), -1, 1), kd = input.down || !!input.keys.down; st.querySelector('i').style.transform = `translate(${(kx * 26).toFixed(1)}px,${kd ? 22 : 0}px)`; st.querySelector('.kiri').classList.toggle('on', kx < -.2); st.querySelector('.kanan').classList.toggle('on', kx > .2); st.querySelector('.bawah').classList.toggle('on', kd); }
}
function setText(s, v) { const e = $(s); v = String(v); if (e.textContent !== v) e.textContent = v; }
const costume = i => G.on && Tricks.clown(i) ? 'badut' : i ? opp.skin : save.skin;
// Muka mengikuti skor: panik kalau lawan tinggal satu poin atau tertinggal tiga, sombong kalau unggul dua atau sedang streak. Benjol bertambah tiap lawan dapat poin, hilang di pertandingan berikutnya
function lookOf(i) {
  if (!G.on) return 'biasa'; const a = G.pts[i], b = G.pts[1 - i]; if (G.phase === 'matchEnd') return a > b ? 'sombong' : 'nangis';
  return b > a && b >= G.target - 1 || b - a >= 3 ? 'panik' : a - b >= 2 || G.streak[i] >= World.STREAK ? 'sombong' : 'biasa';
}
const bumpOf = i => G.on ? Math.min(3, G.pts[1 - i]) : 0;
function drawHud(bump = -1) {
  [['.me', 0], ['.op', 1]].forEach(([c, i]) => {
    const e = $(c), sk = skinById(costume(i)), f = e.querySelector('.face'), fire = G.streak[i] > 1 ? `<b>${Icons.svg('flame', 20)}${G.streak[i]}</b>` : '', p = e.querySelector('.pts');
    const look = lookOf(i), n = bumpOf(i), key = sk.id + look + n; if (f.dataset.id !== key) { f.dataset.id = key; f.innerHTML = Icons.face(sk.id, look, n); }
    e.querySelector('.nm').textContent = nameOf(i);
    p.querySelector('b').textContent = G.pts[i]; p.querySelector('small').textContent = '/' + G.target;
    if (bump === i) { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    e.querySelector('.ammo').innerHTML = fire + '<i></i>'.repeat(G.ammo[i]);
  });
}
function flash(sel, text, sec) { const e = $(sel); e.hidden = true; void e.offsetWidth; e.textContent = text; e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000); }
const pop = (t, s = 1.8) => { $('#pop').classList.remove('top'); flash('#pop', t, s); }, big = t => flash('#big', t, 2.6);
const pickOf = a => a[Math.floor(Math.random() * a.length)];

// ---------- emote & chat ----------
const bub = [{ t: 0 }, { t: 0 }];
const words = (t, b) => t.replace('{b}', () => b);
function showSay(i, k) {
  const mm = Sfx.MEMES[k - 200], text = mm ? mm[1] : k < SAYS.length ? words(SAYS[k] || '', nameOf(1 - i)) : EMOS[k - 100]; if (!text) return;
  const e = $('#bub' + i); e.hidden = true; void e.offsetWidth; e.textContent = text; e.classList.toggle('emo', k >= 100 && k < 200); bub[i].t = 2.8; const gag = mm ? mm[0] : Sfx.GAGS[SAYS[k]]; if (gag) { Sfx.meme(gag); return; }
  if (k === 107) { G.P[i].dance = 2.6; Sfx.dance(); } else if (k === 100 || k === 103) Sfx.giggle(); /* 😂 dan 😭 */ else Sfx.say(pitch(i));
}
function placeBubble(i, mode, dt) {
  const e = $('#bub' + i); bub[i].t -= dt;
  if (bub[i].t <= 0 || !G.on) { e.hidden = true; return; }
  const near = i === 0 && (mode === 'hide' || mode === 'watch');
  const p = near ? View.headOnScreen(i, G) : { ok: false }, half = 118;
  if (p.ok) { e.style.left = clamp(p.x, half, innerWidth - half) + 'px'; e.style.top = Math.max(150, p.y - 6) + 'px'; }
  else { e.style.left = (i ? innerWidth - half : half) + 'px'; e.style.top = mode === 'cele' ? innerHeight * .5 + 'px' : '232px'; }
  e.hidden = false;
}
function closeTalk() { $('#talkbox').hidden = true; $('#talk').setAttribute('aria-expanded', 'false'); }
function say(k) { closeTalk(); if (sayCd > 0) return; sayCd = k >= 200 ? 2.2 : 1; showSay(0, k); toOpp({ t: 'say', k }); if (bot && Math.random() < .35) botSay = pickOf(BOT_SAYS.dodged) + 1; }
EMOS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => say(100 + i); $('#emos').append(b); });
CELES.forEach((c, k) => { const b = document.createElement('button'); b.innerHTML = `${c.e}<small>${c.name}</small>`; b.onclick = () => { if (G.phase === 'point' && G.hider === 1 && !G.replay) { setCele(k); toOpp({ t: 'cele', n: G.n, k }); } }; $('#celes').append(b); });
// Kalimat baru tampil paling atas, tapi nomornya tetap (nomor itu yang dikirim ke lawan)
[...SAYS.keys()].sort((a, b) => (b >= 10) - (a >= 10) || a - b).forEach(i => { const b = document.createElement('button'); b.dataset.k = i; b.onclick = () => say(i); $('#says').append(b); });
Sfx.MEMES.forEach(([, s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => say(200 + i); $('#snds').append(b); });
$$('#tabs button').forEach((b, i, all) => { b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#says').hidden = !!i; $('#snds').hidden = !i; }; });
function openTalk(o) { if (o) $$('#says button').forEach(b => { b.textContent = words(SAYS[b.dataset.k], nameOf(1)); }); $('#talkbox').hidden = !o; $('#talk').setAttribute('aria-expanded', o); }
$('#talk').onclick = () => openTalk($('#talkbox').hidden);

// ---------- input ----------
let touch = matchMedia('(pointer:coarse)').matches, drag = null;
const cv = $('#game');
cv.addEventListener('pointerdown', e => {
  Sfx.unlock(); closeTalk(); touch = e.pointerType !== 'mouse';
  if (!G.on) return;
  if (G.hider === 1 && !touch) { if (e.button === 0) fire(); return; }
  if (drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
  try { cv.setPointerCapture(e.pointerId); } catch { /* pointer sudah lepas */ }
});
cv.addEventListener('pointermove', e => {
  if (!G.on) return;
  if (G.hider === 1 && e.pointerType === 'mouse') {
    // Seluruh lebar jendela = seluruh lebar pulau lawan
    const m = 22 / (innerWidth * .8); raw.x = clamp(-(e.clientX - innerWidth / 2) * m, -11, 11); raw.y = clamp(1.6 - (e.clientY - innerHeight / 2) * m, -.4, 3.8);
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  if (G.hider === 1) {
    if (G.phase === 'aim') { const m = 9.5 / Math.min(innerWidth * .96, innerHeight * .62) * 1.15; aimBy((e.clientX - drag.x) * m, -(e.clientY - drag.y) * m); }
  } else { input.x = clamp((e.clientX - drag.sx) / 46, -1, 1); if (Math.abs(input.x) < .2) input.x = 0; input.down = e.clientY - drag.sy > 26; }
  drag.x = e.clientX; drag.y = e.clientY;
});
const drop = e => { if (drag && drag.id === e.pointerId) { drag = null; input.x = 0; input.down = false; } };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
$('#fire').addEventListener('pointerdown', e => { e.preventDefault(); Sfx.unlock(); fire(); });
$('#fire').addEventListener('click', e => { if (e.detail === 0) fire(); });
const KEYS = { a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', s: 'down', arrowdown: 'down', w: 'up', arrowup: 'up' };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !G.on) return;
  const k = KEYS[e.key.toLowerCase()]; if (k) { input.keys[k] = true; touch = false; e.preventDefault(); }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) fire(); }
});
addEventListener('keyup', e => { const k = KEYS[e.key.toLowerCase()]; if (k) input.keys[k] = false; });
addEventListener('blur', () => { input.keys = {}; input.x = 0; input.down = false; drag = null; });
addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });
// Tab di latar belakang: browser berhenti menggambar, tapi waktu pertandingan tetap jalan
setInterval(() => { const now = performance.now(); if (G.on && now - last > 400) tick(now); }, 250);
addEventListener('pagehide', () => { kabur(); if (G.mode === 'net') Net.send({ t: 'bye' }); });

// ---------- menu ----------
function showMenu(id) {
  $('#menu').hidden = !id; if (!id) return;
  $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; });
  $$('.name').forEach(i => { i.value = save.name; });
  $$('.ava').forEach(e => { e.innerHTML = Icons.face(save.skin); });
  if (id === 'shop') drawShop(); if (id === 'friend') Fun.drawRecords(); if (id === 'sound') Fun.drawVoice();
  if (save.map !== 'acak') setMap(save.map); // menu memperlihatkan map yang dipilih
  View.setSkin(0, save.skin);
}
// Keluar setelah ada yang dapat poin: yang kabur kalah, yang ditinggal menang
const seru = () => G.mode === 'net' && G.on && G.phase !== 'matchEnd' && G.pts[0] + G.pts[1] > 0 && typeof Sosial !== 'undefined', kabur = () => { if (seru()) Sosial.kabur(opp.uid); };
function leave() {
  kabur();
  if (G.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 150); }
  Tricks.match(); G.on = false; G.mode = ''; G.phase = 'idle'; bot = null; kill = celeShown = false; G.P = [player(), player()]; G.holes = [[], []];
  $('#over').hidden = $('#pop').hidden = $('#big').hidden = true; Ejek.hide(); closeTalk(); View.look(); View.resetChars(); Sfx.endCele(); Sfx.music('menu'); showMenu('home');
}
function gone(why) {
  if (!G.on) return;
  Tricks.turn(); Net.close(); G.phase = 'matchEnd'; G.mode = ''; Fun.hideCard(); $('#over h2').textContent = 'Terputus'; $('#over p').textContent = why;
  $('#again').disabled = true; $('#over').hidden = false; closeTalk();
}
$$('[data-go]').forEach(b => { b.onclick = () => { if (b.id === 'leaveroom') Net.close(); showMenu(b.dataset.go); }; });
document.addEventListener('click', e => { if (e.target.closest('button') && e.target.id !== 'fire') { Sfx.unlock(); Sfx.click(); } }, true);
$$('.name').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; store(); }; });
function drawSound() {
  Sfx.volumes(save.mus, save.sfx, save.mute); setText('#mute span', save.mute ? 'Nyalakan suara' : 'Matikan semua suara');
  $('#snd').classList.toggle('off', save.mute); $('#snd').setAttribute('aria-pressed', save.mute); for (const k of ['mus', 'sfx']) $('#v' + k).value = save[k] * 100;
}
$('#mute').onclick = $('#snd').onclick = () => { save.mute = !save.mute; store(); drawSound(); };
for (const k of ['mus', 'sfx']) { $('#v' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; drawSound(); }; $('#v' + k).onchange = () => { store(); if (k === 'sfx') Sfx.cash(); }; }
$('#quit').onclick = () => { if (confirm('Keluar dari pertandingan?')) leave(); };
$('#tomenu').onclick = leave;
$('#again').onclick = () => {
  if (G.mode === 'bot') { newMatch(); return; }
  iWant = true; Net.send({ t: 'again' }); $('#again').disabled = true; setText('#again span', 'Menunggu temanmu…'); if (theyWant) rematch();
};
function rematch() {
  if (!isHost) return; // pembuat room yang mengirim 'start'
  hostStart();
}
const NOTE = { easy: 'Sering meleset, suka pamer', normal: 'Menghindar kalau sempat', hard: 'Cepat membaca lubang', hell: 'Hampir tidak pernah meleset' };
const BOT_SKIN = { easy: 'bapak', normal: 'jelajah', hard: 'ninja', hell: 'pocong' };
Object.entries(Bot.LEVELS).forEach(([k, L], n) => {
  const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `<i class="pic">${Icons.face(BOT_SKIN[k])}</i><span>${L.label}<small>${NOTE[k]}</small></span><svg class="bars" viewBox="0 0 34 26" aria-hidden="true">${[0, 1, 2, 3].map(i => `<rect x="${i * 9 + 1}" y="${18 - i * 5.500}" width="6" height="${7 + i * 5.500}" rx="1.500" class="${i <= n ? 'on' : ''}"/>`).join('')}</svg>`;
  b.onclick = () => { level = k; G.mode = 'bot'; opp = { name: L.name, skin: BOT_SKIN[k] }; newMatch(); };
  $('#levels').append(b);
});
// Kualitas gambar. Kalau ternyata berat dan pemain belum pernah memilih sendiri, pindah ke Hemat dengan sendirinya
function quality() { View.setQuality(save.gfx === 'bagus', save.gfxFix ? null : () => { save.gfx = 'hemat'; store(); quality(); drawRules(); }); }
// Aturan pertandingan (map, laser, waktu tembak, target poin). Saat online, aturan pembuat room yang dipakai.
function drawRules() {
  $$('.rules').forEach(box => {
    box.textContent = '';
    const group = (icon, title, opts, now, set) => {
      const f = document.createElement('div'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', title);
      const l = document.createElement('span'), seg = document.createElement('div'); l.innerHTML = Icons.svg(icon, 22); l.append(title); seg.className = 'seg'; f.append(l, seg);
      opts.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', v === now); b.onclick = () => { set(v); store(); drawRules(); }; seg.append(b); });
      box.append(f);
    };
    if (box.id === 'gfx') { group('image', 'Gambar', [['hemat', 'Hemat'], ['bagus', 'Bagus']], save.gfx, v => { save.gfx = v; save.gfxFix = true; quality(); }); return; }
    const maps = document.createElement('div'); maps.className = 'maps'; maps.setAttribute('role', 'group'); maps.setAttribute('aria-label', 'Map');
    [...MAPS, { id: 'acak', name: 'Acak' }].forEach(m => {
      const b = document.createElement('button'), pic = document.createElement('i'), s = m.theme && m.theme.swatch; b.type = 'button'; b.setAttribute('aria-pressed', m.id === save.map);
      pic.innerHTML = Icons.map(s ? m : null);
      b.append(pic, m.name); b.onclick = () => { save.map = m.id; store(); if (s) setMap(m.id); drawRules(); }; maps.append(b);
    });
    const about = document.createElement('p'); about.textContent = save.map === 'acak' ? 'Map berganti tiap pertandingan' : `${mapById(save.map).name}: ${mapById(save.map).note}`;
    box.append(maps, about);
    group('laser', 'Laser', [[true, 'Pakai'], [false, 'Tanpa']], save.laser, v => { save.laser = v; });
    group('clock', 'Waktu (detik)', World.TIMES.map(t => [t, t]), save.time, v => { save.time = v; });
    group('trophy', 'Main sampai', World.TARGETS.map(t => [t, t]), save.target, v => { save.target = v; });
  });
}
drawRules();
function drawShop() {
  $('#cash').textContent = save.cash; const box = $('#skins'); box.textContent = '';
  SKINS.forEach(s => {
    const own = save.owned.includes(s.id), on = save.skin === s.id, b = document.createElement('button');
    b.className = 'btn' + (on ? ' on' : ''); b.disabled = !own && save.cash < s.price;
    b.innerHTML = `<i class="pic">${Icons.face(s.id)}</i><span>${s.name}<small>${on ? Icons.svg('check', 16) + 'Dipakai' : own ? 'Punyamu' : Icons.svg('coin', 18) + s.price}</small></span>`;
    b.onclick = () => { if (!own) { save.cash -= s.price; save.owned.push(s.id); } save.skin = s.id; store(); View.setSkin(0, s.id); drawShop(); };
    box.append(b);
  });
}

// ---------- room online ----------
let link = '';
function roomError(t) { showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Belum tersambung'); setText('#roommsg', t); }
const netCb = {
  onReady(code) {
    link = location.origin + location.pathname + '?room=' + code;
    setText('#roomtitle', 'Room siap'); setText('#roomcode', code); if (typeof Sosial !== 'undefined') Sosial.room(code); $('#roomready').hidden = false;
    setText('#roommsg', location.protocol === 'file:' ? 'Link undangan baru berfungsi setelah game di-deploy. Untuk sekarang, pakai ID room.' : 'Menunggu temanmu masuk. Biarkan halaman ini terbuka.');
  },
  onConnect() { G.mode = 'net'; setText('#roommsg', 'Tersambung! Memulai…'); Net.send({ t: 'hello', name: save.name, skin: save.skin, id: save.id, akun: typeof Akun !== 'undefined' && Akun.uid || '' }); Fun.sendVoice(); },
  onWait() { setText('#roommsg', 'Temanmu belum membuka halaman room. Mencoba lagi…'); },
  onMsg, onError: roomError,
  onClose() { if (G.on) gone('Temanmu keluar atau koneksinya terputus.'); },
};
function joinRoom(code) {
  code = Net.cleanCode(code); isHost = false;
  if (code.length !== 5) { roomError('ID room terdiri dari 5 huruf/angka. Cek lagi ID dari temanmu.'); return; }
  showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Masuk ke ' + code); setText('#roommsg', 'Menghubungi temanmu…'); Net.join(code, netCb);
}
$('#create').onclick = () => { isHost = true; showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Menyiapkan room'); setText('#roommsg', 'Sebentar…'); Net.host(netCb); };
$('#joinform').onsubmit = e => { e.preventDefault(); joinRoom($('#code').value); };
async function copyLink() {
  try { await navigator.clipboard.writeText(link); setText('#roommsg', 'Link tersalin. Tempel ke chat temanmu.'); }
  catch { setText('#roommsg', 'Salin manual: ' + link); }
}
$('#copy').onclick = copyLink;
$('#share').onclick = async () => {
  if (!navigator.share) return copyLink();
  try { await navigator.share({ title: 'Tembus Tembok', text: `${save.name} menantangmu 1 lawan 1 di Tembus Tembok!`, url: link }); } catch { /* batal */ }
};
const invited = Net.cleanCode(new URLSearchParams(location.search).get('room'));
$('#accept').onclick = () => { history.replaceState(null, '', location.pathname); joinRoom(invited); };

// ---------- mulai ----------
(async () => {
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
    View.init(THREE, cv); quality();
  } catch (e) {
    console.error(e); $('#fatal').hidden = false; $('#fatal').textContent = 'Grafis 3D gagal dimuat. Cek koneksi internet, lalu muat ulang halaman ini.'; return;
  }
  if (save.map === 'acak') setMap(chosenMap());
  Tricks.match(); drawSound(); Sfx.preload(); Sfx.music('menu'); View.setSkin(0, save.skin); View.setSkin(1, 'jelajah');
  showMenu(invited.length === 5 ? 'invite' : 'home'); last = performance.now(); requestAnimationFrame(loop);
})();
