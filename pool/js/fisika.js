// Fisika bilyar: meja warung 7 kaki (1980 x 990 mm), bola R 28,575 mm (ukuran bola sungguhan). Bola berputar 3D (kecepatan v + putaran w),
// jadi gesekan luncur, gelinding, putaran atas/bawah (draw/follow), dan putaran samping (english) semuanya ikut dihitung.
// Gerak luncur dan gelinding dihitung dengan rumus eksak (percepatan tetap), dan saat sentuh dicari persis di tengah langkah,
// jadi sudut potong dan sudut pantul tidak tergantung besar langkahnya. Angka gesekan mengikuti ukuran meja sungguhan.
// Di dalam langkah hanya + - * / dan akar (tanpa sin, cos, atau Math.random), supaya dua HP yang menjalankan tembakan yang
// sama menghasilkan posisi yang sama. Dipakai juga oleh bot untuk mencoba tembakan sebelum memilih.
const Fisika = (() => {
  const W = 1980, H = 990, R = 28.575, G = 9810, DT = 1 / 800, TMAX = 20, VCUE = 7400;
  // MU_S luncur, MU_R gelinding, SPIN_K pusaran di tempat (rad/dtk2), HS dan HK = letak hidung bantalan (0,27 R di atas tengah bola)
  const MU_S = .2, MU_R = .013, SPIN_K = 10.9, E_BOLA = .95, MU_REL = .2, HS = .27, HK = Math.sqrt(1 - HS * HS), IIN = 2.5 / (R * R); // IIN = 1/I untuk m = 1
  const gesekBola = v => { const x = 1.088e-3 * v; return .01 + .108 / (1 + x + x * x / 2 + x * x * x / 6); }; // makin pelan geseknya makin lengket (hasil ukur Alciatore; e^-x didekati pecahan)
  const lentur = v => { const e = .88 - 4e-5 * v; return e < .6 ? .6 : e; }; // bantalan makin keras dihantam makin banyak menyerap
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

  // Gelinding dan luncur selama dt, sekaligus memindahkan bolanya. Bola luncur ditarik gesekan sampai berhenti meluncur,
  // lalu menggelinding dengan gesekan gelinding kecil. Jaraknya v t - a t t / 2, tanpa pembulatan langkah.
  function gulir(b, dt) {
    let ux = b.vx - R * b.wy, uy = b.vy + R * b.wx; const us = sqrt(ux * ux + uy * uy);
    if (us > 1e-7) {
      ux /= us; uy /= us;
      const ts = us / (3.5 * MU_S * G); // waktu sampai luncur berhenti
      const tf = ts < dt ? ts : dt, dv = MU_S * G * tf;
      b.x += b.vx * tf - dv * ux * tf / 2; b.y += b.vy * tf - dv * uy * tf / 2;
      b.vx -= dv * ux; b.vy -= dv * uy;
      b.wx -= 2.5 * dv * uy / R; b.wy += 2.5 * dv * ux / R;
      if (ts >= dt) return; // masih meluncur sepanjang langkah ini
      dt -= ts;
    }
    const sp = sqrt(b.vx * b.vx + b.vy * b.vy);
    if (sp > 0) { const a = MU_R * G, tb = sp / a < dt ? sp / a : dt, k = (sp - a * tb) / sp, s = tb * (1 + k) / 2; b.x += b.vx * s; b.y += b.vy * s; b.vx *= k; b.vy *= k; }
    b.wx = -b.vy / R; b.wy = b.vx / R; // syarat gelinding: titik sentuh diam
  }
  const pusar = (b, dt) => { const s = SPIN_K * dt; b.wz = b.wz > s ? b.wz - s : b.wz < -s ? b.wz + s : 0; };

  // Pantulan bantalan. (nx, ny) = arah masuk meja dari bantalan. Hidung bantalan menyentuh bola sedikit di atas tengahnya, jadi
  // dorongannya miring ke bawah (ditahan meja) dan geseknya bekerja dua arah: sepanjang bantalan dan naik turun.
  function bantal(b, nx, ny) {
    const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
    const jn = -(1 + lentur(-vn)) * vn / HK, tx = -ny, ty = nx, rx = -R * HK * nx, ry = -R * HK * ny, rz = R * HS;
    const ux = b.vx + b.wy * rz - b.wz * ry, uy = b.vy + b.wz * rx - b.wx * rz, uz = b.wx * ry - b.wy * rx;
    const st = ux * tx + uy * ty, sk = (ux * nx + uy * ny) * HS + uz * HK, us = sqrt(st * st + sk * sk);
    b.vx += jn * HK * nx; b.vy += jn * HK * ny;
    if (us > 1e-9) {
      const lim = MU_REL * jn, j = us * 2 / 7 < lim ? us * 2 / 7 : lim, jt = -j * st / us, jk = -j * sk / us;
      const Jx = jt * tx + jk * HS * nx, Jy = jt * ty + jk * HS * ny, Jz = jk * HK;
      b.vx += Jx; b.vy += Jy; b.wx += IIN * (ry * Jz - rz * Jy); b.wy += IIN * (rz * Jx - rx * Jz); b.wz += IIN * (rx * Jy - ry * Jx);
    }
    return jn;
  }

  // Berapa detik yang lalu dua bola yang sekarang tumpang tindih itu mulai bersentuhan. -1 = sudah menempel sejak langkah sebelumnya
  function sejakSentuh(a, b, dt) {
    const px = b.x - a.x, py = b.y - a.y, wx = b.vx - a.vx, wy = b.vy - a.vy, w2 = wx * wx + wy * wy; if (w2 < 1e-9) return -1;
    const pw = px * wx + py * wy, t = (pw + sqrt(pw * pw - w2 * (px * px + py * py - 4 * R * R))) / w2; return t <= dt ? t : -1;
  }
  // Tabrakan dua bola: normal (memantul) dan gesek di titik sentuh. Geseknya membelokkan bola sasaran (throw) dan menularkan
  // putaran samping maupun putaran gelinding. Bolanya dimundurkan ke saat sentuh yang persis, dipantulkan, lalu dimajukan lagi.
  function bolaBola(a, b, ev, t, lalu) {
    lalu = lalu > 0 ? lalu : 0; a.x -= a.vx * lalu; a.y -= a.vy * lalu; b.x -= b.vx * lalu; b.y -= b.vy * lalu;
    const dx = b.x - a.x, dy = b.y - a.y, d = sqrt(dx * dx + dy * dy); if (d === 0) return false;
    const nx = dx / d, ny = dy / d, ov = (2 * R + 1e-6 - d) / 2; if (ov > 0) { a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; }
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, kena = vn > 0;
    if (kena) {
      const jn = (1 + E_BOLA) * vn / 2, tx = -ny, ty = nx, s = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty + R * (a.wz + b.wz), z = R * ((a.wx + b.wx) * ny - (a.wy + b.wy) * nx), u = sqrt(s * s + z * z);
      a.vx -= jn * nx; a.vy -= jn * ny; b.vx += jn * nx; b.vy += jn * ny;
      if (u > 1e-9) {
        const lim = gesekBola(u) * jn, j = u / 7 < lim ? u / 7 : lim, jt = -j * s / u, jz = -j * z / u;
        a.vx += jt * tx; a.vy += jt * ty; b.vx -= jt * tx; b.vy -= jt * ty; const q = IIN * R;
        a.wx += q * ny * jz; a.wy -= q * nx * jz; a.wz += q * jt; b.wx += q * ny * jz; b.wy -= q * nx * jz; b.wz += q * jt;
      }
      ev.push({ k: 'b', t: t - lalu, a: a.id, b: b.id, v: jn });
    }
    a.x += a.vx * lalu; a.y += a.vy * lalu; b.x += b.vx * lalu; b.y += b.vy * lalu; return kena;
  }

  // Bola di pinggir: jatuh ke lubang, atau memantul di ruas bantalan terdekat (ujung ruas = sudut mulut lubang)
  function tepi(q, ev, t, dt, tutup) {
    const luar = q.x < -45 || q.x > W + 45 || q.y < -45 || q.y > H + 45; let pk = -1, dekat = 1e18;
    for (let k = 0; k < 6; k++) { const L = LUBANG[k], ex = q.x - L[0], ey = q.y - L[1], d2 = ex * ex + ey * ey; if ((d2 < L[2] * L[2] || luar) && d2 < dekat) { dekat = d2; pk = k; } }
    if (pk >= 0 && tutup && !luar) { const L = LUBANG[pk], d = sqrt(dekat) || 1, nx = (L[0] - q.x) / d, ny = (L[1] - q.y) / d, vn = q.vx * nx + q.vy * ny; if (vn > 0) { q.vx -= 1.8 * vn * nx; q.vy -= 1.8 * vn * ny; q.x -= nx * 2; q.y -= ny * 2; ev.push({ k: 'c', t, a: q.id, v: vn }); } } else if (pk >= 0) { ev.push({ k: 'p', t, a: q.id, pk, v: sqrt(q.vx * q.vx + q.vy * q.vy), vx: q.vx, vy: q.vy }); q.on = false; q.vx = q.vy = q.wx = q.wy = q.wz = 0; return; }
    for (const s of BANTAL) {
      const vx = s[2] - s[0], vy = s[3] - s[1], l2 = vx * vx + vy * vy; let u = ((q.x - s[0]) * vx + (q.y - s[1]) * vy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const dx = q.x - s[0] - vx * u, dy = q.y - s[1] - vy * u, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 === 0) continue;
      const d = sqrt(d2); let nx = dx / d, ny = dy / d; const vn = q.vx * nx + q.vy * ny, lalu = vn < 0 ? Math.min(dt, (d - R) / vn) : 0; // mundur ke saat sentuhnya
      q.x -= q.vx * lalu; q.y -= q.vy * lalu; if (u === 0 || u === 1) { const ex = q.x - s[0] - vx * u, ey = q.y - s[1] - vy * u, e = sqrt(ex * ex + ey * ey) || 1; nx = ex / e; ny = ey / e; }
      const j = bantal(q, nx, ny); if (j > 0) ev.push({ k: 'c', t: t - lalu, a: q.id, v: j });
      q.x += q.vx * lalu; q.y += q.vy * lalu; const sisa = R + 1e-6 - ((q.x - s[0] - vx * u) * nx + (q.y - s[1] - vy * u) * ny); if (sisa > 0) { q.x += nx * sisa; q.y += ny * sisa; }
    }
  }

  // Bola putih b dipukul stik. tem = tembakan seperti di sim()
  function pukul(b, tem) {
    const dl = sqrt(tem.dx * tem.dx + tem.dy * tem.dy) || 1, dx = tem.dx / dl, dy = tem.dy / dl, ox = (tem.sx || 0) * .5, oy = (tem.sy || 0) * .5, v0 = laju(tem.v) * 1.3 / (1.3 + 2.5 * (ox * ox + oy * oy)); if (!(v0 > 0)) return; // makin ke pinggir, tenaganya makin banyak jadi putaran (stik 3,3 kali berat bola)
    b.vx = v0 * dx; b.vy = v0 * dy; const dsp = ox * R, dsv = oy * R;
    b.wx = -IIN * dsv * v0 * dy; b.wy = IIN * dsv * v0 * dx; b.wz = -IIN * v0 * dsp;
  }

  // Simulasi satu tembakan. bola[i] = {x, y, on} dengan indeks = id (0 = bola putih). tem = {dx, dy, v (0-1), sx, sy, cx?, cy?}
  // sx, sy = titik sentuh stik di bola putih (-1..1): sx kanan/kiri, sy atas (+ = ikutan), bawah (- = tarikan).
  // opt.henti(kejadian) = true menghentikan simulasi di tengah jalan (hasilnya null), supaya percobaan yang sudah pasti gagal tidak dihitung sampai habis
  function sim(bola, tem, opt) {
    const dt = opt && opt.dt || DT, tmax = opt && opt.tmax || (tem.penuh ? 40 : TMAX), b = bola.map((o, i) => ({ id: i, x: o.x, y: o.y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: o.on !== false }));
    const ev = [], c = b[0], pandu = tem.penuh ? Pecah(b, ev) : null;
    if (tem.cx !== undefined) { c.x = tem.cx; c.y = tem.cy; c.on = true; }
    if (c.on) pukul(c, pandu && tem.v < .4 ? { ...tem, v: .4 } : tem); const henti = opt && opt.henti; let cek = 0;
    let t = 0; const maxSteps = Math.ceil(tmax / dt), rec = opt && opt.rekam ? [] : null, tiap = Math.max(1, Math.round(1 / (60 * dt)));
    const foto = () => rec.push({ t, p: b.flatMap(q => [q.x, q.y, q.on ? 1 : 0]), w: b.flatMap(q => [q.wx, q.wy, q.wz]) }); if (rec) foto();
    for (let st = 0; st < maxSteps; st++) {
      t += dt;
      for (const q of b) { q.gerak = q.on && (q.vx !== 0 || q.vy !== 0 || q.wx !== 0 || q.wy !== 0 || q.wz !== 0); if (q.gerak) { gulir(q, dt); pusar(q, dt); } }
      for (const q of b) if (q.gerak && q.on && (q.x < R || q.x > W - R || q.y < R || q.y > H - R)) tepi(q, ev, t, dt, pandu && pandu.tutup(q.id)); // di tengah meja tidak perlu dicek
      for (let kali = 0; kali < 240; kali++) { // yang bersentuhan lebih dulu diselesaikan lebih dulu, lalu dicek lagi: satu tabrakan bisa memicu yang lain
        let A = null, B = null, awal = -2;
        for (let i = 0; i < b.length; i++) if (b[i].on) for (let j = i + 1; j < b.length; j++) if (b[j].on && (b[i].gerak || b[j].gerak)) { const p = b[j].x - b[i].x, q = b[j].y - b[i].y; if (p * p + q * q < 4 * R * R) { const s = sejakSentuh(b[i], b[j], dt); if (s > awal) { awal = s; A = b[i]; B = b[j]; } } }
        if (!A) break; if (bolaBola(A, B, ev, t, awal)) A.gerak = B.gerak = true;
      }
      if (pandu) { pandu.jalan(t); if (t > pandu.akhir + 1.6) { if (rec) foto(); break; } }
      if (henti) while (cek < ev.length) if (henti(ev[cek++])) return null;
      if (rec && st % tiap === tiap - 1) foto();
      if (st % 40 === 39) { // berhenti kalau semua sudah diam
        let diam = true;
        for (const q of b) if (q.on) {
          if (q.vx * q.vx + q.vy * q.vy > 1 || (q.wx * q.wx + q.wy * q.wy) * R * R > 1) { diam = false; break; } // pusaran di tempat (wz) tidak ditunggu
        }
        if (diam && !pandu) { for (const q of b) if (q.on) { q.vx = q.vy = q.wx = q.wy = q.wz = 0; } break; }
      }
    }
    if (rec) foto();
    if (ev.length > 1) ev.sort((p, q) => p.t - q.t);
    return { bola: b.map(q => ({ x: q.x, y: q.y, on: q.on })), ev, t, rec, penuh: !!tem.penuh };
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

  // Arah sesungguhnya sesudah sentuhan pertama, termasuk belokan akibat gesekan dan putaran. Dipakai garis bidik.
  function sesudah(bola, tem) {
    const c = { id: 0, x: bola[0].x, y: bola[0].y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }; if (tem.cx !== undefined) { c.x = tem.cx; c.y = tem.cy; } pukul(c, tem);
    for (let n = 0; n < 6000; n++) {
      gulir(c, DT); pusar(c, DT); if (c.x < R || c.x > W - R || c.y < R || c.y > H - R || c.vx * c.vx + c.vy * c.vy < 1) return null; let kena = null, awal = -2;
      for (let i = 1; i < bola.length; i++) if (bola[i].on !== false) { const p = bola[i].x - c.x, q = bola[i].y - c.y; if (p * p + q * q < 4 * R * R) { const o = { id: i, x: bola[i].x, y: bola[i].y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }, s = sejakSentuh(c, o, DT); if (s > awal) { awal = s; kena = o; } } }
      if (kena) { bolaBola(c, kena, [], 0, awal); return { id: kena.id, x: c.x, y: c.y, vx: c.vx, vy: c.vy, ox: kena.vx, oy: kena.vy }; }
    }
    return null;
  }

  return { W, H, R, G, DT, MU_R, MU_S, VCUE, LUBANG, MULUT, BANTAL, CS, CT, sim, jalur, gulir, pusar, pukul, bolaBola, sejakSentuh, sesudah, laju, daya, IIN };
})();
// Pemandu pecahan penuh: tembakan bertanda `penuh`. Hanya mengubah arah pada saat sentuh, jadi hasilnya tetap sama di dua layar
function Pecah(b, ev) {
  const { W, H, R, LUBANG, MULUT } = Fisika, D = 2 * R, sqrt = Math.sqrt, tuju = new Array(16).fill(-1), sela = new Array(16).fill(0); let baca = 0, sabar = 0, habis = false, akhir = 1e9;
  const sisa = () => { let n = 0; for (let i = 1; i < 16; i++) if (b[i].on && i !== 8) n++; return n; }, laju = q => sqrt(q.vx * q.vx + q.vy * q.vy);
  const lapang = (ax, ay, bx, by, x, y) => { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1; for (let i = 0; i < 16; i++) { if (i === x || i === y || !b[i].on) continue; const u = ((b[i].x - ax) * vx + (b[i].y - ay) * vy) / l2, t = u < 0 ? 0 : u > 1 ? 1 : u, p = ax + vx * t - b[i].x, q = ay + vy * t - b[i].y; if (p * p + q * q < D * D) return false; } return true; };
  const arah = (q, x, y, v) => { const p = x - q.x, r = y - q.y, l = sqrt(p * p + r * r) || 1; q.vx = p / l * v; q.vy = r / l * v; q.wx = -q.vy / R; q.wy = q.vx / R; q.wz = 0; };
  const enak = (x, y, k) => { const p = MULUT[k][0] - x, r = MULUT[k][1] - y; return k % 3 !== 1 || (p < 0 ? -p : p) < 1.5 * (r < 0 ? -r : r); };
  // Lubang yang paling searah dengan laju bola
  function lubang(q, batas) { let best = -1, sc = batas; const v = laju(q) || 1; for (let k = 0; k < 6; k++) { const p = MULUT[k][0] - q.x, r = MULUT[k][1] - q.y, l = sqrt(p * p + r * r) || 1, c = (q.vx * p + q.vy * r) / (v * l); if (c > sc && enak(q.x, q.y, k) && lapang(q.x, q.y, MULUT[k][0], MULUT[k][1], q.id, 0)) { sc = c; best = k; } } return best; }
  function lepas(q, batas, min) { const k = lubang(q, batas); if (k < 0) { tuju[q.id] = -1; return; } const v = laju(q); tuju[q.id] = k; arah(q, MULUT[k][0], MULUT[k][1], v < min ? min : v); }
  // Bola putih: dari pantulan bantalan, pilih bola dan lubang yang butuh belokan paling kecil
  function buru() {
    const c = b[0], v = laju(c), n = sisa(); let best = null, sc = .8 - sabar * .22;
    for (let i = 1; i < 16; i++) { const o = b[i]; if (!o.on || i === 8 && n || laju(o) > 60) continue; for (let k = 0; k < 6; k++) {
      if (!enak(o.x, o.y, k)) continue; const p = MULUT[k][0] - o.x, r = MULUT[k][1] - o.y, l = sqrt(p * p + r * r) || 1, gx = o.x - p / l * D, gy = o.y - r / l * D; if (gx < R || gx > W - R || gy < R || gy > H - R) continue;
      const ax = gx - c.x, ay = gy - c.y, m = sqrt(ax * ax + ay * ay) || 1, potong = (ax * p + ay * r) / (m * l), belok = (ax * c.vx + ay * c.vy) / (m * (v || 1)); if (potong < .25 || belok < sc) continue;
      if (!lapang(o.x, o.y, MULUT[k][0], MULUT[k][1], i, 0) || !lapang(c.x, c.y, gx, gy, 0, i)) continue; sc = belok; best = [i, k, gx, gy]; } }
    if (!best && sabar > 0) for (let i = 1; i < 16; i++) { // tidak ada yang bisa langsung masuk: senggol yang kelihatan dulu supaya bubar
      const o = b[i], p = o.x - c.x, r = o.y - c.y, m = sqrt(p * p + r * r) || 1, s = (p * c.vx + r * c.vy) / (m * (v || 1)); if (!o.on || i === 8 && n || s < sc || !lapang(c.x, c.y, o.x, o.y, 0, i)) continue; sc = s; best = [i, -1, o.x, o.y];
    }
    const cepat = v < 2500 ? 2500 : v; if (best) { sabar = 0; tuju[0] = best[0]; tuju[best[0]] = best[1]; arah(c, best[2], best[3], cepat); } else { sabar++; tuju[0] = -1; if (v > 0) { c.vx *= cepat / v; c.vy *= cepat / v; c.wx = -c.vy / R; c.wy = c.vx / R; } }
  }
  function jalan(t) {
    for (; baca < ev.length; baca++) {
      const e = ev[baca]; if (e.k === 'p') { if (e.a) tuju[e.a] = -1; continue; }
      if (e.k === 'c') { if (e.t - sela[e.a] < .05) continue; sela[e.a] = e.t; if (habis) continue; if (!e.a) buru(); else if (e.a !== 8 && b[e.a].on && laju(b[e.a]) > 250) lepas(b[e.a], .82, 500); continue; }
      const o = e.a ? null : b[e.b]; if (!o) { if (t > 1.2) tuju[e.a] = tuju[e.b] = -1; if (t > .5) for (const i of [e.a, e.b]) if (i !== 8 && b[i].on && laju(b[i]) > 400) lepas(b[i], .93, 500); continue; }
      if (habis || t < .35 || !o.on) continue; const k = tuju[o.id], pas = tuju[0] === o.id && k >= 0; tuju[0] = -1;
      if (o.id !== 8 || !sisa()) { if (pas) { const v = laju(o); arah(o, MULUT[k][0], MULUT[k][1], v < 900 ? 900 : v); } else lepas(o, .6, 800); }
      const c = b[0], v = laju(c); if (v < 1300) { if (v > 40) { c.vx *= 1300 / v; c.vy *= 1300 / v; } else { const w = laju(o) || 1; c.vx = -o.vx / w * 1300; c.vy = -o.vy / w * 1300; } c.wx = -c.vy / R; c.wy = c.vx / R; }
    }
    if (!habis && !b[8].on && !sisa()) { habis = true; akhir = t; } if (habis) return;
    const c = b[0]; if (t > .5 && laju(c) < 900) { const v = laju(c); if (v > 1) { c.vx *= 900 / v; c.vy *= 900 / v; } else c.vx = 900; c.wx = -c.vy / R; c.wy = c.vx / R; }
    // Dekat mulut lubang, bolanya tersedot
    for (let i = 1; i < 16; i++) { const o = b[i]; if (!o.on || i === 8 && sisa()) continue; for (let k = 0; k < 6; k++) { const p = LUBANG[k][0] - o.x, r = LUBANG[k][1] - o.y, l = sqrt(p * p + r * r), m = t > 10 ? 240 + (t - 10) * 120 : 190; if (l < m && (tuju[i] === k || laju(o) < 900)) arah(o, LUBANG[k][0], LUBANG[k][1], laju(o) < 420 ? 420 : laju(o)); } }
  }
  return { jalan, get akhir() { return akhir; }, tutup: i => !i || i === 8 && sisa() > 0 };
}
if (typeof module !== 'undefined') module.exports = Fisika;
