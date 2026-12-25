// Pengatur pertandingan, jam, pre-move, menu, dan room online. Indeks 0 = aku, 1 = lawan.
// Aturan catur dihitung chess.js. Saat online, tiap pemain memegang jamnya sendiri dan mengirim sisa waktunya bersama langkah.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const MINS = [1, 3, 5, 10, 0], THEMES = [['kayu', 'Kayu'], ['hijau', 'Hijau'], ['laut', 'Laut'], ['bata', 'Bata']];
const EMOS = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🫵', '🐔'];
const SAYS = ['Mikir apa tidur?', 'Jagain menterinya dong', 'Itu langkah apa?', 'Nyerah aja deh', 'Gampang banget', 'Hoki doang itu', 'Itu sengaja kok', 'Sinyalku lag!', 'Baru belajar ya?', 'Ampun bang 🙏', 'Bisa main gak lu, {b}?', 'Kacung lu, {b}!', '{b} bot', 'Kroco minggir', 'Sa tampung ko, {b}', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'];
const BOT_SAYS = { up: [4, 3, 8, 1, 10, 11, 14, 18], down: [6, 5, 7, 17], idle: [0, 2, 4, 13, 16, 21] };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOf = a => a[Math.floor(Math.random() * a.length)];
const Hook = {}; // titik sambung untuk fitur tambahan

// ---------- simpanan ----------
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), face: 'kasual', mute: false, mus: .5, sfx: .9, min: 5, side: 'acak', many: 2, theme: 'kayu', id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), rec: {} };
try {
  const d = JSON.parse(localStorage.getItem('catur-nyolot') || '{}'), other = JSON.parse(localStorage.getItem('tembus-tembok') || '{}'); // nama dari game pertama dipakai sebagai awal
  const n = typeof d.name === 'string' ? d.name : other.name; if (typeof n === 'string' && n.trim()) save.name = n.slice(0, 14);
  if (AVATARS.some(a => a.id === d.face)) save.face = d.face;
  save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = clamp(d[k], 0, 1);
  if (MINS.includes(d.min)) save.min = d.min; if ([2, 3, 4].includes(d.many)) save.many = d.many; if (['w', 'b', 'acak'].includes(d.side)) save.side = d.side; if (THEMES.some(t => t[0] === d.theme)) save.theme = d.theme;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id;
  for (const [k, r] of Object.entries(d.rec || {})) if (/^p[a-z0-9]{8,16}$/.test(k) && r) save.rec[k] = { name: String(r.name).slice(0, 14), w: r.w | 0, l: r.l | 0, d: r.d | 0, at: +r.at || 0 };
} catch { /* data rusak: mulai baru */ }
const store = () => { try { localStorage.setItem('catur-nyolot', JSON.stringify(save)); } catch { /* mode privat */ } };

// ---------- keadaan ----------
const M = { on: false, mode: '', me: 'w', ch: new Chess(), uci: [], min: 5, left: [0, 0], at: 0, pre: [], over: null, seed: 1, st: [], offer: 0, offerPly: -99, hint: null, last: null };
let opp = { name: 'Lawan', face: 'jelajah', id: '' }, level = 'normal', isHost = false, iWant = false, theyWant = false, nextSide = '', sayCd = 0, lastBeep = 0, slowPly = -1, ending = 0, botTry = 0;
const who = c => c === M.me ? 0 : 1, foe = c => c === 'w' ? 'b' : 'w', myTurn = () => M.on && !M.over && M.ch.turn() === M.me;
const nameOf = i => i ? opp.name : save.name, toOpp = m => { if (M.mode === 'net') Net.send(m); };
// Jam mulai berjalan setelah kedua pemain melangkah sekali
const ticking = () => M.on && !M.over && M.min > 0 && M.uci.length >= 2;
const leftNow = i => M.left[i] - (ticking() && who(M.ch.turn()) === i ? Date.now() - M.at : 0);

function start({ seed, me, min, moves = [] }) {
  clearTimeout(ending); Engine.cancel('bot'); Sfx.hush(); Kucing.off(); live();
  Object.assign(M, { on: true, me, ch: new Chess(), uci: [], min, left: [min * 60000, min * 60000], at: Date.now(), pre: [], over: null, seed, offer: 0, offerPly: -99, hint: null, last: null, st: [0, 1].map(() => ({ take: 0, check: 0, pre: 0, lostQ: 0 })) });
  iWant = theyWant = false; lastBeep = 0; slowPly = -1; botTry = 0;
  showMenu(null); $('#over').hidden = true; $('#play').hidden = false; $('#boom').hidden = true; Ejek.hide(); $$('.bub').forEach(b => { b.hidden = true; }); closeTalk(); closePromo(null);
  Board.reset(); Board.turn(me === 'b'); moves.forEach(u => step(u)); drawNames(); draw(); Sfx.go(); Sfx.scene(.45);
  Taunt.banner(me === 'w' ? 'KAMU PUTIH, JALAN DULU' : 'KAMU HITAM', { sec: 1.8, info: true, small: Card.record() });
  after();
}
// Langkah tanpa efek apa pun (dipakai saat menyamakan papan)
function step(u) { const mv = M.ch.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }), i = who(mv.color); M.uci.push(mv.lan); M.last = mv; count(mv, i); return mv; }
function count(mv, i) { const s = M.st[i]; if (mv.captured) s.take += VAL[mv.captured]; if (mv.captured === 'q' && !M.st[1 - i].lostQ) M.st[1 - i].lostQ = M.uci.length; if (M.ch.inCheck()) s.check++; }

