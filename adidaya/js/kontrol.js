// Kendali. HP: joystick kiri, geser di mana saja di sisi kanan (juga dari atas tombol) untuk menoleh. Tombol serang ditahan lalu digeser untuk membidik sambil menyerang. Laptop: WASD dan mouse terkunci.
// Tiap jurus punya cara tekan sendiri (Hero.D[..].S[..].mode): ketuk, tahan untuk membidik lalu lepas, tahan mengumpulkan tenaga, atau selama ditahan.
// Semua masukan dikumpulkan di sini dan dibaca main.js sekali tiap bingkai lewat baca().
const Kontrol = (() => {
  const el = s => document.querySelector(s), A = () => Grafis.D, { jepit, beda, arah, ada } = Aturan, TUNGGU = .22;
  let H = { hidup: () => false, jeda() {}, papan() {}, obrol() {}, aku: () => null }, laptop = matchMedia('(hover:hover) and (pointer:fine)').matches, dYaw = 0, dPitch = 0, bidikan = 0, batal = false, jariT = 0, lompatT = 0, geserT = 0, arahX = 0, arahY = 0, arahW = 0; // arah joystick terakhir, dipakai dash
  const tekan = new Set(), sT = [0, 0, 0, 0, 0], tahan = [0, 0, 0, 0, 0], tikus = { serang: 0 };
  const gaya = v => { laptop = v; document.documentElement.classList.toggle('laptop', v); }; gaya(laptop);
  const getar = p => { if (A().getar && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch { /* tidak didukung */ } };
  const tolehkan = (y, p) => { dYaw += y; dPitch += (A().balik ? -p : p) * A().pekaY / 100; };

  // ---------- jurus ----------
  const jurus = k => { const p = H.aku(); return p ? Hero.D[p.h].S[k] : null; };
  function mulaiJurus(k) { const s = jurus(k), p = H.aku(); if (!s || !p || !p.hidup) return; if (s.mode === 'tahan' || s.mode === 'isi') { tahan[k] = 1; if (s.mode === 'isi') sT[k] = .05; if (p.cd[k] > .3) H.belum(k); return; } if (!H.siap(k) && !(s.lagi && p.cd[k] > 0)) { if (k === 4 || p.cd[k] > TUNGGU && !(s.n > 1 && p.isi[k] > 0)) { H.belum(k); return; } } if (s.mode === 'bidik' && A().bidikSkill === 'tahan') { bidikan = k; batal = false; el('#hud').classList.add('membidik'); return; } sT[k] = TUNGGU; }
  function lepasJurus(k) { tahan[k] = 0; if (bidikan === k) { if (!batal) sT[k] = TUNGGU; else getar(6); bidikan = 0; batal = false; el('#hud').classList.remove('membidik', 'batal'); } }

  // ---------- papan ketik dan mouse ----------
  const PETA = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'lompat', ShiftLeft: 'geser', ShiftRight: 'geser', KeyC: 'turun', ControlLeft: 'turun', KeyQ: 's1', KeyE: 's2', KeyR: 's3', KeyF: 's4', KeyX: 's4', Tab: 'papan', KeyT: 'obrol', Enter: 'obrol' };
  const picu = k => { if (k === 'lompat') lompatT = .05; else if (k === 'geser') geserT = .16; else if (/^s\d$/.test(k)) mulaiJurus(+k[1]); }, usai = k => { if (/^s\d$/.test(k)) lepasJurus(+k[1]); };
  addEventListener('keydown', e => { const k = PETA[e.code]; if (!k || !H.hidup() || e.target.matches && e.target.matches('input')) return; e.preventDefault(); if (e.repeat) return; if (!laptop) gaya(true); tekan.add(e.code); if (k === 'papan') H.papan(true); else if (k === 'obrol') H.obrol(); else picu(k); });
  addEventListener('keyup', e => { if (!tekan.delete(e.code)) return; const k = PETA[e.code]; usai(k); if (k === 'papan') H.papan(false); }); addEventListener('blur', () => bersih());
  const tuts = k => { for (const c of tekan) if (PETA[c] === k) return 1; return 0; };
  const kanvas = el('#layar'); let kunciT = 0; const terkunci = () => document.pointerLockElement === kanvas;
  function kunci() { if (!laptop || terkunci() || !kanvas.requestPointerLock || performance.now() < kunciT) return; try { const r = kanvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(e => { if (e && e.name === 'NotSupportedError') { const q = kanvas.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } }); } catch { /* browser lama */ } }
  document.addEventListener('pointerlockchange', () => { if (terkunci()) return; kunciT = performance.now() + 1250; tikus.serang = 0; if (H.hidup()) H.jeda(); });
  addEventListener('mousemove', e => { if (!H.hidup() || !terkunci()) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 700 || Math.abs(y) > 700) return; const s = .0022 * A().peka / 100; tolehkan(x * s, -y * s); }); // lonjakan besar = cacat browser waktu kunci baru terpasang
  addEventListener('mousedown', e => { if (!H.hidup() || !laptop || e.target !== kanvas && !terkunci()) return; e.preventDefault(); if (!terkunci()) { kunci(); return; } if (bidikan && e.button === 0) { batal = true; lepasJurus(bidikan); return; } if (e.button === 0) tikus.serang = 1; else if (e.button === 2) mulaiJurus(1); else picu('geser'); });
  addEventListener('mouseup', e => { if (e.button === 0) tikus.serang = 0; else if (e.button === 2) lepasJurus(1); if (e.button > 2 && H.hidup()) e.preventDefault(); });
  addEventListener('contextmenu', e => { if (H.hidup() && !e.target.closest('input')) e.preventDefault(); });

  // ---------- sentuhan ----------
  // Tiap jari punya satu tugas sejak menempel sampai diangkat. Daftar e.touches selalu dicocokkan, jadi tombol tidak pernah nyangkut
  const hud = el('#hud'), stik = el('#stik'), biji = el('#stik i'), kotakBatal = el('#batal'), jari = new Map(), joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, R = () => 52 * ({ kecil: .85, sedang: 1, besar: 1.18 }[A().besar] || 1); let m0 = [0, 0];
  const letakStik = () => { if (joy.id === null) { stik.classList.remove('pegang'); stik.style.transform = biji.style.transform = ''; } else { stik.classList.add('pegang'); stik.style.transform = `translate(${joy.ox - m0[0]}px,${joy.oy - m0[1]}px)`; biji.style.transform = `translate(${joy.x * R()}px,${joy.y * R()}px)`; } };
  function ukurStik() { stik.style.transform = ''; const r = stik.getBoundingClientRect(); m0 = [r.left + r.width / 2, r.top + r.height / 2]; }
  function mulaiJari(t) {
    const b = t.target.closest ? t.target.closest('[data-t]') : null, k = b ? b.dataset.t : ''; if (k) { b.classList.add('tekan'); getar(8); jari.set(t.identifier, { k, b, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t: performance.now() }); picu(k); return; }
    if (joy.id === null) { const tetap = A().stik !== 'ikut' && m0[0], w = innerWidth * .42, kx = A().kiri ? innerWidth - t.clientX : t.clientX; if (tetap ? Math.hypot(t.clientX - m0[0], t.clientY - m0[1]) < R() * 2.1 : kx < w) { joy.id = t.identifier; if (tetap) [joy.ox, joy.oy] = m0; else { const a = R() + 6; joy.ox = A().kiri ? jepit(t.clientX, innerWidth - w, innerWidth - a) : jepit(t.clientX, a, w); joy.oy = jepit(t.clientY, a, innerHeight - R() * .7); } joy.x = joy.y = 0; jari.set(t.identifier, { k: 'joy' }); gerakStik(t); return; } }
    jari.set(t.identifier, { k: 'toleh', x: t.clientX, y: t.clientY, t: performance.now() });
  }
  function gerakStik(t) { let x = t.clientX - joy.ox, y = t.clientY - joy.oy; const r = R(), d = Math.hypot(x, y); if (d > r * 1.5 && A().stik === 'ikut') { const q = d - r * 1.5; joy.ox += x / d * q; joy.oy += y / d * q; x = t.clientX - joy.ox; y = t.clientY - joy.oy; } const e = Math.hypot(x, y) || 1, m = Math.min(1, e / r); joy.x = x / e * m; joy.y = y / e * m; letakStik(); }
  function gerakJari(t) {
    const j = jari.get(t.identifier); if (!j) return; if (j.k === 'joy') { gerakStik(t); return; } const w = performance.now(), x = t.clientX - j.x, y = t.clientY - j.y, l = Math.hypot(x, y) / Math.max(4, w - j.t); j.x = t.clientX; j.y = t.clientY; j.t = w; if (!x && !y) return; jariT = w;
    if (bidikan && j.k === 's' + bidikan) { const q = kotakBatal.getBoundingClientRect(), b = t.clientX > q.left - 14 && t.clientX < q.right + 14 && t.clientY > q.top - 14 && t.clientY < q.bottom + 14; if (b !== batal) { batal = b; hud.classList.toggle('batal', b); getar(5); } if (b) return; }
    if (j.k === 'serang') { const a = t.clientX - j.x0, b = t.clientY - j.y0, d = Math.hypot(a, b) || 1, m = Math.min(1, 30 / d); j.b.firstElementChild.style.transform = `translate(${(a * m).toFixed(1)}px,${(b * m).toFixed(1)}px)`; }
    const s = .0056 * (j.k === 'serang' ? A().pekaS / 100 : 1) * A().peka / 100 * (1 + Math.min(.8, Math.max(0, l - .25) * .55)); tolehkan(x * s, -y * s * .8); // usapan cepat berputar lebih jauh, usapan pelan tetap teliti
  }
  function lepasJari(id) { const j = jari.get(id); if (!j) return; jari.delete(id); if (j.k === 'joy') { joy.id = null; joy.x = joy.y = 0; letakStik(); } else if (j.b) { j.b.classList.remove('tekan'); if (j.k === 'serang') j.b.firstElementChild.style.transform = ''; usai(j.k); } }
  const bukanMain = e => e.target.closest && e.target.closest('button.bulat, #skor, #tabel');
  hud.addEventListener('touchstart', e => { if (!H.hidup() || bukanMain(e)) return; if (e.cancelable) e.preventDefault(); if (laptop) gaya(false); const ada2 = new Set([...e.touches].map(t => t.identifier)); for (const id of [...jari.keys()]) if (!ada2.has(id)) lepasJari(id); for (const t of e.changedTouches) mulaiJari(t); }, { passive: false });
  hud.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) gerakJari(t); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { const ada2 = new Set([...e.touches].map(t => t.identifier)); for (const id of [...jari.keys()]) if (!ada2.has(id)) lepasJari(id); }, { passive: true, capture: true });
  const ditahan = k => { for (const j of jari.values()) if (j.k === k) return 1; return 0; };

  // ---------- bantuan bidik (kekuatannya A().bantuK, bawaan 85%). Tiga hal: menoleh melambat di atas badan lawan, ikut bergeser bersamanya, dan waktu menyerang ditarik pelan ke badan.
  // Menggeser tombol serang ke atas memindahkan sasarannya ke kepala. Bidikan yang ditarik menjauh melewati batas lepas sama sekali selama LEPAS detik. Mouse hanya dapat sebagian kecil ----------
  const B = { j: -1, y: 0, p: 0, dekat: 0, lepas: 0, regang: 0, naik: 0, kepala: 0 }, LEPAS = .55, DADA = 1.1, KPL = 1.62;
  function bantu(L, aku, dt, aktif, ix, iy) { // ix, iy = usapan bingkai ini dalam radian. Kembali pengali usapannya
    const p = L.H[aku], m = L.garis(p), s = A().bantuK / 100 * (laptop ? .3 : 1), jauh = Hero.D[p.h].jarak === 'Dekat' ? 18 : 42, tembak = aktif && !bidikan && !laptop; B.dekat = 0; B.lepas -= dt; B.regang *= Math.exp(-dt * 4); if (!tembak) B.naik = B.kepala = 0; else { B.naik = B.naik * Math.exp(-dt * 3) + iy; if (B.naik > .035) B.kepala = 1; else if (B.naik < -.03) B.kepala = 0; }
    let n = 1, k = -1, ya = 0, kd = 1, dh = 1, oy = 0; for (const j of L.musuh(aku)) { const o = L.H[j]; if (ada(o, 'hilang') && !ada(o, 'tandai') || ada(o, 'lebur')) continue; const x = o.x - m[0], z = o.z - m[2], h = Math.hypot(x, z) || .1, d = Math.hypot(h, o.y + DADA - m[1]); if (d > jauh) continue; const a = Math.atan2(x, -z), b0 = Math.atan2(o.y + .45 - m[1], h), b1 = Math.atan2(o.y + 1.75 - m[1], h), b = p.pitch - jepit(p.pitch, b0, b1), u = Math.hypot(beda(a, p.yaw) * Math.cos(p.pitch), b * .8) / Math.max(.05, (1 + .6 * s) / d) * (j === B.j ? .85 : 1); if (u < n && L.W.lihat(m[0], m[1], m[2], o.x, o.y + 1.3, o.z)) { n = u; k = j; ya = a; kd = d; dh = h; oy = o.y - m[1]; } }
    if (k < 0) { B.j = -1; B.kepala = B.naik = 0; return [1, 1]; } const w = B.dekat = 1 - Math.min(1, n), tg = B.kepala ? KPL : DADA, pc = Math.atan2(oy + DADA, dh), pk = Math.atan2(oy + KPL, dh), lama = B.j === k ? [B.y, B.p] : null; B.j = k; B.y = ya; B.p = pc;
    // usapan yang menjauh dari sasaran menegangkan ikatan; naik menuju kepala tidak dihitung
    const ex = beda(p.yaw, ya) * Math.cos(p.pitch), ey = p.pitch - Math.atan2(oy + tg, dh), l = Math.hypot(ix, iy), vy = tembak && iy > 0 && p.pitch < pk ? 0 : iy, el = Math.hypot(ex, ey), batas = (.05 + .8 / kd) * (.6 + .8 * s); if (l) B.regang += el < .02 ? Math.hypot(ix, vy) * .6 : Math.max(0, (ix * ex + vy * ey) / el); if (B.regang > batas) { B.lepas = LEPAS; B.regang = B.naik = B.kepala = 0; } if (B.lepas > 0) return [1, 1];
    const sisa = 1 - Math.min(1, B.regang / batas), ik = Math.min(1, w * 1.8) * sisa, pakai = laptop || performance.now() - jariT < 260 || joy.id !== null || aktif; if (lama && pakai) { p.yaw += jepit(beda(ya, lama[0]), -.06, .06) * s * ik; p.pitch = jepit(p.pitch + jepit(pc - lama[1], -.04, .04) * .7 * s * ik, -1.45, 1.45); }
    if (aktif) { const lebih = (v, b) => v - jepit(v, -b, b), kuat = Math.min(1, w * 2) * sisa, q = 1 - Math.exp(-dt * 7.3 * s * s * kuat); p.yaw += lebih(beda(ya, p.yaw), (B.kepala ? .1 : jepit(.84 - .8 * s, .04, .3)) / kd) * q; if (B.kepala) p.pitch = jepit(p.pitch + lebih(pk - p.pitch, .07 / kd) * (1 - Math.exp(-dt * 11 * s * kuat)), -1.45, 1.45); else { const y = Math.tan(p.pitch) * dh - oy; if (y < .85 || y > 1.85) p.pitch = jepit(p.pitch + (pc - p.pitch) * q, -1.45, 1.45); } }
    const laju = l / Math.max(dt, .004), g = 1 - .5 * s * w * sisa * (1 - Math.min(1, laju / 4)); return [g, tembak && iy > 0 && p.pitch < pk ? 1 : g];
  }

  // Dipanggil sekali tiap bingkai. boleh = pertandingan sedang jalan
  function baca(L, aku, dt, boleh) {
    const p = L.H[aku], D = Hero.D[p.h], serang = tikus.serang || ditahan('serang'), I = { mx: 0, mz: 0, lompat: false, naik: false, turun: false, geser: false, serang: false, s: [0, 0, 0, 0, 0], h: tahan.slice() };
    // Usapan jari datang tidak serempak dengan gambar, jadi sebagian disimpan untuk bingkai berikutnya: putarannya rata, tertundanya sekitar satu bingkai. Mouse dipakai apa adanya
    const rt = laptop ? 1 : 1 - Math.exp(-dt * 52), uy = dYaw * rt, up = dPitch * rt; dYaw = Math.abs(dYaw - uy) < 2e-5 ? 0 : dYaw - uy; dPitch = Math.abs(dPitch - up) < 2e-5 ? 0 : dPitch - up;
    const g = A().bantuK > 0 && boleh && p.hidup ? bantu(L, aku, dt, serang || bidikan, uy, up) : (B.j = -1, B.dekat = B.kepala = 0, [1, 1]); if (uy || up) { p.yaw += uy * g[0]; p.pitch = jepit(p.pitch + up * g[1], -1.45, 1.45); } if (p.yaw > 3.1416) p.yaw -= 6.283185; else if (p.yaw < -3.1416) p.yaw += 6.283185;
    lompatT -= dt; geserT -= dt; if (!boleh || !p.hidup) { for (let k = 0; k < 5; k++) sT[k] = 0; if (bidikan) { batal = true; lepasJurus(bidikan); } return I; }
    let x = tuts('kanan') - tuts('kiri'), y = tuts('maju') - tuts('mundur'); if (joy.id !== null) { const m = Math.hypot(joy.x, joy.y); if (m > .08) { const q = Math.min(1, (m - .08) / .6); x = joy.x / m * q; y = -joy.y / m * q; } } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const c = Math.cos(p.yaw), s = Math.sin(p.yaw); if (x || y) { arahX = x; arahY = y; arahW = .12; } else if ((arahW -= dt) <= 0) arahX = arahY = 0; else if (geserT > 0) { x = arahX; y = arahY; } I.mx = c * x + s * y; I.mz = s * x - c * y;
    I.lompat = lompatT > 0; lompatT = 0; I.naik = !!(tuts('lompat') || ditahan('lompat')); I.turun = !!(tuts('turun') || ditahan('turun')); if (geserT > 0) { I.geser = true; if (p.geserN > 0) geserT = 0; } I.serang = !!serang; I.bidik = bidikan;
    if (!serang && A().otomatis && !laptop) { const j = L.sasar(aku, D.bot.a, .07); I.serang = j >= 0 && !ada(L.H[j], 'kebal'); }
    // jurus yang ditekan sedikit kecepetan ditunggu sebentar, lalu keluar sekali saja
    for (let k = 1; k < 5; k++) { if (sT[k] <= 0) continue; const S = D.S[k], a = p.aksi; sT[k] -= dt; if (S.mode === 'isi') { I.s[k] = 1; continue; } const punya = S.lagi && L.benda.some(b => b.i === aku && b.rupa === 'bayang'); if (punya || L.siap(aku, k) && (k === 4 || !a || a.sudah && a.t >= a.bebas || S.potong)) { I.s[k] = 1; sT[k] = 0; } }
    return I;
  }
  function bersih() { tekan.clear(); for (const id of [...jari.keys()]) lepasJari(id); if (bidikan) { batal = true; lepasJurus(bidikan); } tahan.fill(0); sT.fill(0); tikus.serang = 0; dYaw = dPitch = lompatT = geserT = 0; B.j = -1; B.lepas = B.regang = B.naik = B.kepala = B.dekat = 0; }
  function rupa() { const h = hud.classList; for (const b of ['kecil', 'sedang', 'besar']) h.toggle('t-' + b, A().besar === b); h.toggle('tukar', !!A().kiri); hud.style.setProperty('--pekat', A().pekat / 100); requestAnimationFrame(ukurStik); } addEventListener('resize', () => requestAnimationFrame(ukurStik));
  return { pasang(h) { H = { ...H, ...h }; }, baca, bersih, rupa, getar, kunci, terkunci, lepasKunci() { if (terkunci()) document.exitPointerLock(); }, B, tolehkan, picu, usai, get laptop() { return laptop; }, get bidikan() { return bidikan; }, get batal() { return batal; }, get jx() { return joy.x; }, get arah() { return arahX || arahY ? Math.atan2(arahX, arahY) : null; }, uji: { tikus, jari, joy } };
})();
