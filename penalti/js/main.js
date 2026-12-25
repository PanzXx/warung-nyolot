// Pengatur pertandingan, tombol, menu, dan room online. Indeks 0 = aku, 1 = lawan.
// Kedua pemain memilih diam-diam pada waktu yang sama, lalu Rules.solve menghitung hasil yang sama di kedua HP.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KICKS = [3, 5, 7], SECS = [8, 15, 30], PLACES = [['siang', 'Siang'], ['sore', 'Sore'], ['malam', 'Malam']], CELES = ['Joget', 'Dab', 'Ngakak', 'Nangis', 'Heli', 'Dadah'];
const EMOS = [['😂', 2], ['🤡', 0], ['🥱', -1], ['😭', 3], ['👋', 5], ['💀', -1], ['🕺', 1], ['🚁', 4]]; // angka = gerakan karakter
const SAYS = ['Nendang aja lama banget', 'Aku tau kamu mau ke mana', 'Kakimu gemeteran tuh', 'Awas kaca tetangga!', 'Itu gawang, bukan langit', 'Gampang banget', 'Hoki doang itu', 'Itu sengaja kok', 'Licin nih lapangannya', 'Ampun bang 🙏', 'Bisa main gak lu, {b}?', 'Kacung lu, {b}!', '{b} bot', 'Kroco minggir', 'Sa tampung ko, {b}', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'];
const BOT_SAYS = { glad: [5, 1, 2, 10, 11, 14, 18], sad: [6, 7, 8, 17], idle: [0, 1, 2, 3, 13, 16, 21] };
const { clamp } = Rules, pickOf = a => a[Math.floor(Math.random() * a.length)], num = (v, a, b, d = 0) => Number.isFinite(+v) ? clamp(+v, a, b) : d;
const Hook = {}; // titik sambung untuk fitur tambahan

// ---------- simpanan ----------
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), skin: 'kasual', mute: false, mus: .5, sfx: .9, N: 5, sec: 15, odd: true, place: 'sore', gfx: 'bagus', gfxFix: false, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), rec: {} };
try {
  const d = JSON.parse(localStorage.getItem('penalti-nyolot') || '{}'), other = ['catur-nyolot', 'tembus-tembok'].map(k => JSON.parse(localStorage.getItem(k) || '{}').name).find(n => typeof n === 'string' && n.trim()); // nama dari game lain dipakai sebagai awal
  const n = typeof d.name === 'string' ? d.name : other; if (typeof n === 'string' && n.trim()) save.name = n.slice(0, 14);
  if (SKINS.some(s => s.id === d.skin)) save.skin = d.skin; save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = clamp(d[k], 0, 1);
  if (KICKS.includes(d.N)) save.N = d.N; if (SECS.includes(d.sec)) save.sec = d.sec; if (typeof d.odd === 'boolean') save.odd = d.odd; if (PLACES.some(p => p[0] === d.place)) save.place = d.place; if (['bagus', 'hemat'].includes(d.gfx)) save.gfx = d.gfx; save.gfxFix = !!d.gfxFix;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id;
  if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function store() { try { localStorage.setItem('penalti-nyolot', JSON.stringify(save)); } catch { /* abaikan */ } }

// ---------- pertandingan ----------
const fresh = () => ({ x: 0, y: 1.1, set: false, lock: null });
const M = { on: false, mode: '', phase: '', n: 0, res: [[], []], act: [null, null], over: null, my: fresh(), its: fresh(), used: [{}, {}], fx: {}, cele: 0, t: 0, ball: 'bola', mak: null, mood: [0, 0] };
let opp = { name: 'Lawan', skin: 'bapak', id: '' }, level = 'normal', isHost = false, iWant = false, theyWant = false, nextFirst = null, inbox = [], ending = 0, sayCd = 0, needle = 0, lastBeep = 0, nagged = false, aimAt = 0, aimSent = '', wob = 0, trail = [];
const nameOf = i => i ? opp.name : save.name, kicker = () => (M.n + M.first) % 2, role = i => kicker() === i ? 'kick' : 'keep', toOpp = m => { if (M.mode === 'net') Net.send(m); }, goals = i => M.res[i].filter(Boolean).length;

function start({ seed, first, N, sec, odd, place, log = [], used }) {
  clearTimeout(ending); Sfx.hush(); Shot.stop(); Bot.stop(); inbox = []; iWant = theyWant = false;
  Object.assign(M, { on: true, gone: false, seed, first, N, sec, odd, place, n: 0, res: [[], []], log: [], over: null, phase: '', act: [null, null], used: used || [{}, {}], st: [0, 1].map(() => ({ goal: 0, save: 0, over: 0, wide: 0, post: 0, emak: 0, lie: 0, fooled: 0, face: 0 })) });
  showMenu(null); $('#over').hidden = true; $('#play').hidden = false; Taunt.quiet(); closeTalk(); View.setTheme(place); View.guest(null); View.setSkin(0, save.skin, true); View.setSkin(1, opp.skin, true); Sfx.scene(.55);
  for (const [k, d] of log) { M.log.push([k, d]); score(Rules.solve(k, d, Rules.ballFor(seed, M.n >> 1, odd), seed, M.n, odd ? undefined : null), null); M.n++; } // menyusul pertandingan yang sudah jalan
  drawNames(); const w = Rules.winner(M.res, N); if (w != null) finish({ w, why: 'score' }); else { Sfx.whistle(); turn(); }
}
function turn() {
  const me = role(0) === 'kick', round = M.n >> 1; M.ball = Rules.ballFor(M.seed, round, M.odd); M.mak = M.odd ? Rules.emak(M.seed, M.n) : null; M.mood = [0, 1].map(i => ({ panik: 3, sombong: 4 }[lookOf(i)] || 0));
  Object.assign(M, { phase: 'pick', t: 0, at: performance.now(), my: fresh(), its: fresh(), vow: [null, null], fx: {}, act: [null, null] }); needle = Math.random(); trail = []; lastBeep = 0; nagged = false; aimSent = ''; wob = 0;
  Shot.turn(kicker()); View.setBall(M.ball); for (const i of [0, 1]) { View.revive(i); View.char(i).big = 1 + Math.min(7, goals(1 - i)) * .12; View.char(i).bump(bumpOf(i)); } // kepala membesar tiap kebobolan
  const b = Rules.BALLS[M.ball]; if (round === M.N) Sfx.meme('dundun', .8); Taunt.banner(me ? 'KAMU NENDANG' : 'KAMU JAGA GAWANG', { sec: 1.9, top: true, small: M.n === 0 ? Card.record() : round >= M.N ? 'Sudden death! Meleset = tamat' : M.mak ? 'Awas, ada Emak nyebrang!' : M.ball === 'bola' ? '' : `${b.name}! ${b.note}` });
  closeTalk(); drawTurn(); drawScore(); if (M.n % 2 === 0 && M.n) Sfx.whistle();
  if (M.mode === 'bot') Bot.begin(level, { role: role(1), sec: M.sec, mak: M.mak, hist: M.log.filter((_, k) => (k + M.first) % 2 === 0).map(l => l[0].x), seen: () => M.my.lock || (M.my.set ? M.my : null), locked: () => !!M.my.lock, can: k => !M.used[1][k], send: m => fromFoe({ ...m, n: M.n }) });
  if (Hook.turn) Hook.turn(); const mail = inbox; inbox = []; mail.forEach(fromFoe);
}
// Posisi jarum yang sedang TERLIHAT saat tombol ditekan. Gambar baru muncul di layar sekitar satu gambar setelah dihitung, jadi dicari dari catatan beberapa gambar terakhir
function seen(stamp) { const now = performance.now(), t = now - stamp >= 0 && now - stamp < 400 ? stamp - 20 : now; for (let k = trail.length - 1; k >= 0; k--) if (trail[k][0] <= t) return trail[k][1]; return trail.length ? trail[0][1] : power(); }
const showNeedle = p => { $('#needle').style.transform = `translateX(${(p * 100).toFixed(2)}%)`; }; // hanya transform, supaya panel tidak digambar ulang
// Pilihanku dikunci. stamp = waktu tombol ditekan (kosong kalau waktunya habis)
function lock(stamp) {
  if (M.phase !== 'pick' || M.my.lock) return; const p = aimPoint(); M.my.lock = role(0) === 'kick' ? { x: p.x, y: p.y, p: seen(stamp), lem: !!M.fx.lem } : { x: p.x, y: p.y };
  if (M.my.lock.p != null) showNeedle(M.my.lock.p); toOpp({ t: 'lock', n: M.n, ...M.my.lock }); Sfx.low(); drawTurn(); drawScore(); ready();
}
const power = () => { const u = needle % 1; return u < .5 ? u * 2 : 2 - u * 2; };
const aimPoint = () => { const m = M.my, k = M.fx.dizzy ? 1 : 0; return { x: clamp(m.x + Math.sin(wob * 3.1) * .95 * k, -2.85, 2.85), y: clamp(m.y + Math.cos(wob * 2.3) * .4 * k, .2, 2.15) }; };
function ready() { if (M.phase !== 'pick' || !M.my.lock || !M.its.lock) return; M.phase = 'go'; drawTurn(); const n = M.n; setTimeout(() => { if (M.on && M.phase === 'go' && M.n === n) shoot(); }, 260); }
function shoot() {
  const w = kicker(), k = w ? M.its.lock : M.my.lock, d = w ? M.my.lock : M.its.lock, o = Rules.solve(k, d, M.ball, M.seed, M.n, M.mak); M.phase = 'shot'; M.log.push([k, d]); M.cele = Taunt.hash(M.seed + 5, M.n) % 6; M.star = o.type === 'goal' ? w : 1 - w; Bot.stop(); Taunt.quiet(); drawTurn(); Sfx.whistle();
  Shot.begin(o, { style: Taunt.hash(M.seed + 9, M.n) % 4, cele: M.cele, on: e => {
    if (!M.on) return;
    if (e === 'hit') { score(o, M.vow[w]); drawScore(); M.insult = Taunt.line(o, M.vow[w], M.seed, nameOf(1 - M.star)); Ejek.show(M.insult, { bad: M.star === 1, at: M.star ? 'bawah' : 'atas', who: nameOf(M.star) + ':', face: smug(M.star), delay: 750, ...(M.star ? {} : { sec: 2.2 }) }); Sfx.meme(Taunt.gag(o, M.vow[w], M.seed), .8, .55); if (M.mode === 'bot' && Math.random() < .4) setTimeout(() => { if (M.on && M.phase === 'shot') say(1, pickOf(M.star ? BOT_SAYS.glad : BOT_SAYS.sad)); }, 2600); }
    if (e === 'cele') { Sfx.cele(M.cele); $('#cele').hidden = M.star !== 0; markCele(); }
    if (e === 'end') { Sfx.hush(); $('#cele').hidden = true; const v = Rules.winner(M.res, M.N); if (v != null) finish({ w: v, why: 'score' }); else { M.n++; turn(); } }
  } });
}
function score(o, vow) {
  const w = (o.n + M.first) % 2, a = M.st[w], b = M.st[1 - w], goal = o.type === 'goal'; M.res[w].push(goal);
  if (goal) a.goal++; else if (o.type === 'save') { b.save++; if (o.part === 'muka') b.face++; } else a[o.type]++; if (vow != null && goal && vow !== Rules.zone(o.x)) { a.lie++; b.fooled++; }
}
const REASON = { score: () => `Skor akhir ${goals(0)} – ${goals(1)}${M.res[0].length > M.N ? ' lewat sudden death' : ''}.`, left: () => `${opp.name} kabur dari lapangan.`, afk: w => w ? 'Kamu kelamaan menghilang.' : `${opp.name} menghilang terlalu lama.`, lost: () => 'Koneksi terputus terlalu lama, jadi pertandingan ini tidak dihitung.' };
function finish(end) {
  if (!M.on || M.over) return; M.over = end; M.phase = 'final'; M.cele = Taunt.hash(M.seed, 99) % 2 ? 0 : 1; Shot.stop(); Bot.stop(); drawTurn(); drawScore(); $('#cele').hidden = true; if (Hook.turn) Hook.turn(); const quick = end.why === 'lost';
  if (!quick) { M.insult = Taunt.pick('menang', M.seed, 0, nameOf(1 - end.w)); Ejek.show(M.insult, { sec: 4, bad: end.w === 1, at: end.w ? 'bawah' : '', who: nameOf(end.w) + ' menang!', face: smug(end.w), delay: 300 }); end.w ? Sfx.lose() : Sfx.win(); if (end.w === 0) Sfx.cheer(); if (end.why !== 'score') Sfx.meme('jago', .85, .3); }
  Card.count(end.w); if (!quick && typeof Sosial !== 'undefined') Sosial.hasil({ menang: end.w ? 0 : 1, lawan: M.mode, dari: Bot.LEVELS, level, uid: opp.uid }); clearTimeout(ending); ending = setTimeout(() => { if (M.over === end) showOver(); }, quick ? 0 : 4600);
}
const smug = i => Icons.face(i ? opp.skin : save.skin, 'sombong', 0);
function showOver() { const { w, why } = M.over; Ejek.hide(); Ejek.verdict($('#over h2'), why === 'lost' ? 'Terputus' : w ? 'Kamu kalah' : 'Kamu menang!', why !== 'lost' && w && M.insult); $('#over p').textContent = REASON[why](w); drawAgain(); closeTalk(); if (why === 'lost') Card.hide(); else Card.paint(); $('#over').hidden = false; }
function drawAgain() { const off = M.mode === 'net' && !Net.live; $('#again').disabled = off || iWant; setText('#again span', off ? 'Temanmu sudah pergi' : iWant ? 'Menunggu temanmu…' : theyWant ? 'Terima tanding ulang' : 'Tanding ulang'); }

// ---------- membidik ----------
const cv = $('#game');
function aimTo(x, y) { const m = M.my; if (M.phase !== 'pick' || m.lock) return; m.x = clamp(x, -2.85, 2.85); m.y = clamp(y, .2, 2.15); if (!m.set) { m.set = true; drawTurn(); } }
let held = false; const point = e => { const p = View.pick(e.clientX, e.clientY); aimTo(p.x, p.y); };
cv.onpointerdown = e => { closeTalk(); if (!$('#vow').hidden) { $('#vow').hidden = true; drawTurn(); } if (M.phase !== 'pick') return; held = true; try { cv.setPointerCapture(e.pointerId); } catch { /* abaikan */ } point(e); }; cv.onpointermove = e => { if (held) point(e); }; cv.onpointerup = cv.onpointercancel = () => { held = false; };
addEventListener('keydown', e => { if (e.key === 'Escape') closeTalk(); if (!M.on || M.phase !== 'pick' || e.target.matches('input,button')) return; const d = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key], f = role(0) === 'kick' ? 1 : -1; if (d) { aimTo(M.my.x + d[0] * f, M.my.y + d[1]); e.preventDefault(); } if (e.key === ' ' || e.key === 'Enter') { lock(e.timeStamp); e.preventDefault(); } });
// Bereaksi saat ditekan, bukan saat dilepas. onclick hanya untuk keyboard dan pembaca layar
$('#shoot').onpointerdown = e => { if (!e.button) lock(e.timeStamp); }; $('#shoot').onclick = e => lock(e.timeStamp);
// Titik bidik terkini dikirim paling sering 6 kali per detik
function sendAim() { const now = performance.now(), m = M.my; if (M.mode !== 'net' || !m.set || m.lock || now - aimAt < 160) return; const x = Math.round(m.x * 100) / 100, y = Math.round(m.y * 100) / 100, k = M.n + ':' + x + ':' + y; if (k === aimSent) return; aimSent = k; aimAt = now; Net.send({ t: 'aim', n: M.n, x, y }); }