// Jalankan satu langkah pemain i. left = sisa waktu yang dikirim lawan
function play(m, i, { left = null, pre = false, instant = false } = {}) {
  live(); const run = ticking(), before = M.uci.length; let mv;
  try { mv = M.ch.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' }); } catch { return null; }
  const now = Date.now(); if (run) M.left[i] = left == null ? Math.max(0, M.left[i] - (now - M.at)) : clamp(+left || 0, 0, M.left[i]);
  M.at = now; M.uci.push(mv.lan); M.last = mv; M.hint = null; lastBeep = 0; count(mv, i); if (pre) M.st[i].pre++;
  if (M.offer === 1 && i === 1 || M.offer === 2 && i === 0) M.offer = 0; // tawaran remis hangus kalau dijawab dengan langkah
  if (i === 0) toOpp({ t: 'move', n: before, m: mv.lan, left: Math.round(M.left[0]) });
  // Pre-move pertama yang ternyata tidak sah membatalkan semua antrean
  if (i === 1 && M.pre.length && !legal(M.pre[0])) M.pre = [];
  const check = M.ch.inCheck(), free = !!mv.captured && !M.ch.attackers(mv.to, foe(mv.color)).length;
  draw({ move: mv, fx: !!mv.captured, instant });
  if (mv.captured) { const w = Brawl.wait(mv.piece); if (w) Taunt.hold(w + 480); }
  if (mv.captured) Sfx.take(VAL[mv.captured] > 3, mv.piece, Brawl.wait(mv.piece) / 1000); else if (mv.isKingsideCastle() || mv.isQueensideCastle()) Sfx.castle(); else Sfx.move(i === 0);
  if (mv.promotion) Sfx.promo(); if (check) Sfx.check();
  const end = verdict(mv, i); if (end) { finish(end); return mv; }
  Taunt.move(mv, i, { seed: M.seed, ply: M.uci.length, name: nameOf(i), foe: nameOf(1 - i), face: smug(i), free, check, fast: M.min === 1 || (M.min && Math.min(leftNow(0), leftNow(1)) < 30000) });
  if (i === 1 && M.pre.length) { const p = M.pre.shift(); play(p, 0, { pre: true }); return mv; }
  cat(); after(); return mv;
}
// Kucing iseng: kira-kira sekali atau dua kali tiap pertandingan. Kotaknya sama di layar lawan
function cat() {
  const k = Kucing.due(M.seed, M.uci.length, 26); if (k < 0) return; const f = 'abcdefgh', x = 1 + k % 5, y = 2 + (k >>> 3) % 5, a = Board.xy(f[x] + y), b = Board.xy(f[x + 1] + (y + 1)), l = Math.min(a[0], b[0]), t = Math.min(a[1], b[1]);
  Kucing.visit($('#board'), { x: l * 12.5, y: t * 12.5, w: 25 }, { sec: M.min === 1 ? 3.5 : 7, k: k >>> 6, swipe: () => Board.knock(l + .5, t + .5) });
}
const legal = p => M.ch.moves({ square: p.from, verbose: true }).some(x => x.to === p.to);
function after() { if (M.mode === 'bot' && !M.over && M.ch.turn() !== M.me) think(); if (Hook.turn) Hook.turn(); }

// ---------- akhir pertandingan ----------
// Aturan resmi: kalau yang masih punya waktu mustahil menskakmat, hasilnya remis
function canMate(c) {
  const all = M.ch.board().flat().filter(Boolean), own = all.filter(p => p.color === c), other = all.filter(p => p.color !== c), has = (l, ...t) => l.some(p => t.includes(p.type));
  if (has(own, 'p', 'r', 'q')) return true;
  if (has(own, 'n')) return own.length > 2 || other.some(p => !'kq'.includes(p.type));
  if (has(own, 'b')) { const shades = new Set(all.filter(p => p.type === 'b').map(p => M.ch.squareColor(p.square))); return shades.size > 1 || has(all, 'p', 'n'); }
  return false;
}
function verdict(mv, i) {
  if (M.ch.isCheckmate()) return { w: i, why: 'mate' };
  if (M.ch.isStalemate()) return { w: null, why: 'stale' };
  if (M.ch.isInsufficientMaterial()) return { w: null, why: 'mat' };
  if (M.ch.isThreefoldRepetition()) return { w: null, why: 'rep' };
  if (M.ch.isDrawByFiftyMoves()) return { w: null, why: 'fifty' };
  return null;
}
const REASON = {
  mate: w => `${w ? 'Rajamu' : 'Raja ' + opp.name} kena skakmat di langkah ${Math.ceil(M.uci.length / 2)}.`, time: w => w == null ? 'Waktu habis, tapi sisa bidaknya tidak cukup untuk skakmat.' : w ? 'Waktumu habis.' : `${opp.name} kehabisan waktu.`,
  resign: w => w ? 'Kamu mengibarkan bendera putih.' : `${opp.name} mengibarkan bendera putih.`, left: () => `${opp.name} kabur dari pertandingan.`, agree: () => 'Kalian sepakat remis.',
  stale: () => 'Pat: tidak ada langkah sah, tapi rajanya tidak diskak.', mat: () => 'Sisa bidaknya tidak cukup untuk skakmat.', rep: () => 'Posisi yang sama terulang tiga kali.', fifty: () => 'Lima puluh langkah tanpa makan dan tanpa pion bergerak.', lost: () => 'Koneksi terputus terlalu lama, jadi pertandingan ini tidak dihitung.',
};
function finish(end) {
  if (!M.on || M.over) return; live();
  M.left = [leftNow(0), leftNow(1)].map(v => Math.max(0, v)); M.over = end; M.pre = []; M.offer = 0; M.hint = null; Engine.cancel('bot'); Kucing.off(); closePromo(null); Board.clear(); draw(); if (Hook.turn) Hook.turn();
  const won = end.w === 0, k = { mate: 'mate', time: end.w == null ? 'draw' : 'time', resign: 'resign' }[end.why] || (end.w == null ? 'draw' : 'resign'), quick = end.why === 'lost';
  if (!quick) {
    M.insult = Taunt.pick(k, M.seed, M.uci.length, end.w == null ? '' : nameOf(1 - end.w)); Taunt.banner(M.insult, { sec: 3.4, bad: end.w === 1, face: end.w == null ? '' : smug(end.w), small: end.w == null ? '' : nameOf(end.w) + ':' });
    if (end.w != null) { const c = end.w ? M.me : foe(M.me), king = M.ch.findPiece({ type: 'k', color: c })[0]; setTimeout(() => { if (M.over === end && king) { Board.topple(king); Sfx.thud(.5); } }, 350); if (end.why === 'mate') { Taunt.shake(true); Sfx.frog(1); } else Sfx.meme(end.why === 'time' ? 'salah' : 'jago', .85, .2); } else Sfx.meme('jangkrik', .85, .3);
  }
  Sfx.scene(.25); Card.count(end.w); if (!quick && typeof Sosial !== 'undefined') Sosial.hasil({ menang: end.w == null ? -1 : end.w ? 0 : 1, lawan: M.mode, dari: Engine.LEVELS, level, uid: opp.uid }); clearTimeout(ending); ending = setTimeout(() => { if (M.over !== end) return; end.w == null ? Sfx.remis() : won ? Sfx.win() : Sfx.lose(); showOver(); }, quick ? 0 : 4100);
}
function showOver() {
  const { w, why } = M.over; Ejek.hide(); Ejek.verdict($('#over h2'), why === 'lost' ? 'Terputus' : w == null ? 'Remis' : w ? 'Kamu kalah' : 'Kamu menang!', why !== 'lost' && w && M.insult); $('#over p').textContent = REASON[why](w);
  drawAgain(); closeTalk(); $('#over').hidden = false; if (why === 'lost') Card.hide(); else Card.paint(); draw();
}
function drawAgain() { const off = M.mode === 'net' && !Net.live; $('#again').disabled = off || iWant; setText('#again span', off ? 'Temanmu sudah pergi' : iWant ? 'Menunggu temanmu…' : theyWant ? 'Terima tanding ulang' : 'Tanding ulang'); }

// ---------- pre-move ----------
// Papan yang terlihat = posisi asli + antrean pre-move
function virt() {
  const map = {}; for (const p of M.ch.board().flat()) if (p) map[p.square] = { c: p.color, t: p.type };
  for (const { from, to } of M.pre) { const p = map[from]; if (!p) continue; delete map[from]; const f = to[0], r = to[1]; if (p.t === 'k' && from[0] === 'e' && 'cg'.includes(f) && from[1] === r) { const a = (f === 'g' ? 'h' : 'a') + r; if (map[a] && map[a].t === 'r' && map[a].c === p.c) { map[(f === 'g' ? 'f' : 'd') + r] = map[a]; delete map[a]; } } map[to] = p.t === 'p' && (r === '8' || r === '1') ? { c: p.c, t: 'q' } : p; }
  return map;
}
// Kotak yang mungkin dicapai kalau papan berubah. Penghalang diabaikan, karena bisa saja sudah pindah saat giliranku tiba
function reach(from) {
  const p = virt()[from], F = 'abcdefgh', x = F.indexOf(from[0]), y = +from[1], out = []; if (!p) return out;
  const add = (dx, dy) => { const a = x + dx, b = y + dy; if (a < 0 || a > 7 || b < 1 || b > 8) return false; out.push(F[a] + b); return true; }, ray = l => l.forEach(([dx, dy]) => { for (let k = 1; add(dx * k, dy * k); k++); });
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (p.t === 'p') { const d = p.c === 'w' ? 1 : -1; add(0, d); if (y === (d > 0 ? 2 : 7)) add(0, 2 * d); add(1, d); add(-1, d); }
  else if (p.t === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(a, b));
  else if (p.t === 'k') { [...DIAG, ...LINE].forEach(([a, b]) => add(a, b)); if (!M.pre.some(m => m.from === from || m.to === from)) { const c = M.ch.getCastlingRights(p.c); if (c.k) out.push('g' + from[1]); if (c.q) out.push('c' + from[1]); } }
  else { if (p.t !== 'r') ray(DIAG); if (p.t !== 'b') ray(LINE); }
  return out;
}
function cancelPre() { if (!M.pre.length) return; M.pre = []; draw(); }
Board.listen({
  can: sq => { if (!M.on || M.over || peek != null) return false; const p = M.ch.turn() === M.me ? M.ch.get(sq) : virt()[sq]; return !!p && (p.color || p.c) === M.me; },
  targets: sq => !M.on || M.over ? [] : M.ch.turn() === M.me ? [...new Set(M.ch.moves({ square: sq, verbose: true }).map(m => m.to))] : reach(sq),
  async go(from, to, instant) {
    if (!M.on || M.over) return;
    if (M.ch.turn() !== M.me) { if (M.pre.length < 12) { M.pre.push({ from, to }); Sfx.pre(); draw({ instant }); } return; }
    let promotion; if (M.ch.moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion)) { const n = M.uci.length; promotion = await askPromo(to); if (!promotion || M.over || M.uci.length !== n) return; }
    play({ from, to, promotion }, 0, { instant });
  },
  empty: () => { if (peek != null) look(M.uci.length); else cancelPre(); },
});
let promoDone = null;
function closePromo(v) { const f = promoDone; promoDone = null; $('#promo').hidden = true; if (f) f(v); }
function askPromo() {
  closePromo(null); const box = $('#promo div'); box.textContent = '';
  for (const [t, n] of [['q', 'Menteri'], ['n', 'Kuda'], ['r', 'Benteng'], ['b', 'Gajah']]) { const b = document.createElement('button'); b.style.backgroundImage = `url("${Pieces.uri(M.me, t)}")`; b.setAttribute('aria-label', n); b.onclick = e => { e.stopPropagation(); closePromo(t); }; box.append(b); }
  $('#promo').hidden = false; return new Promise(r => { promoDone = r; });
}
$('#promo').onclick = () => closePromo(null);
addEventListener('keydown', e => { if (e.key === 'Escape' && M.on) { closePromo(null); closeTalk(); Board.clear(); cancelPre(); } });

