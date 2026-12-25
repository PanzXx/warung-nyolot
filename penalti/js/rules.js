// Aturan murni tanpa gambar. Hasil tendangan dihitung sama persis di kedua HP dari pilihan penendang, pilihan kiper, dan seed.
// Koordinat: gawang di z = 0, penendang di z positif. x negatif = kiri dari mata penendang.
const Rules = (() => {
  const W = 3, H = 2.3, SPOT = 8.5, SWEET = [.58, .84];
  // reach = jangkauan kiper, speed = laju, wob = belok sendiri, light = tidak bisa melambung
  const BALLS = {
    bola: { name: 'Bola biasa', note: 'Tidak ada alasan buat gagal', reach: 1, speed: 1, wob: 0 },
    ayam: { name: 'Ayam', note: 'Suka belok sendiri', reach: 1, speed: .85, wob: .75 },
    semangka: { name: 'Semangka', note: 'Berat, lajunya pelan', reach: 1.18, speed: .7, wob: 0 },
    durian: { name: 'Durian', note: 'Kiper takut megang', reach: .72, speed: .95, wob: 0 },
    balon: { name: 'Balon', note: 'Lambat, tapi tidak bisa melambung', reach: 1.12, speed: .55, wob: .25, light: true },
    bom: { name: 'Bom', note: 'Ketangkap pun tetap meledak', reach: 1, speed: 1, wob: 0 },
  };
  const ODD = ['ayam', 'semangka', 'durian', 'balon', 'bom'];
  const PRANKS = { // for = peran yang boleh memakai
    pisang: { name: 'Kulit pisang', short: 'Pisang', note: 'Jarum tenaga lawan ngebut', for: 'keep', say: 'Awas licin!' },
    kentut: { name: 'Kentut', short: 'Kentut', note: 'Gawang ketutup asap', for: 'keep', say: 'Maaf, kelepasan' },
    lem: { name: 'Lem', short: 'Lem', note: 'Sepatu kiper nempel, jangkauan pendek', for: 'kick', say: 'Sepatunya kok berat?' },
    pusing: { name: 'Pusing', short: 'Pusing', note: 'Arah loncat kiper goyang', for: 'kick', say: 'Kok muter-muter?' },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  function rng(s) { s = (s ^ 0x9E3779B9) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const zone = x => x < -1 ? -1 : x > 1 ? 1 : 0;

  // Ronde pertama bola biasa. Setelah itu bola aneh bergiliran acak; kedua pemain dapat bola yang sama
  function ballFor(seed, round, odd) {
    if (!odd || !round) return 'bola'; const k = (round - 1) % 6, r = rng(seed + 1000 * Math.floor((round - 1) / 6)), l = [...ODD, 'bola'];
    for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l[k];
  }
  // Emak nyebrang: mulai ronde kedua, di sekitar sepertiga ronde ada Emak berdiri di depan gawang. Dua tendangan dalam satu ronde sama-sama kena, cuma letaknya beda
  const MAK_Z = 4.6, MAK_W = .42;
  function emak(seed, n) { const c = n >> 1; if (!c || rng(seed + c * 104729)() > .36) return null; const r = rng(seed + n * 52361 + 11); r(); return { x: Math.round((r() * 2.2 - 1.1) * 100) / 100, s: r() < .5 ? -1 : 1 }; }
  // Apakah tendangan ke titik x (di garis gawang) menabrak Emak
  const blocked = (mak, x) => !!mak && Math.abs(x * (1 - MAK_Z / SPOT) - mak.x) < MAK_W;
  // k = {x, y, p, lem}, d = {x, y}, mak = hasil emak() atau null kalau gangguannya dimatikan
  function solve(k, d, kind, seed, n, mak = emak(seed, n)) {
    const B = BALLS[kind], r = rng(seed + n * 7919), [a, b] = SWEET, p = clamp(k.p, 0, 1); let x = k.x, y = k.y;
    x += (r() - .5) * 2 * (.1 + B.wob); y += (r() - .5) * (.14 + B.wob);
    if (p > b && !B.light) { const e = (p - b) / (1 - b); y += e * 2.7; x *= 1 + e * .3; }
    if (p < a) y *= .55 + .45 * p / a;
    y = Math.max(.14, y); if (B.light) { x = clamp(x, -W + .2, W - .2); y = Math.min(y, H - .2); }
    const o = { x, y, p, kind, n, k, d, mak, T: mix(1.3, .5, p) / B.speed, part: '', pick: r(), pick2: r() };
    const ax = Math.abs(x); if (y < H + .9 && blocked(mak, x)) return { ...o, type: 'emak' };
    if ((Math.abs(ax - W) < .1 && y < H + .1) || (Math.abs(y - H) < .1 && ax < W + .1)) return { ...o, type: 'post' };
    if (y > H) return { ...o, type: 'over' }; if (ax > W) return { ...o, type: 'wide' };
    // Tendangan pelan lebih gampang dijangkau
    const K = mix(1.32, .92, p) * B.reach * (k.lem ? .58 : 1), q = Math.hypot((x - d.x) / (1.12 * K), (y - d.y) / (.92 * K)), foot = Math.abs(x - d.x * .35) < .36 * K && y < .6 * K;
    if (q < 1) return { ...o, type: 'save', part: q < .5 ? 'tangan' : ['muka', 'perut', 'pantat', 'tangan'][Math.floor(r() * 4)] };
    if (foot) return { ...o, type: 'save', part: 'kaki' };
    return { ...o, type: 'goal' };
  }
  // Pemenang: 0, 1, atau null kalau belum pasti. res = [hasil pemain 0, hasil pemain 1]
  function winner(res, N) {
    const [a, b] = res.map(l => l.filter(Boolean).length), [la, lb] = res.map(l => l.length);
    if (la < N || lb < N) { if (a > b + Math.max(0, N - lb)) return 0; if (b > a + Math.max(0, N - la)) return 1; return null; }
    return la === lb && a !== b ? (a > b ? 0 : 1) : null;
  }
  return { W, H, SPOT, SWEET, BALLS, ODD, PRANKS, clamp, mix, rng, zone, ballFor, emak, blocked, MAK_Z, solve, winner };
})();