// ---------- janji & jebakan ----------
// Kiri/kanan selalu menurut layar yang membaca: penendang dan kiper saling berhadapan
const sideOf = (s, viewer) => s === 0 ? 'tengah' : (s < 0) === (role(viewer) === 'kick') ? 'kiri' : 'kanan';
function vow(i, s) { if (M.phase !== 'pick' || M.vow[i] != null || ![-1, 0, 1].includes(s)) return; M.vow[i] = s; const side = sideOf(s, 0); Taunt.bubble(i, `${s < 0 === (role(0) === 'kick') && s ? '⬅️ ' : s ? '➡️ ' : ''}Aku ${role(i) === 'kick' ? 'nendang' : 'loncat'} ke ${side}${i && s ? 'mu' : ''}, sumpah`, { sec: 5 }); Sfx.say(i ? .92 : 1.06); if (!i) { toOpp({ t: 'vow', n: M.n, s }); drawTurn(); } }
function prank(i, k) {
  const P = Rules.PRANKS[k]; if (!P || M.phase !== 'pick' || M.used[i][k] || P.for !== role(i) || (i ? M.its : M.my).lock) return; M.used[i][k] = true;
  if (i) { if (k === 'pisang') M.fx.fast = true; if (k === 'pusing') M.fx.dizzy = true; } else { toOpp({ t: 'prank', n: M.n, k }); if (M.mode === 'bot') Bot.hurt(k); }
  if (k === 'lem') M.fx.lem = true; if (k === 'kentut') { View.smoke(4.5); Sfx.fart(); } else k === 'pisang' ? Sfx.boing() : k === 'lem' ? Sfx.splat() : Sfx.whoosh(); Taunt.banner(P.say.toUpperCase(), { sec: 1.7, top: true, bad: !!i, small: `${nameOf(i)} pakai ${P.name}` }); drawTurn();
}