// ---------- bot ----------
async function think() {
  const ply = M.uci.length, ch = M.ch, t0 = Date.now(), slow = level === 'easy' ? 1.1 : level === 'hell' ? .7 : 1, list = ch.moves({ verbose: true }), left = M.min ? Math.max(200, leftNow(1)) : 1e9;
  let m = null; try { m = await Engine.bot(level, M.uci.slice(), list.map(x => x.lan), left); } catch (e) { console.warn(e); }
  if (M.ch !== ch || M.uci.length !== ply || M.over || !M.on) return;
  if (!m) { if (botTry++ < 1) return think(); const eat = list.filter(x => x.captured).sort((a, b) => VAL[b.captured] - VAL[a.captured]); m = (eat[0] || pickOf(list)).lan; } // engine gagal dua kali: tetap jalan seadanya
  // Pura-pura mikir, dan lebih cepat kalau jamnya mepet
  const human = Math.min((ply < 6 ? 350 : 500 + Math.random() * 1300) * slow, left / 22), wait = Math.max(120, human - (Date.now() - t0));
  setTimeout(() => {
    if (M.ch !== ch || M.uci.length !== ply || M.over || !M.on) return;
    const list = M.ch.moves({ verbose: true }), mv = list.find(x => x.lan === m) || list[0]; if (play({ from: mv.from, to: mv.to, promotion: mv.promotion }, 1)) botTry = 0;
    const d = M.st[1].take - M.st[0].take; if (!M.over && Math.random() < .07) setTimeout(() => { if (M.on && !M.over) say(1, pickOf(d > 2 ? BOT_SAYS.up : d < -2 ? BOT_SAYS.down : BOT_SAYS.idle)); }, 900);
  }, wait);
}

