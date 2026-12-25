// Pengatur pertandingan, kontrol, menu, dan room online. Indeks 0 = aku (selalu di kiri layarku), 1 = lawan.
// Bergantian satu panah. Hasil panah sudah dihitung saat dilepas dan ikut dikirim, jadi HP di kedua layar tidak mungkin beda.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { clamp } = Rules, WINS = [1, 2, 3], CELES = ['Joget', 'Dab', 'Ngakak', 'Nangis', 'Heli', 'Dadah'];
const EMOS = [['😂', 2], ['🤡', 0], ['🥱', -1], ['😭', 3], ['👋', 5], ['💀', -1], ['🕺', 1], ['🎯', -1]]; // angka = gerakan badan
const SAYS = ['Bisa main gak lu, {b}?', 'Kacung lu, {b}!', '{b} bot', 'Isi room doang', 'Kroco minggir', 'Giliran lu, {b}. Buruan!', 'Hoki doang itu', 'Itu sengaja kok', 'Anginnya curang!', 'Masih pemanasan', 'Lama amat, {b}', 'Ampun bang 🙏', 'Sa tampung ko, {b}', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'];
const BOT_SAYS = { glad: [0, 1, 2, 4, 5, 12, 13, 16, 18], sad: [6, 7, 8, 9, 14, 15, 17], idle: [3, 5, 9, 10, 14, 19, 20] };
const pickOf = a => a[Math.floor(Math.random() * a.length)], num = (v, a, b, d = 0) => Number.isFinite(+v) ? clamp(+v, a, b) : d, to = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
const Hook = {}; // titik sambung untuk fitur tambahan

// ---------- simpanan ----------
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), look: pickOf(SKINS).id, arrow: 'kayu', mute: false, mus: .5, sfx: .9, win: 2, map: 'acak', xp: 0, tutor: 0, stat: { main: 0, menang: 0, kalah: 0, tembak: 0, kena: 0, kepala: 0, runtun: 0, rekor: 0 }, rec: {} };
try {
  const get = k => JSON.parse(localStorage.getItem(k) || '{}'), d = get('archery-duel'), other = ['penalti-nyolot', 'catur-nyolot', 'tembus-tembok'].map(k => get(k).name).find(n => typeof n === 'string' && n.trim()); // nama dari game lain dipakai sebagai awal
  const n = typeof d.name === 'string' ? d.name : other; if (typeof n === 'string' && n.trim()) save.name = n.slice(0, 14);
  save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = clamp(d[k], 0, 1); for (const k of ['xp', 'tutor']) if (Number.isFinite(d[k])) save[k] = Math.max(0, Math.floor(d[k]));
  if (SKINS.some(s => s.id === d.look)) save.look = d.look; if (ARROWS.findIndex(a => a[0] === d.arrow) <= rankOf(save.xp) && ARROWS.some(a => a[0] === d.arrow)) save.arrow = d.arrow; if (WINS.includes(d.win)) save.win = d.win; if (d.map === 'acak' || Rules.MAPS[d.map]) save.map = d.map;
  if (d.stat) for (const k of Object.keys(save.stat)) if (Number.isFinite(d.stat[k])) save.stat[k] = Math.max(0, Math.floor(d.stat[k]));
  if (!d.look) setTimeout(store); // pemain baru: nama dan kostum acaknya langsung disimpan
  if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 80)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function store() { try { localStorage.setItem('archery-duel', JSON.stringify(save)); } catch { /* abaikan */ } }
const account = () => typeof Akun !== 'undefined' && Akun.name || '', myName = () => account() || save.name;

// ---------- pertandingan ----------
// phase: count (hitung mundur) → play (bergantian memanah) → dead (ada yang tumbang) → after (ronde selesai)
// i = panah ke berapa, open = giliran i sedang berjalan, from = waktu giliran i dibuka, fly = panah yang sedang terbang, q = panah yang sudah dilepas menurut nomornya
const M = { on: false, mode: '', phase: '', E: null, t: 0, at: 0, k: 0, i: 0, open: false, from: 0, fly: null, who: -1, first: 0, q: {}, side: 1, seed: 0, win: 2, map: 'acak', wind: 0, fog: 0, body: [Rules.stand(-6), Rules.stand(-6)], arrows: [], aim: [null, null], last: [-9e9, -9e9], names: ['', ''], looks: [{ look: save.look, arrow: save.arrow }, { look: 'bapak', arrow: 'kayu' }], hp: [100, 100], sc: [0, 0], dead: [null, null], tag: ['', ''], sub: ['', ''], bots: [null, null], todo: [], draw: null, over: null, st: [] };
let level = 'normal', streak = [0, 0], nagged = false, sulk = -9e9, asked = -9e9;
const show = () => M.mode !== 'demo', after = (ms, f) => { M.todo.push([M.t + ms, f]); };
const canon = i => M.side === 1 ? i : 1 - i; // nomor pemain yang sama di kedua layar (0 = pembuat room). Berlaku bolak-balik
const turnOf = i => canon(Rules.turn(M.E, i)), windOf = (s, i) => Rules.wind(M.E, i) * (s ? -M.side : M.side); // siapa yang memanah, dan angin menurut dia