// ---------- pesan dari lawan (bot dan teman memakai pesan yang sama) ----------
function fromFoe(m) {
  const n = m.n | 0; if (!M.on || M.over || n < M.n || n > M.n + 1) return; if (n > M.n || M.phase !== 'pick') { if (n > M.n && inbox.length < 60) inbox.push(m); return; }
  const it = M.its; if (m.t === 'vow') { vow(1, m.s); return; } if (m.t === 'prank') { prank(1, String(m.k)); return; } if (it.lock) return;
  if (m.t === 'aim') { it.x = num(m.x, -2.85, 2.85); it.y = num(m.y, .2, 2.15, 1.1); it.set = true; }
  if (m.t === 'lock') { it.x = num(m.x, -2.85, 2.85); it.y = num(m.y, .2, 2.15, 1.1); it.set = true; it.lock = role(1) === 'kick' ? { x: it.x, y: it.y, p: num(m.p, 0, 1, .5), lem: !!m.lem } : { x: it.x, y: it.y }; drawScore(); drawTurn(); ready(); }
}

// ---------- gambar antarmuka ----------
function setText(s, v) { const e = typeof s === 'string' ? $(s) : s; v = String(v); if (e.textContent !== v) e.textContent = v; }
// Muka mengikuti skor: panik kalau tertinggal dua gol (atau sekali meleset langsung tamat), sombong kalau unggul dua. Benjol bertambah tiap kena sial dan tiap dua kali kebobolan, hilang di pertandingan berikutnya
function lookOf(i) { if (M.over) return M.over.w === i ? 'sombong' : 'nangis'; const d = goals(i) - goals(1 - i); return d <= -2 || (M.n >> 1) >= M.N && d < 0 ? 'panik' : d >= 2 ? 'sombong' : 'biasa'; }
const bumpOf = i => { if (!M.st) return 0; const s = M.st[i]; return Math.min(3, s.face + s.post + s.wide + s.emak + Math.floor(goals(1 - i) / 2)); };
function drawNames() { for (const i of [0, 1]) { setText(`#bar${i} .nm`, nameOf(i)); const f = $(`#bar${i} .face`), id = i ? opp.skin : save.skin, look = lookOf(i), n = bumpOf(i), k = id + look + n; if (f.dataset.id !== k) { f.dataset.id = k; f.innerHTML = Icons.face(id, look, n); } } }
function drawScore() {
  drawNames();
  setText('#score', `${goals(0)} – ${goals(1)}`);
  for (const i of [0, 1]) { const l = M.res[i], from = Math.max(0, Math.max(M.res[0].length, M.res[1].length) - M.N); $(`#bar${i} .pips`).innerHTML = Array.from({ length: M.N }, (_, k) => { const v = l[from + k]; return `<i class="${v == null ? '' : v ? 'yes' : 'no'}"></i>`; }).join(''); const done = M.phase === 'pick' && !!(i ? M.its : M.my).lock; $('#bar' + i).classList.toggle('done', done); $('#bar' + i).classList.toggle('turn', !M.over && kicker() === i); }
}
function drawTurn() {
  const pick = M.phase === 'pick', go = M.phase === 'go', me = M.on && role(0) === 'kick', m = M.my; $('#ctl').hidden = !pick && !go; $('#clock').hidden = !pick; if (!pick) $('#vow').hidden = true; if (!pick && !go) { View.dock(0); return; }
  const [low, top] = Rules.SWEET, hit = !me || !m.lock ? '' : m.lock.p < low ? 'Kepelanan…' : m.lock.p > top ? 'Kekencengan!' : 'Pas banget!';
  setText('#tip', m.lock ? `${hit} ${M.its.lock ? hit ? '' : 'Siap!' : `Nunggu ${opp.name}…`}`.trim() : m.set ? (me ? 'Tekan pas jarumnya di hijau' : 'Kunci kalau sudah yakin') : me ? 'Ketuk gawang buat ngarahin' : 'Ketuk titik yang mau dijaga');
  $('#power').hidden = !me; $('#shoot').disabled = !!m.lock; setText('#shoot span', m.lock ? 'TERKUNCI' : me ? 'TENDANG!' : 'JAGA SINI!');
  const said = M.vow[0], P = $('#promise'); P.disabled = said != null || !!m.lock; P.classList.toggle('used', said != null); setText('#promise span', said == null ? 'Janji' : { kiri: 'Kiri', tengah: 'Tengah', kanan: 'Kanan' }[sideOf(said, 0)]); if (P.disabled) $('#vow').hidden = true; P.setAttribute('aria-expanded', !$('#vow').hidden);
  $$('#tricks button').forEach(b => { const k = b.dataset.k; b.hidden = Rules.PRANKS[k].for !== role(0); b.disabled = !!M.used[0][k] || !!m.lock; });
  View.dock(innerHeight > innerWidth ? innerHeight - $('#ctl').getBoundingClientRect().top : 4, $('#hud').getBoundingClientRect().bottom + 4); // di layar mendatar kontrolnya di pojok, jadi bola cukup muat di layar
}
function markCele() { $$('#cele button').forEach((b, k) => b.setAttribute('aria-pressed', k === M.cele)); }
function rings() {
  const pick = M.on && M.phase === 'pick', m = M.my, me = pick && role(0) === 'kick', show = pick && m.set && !(View.smoky && me), p = show ? (m.lock || aimPoint()) : null, B = Rules.BALLS[M.ball];
  View.ring('aim', p, .2); View.ring('dot', p, .06); const k = me ? B.wob ? [.12 + B.wob, .07 + B.wob] : null : [1.12 * B.reach * (M.fx.lem ? .58 : 1), .92 * B.reach * (M.fx.lem ? .58 : 1)]; View.ring('wide', k && p, k ? k[0] : 1, k ? k[1] : 1);
}
let last = performance.now();
function loop(now) {
  const dt = still() ? 0 : clamp((now - last) / 1000, 0, .05); last = now; requestAnimationFrame(loop);
  if (M.on && M.phase === 'pick' && !M.my.lock) { needle += dt * (M.fx.fast ? 1.2 : .6); wob += dt; if (role(0) === 'kick') { const p = power(); showNeedle(p); trail.push([now, p]); if (trail.length > 12) trail.shift(); } sendAim(); }
  rings(); if (Hook.frame) Hook.frame(); View.frame(M, dt);
  for (const i of [0, 1]) { const b = $('#bub' + i); if (b.hidden) continue; const p = View.headAt(i), w = b.offsetWidth / 2 + 8, top = $('#hud').getBoundingClientRect().bottom + b.offsetHeight + 8; b.style.transform = `translate(${clamp(p.ok ? p.x : innerWidth / 2, w, innerWidth - w)}px,${clamp(p.ok ? p.y : top, top, innerHeight - 120)}px) translate(-50%,-100%)`; }
}
let lastTick = performance.now();
const still = () => M.mode === 'bot' && document.documentElement.classList.contains('tegak'); // layar tegak: lawan bot ikut menunggu
function tick() {
  const now = performance.now(), gap = (now - lastTick) / 1000; lastTick = now; if (!M.on) return; if (still()) { M.at += gap * 1000; return; } sayCd -= gap; const net = M.mode === 'net', q = net ? Net.quiet() : 0; $('#lag').hidden = !(net && !M.over && (q > 5 || !Net.live)); if (M.over) return;
  if (document.hidden && Shot.on()) for (let g = Math.min(2, gap); g > 0 && Shot.on(); g -= .05) Shot.step(.05); // tab di belakang tetap maju supaya teman tidak menunggu
  if (net && q > 60) { finish(M.gone ? { w: 0, why: 'left' } : { w: null, why: 'lost' }); return; } if (M.phase !== 'pick') return;
  M.t = (now - M.at) / 1000; if (M.mode === 'bot') Bot.step(gap); if (M.phase !== 'pick') return; const left = Math.max(0, Math.ceil(M.sec - M.t)); setText('#clock', left); $('#clock').classList.toggle('low', left <= 5);
  if (!M.my.lock) { if (left <= 5 && left > 0 && left !== lastBeep) { lastBeep = left; Sfx.low(); } if (M.t >= M.sec) { lock(); return; } }
  if (!nagged && M.t > Math.max(6, M.sec * .62)) for (const i of [0, 1]) if (!nagged && !(i ? M.its : M.my).lock && (i ? M.my : M.its).lock) { nagged = true; Taunt.bubble(1 - i, Taunt.pick('mikir', M.seed, M.n), { sec: 3 }); Sfx.meme('ngorok'); }
  if (net && M.my.lock && !M.its.lock && M.t > M.sec + 40 && q < 6) { toOpp({ t: 'afk' }); finish({ w: 0, why: 'afk' }); }
}
setInterval(tick, 100);