// ---------- gambar ----------
// Gambar muka digambar ulang hanya kalau ekspresi atau benjolnya berubah
// ---------- melihat langkah sebelumnya ----------
// Hanya di layar sendiri: papan asli, jam, dan lawan tidak berubah. peek = banyaknya langkah yang sudah terjadi di papan yang terlihat; null = sekarang.
// Begitu lawan melangkah, papan kembali ke sekarang sendiri, supaya jamnya tidak habis tanpa sadar
let peek = null; const MAN = { p: 'pion', n: 'kuda', b: 'gajah', r: 'benteng', q: 'menteri', k: 'raja' };
const past = fen => { const map = {}; fen.split(' ')[0].split('/').forEach((row, y) => { let x = 0; for (const c of row) if (+c) x += +c; else { const t = c.toLowerCase(); map['abcdefgh'[x++] + (8 - y)] = { c: c === t ? 'b' : 'w', t }; } }); return map; };
const tell = m => `${who(m.color) ? 'Lawan' : 'Kamu'}: ${m.isKingsideCastle() || m.isQueensideCastle() ? 'rokade' : `${MAN[m.piece]} ${m.from} ke ${m.to}${m.captured ? ', makan ' + MAN[m.captured] : ''}`}`;
function live() { if (peek == null) return; peek = null; $('#frame').classList.remove('dulu'); if (M.on) { Board.sync(virt(), { instant: true }); Board.mark({}); } }
function look(k) {
  if (!M.on) return; const h = M.ch.history({ verbose: true }), n = h.length, was = peek ?? n; k = clamp(k, 0, n); if (k === was) return;
  if (peek == null) { closePromo(null); Board.clear(); Board.stand(); Kucing.off(); Ejek.hide(); if (M.pre.length) Board.sync(past(M.ch.fen()), { instant: true }); }
  const on = k === was + 1, m = on ? h[was] : k === was - 1 ? h[k] : null, map = k === n ? virt() : past(h[k].before); peek = k === n ? null : k; $('#frame').classList.toggle('dulu', peek != null);
  Board.sync(map, { move: m && (on ? m : { from: m.to, to: m.from }), fx: on && !!m.captured }); if (on && m.captured) Sfx.take(false, m.piece, Brawl.wait(m.piece) / 1000); else Sfx.move(true);
  if (peek != null) Board.mark({ arrow: [h[k].from, h[k].to] }); draw(); const now = $('#log .now'); if (peek != null && now) now.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function steps() { const n = M.uci.length, k = peek ?? n, [a, b] = $$('#info .step'); a.disabled = !k; b.disabled = peek == null; $('#info .past').hidden = peek == null; if (peek != null) setText('#info .past span', tell(M.ch.history({ verbose: true })[k])); }
$$('#info .step').forEach(b => { b.onclick = () => look((peek ?? M.uci.length) + +b.dataset.d); }); $('#info .past button').onclick = () => look(M.uci.length);
$('#log').onclick = e => { const s = e.target.closest('[data-k]'); if (s) look(+s.dataset.k); };
addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target.matches('input') || !$('#over').hidden) return; if (Many.on) Many.look(d); else if (M.on) { e.preventDefault(); look((peek ?? M.uci.length) + d); } });
const smug = i => Icons.face(i ? opp.face : save.face, 'sombong', 0);
function drawFace(e, id, look = 'biasa', bump = 0) { const k = id + look + bump; if (e.dataset.id !== k) { e.dataset.id = k; e.innerHTML = Icons.face(id, look, bump); } }
// Muka pemain i: panik kalau ketinggalan jauh, diskak, atau waktunya mepet; sombong kalau unggul jauh. Benjol bertambah tiap kehilangan bidak senilai 6
const gapOf = i => M.ch.board().flat().reduce((s, p) => p ? s + (who(p.color) === i ? 1 : -1) * VAL[p.type] : s, 0), bumpOf = i => Math.min(3, Math.floor(M.st[1 - i].take / 6));
function lookOf(i) { if (M.over) return M.over.w == null ? 'biasa' : M.over.w === i ? 'sombong' : 'nangis'; const d = gapOf(i); return M.ch.inCheck() && who(M.ch.turn()) === i || d <= -5 || M.min && M.uci.length > 2 && leftNow(i) < Math.min(20000, M.min * 12000) ? 'panik' : d >= 5 ? 'sombong' : 'biasa'; }
function setText(s, v) { const e = typeof s === 'string' ? $(s) : s; v = String(v); if (e.textContent !== v) e.textContent = v; }
function draw(opt = {}) {
  if (!M.on) return; const g0 = gapOf(0), army = d => d >= 5 ? 's' : d <= -5 ? 'p' : 'n', lump = i => Math.min(3, M.st[1 - i].check), mine = M.me, his = foe(M.me); Board.mood({ [mine]: army(g0), [his]: army(-g0) }, { [mine]: lump(0), [his]: lump(1) }); if (peek == null) Board.sync(virt(), opt);
  if (peek == null) Board.mark({ last: M.last ? [M.last.from, M.last.to] : [], check: M.ch.inCheck() ? M.ch.findPiece({ type: 'k', color: M.ch.turn() })[0] : '', pre: M.pre.map(p => [p.from, p.to]), hint: M.hint });
  // Bidak yang sudah dimakan tiap pemain, dan selisih nilainya
  const n = { w: {}, b: {} }, full = { q: 1, r: 2, b: 2, n: 2, p: 8 }; let diff = 0; for (const p of M.ch.board().flat()) if (p) { n[p.color][p.type] = (n[p.color][p.type] || 0) + 1; diff += (p.color === M.me ? 1 : -1) * VAL[p.type]; }
  for (const i of [0, 1]) { const c = i ? M.me : foe(M.me), d = i ? -diff : diff; $(`#bar${i} .got`).innerHTML = Object.keys(full).map(t => { const k = full[t] - (n[c][t] || 0); return k > 0 ? `<i style="background-image:url('${Pieces.uri(c, t, 'x')}')"></i>${k > 1 ? `<small>${k}</small>` : ''}` : ''; }).join('') + (d > 0 ? `<b>+${d}</b>` : ''); $('#bar' + i).classList.toggle('on', !M.over && who(M.ch.turn()) === i); }
  const h = M.ch.history(), log = $('#log'); let s = ''; h.forEach((m, k) => { const last = k === h.length - 1; s += (k % 2 ? '' : `<p><small>${k / 2 + 1}.</small>`) + `<span data-k="${k}"${(peek == null ? last : k === peek) ? ' class="now"' : ''}>${m}</span>` + (k % 2 || last ? '</p>' : ''); }); log.innerHTML = s || '<small>Jam jalan setelah kalian berdua melangkah sekali</small>'; log.scrollLeft = 1e6; log.scrollTop = 1e6; steps();
  $('#prebar').hidden = !M.pre.length; setText('#prebar span', `Pre-move: ${M.pre.length}`); $('#offer').hidden = M.offer !== 2 || !!M.over; setText('#offer span', `${opp.name}: remis?`);
  $('#draw').disabled = !!M.over || M.offer === 1 || M.uci.length - M.offerPly < 8; $('#back').hidden = !M.over || !$('#over').hidden; $('#draw').hidden = $('#resign').hidden = !!M.over;
  clock(); drawNames();
}
function drawNames() { for (const i of [0, 1]) { setText(`#bar${i} .nm`, nameOf(i)); drawFace($(`#bar${i} .face`), i ? opp.face : save.face, M.on ? lookOf(i) : 'biasa', M.on ? bumpOf(i) : 0); } }
const fmt = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return ms < 10000 ? (Math.floor(ms / 100) / 10).toFixed(1) : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function clock() { for (const i of [0, 1]) { const e = $(`#bar${i} .clk`), v = leftNow(i); e.hidden = !M.min; setText(e, fmt(v)); e.classList.toggle('low', M.min > 0 && v < Math.min(20000, M.min * 12000)); } }
function tick() {
  if (!M.on) return; clock();
  const net = M.mode === 'net', q = net ? Net.quiet() : 0; $('#lag').hidden = !(net && !M.over && (q > 5 || !Net.live)); if (M.over) return;
  const i = who(M.ch.turn()), wait = (Date.now() - M.at) / 1000;
  if (net && q > 60) { finish(M.min && leftNow(1) < 0 && i === 1 ? { w: canMate(M.me) ? 0 : null, why: 'time' } : { w: null, why: 'lost' }); return; }
  if (ticking()) {
    const v = leftNow(i); if (i === 0 && v < 10000 && v > 0) { const b = Math.ceil(v / 1000); if (b !== lastBeep) { lastBeep = b; Sfx.low(); } }
    if (i === 0 && v <= 0) { toOpp({ t: 'flag' }); finish({ w: canMate(foe(M.me)) ? 1 : null, why: 'time' }); return; }
    // Lawan online yang menentukan jamnya sendiri; klaim hanya kalau ia diam jauh melewati batas
    if (i === 1 && v <= (net ? -4000 : 0) && q < 6) { toOpp({ t: 'claim' }); finish({ w: canMate(M.me) ? 0 : null, why: 'time' }); return; }
  }
  const lim = M.min === 1 ? 12 : M.min && M.min <= 3 ? 20 : 35; if (wait > lim && M.uci.length > 1 && slowPly !== M.uci.length) { slowPly = M.uci.length; Taunt.bubble(1 - i, Taunt.pick('slow', M.seed, M.uci.length), { sec: 3 }); Sfx.meme('ngorok'); }
}
setInterval(tick, 100);

