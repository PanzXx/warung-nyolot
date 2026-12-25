// Fisika bilyar: meja warung 7 kaki (1980 x 990 mm), bola R 28,575 mm (ukuran bola sungguhan). Bola berputar 3D (kecepatan v + putaran w),
// jadi gesekan luncur, gelinding, putaran atas/bawah (draw/follow), dan putaran samping (english) semuanya ikut dihitung.
// Di dalam langkah hanya + - * / dan akar (tanpa sin, cos, atau Math.random), supaya dua HP yang menjalankan tembakan yang
// sama menghasilkan posisi yang sama. Dipakai juga oleh bot untuk mencoba tembakan sebelum memilih.
const Fisika = (() => {
  const W = 1980, H = 990, R = 28.575, G = 9810, DT = 1 / 800, TMAX = 14, VCUE = 7400;
  const MU_S = .2, MU_R = .026, SPIN_K = 26, E_BOLA = .95, MU_BOLA = .06, E_REL = .78, MU_REL = .2, HC = .33 * R, IIN = 2.5 / (R * R); // IIN = 1/I untuk m = 1
  const sqrt = Math.sqrt;
  // Mulut lubang: ujung bantalan berhenti di CS (sudut) dan CT (tengah) dari pusatnya, lalu dindingnya miring masuk ke lubang.
  const CS = 86, CT = 66, FX = .743, FY = .669, FL = 64, TX = .22, TY = .9755, TL = 58;
  const LUBANG = [[-20, -20, 60], [W / 2, -36, 58], [W + 20, -20, 60], [-20, H + 20, 60], [W / 2, H + 36, 58], [W + 20, H + 20, 60]]; // [x, y, jari-jari jatuh]
  const MULUT = [[20, 20], [W / 2, 4], [W - 20, 20], [20, H - 20], [W / 2, H - 4], [W - 20, H - 20]]; // titik bidik tiap lubang
  // Bantalan = 6 sisi hidung + 12 dinding mulut, semuanya ruas garis [x0, y0, x1, y1]
  const BANTAL = [];
  for (const y of [0, H]) {
    const o = y ? 1 : -1; BANTAL.push([CS, y, W / 2 - CT, y], [W / 2 + CT, y, W - CS, y]);
    for (const m of [1, -1]) BANTAL.push([W / 2 - m * CT, y, W / 2 - m * (CT - TX * TL), y + o * TY * TL]);
    for (const x of [0, W]) { const q = x ? 1 : -1; BANTAL.push([x - q * CS, y, x - q * (CS - FX * FL), y + o * FY * FL], [x, y - o * CS, x + q * FY * FL, y - o * (CS - FX * FL)]); }
  }
  for (const x of [0, W]) BANTAL.push([x, CS, x, H - CS]);
  // Tenaga stik 0..1 ke kecepatan. Melengkung, supaya tembakan pelan gampang diatur. daya() kebalikannya.
  const laju = p => p <= 0 ? 0 : 130 + (VCUE - 130) * p * (.3 + .7 * p);
  const daya = v => { const k = Math.max(0, (v - 130) / (VCUE - 130)); return Math.min(1, (sqrt(.09 + 2.8 * k) - .3) / 1.4); };

  // Gelinding dan luncur. Bola luncur ditarik gesekan sampai berhenti meluncur, lalu menggelinding dengan gesekan gelinding kecil.
  function gulir(b, dt) {
    let ux = b.vx - R * b.wy, uy = b.vy + R * b.wx; const us = sqrt(ux * ux + uy * uy);
    if (us > 1e-7) {
      ux /= us; uy /= us;
      const ts = us / (3.5 * MU_S * G); // waktu sampai luncur berhenti
      const tf = ts < dt ? ts : dt;
      b.vx -= MU_S * G * ux * tf; b.vy -= MU_S * G * uy * tf;
      b.wx -= 2.5 * MU_S * G * uy * tf / R; b.wy += 2.5 * MU_S * G * ux * tf / R;
      if (ts >= dt) return; // masih meluncur sepanjang langkah ini
      dt -= ts;
    }
    const sp = sqrt(b.vx * b.vx + b.vy * b.vy), k = sp > 0 ? Math.max(0, sp - MU_R * G * dt) / sp : 0;
    b.vx *= k; b.vy *= k; b.wx = -b.vy / R; b.wy = b.vx / R; // syarat gelinding: titik sentuh diam
  }

  // Pantulan bantalan. (nx, ny) = arah masuk meja dari bantalan. Titik sentuh ada di HC di atas tengah bola.
  function bantal(b, nx, ny) {
    const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
    const jn = -(1 + E_REL) * vn; b.vx += jn * nx; b.vy += jn * ny;
    const rx = -R * nx, ry = -R * ny, rz = HC, Jx = jn * nx, Jy = jn * ny;
    b.wx += IIN * (-rz * Jy); b.wy += IIN * (rz * Jx); b.wz += IIN * (rx * Jy - ry * Jx); // putaran dari pantulan
    const tx = -ny, ty = nx, ux = b.vx + (b.wy * rz - b.wz * ry), uy = b.vy + (b.wz * rx - b.wx * rz);
    const s = ux * tx + uy * ty, rtx = -rz * ty, rty = rz * tx, rtz = rx * ty - ry * tx, k = 1 + IIN * (rtx * rtx + rty * rty + rtz * rtz);
    let jt = -s / k; const lim = MU_REL * jn; if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
    b.vx += jt * tx; b.vy += jt * ty; b.wx += IIN * jt * rtx; b.wy += IIN * jt * rty; b.wz += IIN * jt * rtz;
    return jn;
  }

  // Tabrakan dua bola: normal (memantul) dan gesek sepanjang sentuhan (bisa memindahkan putaran samping = throw)
  function bolaBola(a, b, ev, t) {
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || d2 === 0) return;
    const d = sqrt(d2), nx = dx / d, ny = dy / d, ov = 2 * R - d;
    a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn <= 0) return;
    const jn = (1 + E_BOLA) * vn / 2;
    a.vx -= jn * nx; a.vy -= jn * ny; b.vx += jn * nx; b.vy += jn * ny;
    const tx = -ny, ty = nx, s = (a.vx * tx + a.vy * ty + R * a.wz) - (b.vx * tx + b.vy * ty - R * b.wz);
    let jt = -s / 7; const lim = MU_BOLA * jn; if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
    a.vx += jt * tx; a.vy += jt * ty; b.vx -= jt * tx; b.vy -= jt * ty;
    a.wz += IIN * jt * R; b.wz += IIN * jt * R;
    ev.push({ k: 'b', t, a: a.id, b: b.id, v: jn });
  }

  // Bola di pinggir: jatuh ke lubang, atau memantul di ruas bantalan terdekat (ujung ruas = sudut mulut lubang)
  function tepi(q, ev, t) {
    const luar = q.x < -45 || q.x > W + 45 || q.y < -45 || q.y > H + 45; let pk = -1, dekat = 1e18;
    for (let k = 0; k < 6; k++) { const L = LUBANG[k], ex = q.x - L[0], ey = q.y - L[1], d2 = ex * ex + ey * ey; if ((d2 < L[2] * L[2] || luar) && d2 < dekat) { dekat = d2; pk = k; } }
    if (pk >= 0) { ev.push({ k: 'p', t, a: q.id, pk, v: sqrt(q.vx * q.vx + q.vy * q.vy), vx: q.vx, vy: q.vy }); q.on = false; q.vx = q.vy = q.wx = q.wy = q.wz = 0; return; }
    for (const s of BANTAL) {
      const vx = s[2] - s[0], vy = s[3] - s[1]; let u = ((q.x - s[0]) * vx + (q.y - s[1]) * vy) / (vx * vx + vy * vy); u = u < 0 ? 0 : u > 1 ? 1 : u;
      const dx = q.x - s[0] - vx * u, dy = q.y - s[1] - vy * u, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 === 0) continue;
      const d = sqrt(d2), nx = dx / d, ny = dy / d; q.x += nx * (R - d); q.y += ny * (R - d);
      const j = bantal(q, nx, ny); if (j > 0) ev.push({ k: 'c', t, a: q.id, v: j });
    }
  }

  // Bola putih b dipukul stik. tem = tembakan seperti di sim()
  function pukul(b, tem) {
    const dl = sqrt(tem.dx * tem.dx + tem.dy * tem.dy) || 1, dx = tem.dx / dl, dy = tem.dy / dl, v0 = laju(tem.v); if (!(v0 > 0)) return;
    b.vx = v0 * dx; b.vy = v0 * dy; const dsp = (tem.sx || 0) * .5 * R, dsv = (tem.sy || 0) * .5 * R;
    b.wx = -IIN * dsv * v0 * dy; b.wy = IIN * dsv * v0 * dx; b.wz = -IIN * v0 * dsp;
  }

  // Simulasi satu tembakan. bola[i] = {x, y, on} dengan indeks = id (0 = bola putih). tem = {dx, dy, v (0-1), sx, sy, cx?, cy?}
  // sx, sy = titik sentuh stik di bola putih (-1..1): sx kanan/kiri, sy atas (+ = ikutan), bawah (- = tarikan).
  // opt.henti(kejadian) = true menghentikan simulasi di tengah jalan (hasilnya null), supaya percobaan yang sudah pasti gagal tidak dihitung sampai habis
  function sim(bola, tem, opt) {
    const dt = opt && opt.dt || DT, tmax = opt && opt.tmax || TMAX, b = bola.map((o, i) => ({ id: i, x: o.x, y: o.y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: o.on !== false }));
    const ev = [], c = b[0];
    if (tem.cx !== undefined) { c.x = tem.cx; c.y = tem.cy; c.on = true; }
    if (c.on) pukul(c, tem); const henti = opt && opt.henti; let cek = 0;
    let t = 0; const maxSteps = Math.ceil(tmax / dt), rec = opt && opt.rekam ? [] : null, tiap = Math.max(1, Math.round(1 / (60 * dt)));
    const foto = () => rec.push({ t, p: b.flatMap(q => [q.x, q.y, q.on ? 1 : 0]), w: b.flatMap(q => [q.wx, q.wy, q.wz]) }); if (rec) foto();
    for (let st = 0; st < maxSteps; st++) {
      t += dt;
      for (const q of b) { q.gerak = q.on && (q.vx !== 0 || q.vy !== 0 || q.wx !== 0 || q.wy !== 0 || q.wz !== 0); if (!q.gerak) continue; gulir(q, dt); const s = SPIN_K * dt; q.wz = q.wz > s ? q.wz - s : q.wz < -s ? q.wz + s : 0; }
      for (const q of b) if (q.gerak) { q.x += q.vx * dt; q.y += q.vy * dt; }
      for (const q of b) if (q.gerak && q.on && (q.x < R || q.x > W - R || q.y < R || q.y > H - R)) tepi(q, ev, t); // di tengah meja tidak perlu dicek
      for (let i = 0; i < b.length; i++) if (b[i].on) for (let j = i + 1; j < b.length; j++) if (b[j].on && (b[i].gerak || b[j].gerak)) { const p = b[j].x - b[i].x, q = b[j].y - b[i].y; if (p * p + q * q < 4 * R * R) bolaBola(b[i], b[j], ev, t); }
      if (henti) while (cek < ev.length) if (henti(ev[cek++])) return null;
      if (rec && st % tiap === tiap - 1) foto();
      if (st % 40 === 39) { // berhenti kalau semua sudah diam
        let diam = true;
        for (const q of b) if (q.on) {
          if (q.vx * q.vx + q.vy * q.vy > 1 || (q.wx * q.wx + q.wy * q.wy) * R * R > 1) { diam = false; break; } // pusaran di tempat (wz) tidak ditunggu
        }
        if (diam) { for (const q of b) if (q.on) { q.vx = q.vy = q.wx = q.wy = q.wz = 0; } break; }
      }
    }
    if (rec) foto();
    return { bola: b.map(q => ({ x: q.x, y: q.y, on: q.on })), ev, t, rec };
  }

  // Jalur bidikan: lintasan bola putih sampai kena bola pertama, atau memantul di bantalan (untuk bank shot).
  // Hasil: segmen [{x0,y0,x1,y1}], kena = {id, gx, gy} (posisi bola putih saat menyentuh), arah bola sasaran, arah bola putih setelahnya.
  function jalur(bola, x, y, dx, dy, pantul) {
    const seg = [], lim = 2 * R; let px = x, py = y, vx = dx, vy = dy, left = pantul == null ? 2 : pantul, kena = null, objDir = null, cueDir = null, lubang = false;
    for (let guard = 0; guard < 8; guard++) {
      let best = 1e9, hit = -1, wall = null;
      for (let i = 1; i < bola.length; i++) {
        if (bola[i].on === false) continue;
        const ox = bola[i].x - px, oy = bola[i].y - py, pr = ox * vx + oy * vy, dd = ox * ox + oy * oy - lim * lim;
        if (pr <= 0 && dd > 0) continue; const disc = pr * pr - dd; if (disc < 0) continue;
        const tt = pr - sqrt(disc); if (tt > 1e-6 && tt < best) { best = tt; hit = i; wall = null; }
      }
      const walls = [[vx > 0 ? (W - R - px) / vx : vx < 0 ? (R - px) / vx : 1e9, 'x'], [vy > 0 ? (H - R - py) / vy : vy < 0 ? (R - py) / vy : 1e9, 'y']];
      for (const [tt, ax] of walls) if (tt > 1e-6 && tt < best) { best = tt; hit = -1; wall = ax; }
      if (hit >= 0) {
        const gx = px + vx * best, gy = py + vy * best; seg.push({ x0: px, y0: py, x1: gx, y1: gy }); kena = { id: hit, gx, gy };
        const ox = bola[hit].x - gx, oy = bola[hit].y - gy, od = sqrt(ox * ox + oy * oy) || 1; objDir = { x: ox / od, y: oy / od };
        const dot = vx * objDir.x + vy * objDir.y; let cx = vx - dot * objDir.x, cy = vy - dot * objDir.y; const cl = sqrt(cx * cx + cy * cy);
        cueDir = cl > 1e-6 ? { x: cx / cl, y: cy / cl } : null; break;
      }
      const hx = px + vx * best, hy = py + vy * best, mulut = !!wall && MULUT.some((m, k) => { const dx = hx - m[0], dy = hy - m[1], r = k % 3 === 1 ? 52 : 58; return dx * dx + dy * dy < r * r; });
      if (mulut) lubang = true;
      if (!wall || left <= 0 || mulut) { const ex = px + vx * (best < 1e8 ? best : 4000), ey = py + vy * (best < 1e8 ? best : 4000); seg.push({ x0: px, y0: py, x1: ex, y1: ey }); break; }
      px += vx * best; py += vy * best; seg.push({ x0: px - vx * best, y0: py - vy * best, x1: px, y1: py });
      if (wall === 'x') vx = -vx; else vy = -vy; left--;
    }
    return { seg, kena, objDir, cueDir, lubang };
  }

  return { W, H, R, G, DT, VCUE, LUBANG, MULUT, BANTAL, CS, CT, sim, jalur, gulir, pukul, bolaBola, SPIN_K, laju, daya, IIN };
})();
if (typeof module !== 'undefined') module.exports = Fisika;