// ---------- emote, selebrasi ----------
function say(i, k) { const e = k >= 100 && EMOS[k - 100], mm = Sfx.MEMES[k - 200], t = mm ? mm[1] : e ? e[0] : SAYS[k] && Taunt.fill(SAYS[k], nameOf(1 - i)); if (!t) return; Taunt.bubble(i, t, { emo: !!e, sec: 2.6 }); if (e && e[1] >= 0 && M.phase === 'pick') M.act[i] = { move: e[1], t: 0 }; if (mm) Sfx.meme(mm[0]); else if (Sfx.GAGS[SAYS[k]]) Sfx.meme(Sfx.GAGS[SAYS[k]]); else if (k === 100 || k === 103) Sfx.frog(.7); /* 😂 dan 😭 */ else k === 105 ? Sfx.boing() : k === 101 ? Sfx.fart() : Sfx.say(i ? .9 : 1.06); }
function closeTalk() { $('#talkbox').hidden = true; $('#talk').setAttribute('aria-expanded', 'false'); }
function talk(k) { closeTalk(); if (sayCd > 0) return; sayCd = k >= 200 ? 2.2 : .9; say(0, k); toOpp({ t: 'say', k }); if (M.mode === 'bot' && Math.random() < .4) setTimeout(() => { if (M.on && !M.over) say(1, Math.random() < .5 ? 100 + Math.floor(Math.random() * EMOS.length) : pickOf(BOT_SAYS.idle)); }, 1500); }
EMOS.forEach(([s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(100 + i); $('#emos').append(b); });
// Kalimat baru tampil paling atas, tapi nomornya tetap (nomor itu yang dikirim ke lawan)
[...SAYS.keys()].sort((a, b) => (b >= 10) - (a >= 10) || a - b).forEach(i => { const b = document.createElement('button'); b.dataset.k = i; b.onclick = () => talk(i); $('#says').append(b); });
Sfx.MEMES.forEach(([, s], i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => talk(200 + i); $('#snds').append(b); });
$$('#tabs button').forEach((b, i, all) => { b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#says').hidden = !!i; $('#snds').hidden = !i; }; });
function openTalk(o) { if (o) $$('#says button').forEach(b => setText(b, Taunt.fill(SAYS[b.dataset.k], nameOf(1)))); $('#talkbox').hidden = !o; $('#talk').setAttribute('aria-expanded', o); }
$('#talk').onclick = () => openTalk($('#talkbox').hidden);
function setCele(k) { if (!(k >= 0 && k < 6) || M.phase !== 'shot') return; M.cele = k; Shot.cele(k); if (!$('#cele').hidden || M.star === 1) Sfx.cele(k); markCele(); }
CELES.forEach((s, k) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => { if (M.star !== 0 || k === M.cele) return; setCele(k); toOpp({ t: 'cele', n: M.n, k }); }; $('#cele').append(b); });
[['Kiri', -1], ['Tengah', 0], ['Kanan', 1]].forEach(([s, v]) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => vow(0, v ? v * (role(0) === 'kick' ? 1 : -1) : 0); $('#vow').append(b); });
$('#promise').onclick = () => { $('#vow').hidden = !$('#vow').hidden; drawTurn(); };
Object.entries(Rules.PRANKS).forEach(([k, P]) => { const b = document.createElement('button'); b.dataset.k = k; b.className = 'mini'; b.innerHTML = Icons.svg(k, 24) + `<span>${P.short}</span>`; b.title = P.note; b.setAttribute('aria-label', `${P.name}. ${P.note}`); b.onclick = () => prank(0, k); $('#tricks').append(b); });

// ---------- pesan dari teman ----------
const rules = () => ({ seed: M.seed, first: M.first, N: M.N, sec: M.sec, odd: M.odd, place: M.place });
const sync = () => ({ t: 'sync', st: rules(), log: M.log, used: M.used, n: M.n, lock: M.phase === 'pick' ? M.my.lock : null });
const readRules = s => ({ seed: s.seed >>> 0, first: s.first ? 0 : 1, N: KICKS.includes(s.N) ? s.N : 5, sec: SECS.includes(s.sec) ? s.sec : 15, odd: s.odd !== false, place: PLACES.some(p => p[0] === s.place) ? s.place : 'siang' });
function onMsg(m) {
  if (m.t === 'full') { Net.close(); roomError('Room itu sudah penuh. Minta temanmu membuat room baru.'); return; }
  if (m.t === 'hello') { opp = { name: (typeof m.name === 'string' && m.name.trim() || 'Lawan').slice(0, 14), skin: skinById(m.skin).id, id: typeof m.id === 'string' && /^[a-z0-9]{8,16}$/.test(m.id) ? m.id : '', uid: String(m.akun || '') }; drawNames(); if (M.on && M.mode === 'net') { M.gone = false; if (View.char(1) && View.char(1).skinId !== opp.skin && !Shot.on()) View.setSkin(1, opp.skin); Net.send(sync()); } else if (isHost) hostStart(); return; }
  if (m.t === 'start' && !isHost && m.st && Number.isInteger(m.st.seed)) { M.mode = 'net'; start(readRules(m.st)); return; }
  if (m.t === 'sync' && m.st && Number.isInteger(m.st.seed)) { merge(m); return; }
  if (!M.on || M.mode !== 'net') return;
  if (m.t === 'say') { say(1, m.k | 0); return; } if (m.t === 'again') { theyWant = true; if (iWant) rematch(); else drawAgain(); return; }
  if (m.t === 'brb' && !M.over) { M.gone = true; return; }
  if (m.t === 'bye' || m.t === 'brb') { if (M.over) { Net.close(); drawAgain(); } else { finish({ w: 0, why: 'left' }); Net.close(); } return; }
  if (m.t === 'cele' && (m.n | 0) === M.n && M.star === 1) { setCele(m.k | 0); return; } if (m.t === 'afk' && !M.over && M.phase === 'pick' && !M.my.lock) { finish({ w: 1, why: 'afk' }); return; }
  if (['aim', 'vow', 'prank', 'lock'].includes(m.t)) fromFoe(m);
}
// Pilihan dalam catatan teman: [penendang, kiper]
const okPick = l => Array.isArray(l) && l[0] && l[1] ? [{ x: num(l[0].x, -2.85, 2.85), y: num(l[0].y, .2, 2.15, 1.1), p: num(l[0].p, 0, 1, .5), lem: !!l[0].lem }, { x: num(l[1].x, -2.85, 2.85), y: num(l[1].y, .2, 2.15, 1.1) }] : null;
function merge(m) { // setelah tersambung lagi: ambil pilihan lawan yang terlewat
  const st = readRules(m.st), log = (Array.isArray(m.log) ? m.log : []).slice(0, 200).map(okPick); if (log.includes(null)) return;
  if (!M.on || st.seed !== M.seed) { if (isHost && M.on) return; const u = Array.isArray(m.used) ? m.used : [], clean = o => Object.fromEntries(Object.keys(Rules.PRANKS).filter(k => o && o[k]).map(k => [k, true])); M.mode = 'net'; start({ ...st, log, used: [clean(u[1]), clean(u[0])] }); }
  if (M.mode !== 'net' || M.phase !== 'pick' || M.its.lock) return; const l = log[M.n], mine = l ? l[role(1) === 'kick' ? 0 : 1] : (m.n | 0) === M.n ? m.lock : null; if (mine) fromFoe({ t: 'lock', n: M.n, ...mine });
}
function hostStart() { const first = nextFirst ?? (Math.random() < .5 ? 0 : 1); nextFirst = 1 - first; M.mode = 'net'; const st = { seed: Math.floor(Math.random() * 2 ** 31), first, N: save.N, sec: save.sec, odd: save.odd, place: save.place }; Net.send({ t: 'start', st }); start(st); }
function rematch() { if (isHost) hostStart(); }

// ---------- menu ----------
function showMenu(id) {
  $('#menu').hidden = !id; if (!id) return; $('#play').hidden = true; $$('#menu section').forEach(s => { s.hidden = s.id !== 's-' + id; }); $('#menu').dataset.at = id;
  $$('.name').forEach(i => { i.value = save.name; }); $$('.ava').forEach(e => { e.innerHTML = Icons.face(save.skin); }); if (id === 'friend') Card.drawRecords(); if (id === 'look') drawLook(); menuScene();
}
let rival = 'bapak';
function menuScene() { if (M.on || !View.T) return; View.setTheme(save.place); View.setBall('bola'); View.guest(null); View.setSkin(0, save.skin); if (rival === save.skin) rival = pickOf(SKINS.filter(s => s.id !== save.skin)).id; View.setSkin(1, rival); View.char(0).big = View.char(1).big = 1; View.char(0).bump(0); View.char(1).bump(0); const s = $('#menu section:not([hidden]) .panel'); View.dock(innerHeight > innerWidth && s ? s.getBoundingClientRect().height * .5 : 0); }
addEventListener('resize', () => { if (M.on) drawTurn(); else menuScene(); });
const kabur = () => { if (M.mode === 'net' && M.on && !M.over && typeof Sosial !== 'undefined') Sosial.kabur(opp.uid); };
function leave() { kabur(); if (M.mode === 'net') { Net.send({ t: 'bye' }); setTimeout(Net.close, 150); } clearTimeout(ending); Sfx.hush(); Shot.stop(); Bot.stop(); M.on = false; M.mode = M.phase = ''; M.over = null; nextFirst = null; closeTalk(); Taunt.quiet(); $('#over').hidden = $('#cele').hidden = true; if (Hook.turn) Hook.turn(); Sfx.scene(1); showMenu('home'); }
$$('[data-go]').forEach(b => { b.onclick = () => { if (b.id === 'leaveroom') Net.close(); showMenu(b.dataset.go); }; });
document.addEventListener('click', e => { if (e.target.closest('button,a')) { Sfx.unlock(); Sfx.click(); } }, true);
$$('.name').forEach(i => { i.oninput = () => { save.name = i.value.trim().slice(0, 14) || 'Pemain'; store(); }; });
function drawSound() { Sfx.volumes(save.mus, save.sfx, save.mute); setText('#mute span', save.mute ? 'Nyalakan suara' : 'Matikan semua suara'); $('#snd').classList.toggle('off', save.mute); $('#snd').setAttribute('aria-pressed', save.mute); for (const k of ['mus', 'sfx']) $('#v' + k).value = save[k] * 100; }
$('#mute').onclick = $('#snd').onclick = () => { save.mute = !save.mute; store(); drawSound(); };
for (const k of ['mus', 'sfx']) { $('#v' + k).oninput = e => { save[k] = e.target.value / 100; save.mute = false; drawSound(); }; $('#v' + k).onchange = () => { store(); if (k === 'sfx') Sfx.kick(); }; }
$('#tomenu').onclick = leave; $('#quit').onclick = () => { if (M.over || !M.log.length || confirm('Keluar dari pertandingan? Kamu dianggap kabur.')) leave(); };
$('#again').onclick = () => { if (M.mode === 'bot') { newBot(1 - M.first); return; } iWant = true; Net.send({ t: 'again' }); drawAgain(); if (theyWant) rematch(); };
function newBot(first = 0) { const L = Bot.LEVELS[level]; opp = { name: L.name, skin: L.face, id: '' }; M.mode = 'bot'; start({ seed: Math.floor(Math.random() * 2 ** 31), first, N: save.N, sec: save.sec, odd: save.odd, place: save.place }); }
Object.entries(Bot.LEVELS).forEach(([k, L], n) => {
  const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `<i class="pic">${Icons.face(L.face)}</i><span>${L.label}<small>${L.note}</small></span><svg class="bars" viewBox="0 0 34 26" aria-hidden="true">${[0, 1, 2, 3].map(i => `<rect x="${i * 9 + 1}" y="${18 - i * 5.5}" width="6" height="${7 + i * 5.5}" rx="1.500" class="${i <= n ? 'on' : ''}"/>`).join('')}</svg>`;
  b.onclick = () => { level = k; newBot(); }; $('#levels').append(b);
});
function drawRules() {
  $$('.rules').forEach(box => {
    const pic = box.id === 'gfx'; box.textContent = ''; const group = (icon, title, opts, now, set) => { const f = document.createElement('div'), l = document.createElement('span'), seg = document.createElement('div'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', title); l.innerHTML = Icons.svg(icon, 22); l.append(title); seg.className = 'seg'; f.append(l, seg); opts.forEach(([v, t, label]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (label) b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', v === now); b.onclick = () => { set(v); store(); drawRules(); menuScene(); }; seg.append(b); }); box.append(f); };
    if (pic) { group('image', 'Gambar', [['hemat', 'Hemat'], ['bagus', 'Bagus']], save.gfx, v => { save.gfx = v; save.gfxFix = true; quality(); }); return; }
    group('ball', 'Tendangan', KICKS.map(t => [t, t, t + ' tendangan']), save.N, v => { save.N = v; }); group('clock', 'Waktu mikir', SECS.map(t => [t, t + 'd', t + ' detik']), save.sec, v => { save.sec = v; });
    group('dice', 'Serba aneh', [[true, 'Ya'], [false, 'Tidak']], save.odd, v => { save.odd = v; }); group('sun', 'Suasana', PLACES, save.place, v => { save.place = v; });
  });
}
// Kualitas gambar. Kalau ternyata berat dan pemain belum pernah memilih sendiri, pindah ke Hemat dengan sendirinya
function quality() { View.setQuality(save.gfx === 'bagus', save.gfxFix ? null : () => { save.gfx = 'hemat'; store(); quality(); drawRules(); if (M.on) Taunt.banner('GAMBAR DIGANTI KE HEMAT', { sec: 2.2, small: 'Biar lancar. Bisa diganti di Setelan' }); }); }
function drawLook() { const a = $('#faces'); a.textContent = ''; SKINS.forEach(s => { const b = document.createElement('button'); b.innerHTML = Icons.face(s.id); b.setAttribute('aria-label', s.name); b.setAttribute('aria-pressed', s.id === save.skin); b.onclick = () => { save.skin = s.id; store(); showMenu('look'); }; a.append(b); }); setText('#skinname', skinById(save.skin).name); }