function begin(o) {
  Sfx.hush(); Taunt.quiet(); closeTalk(); dropDraw(); Object.assign(M, { on: true, k: 0, g: 0, side: 1, sc: [0, 0], tag: ['', ''], over: null, todo: [], bots: [null, null], st: [0, 1].map(() => ({ tembak: 0, kena: 0, kepala: 0 })) }, o); iAsk = false;
  const real = show(); Sfx.still(!real); if (!real) return; showMenu(null); $('#over').hidden = true; $('#play').hidden = false; Sfx.scene(.5); drawNames(); layout();
}
function round(k) {
  dropDraw(); const E = { seed: M.seed, k, map: Rules.mapOf(M.map, M.seed, k) }; Object.assign(M, { k, E, no: M.sc[0] + M.sc[1] + 1, phase: 'count', t: -Rules.LEAD, at: 0, i: 0, open: false, from: 0, fly: null, who: -1, q: {}, wind: Rules.wind(E, 0), fog: 0, body: [0, 1].map(i => Rules.stand(Rules.startX(E, canon(i)))), arrows: [], aim: [null, null], last: [-9e9, -9e9], hp: [100, 100], dead: [null, null], todo: [] }); M.first = turnOf(0); streak = [0, 0]; asked = -9e9;
  if (M.mode !== 'net') M.bots = [0, 1].map(i => M.lv[i] ? { lv: M.lv[i], saw: M.body[1 - i].to } : null); View.setMap(E.map); View.reset(M.looks.map((l, i) => ({ ...l, nose: !!M.tag[i] }))); for (const i of [0, 1]) View.crown(i, M.sc[i] > M.sc[1 - i]); if (!show()) return;
  $('#cele').hidden = true; $('#tip').hidden = true; drawNames(); drawScore(); drawHp(0); drawHp(1); mark(-1); $('#info').classList.remove('hot'); const m = Rules.MAPS[E.map]; Sfx.gong(); Taunt.quiet(); Taunt.banner(`Ronde ${M.no}`, { sec: 2.4, small: `${turnOf(0) ? M.names[1] : 'Kamu'} mulai duluan. ${m.note}` });
  for (const t of [-3000, -2000, -1000]) M.todo.push([t, () => { if (M.phase === 'count') Sfx.tick(); }]);
}
function step(dt) {
  if (!M.E) return; M.t += dt * 1000; const due = M.todo.filter(x => x[0] <= M.t); if (due.length) { M.todo = M.todo.filter(x => x[0] > M.t); for (const [, f] of due) f(); }
  if (M.phase === 'count' && M.t >= 0) { M.phase = 'play'; if (show()) Sfx.go(); } if (M.phase === 'play') play(); else if (M.phase === 'dead') settle();
  const w = Math.min(1, dt * 3); if (!M.fly) { M.wind += (Rules.wind(M.E, M.i) - M.wind) * w; M.fog = Math.abs(Rules.fog(M.E, M.i) - M.fog) < .01 ? Rules.fog(M.E, M.i) : M.fog + (Rules.fog(M.E, M.i) - M.fog) * w; } if (M.phase === 'after') M.fog *= 1 - w; if (M.mode === 'net') absent();
}

// ---------- giliran ----------
const myTurn = () => M.on && show() && M.phase === 'play' && M.open && !M.fly && !M.q[M.i] && turnOf(M.i) === 0;
function play() {
  if (M.fly) { if (M.t >= M.fly.h.t) resolve(M.fly); return; } if (!M.open) { if (M.t >= M.from) openTurn(); return; }
  const s = turnOf(M.i), u = M.t - M.from; if (M.q[M.i]) { loose(s, M.q[M.i]); return; } if (M.bots[s]) { botDraw(s, u); return; }
  if (s === 0) { pull(); if (u > Rules.TURN) { const q = draw && aimNow(); dropDraw(); q && q.p >= .12 ? shoot(q) : fire(0, 0, 0); } } else if (u > Rules.GIVEUP && Net.up) fire(1, 0, 0); // temanmu diam saja: gilirannya hangus
  if (show()) { clockTip(s, u); if (u > 11000 && !nagged) { nagged = true; tease('diam', s, M.i); } }
}
function openTurn() {
  const s = M.who = turnOf(M.i); M.open = true; M.from = M.t; nagged = false; if (M.bots[s]) M.bots[s].plan = null; if (!show()) return; mark(s); if (s === 0) { Sfx.ting(); if (navigator.vibrate && touched()) navigator.vibrate(25); }
  if (M.i === Rules.HOT) { Sfx.fire(); Sfx.meme('braam', .7, .2); Taunt.toast(pickOf(Taunt.TXT.api), false, 3); drawScore(); $('#info').classList.add('hot'); } else if (Rules.fog(M.E, M.i) && !Rules.fog(M.E, M.i - 1)) tease('kabut', 0, 1); else if (Rules.hen(M.E, M.i) && !Rules.hen(M.E, M.i - 1)) tease('nyasar', 0, M.i);
}
const touched = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
// Panah dilepas. Kena apa, lukanya, dan sisa HP dihitung di sini satu kali, lalu dipakai kedua layar. p = 0 berarti waktunya habis
function fire(s, a, p) {
  const i = M.i, v = 1 - s, E = M.E, z = p ? Rules.fly(Rules.arrow(0, M.body[s].to, a, p, windOf(s, i), i), -M.body[v].to, E.map, Rules.hen(E, i)).z : 0, d = Rules.hurt(z, i), rec = { i, a, p, z, d, hp: Math.max(0, M.hp[v] - d) }; M.q[i] = rec;
  if (M.mode === 'net') Net.shot(i, rec).then(ok => { if (!ok && M.E === E && M.phase !== 'after') { M.k = 0; Net.resync(); } }); // ditolak server: rondenya diambil ulang dari catatan yang sah
}
function loose(s, rec) {
  dropDraw(); M.aim[s] = null; const v = 1 - s; if (!rec.p) { next(2300); if (show()) { tease('waktu', s, rec.i); } return; }
  const t = Math.round(M.t), fx = -M.body[v].to, A = Rules.arrow(t, M.body[s].to, rec.a, rec.p, windOf(s, rec.i), rec.i); const bird = Rules.hen(M.E, rec.i); let h = Rules.fly(A, fx, M.E.map, bird);
  if (!h.z !== !rec.z) { h = Rules.fly(A, null, M.E.map, rec.z ? null : bird); if (rec.z) { let T = t; while (Rules.at(A, T).x < fx - .2 && T < h.t) T += Rules.STEP; h = { ...Rules.at(A, T), t: T, kind: 'body' }; } } h.z = rec.z; // beda pembulatan antar browser: catatan penembak yang dipakai
  const r = { id: s + ':' + rec.i, s, i: rec.i, m: { t, a: rec.a, p: rec.p }, A, h, rec, type: M.looks[s].arrow, end: null }; r.gap = gapOf(r, fx); if (!rec.z && r.gap.d < .42) r.close = r.gap; M.arrows = [r]; M.fly = r; M.last[s] = t; M.st[s].tembak++; View.release(s, r.m); Sfx.shoot(s ? .6 : 1); if (A.hot) Sfx.fire(); if (show()) $('#tip').hidden = true;
}
// Jarak terdekat panah ke badan sasaran, dan kapan. Dipakai untuk "nyaris"
function gapOf(r, fx) { const g = { d: 9, t: 0 }; for (let t = r.m.t; t < r.h.t; t += 12) { const p = Rules.at(r.A, t), d = Math.hypot(Math.max(0, Math.abs(p.x - fx) - .37), Math.max(0, p.y - 2.3)); if (d < g.d) { g.d = d; g.t = t; } } return g; }
function next(ms) { M.open = false; M.who = -1; M.i++; M.from = M.t + ms; if (show()) { $('#tip').hidden = true; mark(-1); } }
function resolve(r) { M.fly = null; r.end = r.h; next(r.rec.z ? 3500 : 2300); r.rec.z ? wound(r) : missed(r); }
function wound(r) {
  const s = r.s, v = 1 - s, h = r.h, z = h.z, { d, hp } = r.rec, x = M.body[v].to, head = z === Rules.HEAD; M.hp[v] = hp; M.st[s].kena++; if (head) M.st[s].kepala++; streak[s] = 0;
  View.hit(v, z, { x: -h.x, y: h.y, b: { x } }, Math.atan2(h.vy, -h.vx), d, r); Sfx.hit(head); if (head) Sfx.meme('boom'); drawHp(v); const n = Rules.knock(M.E, r.i, x, z, r.rec.p); if (hp > 0) { M.body[v] = { x, to: n.to, t: M.t, z, bump: n.bump }; Sfx.yelp(); Sfx.boing(1); if (n.bump) after(Rules.FLIP / 2, () => { Sfx.wall(); View.shake = .16; }); }
  if (show()) { if (v === 0 && navigator.vibrate && touched()) navigator.vibrate(head ? 90 : 45); const odd = Rules.hash(M.seed, M.k * 7 + r.i); if (hp > 0) tease(hp <= 22 && odd % 2 ? 'sekarat' : n.bump && odd % 3 ? 'pagar' : Rules.PART[z], s, r.i); if (M.mode === 'bot' && hp > 0 && Math.random() < .3) after(900, () => say(1, pickOf(s ? BOT_SAYS.glad : BOT_SAYS.sad))); }
  if (hp <= 0) die(v, z);
}
function missed(r) {
  const h = r.h, f = -M.body[1 - r.s].to; View.land(r.s, h, r); h.kind === 'wall' || h.kind === 'ayam' ? Sfx.wall() : h.kind === 'land' && Sfx.stick(); const near = r.gap.d;
  const k = ++streak[r.s]; if (!show()) return; if (near < .35 && Math.random() < .5) Sfx.ooh(); tease(h.kind === 'ayam' ? 'ayam' : h.kind === 'wall' ? 'tembok' : k % 3 === 0 ? 'tutorial' : near < .35 ? 'nyaris' : h.kind === 'gone' || Math.abs(h.x - f) > 3.2 ? 'jauh' : 'meleset', r.s, r.i, { n: k });
}
function botDraw(s, u) { // pura-pura mikir, narik busur, lalu lepas
  const B = M.bots[s], foe = -M.body[1 - s].to; if (!B.plan) { if (Rules.fog(M.E, M.i) < .5) B.saw = foe; const x = B.saw ?? foe; if (B.at !== x) { B.at = x; B.miss = 0; } B.plan = Bot.plan(B.lv, { x: M.body[s].to, foe: x, ax: windOf(s, M.i), miss: B.miss, map: M.E.map }); }
  const P = B.plan, w = u - P.think, k = clamp(w / (Rules.DRAW * P.p + 300), 0, 1); if (w < 0) return; M.aim[s] = { a: Rules.mix(20, P.a, Rules.smooth(k, 0, 1)), p: P.p * Math.min(1, k * 1.2) }; if (w > Rules.DRAW * P.p + 300 + P.hold) { B.miss++; fire(s, P.a, P.p); }
}
// Tulisan di bawah: giliran siapa dan sisa waktunya
function clockTip(s, u) {
  const e = $('#tip'), left = Math.max(0, Math.ceil((Rules.TURN - u) / 1000)); e.hidden = false; e.classList.toggle('mine', s === 0); e.classList.toggle('low', s === 0 && left <= 5); e.style.setProperty('--sisa', clamp(1 - u / Rules.TURN, 0, 1).toFixed(3)); if (s === 0 && left <= 5 && left && e.dataset.left !== '' + left) Sfx.tick(); e.dataset.left = left;
  setText(e, s ? `Giliran ${M.names[1]}…` : save.tutor < 3 && M.i < 4 ? `Giliranmu! Tarik layar ke belakang, lalu lepas · ${left}` : `Giliranmu! · ${left}`);
}
const mark = s => { for (const i of [0, 1]) $('#bar' + i).classList.toggle('turn', i === s); };

