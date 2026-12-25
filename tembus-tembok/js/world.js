// Aturan & geometri murni (tanpa grafis). Koordinat lokal tiap pulau:
// x = menyamping, y = tinggi, tembok di z=0, pemain berdiri di z=PZ (belakang tembok).
const World = (() => {
  const D = 60, PZ = 0.9, EYE = 1.55, LIM = 9.6, MAX_HOLES = 32, HOLE_R = 0.2;
  const COUNT_T = 3, TIMES = [15, 30, 45, 60], MAX_AMMO = 6;
  // Kena = mati = +1 poin. DIE_T = lama adegan mati biasa, CELE_T = lama selebrasi sesudahnya.
  // FROG_P = peluang suara kodok ketawa; kalau muncul, adegan matinya slow-mo selama FROG_T (sepanjang suaranya)
  const DIE_T = 2.5, CELE_T = 5.5, FROG_P = .5, FROG_T = 4, RUN = 4.3, CRAWL = 2.3, REPLAY_T = 3.8, STREAK = 3, TARGETS = [3, 5, 10];
  const PARTS = ['head', 'body', 'arm', 'leg'];

  let map = MAPS[0], solids = map.solids, props = map.props, cover = [];
  const inRect = (x, y, r) => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
  const inWall = (x, y) => solids.some(r => inRect(x, y, r));
  const inProp = (x, y) => props.some(p => Math.abs(x - p.x) <= p.w / 2 && y >= 0 && y <= p.h);
  const inHole = (x, y, holes) => holes.some(h => Math.hypot(h.x - x, h.y - y) < h.r);

  // Apakah penembak bisa melihat pemain di posisi ini?
  function visible(x, c, holes) {
    const ys = [1.55 - 0.53 * c, 1.1 - 0.47 * c, 0.45 - 0.2 * c];
    for (const y of ys) for (const dx of [-0.18, 0, 0.18]) {
      const px = x + dx;
      if (inProp(px, y)) continue;
      if (!inWall(px, y) || inHole(px, y, holes)) return true;
    }
    return false;
  }

  const mix = (a, b, t) => a + (b - a) * t;
  // dx, y relatif terhadap kaki pemain; c = 0 berdiri .. 1 jongkok; big = sedang dihukum kepala gede
  function hitPart(dx, y, c, big) {
    const a = Math.abs(dx);
    if (Math.hypot(dx, y - mix(1.55, 1.02, c) - (big ? .12 : 0)) < (big ? .36 : .21)) return 'head';
    const hip = mix(0.85, 0.44, c), top = mix(1.38, 0.86, c);
    if (y >= hip && y <= top) { if (a < 0.22) return 'body'; if (a < 0.38) return 'arm'; }
    if (y >= 0 && y < hip && a < mix(0.25, 0.32, c)) return 'leg';
    return null;
  }
  // Titik bidik di bidang tembok -> titik di bidang pemain (sedikit di belakang tembok)
  function project(ax, ay) {
    const k = 1 + PZ / (D + PZ);
    return { x: ax * k, y: EYE + (ay - EYE) * k };
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Kedua pemain menghitung item yang sama dari seed + nomor giliran
  function items(seed, n) {
    const r = rng(seed + n * 7919);
    const spots = [-8.9, -6.4, -4.2, -2.5, 2.5, 4.2, 6.4, 8.9];
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    const kinds = ['cash', 'cash'];
    if (r() < 0.65) kinds.push('ammo');
    if (r() < 0.4) kinds.push('cash');
    if (r() < 0.55) kinds.push(['fart', 'blur', 'ice'][Math.floor(r() * 3)]); // item iseng, lihat tricks.js
    return kinds.map((k, i) => ({ k, x: spots[i], taken: false }));
  }
  // Tinggi pasir di posisi mana pun (dipakai pulau, air, dan ragdoll)
  function landY(x, z) {
    const e = Math.hypot(x / 15.5, (z - 1) / 9.5), k = clamp((e - .72) / .38, 0, 1);
    return -k * k * (3 - 2 * k) * 2.4 + (e > .6 ? Math.sin(x * .9) * Math.cos(z * 1.1) * .1 : 0);
  }
  // Ganti map. cover = tempat aman untuk bot: c 1 berarti harus jongkok
  function setMap(id) {
    map = mapById(id); solids = map.solids; props = map.props; cover = [];
    for (let x = -9.1; x < 9.2; x += .35) { if (!visible(x, 0, [])) cover.push({ x, c: 0 }); else if (!visible(x, 1, [])) cover.push({ x, c: 1 }); }
  }
  // Kecepatan lari berikutnya. Di map licin badan butuh waktu untuk ngegas dan ngerem
  const slide = (v, want, dt, ice) => map.slip || ice ? v + (want - v) * (1 - Math.exp(-dt * 3.2)) : want;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  setMap(MAPS[0].id);

  return { D, PZ, EYE, LIM, MAX_HOLES, HOLE_R, COUNT_T, TIMES, MAX_AMMO, DIE_T, CELE_T, FROG_P, FROG_T, REPLAY_T, STREAK, RUN, CRAWL, TARGETS, PARTS, landY,
    setMap, get map() { return map; }, slide, get cover() { return cover; }, inWall, inProp, inHole, visible, hitPart, project, rng, items, clamp, mix };
})();