// ---------- room online ----------
let link = '';
function roomError(t) { showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Belum tersambung'); setText('#roommsg', t); }
const netCb = {
  onReady(code) { link = location.origin + location.pathname + '?room=' + code; setText('#roomtitle', 'Room siap'); setText('#roomcode', code); if (typeof Sosial !== 'undefined') Sosial.room(code); $('#roomready').hidden = false; setText('#roommsg', location.protocol === 'file:' ? 'Link undangan baru berfungsi setelah game di-deploy. Untuk sekarang, pakai ID room.' : 'Menunggu temanmu masuk. Biarkan halaman ini terbuka.'); },
  onConnect() { if (!M.on) setText('#roommsg', 'Tersambung! Memulai…'); Net.send({ t: 'hello', name: save.name, skin: save.skin, id: save.id, akun: typeof Akun !== 'undefined' && Akun.uid || '' }); },
  onWait() { setText('#roommsg', 'Temanmu belum membuka halaman room. Mencoba lagi…'); }, onMsg, onError(t) { if (!M.on) roomError(t); },
};
function joinRoom(code) { code = Net.cleanCode(code); isHost = false; if (code.length !== 5) { roomError('ID room terdiri dari 5 huruf/angka. Cek lagi ID dari temanmu.'); return; } showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Masuk ke ' + code); setText('#roommsg', 'Menghubungi temanmu…'); Net.join(code, save.id, netCb); }
$('#create').onclick = () => { isHost = true; nextFirst = null; showMenu('room'); $('#roomready').hidden = true; setText('#roomtitle', 'Menyiapkan room'); setText('#roommsg', 'Sebentar…'); Net.host(netCb); };
$('#joinform').onsubmit = e => { e.preventDefault(); joinRoom($('#code').value); };
async function copyLink() { try { await navigator.clipboard.writeText(link); setText('#roommsg', 'Link tersalin. Tempel ke chat temanmu.'); } catch { setText('#roommsg', 'Salin manual: ' + link); } }
$('#copy').onclick = copyLink;
$('#share').onclick = async () => { if (!navigator.share) return copyLink(); try { await navigator.share({ title: 'Penalti Nyolot', text: `${save.name} menantangmu adu penalti. Berani?`, url: link }); } catch { /* batal */ } };
const invited = Net.cleanCode(new URLSearchParams(location.search).get('room'));
$('#accept').onclick = () => { history.replaceState(null, '', location.pathname); joinRoom(invited); };
// Tamu yang me-refresh halaman masih bisa balik lewat kode yang sama, jadi pamitnya 'brb'. Room milik pembuatnya ikut hilang, jadi langsung 'bye'
addEventListener('pagehide', () => { kabur(); if (M.mode === 'net') Net.send({ t: isHost ? 'bye' : 'brb' }); });

// ---------- mulai ----------
(async () => {
  drawRules(); drawSound(); Sfx.preload(); Sfx.music('mus_lapangan'); showMenu(invited.length === 5 ? 'invite' : 'home');
  try { const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); View.init(THREE, cv); }
  catch (e) { console.error(e); const f = $('#fatal'); f.hidden = false; f.textContent = 'Gambar 3D gagal dimuat. Cek internet lalu muat ulang halaman, atau coba browser lain (Chrome terbaru).'; return; }
  quality(); menuScene(); requestAnimationFrame(t => { last = t; loop(t); });
})();
