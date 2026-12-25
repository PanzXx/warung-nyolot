// Pengatur pertandingan 3 dan 4 pemain: giliran, jam, pre-move, bot, room, dan hasil akhir. Mode 2 pemain tetap di main.js.
// Semua kejadian masuk satu catatan (G.log). Saat online hanya pembuat room yang boleh menambah catatan; tamu mengirim permintaan.
const Many = (() => {
  const G = { on: false, mode: '', n: 4, me: 0, s: null, log: [], seats: [], min: 5, left: [], at: 0, pre: [], lasts: [], stat: [], off: [], hint: null, over: false, seed: 1 };
  const BOTS = [['Udin Warkop', 'bapak'], ['Bang Jago', 'jelajah'], ['Mbah Catur', 'ninja'], ['Pak Hansip', 'hansip'], ['Neng Skak', 'kasual'], ['Om Badut', 'badut'], ['Malaikat Skak', 'pocong']];
  const MAN = ['', 'pion', 'kuda', 'gajah', 'benteng', 'menteri', 'raja', 'menteri KW'], KEY = ['', 'p', 'n', 'b', 'r', 'q', 'k', 'p'], WHY = { last: 'Tinggal satu yang bertahan.', mat: 'Sisa bidaknya tidak cukup untuk skakmat.', fifty: 'Kelamaan muter-muter tanpa makan.', rep: 'Posisi yang sama terulang tiga kali.', lost: 'Koneksi ke pembuat room terputus, jadi pertandingan ini tidak dihitung.' };
  let timer = 0, ending = 0, beep = 0, slow = -1, sure = 0, again = null, legalAt = -1, legalList = [], room = null, fill = 'normal';
  // hist[k] = papan setelah k langkah, untuk melihat riwayat. peek = k yang sedang dilihat, null = sekarang
  let hist = [], peek = null; const keep = move => { hist.push({ b: G.s.b.slice(), st: [...G.s.st], move }); };
  const card = i => $(`#arena [data-seat="${i}"]`), nameOf = i => G.seats[i].name, call = i => i === G.me ? 'Kamu' : nameOf(i), key = i => Stage.colorOf(i), hash = k => Taunt.hash(G.seed, k);
  const myTurn = () => G.on && !G.over && G.s.turn === G.me && !G.s.st[G.me], boss = () => G.mode === 'bot' || G.mode === 'host';
  const ticking = () => G.on && !G.over && G.min > 0 && G.s.ply >= G.n, leftNow = i => G.left[i] - (ticking() && G.s.turn === i && !G.s.st[i] ? Date.now() - G.at : 0);

  function start({ n, me, seats, min, seed, log = [], left = null }) {
    clearTimeout(timer); clearTimeout(ending); Sfx.hush(); Kucing.off(); Object.assign(G, { on: true, n, me, seats, min, seed, s: Arena.create(n), log: [], left: left || Array(n).fill(min * 60000), at: Date.now(), pre: [], lasts: [], off: [], hint: null, over: false, stat: Array.from({ length: n }, () => ({ take: 0, lost: 0, mate: 0, fork: 0, lostQ: 0, quit: '' })) });
    beep = 0; slow = legalAt = -1; calm(); showMenu(null); $('#over').hidden = $('#play').hidden = true; $('#arena').hidden = false; $('#arena').dataset.n = n; Taunt.at('#rframe'); $('#arena .side').append($('#talkbox')); closeTalk(); $('#boom').hidden = true; Ejek.hide();
    peek = null; hist = []; $('#rframe').classList.remove('dulu'); keep(null); Stage.setup(n, me); for (const a of log) { const ev = Arena.act(G.s, a); if (!ev) break; G.log.push(a); ev.forEach(note); if (ev[0].e === 'move') keep(ev[0]); if (ev[0].e === 'move') G.lasts = [...G.lasts.filter(l => l.p !== ev[0].p), { a: ev[0].from, z: ev[0].to, p: ev[0].p }]; }
    cards(); delete $('#feed').dataset.live; $('#feed').innerHTML = '<p>Poin terbanyak yang menang</p>'; draw(); Sfx.scene(.45); if (G.s.over) { finish(G.s.over); return; }
    if (!log.length) { Sfx.go(); Taunt.banner(me ? `KAMU ${Stage.HUE[key(me)].toUpperCase()}` : 'KAMU PUTIH, JALAN DULU', { sec: 2, info: true, small: `${n} orang, semua lawan semua` }); } drive();
  }
  // Catat kejadian untuk gelar di akhir
  function note(x) { const t = G.stat; if (x.e === 'take') { t[x.p].take += x.pts; if (!x.dead) t[x.who].lost += x.pts; if (x.t === 5 && !x.dead && !t[x.who].lostQ) t[x.who].lostQ = G.s.ply; } if (x.e === 'mate' && x.by >= 0 || x.e === 'king') t[x.by].mate++; if (x.e === 'check' && x.pts) t[x.p].fork++; if (x.e === 'quit') t[x.p].quit = x.why; }

  // Jalankan satu tindakan di layar ini. left = sisa waktu dari pemain lain
  function run(a, { left = null, instant = false } = {}) {
    const s = G.s, p = s.turn, on = ticking(), was = s.st[p], ev = Arena.act(s, a); if (!ev) return null; if (ev[0].e === 'move') keep(ev[0]); if (s.turn === G.me && !s.st[G.me] || s.over) live(ev[0].e === 'move'); const now = Date.now(), move = ev.find(x => x.e === 'move');
    if (on && !was && (move || s.turn !== p || s.st[p])) G.left[p] = Math.max(0, G.left[p] - (now - G.at)); if (Array.isArray(left)) G.left = G.left.map((v, i) => i === G.me || !Number.isFinite(left[i]) ? v : clamp(left[i], 0, G.min * 60000)); else if (Number.isFinite(left)) G.left[p] = clamp(left, 0, G.left[p] + 3000);
    if (move || s.turn !== p) { G.at = now; beep = 0; } G.log.push(a); G.hint = null; ev.forEach(note);
    if (move) { G.lasts = [...(move.p === G.me ? [] : G.lasts.filter(l => l.p !== move.p)), { a: move.from, z: move.to, p: move.p }]; }
    if (s.st[G.me]) G.pre = []; else if (move && move.p !== G.me && G.pre.length && myTurn() && !legal().some(m => same(m, G.pre[0]))) G.pre = [];
    draw({ move, fx: ev.some(x => x.e === 'take'), instant }); react(ev, move); if (s.over) finish(s.over); else { if (move) cat(); drive(); } return ev;
  }
  // Kucing iseng, petaknya sama di semua layar
  function cat() { const k = Kucing.due(G.seed, G.s.ply, 13 * G.n); if (k >= 0) Kucing.visit($('#ring'), Stage.spot(k % Stage.size), { sec: G.min === 1 ? 3.5 : 7, k: k >>> 6 }); }
  // Tindakan yang berasal dari layar ini: milikku sendiri, atau milik bot kalau aku pengaturnya
  function commit(a, opt) { const n = G.log.length; if (!run(a, opt)) return false; if (G.mode === 'host') tell(n); else if (G.mode === 'guest') Net.send({ t: 'do', n, a, left: Math.round(G.left[G.me]) }); return true; }
  const tell = n => Hub.all({ t: 'act', n, a: G.log[n], left: G.left.map(Math.round) });
  function drive() {
    clearTimeout(timer); if (G.over) return; const s = G.s, p = s.turn, at = G.log.length, fresh = () => G.on && !G.over && G.s === s && G.log.length === at; if (Hook.turn) Hook.turn();
    if (p === G.me && !s.st[p]) { if (G.pre.length) { const [a, z] = G.pre.shift(); if (legal().some(m => same(m, [a, z]))) { G.stat[p].pre = (G.stat[p].pre || 0) + 1; commit(a + '-' + z); return; } G.pre = []; draw(); } if (at) Sfx.tick(); return; }
    if (!boss()) return; const any = () => { const l = Arena.legal(s), m = l[Math.floor(Math.random() * l.length)]; return (m & 255) + '-' + (m >> 8 & 255); };
    if (s.st[p]) { timer = setTimeout(() => { if (fresh()) commit(any()); }, 500); return; } // raja yang ditinggal pemiliknya jalan sembarangan
    if (!G.seats[p].bot) return; const human = G.seats.some((x, i) => !x.bot && !s.st[i]), t0 = Date.now(), left = G.min ? Math.max(100, leftNow(p)) : 1e9, L = G.seats[p].bot;
    Brain.ask(s, L, Math.min(Brain.LEVELS[L].ms, left / 25)).then(m => { if (!fresh()) return; const wait = Math.max(60, Math.min(human ? (s.ply < G.n * 2 ? 420 : 550 + Math.random() * 850) : 160, left / 20) - (Date.now() - t0)); timer = setTimeout(() => { if (fresh() && !(m && commit(m.join('-')))) commit(any()); if (G.on && !G.over && human && Math.random() < .03) say(p, Math.random() < .5 ? 100 + Math.floor(Math.random() * EMOS.length) : pickOf([0, 1, 2, 4, 10, 13, 14, 16, 18])); }, wait); });
  }

  // ---------- ejekan ----------
  function react(ev, move) {
    const s = G.s, me = G.me, get = e => ev.find(x => x.e === e), T = (k, to = -1) => Taunt.pick(k, G.seed, G.log.length, to >= 0 ? nameOf(to) : ''), dice = hash(G.log.length + 77) % 100, sec = G.min === 1 ? 1.5 : 2.6, big = (k, by, to, o = {}) => Taunt.banner(T(k, to), { sec, face: by >= 0 ? smug(by) : '', by: by >= 0 ? card(by) : null, bad: to === me || by !== me && o.bad, small: by >= 0 && to >= 0 && by !== to ? `${call(by)} ke ${to === me ? 'kamu' : nameOf(to)}:` : by >= 0 ? call(by) + ':' : '', ...o });
    const take = get('take'), chk = get('check'), dead = get('mate') || get('king'), quit = get('quit'), stale = get('stale'); let loud = false;
    if (move) { if (take) { const t = Stage.KIND[s.b[move.to] & 7] || 'p'; Sfx.take(take.pts > 4, t, Brawl.wait(t) / 1000); if (Brawl.wait(t)) Taunt.hold(Brawl.wait(t) + 480); } else if (move.rook) Sfx.castle(); else Sfx.move(move.p === me); if (move.f === 5) Sfx.promo(); }
    for (const x of ev) if (x.pts > 0) { const at = x.e === 'take' ? x.at : x.e === 'check' ? s.kings[x.p] : x.at; if (at != null) Stage.pop(at, '+' + x.pts, x.by ?? x.p); }
    if (dead) { const by = dead.by, p = dead.p; loud = true; big(dead.e === 'king' ? 'king' : 'mate', by, p, { sec: 2.8 }); Taunt.shake(true); Sfx.thud(.3); Sfx.frog(1); if (dead.at != null) Stage.topple(dead.at); feed(p, dead.e === 'king' ? `${call(by)} makan raja ${to(p)}` : by < 0 ? `${call(p)} kena skakmat` : `${call(by)} skakmat ${to(p)}`, 20); }
    else if (quit) { loud = true; big(quit.why === 't' ? 'time' : 'resign', quit.p, -1, { bad: quit.p === me }); Sfx.meme(quit.why === 't' ? 'salah' : 'jago', .8, .2); feed(quit.p, `${call(quit.p)} ${quit.why === 't' ? 'kehabisan waktu' : quit.why === 'l' ? 'kabur' : 'nyerah'}, rajanya jalan sendiri`); }
    else if (stale) { loud = true; big('stale', stale.by, -1); Sfx.meme('jangkrik', .85, .2); feed(stale.p, stale.by < 0 ? `Raja ${to(stale.p)} buntu, poinnya dibagi` : `${call(stale.p)} buntu, malah dapat poin`, stale.pts); }
    if (take) {
      const { p, who, t } = take, mine = p === me || who === me; feed(p, `${call(p)} makan ${MAN[t]} ${take.dead ? 'bekas ' : ''}${to(who)}`, take.pts);
      if (!loud && !take.dead) { if (t === 5) { loud = true; big('q', p, who, { c: key(who), t: 'q' }); Taunt.shake(true); if (mine || dice < 30) Taunt.gag('q', dice, mine ? 1 : .5); } else if (t === 4 && mine) { loud = true; big('r', p, who, { c: key(who), t: 'r' }); Taunt.shake(true); Taunt.gag('r', dice); } else if (mine && take.free && t !== 1 && t !== 7) { loud = true; big('free', p, who, { c: key(who), t: KEY[t] }); Taunt.gag('free', dice); } else if (mine || dice < 22) { Taunt.bubble(card(p), T(KEY[t], who), { sec: 3.2 }); if (mine) Taunt.gag('small', dice); } }
    }
    if (move && move.f === 5) { feed(move.p, `Pion ${to(move.p)} jadi menteri KW`); if (!loud) { loud = true; big('promo', move.p, -1); } }
    if (chk) { const mine = chk.who.includes(me); if (mine || chk.p === me) Sfx.check(); if (chk.pts) { feed(chk.p, `${call(chk.p)} skak ${chk.who.length} raja sekaligus`, chk.pts); if (!loud) { loud = true; big('fork', chk.p, -1, { bad: mine }); Sfx.meme('airhorn', .8, .3); } } else if (!loud && (mine || chk.p === me) && dice < 65) Taunt.bubble(card(chk.p), T('chk', chk.who[0]), { sec: 3 }); }
    if ([dead, quit, stale].some(x => x && x.p === me) && !s.over) setTimeout(() => { if (G.on && !G.over) feed(me, 'Kamu tumbang, tapi poinmu masih bisa menang'); }, 900);
  }
  const to = i => i === G.me ? 'kamu' : nameOf(i), smug = i => Icons.face(G.seats[i].face, 'sombong', 0);
  function feed(p, text, pts) { const e = document.createElement('p'), i = document.createElement('i'); i.style.background = Stage.TINT[key(p)]; e.append(i, text); if (pts) { const b = document.createElement('b'); b.textContent = '+' + pts; e.append(b); } const box = $('#feed'); if (!box.dataset.live) { box.textContent = ''; box.dataset.live = 1; } box.prepend(e); while (box.children.length > 40) box.lastChild.remove(); }

  // ---------- pre-move ----------
  const same = (m, [a, z]) => (m & 255) === a && (m >> 8 & 255) === z;
  function legal() { if (legalAt !== G.log.length) { legalAt = G.log.length; legalList = Arena.legal(G.s, G.me); } return legalList; }
  function virt() { const b = G.s.b.slice(), T = Arena.board(G.n); for (const [a, z] of G.pre) { const q = b[a]; b[a] = 0; b[z] = (q & 7) === 1 && T.step[G.me][z] === 7 ? q + 6 : q; if ((q & 7) === 6) for (const k of T.castle[G.me]) if (a === k.a && z === k.z && !T.king[a].includes(z)) { b[k.rz] = b[k.ra]; b[k.ra] = 0; } } return b; }
  // Petak yang mungkin dicapai kalau papannya berubah; penghalang sengaja diabaikan
  function reach(c) {
    const T = Arena.board(G.n), t = virt()[c] & 7, me = G.me, ray = l => l.flatMap(r => r.c), out = t === 1 ? [T.fwd[me][c], T.step[me][c] === 1 ? T.fwd[me][T.fwd[me][c]] : -1, ...T.caps[me][c]] : t === 2 ? T.knight[c] : t === 6 ? [...T.king[c], ...T.castle[me].filter((k, w) => k.a === c && G.s.cr >> 2 * me + w & 1).map(k => k.z)] : [...(t === 3 ? [] : ray(T.orth[c])), ...(t === 4 ? [] : ray(T.diag[c]))];
    return [...new Set(out)].filter(v => v >= 0);
  }
  const noPre = () => { if (G.pre.length) { G.pre = []; draw(); } };
  Stage.listen({
    can: c => { if (!G.on || G.over || G.s.st[G.me] || peek != null) return false; const q = (myTurn() ? G.s.b : virt())[c]; return !!q && q >> 3 === G.me; },
    targets: c => !G.on || G.over ? [] : myTurn() ? legal().filter(m => (m & 255) === c).map(m => m >> 8 & 255) : reach(c),
    go(a, z, instant) { if (!G.on || G.over) return; if (myTurn()) commit(a + '-' + z, { instant }); else if (G.pre.length < 12) { G.pre.push([a, z]); Sfx.pre(); draw({ instant, pre: [a, z] }); } },
    empty: () => { if (peek != null) look(1e9); else noPre(); },
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && G.on) { closeTalk(); Stage.clear(); noPre(); } });

  // ---------- melihat langkah sebelumnya ----------
  // Sama seperti mode 2 pemain: hanya di layar sendiri. Papan kembali ke sekarang begitu giliranku tiba
  const near = m => [[m.from, m.to], ...(m.rook ? [m.rook] : [])];
  function live(before) { if (peek == null) return; peek = null; $('#rframe').classList.remove('dulu'); const h = hist[hist.length - (before ? 2 : 1)] || hist[0]; Stage.sync(h.b, h.st, { instant: true }); }
  function look(k) {
    if (!G.on) return; const n = hist.length - 1, was = peek ?? n; k = clamp(k, 0, n); if (k === was) return; if (peek == null) { Stage.clear(); Kucing.off(); Ejek.hide(); if (G.pre.length) Stage.sync(hist[n].b, hist[n].st, { instant: true }); }
    const on = k === was + 1, m = on ? hist[k].move : k === was - 1 ? hist[was].move : null, h = hist[k]; peek = k === n ? null : k; $('#rframe').classList.toggle('dulu', peek != null); const eat = on && !!hist[was].b[m.to];
    Stage.sync(peek == null ? virt() : h.b, h.st, { moves: m ? near(m).map(([a, z]) => on ? [a, z] : [z, a]) : [], fx: eat }); if (eat) Sfx.take(false, 'p', 0); else Sfx.move(true); if (peek != null) { const x = hist[k + 1].move; Stage.mark({ arrow: [x.from, x.to], lasts: [{ a: x.from, z: x.to, p: x.p }] }); } draw();
  }
  function steps() { const n = hist.length - 1, k = peek ?? n, [a, b] = $$('#arena .step'); a.disabled = !k; b.disabled = peek == null; $('#arena .past').hidden = peek == null; if (peek != null) { const x = hist[k + 1].move, q = hist[k].b[x.to]; setText('#arena .past span', `${call(x.p)}: ${x.rook ? 'rokade' : `${MAN[x.t]} jalan${q ? ', makan ' + MAN[q & 7] : ''}`}`); } }
  $$('#arena .step').forEach(b => { b.onclick = () => look((peek ?? hist.length - 1) + +b.dataset.d); }); $('#arena .past button').onclick = () => look(1e9);

  // ---------- gambar ----------
  function cards() {
    const box = $('#foes'); box.textContent = ''; const make = (e, i) => { const x = G.seats[i], c = key(i); e.dataset.seat = i; e.style.setProperty('--c', Stage.TINT[c]); e.innerHTML = `<i class="face">${Icons.face(x.face)}</i><i class="tag" style="background-image:url('${Pieces.uri(c, 'p')}')"></i><div class="who"><b class="nm"></b><span class="pts"></span></div><b class="clk"></b><div class="bub" role="status" hidden></div>`; e.querySelector('.nm').textContent = x.name; };
    for (let k = 1; k < G.n; k++) { const e = document.createElement('div'); e.className = 'man-bar mini'; make(e, (G.me + k) % G.n); box.append(e); } const e = $('#mine'); e.className = 'man-bar'; make(e, G.me);
  }
  function draw({ move = null, fx = false, instant = false, pre = null } = {}) {
    if (!G.on) return; const s = G.s, moves = pre ? [pre] : move ? [[move.from, move.to], ...(move.rook ? [move.rook] : [])] : []; if (peek == null) Stage.sync(virt(), s.st, { moves, fx, instant }); Stage.glow(G.over ? null : s.turn);
    const rank = Arena.rank(s), first = rank[0], lead = s.pts[first] - s.pts[rank[1]] >= 8 ? first : -1;
    if (peek == null) Stage.mark({ lasts: G.lasts, checks: s.st.map((v, p) => v < 2 && Arena.mask(s, s.kings[p]) & ~(1 << p) ? s.kings[p] : -1).filter(c => c >= 0), pre: G.pre, hint: G.hint, lead }); for (let i = 0; i < G.n; i++) { const e = card(i), st = s.st[i]; drawFace(e.querySelector('.face'), G.seats[i].face, st ? 'nangis' : G.over ? i === first ? 'sombong' : 'nangis' : i === lead ? 'sombong' : Arena.mask(s, s.kings[i]) & ~(1 << i) || s.pts[first] - s.pts[i] >= 12 ? 'panik' : 'biasa', Math.min(3, Math.floor(G.stat[i].lost / 7))); e.classList.toggle('on', !G.over && s.turn === i); e.classList.toggle('out', st > 0); setText(e.querySelector('.pts'), e.id === 'mine' ? (st === 2 ? 'Tumbang, ' : st ? 'Nyerah, ' : '') + s.pts[i] + ' poin' : (G.off.includes(i) && !st ? 'Putus ' : '') + s.pts[i]); e.classList.toggle('top', s.pts[i] > 0 && first === i); }
    steps(); $('#arena .prebar').hidden = !G.pre.length; setText('#arena .prebar span', `Pre-move: ${G.pre.length}`); $('#quit3').hidden = G.over || s.st[G.me] > 0; $('#back3').hidden = !G.over || !$('#over').hidden; clock();
  }
  function clock() { for (let i = 0; i < G.n; i++) { const e = card(i).querySelector('.clk'), v = leftNow(i); e.hidden = !G.min || G.s.st[i] > 0; setText(e, fmt(v)); e.classList.toggle('low', G.min > 0 && v < Math.min(20000, G.min * 12000)); } }
  function tick() {
    if (!G.on) return; clock(); const s = G.s, p = s.turn, guest = G.mode === 'guest', q = guest ? Net.quiet() : 0; $('#lag3').hidden = !(guest && !G.over && (q > 5 || !Net.live)); if (G.over) return; if (q > 60) { finish('lost'); return; }
    if (G.mode === 'host') { const off = G.seats.map((x, i) => x.id && (!Hub.live(x.id) || Hub.quiet(x.id) > 5) ? i : -1).filter(i => i >= 0); if (off.join() !== G.off.join()) { G.off = off; Hub.all({ t: 'off', list: off }); draw(); } const gone = G.seats.findIndex((x, i) => x.id && !s.st[i] && Hub.quiet(x.id) > 60); if (gone >= 0) { commit(`R${gone}l`); return; } }
    if (ticking() && !s.st[p]) { const v = leftNow(p); if (p === G.me) { if (v < 10000 && v > 0) { const b = Math.ceil(v / 1000); if (b !== beep) { beep = b; Sfx.low(); } } if (v <= 0) { commit(`R${p}t`); return; } } else if (boss() && v <= (G.seats[p].bot ? 0 : -4000)) { commit(`R${p}t`); return; } }
    if (!s.st[p] && !G.seats[p].bot && Date.now() - G.at > (G.min && G.min <= 3 ? 20000 : 40000) && s.ply >= G.n && slow !== G.log.length) { slow = G.log.length; const by = (p + 1 + hash(slow) % (G.n - 1)) % G.n; Taunt.bubble(card(by), Taunt.pick('slow', G.seed, slow), { sec: 3 }); Sfx.meme('ngorok'); }
  }
  setInterval(tick, 100);

  // ---------- akhir ----------
  function titles(r) {
    const s = G.s, t = G.stat; return r.map((p, k) => k === 0 ? (s.st[p] ? 'Juara dari Alam Kubur' : t[p].mate > 1 ? 'Algojo Sekampung' : t[p].fork ? 'Tukang Skak Borongan' : 'Penguasa Warung') : k === r.length - 1 ? (t[p].quit === 'l' ? 'Kabur Tanpa Pamit' : t[p].quit === 't' ? 'Ketiduran di Papan' : t[p].quit ? 'Pengibar Bendera Putih' : t[p].lostQ && t[p].lostQ < G.n * 12 ? 'Donatur Menteri' : s.pts[p] < 5 ? 'Pajangan Papan' : 'Samsak Bersama') : k === 1 ? 'Hampir, Tapi Tetap Kalah' : 'Figuran');
  }
  function finish(why) {
    if (!G.on || G.over) return; clearTimeout(timer); G.over = true; G.why = why; Kucing.off(); G.pre = []; G.hint = null; Stage.clear(); draw(); if (Hook.turn) Hook.turn(); const r = Arena.rank(G.s), place = r.indexOf(G.me), quick = why === 'lost'; if (!quick && typeof Sosial !== 'undefined') Sosial.hasil({ menang: place ? 0 : 1, lawan: G.seats.some((s, i) => i !== G.me && !s.bot) ? 'net' : 'bot' }); Sfx.scene(.25); clearTimeout(ending);
    if (!quick) setTimeout(() => { if (G.over) Taunt.banner(place ? `${nameOf(r[0])} JUARA!`.toUpperCase() : 'KAMU JUARA!', { sec: 3.2, bad: place > 0, face: smug(r[0]), small: `${G.s.pts[r[0]]} poin. Ko semua sa tampung!` }); }, 1500);
    ending = setTimeout(() => { if (!G.over) return; if (!quick) place ? Sfx.lose() : Sfx.win(); showOver(); }, quick ? 0 : 4900);
  }
  function showOver() {
    const r = Arena.rank(G.s), place = r.indexOf(G.me), lost = G.why === 'lost'; Ejek.hide(); Ejek.verdict($('#over h2'), lost ? 'Terputus' : place ? `Kamu peringkat ${place + 1}` : 'Kamu juara!', !lost && place && Taunt.pick('mate', G.seed, 7, nameOf(G.me))); $('#over p').textContent = WHY[G.why]; closeTalk(); $('#over').hidden = false; button(); if (lost) Card.hide(); else paint(r); draw();
  }
  function button() { const off = G.mode === 'guest'; $('#again').disabled = off; setText('#again span', !off ? 'Tanding ulang' : G.why === 'lost' || !Net.live ? 'Room sudah bubar' : 'Menunggu pembuat room…'); }
  function paint(r) {
    const s = G.s, t = titles(r), S = Stage.shape(G.n, G.me), men = [...s.b].map((q, c) => ({ q, c })).filter(m => m.q), grey = q => s.st[q >> 3] === 2 || s.st[q >> 3] && (q & 7) !== 6, css = getComputedStyle(document.documentElement), light = css.getPropertyValue('--light').trim(), dark = css.getPropertyValue('--dark').trim();
    const pics = men.map(({ q }) => Pieces.image(grey(q) ? 'g' : key(q >> 3), Stage.KIND[q & 7], grey(q) ? 'x' : 'n')), faces = r.map(p => Card.faceImg(G.seats[p].face)), rows = r.map(p => ({ name: nameOf(p), pts: s.pts[p], tint: Stage.TINT[key(p)] }));
    Card.custom([...pics, ...faces], (g, { text, box, W }) => {
      text('CATUR NYOLOT', W / 2, 88, 58, '#ffc526', 14); text(`${rows[0].name} JUARA!`.toUpperCase(), W / 2, 186, 90, '#fff', 20);
      const Z = G.n === 3 ? 690 : 640, k = Z / S.w, X = (W - Z) / 2, Y = 222, line = l => { g.beginPath(); l.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X + x * k, Y + y * k)); g.closePath(); }; line(S.edge); g.lineWidth = 34; g.strokeStyle = '#24140f'; g.stroke(); g.lineWidth = 20; g.strokeStyle = '#6d3f1f'; g.stroke();
      S.cells.forEach((c, i) => { line(c.p); g.fillStyle = S.shade[i] ? light : dark; g.fill(); g.lineWidth = 1; g.strokeStyle = g.fillStyle; g.stroke(); }); men.forEach(({ c }, i) => { const p = S.cells[c], z = p.s * k; g.drawImage(pics[i], X + p.x * k - z / 2, Y + p.y * k - z / 2, z, z); });
      const top = Y + S.h * k + 34, h = (1350 - top - 26) / G.n; rows.forEach((x, i) => { const y = top + i * h, z = h - 12; box(50, y, 980, z, 24, i ? '#fff6e2' : '#ffdf6b', 7); g.save(); g.beginPath(); g.roundRect(62, y + 9, z - 18, z - 18, 18); g.clip(); if (i) g.filter = 'grayscale(.7)'; g.drawImage(faces[i], 62, y + 9, z - 18, z - 18); g.restore(); g.fillStyle = x.tint; g.fillRect(62 + z - 12, y + 18, 10, z - 36);
        g.textAlign = 'left'; text(x.name, 62 + z + 18, y + z * .46, 44, '#24140f', 0, 560); text(t[i], 62 + z + 18, y + z * .82, 32, i === rows.length - 1 ? '#c01c33' : '#7a4a26', 0, 620); g.textAlign = 'right'; text(String(x.pts), 1004, y + z * .68, 68, '#24140f', 0, 200); g.textAlign = 'center'; });
    });
  }

  // ---------- obrolan & tombol ----------
  // Lawannya lebih dari satu, jadi kalimat yang menyebut nama diganti versi ramai-ramai
  const CROWD = { 'Sa tampung ko, {b}': 'Ko semua sa tampung', 'Bisa main gak lu, {b}?': 'Pada bisa main gak lu?', 'Kacung lu, {b}!': 'Kacung semua lu!', '{b} bot': 'Lawan gua bot semua' };
  const manyWords = k => CROWD[SAYS[k]] || words(k, '');
  function say(i, k) { const t = manyWords(k); if (!t || !card(i)) return; Taunt.bubble(card(i), t, { emo: k >= 100 && k < 200, sec: 2.6 }); chirp(k, i !== G.me); }
  function talk(k) { say(G.me, k); if (G.mode === 'host') Hub.all({ t: 'say', i: G.me, k }); else if (G.mode === 'guest') Net.send({ t: 'say', k }); else if (Math.random() < .4) setTimeout(() => { const l = G.seats.map((_, i) => i).filter(i => i !== G.me); if (G.on) say(pickOf(l), Math.random() < .5 ? 100 + Math.floor(Math.random() * EMOS.length) : pickOf([0, 2, 4, 13, 14, 21])); }, 1500); }
  function calm() { sure = 0; setText('#quit3 span', 'Nyerah'); $('#quit3').classList.remove('hot'); }
  $('#quit3').onclick = () => { if (Date.now() - sure > 3000) { sure = Date.now(); setText('#quit3 span', 'Yakin?'); $('#quit3').classList.add('hot'); setTimeout(() => { if (Date.now() - sure >= 2900) calm(); }, 3000); return; } calm(); if (G.on && !G.over && !G.s.st[G.me]) commit(`R${G.me}r`); };
  $('#talk3').onclick = () => openTalk($('#talkbox').hidden); $('#snd3').onclick = () => $('#snd').onclick(); $('#back3').onclick = () => { $('#over').hidden = false; draw(); }; $('#arena .prebar button').onclick = noPre;
  $('#exit3').onclick = () => { if (G.over || G.s.st[G.me] || G.s.ply < G.n || confirm(G.mode === 'host' ? 'Keluar? Room-nya bubar untuk semua orang.' : 'Keluar dari pertandingan? Kamu dianggap kabur.')) leave(); };
  function leave() {
    if (G.mode === 'host') { Hub.all({ t: 'bye' }); setTimeout(Hub.close, 200); } if (G.mode === 'guest') { Net.send({ t: 'bye' }); setTimeout(Net.close, 200); }
    clearTimeout(timer); clearTimeout(ending); Sfx.hush(); Kucing.off(); peek = null; $('#rframe').classList.remove('dulu'); Ejek.hide(); G.on = false; G.mode = ''; G.over = false; G.pre = []; G.hint = null; room = null; Stage.reset(); closeTalk(); Taunt.at('#frame'); $('#play').append($('#talkbox')); $('#over').hidden = $('#boom').hidden = $('#arena').hidden = true; if (Hook.turn) Hook.turn(); Sfx.scene(1); showMenu('home');
  }
  const seedNow = () => Math.floor(Math.random() * 2 ** 31), mix = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, self = () => ({ name: save.name, face: save.face });
  const extras = (k, lv, used) => mix(BOTS.filter(b => !used.includes(b[1]))).slice(0, k).map(([name, face]) => ({ name, face, bot: lv }));
  function bot(lv, n = save.many) { again = () => bot(lv, n); const seats = mix([{ ...self(), my: true }, ...extras(n - 1, lv, [save.face])]); Brain.start(); G.mode = 'bot'; start({ n, me: seats.findIndex(x => x.my), seats, min: save.min, seed: seedNow() }); }

  // ---------- room: sisi pembuat ----------
  const pub = l => l.map(x => ({ name: x.name, face: x.face, bot: !!x.bot })), cleanSeat = x => ({ name: (x && typeof x.name === 'string' && x.name.trim() || 'Lawan').slice(0, 14), face: avatarById(x && x.face).id, bot: !!(x && x.bot) });
  function host() {
    const n = save.many; room = { n, code: '', guests: [] }; showMenu('room'); $('#roomready').hidden = $('#lobby').hidden = true; setText('#roomtitle', 'Menyiapkan room'); setText('#roommsg', 'Sebentar…');
    Hub.host(n, {
      onReady(code) { room.code = code; netCb.onReady(code); setText('#roomtitle', `Room ${n} pemain`); lobby(); }, onError(t) { if (!G.on) { room = null; roomError(t); } },
      allow: id => !!room && (room.guests.some(g => g.id === id) || !G.on && room.guests.length < n - 1), onJoin() {}, onMsg: fromGuest,
    });
  }
  function lobby() {
    if (!room) return; const list = [self(), ...room.guests]; Hub.all({ t: 'lobby', n: room.n, seats: pub(list) }); seatsBox(room.n, list); setText('#roommsg', room.guests.length < room.n - 1 ? `Menunggu temanmu masuk. Kursi kosong diisi bot.` : 'Lengkap! Langsung mulai.');
    $('#begin').hidden = $('#fill').hidden = false; $('#begin').disabled = !room.guests.length;
  }
  function seatsBox(n, list) { const box = $('#seats'); box.textContent = ''; for (let i = 0; i < n; i++) { const x = list[i], e = document.createElement('p'), f = document.createElement('i'), s = document.createElement('span'); f.className = 'pic'; f.innerHTML = x ? Icons.face(x.face) : Icons.svg('bot', 26); s.textContent = x ? x.name : 'Kosong'; e.className = x ? '' : 'none'; e.append(f, s); box.append(e); } $('#lobby').hidden = false; }
  function begin() {
    if (!room) return; const n = room.n; again = begin; if (G.on) room.guests = room.guests.filter(g => Hub.live(g.id)); const people = [{ ...self(), my: true }, ...room.guests.map(g => ({ ...g }))], seats = mix([...people, ...extras(n - people.length, fill, people.map(p => p.face))]), seed = seedNow(); Brain.start(); G.mode = 'host';
    seats.forEach((x, i) => { if (x.id) Hub.to(x.id, { t: 'start', n, you: i, seats: pub(seats), min: save.min, seed, log: [] }); }); start({ n, me: seats.findIndex(x => x.my), seats, min: save.min, seed });
  }
  function fromGuest(id, m) {
    if (!room) return;
    if (m.t === 'hello') { const g = { ...cleanSeat(m), id, bot: false }, k = room.guests.findIndex(x => x.id === id); if (k < 0) room.guests.push(g); else room.guests[k] = g; const i = G.on ? G.seats.findIndex(x => x.id === id) : -1; if (i >= 0) Hub.to(id, full(i)); else if (!G.on) { lobby(); Sfx.yes(); } return; }
    const i = G.on ? G.seats.findIndex(x => x.id === id) : -1;
    if (m.t === 'bye') { room.guests = room.guests.filter(g => g.id !== id); Hub.kick(id); if (!G.on) lobby(); else if (i >= 0 && !G.over && !G.s.st[i]) commit(`R${i}l`); return; }
    if (i < 0) return; if (m.t === 'say') { const k = m.k | 0; say(i, k); Hub.all({ t: 'say', i, k }, id); return; } if (m.t === 'need') { Hub.to(id, full(i)); return; }
    if (m.t === 'do' && typeof m.a === 'string' && !G.over) { const n = G.log.length, quit = m.a[0] === 'R'; if (quit ? /^R\d[rt]$/.test(m.a) && +m.a[1] === i : G.s.turn === i && !G.s.st[i]) { if (run(m.a, { left: quit ? null : Number.isFinite(m.left) ? m.left : null })) { tell(n); return; } } Hub.to(id, full(i)); }
  }
  const full = i => ({ t: 'start', n: G.n, you: i, seats: pub(G.seats), min: G.min, seed: G.seed, log: G.log, left: G.seats.map((_, k) => Math.round(leftNow(k))) });

  // ---------- room: sisi tamu ----------
  function fromHost(m) {
    if (m.t === 'full') { Net.close(); roomError('Room itu sudah penuh atau sudah mulai. Minta temanmu membuat room baru.'); return; }
    if (m.t === 'lobby' && !G.on) { const l = (Array.isArray(m.seats) ? m.seats : []).slice(0, 4).map(cleanSeat), n = m.n === 3 ? 3 : 4; setText('#roomtitle', `Room ${n} pemain`); seatsBox(n, l); $('#begin').hidden = $('#fill').hidden = true; setText('#roommsg', `Menunggu ${l[0] ? l[0].name : 'temanmu'} memulai…`); return; }
    if (m.t === 'start') {
      const n = m.n === 3 ? 3 : 4, seats = (Array.isArray(m.seats) ? m.seats : []).slice(0, n).map(cleanSeat), me = m.you | 0, log = (Array.isArray(m.log) ? m.log : []).slice(0, 5000), left = Array.isArray(m.left) && m.left.length === n && m.left.every(Number.isFinite) ? m.left : null; if (seats.length !== n || me < 0 || me >= n || !Number.isInteger(m.seed)) return;
      const resume = G.on && G.seed === m.seed; if (resume && log.length === G.log.length && log.every((a, k) => a === G.log[k])) { if (left && !G.over) { G.left = left; G.at = Date.now(); } return; } G.mode = 'guest'; start({ n, me, seats, min: MINS.includes(m.min) ? m.min : 5, seed: m.seed, log, left }); return;
    }
    if (!G.on || G.mode !== 'guest') return; if (m.t === 'say') { if ((m.i | 0) !== G.me && G.seats[m.i | 0]) say(m.i | 0, m.k | 0); return; } if (m.t === 'bye') { Net.close(); if (G.over) button(); else finish('lost'); return; } if (m.t === 'off') { G.off = Array.isArray(m.list) ? m.list.map(Number) : []; draw(); return; }
    if (m.t === 'act' && !G.over) { const n = m.n | 0; if (n < G.log.length) { if (G.log[n] !== m.a) Net.send({ t: 'need' }); return; } if (n > G.log.length || !run(m.a, { left: Array.isArray(m.left) ? m.left : null })) Net.send({ t: 'need' }); }
  }
  function join(code) {
    room = null; showMenu('room'); $('#roomready').hidden = $('#lobby').hidden = true; setText('#roomtitle', 'Masuk ke ' + code); setText('#roommsg', 'Menghubungi temanmu…');
    Net.join(code, save.id, { onReady() {}, onConnect() { Net.send({ t: 'hello', ...self() }); }, onWait() { setText('#roommsg', 'Temanmu belum membuka halaman room. Mencoba lagi…'); }, onMsg: fromHost, onError(t) { if (!G.on) roomError(t); } });
  }
  function closeRoom() { if (room && !G.on) { Hub.all({ t: 'bye' }); setTimeout(Hub.close, 200); room = null; } else if (!G.on) Net.send({ t: 'bye' }); }
  $('#begin').onclick = begin; $$('#fill button').forEach(b => { b.onclick = () => { fill = b.value; $$('#fill button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
  addEventListener('pagehide', () => { if (room) Hub.all({ t: 'bye' }); }); // tamu yang me-refresh bisa masuk lagi dalam 60 detik, jadi tidak perlu pamit

  return { get on() { return G.on; }, G, bot, host, join, closeRoom, leave, talk, words: manyWords, draw, myTurn, look: d => look((peek ?? hist.length - 1) + d), again() { if (again && G.mode !== 'guest') again(); } };
})();
