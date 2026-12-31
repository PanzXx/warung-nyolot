// Kamera duel: berdiri di samping belakang petarungmu, selalu memuat dua-duanya. Dekat = lebih menyamping, jauh = lebih di belakang. Tiap HP punya kameranya sendiri, tidak ikut simulasi.
// geser = sebagian lebar layar yang tertutup tombol: pusat pandangannya digeser ke kiri sebanyak itu.
// adegan(f) = kamera film: f() mengembalikan { p, l, fov, g } selama jurus pamungkas atau perkenalan; null = kembali ke kamera duel.
const Kamera = (() => {
  const { sin, cos, PI, min, max, hypot, atan2, abs, exp, round, random } = Math, jepit = (v, a, b) => v < a ? a : v > b ? b : v, camp = (a, b, u) => a + (b - a) * u, bungkus = a => a - round(a / (2 * PI)) * 2 * PI, halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const K = { yaw: PI / 2, D: 6, x: 0, y: 1, z: 0, sisi: 1, th: 0, trauma: 0, zoom: 0, fov: 42, film: null, goyang: 1, dekat: 0, geser: 0 }, P = [0, 2, 6], L = [0, 1, 0]; let sisih = 0, sisihLalu = 0, baru = true, R1 = random() * 99;
  function tujuan(a, o) {
    const dx = o.x - a.x, dz = o.z - a.z, d = hypot(dx, dz); if (d > .35) K.th = atan2(dz, dx); const s = halus(1.2, 7.5, d), off = camp(1.26, .54, s), rasio = Mesin.lebar / Mesin.tinggi, ty = max(a.y, o.y); let D = (3.4 + .45 * d + .32 * max(0, ty - .6)) * (rasio < 1.9 ? (1.9 / rasio) ** .7 : 1); D = jepit(D - K.dekat, 3.3, 11);
    const w = camp(.5, .43, s), fx = camp(a.x, o.x, w), fz = camp(a.z, o.z, w), fy = .98 + camp(a.y, o.y, .5) * .72; let pilih = null; for (const q of [1, -1]) { const y = K.th + PI + off * q, cx = fx + cos(y) * D, cz = fz + sin(y) * D, biaya = abs(bungkus(y - K.yaw)) + max(0, hypot(cx, cz) - 12) * .55 - (q === K.sisi ? .55 : 0); if (!pilih || biaya < pilih.biaya) pilih = { q, y, biaya }; } K.sisi = pilih.q; return { y: pilih.y, D, fx, fy, fz };
  }
  // Jarak kamera paling dekat supaya petarung ini tidak terpotong di pinggir layar, dihitung dari sudut kamera yang sekarang
  function muat(p) { const x = p.x - K.x, z = p.z - K.z, cy = cos(K.yaw), sy = sin(K.yaw), sisi = x * sy - z * cy, lebar = .3839 * Mesin.lebar / Mesin.tinggi; return x * cy + z * sy + (abs(sisi) + .45) / (lebar * (sisi < 0 ? .94 - 2 * sisih : .9)); }
  function langkah(dt, a, o) {
    K.trauma = max(0, K.trauma - dt * 1.9); K.zoom *= exp(-dt * 9); K.dekat *= exp(-dt * 5); const film = K.film && K.film(dt); let gul = 0, fov = 42; sisih += ((film ? 0 : K.geser) - sisih) * (1 - exp(-dt * 6));
    if (film) { for (let i = 0; i < 3; i++) { P[i] = film.p[i]; L[i] = film.l[i]; } fov = film.fov || 42; gul = film.g || 0; baru = true; if (P[1] < .12) P[1] = .12; }
    else {
      K.film = null; const t = tujuan(a, o); if (baru) { K.yaw = t.y; K.D = t.D; K.x = t.fx; K.y = t.fy; K.z = t.fz; baru = false; } const g = bungkus(t.y - K.yaw); K.yaw = bungkus(K.yaw + jepit(g * (1 - exp(-dt * 3.4)), -2.6 * dt, 2.6 * dt)); const D = min(11, max(t.D, muat(a), muat(o))); K.D += (D - K.D) * (1 - exp(-dt * (D > K.D ? D > t.D ? 11 : 5.5 : 2.6))); const k = 1 - exp(-dt * 8); K.x += (t.fx - K.x) * k; K.y += (t.fy - K.y) * k; K.z += (t.fz - K.z) * k;
      let cx = K.x + cos(K.yaw) * K.D, cz = K.z + sin(K.yaw) * K.D; const r = hypot(cx, cz); if (r > 12.3) { cx *= 12.3 / r; cz *= 12.3 / r; } P[0] = cx; P[1] = .62 + K.D * .165 + max(0, K.y - 1) * .55; P[2] = cz; L[0] = K.x; L[1] = K.y; L[2] = K.z; fov = 42;
    }
    const c = Mesin.kamera, t = K.trauma * K.trauma * K.goyang, w = (R1 += dt * 31); c.position.set(P[0] + sin(w * 1.1) * t * .16, P[1] + sin(w * 1.37 + 2) * t * .16, P[2] + sin(w * .93 + 4) * t * .16); c.up.set(0, 1, 0); c.lookAt(L[0] + sin(w * 1.21) * t * .10, L[1] + sin(w * 1.5) * t * .10, L[2]); const rl = gul + sin(w * .8) * t * .035; if (rl) c.rotateZ(rl); const f = fov * (1 - K.zoom); if (abs(sisih - sisihLalu) > .0004 || sisih && c.view && c.view.fullWidth !== Mesin.lebar) { sisihLalu = sisih; const w = Mesin.lebar, h = Mesin.tinggi; if (abs(sisih) < .001) c.clearViewOffset(); else c.setViewOffset(w, h, sisih * w, 0, w, h); } if (abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); }
  }
  // Tongkat di layar (jx ke kanan, jy ke bawah) menjadi salah satu dari 16 arah di arena
  function sudut(jx, jy) { const c = Mesin.kamera.position, fx = L[0] - c.x, fz = L[2] - c.z, l = hypot(fx, fz) || 1, ux = fx / l, uz = fz / l, x = -uz * jx - ux * jy, z = ux * jx - uz * jy; return (atan2(z, x) / (2 * PI) * 16 + 16) % 16; }
  const arah = (jx, jy) => round(sudut(jx, jy)) & 15;
  return { K, langkah, arah, sudut, goyang(k) { K.trauma = min(1, K.trauma + k); }, hentak(k) { K.zoom = min(.32, max(K.zoom, k)); }, rapat(k) { K.dekat = max(K.dekat, k); }, adegan(f) { K.film = f; }, potong() { baru = true; }, get film() { return !!K.film; }, P, L, camp, halus };
})();
