// Mesin permainan: giliran, bidikan, tembakan, animasi, efek, dan hasil. Dipakai mode bot dan online; tombol dan room ada di app.js.
// Alur satu tembakan: bidik -> ancang (stik diayun) -> anim (rekaman Fisika.sim diputar) -> selesai (Aturan.hitung sudah dihitung di awal).
// Pemain 0 dan 1 memakai nomor yang sama di kedua layar. `aku` = nomor kita.
const Game = (() => {
  const { W, H, R, LUBANG } = Fisika, GILIR = 45, TARIK = 270, $ = q => document.querySelector(q), pick = a => a[Math.floor(Math.random() * a.length)], jepit = (v, a, b) => Math.max(a, Math.min(b, v)), kini = () => performance.now();
  const MEJA = { mudah: ['hijau', 50, 100], sedang: ['biru', 100, 150], susah: ['marun', 150, 200], iblis: ['ungu', 800, 1000] };
  // {b} = nama yang diejek
  const FOUL_AKU = ['Itu stik, bukan sapu, {b}!', 'Kacung banget, {b}.', 'Bawak latak, {b}!', 'Bisa main gak lu, {b}?', 'Surend dek, {b}.', 'Bola putihnya ikut malu, {b}.', 'Woilah, {b}! Bola putihnya salah apa?', 'Stiknya gak beres, {b}.'], FOUL_LAWAN = ['Kacung! Makasih bolanya, {b}.', 'Foul terus, {b}. Sa tampung ko.', 'Bawak latak, {b}!', 'Apa coba, {b}?', 'Weladalah, {b}. Foul kok hobi.'];
  const LUPUT_AKU = ['Hampir. Hampir kacung.', 'Hoki aja nggak punya.', 'Mejanya miring? Bukan, kamunya.', 'Anginnya kencang ya, bro?', 'Bolanya nyasar ke Ngawi.', 'Hanya bisa tersenyum.'], LUPUT_LAWAN = ['Meleset. Gampang banget.', 'Cuma segitu, {b}?', 'Loco, {b}. Loco.', 'Lucu banget loh ya, {b}.', 'Hamba penat lihatnya, {b}.'], BANK = ['Pantulan maut!', 'Dihitung pakai rumus!', 'Gua kasih paham!', 'Unjuk kebolehan!', 'Amboy, mantulnya!', 'Mendut-mendut, terus blukutuk!'];
  const MENANG = ['Ko semua sa tampung, {b}!', 'Gampang banget, {b}.', 'Pulang, {b}. Belajar nyapu dulu.', 'Hamba penat menang terus, {b}.', '{b} hanya bisa tersenyum.'], KALAH = ['Sa tampung ko, {b}!', 'Bisa main gak lu, {b}?', 'Kacung resmi: {b}.', 'Stikmu mending buat jemuran, {b}.', 'Weladalah, {b}. Mejanya dipel aja.', 'Pulang ke Ngawi, {b}. Stiknya ditinggal.'];
  const Mod = { lintas: false, bank: false, fisika: false, pecah: false };

  let mode = '', lv = 'mudah', G = null, aku = 0, P = [], benih = 0, ancang = null, anim = null, sisaStik = null, botIt = null, hold = 0, mulaiAt = 0, lastT = 0, usai = false, tandaSampai = 0, runtun = 0, hening = 0, kunci = false, stat = {}, jeda = false, acara = null, ramalan = null, tutor = 0, terkirim = false;
  const aim = { a: 0, power: 0, putih: null, mode: '' }, spin = { sx: 0, sy: 0 }; let onTembak = null, onHasil = null;
  const giliranAku = () => !!G && G.menang < 0 && G.giliran === aku && !anim && !ancang, bebasInput = () => giliranAku() && !jeda && kini() >= hold && !document.documentElement.classList.contains('tegak'), bisaGeser = () => giliranAku() && (G.cit || G.pertama);
  const putih = () => aim.putih || G.b[0], arah = () => [Math.cos(aim.a), Math.sin(aim.a)], adaBola = i => anim ? !anim.jatuh[i] && G.b[i].on : G.b[i].on, isi = (t, n) => t.replace('{b}', n), sebut = p => (P[p] && (P[p].sebut || P[p].nama)) || 'bro';

  // ---------- mulai ----------
  function siap(m, pemain, sendiri, kain) { antre.length = 0;
    mode = m; P = pemain.map(p => ({ foul: 0, panik: 0, ...p })); aku = sendiri; ancang = anim = sisaStik = botIt = acara = ramalan = null; hold = 0; usai = false; runtun = 0; hening = 0; kunci = false; jeda = false; stat = { masuk: 0, bank: 0, foul: 0, tembak: 0 }; spin.sx = spin.sy = 0; aim.power = 0; aim.putih = null; terkirim = false;
    Gambar.bersihEfek(); Gambar.susunArah(); Gambar.tema(kain); Sfx.unlock(); Ui.putaran(0, 0); Ui.tenaga(0); tutor = Ui.Simpan.get().tutor || 0;
  }
  function mulaiBot(level, saya) { siap('bot', [saya, { nama: Bot.nama(level), muka: Ui.MUKA_BOT[level], stik: Ui.STIK_BOT[level] }], 0, MEJA[level][0]); lv = level; benih = Math.random() * 1e9 | 0; G = Aturan.baru(); Dompet.catat({ main: 1, bot: 1 }).catch(() => {}); buka(MEJA[level].slice(1).map(n => n.toLocaleString('id-ID')).join('–')); }
  function mulaiOnline(init, pemain, mi, kode) { siap('online', pemain, mi, 'biru'); G = Net.buka(init.g); benih = [...kode].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7); Dompet.catat({ main: 1, online: 1 }).catch(() => {}); buka('150+'); }
  function buka(hadiah) { Ui.mainkan(P, aku, hadiah); hudSegar(); mulaiGiliran(true); }
  function reset() { G = null; ancang = anim = sisaStik = botIt = acara = null; mode = ''; Gambar.bersihEfek(); Ejek.hide(); }

  // ---------- giliran ----------
  function mulaiGiliran(baru) {
    mulaiAt = kini(); botIt = null; ramalan = null; kunci = false; tandaSampai = kini() + 3200; const c = G.b[0]; aim.power = 0; aim.mode = ''; terkirim = false; Ui.tenaga(0);
    if (G.cit || !c.on) { const [x, y] = Bot.spotBebas(G, c.on ? c.x : W / 4, c.on ? c.y : H / 2); aim.putih = { x, y }; } else aim.putih = null;
    arahAwal(); undangAcara(); hudSegar(); const saya = G.giliran === aku;
    if (baru) Ui.spanduk(saya ? 'Kamu yang memecah' : `${P[1 - aku].nama} memecah duluan`, saya ? 'Hantam sekeras mungkin' : 'Siap-siap diejek', saya ? 'hijau' : 'merah'); else if (saya && !runtun) Ui.spanduk('Giliranmu', G.cit ? 'Bola putih boleh kamu pindah' : '', 'hijau'); if (saya && !baru && !runtun && navigator.vibrate && Ui.Simpan.get().getar) navigator.vibrate(30); petunjuk();
  }
  // Bidikan awal mengarah ke bola sah terdekat, supaya pemain tidak mulai dari arah kosong
  function arahAwal() { const c = putih(); let best = 1e9; for (const i of Aturan.sasaran(G)) { const b = G.b[i], d = Math.hypot(b.x - c.x, b.y - c.y); if (d < best) { best = d; aim.a = Math.atan2(b.y - c.y, b.x - c.x); } } }
  function petunjuk() { if (!giliranAku() || tutor > 2) return Ui.tip(''); const tikus = matchMedia('(hover: hover) and (pointer: fine)').matches; if (tutor === 0) Ui.tip(tikus ? 'Gerakkan mouse di meja untuk membidik' : 'Geser jarimu di meja untuk membidik', 'meja'); else if (tutor === 1) Ui.tip(tikus ? 'Tahan klik, tarik mundur, lalu lepas untuk menembak' : 'Tarik stik ini ke bawah, lalu lepas', tikus ? 'meja' : 'tenaga'); else Ui.tip('Tekan bola ini untuk memberi putaran', 'putar'); }
  function lulus(n) { if (tutor !== n) return; tutor = n + 1; Ui.Simpan.set('tutor', tutor); petunjuk(); }
  // Raut muka: panik waktu baru foul atau tertinggal jauh, sombong waktu unggul, nangis waktu kalah. Benjol bertambah tiap dua foul
  function raut(p) { if (!G) return 'biasa'; if (G.menang >= 0) return G.menang === p ? 'sombong' : 'nangis'; if (kini() < P[p].panik) return 'panik'; const s = sisa(p) - sisa(1 - p); return s >= 3 ? 'panik' : s <= -3 ? 'sombong' : 'biasa'; }
  const sisa = p => G.kel[p] ? Aturan.milik(G.kel[p], G.b).filter(adaBola).length : 7;
  function hudSegar() { if (!G) return; Ui.hud([0, 1].map(p => { const k = G.kel[p], semua = k ? (k === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]) : [], ada = semua.filter(adaBola); return { aktif: G.menang < 0 && G.giliran === p, bola: k ? (ada.length ? semua.map(i => ada.includes(i) ? i : 0) : [8]) : null, raut: raut(p), benjol: Math.min(3, Math.ceil(P[p].foul / 2)) }; }), G.menang < 0 && giliranAku()); }

  // ---------- gangguan warung ----------
  // Sama untuk kedua pemain karena dihitung dari benih dan nomor tembakan. Hanya mengganggu mata, bukan jalannya bola
  function undangAcara() { if (acara && acara.jenis === 'gelap') acara.padam = kini(); if (G.n < 3 || G.menang >= 0) return; let h = Math.imul(benih ^ G.n * 2654435761, 1597334677); h = ((h ^ h >>> 15) >>> 0) / 4294967296; if (h < .06) { acara = { jenis: 'gelap', t: kini() }; Ui.spanduk('Listrik warung turun!', 'Belum bayar token', 'merah'); } else if (h < .13) { acara = { jenis: 'kucing', t: kini() }; Sfx.meong(); } }
  function gambarAcara(now) { if (!acara) return; const t = (now - acara.t) / 1000; if (acara.jenis === 'kucing') { if (t > 7) acara = null; else Gambar.kucing(t / 7, t); } else { const k = acara.padam ? 1 - (now - acara.padam) / 500 : Math.min(1, t * 3) * (t < .7 && t % .2 < .08 ? .3 : 1); if (k <= 0) { acara = null; return; } const c = anim ? posisi(0) : putih(); Gambar.gelap(k, c.x, c.y); } }

  // ---------- tembakan ----------
  // siapa: 'aku' (stik sudah ditarik), 'bot' atau 'net' (stiknya diayun dulu supaya lawan terlihat membidik)
  function mulaiTembak(tem, siapa, rec) {
    if (anim || ancang) return; if (G.pertama && (siapa === 'aku' ? Mod.pecah : siapa === 'net' && rec.g.m >= 0)) tem = { ...tem, penuh: true }; const res = Fisika.sim(G.b, tem, { rekam: true }), out = Aturan.hitung(G, res); if (siapa === 'net') out.G = Net.buka(rec.g); else if (mode === 'online') out.G = Net.buka(Net.kemas(out.G)); // dua layar memakai angka yang sama persis
    if (siapa === 'aku') { stat.tembak++; if (mode === 'online' && onTembak) onTembak(tem, out); lulus(1); Ui.tip(''); }
    if (tem.cx !== undefined) aim.putih = { x: tem.cx, y: tem.cy }; ancang = { tem, siapa, res, out, t: 0, dari: aim.a, ke: Math.atan2(tem.dy, tem.dx), tarik: siapa === 'aku' ? aim.power * TARIK : 40 + tem.v * 230, dur: siapa === 'aku' ? .06 : 1.25 }; aim.mode = ''; Ui.kendali(false);
  }
  function lepas() {
    const a = ancang, c = putih(), l = Math.hypot(a.tem.dx, a.tem.dy) || 1; ancang = null; aim.a = a.ke; sisaStik = { x: c.x, y: c.y, dx: a.tem.dx / l, dy: a.tem.dy / l, t: 0 }; anim = { ...a, rec: a.res.rec, ev: a.res.ev, dur: a.res.t, t: 0, f: 0, e: 0, jatuh: {}, awal: G.pertama, sentuh: false }; if (aim.putih) { G = { ...G, b: G.b.map((b, i) => i ? b : { ...aim.putih, on: true }) }; } aim.putih = null; aim.power = 0; Ui.tenaga(0);
    Sfx.stik(a.tem.v); Gambar.percik(c.x - sisaStik.dx * R, c.y - sisaStik.dy * R, 5, '#8cc8ff', { v: 260, r: 7, arah: aim.a + Math.PI }); const s = Skin.BY[P[G.giliran].stik]; if (s && s.id === 'ultima') { Gambar.cincin(c.x, c.y, '#ff62dc', 260, .6); Sfx.ultima(); }
  }
  // Keadaan bola ke-i pada saat ini, dari rekaman (dihaluskan antar-frame)
  function posisi(i) { const a = anim.rec[anim.f], b = anim.rec[Math.min(anim.f + 1, anim.rec.length - 1)], k = b.t > a.t ? jepit((anim.t - a.t) / (b.t - a.t), 0, 1) : 0, j = i * 3; return { x: a.p[j] + (b.p[j] - a.p[j]) * (b.p[j + 2] ? k : 0), y: a.p[j + 1] + (b.p[j + 1] - a.p[j + 1]) * (b.p[j + 2] ? k : 0), on: a.p[j + 2] > .5, w: [a.w[j], a.w[j + 1], a.w[j + 2]] }; }
  function jalan(dt) {
    anim.t += dt; while (anim.f < anim.rec.length - 1 && anim.rec[anim.f + 1].t <= anim.t) anim.f++; while (anim.e < anim.ev.length && anim.ev[anim.e].t <= anim.t) kejadian(anim.ev[anim.e++]);
    for (let i = 0; i < 16; i++) { const q = posisi(i); if (q.on && !anim.jatuh[i]) Gambar.putar(i, q.w[0], q.w[1], q.w[2], dt); } const c = posisi(0), s = P[G.giliran].stik, g = EFEK[s]; if (g && !anim.jatuh[0] && Math.hypot(c.w[0], c.w[1]) > 6) Gambar.percik(c.x, c.y, s === 'ultima' ? 2 : 1, s === 'ultima' ? pick(['#ff62dc', '#ffe27a', '#5fe0ff']) : g, { v: 40, hidup: .5, r: 13 });
    if (anim.t >= anim.dur + (Object.values(anim.jatuh).some(j => anim.t - j.t < .4) ? .4 : .12)) selesai();
  }
  const EFEK = { api: '#ff7a1f', listrik: '#66ccff', galaksi: '#a06bff', futuristik: '#22e6ff', emas: '#ffd24a', 'es-kristal': '#a9ecff', 'naga-batu': '#7be35a', ultima: '#ff62dc', 'neon-pink': '#ff3fb4' }; // warna jejak bola putih
  function kejadian(e) {
    const keras = Math.min(1, e.v / 3600), s = P[G.giliran].stik, w = EFEK[s];
    if (e.k === 'b') {
      const a = posisi(e.a), b = posisi(e.b), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (anim.awal && !anim.sentuh) { Sfx.pecah(); Gambar.goyang(keras > .5 ? 1.6 : .4); Gambar.cincin(x, y, '#ffffff', 320, .5); Gambar.percik(x, y, 26, '#fff2c0', { v: 1500, r: 12, hidup: .5 }); getar(60); } else if (keras > .015) { Sfx.klik(keras); if (keras > .25) { Gambar.percik(x, y, 3 + keras * 9 | 0, '#fff6d8', { v: 300 + keras * 900, r: 7, hidup: .28 }); getar(12); } }
      if (!anim.sentuh && w) { Gambar.cincin(x, y, w, s === 'ultima' ? 260 : 130, .55); Gambar.percik(x, y, s === 'ultima' ? 26 : 10, w, { v: 900, r: 11 }); } anim.sentuh = true;
    } else if (e.k === 'c') { if (keras > .02) Sfx.pantul(keras); if (keras > .12) { const a = posisi(e.a); Gambar.percik(a.x, a.y, 3, '#d9f2df', { v: 180, r: 10, hidup: .5, jenis: 'debu' }); } }
    else {
      const L = LUBANG[e.pk], a = posisi(e.a); anim.jatuh[e.a] = { t: e.t, x: a.x, y: a.y, vx: e.vx, vy: e.vy, k: e.pk }; Sfx.masuk(); getar(25); const warna = e.a ? Gambar.warnaBola(e.a) : '#ff4b4b'; Gambar.cincin(L[0], L[1], e.a ? '#ffe27a' : '#ff4b4b', 95, .5); Gambar.percik(L[0], L[1], 14, warna === '#141416' ? '#ffffff' : warna, { v: 620, r: 12, hidup: .6 });
      if (s === 'ultima' && e.a) { Gambar.cincin(L[0], L[1], '#ff62dc', 320, .8); Gambar.percik(L[0], L[1], 34, '#ffe27a', { v: 1200, r: 15, hidup: .9 }); Sfx.ultima(); } if (!e.a) Sfx.womp(); hudSegar();
    }
  }
  const getar = ms => { if (Ui.Simpan.get().getar && navigator.vibrate) navigator.vibrate(ms); };
  function selesai() {
    const a = anim, info = a.out.info, p = G.giliran, saya = p === aku, lama = G; anim = null; G = a.out.G; if (info.ulang) Gambar.susunArah();
    if (saya) { stat.masuk += (info.punya || 0) + (G.menang === aku && info.delapan ? 1 : 0); if (info.bank && info.punya) stat.bank++; if (info.foul) { stat.foul++; Dompet.catat({ foul: 1 }).catch(() => {}); } } if (info.foul) { P[p].foul++; P[p].panik = kini() + 6000; }
    if (G.menang >= 0) { hudSegar(); return akhir(info.pesan); } runtun = info.lanjut ? runtun + 1 : 0; cerita(p, info, lama); mulaiGiliran();
  }
  function ejek(teks, dari, buruk, opt = {}) { const who = P[dari].nama, sec = opt.sec || Ejek.time(teks, buruk); Ejek.show(teks, { who: opt.who || who, face: Muka.face(P[dari].muka, 'sombong', 0), bad: buruk, light: !!opt.light, at: opt.at || '', sec }); if (!opt.light) hold = Math.max(hold, kini() + sec * 1000 + 200); }
  function cerita(p, info, lama) {
    const saya = p === aku, nm = P[p].nama; if (info.ulang) return Ui.spanduk('Rak diulang', info.pesan, 'kuning');
    if (info.foul) { ejek(isi(pick(saya ? FOUL_AKU : FOUL_LAWAN), sebut(p)), 1 - p, saya, { who: `Foul: ${info.pesan.toLowerCase()}` }); return; }
    if (info.grup) return Ui.spanduk(saya ? `Bolamu: ${NAMA[info.grup]}` : `${nm} ambil ${NAMA[info.grup]}`, saya ? RINCI[info.grup] : `Bolamu ${NAMA[G.kel[aku]]}, ${RINCI[G.kel[aku]].toLowerCase()}`, saya ? 'hijau' : 'kuning');
    if (G.kel[p] && !Aturan.milik(G.kel[p], G.b).length && Aturan.milik(G.kel[p], lama.b).length) return Ui.spanduk(saya ? 'Tinggal bola 8!' : `${nm} tinggal bola 8`, saya ? 'Jangan sampai grogi' : 'Berdoa dulu', saya ? 'kuning' : 'merah');
    if (info.bank && info.punya) { Ui.spanduk('Bank shot!', saya ? pick(BANK) : `${nm} pamer`, 'kuning'); return; } if (info.punya > 1) return Ui.spanduk(`${info.punya} bola sekaligus!`, saya ? 'Pura-pura sengaja aja' : 'Hoki kok bangga', 'kuning'); if (runtun > 2) return Ui.spanduk(`${runtun} kali beruntun`, saya ? 'Lawanmu mulai keringetan' : 'Kamu cuma nonton', saya ? 'hijau' : 'merah');
    if (!info.lanjut && !lama.pertama && ++hening > 2 && Math.random() < .6) { hening = 0; ejek(isi(pick(saya ? LUPUT_AKU : LUPUT_LAWAN), sebut(p)), 1 - p, saya, { light: true, at: 'bawah' }); }
  }
  const NAMA = { solid: 'polos', stripe: 'belang' }, RINCI = { solid: 'Nomor 1 sampai 7', stripe: 'Nomor 9 sampai 15' };

  // ---------- akhir ----------
  function akhir(alasan) {
    if (usai) return; usai = true; const menang = G.menang === aku, lawan = P[1 - aku].nama; Ui.kendali(false); Ui.tip(''); acara = null; let hadiah; if (typeof Sosial !== 'undefined') Sosial.hasil({ menang: menang ? 1 : 0, lawan: mode === 'bot' ? 'bot' : 'net', dari: MEJA, level: lv, uid: mode === 'online' ? Net.lawan : '' });
    if (mode === 'bot') { const [, lo, hi] = MEJA[lv]; hadiah = menang ? lo + Math.round(Math.random() * (hi - lo)) : 20; } else hadiah = menang ? 150 + 28 * Math.min(7, stat.masuk) : 25;
    const kata = isi(pick(menang ? MENANG : KALAH), sebut(menang ? 1 - aku : aku)), klaim = Dompet.klaim(hadiah, mode === 'bot' ? 'bot-' + lv : 'online', { menang: menang ? 1 : 0, kalah: menang ? 0 : 1, masuk: stat.masuk, bank: stat.bank });
    ejek(kata, G.menang, !menang, { sec: 3 }); if (menang) { Sfx.menang(); Gambar.konfeti(hemat() ? 80 : 150); } else Sfx.kalah(); setTimeout(() => { if (!usai || !G) return; Ui.hasil({ menang, lawan, hadiah, kata, alasan: alasan || '', stat: { ...stat }, P, aku, online: mode === 'online' }); klaim.then(ok => { if (!ok) Ui.toast('Hadiah belum tercatat. Cek internetmu.', 3200); }); if (onHasil) onHasil(menang); }, 3100);
  }
  const hemat = () => matchMedia('(pointer: coarse)').matches;
  function paksaSelesai(idx, alasan) { if (!G || G.menang >= 0) return; ancang = anim = null; G = { ...G, menang: idx }; hudSegar(); akhir(alasan); }

  // ---------- kendali ----------
  const dunia = e => { const r = $('#game').getBoundingClientRect(); return [(e.clientX - r.left - Gambar.px(0)) / Gambar.S, (e.clientY - r.top - Gambar.py(0)) / Gambar.S]; };
  function geserPutih(x, y) { x = jepit(x, R + 2, G.pertama ? W / 4 : W - R - 2); y = jepit(y, R + 2, H - R - 2); if (Bot.bebas(G, x, y)) { aim.putih = { x, y }; ramalan = null; } }
  function tembakAku() {
    const [dx, dy] = arah(), tem = { dx, dy, v: jepit(aim.power, .02, 1), sx: spin.sx, sy: spin.sy }; if (aim.putih) { tem.cx = aim.putih.x; tem.cy = aim.putih.y; } mulaiTembak(tem, 'aku'); spin.sx = spin.sy = 0; Ui.putaran(0, 0);
  }
  const lepasTenaga = () => { aim.mode = ''; if (aim.power >= .03 && bebasInput()) tembakAku(); else { aim.power = 0; Ui.tenaga(0); } }, setTenaga = p => { aim.power = jepit(p, 0, 1); ramalan = null; Ui.tenaga(aim.power); };
  function pasangInput() {
    const c = $('#game'); let d = null;
    // Meja. Sentuhan: geser = memutar bidikan sebesar geserannya, ketuk = membidik titik itu. Mouse: gerak = bidik, tahan lalu tarik = tenaga, klik = kunci arah
    c.addEventListener('pointerdown', e => {
      if (e.button === 2) { d = null; aim.mode = ''; setTenaga(0); return; } if (!bebasInput() || d) return; const [x, y] = dunia(e), b = putih(), dekat = Math.hypot(x - b.x, y - b.y) * Gambar.S; c.setPointerCapture(e.pointerId); d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: kini(), a: aim.a, th: Math.atan2(y - b.y, x - b.x), jauh: 0 };
      if (bisaGeser() && dekat < (e.pointerType === 'mouse' ? Math.max(14, R * Gambar.S * 1.3) : 34)) { d.jenis = 'putih'; d.ox = b.x - x; d.oy = b.y - y; } else if (e.pointerType === 'mouse') { d.jenis = 'tarik'; aim.mode = 'tarik'; } else d.jenis = 'putar';
    });
    c.addEventListener('pointermove', e => {
      if (!d) { if (e.pointerType === 'mouse' && bebasInput() && !kunci) { const [x, y] = dunia(e), b = putih(), l = Math.hypot(x - b.x, y - b.y); if (l > R * 1.6) { aim.a = Math.atan2(y - b.y, x - b.x); ramalan = null; d0 += 1; if (d0 > 25) lulus(0); } c.style.cursor = bisaGeser() && l < R * 1.6 ? 'grab' : 'crosshair'; } return; }
      if (e.pointerId !== d.id) return; d.jauh = Math.max(d.jauh, Math.hypot(e.clientX - d.x, e.clientY - d.y)); const [x, y] = dunia(e), b = putih();
      if (d.jenis === 'putih') geserPutih(x + d.ox, y + d.oy); else if (d.jenis === 'tarik') { const [ux, uy] = arah(), tarik = -((e.clientX - d.x) * ux + (e.clientY - d.y) * uy); setTenaga((tarik - 6) / Math.min(230, Gambar.ch * .36)); }
      else if (Math.hypot(x - b.x, y - b.y) > R * 1.2) { const th = Math.atan2(y - b.y, x - b.x); let s = th - d.th; while (s > Math.PI) s -= 2 * Math.PI; while (s < -Math.PI) s += 2 * Math.PI; aim.a += s; d.th = th; ramalan = null; if (d.jauh > 40) lulus(0); }
    });
    const lepasJari = e => {
      if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (e.type === 'pointercancel') { aim.mode = ''; return setTenaga(0); }
      if (q.jenis === 'tarik') { if (q.jauh < 6) { kunci = !kunci; Ui.toast(kunci ? 'Arah terkunci. Klik lagi untuk membuka.' : 'Arah dibuka', 1300); } lepasTenaga(); } else if (q.jenis === 'putar' && q.jauh < 9 && kini() - q.t < 350) { const [x, y] = dunia(e), b = putih(); if (Math.hypot(x - b.x, y - b.y) > R * 1.5) { aim.a = Math.atan2(y - b.y, x - b.x); ramalan = null; lulus(0); } }
    }; let d0 = 0; c.addEventListener('pointerup', lepasJari); c.addEventListener('pointercancel', lepasJari); c.addEventListener('contextmenu', e => e.preventDefault());
    // Batang tenaga di kiri: tarik ke bawah, lepas untuk menembak, kembalikan ke atas untuk batal
    const t = $('#tenaga'); let ty = null; t.addEventListener('pointerdown', e => { if (!bebasInput()) return; t.setPointerCapture(e.pointerId); ty = e.clientY; aim.mode = 'tarik'; }); t.addEventListener('pointermove', e => { if (ty != null) setTenaga((e.clientY - ty - 4) / (t.clientHeight * .72)); }); t.addEventListener('pointerup', () => { if (ty == null) return; ty = null; lepasTenaga(); }); t.addEventListener('pointercancel', () => { ty = null; aim.mode = ''; setTenaga(0); });
    // Roda di kanan: menggeser bidikan sedikit demi sedikit
    const r = $('#roda'); let ry = null, putar = 0, tik = 0; r.addEventListener('pointerdown', e => { if (!bebasInput()) return; r.setPointerCapture(e.pointerId); ry = e.clientY; kunci = true; }); r.addEventListener('pointermove', e => { if (ry == null) return; const s = e.clientY - ry; ry = e.clientY; aim.a += s * .00075; putar += s; r.style.setProperty('--g', putar + 'px'); ramalan = null; if (Math.abs(putar - tik) > 9) { tik = putar; Sfx.tik(); } }); for (const n of ['pointerup', 'pointercancel']) r.addEventListener(n, () => { ry = null; });
    c.addEventListener('wheel', e => { if (!bebasInput()) return; e.preventDefault(); aim.a += Math.sign(e.deltaY) * .0018; kunci = true; ramalan = null; }, { passive: false });
    // Putaran bola putih
    const bp = $('#bola-besar'), set = e => { const k = bp.getBoundingClientRect(), n = k.width / 2; let x = (e.clientX - k.left - n) / n / .72, y = (e.clientY - k.top - n) / n / .72; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < .09) x = y = 0; spin.sx = +x.toFixed(2); spin.sy = +(-y).toFixed(2); ramalan = null; Ui.putaran(x, y); };
    bp.addEventListener('pointerdown', e => { bp.setPointerCapture(e.pointerId); set(e); }); bp.addEventListener('pointermove', e => { if (bp.hasPointerCapture(e.pointerId)) set(e); }); $('#btn-putar').addEventListener('click', () => { if (bebasInput()) { Ui.bukaPutaran(true); lulus(2); } }); $('#putar-latar').addEventListener('pointerdown', e => { if (!e.target.closest('#bola-besar')) Ui.bukaPutaran(false); }); $('#putar-reset').addEventListener('click', () => { spin.sx = spin.sy = 0; Ui.putaran(0, 0); });
    addEventListener('keydown', e => { if (!bebasInput() || e.target.closest('input,dialog')) return; const k = e.key, h = e.shiftKey ? .0006 : .006; if (k === 'ArrowLeft' || k === 'ArrowRight') { aim.a += k === 'ArrowLeft' ? -h : h; kunci = true; ramalan = null; } else if (k === 'ArrowUp' || k === 'ArrowDown') setTenaga(aim.power + (k === 'ArrowUp' ? .04 : -.04)); else if (k === ' ') lepasTenaga(); else return; e.preventDefault(); });
  }

  // ---------- bot dan online ----------
  function botJalan(now) {
    if (!botIt) botIt = { it: Bot.cari(G, lv), t: now, hasil: null, min: 700 + Math.random() * 700 }; const batas = kini() + (hemat() ? 6 : 9); while (!botIt.hasil && kini() < batas) { const r = botIt.it.next(); if (r.done) botIt.hasil = r.value; }
    aim.a += Math.sin(now / 420) * .0035; if (botIt.hasil && now - botIt.t > botIt.min) { const tem = botIt.hasil; botIt = null; mulaiTembak(tem, 'bot'); }
  }
  const antre = []; function terimaTembakan(n, rec) { antre.push([n, rec]); }
  function ambilAntrean() { const [n, rec] = antre.shift(); if (!G || G.menang >= 0 || n <= G.n) return; if (n !== G.n + 1) { G = Net.buka(rec.g); mulaiGiliran(); return; } const tem = { dx: rec.dx, dy: rec.dy, v: rec.v, sx: rec.sx, sy: rec.sy }; if (rec.cx !== undefined) { tem.cx = rec.cx; tem.cy = rec.cy; } Ejek.hide(); hold = 0; mulaiTembak(tem, 'net', rec); }
  function cekWaktu() { const k = 1 - (kini() - mulaiAt) / 1000 / GILIR; Ui.jam(G.giliran, k); if (k > 0 || !giliranAku() || terkirim) return; terkirim = true; Ui.bukaPutaran(false); Ui.toast('Waktumu habis. Tembakannya asal jadi.', 2200); const b = Bot.pilih(G, 'mudah'); mulaiTembak({ ...b, v: Math.min(.3, b.v), sx: 0, sy: 0 }, 'aku'); }

  // ---------- bantuan pemilik ----------
  function ramal() {
    const [dx, dy] = arah(), c = putih(), v = aim.power > .02 ? aim.power : .5, k = [aim.a, v, c.x, c.y, spin.sx, spin.sy].join(); if (ramalan && ramalan.k === k) return ramalan; const res = Fisika.sim(G.b, { dx, dy, v, sx: spin.sx, sy: spin.sy, cx: c.x, cy: c.y }, { rekam: true, dt: 1 / 800 }), jalur = [];
    for (let i = 0; i < 16; i++) { if (!G.b[i].on && i) continue; const p = []; for (const f of res.rec) { const x = f.p[i * 3], y = f.p[i * 3 + 1], q = p.at(-1); if (!q || Math.hypot(x - q[0], y - q[1]) > 9) p.push([x, y]); if (!f.p[i * 3 + 2]) break; } if (p.length > 2) jalur.push({ id: i, p, masuk: !res.bola[i].on }); } return (ramalan = { k, res, jalur, v });
  }
  // Garis bidik: arah kedua bola sesudah bersentuhan diambil dari fisika yang sama dengan tembakannya
  let bidik = null; function garis(c, dx, dy) {
    const v = aim.power > .02 ? aim.power : .5, k = [aim.a, v, c.x, c.y, spin.sx, spin.sy].join(); if (bidik && bidik.k === k && bidik.b === G.b) return bidik.j; const j = Fisika.jalur(G.b, c.x, c.y, dx, dy, 0), s = j.kena && Fisika.sesudah(G.b, { dx, dy, v, sx: spin.sx, sy: spin.sy, cx: c.x, cy: c.y });
    if (s && s.id === j.kena.id) { const o = Math.hypot(s.ox, s.oy), p = Math.hypot(s.vx, s.vy); if (o > 1) j.objDir = { x: s.ox / o, y: s.oy / o }; j.cueDir = p > .06 * o ? { x: s.vx / p, y: s.vy / p } : null; } bidik = { k, b: G.b, j }; return j;
  }
  function bantuan(c, dx, dy) {
    if (Mod.lintas) Gambar.lintasan(ramal().jalur);
    if (Mod.bank) { const j = Fisika.jalur(G.b, c.x, c.y, dx, dy, 3), garis = [{ id: 0, p: [[c.x, c.y], ...j.seg.map(s => [s.x1, s.y1])], masuk: false }]; if (j.kena) { const t = j.kena.id, b = G.b[t], o = Fisika.jalur(G.b.map((q, i) => i === t ? { ...q, on: false } : q), b.x, b.y, j.objDir.x, j.objDir.y, 3); garis.push({ id: t, p: [[b.x, b.y], ...o.seg.map(s => [s.x1, s.y1])], masuk: o.lubang }); } Gambar.lintasan(garis); }
    if (Mod.fisika) { const r = ramal(), x = Gambar.ctx, j = Fisika.jalur(G.b, c.x, c.y, dx, dy, 0), pot = j.kena ? Math.round(Math.acos(jepit(dx * j.objDir.x + dy * j.objDir.y, -1, 1)) * 180 / Math.PI) + '°' : '-', e = r.res.bola[0], teks = [`Laju ${(Fisika.laju(r.v) / 1000).toFixed(1).replace('.', ',')} m/s`, `Potong ${pot}`, `Putaran ${spin.sx} / ${spin.sy}`, `Pantulan ${r.res.ev.filter(q => q.k === 'c').length}`, `Berhenti ${r.res.t.toFixed(1).replace('.', ',')} dtk`, e.on ? 'Putih aman' : 'Putih masuk!']; x.save(); x.font = '900 12px Nunito,sans-serif'; x.fillStyle = 'rgba(5,14,24,.82)'; const X = Gambar.px(0) + 10, Y = Gambar.py(0) + 10; x.fillRect(X, Y, 122, teks.length * 16 + 10); x.fillStyle = '#9fe9ff'; teks.forEach((t, i) => x.fillText(t, X + 8, Y + 17 + i * 16)); x.restore(); }
  }

  // ---------- gambar ----------
  function gambar(now) {
    Gambar.mulai(); if (!G) return Ui.latar ? Ui.latar(now) : undefined; const t = now / 1000, daftar = [];
    for (let i = 0; i < 16; i++) { if (anim) { const j = anim.jatuh[i]; if (j) { const k = (anim.t - j.t) / .3; if (k < 1) { const L = LUBANG[j.k], e = 1 - (1 - k) * (1 - k); daftar.push([i, j.x + (L[0] - j.x) * e, j.y + (L[1] - j.y) * e, k]); } continue; } if (!G.b[i].on) continue; const q = posisi(i); if (q.on) daftar.push([i, q.x, q.y, 0]); } else if (i === 0) { const c = putih(); if (aim.putih || c.on) daftar.push([0, c.x, c.y, 0]); } else if (G.b[i].on) daftar.push([i, G.b[i].x, G.b[i].y, 0]); }
    for (const [, x, y, k] of daftar) if (!k) Gambar.bayangan(x, y); const saya = giliranAku() && now >= hold - 1200, c = anim ? null : putih(), [dx, dy] = arah();
    if (saya && now < tandaSampai && G.kel[aku]) for (const i of Aturan.sasaran(G)) Gambar.tanda(G.b[i].x, G.b[i].y, t); if (!anim && P[G.giliran] && P[G.giliran].stik === 'ultima' && G.menang < 0) { Gambar.tanda(c.x, c.y, t * .6, '#ff62dc'); if (Math.random() < .25) Gambar.percik(c.x, c.y, 1, '#ff9ff0', { v: 120, r: 9 }); }
    for (const [i, x, y, k] of daftar) Gambar.bola(i, x, y, Math.max(0, k)); gambarAcara(now);
    if (saya) { if (Mod.lintas || Mod.bank || Mod.fisika) bantuan(c, dx, dy); if (Ui.Simpan.get().jejak && !Mod.lintas && !Mod.bank) { const j = garis(c, dx, dy); Gambar.bidikan(j, dx, dy, !j.kena || Aturan.sasaran(G).includes(j.kena.id)); } if (bisaGeser() && aim.mode !== 'tarik') Gambar.tangan(c.x, c.y, t); }
    if (G.menang < 0 && !anim) { const st = P[G.giliran].stik; if (ancang) { const k = ancang.t / ancang.dur, me = ancang.siapa === 'aku'; let a = ancang.ke, tr = ancang.tarik; if (me) tr *= 1 - k; else { let s = ancang.ke - ancang.dari; while (s > Math.PI) s -= 2 * Math.PI; while (s < -Math.PI) s += 2 * Math.PI; const m = Math.min(1, k / .5), h = m * m * (3 - 2 * m); a = ancang.dari + s * h; tr = k < .5 ? 8 : k < .93 ? 8 + (ancang.tarik - 8) * Math.sin((k - .5) / .43 * Math.PI / 2) : ancang.tarik * (1 - (k - .93) / .07); } Gambar.tongkat(c.x, c.y, Math.cos(a), Math.sin(a), Math.max(0, tr), st, t); } else Gambar.tongkat(c.x, c.y, dx, dy, aim.power * TARIK + 5 + Math.sin(t * 2.4) * 3, st, t, saya || G.giliran !== aku ? 1 : .5); }
    if (sisaStik) { const s = sisaStik, k = s.t / .4; if (k < 1) Gambar.tongkat(s.x, s.y, s.dx, s.dy, k * 90, P[G.giliran] ? P[G.giliran].stik : 'kayu-jati', t, 1 - k); } Gambar.gambarPartikel();
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - lastT) / 1000)); lastT = now; const beku = mode !== 'online' && (jeda || document.documentElement.classList.contains('tegak'));
    if (G && !beku) {
      if (sisaStik) { sisaStik.t += dt; if (sisaStik.t > .4) sisaStik = null; } if (ancang) { ancang.t += dt; if (ancang.t >= ancang.dur) lepas(); } else if (anim) jalan(dt); else if (G.menang < 0) { if (mode === 'online') { if (antre.length) ambilAntrean(); else cekWaktu(); } else if (G.giliran !== aku && now >= hold) botJalan(now); Ui.kendali(giliranAku() && now >= hold); } if (now % 500 < 17) hudSegar();
    } if (!beku) Gambar.partikelJalan(dt); gambar(now);
  }
  return {
    mulaiBot, mulaiOnline, terimaTembakan, pasangInput, frame, reset, hudSegar, paksaSelesai, Mod, aim, spin, set onTembak(f) { onTembak = f; }, set onHasil(f) { onHasil = f; }, set jeda(v) { jeda = !!v; }, get jeda() { return jeda; }, get G() { return G; }, get mode() { return mode; }, get aku() { return aku; }, get lv() { return lv; }, get P() { return P; }, get sibuk() { return !!(anim || ancang || antre.length); }, get bebas() { return bebasInput(); }, tembak(tem) { if (bebasInput()) mulaiTembak(tem, 'aku'); }, get hold() { return hold; }, uji: { acara: j => { acara = { jenis: j, t: kini() }; }, set G(v) { G = v; mulaiGiliran(); } },
    // Teks dan bunyi obrolan. i < 100 kalimat, mulai 100 emote. terima = dari lawan, jadi {b} diisi nama kita
    sapa(i, terima) { if (i >= 100) return { teks: Ui.EMOTE[i - 100] || '', emote: true }; const raw = Ui.SAYS[i] || ''; return { teks: isi(raw, sebut(terima ? aku : 1 - aku)) }; }
  };
})();