// ---------- membidik: tarik ke belakang di mana saja, lalu lepas ----------
const cv = $('#front'); let draw = null, aimSent = '', aimAt = 0;
function aimNow() {
  const d = draw, len = Math.hypot(d.x - d.x0, d.y - d.y0), u = M.t - d.from, p = Math.min(1, len / clamp(Math.min(innerWidth, innerHeight) * .36, 90, 190), u / Rules.DRAW), late = u - Rules.SHAKE, shaky = late > 0 && p > .3, wob = shaky ? Math.min(1, late / 2500) * (Math.sin(M.t * .017) + .6 * Math.sin(M.t * .029)) * 1.9 : 0;
  return { x0: d.x0, y0: d.y0, x: d.x, y: d.y, a: clamp(Math.atan2(d.y - d.y0, d.x0 - d.x) * 180 / Math.PI + wob, ...Rules.LIMIT), p, shaky };
}
function pull() { // gambar busurku ikut jari, dan lawan melihat aku sedang membidik
  const q = M.draw = draw && aimNow(); M.aim[0] = q ? { a: q.a, p: q.p } : null; if (!q) return; if (!draw.on) { draw.on = true; Sfx.draw(); } const s = Math.round(q.a) + ',' + Math.round(q.p * 100), now = performance.now(); if (M.mode === 'net' && s !== aimSent && now - aimAt > 120) { aimSent = s; aimAt = now; Net.aim(s); }
}
function dropDraw() { if (draw && M.mode === 'net' && M.on) Net.aim(null); draw = M.draw = null; aimSent = ''; M.aim[0] = null; }
function shoot(q) { const p = to(q.p, 3); fire(0, to(clamp(Hook.fix ? Hook.fix(q.a, p) : q.a, ...Rules.LIMIT), 2), p); }
cv.onpointerdown = e => {
  closeTalk(); if (e.button) { dropDraw(); return; } if (draw || !M.on || !show()) return;
  if (!myTurn()) { if ((M.phase === 'play' || M.phase === 'count') && M.t - sulk > 5000) { sulk = M.t; if (M.phase === 'count' || M.open && turnOf(M.i) === 1) Taunt.toast(pickOf(Taunt.TXT.belum), false, 1.5); } return; }
  draw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, from: M.t }; try { cv.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
};
cv.onpointermove = e => { if (draw && e.pointerId === draw.id) { draw.x = e.clientX; draw.y = e.clientY; } };
cv.onpointerup = e => { if (!draw || e.pointerId !== draw.id) return; const q = myTurn() ? aimNow() : null; dropDraw(); if (q && q.p >= .12) shoot(q); };
cv.onpointercancel = e => { if (draw && e.pointerId === draw.id) dropDraw(); }; cv.oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeTalk(); dropDraw(); return; } if (!M.on || !show() || !$('#over').hidden || e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return; if (/^Digit[1-8]$/.test(e.code) && !e.repeat) talk(99 + +e.code[5]);
});
// Komentar di atas. Kedua layar memilih kalimat yang sama, namanya diambil dari akun. s = yang memanah
// Kena panah = panggung besar; meleset = komentar kecil; yang muncul saat orang sedang membidik = tulisan di atas saja
function tease(kind, s, i, more) {
  const gag = Taunt.gag(kind, M.seed, M.k * 97 + i), text = Taunt.line(kind, M.seed, M.k * 131 + canon(s) * 61 + i * 7, { a: M.names[s], b: M.names[1 - s], ...more }), miss = ['ayam', 'meleset', 'jauh', 'nyaris', 'tembok', 'tutorial', 'waktu'].includes(kind); if (gag) Sfx.meme(gag, .8, .25);
  if (['diam', 'nyasar', 'kabut'].includes(kind)) Taunt.toast(text, s === 0, 2.6); else Ejek.show(text, miss ? { light: true, at: 'atas', face: smug(1 - s), sec: 1.9, delay: 120 } : { who: M.names[s] + ':', face: smug(s), bad: s === 1, sec: 2.6, delay: 700 });
}
const smug = i => Icons.face(M.looks[i].look, 'sombong', false, 0);

