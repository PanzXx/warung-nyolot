// Bot. Ia memakai pesan yang sama dengan teman online (aim, vow, prank, lock), jadi main.js tidak membedakannya.
const Bot = (() => {
  // err = meleset dari tenaga pas, side = seberapa suka pojok, read = peluang membaca pilihanmu, learn = memakai kebiasaanmu, fib = peluang janjinya bohong
  const LEVELS = {
    easy: { name: 'Udin Warkop', face: 'bapak', label: 'Mudah', note: 'Nendangnya sambil merem', err: .2, side: .45, read: 0, learn: 0, fib: .3, prank: .3 },
    normal: { name: 'Bang Jago', face: 'jelajah', label: 'Normal', note: 'Omongannya doang yang tinggi', err: .115, side: .7, read: .04, learn: .25, fib: .5, prank: .5 },
    hard: { name: 'Mbah Kiper', face: 'ninja', label: 'Sulit', note: 'Hafal kebiasaanmu', err: .06, side: .88, read: .16, learn: .45, fib: .6, prank: .75 },
    hell: { name: 'Malaikat Maut', face: 'pocong', label: 'Neraka', note: 'Kayak bisa baca pikiran', err: .03, side: 1, read: .36, learn: .6, fib: .6, prank: 1 },
  };
  const { clamp, mix, SWEET } = Rules, R = (a, b) => a + Math.random() * (b - a), g = () => (Math.random() + Math.random() + Math.random() - 1.5) / .5;
  const corner = L => { const s = Math.random() < .5 ? -1 : 1, c = Math.random() < L.side; return { x: c ? s * R(1.5, 2.65) : R(-1.6, 1.6), y: c && Math.random() < .5 ? R(1.2, 1.85) : R(.25, 1.1) }; };
  // Tebakan arah kiper: kebiasaan pemain (hist = daftar x tendangannya) atau acak
  function guess(L, hist) {
    if (hist.length > 1 && Math.random() < L.learn) return { x: clamp(hist[Math.floor(Math.random() * hist.length)] + g() * .5, -2.4, 2.4), y: R(.5, 1.4) };
    return Math.random() < .22 ? { x: R(-.4, .4), y: R(.6, 1.3) } : { x: (Math.random() < .5 ? -1 : 1) * R(1.2, 2.3), y: R(.45, 1.5) };
  }
  // seen = pilihan lawan yang terlihat sekarang (boleh null)
  function kick(L, seen, mak) {
    let t = corner(L); for (let i = 0; i < 6 && L !== LEVELS.easy && Rules.blocked(mak, t.x); i++) t = corner(L); // bot mudah tidak peduli ada Emak
    if (seen && Math.random() < L.read) t = { x: seen.x > 0 ? -R(1.5, 2.5) : R(1.5, 2.5), y: R(.3, 1.7) };
    return { x: t.x, y: t.y, p: clamp(mix(SWEET[0], SWEET[1], .55) + g() * L.err, .1, 1) };
  }
  function keep(L, hist, seen) { return seen && Math.random() < L.read ? { x: clamp(seen.x + g() * .45, -2.6, 2.6), y: clamp(seen.y + g() * .35, .3, 2) } : guess(L, hist); }

  let plan = null;
  // Dipanggil di awal giliran. api = {role, sec, hist, mak, seen(), locked(), can(prank), send(msg)}
  function begin(level, api) {
    const L = LEVELS[level], first = R(.5, Math.min(1.8, api.sec * .3)), t = api.role === 'kick' ? kick(L, null, api.mak) : keep(L, api.hist, null), list = Object.keys(Rules.PRANKS).filter(k => Rules.PRANKS[k].for === api.role && api.can(k));
    plan = { L, api, t: 0, first, lock: R(api.sec * .3, api.sec * .62), aim: t, shown: false, done: false, vow: Math.random() < .65 ? first + R(.3, 1) : 1e9, prank: list.length && Math.random() < L.prank * .45 ? { k: list[Math.floor(Math.random() * list.length)], at: R(.2, .6) } : null };
  }
  function step(dt) {
    const P = plan; if (!P || P.done) return; const { api, L } = P; P.t += dt;
    if (P.prank && P.t > P.prank.at) { api.send({ t: 'prank', k: P.prank.k }); P.lem = P.prank.k === 'lem'; P.prank = null; }
    if (!P.shown && P.t > P.first) { P.shown = true; api.send({ t: 'aim', x: P.aim.x, y: P.aim.y }); }
    if (P.t > P.vow) { P.vow = 1e9; const z = Rules.zone(P.aim.x), o = [-1, 0, 1].filter(s => s !== z); api.send({ t: 'vow', s: Math.random() < L.fib ? o[Math.floor(Math.random() * 2)] : z }); }
    if (api.locked()) P.lock = Math.min(P.lock, P.t + R(.3, .9)); // kalau kamu sudah siap, bot tidak bikin lama
    if (P.t < P.lock || !P.shown) return;
    P.done = true; const s = api.seen(), f = s && Math.random() < L.read ? (api.role === 'kick' ? kick({ ...L, read: 1 }, s) : keep({ ...L, read: 1 }, [], s)) : null, a = { ...(f || P.aim) }; if (P.hurt === 'pisang') a.p = R(.2, 1); if (P.hurt === 'kentut' || P.hurt === 'pusing') a.x = clamp(a.x + g() * 1.1, -2.8, 2.8);
    api.send(api.role === 'kick' ? { t: 'lock', x: a.x, y: a.y, p: a.p, lem: !!P.lem } : { t: 'lock', x: a.x, y: a.y });
  }
  // Kena jebakan pemain
  return { LEVELS, begin, step, hurt(k) { if (plan) plan.hurt = k; }, stop() { plan = null; }, kick, keep };
})();
