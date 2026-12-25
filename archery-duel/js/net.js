// Room online lewat Firebase Realtime Database: archery/{KODE}. Login dan sambungannya dari ../akun.js.
// Yang boleh ditulis siapa dan kapan dijaga oleh ../firebase-rules.json; file ini hanya mengikuti aturannya.
//   host guest made status(nunggu|main|selesai) set{win,map}   p/{uid}{name,look,arrow,rank,off,ping,again}
//   now{g,seed,k,s/{uid}}   end{w,why}   r/{k}{at, aim/{uid}, shot/{i}{i,a,p,z,d,hp,at}, win, last}   say/{uid}{k,t}
const Net = (() => {
  const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KEEP = 'archery-duel-room', STALE = 6 * 3600e3, EMPTY = { host: undefined, guest: undefined, status: undefined, set: undefined, now: undefined, end: undefined };
  let D = null, db = null, me = '', foe = '', code = '', cb = null, X = { ...EMPTY }, offs = [], rounds = [], k = 0, up = true, busy = 0, peer, held = 0, turn = 0, won = null, open = 0, heard = 0, forced = -9e9;
  const track = p => { const mine = turn; if (!open++) heard = performance.now(); return p.finally(() => { if (mine === turn) { open--; heard = performance.now(); } }); }; // menghitung tulisan yang belum dijawab server
  const ref = p => D.ref(db, `archery/${code}${p && '/' + p}`), TS = () => D.serverTimestamp(), put = (p, v) => track(D.set(ref(p), v)), many = o => track(D.update(ref(''), o)), hush = () => {};
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5), newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LET[b % 32]).join('');
  const remember = v => { try { v ? sessionStorage.setItem(KEEP, v) : sessionStorage.removeItem(KEEP); } catch { /* mode privat */ } }, last = () => { try { return cleanCode(sessionStorage.getItem(KEEP)); } catch { return ''; } };
  async function ready() { const L = await Akun.live(); D = L.D; db = L.db; me = L.uid; D.goOnline(db); return L; }

  // ---------- jam bersama ----------
  // Selisih jam server diukur dari ping sendiri: catat waktu kirim dan terima, ambil yang bolak-baliknya paling cepat
  let off = null, goal = null, seen = 0, stamp = 0, pings = [], pinging = false;
  function now() { const t = performance.now(); if (off == null) return Date.now(); const d = goal - off, w = (t - seen) * .08; off += Math.abs(d) > 400 ? d : Math.max(-w, Math.min(w, d)); seen = t; return t + off; }
  async function ping() {
    if (pinging || !code || !up) return; pinging = true;
    try { const a = performance.now(); await put(`p/${me}/ping`, TS()); const b = performance.now(); if (stamp) { const o = stamp - (a + b) / 2, r = b - a; pings = pings.filter(p => b - p.at < 150e3 && Math.abs(p.o - o) < (p.r + r) / 2 + 60).slice(-8); pings.push({ r, o, at: b }); goal = pings.reduce((x, y) => y.r < x.r ? y : x).o; if (off == null) { off = goal; seen = b; } } } catch { /* dicoba lagi nanti */ }
    pinging = false;
  }
  async function tune(n = 4) { for (let i = 0; i < n && code; i++) await ping(); }

  // ---------- ada atau pergi ----------
  function here() { if (!code || !X.host || document.hidden) return; const o = ref(`p/${me}/off`); D.onDisconnect(o).set(TS()).catch(hush); D.set(o, null).catch(hush); }
  document.addEventListener('visibilitychange', () => { if (!code || !X.host) return; if (document.hidden) put(`p/${me}/off`, TS()).catch(hush); else { pings = []; heard = performance.now(); here(); tune(3); } });
  setInterval(() => { if (code && X.host && !document.hidden) ping(); }, 15000); // di lobi dan layar hasil juga, supaya yang lama menunggu tidak dikira kabur begitu mulai
  // Sambungan yang menggantung (pindah dari Wi-Fi ke data, sinyal hilang) tidak ketahuan browsernya, jadi server yang diam 5 detik dianggap putus. Dicoba tiap 6 detik, karena jeda bawaannya makin lama makin panjang
  setInterval(() => { const t = performance.now(); if (!X.host || t - forced < 6000 || up && !(open && t - heard > 5000)) return; forced = t; D.goOffline(db); D.goOnline(db); }, 1000);

  // ---------- mendengarkan ----------
  const watch = (list, p, f) => list.push(D.onValue(ref(p), s => f(s.val()), () => gone())), kids = (list, p, f) => list.push(D.onChildAdded(ref(p), s => f(+s.key, s.val()), hush));
  function listen() {
    offs.push(D.onValue(ref(''), hush, () => gone())); // seluruh room lewat satu saluran, supaya perubahan yang ditulis bersamaan juga datang bersamaan
    let was = false; up = true; offs.push(D.onValue(D.ref(db, '.info/connected'), s => { const v = !!s.val(); if (v) { was = true; heard = performance.now(); here(); tune(); } if (was && v !== up) { up = v; cb.link(v); } }));
    watch(offs, `p/${me}/ping`, v => { stamp = v || 0; }); watch(offs, `p/${me}/off`, v => { if (v) setTimeout(here, 150); }); // server bisa telat sadar sambungan lamaku mati, lalu menandai aku pergi padahal masih main
    for (const n of Object.keys(EMPTY)) watch(offs, n, v => {
      const had = X[n]; X[n] = v; if (n === 'host' && !v) { if (had || Object.values(X).every(q => q !== undefined)) gone(); return; }
      if (n === 'host' && !had) { here(); tune(); } const f = X.host && (X.host === me ? X.guest : X.host); if (f && f !== foe) { foe = f; peer = undefined; watch(offs, 'p/' + foe, v => { peer = v; if (v) cb.foe(v, f); change(); }); watch(offs, 'say/' + foe, v => { if (v && now() - v.t < 6000) cb.say(v.k); }); } change();
    });
  }
  // Perubahan yang datang bersamaan tetap dilaporkan satu per satu, jadi ditunggu sampai semuanya lewat
  function change() { clearTimeout(busy); busy = setTimeout(() => { if (code && !held && Object.values(X).every(v => v !== undefined) && (!foe || peer !== undefined)) cb.room(X); }, 15); }
  // Perubahan penting (mulai, menang, ronde berikutnya) langsung terlihat di sini sebelum server menjawab. Ditahan dulu, karena bisa saja ditolak
  function firm(o) { const mine = turn; held++; return many(o).then(() => true, () => false).then(ok => { if (mine === turn) { held--; change(); tell(); } return ok; }); } // hasilnya: diterima server atau tidak
  function tell() { if (won && !held) cb.win(won === me ? 0 : 1); }
  function gone() { if (!code) return; const c = cb; drop(); c.gone(); }
  function drop() { clearTimeout(busy); [...offs, ...rounds].forEach(f => f()); if (D && code && me) D.onDisconnect(ref(`p/${me}/off`)).cancel().catch(hush); offs = []; rounds = []; code = foe = ''; k = held = open = 0; won = null; turn++; X = { ...EMPTY }; off = goal = null; pings = []; remember(''); if (D) setTimeout(() => { if (!code) D.goOffline(db); }, 1500); }

  // Mulai mendengarkan ronde n. Kalau sudah berjalan (habis refresh), isi yang sudah ada diambil dulu
  async function round(n, late) {
    if (n === k) return; k = n; won = null; rounds.forEach(f => f()); rounds = []; if (late) { const s = await D.get(ref('r/' + n)).then(q => q.val(), () => null); if (n !== k) return; if (s) cb.load(n, s, me, foe); }
    const R = 'r/' + n + '/', on = (p, f) => watch(rounds, R + p, v => { if (n === k) f(v); });
    on('aim/' + foe, v => cb.aim(v)); kids(rounds, R + 'shot', (i, v) => { if (n === k && v) cb.shot(i, v); }); on('win', v => { won = v; tell(); }); on('at', v => { if (v) cb.at(n, v); });
  }

  // ---------- masuk room ----------
  const fail = (t, code) => Object.assign(new Error(t), { say: t, code });
  async function host(set, prof, handlers) {
    await ready(); drop(); cb = handlers; try { const old = localStorage.getItem(KEEP); if (old) { code = old; await D.remove(ref('')).catch(hush); code = ''; } } catch { /* mode privat */ } // room lamaku dibersihkan
    for (let i = 0; i < 6; i++) { code = newCode(); try { await put('', { host: me, made: TS(), status: 'nunggu', set, p: { [me]: prof } }); break; } catch (e) { code = ''; if (i === 5) throw e; } }
    try { localStorage.setItem(KEEP, code); } catch { /* mode privat */ } remember(code); listen(); return code;
  }
  async function join(c, prof, handlers) {
    await ready(); drop(); cb = handlers; code = c; let s; try { s = (await D.get(ref(''))).val(); } catch (e) { code = ''; throw /denied/i.test(e.message) ? fail('Room itu sudah penuh. Minta temanmu bikin room baru.') : e; }
    const skew = await new Promise(ok => D.onValue(D.ref(db, '.info/serverTimeOffset'), v => ok(v.val() || 0), { onlyOnce: true }));
    if (!s || s.made < Date.now() + skew - STALE) { code = ''; remember(''); throw fail(s ? 'Room itu sudah basi. Minta temanmu bikin room baru.' : 'Room-nya tidak ada. Cek lagi ID-nya, atau minta temanmu bikin room baru.', 'kosong'); }
    if (s.host !== me && s.guest !== me) try { await many({ guest: me, ['p/' + me]: prof }); } catch { code = ''; throw fail('Keduluan orang lain, room-nya sudah penuh.'); }
    remember(code); listen(); return s;
  }
  // Pulang: room yang belum mulai atau sudah selesai dihapus. Keluar di tengah pertandingan = lawan menang
  async function leave() {
    if (!code) return; const c = code, s = X.status, mine = X.host === me, f = foe, base = `archery/${c}`; const set = o => D.update(D.ref(db, base), o).catch(hush); let job;
    if (s === 'main' && f) job = set({ status: 'selesai', end: { w: f, why: 'kabur' } }); else if (s === 'nunggu' && !mine) job = set({ guest: null, ['p/' + me]: null }); else job = D.remove(D.ref(db, base)).catch(hush); drop(); await job;
  }

  const uid = i => i ? foe : me, round_ = p => `r/${k}/${p}`;
  return {
    now, ping, tune, host, join, leave, round, cleanCode, last,
    get code() { return code; }, get isHost() { return X.host === me; }, get up() { return up; }, get data() { return X; }, get peer() { return peer; }, get synced() { return off != null; }, idx: u => u === me ? 0 : 1, get rtt() { return pings.length ? Math.min(...pings.map(p => p.r)) : 0; },
    rules: set => put('set', set).catch(hush), profile: o => many(Object.fromEntries(Object.entries(o).map(([a, v]) => [`p/${me}/${a}`, v]))).catch(hush),
    start() { const n = X.now ? X.now.k + 1 : 1; return firm({ status: 'main', end: null, now: { g: X.now ? X.now.g + 1 : 1, seed: crypto.getRandomValues(new Uint32Array(1))[0], k: n }, [`r/${n}/at`]: TS() }); },
    aim: s => put(round_('aim/' + me), s).catch(hush), shot: (i, r) => put(round_('shot/' + i), { ...r, at: TS() }).then(() => true, () => false),
    // Pemenang ronde. n = skornya sekarang, final = ini ronde penentu, i = nomor panah yang menumbangkan
    win: (w, n, final, i) => firm({ [round_('win')]: uid(w), [round_('last')]: i, ['now/s/' + uid(w)]: n, ...(final ? { status: 'selesai', end: { w: uid(w), why: 'hp' } } : {}) }),
    resync() { k = 0; change(); }, // isi ronde diambil ulang dari server
    next: () => firm({ 'now/k': k + 1, [`r/${k + 1}/at`]: TS() }), fled: () => firm({ status: 'selesai', end: { w: me, why: 'kabur' } }), again: () => put(`p/${me}/again`, X.now.g).catch(hush), say: n => put('say/' + me, { k: n, t: TS() }).catch(hush),
  };
})();