// ---------- emote, remis, menyerah ----------
const words = (k, b) => k >= 200 ? (Sfx.MEMES[k - 200] || [])[1] : k >= 100 ? EMOS[k - 100] : SAYS[k] && Taunt.fill(SAYS[k], b);
function say(i, k) { const t = words(k, nameOf(1 - i)); if (!t) return; Taunt.bubble(i, t, { emo: k >= 100 && k < 200, sec: 2.6 }); chirp(k, i); }
function chirp(k, foe) { const mm = Sfx.MEMES[k - 200], g = mm ? mm[0] : Sfx.GAGS[SAYS[k]]; if (g) Sfx.meme(g); else if (k === 100 || k === 103) Sfx.frog(.7); /* 😂 dan 😭 */ else k === 107 ? Sfx.boing() : Sfx.say(foe ? .9 : 1.06); }
function closeTalk() { $('#talkbox').hidden = true; $('#talk').setAttribute('aria-expanded', 'false'); }
function talk(k) { closeTalk(); if (Date.now() < sayCd) return; sayCd = Date.now() + (k >= 200 ? 2200 : 1000); if (Many.on) { Many.talk(k); return; } say(0, k); toOpp({ t: 'say', k }); if (M.mode === 'bot' && Math.random() < .4) setTimeout(() => { if (M.on) say(1, Math.random() < .5 ? 100 + Math.floor(Math.random() * EMOS.length) : pickOf(BOT_SAYS.idle)); }, 1500); }
EMOS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(100 + i); $('#emos').append(b); });
// Kalimat baru tampil paling atas, tapi nomornya tetap (nomor itu yang dikirim ke lawan)
[...SAYS.keys()].sort((a, b) => (b >= 10) - (a >= 10) || a - b).forEach(i => { const b = document.createElement('button'); b.dataset.k = i; b.onclick = () => talk(i); $('#says').append(b); });
Sfx.MEMES.forEach(([, s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(200 + i); $('#snds').append(b); });
$$('#tabs button').forEach((b, i, all) => { b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#says').hidden = !!i; $('#snds').hidden = !i; }; });
function openTalk(o) { if (o) $$('#says button').forEach(b => setText(b, Many.on ? Many.words(+b.dataset.k) : words(+b.dataset.k, nameOf(1)))); $('#talkbox').hidden = !o; $('#talk').setAttribute('aria-expanded', o); }
$('#talk').onclick = () => openTalk($('#talkbox').hidden);
$('#prebar button').onclick = cancelPre;
$('#draw').onclick = () => {
  if (M.over || M.offer === 1) return; if (M.offer === 2) { answer(true); return; } M.offer = 1; M.offerPly = M.uci.length; draw(); toOpp({ t: 'draw' }); Taunt.bubble(0, 'Remis aja yuk?');
  if (M.mode === 'bot') setTimeout(() => { if (M.over || M.offer !== 1) return; const d = M.st[0].take - M.st[1].take; if (M.uci.length > 70 && d >= 0) finish({ w: null, why: 'agree' }); else { M.offer = 0; Taunt.bubble(1, d > 0 ? 'Enak aja, lanjut!' : 'Takut ya? Lanjut!'); Sfx.say(.85); draw(); } }, 1200);
};
function answer(yes) { if (M.offer !== 2 || M.over) return; M.offer = 0; toOpp({ t: yes ? 'agree' : 'nope' }); if (yes) finish({ w: null, why: 'agree' }); else { Taunt.bubble(0, 'Enak aja, lanjut!'); draw(); } }
$('#yes').onclick = () => answer(true); $('#no').onclick = () => answer(false);
let sure = 0;
$('#resign').onclick = () => { if (Date.now() - sure > 3000) { sure = Date.now(); setText('#resign span', 'Yakin?'); $('#resign').classList.add('hot'); setTimeout(() => { if (Date.now() - sure >= 2900) calmResign(); }, 3000); return; } calmResign(); toOpp({ t: 'resign' }); finish({ w: 1, why: 'resign' }); };
function calmResign() { sure = 0; setText('#resign span', 'Nyerah'); $('#resign').classList.remove('hot'); }

// ---------- pesan dari teman ----------
const sync = () => ({ t: 'sync', moves: M.uci, left: [Math.round(leftNow(0)), Math.round(leftNow(1))], over: M.over, st: { seed: M.seed, white: M.me === 'b', min: M.min } });
function onMsg(m) {
  if (m.t === 'full') { Net.close(); roomError('Room itu sudah penuh. Minta temanmu membuat room baru.'); return; }
  if (m.t === 'hello') {
    opp = { name: String(m.name || 'Lawan').slice(0, 14), face: avatarById(m.face).id, id: typeof m.id === 'string' && /^[a-z0-9]{8,16}$/.test(m.id) ? m.id : '', uid: String(m.akun || '') }; drawNames();
    if (isHost) { if (M.on && M.mode === 'net') Net.send(sync()); else hostStart(); } return;
  }
  if (m.t === 'start' && !isHost) { M.mode = 'net'; start({ seed: m.seed >>> 0, me: m.white === true ? 'w' : 'b', min: MINS.includes(m.min) ? m.min : 5 }); return; }
  if (m.t === 'sync') { merge(m); return; }
  if (!M.on || M.mode !== 'net') return;
  if (m.t === 'say') { say(1, m.k | 0); return; }
  if (m.t === 'again') { theyWant = true; if (iWant) rematch(); else drawAgain(); return; }
  if (m.t === 'bye') { if (M.over) { Net.close(); drawAgain(); } else { finish({ w: 0, why: 'left' }); Net.close(); } return; }
  if (M.over) return;
  if (m.t === 'move') {
    if (m.n !== M.uci.length || M.ch.turn() === M.me || typeof m.m !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.m)) { if ((m.n | 0) > M.uci.length) Net.send(sync()); return; }
    if (!play({ from: m.m.slice(0, 2), to: m.m.slice(2, 4), promotion: m.m[4] }, 1, { left: m.left })) Net.send(sync());
  }
  if (m.t === 'draw') { M.offer = 2; draw(); Sfx.pre(); Taunt.bubble(1, 'Remis aja yuk?'); }
  if (m.t === 'nope' && M.offer === 1) { M.offer = 0; draw(); Taunt.bubble(1, 'Enak aja, lanjut!'); }
  if (m.t === 'agree' && M.offer === 1) finish({ w: null, why: 'agree' });
  if (m.t === 'resign') finish({ w: 0, why: 'resign' });
  if (m.t === 'flag') finish({ w: canMate(M.me) ? 0 : null, why: 'time' });
  if (m.t === 'claim' && M.ch.turn() === M.me) finish({ w: canMate(foe(M.me)) ? 1 : null, why: 'time' });
}
// Setelah tersambung lagi: ambil langkah lawan yang terlewat, atau kirim balik punyaku kalau lebih baru
function merge(m) {
  const list = Array.isArray(m.moves) ? m.moves.filter(u => typeof u === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)).slice(0, 1200) : [], s = m.st || {};
  if (!M.on) { if (isHost) return; M.mode = 'net'; try { start({ seed: s.seed >>> 0, me: s.white === true ? 'w' : 'b', min: MINS.includes(s.min) ? s.min : 5, moves: list }); } catch { roomError('Papan temanmu tidak cocok dengan versi ini. Muat ulang halaman kalian berdua.'); return; } if (Array.isArray(m.left)) M.left = [clamp(+m.left[1] || 0, 0, M.min * 60000), clamp(+m.left[0] || 0, 0, M.min * 60000)]; M.at = Date.now(); draw(); }
  else if (M.mode === 'net' && (s.seed >>> 0) === M.seed) {
    const mine = M.uci.length;
    if (list.length === mine + 1 && M.ch.turn() !== M.me && M.uci.every((u, k) => u === list[k]) && !M.over) { const u = list[mine]; play({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }, 1, { left: Array.isArray(m.left) ? m.left[0] : null }); }
    else if (mine > list.length || (M.over && !m.over)) Net.send(sync());
  } else if (M.mode === 'net' && !isHost) { start({ seed: s.seed >>> 0, me: s.white === true ? 'w' : 'b', min: MINS.includes(s.min) ? s.min : 5, moves: list }); }
  if (m.over && !M.over && typeof m.over.why === 'string' && REASON[m.over.why]) finish({ w: m.over.w === 0 ? 1 : m.over.w === 1 ? 0 : null, why: m.over.why });
}
function hostStart() {
  const c = nextSide || (save.side === 'acak' ? pickOf(['w', 'b']) : save.side), seed = Math.floor(Math.random() * 2 ** 31); nextSide = foe(c); M.mode = 'net';
  Net.send({ t: 'start', seed, white: c === 'b', min: save.min }); start({ seed, me: c, min: save.min });
}
function rematch() { if (isHost) hostStart(); }

// ---------- menu ----------
function showMenu(id) {
  $('#menu').hidden = !id; if (!id) return; $('#play').hidden = $('#arena').hidden = true; $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; }); $('#menu').dataset.at = id;
  $$('.name').forEach(i => { i.value = save.name; }); $$('.ava').forEach(e => { e.innerHTML = Icons.face(save.face); });
  if (id === 'friend') Card.drawRecords(); if (id === 'look') drawLook(); if (id === 'bot') save.many > 2 ? Brain.start() : Engine.start().catch(() => {}); // unduh engine lebih awal
}
const kabur = () => { if (M.mode === 'net' && M.on && !M.over && typeof Sosial !== 'undefined') Sosial.kabur(opp.uid); };
function leave() {
  kabur();
  if (M.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 150); }
  clearTimeout(ending); Engine.cancel('bot'); Sfx.hush(); Kucing.off(); M.on = false; M.mode = ''; M.over = null; M.pre = []; M.hint = null; nextSide = ''; closePromo(null); closeTalk(); calmResign(); live(); Ejek.hide(); Board.reset(); $('#over').hidden = $('#boom').hidden = true; if (Hook.turn) Hook.turn(); Sfx.scene(1); showMenu('home');
}
$$('[data-go]').forEach(b => { b.onclick = () => { if (b.id === 'leaveroom') { Many.closeRoom(); Net.close(); } showMenu(b.dataset.go); }; });
document.addEventListener('click', e => { if (e.target.closest('button,a')) { Sfx.unlock(); Sfx.click(); } }, true);
$$('.name').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; store(); }; });
function drawSound() { Sfx.volumes(save.mus, save.sfx, save.mute); setText('#mute span', save.mute ? 'Nyalakan suara' : 'Matikan semua suara'); $('#snd').classList.toggle('off', save.mute); $('#snd').setAttribute('aria-pressed', save.mute); $('#snd3').classList.toggle('off', save.mute); for (const k of ['mus', 'sfx']) $('#v' + k).value = save[k] * 100; }
$('#mute').onclick = $('#snd').onclick = () => { save.mute = !save.mute; store(); drawSound(); };
for (const k of ['mus', 'sfx']) { $('#v' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; drawSound(); }; $('#v' + k).onchange = () => { store(); if (k === 'sfx') Sfx.take(); }; }
$('#look').onclick = () => { $('#over').hidden = true; draw(); Many.draw(); }; $('#back').onclick = () => { $('#over').hidden = false; draw(); }; $('#tomenu').onclick = () => Many.on ? Many.leave() : leave();
$('#quit').onclick = () => { if (M.over || !M.uci.length || confirm('Keluar dari pertandingan? Kamu dianggap kabur.')) leave(); };
$('#again').onclick = () => { if (Many.on) { Many.again(); return; } if (M.mode === 'bot') { newBot(foe(M.me)); return; } iWant = true; Net.send({ t: 'again' }); drawAgain(); if (theyWant) rematch(); };
function newBot(me = save.side === 'acak' ? pickOf(['w', 'b']) : save.side) { const L = Engine.LEVELS[level]; opp = { name: L.name, face: L.face, id: '' }; M.mode = 'bot'; start({ seed: Math.floor(Math.random() * 2 ** 31), me, min: save.min }); }
Object.entries(Engine.LEVELS).forEach(([k, L], n) => {
  const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `<i class="pic">${Icons.face(L.face)}</i><span>${L.label}<small>${L.note}</small></span><svg class="bars" viewBox="0 0 34 26" aria-hidden="true">${[0, 1, 2, 3].map(i => `<rect x="${i * 9 + 1}" y="${18 - i * 5.500}" width="6" height="${7 + i * 5.500}" rx="1.500" class="${i <= n ? 'on' : ''}"/>`).join('')}</svg>`;
  b.onclick = () => { level = k; save.many > 2 ? Many.bot(k) : newBot(); }; $('#levels').append(b);
});
function drawRules() {
  $$('.rules:not(#fill)').forEach(box => {
    box.textContent = ''; const group = (icon, title, opts, now, set) => {
      const f = document.createElement('div'), l = document.createElement('span'), seg = document.createElement('div'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', title); l.innerHTML = Icons.svg(icon, 22); l.append(title); seg.className = 'seg'; f.append(l, seg);
      opts.forEach(([v, t, label]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (label) b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', v === now); b.onclick = () => { set(v); store(); drawRules(); }; seg.append(b); }); box.append(f);
    };
    group('users', 'Pemain', [[2, '2', 'Dua pemain'], [3, '3', 'Tiga pemain'], [4, '4', 'Empat pemain']], save.many, v => { save.many = v; if (v > 2) Brain.start(); });
    group('clock', 'Menit', MINS.map(t => [t, t || '∞', t ? t + ' menit' : 'Tanpa batas waktu']), save.min, v => { save.min = v; }); if (save.many === 2) group('side', 'Bidakmu', [['w', 'Putih'], ['acak', 'Acak'], ['b', 'Hitam']], save.side, v => { save.side = v; });
  });
}
function drawTheme() { document.documentElement.dataset.theme = save.theme; }
function drawLook() {
  const a = $('#faces'), t = $('#themes'); a.textContent = t.textContent = '';
  AVATARS.forEach(s => { const b = document.createElement('button'); b.innerHTML = Icons.face(s.id); b.setAttribute('aria-label', s.name); b.setAttribute('aria-pressed', s.id === save.face); b.onclick = () => { save.face = s.id; store(); showMenu('look'); }; a.append(b); });
  THEMES.forEach(([id, name]) => { const b = document.createElement('button'), i = document.createElement('i'); i.dataset.theme = id; b.append(i, name); b.setAttribute('aria-pressed', id === save.theme); b.onclick = () => { save.theme = id; store(); drawTheme(); drawLook(); }; t.append(b); });
}

// ---------- room online ----------
let link = '';
function roomError(t) { showMenu('room'); $('#roomready').hidden = $('#lobby').hidden = true; setText('#roomtitle', 'Belum tersambung'); setText('#roommsg', t); }
const netCb = {
  onReady(code) { link = location.origin + location.pathname + '?room=' + code; setText('#roomtitle', 'Room siap'); setText('#roomcode', code); if (typeof Sosial !== 'undefined') Sosial.room(code); $('#roomready').hidden = false; setText('#roommsg', location.protocol === 'file:' ? 'Link undangan baru berfungsi setelah game di-deploy. Untuk sekarang, pakai ID room.' : 'Menunggu temanmu masuk. Biarkan halaman ini terbuka.'); },
  onConnect() { if (!M.on) setText('#roommsg', 'Tersambung! Memulai…'); Net.send({ t: 'hello', name: save.name, face: save.face, id: save.id, akun: typeof Akun !== 'undefined' && Akun.uid || '' }); },
  onWait() { setText('#roommsg', 'Temanmu belum membuka halaman room. Mencoba lagi…'); }, onMsg, onError(t) { if (!M.on) roomError(t); },
};
function joinRoom(code) { code = Net.cleanCode(code); isHost = false; if (code.length !== 5) { roomError('ID room terdiri dari 5 huruf/angka. Cek lagi ID dari temanmu.'); return; } if ('34'.includes(code[0])) { Many.join(code); return; } showMenu('room'); $('#lobby').hidden = true; $('#roomready').hidden = true; setText('#roomtitle', 'Masuk ke ' + code); setText('#roommsg', 'Menghubungi temanmu…'); Net.join(code, save.id, netCb); }
$('#create').onclick = () => { if (save.many > 2) { Many.host(); return; } $('#lobby').hidden = true; isHost = true; nextSide = ''; showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Menyiapkan room'); setText('#roommsg', 'Sebentar…'); Net.host(netCb); };
$('#joinform').onsubmit = e => { e.preventDefault(); joinRoom($('#code').value); };
async function copyLink() { try { await navigator.clipboard.writeText(link); setText('#roommsg', 'Link tersalin. Tempel ke chat temanmu.'); } catch { setText('#roommsg', 'Salin manual: ' + link); } }
$('#copy').onclick = copyLink;
$('#share').onclick = async () => { if (!navigator.share) return copyLink(); try { await navigator.share({ title: 'Catur Nyolot', text: `${save.name} menantangmu main Catur Nyolot. Berani?`, url: link }); } catch { /* batal */ } };
const invited = Net.cleanCode(new URLSearchParams(location.search).get('room'));
$('#accept').onclick = () => { history.replaceState(null, '', location.pathname); joinRoom(invited); };
addEventListener('pagehide', () => { kabur(); if (M.mode === 'net') Net.send({ t: 'bye' }); });

// ---------- mulai ----------
drawTheme(); drawRules(); drawSound(); Sfx.preload(); Sfx.music('mus_warkop'); $$('[data-man]').forEach(e => { const [c, t, m] = e.dataset.man; e.style.backgroundImage = `url("${Pieces.uri(c, t, m || 'n')}")`; });
showMenu(invited.length === 5 ? 'invite' : 'home');