// ---------- tumbang, ronde selesai, pertandingan selesai ----------
function die(v, z) {
  if (M.dead[v] != null) return; M.dead[v] = M.t; if (M.phase === 'play' || M.phase === 'count') M.phase = 'dead'; M.aim[v] = null; if (v === 0) dropDraw(); View.die(v, z, 1, M); if (show()) { $('#tip').hidden = true; mark(-1); if (Rules.hash(M.seed, M.k + 500) % 2) { Sfx.scream(); after(500, () => Sfx.frog()); } else Sfx.meme('wilhelm', 1); } // meme kodok, separuh kesempatan
}
function settle() { // yang memanah terakhir pasti yang menang
  const w = M.dead[0] == null ? 0 : 1, wait = M.t - M.dead[1 - w]; if (wait < 350) return; if (M.mode !== 'net') { ended(w); return; } if (!Net.isHost && wait < 2200 || M.t - asked < 2500) return; asked = M.t; Net.win(w, M.sc[w] + 1, M.sc[w] + 1 >= M.win, M.i - 1);
}
function ended(w) {
  if (M.phase === 'after') return; const l = 1 - w, E = M.E; if (M.dead[l] == null) { M.hp[l] = 0; drawHp(l); die(l, 2); } M.phase = 'after'; M.w = w; M.fly = null; dropDraw(); M.sc[w]++; M.tag[l] = Taunt.TAGS[Rules.hash(M.seed, M.k + 90) % Taunt.TAGS.length]; M.tag[w] = '';
  const final = M.sc[w] >= M.win, kind = M.hp[w] === 100 ? 'mulus' : M.hp[w] <= 14 ? 'tipis' : 'ronde'; M.dance = Rules.hash(M.seed, M.k + 40) % 6; after(1250, () => { View.setFate(l, (Rules.hash(M.seed, M.k + 60) + canon(l)) % 3); setDance(M.dance); });
  if (!show()) { after(6000, () => demo()); return; } drawScore(); if (save.tutor < 9) { save.tutor++; store(); }
  M.insult = Taunt.line(final ? 'menang' : kind, M.seed, M.k * 17, { a: M.names[w], b: M.names[l] }); after(1100, () => { Ejek.show(M.insult, { sec: 4.2, bad: w === 1, at: w ? '' : 'atas', face: smug(w), who: `${M.names[w]} menang ${final ? 'pertandingan' : 'ronde ini'}` }); w ? Sfx.womp() : Sfx.yes(); drawNames(); if (w === 0) { $('#cele').hidden = false; View.confetti(final ? 90 : 40); } });
  if (M.mode === 'bot') { if (Math.random() < .6) after(3200, () => say(1, pickOf(w === 1 ? BOT_SAYS.glad : BOT_SAYS.sad))); if (final) finish({ w, why: 'hp' }); else after(6500, () => round(M.k + 1)); return; }
  if (!final) { const ask = () => { if (M.E === E && M.phase === 'after') { Net.next(); after(3000, ask); } }; after(Net.isHost ? 6500 : 9500, ask); }
}
function setDance(k) { if (M.phase !== 'after' || !(M.w === 0 || M.w === 1) || !(k >= 0 && k < 6)) return; M.dance = k; View.dance(M.w, k); Sfx.cele(k); $$('#cele button').forEach((b, i) => b.setAttribute('aria-pressed', i === k)); }
function finish(end) {
  if (!M.on || M.over) return; if (end.why === 'hp' && M.phase !== 'after') { after(150, () => finish(end)); return; } M.over = end; dropDraw(); M.got = Card.count(end.w); if (typeof Sosial !== 'undefined') Sosial.hasil({ menang: end.w ? 0 : 1, lawan: M.mode, dari: Bot.LEVELS, level, uid: M.foeId }); if (end.why === 'hp') { after(6500, showOver); after(900, () => { end.w ? Sfx.lose() : Sfx.win(); if (!end.w) Sfx.cheer(); }); return; }
  M.phase = 'after'; M.w = end.w; M.todo = []; $('#lag').hidden = true; const l = 1 - end.w; if (M.dead[l] == null) { M.dead[l] = M.t; View.die(l, 1, 1, M); } after(300, () => View.setFate(l, 2)); after(900, () => setDance(5)); after(150, () => Sfx.meme('jago')); Ejek.show(M.insult = Taunt.line('kabur', M.seed, 3, { a: M.names[end.w], b: M.names[l] }), { sec: 3.4, bad: end.w === 1, face: smug(end.w), who: `${M.names[l]} kabur` }); end.w ? Sfx.lose() : Sfx.win(); after(4200, showOver);
}
let theyLeft = false, iAsk = false, dodge = false;
function showOver() {
  const { w, why } = M.over, g = M.got; iAsk = false; dodge = w === 1; closeTalk(); $('#cele').hidden = true; Ejek.hide(); Ejek.verdict($('#over h2'), w ? 'Kamu kalah' : 'Kamu menang!', w && M.insult); setText('#over p', why === 'kabur' ? `${M.names[1 - w]} kabur di tengah pertandingan.` : w ? `Skor ${M.sc[0]} – ${M.sc[1]}. Ini sertifikat barumu, pajang di kamar.` : `Skor ${M.sc[0]} – ${M.sc[1]}. Kirim sertifikat ini ke ${M.names[1]}, dia berhak.`);
  setText('#gain', g.up ? `+${g.xp} XP. Naik pangkat jadi ${RANKS[g.up][1]}! Panah baru: ${ARROWS[g.up][1]}.` : `+${g.xp} XP`); $('#gain').classList.toggle('up', !!g.up); if (g.up) { Sfx.yes(); View.confetti(60); } $('#again').style.transform = ''; drawAgain(); Card.paint(); $('#over').hidden = false;
}
function drawAgain() { const net = M.mode === 'net', they = net && Net.peer && Net.data.now && Net.peer.again === Net.data.now.g; $('#again').disabled = net && (theyLeft || iAsk); setText('#again span', net && theyLeft ? 'Temanmu sudah pergi' : iAsk ? net && Net.peer && Net.peer.off ? 'Temanmu lagi keluar…' : 'Menunggu temanmu…' : they ? 'Terima tanding ulang' : 'Tanding ulang'); }
// Yang kalah: tombolnya menghindar satu kali dulu
$('#again').onclick = e => {
  if (dodge && e.detail) { dodge = false; const b = e.currentTarget; b.style.transform = `translate(${Math.random() < .5 ? -34 : 34}px,-58px) rotate(${Math.random() < .5 ? -7 : 7}deg)`; setText('#again span', 'Eits, minta maaf dulu'); Sfx.boing(1); setTimeout(() => { b.style.transform = ''; drawAgain(); }, 1100); return; }
  if (M.mode === 'bot') { newBot(); return; } iAsk = true; drawAgain(); Net.again();
};

