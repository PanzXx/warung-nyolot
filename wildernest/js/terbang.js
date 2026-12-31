// Fisika terbang, jalan, dan hinggap. Murni dan jalan di Node: s = keadaan, m = masukan, dt = detik.
// m: { x, z: tongkat (-1..1, z maju), arah: hadap kamera, dongak: angguk kamera, naik, turun, cepat, hinggap }
const Terbang = (() => {
  const B = typeof Bumi !== 'undefined' ? Bumi : require('./bumi.js'), { sin, cos, abs, min, max, hypot, PI, atan2, exp } = Math, jepit = B.jepit, lekat = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), sudut = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
  const K = { jelajah: 14, cepat: 27, tukik: 40, putar: 2.6, putarCepat: 1.35, miring: 1.12, jalan: 3.4, roh: 6.2, gravitasi: 11, tenaga: 100, badan: .46 };
  const baru = (x = B.SUAKA.x, z = B.SUAKA.z, yaw = PI) => ({ wujud: 'roh', mode: 'darat', x, y: B.pijak(x, 999, z), z, yaw, pitch: 0, roll: 0, laju: 0, vy: 0, putar: 0, naik: 0, tenaga: K.tenaga, lama: 0, dorong: 0, h: null, dari: null, air: 0, gesek: 0, kabar: [], cepat: false, diam: 0, lonjak: 0 });
  const ganti = (s, m) => { s.mode = m; s.lama = 0; }, bilang = (s, k) => s.kabar.push(k);

  function ubah(s) { // roh <-> Phoenix
    if (s.lonjak > 0) return false; if (s.wujud === 'roh') { s.wujud = 'phoenix'; ganti(s, 'udara'); s.vy = 7.5; s.naik = 7.5; s.laju = max(s.laju * .5, 0); s.lonjak = 1.5; bilang(s, 'jadiPhoenix'); } else { s.wujud = 'roh'; ganti(s, 'jatuh'); s.vy = min(2, s.vy); s.lonjak = 1.1; s.pitch = s.roll = 0; s.h = null; bilang(s, 'jadiRoh'); } return true;
  }
  function burst(s) { if (s.wujud !== 'phoenix' || s.mode !== 'udara' || s.lonjak > 0) return false; s.lonjak = 1.1; s.dorong = 1; bilang(s, 'burst'); return true; }
  function panggil(s) { if (s.wujud !== 'phoenix' || s.lonjak > 0) return false; s.lonjak = s.mode === 'udara' ? .8 : 2.2; bilang(s, 'panggil'); return true; }
  const lepas = s => { ganti(s, 'lepas'); s.h = null; bilang(s, 'lepas'); };

  function langkah(s, m, dt) {
    dt = min(dt, .05); s.lama += dt; s.lonjak = max(0, s.lonjak - dt); s.kabar.length = 0; const t = min(1, hypot(m.x, m.z)), tuju = m.arah - atan2(m.x, m.z); // kanan layar = -x kalau menghadap +z
    if (s.wujud === 'roh') return roh(s, m, dt, t, tuju); s.tenaga = min(K.tenaga, s.tenaga + dt * (s.mode === 'udara' ? 5 : 26));
    if (s.mode === 'udara') return udara(s, m, dt, t, tuju); if (s.mode === 'lepas') { const u = s.lama; s.laju = lekat(s.laju, 5 + t * 5, 3, dt); if (u > .26) { s.vy = lekat(s.vy, 8.4, 9, dt); s.y += s.vy * dt; s.x += sin(s.yaw) * s.laju * dt * .8; s.z += cos(s.yaw) * s.laju * dt * .8; } if (t > .1) belokKe(s, tuju, 4, dt); if (u > .62) { ganti(s, 'udara'); s.naik = s.vy; } alas(s); return s; }
    if (s.mode === 'dekat') return dekat(s, dt); if (s.mode === 'hinggap') { s.laju = s.vy = 0; s.pitch = lekat(s.pitch, 0, 8, dt); s.roll = lekat(s.roll, 0, 8, dt); if (m.naik || s.lama > .5 && (m.turun || t > .5)) { if (t > .3) s.yaw = tuju; lepas(s); } return s; }
    // di tanah
    s.pitch = lekat(s.pitch, 0, 9, dt); s.roll = lekat(s.roll, 0, 9, dt); s.vy = 0; if (s.mode === 'mendarat') { s.laju = lekat(s.laju, 0, 5, dt); if (s.lama > .55) ganti(s, 'darat'); } else { s.laju = lekat(s.laju, s.lonjak > 0 ? 0 : t * K.jalan, 9, dt); if (t > .1) belokKe(s, tuju, 8, dt); else s.putar = 0; } maju(s, dt); s.y = B.pijak(s.x, s.y + 1, s.z); if (m.naik) lepas(s); else if (s.y < -.25) lepas(s); return s;
  }
  function belokKe(s, tuju, k, dt) { const d = sudut(tuju - s.yaw), l = s.yaw; s.yaw = sudut(s.yaw + d * (1 - exp(-k * dt))); s.putar = lekat(s.putar, sudut(s.yaw - l) / max(dt, .001), 10, dt); }
  function maju(s, dt) { s.x += sin(s.yaw) * s.laju * dt; s.z += cos(s.yaw) * s.laju * dt; B.tabrak(s, .4); pagar(s); }
  const pagar = s => { const r = hypot(s.x, s.z); if (r > B.BATAS) { s.x *= B.BATAS / r; s.z *= B.BATAS / r; } };
  const alas = s => { const y = B.pijak(s.x, s.y + 1.2, s.z); if (s.y < y) s.y = y; };

  function udara(s, m, dt, t, tuju) {
    const r = hypot(s.x, s.z), luar = jepit((r - B.BATAS + 60) / 60); let dongak = jepit(m.dongak, -1.15, .95) * t; if (m.naik) dongak = max(dongak, .10) + .50; if (m.turun) dongak = min(dongak, 0) - .62;
    if (luar > 0 && t > .05) tuju = sudut(tuju + sudut(atan2(-s.x, -s.z) - tuju) * luar); const cepat = s.cepat = !!m.cepat && s.tenaga > (s.cepat ? 0 : 12) && t > .1; if (cepat) s.tenaga -= 17 * dt;
    // belok: makin cepat makin lebar, dengan percepatan putar supaya masuk dan keluar tikungan terasa halus
    const d = t > .1 ? sudut(tuju - s.yaw) : 0, u = jepit(s.laju / K.cepat), mp = B.campur(K.putar, K.putarCepat, u); s.putar = lekat(s.putar, jepit(d * 2.7, -mp, mp), t > .1 ? 5.2 : 3.4, dt); s.yaw = sudut(s.yaw + s.putar * dt);
    // laju: tenaga sayap, gesekan udara, dan tukar tinggi dengan laju
    const kuat = t > .1 ? t * (cepat ? K.cepat : K.jelajah) : 0, g = -sin(s.pitch) * K.gravitasi; if (kuat > s.laju) s.laju = lekat(s.laju, kuat, cepat ? 1.7 : 1.5, dt); else s.laju = lekat(s.laju, kuat, t > .1 ? .30 : m.turun ? 1.1 : .24, dt); s.laju = jepit(s.laju + g * (g > 0 ? .95 : .36) * dt, 0, K.tukik); if (s.dorong > 0) { s.dorong = max(0, s.dorong - dt * 1.4); if (s.dorong < .66 && s.dorong > .3) s.laju = lekat(s.laju, 36, 5, dt); }
    // naik turun: di laju rendah mengepak di tempat, di laju tinggi mengikuti arah hidung
    const terbangnya = B.halus(3.5, 8.5, s.laju), melayang = 1 - terbangnya, hangat = B.angkat(s.x, s.y, s.z), jatuh = t > .1 ? 0 : -.95 * terbangnya; s.pitch = lekat(s.pitch, dongak * terbangnya, 3.4, dt); const nv = (m.naik ? 5.4 : m.turun ? -5.2 : 0) * melayang; s.naik = lekat(s.naik, nv + jatuh + hangat * 5.5 * (t > .1 ? .6 : 1), m.turun ? 3.2 : 2.6, dt); const atap = jepit((s.y - B.ATAP + 25) / 25); s.vy = sin(s.pitch) * s.laju + s.naik; if (s.vy > 0) s.vy *= 1 - atap; s.hangat = hangat; s.t = t;
    const lf = cos(s.pitch) * s.laju; s.x += sin(s.yaw) * lf * dt; s.z += cos(s.yaw) * lf * dt; s.y += s.vy * dt; s.roll = lekat(s.roll, jepit(-s.putar * (.18 + u * 1.15), -K.miring, K.miring), 5.5, dt); if (B.tabrak(s, .55)) { s.laju *= 1 - 2.2 * dt; } pagar(s);
    // tempat hinggap terdekat
    s.calon = s.lama > .8 ? B.terdekat(s.x, s.y + .2, s.z, 13) : null; if (m.hinggap && s.calon && s.lonjak <= 0) { s.h = s.calon; s.dari = { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll, v: max(5, s.laju), vy: s.vy }; const a = s.h.a; s.dari.ke = abs(sudut(a - s.yaw)) < PI / 2 ? a : a + PI; const j = hypot(s.h.x - s.x, s.h.y - s.y, s.h.z - s.z); s.dari.T = jepit(j / 7, .95, 2); ganti(s, 'dekat'); return s; }
    // air dan tanah
    const tn = B.pijak(s.x, s.y + 1, s.z), air = tn < 0; s.air = 0; if (air && s.y < .95) { s.air = jepit(1 - s.y / .95); if (s.y < K.badan + .1) { s.y = K.badan + .1; s.naik = max(0, s.naik); if (s.pitch < 0) s.pitch = lekat(s.pitch, .04, 14, dt); } }
    const alasnya = tn + K.badan; if (!air && s.y < alasnya) { const n = B.normal(s.x, s.z), tb = s.laju > 15 || (m.naik && s.lama > .3); if (!tb && s.lama > .5 && n[1] > .62) { s.y = tn; ganti(s, 'mendarat'); s.laju = min(s.laju, 6); s.vy = s.naik = 0; bilang(s, 'mendarat'); return s; } s.y = alasnya; s.naik = max(s.naik, 1.5); const nanjak = -(n[0] * sin(s.yaw) + n[2] * cos(s.yaw)) / max(.3, n[1]); s.pitch = max(s.pitch, min(1.2, Math.atan(nanjak) + .06)); s.laju *= 1 - min(.6, max(0, nanjak)) * 1.2 * dt; }
    if (!air && m.turun && s.y - tn < 2.4 && s.laju < 15 && s.vy < .5 && B.normal(s.x, s.z)[1] > .62) { s.laju = lekat(s.laju, 4, 2.4, dt); s.pitch = lekat(s.pitch, 0, 5, dt); s.naik = lekat(s.naik, -3.6, 4, dt); s.gesek = 1; } else s.gesek = 0; return s;
  }
  // mendekat ke dahan: lengkung halus dari arah terbang, menukik sedikit ke bawah lalu naik ke dahan
  function dekat(s, dt) { const d = s.dari, h = s.h, u = jepit(s.lama / d.T), v = 1 - (1 - u) * (1 - u), i = 1 - u, l = d.v * d.T * .42, ax = d.x + sin(d.yaw) * l, az = d.z + cos(d.yaw) * l, ay = min(d.y, h.y) - .5 + d.vy * .1, px = s.x, py = s.y, pz = s.z, w = u * u * (3 - 2 * u) * .35 + v * .65; s.x = (1 - w) * (1 - w) * d.x + 2 * w * (1 - w) * ax + w * w * h.x; s.y = (1 - w) * (1 - w) * d.y + 2 * w * (1 - w) * ay + w * w * h.y; s.z = (1 - w) * (1 - w) * d.z + 2 * w * (1 - w) * az + w * w * h.z; void i; const dx = s.x - px, dz = s.z - pz; s.laju = lekat(s.laju, hypot(dx, s.y - py, dz) / max(dt, .001), 8, dt); s.vy = (s.y - py) / max(dt, .001); const jl = atan2(dx, dz), ar = u < .55 && hypot(dx, dz) > .02 ? jl : d.ke; const e = sudut(ar - s.yaw); s.yaw = sudut(s.yaw + e * (1 - exp(-(4 + u * 9) * dt))); s.pitch = lekat(s.pitch, 0, 6, dt); s.roll = lekat(s.roll, jepit(-e * .6, -.7, .7), 5, dt); if (u >= 1) { s.x = h.x; s.y = h.y; s.z = h.z; s.yaw = sudut(d.ke); s.laju = s.vy = s.roll = 0; ganti(s, 'hinggap'); bilang(s, 'hinggap'); } return s; }
  function roh(s, m, dt, t, tuju) {
    s.roll = s.pitch = 0; const tn = max(-.1, B.pijak(s.x, s.y + 1, s.z)); s.laju = lekat(s.laju, s.lonjak > .5 ? 0 : t * K.roh * (m.cepat ? 1.55 : 1), 8, dt); if (t > .1) belokKe(s, tuju, 9, dt); else s.putar = lekat(s.putar, 0, 8, dt); const y0 = B.pijak(s.x + sin(s.yaw) * .8, s.y + 1, s.z + cos(s.yaw) * .8); if (y0 - s.y > 1.35 && s.mode === 'darat') s.laju *= .4; maju(s, dt);
    if (s.mode === 'darat') { s.vy = 0; s.y = tn < s.y - 1 ? (ganti(s, 'jatuh'), s.y) : tn; if (m.naik && !s.tahan) { ganti(s, 'jatuh'); s.vy = 6.8; bilang(s, 'lompat'); } } else { s.vy = max(s.vy - 14 * dt, m.naik ? -2.2 : -7); s.y += s.vy * dt; if (s.y <= tn) { s.y = tn; ganti(s, 'darat'); bilang(s, 'jejak'); } } s.tahan = m.naik; return s;
  }
  return { K, baru, langkah, ubah, burst, panggil, sudut, lekat };
})();
if (typeof module !== 'undefined') module.exports = Terbang;
