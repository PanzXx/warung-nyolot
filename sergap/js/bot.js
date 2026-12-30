// Pikiran bot: cari lawan, jalan lewat jaring Peta, membidik dengan salah yang wajar, menembak, memakai jurus, dan memakai kabel. Murni hitungan.
const Bot = (() => {
  const A = typeof Aturan !== 'undefined' ? Aturan : require('./aturan.js'), Js = typeof Jurus !== 'undefined' ? Jurus : require('./jurus.js'), { jepit } = A;
  // sigap = jeda sebelum bereaksi, meleset = salah bidik (derajat), putar = laju memutar kepala, kait = seberapa sering,
  // jauh/sudut = batas pandang, rasa = jarak sadar tanpa melihat, ingat = lama mengejar bekas lawan, cium = peluang berjalan ke arah orang, rentet/jeda = lama menembak dan berhenti, incar = makin besar makin jarang memilih pemain sungguhan
  const LV = {
    santai: { nama: 'Santai', ket: 'Baru bangun tidur', sigap: .95, meleset: 12.5, putar: 2.6, kait: .05, kepala: 0, gesit: .1, luka: .46, jauh: 27, sudut: .8, rasa: 2.2, ingat: 1.4, cium: .15, rentet: .38, jeda: 1.05, incar: 1.7 },
    jago: { nama: 'Jago', ket: 'Tahu cara nembak', sigap: .6, meleset: 8.6, putar: 4.6, kait: .25, kepala: .06, gesit: .4, luka: .74, jauh: 42, sudut: 1, rasa: 4, ingat: 3.5, cium: .4, rentet: .6, jeda: .6, incar: 1.2 },
    sadis: { nama: 'Sadis', ket: 'Nggak kenal kasihan', sigap: .38, meleset: 4.2, putar: 7, kait: .6, kepala: .2, gesit: .85, luka: .96, jauh: 75, sudut: 1.2, rasa: 6, ingat: 6, cium: .7, rentet: 1.1, jeda: .28, incar: 1 }
  };
  const ORANG = ['Mas Bejo', 'Cak Gimin', 'Bu Sumi', 'Ucup', 'Kang Asep', 'Mbak Sri', 'Pakde', 'Paijo', 'Tole', 'Bang Jali', 'Juleha', 'Om Kumis', 'Dadang', 'Mpok Minah', 'Gembul'];
  const JARAK = { sg: 4.5, smg: 8, sn: 22, tajam: 1.5 };
  const buat = lv => ({ lv: LV[lv] ? lv : 'jago', jalur: null, ke: 0, lawan: -1, tahu: null, lihat: 0, hilang: 9, pindaiT: 0, ex: 0, ey: 0, geser: 1, geserT: 0, tekan: 0, kaitT: 3, kait: null, macet: 0, px: 0, pz: 0, tujuT: 0, lompatT: 1, dengarT: 0, bagian: 1.05 });
  const beda = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  // Boleh berjalan lurus ke titik berikutnya? Semua titik antaranya selantai dan tidak terhalang
  function lurus(W, p, V, J, a, b) { const y = V[J[a]].y; if (Math.abs(p.y - y) > .3) return false; for (let k = a; k <= b; k++) if (Math.abs(V[J[k]].y - y) > .06) return false; const v = V[J[b]], dx = v.x - p.x, dz = v.z - p.z, d = Math.hypot(dx, dz), n = Math.ceil(d / .45); for (let k = 1; k <= n; k++) { const x = p.x + dx * k / n, z = p.z + dz * k / n; if (!A.muat(W, x, y + .36, z, 1.3)) return false; if (y > .5 && !W.nav.V.some(q => Math.abs(q.y - y) < .3 && Math.abs(q.x - x) < .6 && Math.abs(q.z - z) < .6)) return false; } return true; }

  function pikir(b, p, O, aku, W, dt, rnd = Math.random) {
    const I = { bot: 1, mx: 0, mz: 0, lompat: false, luncur: false, kait: false, isi: false, ganti: null, tembak: false, bidik: false }; if (!p.hidup) { b.jalur = null; b.lawan = -1; b.tahu = null; b.kait = null; return I; }
    const L = b.L || LV[b.lv], s = A.S[p.sen[p.pakai]], V = W.nav.V, m = A.mata(p); b.kaitT -= dt; b.lompatT -= dt; b.geserT -= dt; b.tujuT -= dt; b.hilang += dt;
    // lihat sekeliling
    b.pindaiT -= dt; if (b.pindaiT <= 0) { b.pindaiT = .1 + rnd() * .06; let n = 1e9, k = -1; for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup || o.kebal > .5 || Js.buta(p)) continue; const x = o.x - m[0], y = o.y + 1.2 - m[1], z = o.z - m[2], d = Math.hypot(x, y, z) || 1; if (Js.samar(o) && d > 5 || A.ada(p, 'gelap') && d > 6 || A.kabut(W, m[0], m[1], m[2], o.x, o.y + 1.2, o.z)) continue; const su = Math.abs(beda(Math.atan2(x, -z), p.yaw)); if (d > L.jauh || su > L.sudut && d > L.rasa && p.lukaT > .5) continue; if (W.sinar(m[0], m[1], m[2], x / d, y / d, z / d, d)) { const y2 = o.y + o.h - .15 - m[1], e = Math.hypot(x, y2, z); if (W.sinar(m[0], m[1], m[2], x / e, y2 / e, z / e, e)) continue; } const v = d * (j === b.lawan ? .7 : 1) * (o.hp < 80 ? .8 : 1) * (o.manusia ? L.incar : 1); if (v < n) { n = v; k = j; } } if (k >= 0) { if (k !== b.lawan || b.hilang > .7) { b.lihat = 0; const e = L.meleset * 3.2; b.ex = (rnd() - .5) * e; b.ey = (rnd() - .5) * e * .5; b.bagian = rnd() < L.kepala ? 1.6 : 1.05; } b.lawan = k; b.hilang = 0; } }
    const o = b.lawan >= 0 ? O[b.lawan] : null, tampak = o && o.hidup && b.hilang < .22; if (o && !o.hidup) { b.lawan = -1; b.tahu = null; } if (tampak) { b.tahu = [o.x, o.y, o.z]; b.lihat += dt; }
    let yaw = p.yaw, pitch = 0, laju = L.putar; const jauh = o ? Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) : 99, mauJ = JARAK[s.jenis];
    // tujuan jalan
    if (!tampak && (b.tujuT <= 0 || !b.jalur)) { b.tujuT = 2.6 + rnd() * 2; const a = W.nav.dekat(p.x, p.y, p.z); let c = -1; if (b.tahu && b.hilang < L.ingat) c = W.nav.dekat(...b.tahu); else { let k = -1, n = 1e9; for (let j = 0; j < O.length; j++) if (j !== aku && O[j] && O[j].hidup) { const d = Math.hypot(O[j].x - p.x, O[j].z - p.z) * (.6 + rnd()); if (d < n) { n = d; k = j; } } if (k >= 0 && rnd() < L.cium) c = W.nav.dekat(O[k].x + (rnd() - .5) * 12, O[k].y, O[k].z + (rnd() - .5) * 12); else { for (let q = 0; q < 20 && c < 0; q++) { const w = Math.floor(rnd() * V.length); if (V[w].ok) c = w; } } } b.jalur = W.nav.rute(a, c); b.ke = 1; if (b.jalur && b.jalur.length < 2) b.jalur = null; if (!b.jalur) { b.tujuT = .5 + rnd() * .4; b.nyasar = rnd() * 6.28; } }
    let mx = 0, mz = 0; if (!b.jalur && !tampak) { mx = Math.cos(b.nyasar || 0); mz = Math.sin(b.nyasar || 0); if (p.darat && rnd() < dt * 1.5) I.lompat = true; }
    if (b.jalur && !tampak) {
      const J = b.jalur; while (b.ke < J.length - 1 && Math.hypot(V[J[b.ke]].x - p.x, V[J[b.ke]].z - p.z) < .55 && Math.abs(V[J[b.ke]].y - p.y) < .9) b.ke++; let k = b.ke; for (let q = Math.min(J.length - 1, b.ke + 6); q > b.ke; q--) if (lurus(W, p, V, J, b.ke, q)) { k = b.ke = q; break; }
      const v = V[J[k]], dx = v.x - p.x, dz = v.z - p.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; if (k >= J.length - 1 && d < .8) { b.jalur = null; } if (v.y - p.y > .55 && d < 1.7 && p.darat) I.lompat = true;
      const dp = V[J[Math.min(J.length - 1, k + 3)]]; yaw = Math.atan2(dp.x - p.x, -(dp.z - p.z)); pitch = jepit((dp.y - p.y) * .08, -.4, .4); laju = Math.min(laju, 7); if (p.darat && d > 5 && b.lompatT < 0 && rnd() < L.gesit * dt * 1.2) { b.lompatT = 1.4 + rnd() * 2; if (rnd() < .6) I.luncur = true; else I.lompat = true; }
    }
    // macet: lompat, geser, lalu cari jalan lain
    b.macet = (mx || mz) && Math.hypot(p.x - b.px, p.z - b.pz) < .02 * (dt / .016) ? b.macet + dt : Math.max(0, b.macet - dt * 2); b.px = p.x; b.pz = p.z; if (b.macet > .35) { I.lompat = true; if (b.macet > .9) { b.jalur = null; b.tujuT = 0; b.macet = 0; const a = rnd() * 6.28; mx = Math.cos(a); mz = Math.sin(a); } }
    if (tampak) {
      const x = o.x - m[0], z = o.z - m[2], g = s.teropong ? 0 : 0, y = o.y + Math.min(b.bagian, o.h * .86) - m[1]; const e = L.meleset * (.55 + .8 / (1 + b.lihat * 1.6)) * (p.darat ? 1 : 1.35) * (.75 + Math.min(1, Math.hypot(o.vx || 0, o.vz || 0) / 9) * .7); b.ex += (-b.ex * 2.1 + (rnd() - .5) * e * 11) * dt; b.ey += (-b.ey * 2.4 + (rnd() - .5) * e * 7) * dt; yaw = Math.atan2(x, -z) + b.ex * A.RAD + g; pitch = Math.atan2(y, Math.hypot(x, z)) + b.ey * A.RAD; laju = L.putar * 1.5;
      // geser kiri kanan sambil menjaga jarak
      if (b.geserT <= 0) { b.geserT = .35 + rnd() * .9; b.geser = rnd() < .5 ? -1 : 1; if (rnd() < L.gesit * .45 && p.darat) { if (rnd() < .5) I.lompat = true; else I.luncur = true; } } const h = Math.hypot(x, z) || 1, fx = x / h, fz = z / h, maju = jauh > mauJ * 1.25 ? .9 : jauh < mauJ * .55 ? -.8 : .1; mx = fx * maju - fz * b.geser; mz = fz * maju + fx * b.geser; b.jalur = null; b.tujuT = 0;
      const sa = Math.hypot(beda(Math.atan2(x, -z), p.yaw + p.ty), Math.atan2(y, h) - p.pitch - p.tp), boleh = Math.max(.035, .55 / jauh) + A.sebar(p) * A.RAD * .6 + L.meleset * A.RAD * .55;
      I.bidik = jauh > 9 && s.jenis !== 'sg' || !!s.teropong && jauh > 6; const siap = b.lihat > L.sigap && (!s.teropong || p.bidik > .95 || jauh < 6);
      if (siap) b.siklus = (b.siklus || 0) + dt; if (siap && sa < boleh && b.siklus % (L.rentet + L.jeda) < L.rentet) { b.tekan -= dt; if (s.auto) I.tembak = true; else { I.tembak = b.tekan <= 0; if (I.tembak) b.tekan = 60 / s.rpm * (1.05 + rnd() * .5 * (1.4 - L.gesit)); } }
      if (b.kaitT <= 0 && jauh > 8 && jauh < 28 && rnd() < L.kait * dt * .8 && sa < .06) { I.kait = true; b.kaitT = 5 + rnd() * 4; }
      if (p.pakai < 2 && p.mag[p.pakai] <= 0 && p.mag[1 - p.pakai] > 0 && jauh < 16) I.ganti = 1 - p.pakai; else if (s.satu && p.isiT > 0 && p.mag[p.pakai] < (jauh < 9 ? 2 : 4)) I.tembak = false;
      Js.bot(b, p, I, o, true, jauh, sa < .12, L, dt, rnd);
    } else {
      Js.bot(b, p, I, o, false, jauh, false, L, dt, rnd); if (p.pakai && p.gantiT <= 0) I.ganti = 0; if (p.mag[p.pakai] < s.mag * .6 && b.hilang > 1) I.isi = true; if (b.tahu && b.hilang < 1.2) { yaw = Math.atan2(b.tahu[0] - p.x, -(b.tahu[2] - p.z)); pitch = Math.atan2(b.tahu[1] + 1 - m[1], Math.hypot(b.tahu[0] - p.x, b.tahu[2] - p.z)); }
      // kabel untuk mempercepat perjalanan: pilih titik tinggi searah jalur
      if (!b.kait && b.kaitT <= 0 && b.jalur && b.jalur.length - b.ke > 9 && rnd() < L.kait * dt * 1.5) { const v = V[b.jalur[Math.min(b.jalur.length - 1, b.ke + 14)]], a = Math.atan2(v.x - p.x, -(v.z - p.z)); for (const pt of [.3, .45, .6]) { const d = A.arah(a, pt), h = W.sinar(m[0], m[1], m[2], d[0], d[1], d[2], A.K.kait); if (h && h.d > 7) { b.kait = { yaw: a, pitch: pt, t: .5 }; break; } } if (!b.kait) b.kaitT = 1.5; }
    }
    if (b.kait) { b.kait.t -= dt; yaw = b.kait.yaw; pitch = b.kait.pitch; laju = 14; if (Math.hypot(beda(yaw, p.yaw), pitch - p.pitch) < .05) { I.kait = true; b.kait = null; b.kaitT = 4 + rnd() * 6; b.tujuT = 1; b.jalur = null; } else if (b.kait.t <= 0) b.kait = null; }
    if (p.kait.st === 2) { b.jalur = null; b.tujuT = Math.min(b.tujuT, .1); }
    const dy = beda(yaw, p.yaw), dp = pitch - p.pitch - p.tp * .55, q = 1 - Math.exp(-dt * laju * 1.7), mk = laju * 1.6 * dt; A.lihat(p, jepit(dy * q, -mk, mk), jepit(dp * q, -mk, mk)); const n = Math.hypot(mx, mz); if (n > .01) { I.mx = mx / Math.max(1, n); I.mz = mz / Math.max(1, n); } return I;
  }
  return { LV, ORANG, buat, pikir, beda };
})();
if (typeof module !== 'undefined') module.exports = Bot;