// ---------- antarmuka saat bertanding ----------
function setText(s, v) { const e = typeof s === 'string' ? $(s) : s; v = String(v); if (e.textContent !== v) e.textContent = v; }
function drawNames() { for (const i of [0, 1]) { setText(`#bar${i} .nm`, M.names[i]); const f = $(`#bar${i} .face`), id = M.looks[i].look, look = M.dead[i] != null ? 'tewas' : M.tag[i] && !M.i ? 'nangis' : moodOf(i), nose = !!M.tag[i], bump = Math.min(3, View.bump(i)), key = id + look + nose + bump, t = $(`#bar${i} .tag`); if (f.dataset.id !== key) { f.dataset.id = key; f.innerHTML = Icons.face(id, look, nose, bump); } setText(t, M.tag[i] || M.sub[i]); t.classList.toggle('low', !!M.tag[i]); } }
function drawScore() {
  setText('#score', `${M.sc[0]} – ${M.sc[1]}`); setText('#info', M.phase === 'play' && M.i >= Rules.HOT ? 'Panah api!' : `Ronde ${M.no}${M.mode === 'net' ? ' · ' + Net.code : ''}`);
  for (const i of [0, 1]) $(`#bar${i} .pips`).innerHTML = Array.from({ length: M.win }, (_, k) => `<i class="${k < M.sc[i] ? 'yes' : ''}"></i>`).join('');
}
// Muka mengikuti keadaan: panik waktu sekarat atau ketinggalan jauh, sombong waktu unggul jauh
function moodOf(i) { const a = M.hp[i], d = a - M.hp[1 - i]; return M.phase === 'after' && M.w === i ? 'sombong' : a <= 30 || d <= -45 ? 'panik' : d >= 30 ? 'sombong' : 'biasa'; }
function drawMood() { for (const i of [0, 1]) View.mood(i, moodOf(i)); if (show()) drawNames(); }
function drawHp(i) { const e = $(`#bar${i} .hp`); setText(e.lastElementChild, M.hp[i]); for (const b of [e.children[0], e.children[1]]) b.style.transform = `scaleX(${M.hp[i] / 100})`; e.classList.toggle('low', M.hp[i] <= 30); drawMood(); }
function layout() { // beri tahu View bagian layar mana yang tertutup menu
  const tall = innerHeight > innerWidth; if (M.on && show()) { View.setDock(0, null); return; }
  const m = $('#menu section:not([hidden])'), p = m && m.querySelector('.panel'); if (!p) return; const r = p.getBoundingClientRect(), top = (m.querySelector('.bar') || p).getBoundingClientRect().top; if (tall) View.setDock(0, Math.min(innerHeight - top + 14, innerHeight * .66)); else View.setDock(r.right + 8, null);
}
let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const real = document.documentElement.classList.contains('tegak') && M.mode === 'bot' ? 0 : clamp((now - last) / 1000, 0, .05), dt = real * View.pace(M, real); last = now; step(dt); if (Hook.frame) Hook.frame(dt); View.frame(M, dt, real); if (!M.on || !show()) return;
  for (const i of [0, 1]) { const b = $('#bub' + i); if (b.hidden) continue; const p = View.headAt(i), w = b.offsetWidth / 2 + 6, top = $('#hud').offsetHeight + b.offsetHeight + 8; b.style.transform = `translate(${clamp(p.x, w, innerWidth - w).toFixed(1)}px,${clamp(p.y, top, innerHeight - 30).toFixed(1)}px) translate(-50%,-100%)`; }
}

