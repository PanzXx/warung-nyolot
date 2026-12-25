// Semua hitungan yang harus sama di kedua layar: siapa giliran, angin, kabut, lintasan panah, luka, dan seberapa jauh terpental.
// Tidak menyentuh halaman, tidak memakai Math.random, dan tidak membaca jam, jadi bisa dijalankan di Node.
// Panjang kira-kira meter, waktu milidetik. Tiap pemain memakai sudut pandangnya sendiri: dirinya di kiri (x negatif) dan menghadap ke kanan.
const Rules = (() => {
  const HP = 100, LEAD = 3600; // LEAD = hitung mundur sebelum giliran pertama
  const TURN = 20000, GIVEUP = 45000; // batas mikir satu giliran; lawan yang diam selama ini gilirannya dilewati
  const G = 12, SPEED = [6.4, 15.3]; // gravitasi panah; kecepatan lepas dari tarikan terpendek sampai penuh
  const LO = -9.2, HI = -3.8; // pagar belakang dan titik berdiri terdepan
  const DRAW = 600, SHAKE = 5000; // lama tarikan penuh, dan kapan tangan mulai gemetar
  const HOT = 12, BURN = 1.5; // mulai panah ke-13 satu ronde panahnya berapi dan lukanya dikali segini, supaya ronde tidak berlarut-larut
  const FLIP = 750; // lama terpental
  const STEP = 5, LIMIT = [-15, 80];
  // Anggota tubuh. Nomornya dipakai di seluruh game: 0 = tidak kena
  const PART = ['', 'kaki', 'paha', 'lengan', 'perut', 'dada', 'kepala'], HEAD = 6, HURT = [0, 8, 14, 12, 20, 26, 40], PUSH = [0, 1.2, 1.4, 1.3, 1.8, 2.2, 2.7];
  // Halangan di tengah memaksa panah melambung. Tanpa itu, satu bidikan mendatar kena di hampir semua jarak
  const MAPS = {
    sawah: { name: 'Sawah', wind: 1.2, wall: { w: .4, h: 3 }, note: 'Angin sepoi-sepoi, lewati jeraminya' },
    gang: { name: 'Gang', wind: 1, wall: { w: .36, h: 3.6 }, note: 'Temboknya tinggi, tembak melambung' },
    pantai: { name: 'Pantai', wind: 1.9, wall: { w: .38, h: 3 }, note: 'Anginnya ngamuk' },
    kuburan: { name: 'Kuburan', wind: 1.2, wall: { w: .42, h: 3.3 }, fog: true, note: 'Kabut datang, lawan hilang' },
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 1, 0xC2B2AE35); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); return (h ^ (h >>> 13)) >>> 0; };
  const roll = (a, b) => hash(a, b) / 4294967296, cm = v => Math.round(v * 100) / 100;

  // E = keadaan ronde: { seed, k (nomor ronde), map }. i = panah ke berapa di ronde ini, dari 0. 'acak' memutar semua map tanpa mengulang yang barusan
  const mapOf = (pick, seed, k) => MAPS[pick] ? pick : Object.keys(MAPS)[(hash(seed, 7) + k * (hash(seed, 8) % 2 ? 1 : 3)) % 4];
  const turn = (E, i) => (E.seed + E.k + i) % 2; // siapa yang memanah: 0 = pembuat room, 1 = tamunya. Yang mulai duluan diundi, lalu bergantian tiap ronde. Rumus yang sama ada di firebase-rules.json
  const wind = (E, i) => { const r = roll(E.seed + 31 * E.k, i) * 2 - 1; return Math.sign(r) * (.15 + .85 * Math.abs(r)) * MAPS[E.map].wind; }; // percepatan ke samping, positif ke kanan menurut pembuat room. Ganti tiap giliran
  const fog = (E, i) => MAPS[E.map].fog && i > 1 && hash(E.seed + E.k, 70 + (i >> 1)) % 5 < 3 ? 1 : 0; // dua giliran berurutan selalu sama, supaya adil
  // Ayam iseng: di sebagian giliran ada ayam terbang di atas halangan, dan panah yang lewat di dekatnya ditangkis. Selalu persis di tengah dan sama untuk dua giliran berurutan, supaya adil
  const hen = (E, i) => { const n = 300 + (i >> 1); return i < 2 || hash(E.seed + 5 * E.k, n) % 5 ? null : { x: 0, y: MAPS[E.map].wall.h + 1.1 + 1.3 * roll(E.seed + 3 * E.k, n), r: .8 }; };
  const startX = (E, who) => cm(-4.4 - 2.6 * roll(E.seed + 17 * E.k, 50 + who));

  // Badan { x, to, t, z, bump }: mulai waktu t terpental dari x ke `to`. Di luar itu diam di `to`
  const stand = x => ({ x, to: x, t: -9e9, z: 0, bump: false });
  function pose(b, t) {
    const u = clamp((t - b.t) / FLIP, 0, 1), up = b.z === HEAD ? 1.25 : .75; if (u >= 1) return { x: b.to, y: 0, u: 1, z: 0 };
    if (!b.bump) return { x: mix(b.x, b.to, u), y: Math.max(0, 4 * up * u * (1 - u)), u, z: b.z };
    const w = u * 2 % 1; return { x: u < .5 ? mix(b.x, LO - .25, w) : mix(LO - .25, b.to, w), y: 4 * up * .7 * w * (1 - w), u, z: b.z }; // mental ke pagar dulu, lalu balik
  }
  // Terpental ke belakang. Makin parah lukanya dan makin kencang panahnya, makin jauh. Kalau mentok pagar, memantul jauh ke depan
  function knock(E, i, x, z, p) { const r = roll(E.seed + E.k, 900 + i), n = x - PUSH[z] * (.6 + .4 * p) * (.85 + .3 * r); return n >= LO ? { to: cm(n), bump: false } : { to: cm(Math.max(x + 1.9 + .8 * r, LO + 4 * r) > HI ? LO + .2 + .8 * r : Math.max(x + 1.9 + .8 * r, LO + 4 * r)), bump: true }; } // selalu pindah jauh, supaya bidikan yang sama jarang kena dua kali

  // Bagian badan yang kena. dx dan y diukur dari telapak kaki sasaran, dx negatif = sisi yang menghadap penembak
  const SKULL = .3, CROWN = 1.93, NECK = 1.52;
  function zone(dx, y) {
    if (dx * dx + (y - CROWN) ** 2 < SKULL * SKULL) return HEAD; if (y < 0 || y >= NECK) return 0; if (dx < -.24 && dx > -.46 && y > .98 && y < 1.24) return 3;
    const w = Math.abs(dx); return y < .38 ? (w < .28 ? 1 : 0) : y < .74 ? (w < .28 ? 2 : 0) : w < .37 ? (y < 1.06 ? 4 : 5) : 0;
  }
  const hurt = (z, i) => Math.min(HP, Math.round(HURT[z] * (i >= HOT ? BURN : 1)));

  // ---------- panah ----------
  const grip = (x, a) => { const r = a * Math.PI / 180; return { x: x + .62 * Math.cos(r), y: 1.36 + .62 * Math.sin(r) }; }; // titik lepas panah
  function arrow(t, x, a, p, ax, i) { const v = mix(...SPEED, p), r = a * Math.PI / 180; return { t, ...grip(x, a), vx: v * Math.cos(r), vy: v * Math.sin(r), ax, hot: i >= HOT }; } // a derajat, p tarikan 0..1, ax angin menurut penembak
  const at = (A, t) => { const u = (t - A.t) / 1000; return { x: A.x + A.vx * u + A.ax * u * u / 2, y: A.y + A.vy * u - G * u * u / 2, vx: A.vx + A.ax * u, vy: A.vy - G * u }; };
  // Terbangkan panah sampai selesai. fx = tempat sasaran menurut penembak (null = tidak ada), bird = ayam dari hen(). Sasarannya diam, jadi hasilnya sudah pasti sejak dilepas
  function fly(A, fx, map, bird) {
    const W = MAPS[map].wall; for (let n = 1; n < 2000; n++) {
      const T = A.t + n * STEP, p = at(A, T), z = fx == null ? 0 : zone(p.x - fx, p.y); if (W && Math.abs(p.x) < W.w && p.y < W.h) return { ...p, t: T, kind: 'wall', z: 0 };
      if (bird && p.x * p.x + (p.y - bird.y) ** 2 < bird.r * bird.r) return { ...p, t: T, kind: 'ayam', z: 0 };
      if (z) return { ...p, t: T, kind: 'body', z }; if (p.y <= 0) return { ...p, y: 0, t: T, kind: 'land', z: 0 }; if (Math.abs(p.x) > 17) return { ...p, t: T, kind: 'gone', z: 0 };
    }
    return { ...at(A, A.t + 9000), t: A.t + 9000, kind: 'gone', z: 0 };
  }
  // Sudut supaya panah dari titik f melewati titik g dengan tarikan p. high = lintasan melambung. null kalau tidak sampai
  function solve(f, g, p, ax, high) {
    const v = mix(...SPEED, p), dx = g.x - f.x;
    const miss = a => { const r = a * Math.PI / 180, vx = v * Math.cos(r), D = vx * vx + 2 * ax * dx, u = Math.abs(ax) < 1e-6 ? dx / vx : D < 0 ? -1 : (Math.sqrt(D) - vx) / ax; return u > 0 ? f.y + v * Math.sin(r) * u - G * u * u / 2 - g.y : -1e3; };
    let best = null; for (let a = LIMIT[0]; a < LIMIT[1]; a++) { const m = miss(a), n = miss(a + 1); if (m === -1e3 || n === -1e3 || m * n > 0) continue; let lo = a, hi = a + 1; for (let i = 0; i < 22; i++) { const c = (lo + hi) / 2; if (miss(c) * m > 0) lo = c; else hi = c; } best = lo; if (!high) break; }
    return best;
  }
  return { HP, LEAD, TURN, GIVEUP, G, SPEED, LO, HI, DRAW, SHAKE, STEP, HOT, FLIP, LIMIT, MAPS, PART, HEAD, HURT, clamp, mix, smooth, hash, roll, mapOf, turn, wind, fog, hen, startX, stand, pose, knock, zone, hurt, grip, arrow, at, fly, solve };
})();
if (typeof module !== 'undefined') module.exports = Rules;
