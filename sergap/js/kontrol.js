// Kendali. Laptop: WASD + mouse terkunci. HP: joystick kiri, geser layar kanan buat menoleh, tombol tembak ikut menoleh kalau digeser, gyro opsional.
// Semua masukan dikumpulkan di sini, lalu dibaca main.js sekali tiap bingkai lewat baca(). Tidak ada yang menunggu bingkai berikutnya.
const Kontrol = (() => {
  const el = s => document.querySelector(s), A = () => Grafis.D, { jepit } = Aturan;
  let H = { hidup: () => false, jeda() {}, papan() {}, obrol() {}, bisaPamer: () => false }, laptop = matchMedia('(hover:hover) and (pointer:fine)').matches, dYaw = 0, dPitch = 0, kali = 1, bidikOn = false, tembakT = 0, jumlahLalu = 0, jariT = 0, kini = Aturan.S[0], sisaB = 0;
  const tekan = new Set(), sekali = { lompat: 0, luncur: 0, kait: 0, isi: 0, j1: 0, j2: 0, ul: 0, ganti: null };
  // Tombol isi peluru: diketuk = isi ulang, ditahan = pamer senjata (hanya skin Phoenix). Skin lain langsung mengisi begitu disentuh
  let tahanIsi = 0; const TAHAN = 380, lepasIsi = () => { if (tahanIsi) { tahanIsi = 0; sekali.isi = 1; } };
  const gaya = v => { laptop = v; document.documentElement.classList.toggle('laptop', v); }; gaya(laptop);
  // Bidik ditahan atau diketuk: senapan biasa dan teropong punya pilihannya sendiri
  const ditahanKah = () => kini.teropong ? A().tahanT : A().tahan, sniperTahan = () => A().tembakBidik && kini.teropong;
  const lepasBidik = () => { if (kini.teropong && A().lepasT && bidikOn) tembakT = .1; setBidik(false); };
  const getar = p => { if (A().getar && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch { /* tidak didukung */ } };
  const tolehkan = (y, p) => { dYaw += y; dPitch += (A().balik ? -p : p) * A().pekaY / 100; };

  // ---------- papan ketik dan mouse ----------
  const PETA = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'lompat', ShiftLeft: 'luncur', KeyC: 'luncur', KeyE: 'kait', KeyQ: 'j1', KeyF: 'j2', KeyX: 'ul', KeyR: 'isi', Digit1: 'g0', Digit2: 'g1', Digit3: 'g2', KeyV: 'ganti', Tab: 'papan', KeyT: 'obrol', Enter: 'obrol' };
  const picu = k => { if (k === 'isi' && H.bisaPamer()) { tahanIsi = performance.now(); return; } if (/^g\d$/.test(k)) sekali.ganti = +k[1]; else if (k === 'ganti') sekali.ganti = true; else if (k in sekali) sekali[k] = 1; if (k === 'ganti' || k[0] === 'g') setBidik(false); };
  addEventListener('keydown', e => { const k = PETA[e.code]; if (!k || !H.hidup() || e.target.matches && e.target.matches('input')) return; e.preventDefault(); if (e.repeat) return; if (!laptop) gaya(true); tekan.add(e.code); if (k === 'papan') H.papan(true); else if (k === 'obrol') H.obrol(); else picu(k); });
  addEventListener('keyup', e => { tekan.delete(e.code); if (PETA[e.code] === 'isi') lepasIsi(); if (PETA[e.code] === 'papan') H.papan(false); }); addEventListener('blur', () => bersih());
  const ada = k => { for (const c of tekan) if (PETA[c] === k) return 1; return 0; };
  const kanvas = el('#layar'), tikus = { tembak: 0, bidik: 0 }; let kunciT = 0;
  const terkunci = () => document.pointerLockElement === kanvas;
  function kunci() { if (!laptop || terkunci() || !kanvas.requestPointerLock || performance.now() < kunciT) return; try { const r = kanvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(e => { if (e && e.name === 'NotSupportedError') { const q = kanvas.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } }); } catch { /* browser lama */ } }
  document.addEventListener('pointerlockchange', () => { if (terkunci()) return; kunciT = performance.now() + 1250; tikus.tembak = tikus.bidik = 0; if (H.hidup()) H.jeda(); });
  // Gerakan mouse yang melonjak sendiri (cacat browser waktu kunci baru terpasang) dibuang
  addEventListener('mousemove', e => { if (!H.hidup() || !terkunci()) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 700 || Math.abs(y) > 700) return; const s = .00225 * A().peka / 100 * kali; tolehkan(x * s, -y * s); });
  addEventListener('mousedown', e => { if (!H.hidup() || !laptop || e.target !== kanvas && !terkunci()) return; e.preventDefault(); if (!terkunci()) { kunci(); return; } if (e.button === 0) { tikus.tembak = 1; tembakT = .1; } else if (e.button === 2) { if (ditahanKah()) setBidik(true); else setBidik(!bidikOn); tikus.bidik = 1; } else if (e.button === 1 || e.button === 3) picu('j1'); else if (e.button === 4) picu('kait'); });
  addEventListener('mouseup', e => { if (e.button === 0) tikus.tembak = 0; else if (e.button === 2) { if (tikus.bidik && ditahanKah()) lepasBidik(); tikus.bidik = 0; } if (e.button > 2 && H.hidup()) e.preventDefault(); });
  let rodaT = 0; addEventListener('wheel', e => { if (!H.hidup() || !terkunci() || performance.now() < rodaT || Math.abs(e.deltaY) < 4) return; rodaT = performance.now() + 180; picu('ganti'); }, { passive: true });
  addEventListener('contextmenu', e => { if (H.hidup() && !e.target.closest('input')) e.preventDefault(); });

  // ---------- sentuhan ----------
  // Tiap jari punya satu tugas sejak menempel sampai diangkat. Daftar e.touches selalu dicocokkan, jadi tombol tidak pernah nyangkut
  const hud = el('#hud'), stik = el('#stik'), biji = el('#stik i'), jari = new Map(), joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; const sk = () => typeof Tata === 'undefined' ? 1 : Tata.skala('stik'), R = () => 50 * ({ kecil: .85, sedang: 1, besar: 1.18 }[A().besar] || 1) * sk();
  const letakStik = () => { if (joy.id === null) { stik.classList.remove('pegang'); stik.style.transform = biji.style.transform = ''; } else { stik.classList.add('pegang'); const r = stik.getBoundingClientRect(), m = stik._m || (stik._m = [0, 0]); void r; stik.style.transform = `translate(${(joy.ox - m[0]) / sk()}px,${(joy.oy - m[1]) / sk()}px)`; biji.style.transform = `translate(${joy.x * R() / sk()}px,${joy.y * R() / sk()}px)`; } const l = joy.id !== null && -joy.y > .17 * Math.hypot(joy.x, joy.y) && Math.hypot(joy.x, joy.y) > .3; if (stik._l !== l) { stik._l = l; stik.classList.toggle('lari', l); } };
  function ukurStik() { stik.style.transform = ''; const r = stik.getBoundingClientRect(); stik._m = [r.left + r.width / 2, r.top + r.height / 2]; }
  function setBidik(v) { bidikOn = v; const b = el('#b-bidik'); if (b) b.classList.toggle('nyala', v); }
  function mulaiJari(t) {
    const b = t.target.closest ? t.target.closest('[data-t]') : null, k = b ? b.dataset.t : ''; if (k) { b.classList.add('tekan'); getar(8); if (k === 'tembak') { if (!sniperTahan()) tembakT = .1; } else if (k === 'bidik') { if (ditahanKah()) setBidik(true); else setBidik(!bidikOn); } else picu(k); jari.set(t.identifier, { k, b, x: t.clientX, y: t.clientY, t: performance.now() }); return; }
    const tetap = A().stik !== 'ikut' && stik._m; if (joy.id === null && tetap && Math.hypot(t.clientX - stik._m[0], t.clientY - stik._m[1]) < R() * 2.1) { joy.id = t.identifier; [joy.ox, joy.oy] = stik._m; joy.x = joy.y = 0; jari.set(t.identifier, { k: 'joy' }); gerakStik(t); return; }
    if (!tetap && t.clientX < innerWidth * .42 && joy.id === null) { joy.id = t.identifier; joy.ox = jepit(t.clientX, R() + 6, innerWidth * .42); joy.oy = jepit(t.clientY, R() + 6, innerHeight - R() * .7); joy.x = joy.y = 0; jari.set(t.identifier, { k: 'joy' }); gerakStik(t); return; }
    jari.set(t.identifier, { k: 'toleh', x: t.clientX, y: t.clientY, t: performance.now() });
  }
  function gerakStik(t) { let x = t.clientX - joy.ox, y = t.clientY - joy.oy; const r = R(), d = Math.hypot(x, y); if (d > r * 1.5 && A().stik === 'ikut') { const q = d - r * 1.5; joy.ox += x / d * q; joy.oy += y / d * q; x = t.clientX - joy.ox; y = t.clientY - joy.oy; } const e = Math.hypot(x, y) || 1, m = Math.min(1, e / r); joy.x = x / e * m; joy.y = y / e * m; letakStik(); }
  function gerakJari(t) {
    const j = jari.get(t.identifier); if (!j) return; if (j.k === 'joy') { gerakStik(t); return; } const w = performance.now(), x = t.clientX - j.x, y = t.clientY - j.y, l = Math.hypot(x, y) / Math.max(4, w - j.t); j.x = t.clientX; j.y = t.clientY; j.t = w; if (!x && !y) return; jariT = w;
    // usapan cepat berputar lebih jauh, usapan pelan tetap teliti
    const s = .0054 * A().peka / 100 * kali * (A().usap ? 1 + Math.min(.8, Math.max(0, l - .25) * .55) : 1); tolehkan(x * s, -y * s * .82);
  }
  function lepasJari(id) { const j = jari.get(id); if (!j) return; jari.delete(id); if (j.k === 'joy') { joy.id = null; joy.x = joy.y = 0; letakStik(); } else if (j.b) { j.b.classList.remove('tekan'); if (j.k === 'isi') lepasIsi(); else if (j.k === 'bidik' && ditahanKah()) lepasBidik(); else if (j.k === 'tembak' && sniperTahan()) { tembakT = .1; sisaB = .16; } } }
  const bukanMain = e => e.target.closest && e.target.closest('button.bulat, #skor');
  hud.addEventListener('touchstart', e => { if (!H.hidup() || bukanMain(e)) return; if (e.cancelable) e.preventDefault(); if (laptop) gaya(false); const ada2 = new Set([...e.touches].map(t => t.identifier)); for (const id of [...jari.keys()]) if (!ada2.has(id)) lepasJari(id); for (const t of e.changedTouches) mulaiJari(t); }, { passive: false });
  hud.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) gerakJari(t); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { const ada2 = new Set([...e.touches].map(t => t.identifier)); for (const id of [...jari.keys()]) if (!ada2.has(id)) lepasJari(id); }, { passive: true, capture: true });
  const ditahan = k => { for (const j of jari.values()) if (j.k === k) return 1; return 0; };

  // ---------- gyro ----------
  // Memutar HP mengelilingi garis tegak bumi = menoleh, memutar pada sumbu datar layar = mendongak. Garis tegaknya dari deviceorientation, jadi enak dipegang miring berapa pun
  const G = { ada: false, naik: null, lalu: 0, izin: 'belum', geser: [0, 0, 0], diam: 0 };
  const sudut = () => { let a = 0, luar = false; try { const o = window.top.screen.orientation; a = o && Number.isFinite(o.angle) ? o.angle : +window.top.orientation || 0; luar = window !== window.top && window.top.innerHeight > window.top.innerWidth; } catch { a = +window.orientation || 0; } return (a + (luar ? 90 : 0)) * Math.PI / 180; };
  function condong(e) { if (e.beta === null || e.gamma === null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; G.naik = [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]; }
  function putaran(e) {
    const r = e.rotationRate; if (!r || r.alpha === null) return; G.ada = true; const w = performance.now(), dt = Math.min(.05, (w - G.lalu) / 1000); G.lalu = w; if (!A().gyro || !H.hidup() || !dt) return; if (A().gyroKapan === 'bidik' && !G.bidik) return;
    const q = Math.PI / 180, W = [r.alpha * q, r.beta * q, r.gamma * q], d = Math.hypot(...W); if (d < .004) return; const halus = Math.min(1, d / .03), a = sudut(), kn = [Math.cos(a), -Math.sin(a), 0], at = [Math.sin(a), Math.cos(a), 0], n = G.naik || at, dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const tegak = dot(W, n), sisa = Math.hypot(dot(W, at), W[2]), y = -Math.sign(tegak) * Math.min(Math.abs(tegak) * 1.41, sisa), s = 1.9 * A().pekaGyro / 100 * kali * halus * dt; tolehkan(y * s, dot(W, kn) * s);
  }
  async function gyro(nyala) {
    if (!nyala) { removeEventListener('devicemotion', putaran); removeEventListener('deviceorientation', condong); G.ada = false; return true; }
    try { for (const K of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) if (K && typeof K.requestPermission === 'function' && await K.requestPermission() !== 'granted') { G.izin = 'tolak'; return false; } } catch { return false; } // iPhone: harus dari ketukan
    G.izin = 'boleh'; G.ada = false; removeEventListener('devicemotion', putaran); removeEventListener('deviceorientation', condong); addEventListener('devicemotion', putaran); addEventListener('deviceorientation', condong); await new Promise(r => setTimeout(r, 900)); return G.ada;
  }
  if (A().gyro && !(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function')) gyro(true);
  // iPhone meminta izin lagi tiap halaman dibuka, jadi ditanyakan waktu tombol main ditekan
  const siapGyro = () => { if (A().gyro && G.izin === 'belum') gyro(true); };

  // ---------- bantuan bidik. k = kekuatan dari pilihan waktu membuat game (0,1 sampai 0,5); mouse mendapat setengahnya karena sudah lebih teliti ----------
  // Tiga bagian: bidikan melambat di dekat badan lawan, ikut bergeser bersama lawan, dan waktu menembak atau membidik ditarik pelan sampai menyentuh badannya. Tidak pernah menarik ke kepala
  const B = { j: -1, y: 0, p: 0, dekat: 0 };
  function bantu(p, O, aku, W, k0, dt, aktif) {
    B.dekat = 0; const m = Aturan.mata(p), y0 = p.yaw + p.ty, p0 = p.pitch + p.tp; let n = 1, k = -1, ky = 0, kp = 0, kd = 1; for (let j = 0; j < O.length; j++) { const o = O[j]; if (j === aku || !o || !o.hidup || o.kebal > 0) continue; const x = o.x - m[0], y = o.y + Math.min(1.15, o.h * .66) - m[1], z = o.z - m[2], d = Math.hypot(x, y, z) || 1; if (d > 45 || Jurus.samar(o) || Aturan.kabut(W, m[0], m[1], m[2], o.x, o.y + 1.1, o.z)) continue; const a = Math.atan2(x, -z), b = Math.asin(y / d), u = Math.hypot(Bot.beda(a, y0) * Math.cos(b), (b - p0) * .7) / Math.max(.05, (.9 + 1.4 * k0) / d); if (u < n && !W.sinar(m[0], m[1], m[2], x / d, y / d, z / d, d)) { n = u; k = j; ky = a; kp = b; kd = d; } }
    if (k < 0) { B.j = -1; return 1; } const w = 1 - n; B.dekat = w; if (B.j === k && (laptop || performance.now() - jariT < 220 || joy.id !== null)) { const t = Math.min(.8, k0 * 1.5) * w; p.yaw += jepit(Bot.beda(ky, B.y), -.05, .05) * t; p.pitch = jepit(p.pitch + jepit(kp - B.p, -.03, .03) * t * .6, -1.5, 1.5); }
    if (aktif) { const lebih = (v, b) => v - jepit(v, -b, b), q = 1 - Math.exp(-dt * k0 * 9 * Math.min(1, w * 2)); p.yaw += lebih(Bot.beda(ky, p.yaw), .24 / kd) * q; p.pitch = jepit(p.pitch + lebih(kp - p.pitch, .42 / kd) * q, -1.5, 1.5); }
    B.j = k; B.y = ky; B.p = kp; return 1 - Math.min(.6, k0 * 1.1) * w;
  }

  // Dipanggil sekali tiap bingkai. rasio = pembesaran bidikan sekarang (1 = tidak membidik)
  function baca(p, O, aku, W, rasio, dt, boleh, kuat = .25) {
    const s = Aturan.S[p.sen[p.pakai]], b = p.bidik; kali = 1 + (rasio * (s.teropong ? A().teropong : A().bidik) / 100 - 1) * b; if (tikus.tembak || ditahan('tembak')) kali *= A().pekaTembak / 100; kini = s; G.bidik = b > .3 || bidikOn; const g = A().bantu && boleh && !s.tajam ? bantu(p, O, aku, W, laptop ? kuat * .5 : kuat, dt, b > .3 || tikus.tembak || ditahan('tembak')) : 1; if (dYaw || dPitch) { Aturan.lihat(p, dYaw * g, dPitch * g); dYaw = dPitch = 0; }
    let x = ada('kanan') - ada('kiri'), y = ada('maju') - ada('mundur'); if (joy.id !== null) { const m = Math.hypot(joy.x, joy.y); if (m > .14) { const q = Math.min(1, (m - .14) / .62); x = joy.x / m * q; y = -joy.y / m * q; } } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const c = Math.cos(p.yaw), d = Math.sin(p.yaw);
    // ketukan tembak yang sangat singkat tetap keluar satu peluru, dan ketukan yang sedikit kecepetan ditunggu sebentar
    tembakT -= dt; if (p.jumlah !== jumlahLalu) { jumlahLalu = p.jumlah; tembakT = 0; } const jr = ditahan('tembak'); sisaB -= dt; const bidikT = A().tembakBidik && !s.tajam && s.jenis !== 'sg' && (jr || sisaB > 0); let t = tikus.tembak || jr && !sniperTahan() || tembakT > 0; if (!t && A().otomatis && !laptop && boleh && p.isiT <= 0 && (!s.teropong || b > .9)) { const m = Aturan.mata(p), h = Aturan.tembus(W, O, aku, m, Aturan.arah(p.yaw + p.ty, p.pitch + p.tp)); t = h.j >= 0 && !(O[h.j].kebal > 0) && !Jurus.samar(O[h.j]) && !Aturan.kabut(W, m[0], m[1], m[2], O[h.j].x, O[h.j].y + 1.1, O[h.j].z) && h.d < (s.tajam ? 2.6 : Math.max(12, s.d1 * 1.15)); }
    let pamer = false; if (tahanIsi && performance.now() - tahanIsi > TAHAN) { tahanIsi = 0; pamer = true; }
    const I = { pamer, mx: c * x + d * y, mz: d * x - c * y, lompat: !!sekali.lompat, luncur: !!sekali.luncur, kait: !!sekali.kait, j1: !!sekali.j1, j2: !!sekali.j2, ul: !!sekali.ul, tahan: A().tahanJ ? !!(ada('luncur') || ditahan('luncur')) : undefined, isi: !!sekali.isi || !!A().isiOto && p.mag[p.pakai] <= 0 && !s.tajam, ganti: sekali.ganti, tembak: !!t, bidik: !!(bidikOn || bidikT), jx: x, jy: y }; sekali.lompat = sekali.luncur = sekali.kait = sekali.isi = sekali.j1 = sekali.j2 = sekali.ul = 0; sekali.ganti = null; return I;
  }
  function bersih() { tahanIsi = 0; tekan.clear(); for (const id of [...jari.keys()]) lepasJari(id); tahanIsi = 0; tikus.tembak = tikus.bidik = 0; dYaw = dPitch = 0; tembakT = 0; for (const k in sekali) sekali[k] = k === 'ganti' ? null : 0; setBidik(false); }
  function rupa() { const h = hud.classList; for (const b of ['kecil', 'sedang', 'besar']) h.toggle('t-' + b, A().besar === b); h.toggle('tembakkiri', !!A().kiri); h.toggle('hpangka', !!A().hpAngka); const b = el('#bidikan'); b.dataset.b = A().bidikan; b.style.setProperty('--wb', { putih: '#fff', hijau: '#5dff7a', kuning: '#ffe14a', biru: '#54d8ff' }[A().warnaB] || '#fff'); if (typeof Tata !== 'undefined') Tata.terap(); hud.style.setProperty('--pekat', A().bayang / 100); requestAnimationFrame(ukurStik); } addEventListener('resize', () => requestAnimationFrame(ukurStik));
  return { pasang(h) { H = h; }, baca, bersih, rupa, getar, kunci, lepasKunci() { if (terkunci()) document.exitPointerLock(); }, terkunci, gyro, siapGyro, setBidik, G, B, tolehkan, picu, get laptop() { return laptop; }, get bidik() { return bidikOn; }, uji: { tikus, jari, joy } };
})();