// ---------- ejekan antar pemain ----------
let sayAt = -9e9;
function say(i, k) {
  if (!M.on || !show()) return; const e = k >= 100 && EMOS[k - 100], mm = Sfx.MEMES[k - 200], t = mm ? mm[1] : e ? e[0] : SAYS[k] && Taunt.fill(SAYS[k], { a: M.names[i], b: M.names[1 - i] }); if (!t) return; Taunt.bubble(i, t, { emo: !!e, sec: 2.6 }); if (e && e[1] >= 0 && !M.aim[i]) View.gesture(i, e[1]);
  if (mm) Sfx.meme(mm[0]); else if (Sfx.GAGS[SAYS[k]]) Sfx.meme(Sfx.GAGS[SAYS[k]]); else if (k === 100 || k === 103) Sfx.frog(.7); /* 😂 dan 😭 */ else k === 101 ? Sfx.fart() : k === 107 ? Sfx.ting() : e ? Sfx.boing(1) : Sfx.say(skinById(M.looks[i].look).voice);
}
function talk(k) { closeTalk(); const now = performance.now(); if (now < sayAt || !M.on) return; sayAt = now + (k >= 200 ? 2200 : 900); say(0, k); if (M.mode === 'net') Net.say(k); else if (Math.random() < .4) after(1400, () => say(1, Math.random() < .5 ? 100 + Math.floor(Math.random() * EMOS.length) : pickOf(BOT_SAYS.idle))); }
function closeTalk() { $('#talkbox').hidden = true; $('#talk').setAttribute('aria-expanded', 'false'); }
EMOS.forEach(([s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(100 + i); $('#emos').append(b); });
// Kalimat baru tampil paling atas, tapi nomornya tetap (nomor itu yang dikirim ke lawan)
[...SAYS.keys()].sort((a, b) => (b >= 12) - (a >= 12) || a - b).forEach(i => { const b = document.createElement('button'); b.dataset.k = i; b.onclick = () => talk(i); $('#says').append(b); });
Sfx.MEMES.forEach(([, s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(200 + i); $('#snds').append(b); });
$$('#tabs button').forEach((b, i, all) => { b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#says').hidden = !!i; $('#snds').hidden = !i; }; });
function openTalk(o) { if (o) $$('#says button').forEach(b => setText(b, Taunt.fill(SAYS[b.dataset.k], { a: M.names[0], b: M.names[1] }))); $('#talkbox').hidden = !o; $('#talk').setAttribute('aria-expanded', o); }
$('#talk').onclick = () => openTalk($('#talkbox').hidden);
CELES.forEach((s, k) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => { if (M.w !== 0 || k === M.dance) return; setDance(k); if (M.mode === 'net') Net.say(200 + k); }; $('#cele').append(b); });

// ---------- menu ----------
function showMenu(id) {
  $('#menu').hidden = !id; if (!id) return; $('#play').hidden = true; $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; }); $('#menu').scrollTop = 0; drawProfile();
  if (id === 'friend') { $('#needlogin').hidden = !!account(); $('#online').hidden = !account(); Card.drawRecords($('#records'), Card.friends()); } if (id === 'look') drawLook(); if (id === 'stat') Card.drawStats(); layout();
}
function drawProfile() {
  const who = account(), r = rankOf(save.xp), next = RANKS[r + 1]; $$('.ava').forEach(e => { e.innerHTML = Icons.face(save.look); }); $$('.who').forEach(e => { e.hidden = !who; setText(e.lastElementChild, who); }); $$('.namebox').forEach(e => { e.hidden = !!who; e.lastElementChild.value = save.name; });
  $$('.pangkat').forEach(e => { setText(e.children[0], RANKS[r][1]); e.children[1].firstElementChild.style.width = (next ? (save.xp - RANKS[r][0]) / (next[0] - RANKS[r][0]) * 100 : 100) + '%'; });
}
// Di belakang menu ada dua bot yang tanding terus
function demo() { const a = Object.keys(Bot.LEVELS), l = pickOf(a), foe = pickOf(SKINS.filter(s => s.id !== save.look)).id; begin({ on: false, mode: 'demo', seed: Math.floor(Math.random() * 2 ** 32), win: 9, map: save.map, lv: ['normal', l], names: ['kamu', 'dia'], looks: [{ look: save.look, arrow: save.arrow }, { look: foe, arrow: pickOf(ARROWS)[0] }] }); round(1 + Math.floor(Math.random() * 4)); M.t = -300; M.todo = []; }
function newBot() { const L = Bot.LEVELS[level], my = rankOf(save.xp); begin({ mode: 'bot', seed: Math.floor(Math.random() * 2 ** 32), win: save.win, map: save.map, lv: [null, level], foeId: '', names: [myName(), L.name], sub: [RANKS[my][1], 'Bot ' + L.label.toLowerCase()], looks: [{ look: save.look, arrow: save.arrow }, { look: L.face === save.look ? 'hansip' : L.face, arrow: ARROWS[{ easy: 1, normal: 3, hard: 6, hell: 7 }[level]][0] }] }); round(1); }
function leave() { if (M.mode === 'net') { if (!M.over) { M.over = { w: 1, why: 'kabur' }; Card.count(1); if (typeof Sosial !== 'undefined') Sosial.kabur(M.foeId); } Net.leave(); } // kabur tetap dicatat kalah
  quitMatch(); showMenu('home'); }
function quitMatch() { M.on = false; M.over = null; Sfx.hush(); Taunt.quiet(); Card.hide(); draw = M.draw = null; $('#over').hidden = $('#cele').hidden = true; Sfx.scene(1); demo(); }
$$('[data-go]').forEach(b => { b.onclick = () => { if (b.id === 'leaveroom') { stopKick(); Net.leave(); } showMenu(b.dataset.go); }; });
document.addEventListener('click', e => { if (e.target.closest('button,a')) { Sfx.unlock(); Sfx.click(); } }, true);
$$('.namebox input').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; store(); }; });
function drawSound() { Sfx.volumes(save.mus, save.sfx, save.mute); setText('#mute span', save.mute ? 'Nyalakan suara' : 'Matikan semua suara'); $('#snd').classList.toggle('off', save.mute); $('#snd').setAttribute('aria-pressed', save.mute); for (const k of ['mus', 'sfx']) $('#v' + k).value = save[k] * 100; }
$('#mute').onclick = $('#snd').onclick = () => { save.mute = !save.mute; store(); drawSound(); };
for (const k of ['mus', 'sfx']) { $('#v' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; drawSound(); }; $('#v' + k).onchange = () => { store(); if (k === 'sfx') Sfx.click(); }; }
$('#tomenu').onclick = leave; $('#quit').onclick = () => { if (M.over || M.mode === 'bot' && M.k === 1 && !M.i || confirm(M.mode === 'net' ? 'Keluar dari pertandingan? Kamu dianggap kabur.' : 'Keluar dari pertandingan?')) leave(); };
Object.entries(Bot.LEVELS).forEach(([k, L], i) => {
  const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `<i class="pic">${Icons.face(L.face)}</i><span>${L.label}<small>${L.name}. ${L.note}</small></span><svg class="bars" viewBox="0 0 34 26" aria-hidden="true">${[0, 1, 2, 3].map(j => `<rect x="${j * 9 + 1}" y="${18 - j * 5.5}" width="6" height="${7 + j * 5.5}" rx="1.500" class="${j <= i ? 'on' : ''}"/>`).join('')}</svg>`; b.onclick = () => { level = k; newBot(); }; $('#levels').append(b);
});
function drawRules() { // dibangun sekali, sesudahnya hanya tanda pilihannya yang berubah
  const thumbs = {}; for (const box of $$('.rules')) { if (!box.firstChild) buildRules(box, thumbs); box.querySelectorAll('[data-win]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.win === save.win)); box.querySelectorAll('[data-map]').forEach(b => b.setAttribute('aria-pressed', b.dataset.map === save.map)); }
}
function buildRules(box, thumbs) {
  const f = document.createElement('div'), l = document.createElement('span'), seg = document.createElement('div'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Jumlah ronde'); l.innerHTML = Icons.svg('trophy', 22); l.append('Menang di'); seg.className = 'seg'; f.append(l, seg); box.append(f);
  for (const v of WINS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.win = v; b.textContent = v + ' ronde'; b.onclick = () => { save.win = v; store(); drawRules(); }; seg.append(b); }
  const g = document.createElement('div'); g.className = 'maps'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Arena'); box.append(g);
  for (const [k, m] of [['acak', { name: 'Acak' }], ...Object.entries(Rules.MAPS)]) {
    const b = document.createElement('button'), t = document.createElement('span'); b.type = 'button'; b.dataset.map = k; if (k === 'acak') b.innerHTML = `<i class="rnd">${Icons.svg('map', 26)}</i>`; else { const c = document.createElement('canvas'); c.width = 208; c.height = 117; if (thumbs[k]) c.getContext('2d').drawImage(thumbs[k], 0, 0); else View.thumb(thumbs[k] = c, k); b.append(c); }
    t.textContent = m.name; b.append(t); b.onclick = () => { if (save.map === k) return; save.map = k; store(); drawRules(); demo(); }; g.append(b);
  }
}
function drawLook() {
  const a = $('#faces'), w = $('#quiver'), r = Hook.arrows && Hook.arrows() ? ARROWS.length - 1 : rankOf(save.xp); a.textContent = w.textContent = ''; setText('#skinname', skinById(save.look).name); SKINS.forEach(s => { const b = document.createElement('button'); b.innerHTML = Icons.face(s.id); b.setAttribute('aria-label', s.name); b.setAttribute('aria-pressed', s.id === save.look); b.onclick = () => { save.look = s.id; store(); View.setLook(0, s.id, save.arrow); M.looks[0].look = s.id; showMenu('look'); }; a.append(b); });
  ARROWS.forEach(([id, name], i) => { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), g = c.getContext('2d'); c.width = 208; c.height = 60; g.setTransform(170, 0, 0, -170, 186, 30); g.lineJoin = g.lineCap = 'round'; Actor.arrow(g, id, 0); t.textContent = i <= r ? name : 'Pangkat ' + RANKS[i][1]; b.disabled = i > r; b.setAttribute('aria-pressed', id === save.arrow); b.append(c, t); if (i > r) b.insertAdjacentHTML('beforeend', Icons.svg('lock', 18)); b.onclick = () => { save.arrow = id; store(); View.setLook(0, save.look, id); M.looks[0].arrow = id; showMenu('look'); }; w.append(b); });
}

// ---------- room online ----------
let link = '', kick = 0, warned = 0; const TITLE = document.title;
const profile = () => ({ name: account(), look: save.look, arrow: save.arrow, rank: rankOf(save.xp) });
function roomView(title, msg, ready) { if ($('#s-room').hidden || $('#menu').hidden) showMenu('room'); $('#roomready').hidden = !ready; setText('#roomtitle', title); setText('#roommsg', msg); layout(); }
const stopKick = () => { clearTimeout(kick); kick = 0; document.title = TITLE; };
function waiting(X) { // room belum mulai: tunggu teman, lalu mulai sendiri
  if (M.on) quitMatch(); link = location.origin + location.pathname + '?room=' + Net.code; setText('#roomcode', Net.code); if (typeof Sosial !== 'undefined') Sosial.room(Net.code); const p = Net.peer, there = X.guest && p;
  if (!there) { stopKick(); roomView('Room siap', location.protocol === 'file:' ? 'Link undangan baru berfungsi setelah game di-deploy. Untuk sekarang, pakai ID room.' : 'Menunggu temanmu masuk. Biarkan halaman ini terbuka.', true); return; }
  if (p.off) { stopKick(); roomView(Net.isHost ? 'Room siap' : 'Hampir siap', `${p.name} sudah di room, tapi lagi buka aplikasi lain. Nunggu dia balik…`, Net.isHost); return; }
  roomView('Lawanmu ' + p.name, `Pangkatnya ${(RANKS[p.rank] || RANKS[0])[1]}. Mulai sebentar lagi…`, false); if (document.hidden) document.title = 'Temanmu masuk!'; if (!kick) kick = setTimeout(() => { if (Net.data.status === 'nunggu') Net.start().then(ok => { if (!ok) kick = 0; }); }, Net.isHost ? 1300 : 3800); // gagal mulai = dicoba lagi
}
const NetCb = {
  room(X) {
    if (X.status === 'nunggu') { waiting(X); return; } if (!X.now) return; stopKick(); const f = X.host === Akun.uid ? X.guest : X.host, s = X.now.s || {};
    if (M.mode !== 'net' || !M.on || M.seed !== X.now.seed) { if (X.status !== 'main') { Net.leave(); quitMatch(); showMenu('home'); return; } theyLeft = false; const p = Net.peer; begin({ mode: 'net', g: X.now.g, side: Net.isHost ? 1 : -1, seed: X.now.seed, win: X.set.win, map: X.set.map, foeId: f, names: [account(), p.name], sub: [RANKS[rankOf(save.xp)][1], (RANKS[p.rank] || RANKS[0])[1]], looks: [{ look: save.look, arrow: save.arrow }, { look: skinById(p.look).id, arrow: (ARROWS.find(a => a[0] === p.arrow) || ARROWS[0])[0] }] }); if (past) { M.st = past; past = null; } }
    if (X.status === 'main' && X.now.k !== M.k) { M.sc = [s[Akun.uid] || 0, s[f] || 0]; round(X.now.k); Net.round(X.now.k, true); }
    if (X.status === 'selesai' && X.end) finish({ w: Net.idx(X.end.w), why: X.end.why }); if (M.over) { drawAgain(); const g = X.now.g; if (Net.peer && Net.peer.again === g && iAsk && X.status === 'selesai' && !kick) kick = setTimeout(() => { kick = 0; if (Net.data.status === 'selesai') Net.start(); }, Net.isHost ? 60 : 2500); }
  },
  foe() { if (M.over) drawAgain(); }, say(k) { if (k >= 200) { if (M.w === 1) setDance(k - 200); } else say(1, k | 0); },
  link() {},
  gone() { stopKick(); if (M.over) { theyLeft = true; drawAgain(); return; } const was = M.on; if (was) quitMatch(); roomView('Room bubar', was ? 'Room ini sudah tidak ada.' : 'Temanmu membatalkan room ini.', false); },
  at(k, v) { if (k === M.k) M.at = v; },
  // Masuk lagi di tengah ronde (halaman dimuat ulang): semua panah yang sudah lewat dihitung ulang tanpa ditonton
  load(k, s, me) {
    if (k !== M.k) return; if (s.win) { M.sc[s.win === me ? 0 : 1]--; M.no--; drawScore(); } const list = Object.values(s.shot || {}).filter(Boolean).sort((a, b) => a.i - b.i); if (!list.length) return; let z = 0;
    for (const r of list) { const s_ = turnOf(r.i), v = 1 - s_; z = num(r.z, 0, 6); if (z) M.hp[v] = num(r.hp, 0, 100); if (z && M.hp[v]) M.body[v] = Rules.stand(Rules.knock(M.E, r.i, M.body[v].to, z, num(r.p, 0, 1)).to); M.i = r.i + 1; }
    M.t = 0; M.todo = []; M.phase = 'play'; M.from = 700; M.wind = Rules.wind(M.E, M.i); Taunt.quiet(); drawHp(0); drawHp(1); drawScore(); $('#info').classList.toggle('hot', M.i > Rules.HOT); const l = M.hp.indexOf(0); if (l >= 0) die(l, z);
  },
  aim(s) { const [a, p] = String(s || '').split(',').map(Number); M.aim[1] = s && M.phase === 'play' && turnOf(M.i) === 1 && !M.fly && Number.isFinite(p) ? { a: clamp(a, ...Rules.LIMIT), p: clamp(p / 100, 0, 1) } : null; },
  shot(i, v) { if (i >= M.i && !M.q[i]) M.q[i] = { i, a: num(v.a, ...Rules.LIMIT), p: num(v.p, 0, 1), z: Math.round(num(v.z, 0, 6)), d: num(v.d, 0, 100), hp: num(v.hp, 0, 100) }; },
  win(w) { const E = M.E; if (M.phase === 'play' && (M.fly || M.q[M.i])) after(150, () => { if (M.E === E) NetCb.win(w); }); else ended(w); }, // panah terakhirnya ditonton dulu sampai selesai
};
// Lawan menghilang (pergi, atau sinyalnya mati tanpa kabar): hitung mundur, lalu dianggap kabur
function absent() {
  const p = Net.peer, seen = p && Math.max(p.ping || 0, M.at), silent = p && M.at && Net.synced && Net.now() - seen > 25000 ? seen + 20000 : 0, off = p && p.off || silent, e = $('#lag'), on = !M.over && !!(!Net.up || off); if (e.hidden === on) e.hidden = !on; if (!on) return; if (!Net.up) { setText(e, 'Koneksimu putus. Menyambung lagi…'); return; }
  const s = (Net.now() - off) / 1000; setText(e, `${M.names[1]} menghilang. ${Math.max(0, Math.ceil(41 - s))} detik lagi dianggap kabur.`); if (s > 41 && performance.now() - warned > 3000) { warned = performance.now(); Net.fled(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = TITLE; else dropDraw(); });
let past = null; // statistik ronde sebelumnya, kalau masuk lagi di tengah pertandingan
function tally(s) { // hitung panah semua ronde di pertandingan yang sedang berjalan
  const mine = s.host === Akun.uid ? 0 : 1, all = [0, 1].map(() => ({ tembak: 0, kena: 0, kepala: 0 })), done = Object.values(s.now.s || {}).reduce((a, b) => a + b, 0); for (let k = s.now.k - done; k <= s.now.k; k++) for (const x of Object.values(s.r && s.r[k] && s.r[k].shot || {})) if (x && x.p) { const a = all[(s.now.seed + k + x.i) % 2 === mine ? 0 : 1]; a.tembak++; if (x.z) a.kena++; if (x.z === Rules.HEAD) a.kepala++; } return all;
}
function netError(e) { console.warn(e); if (e.code === 'keluar') { showMenu('friend'); Akun.login(true); return; } roomView('Belum tersambung', e.say || 'Gagal tersambung ke server. Cek internetmu, lalu coba lagi.', false); }
async function joinRoom(code, quiet) {
  code = Net.cleanCode(code); if (code.length !== 5) { roomView('Belum tersambung', 'ID room terdiri dari 5 huruf/angka. Cek lagi ID dari temanmu.', false); return; } roomView((quiet ? 'Balik ke ' : 'Masuk ke ') + code, 'Menghubungi room…', false);
  try { const s = await Net.join(code, profile(), NetCb); past = s.status === 'main' ? tally(s) : null; } catch (e) { if (quiet) showMenu('home'); else netError(e); }
}
$('#create').onclick = async () => { roomView('Menyiapkan room', 'Sebentar…', false); try { await Net.host({ win: save.win, map: save.map }, profile(), NetCb); } catch (e) { netError(e); } };
$('#joinform').onsubmit = e => { e.preventDefault(); joinRoom($('#code').value); };
async function copyLink() { try { await navigator.clipboard.writeText(link); setText('#roommsg', 'Link tersalin. Tempel ke chat temanmu.'); } catch { setText('#roommsg', 'Salin manual: ' + link); } }
$('#copy').onclick = copyLink; $('#login').onclick = () => { if (typeof Akun === 'undefined') setText('#loginmsg', 'Bagian akun gagal dimuat. Cek internet, lalu muat ulang halaman.'); else Akun.login(); };
$('#share').onclick = async () => { if (!navigator.share) return copyLink(); try { await navigator.share({ title: 'Archery Duel', text: `${account()} nantangin kamu duel panah. Bisa main gak?`, url: link }); } catch { /* batal */ } };
const invited = Net.cleanCode(new URLSearchParams(location.search).get('room'));
$('#accept').onclick = () => { if (!account()) { $('#login').click(); return; } history.replaceState(null, '', location.pathname); joinRoom(invited); };

// ---------- mulai ----------
View.init(); addEventListener('resize', () => { drawTall(); layout(); });
const drawTall = () => document.body.classList.toggle('tall', innerHeight > innerWidth);
// akun.js dimuat paling akhir, jadi semua yang butuh nama akun menunggu halaman selesai
document.addEventListener('DOMContentLoaded', () => {
  drawTall(); demo(); drawRules(); drawSound(); Sfx.preload(); Sfx.music('mus_duel'); setText('#accept span', account() ? 'Terima tantangan' : 'Masuk lalu terima');
  const back = Net.last(); showMenu(invited.length === 5 ? 'invite' : 'home'); if (back && account() && invited.length !== 5) joinRoom(back, true); requestAnimationFrame(t => { last = t; loop(t); });
});
