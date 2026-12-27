// Sergap: putaran permainan. Gerak dan luka di aturan.js, gambar di panggung.js, layar permainan di hud.js, menu dan room di menu.js.
// Online: yang menembak menentukan kena, yang kena menentukan darah dan tumbangnya, tuan room menentukan skor dan pemenang.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], teks = (s, v) => { const e = typeof s === 'string' ? $(s) : s; if (e && e._t !== v) { e._t = v; e.textContent = v; } }, ikon = n => `<svg class="ik" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const { K, S, jepit, RAD } = Aturan, KUNCI = 'sergap', acakan = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const save = { name: 'Pemain' + Math.floor(100 + Math.random() * 900), muka: 'kasual', gaya: Gaya.sah(), mute: false, mus: .4, sfx: .9, peta: 0, lv: 'santai', isi: 4, tutor: 0, id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), stat: { main: 0, menang: 0, kill: 0, mati: 0, kepala: 0, tebas: 0, kait: 0, runtun: 0, teman: 0, emak: 0 }, rec: {} };
try {
  const baca = k => JSON.parse(localStorage.getItem(k) || '{}'), d = baca(KUNCI), lain = ['balap-nyolot', 'kabel-nyolot', 'stickman-nyolot', 'layangan-nyolot', 'catur-nyolot'].map(baca).find(v => typeof v.name === 'string' && v.name.trim()), n = typeof d.name === 'string' && d.name.trim() ? d.name : lain && lain.name; if (n) save.name = n.slice(0, 14);
  const mk = d.muka || lain && lain.muka; if (Muka.daftar.some(a => a.id === mk)) save.muka = mk; save.gaya = Gaya.sah(d.gaya); save.mute = !!d.mute; for (const k of ['mus', 'sfx']) if (Number.isFinite(d[k])) save[k] = jepit(d[k], 0, 1); if (Peta.TEMA[d.peta]) save.peta = d.peta; if (Bot.LV[d.lv]) save.lv = d.lv; if ([2, 3, 4].includes(d.isi)) save.isi = d.isi; save.tutor = d.tutor | 0;
  if (typeof d.id === 'string' && /^[a-z0-9]{8,16}$/.test(d.id)) save.id = d.id; if (d.stat && typeof d.stat === 'object') for (const k in d.stat) if (/^\w{1,20}$/.test(k)) save.stat[k] = Math.max(0, d.stat[k] | 0); if (d.rec && typeof d.rec === 'object') for (const [k, r] of Object.entries(d.rec).slice(0, 60)) if (r && typeof r.name === 'string') save.rec[k] = { name: r.name.slice(0, 14), w: r.w | 0, l: r.l | 0, at: +r.at || 0 };
} catch { /* mode privat */ }
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(save)); } catch { /* abaikan */ } }
let toastT = 0; function toast(t) { teks('#toast', t); $('#toast').classList.add('ada'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('ada'), 2600); }

// orang = siapa, H = badannya (Aturan.orang), R = keadaan gambarnya, J = antrean paket pemain jauh, bot = pikirannya
const M = { on: false, siap: false, jalan: false, jeda: false, mode: '', host: false, seed: 0, peta: 0, t: -9, mulaiDi: 0, orang: [], H: [], R: [], J: [], bot: [], aku: 0, target: 10, akhir: null, W: null, emak: null, catat: null, paksa: null };
const jam = new Set(), nanti = (ms, f) => { const id = setTimeout(() => { jam.delete(id); f(); }, ms); jam.add(id); }, nama = i => M.orang[i] ? M.orang[i].name : '?', namaAlat = (w, i) => w === -2 ? 'Tinju' : w < 0 ? Gaya.cari(Gaya.PEDANG, M.orang[i].gaya.pedang).nama : S[w].nama, DIAM = { mx: 0, mz: 0, tembak: false, bidik: false };
const kaliLuka = i => M.bot[i] && !M.J[i] ? Bot.LV[M.bot[i].lv].luka : 1;

// ---------- mulai dan berhenti ----------
async function siapkan(st, O, aku) {
  for (const id of jam) clearTimeout(id); jam.clear(); Object.assign(M, { on: true, siap: false, jalan: false, jeda: false, seed: st.seed, peta: st.peta, orang: O, aku, t: -9, mulaiDi: 0, akhir: null, target: Aturan.SASARAN(O.length), pembunuh: -1, pertama: false, hitung: 9, guncang: 0, rasio: 1, kamH: K.tinggi, kamR: 0, turun: 0, lewat: 0 });
  M.catat = { kill: 0, mati: 0, kepala: 0, tebas: 0, kait: 0, runtun: 0, runtunKini: 0, tembak: 0, kena: 0, emak: 0, multi: 0, multiT: -9, korban: {}, oleh: {} }; $('#muat').hidden = false; $('#hud').hidden = true; teks('#muat b', Peta.TEMA[st.peta].nama); teks('#muat small', `Duluan ${M.target} tumbangan, menang`); $('#muat i').style.transform = 'scaleX(.15)'; await new Promise(r => setTimeout(r, 30));
  terapMutu(); await Panggung.muat(st.peta); if (M.seed !== st.seed || !M.on) return; Panggung.bersih(); M.W = Panggung.W; const r = acakan(st.seed); M.H = O.map(o => Aturan.orang({ sen: Aturan.bekal(o.gaya.u, o.gaya.k), hidup: 0 })); M.H.forEach((p, i) => { Aturan.hidupkan(p, Aturan.tempat(M.W, M.H, i, r)); p.kebal = 0; }); M.bot = O.map(o => o.bot ? Bot.buat(o.bot) : null); M.J = O.map(() => null); M.R = O.map(() => rupaBaru()); M.emak = Gangguan.buat(M.W, st.seed);
  $('#muat i').style.transform = 'scaleX(.8)'; Hud.susun(); kameraKu(0); lukis(0); $('#muat i').style.transform = 'scaleX(1)'; M.siap = true;
}
const rupaBaru = () => ({ fase: 0, langkah: 0, tarik: 0, miringT: 0, kokang: 1, moncong: null, kaitT: 0, kaitSt: 0, muncul: 1, no: -1, tbNo: 0, diDarat: 1, isi: -1, diam: 9, lari: 0, jalan: 0 });
function berangkat(mulai) { if (!M.on || !M.siap) return; M.mulaiDi = mulai || 1; M.t = M.mode === 'net' ? (Net.jamTuan() - mulai) / 1000 : -3.2; M.jalan = true; M.hitung = 9; $('#muat').hidden = true; $('#hud').hidden = false; $('#hud').classList.toggle('net', M.mode === 'net'); Kontrol.bersih(); Kontrol.rupa(); Kontrol.kunci(); Hud.susun(); Sfx.scene(.55); Sfx.music('mus_' + Peta.TEMA[M.peta].id); if (!save.tutor) nanti(4300, () => { if (M.on && !M.akhir) Hud.tutor(); }); }
function berhenti() { for (const id of jam) clearTimeout(id); jam.clear(); M.on = M.siap = M.jalan = false; M.akhir = null; $('#hud').hidden = $('#hasil').hidden = $('#jeda').hidden = $('#chat').hidden = $('#muat').hidden = true; Hud.tutup(); Kontrol.bersih(); Kontrol.lepasKunci(); Sfx.terus(null, 0); if (typeof Ejek !== 'undefined') Ejek.hide(); }

// ---------- mutu gambar ----------
let uW = 0, uH = 0, uS = 0; function terapMutu() { const t = Grafis.tk(); Panggung.mutu(t, t ? 512 : 256); Panggung.padat = [.45, .8, 1][t]; uS = 0; }
function ukur() { const s = Grafis.skala(); if (s !== uS || innerWidth !== uW || innerHeight !== uH) { uS = s; uW = innerWidth; uH = innerHeight; Panggung.ukuran(uW, uH, s); } }

// ---------- putaran ----------
let lalu = 0; function bingkai(w) {
  requestAnimationFrame(bingkai); const b = Grafis.D.fps; if (b && w - lalu < 1000 / b - 2.5) return; const d = (w - lalu) / 1000, dt = Math.min(.05, Math.max(0, d)); lalu = w; if (Grafis.nilai(d)) terapMutu(); ukur();
  if (!M.on || !M.siap || !M.jalan) { Menu.pajangan(dt); return; } if (M.akhir && M.akhir.podium) { Menu.podium(dt); return; } maju(dt); kameraKu(dt); lukis(dt);
}
const perluKlik = () => Kontrol.laptop && !Kontrol.terkunci() && !Kontrol.uji.bebas && !M.akhir;
function maju(dt) {
  const beku = M.mode !== 'net' && (M.jeda || !$('#chat').hidden || !$('#tata').hidden || document.documentElement.classList.contains('tegak') || perluKlik()); $('#klik').hidden = !(perluKlik() && !M.jeda && $('#chat').hidden); if (M.mode === 'net') M.t = (Net.jamTuan() - M.mulaiDi) / 1000; else if (!beku) M.t += dt; if (beku) return; const main = M.t >= 0 && !M.akhir;
  if (M.t < 0) { const n = Math.ceil(-M.t); if (n !== M.hitung && n <= 3) { M.hitung = n; Hud.hitung(n); Sfx.tick(n); } } else if (M.hitung > 0) { M.hitung = 0; Hud.hitung(0); Sfx.go(); Sfx.scene(.4); }
  const e = Gangguan.waktu(M.emak, M.t); if (e === 'akan' && !M.emak.kabar) { M.emak.kabar = true; const p = M.emak.jalur.P[0]; Sfx.di('klakson', p[0], 1, p[1], { v: 1, jauh: 90 }); Hud.pojok('EMAK MAU LEWAT', 'awas'); }
  for (let i = 0; i < M.H.length; i++) { if (i === M.aku) continue; if (M.J[i]) jauh(i, dt); else if (M.bot[i]) botJalan(i, dt, main); }
  akuJalan(dt, main); for (let i = 0; i < M.H.length; i++) gerakRupa(i, dt); Sfx.terus(M.emak.kini, M.H[M.aku].hidup ? Math.hypot(M.H[M.aku].vx, M.H[M.aku].vy, M.H[M.aku].vz) : 0); if (M.mode === 'net') kirimGerak(dt);
}
function botJalan(i, dt, main) { const p = M.H[i], b = M.bot[i]; if (!p.hidup) { p.matiT += dt; if (main && p.matiT > K.bangun + .3) bangun(i); return; } const J = []; Aturan.langkah(p, main ? Bot.pikir(b, p, M.H, i, M.W, dt) : DIAM, dt, M.W, J, M.H, i); if (main && Gangguan.senggol(M.emak, p, dt)) Sfx.di('klakson', p.x, p.y + 1, p.z); for (const j of J) kejadian(i, j); }
function akuJalan(dt, main) {
  const p = M.H[M.aku]; if (!p.hidup) { p.matiT += dt; Kontrol.baca(p, M.H, M.aku, M.W, 1, dt, false); if (main && p.matiT > K.bangun && (!M.pilih || p.matiT > 12)) bangun(M.aku); return; }
  let I = Kontrol.baca(p, M.H, M.aku, M.W, M.rasio, dt, main); if (M.paksa) I = M.paksa(p, dt) || I; if (!main) I = DIAM; if ((I.pedang || I.ganti !== null && I.ganti !== undefined) && Kontrol.bidik) Kontrol.setBidik(false); const J = []; Aturan.langkah(p, I, dt, M.W, J, M.H, M.aku);
  if (main && Gangguan.senggol(M.emak, p, dt)) { M.catat.emak++; Sfx.main('klakson', { v: 1 }); Sfx.luka(.4); M.guncang = 1; Kontrol.getar([60, 30, 60]); Hud.pojok(Kata.ambil('emak'), 'awas'); } for (const j of J) kejadian(M.aku, j);
}
function bangun(i) { const p = M.H[i], g = M.orang[i].gaya; p.sen = Aturan.bekal(g.u, g.k); Aturan.hidupkan(p, Aturan.tempat(M.W, M.H, i)); M.R[i].muncul = 1; if (i === M.aku) { if (typeof Ejek !== 'undefined') Ejek.hide(); M.kamH = K.tinggi; M.turun = 0; Kontrol.setBidik(false); Sfx.main('bangun', { v: .6 }); Hud.bangun(); } }

// ---------- kejadian dari pemain yang dihitung di perangkat ini: aku, dan bot kalau aku tuan room ----------
const dari = (m, d, l) => [m[0] + d[0] * l, m[1] + d[1] * l, m[2] + d[2] * l], warnaPeluru = i => i === M.aku ? [1, .86, .5] : [1, .62, .32];
function kejadian(i, j) {
  const p = M.H[i], R = M.R[i], aku = i === M.aku, C = M.catat;
  if (j.t === 'tembak') tembak(i, j, true);
  else if (j.t === 'kenaTebas') { const q = M.H[j.j]; if (!q.hidup) return; const x = q.x, y = q.y + 1.15, z = q.z, d = Aturan.arah(p.yaw, 0); Panggung.kena(x, y, z, d, true, Gaya.SLOT[j.j]); Sfx.di(j.tj ? 'luka' : 'sabet', x, y, z, { v: 1, rate: j.tj ? .8 : 1 }); if (aku) M.guncang = Math.max(M.guncang, .5); lukai(i, j.j, j.l * (aku ? 1 : Math.max(.7, kaliLuka(i))), { w: j.tj ? -2 : -1, b: 1, f: (j.kilat ? 1 : 0) | (j.belakang ? 2 : 0), d: 2, x, y, z }); }
  else if (j.t === 'tebas') { R.tbNo = p.tbNo; if (aku) { Sfx.main(j.kilat ? 'kilatan' : 'ayun' + (1 + j.n % 2), { v: j.kilat ? .85 : .7, rate: j.tj ? 1.35 : 1 }); Kontrol.getar(12); } else Sfx.di(j.kilat ? 'kilatan' : 'ayun1', p.x, p.y + 1, p.z, { v: .9, jauh: 24 }); }
  else if (j.t === 'kait') { R.kaitT = 0; if (aku) { Sfx.main('kabel', { v: .7 }); C.kait++; Kontrol.getar(14); } else Sfx.di('kabel', p.x, p.y + 1, p.z, { v: .8, jauh: 32 }); }
  else if (j.t === 'nancap') { if (j.j < 0) Panggung.percik(j.x, j.y, j.z, [0, .4, 0], 6, [1, .8, .45], 5); Sfx.di('nancap', j.x, j.y, j.z, { v: .9, jauh: 40 }); if (aku) { Sfx.main('tarik', { v: .5 }); Kontrol.getar(22); } }
  else if (!aku) { if (j.t === 'isi') Sfx.di('mag_lepas', p.x, p.y + 1, p.z, { v: .7, jauh: 18 }); else if (j.t === 'darat' && j.v > 7) Sfx.di('darat', p.x, p.y, p.z, { v: .8, jauh: 20 }); else if (j.t === 'luncur') Sfx.di('luncur', p.x, p.y, p.z, { v: .7, jauh: 22 }); }
  else if (j.t === 'luput') { const m = Aturan.mata(p), d = Aturan.arah(p.yaw, p.pitch); Hud.pojok(M.W.sinar(...m, ...d, 3) ? 'TEMBOKNYA KEDEKATAN' : Kata.ambil('macet'), 'kecil'); Sfx.kosong(); } else if (j.t === 'lepas') Sfx.main('lepas', { v: .5 }); else if (j.t === 'kosong') { Sfx.kosong(); Hud.habis(); } else if (j.t === 'isi') { Sfx.isi(p.sen[p.pakai]); Hud.habis(false); } else if (j.t === 'ganti') Sfx.ganti(); else if (j.t === 'lompat') Sfx.main('lompat', { v: .5 }); else if (j.t === 'luncur') Sfx.main('luncur', { v: .55 }); else if (j.t === 'dinding') Sfx.main('langkah2', { v: .8 }); else if (j.t === 'darat') { M.turun = Math.min(1, j.v / 15); if (j.v > 6) Sfx.main('darat', { v: Math.min(.8, j.v / 16) }); if (j.v > 9) Panggung.debu(p.x, p.y + .05, p.z, [0, .3, 0], 5, [.85, .82, .76], .3); }
}
// Tembakan. asli = dihitung di sini dan boleh melukai; kalau tidak, hanya gambar tembakan pemain jauh
function tembak(i, j, asli) {
  const p = M.H[i], R = M.R[i], s = S[j.w], aku = i === M.aku, m = Aturan.mata(p), kr = new Map(), c = Panggung.cam, kuat = Math.min(1, .42 + s.rv * .2); let asal = R.moncong || m, bunyi = 0, klak = 0; if (aku && R.moncong) asal = R.moncong.map((v, k) => v + [m[0] - c.x, m[1] - c.y, m[2] - c.z][k]);
  R.tarik = kuat; R.diam = 0; R.miringT = (Math.random() - .5) * .08 * kuat; R.kokang = 0; R.apiT = .045; if (asli) M.catat.tembak += aku ? 1 : 0;
  j.D.forEach((d, n) => {
    const h = Aturan.tembus(M.W, M.H, i, m, d), e = Gangguan.sinar(M.emak, m, d, h.d), l = Math.min(h.d, e), u = dari(m, d, l); if (!s.pelet || n % 2 === 0) Panggung.peluru(asal, u, s.teropong ? [.75, .92, 1] : warnaPeluru(i), s.teropong ? 420 : 250, s.teropong ? .07 : s.pelet ? .03 : .045);
    if (e < h.d) { Panggung.percik(...u, [-d[0], .3, -d[2]], 6, [1, .8, .4], 6); if (!klak++) { Sfx.di('besi1', ...u, { v: .8 }); if (aku && M.t - (M.emakT || -9) > 3) { M.emakT = M.t; Sfx.di('klakson', ...u, { v: 1 }); Hud.pojok('JANGAN TEMBAK EMAK', 'awas'); } } }
    else if (h.j >= 0) { Panggung.kena(...u, d, h.bag === 2, Gaya.SLOT[h.j]); if (asli) { const k = kr.get(h.j) || { l: 0, b: 0, x: u[0], y: u[1], z: u[2], d: h.d }; k.l += Aturan.lukaPeluru(j.w, h.d, h.bag) * kaliLuka(i); k.b = Math.max(k.b, h.bag); kr.set(h.j, k); } }
    else if (h.w) { if (!s.pelet || n % 2 === 0) Panggung.tembok(h.w, d); if (!bunyi++) { const b = M.W.padat[h.w.i]; Sfx.di(b && [2, 5, 7].includes(b.b) ? 'besi' + (1 + Math.floor(Math.random() * 2)) : 'tembok1', ...u, { v: .55, jauh: 26, at: .02 }); } }
    if (!aku && n === 0 && h.j !== M.aku) { const q = Aturan.mata(M.H[M.aku]), x = q[0] - m[0], y = q[1] - m[1], z = q[2] - m[2], t = x * d[0] + y * d[1] + z * d[2]; if (t > 3 && t < l && Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) < 1.3) Sfx.main('desing', { v: .6, rate: .9 + Math.random() * .25 }); }
  });
  if (aku) { Sfx.dor(j.w); M.guncang = Math.max(M.guncang, Math.min(.5, s.rv * .11)); Kontrol.getar(s.rv > 1.5 ? 28 : 10); if (kr.size) M.catat.kena++; if (R.keluar && !s.pompa) Panggung.selongsong(R.keluar, [Math.cos(p.yaw), 0, Math.sin(p.yaw)], [p.vx, 0, p.vz]); } else { Sfx.dorDi(j.w, m[0], m[1], m[2]); if (R.moncong) Panggung.moncong(R.moncong, Aturan.arah(p.yaw, p.pitch), s.pelet || s.teropong ? 1.3 : .9); }
  const f = (p.darat ? 0 : 4) | (p.kait.st === 2 ? 8 : 0); for (const [q, k] of kr) lukai(i, q, k.l, { w: j.w, b: k.b, f, d: k.d, x: k.x, y: k.y, z: k.z });
}

// ---------- luka dan tumbang ----------
function lukai(i, j, l, o) {
  const q = M.H[j]; if (!q.hidup || M.akhir) return; if (q.kebal > 0) { if (i === M.aku) Hud.kebal(); return; } if (o.w < 0 && !(M.H[i].darat)) o.f |= 4;
  if (i === M.aku) { Hud.kena(j, l, o.b === 2 && o.w >= 0, o); Sfx.kena(o.b === 2 && o.w >= 0); }
  if (M.J[j]) { const m = { t: 'kena', i, j, l: Math.round(l * 10) / 10, w: o.w, b: o.b, f: o.f, d: Math.round(o.d), n: q.nyawa }; M.host ? Net.to(M.orang[j].id, m) : Net.send(m); } else terimaLuka(j, i, l, o, q.nyawa);
}
function terimaLuka(j, i, l, o, n) {
  const p = M.H[j], q = M.H[i]; if (!p || !q || !p.hidup || p.nyawa !== n || p.kebal > 0 || M.akhir || M.t < 0) return; if (o.w >= 0) l *= Aturan.tahanan(p, q); p.hp -= l; p.lukaT = 0; if (M.bot[j]) { M.bot[j].tahu = [q.x, q.y, q.z]; M.bot[j].hilang = Math.min(M.bot[j].hilang, 1); }
  if (j === M.aku) { Hud.luka(i, l); Sfx.luka(l / 60); Kontrol.getar(Math.min(90, 20 + l)); M.guncang = Math.max(M.guncang, Math.min(.8, l / 70)); }
  if (p.hp <= 0) { p.hp = 0; p.hidup = 0; p.matiT = 0; p.kait.st = 0; p.tb = -1; const m = { t: 'mati', j, i, w: o.w, b: o.b, f: o.f, d: Math.round(o.d || 0), n }; if (M.host) resmi(m); else { Net.send(m); tumbang(m); } }
}
// Tuan room mencatat skornya lalu mengumumkan ke semua
function resmi(m) { if (M.akhir || !M.H[m.j] || !M.H[m.i]) return; M.H[m.j].mati++; if (m.i !== m.j) M.H[m.i].skor++; m.S = M.H.map(p => p.skor); m.D = M.H.map(p => p.mati); if (M.mode === 'net') Net.all(m); tumbang(m); if (M.H[m.i].skor >= M.target) { const u = { t: 'usai', i: m.i, S: m.S, D: m.D }; if (M.mode === 'net') Net.all(u); tamat(u); } }
function tumbang(m) {
  if (m.S) { M.H.forEach((p, i) => { p.skor = m.S[i] | 0; p.mati = m.D[i] | 0; }); Hud.skor(m.i); } const R = M.R[m.j], p = M.H[m.j], q = M.H[m.i], C = M.catat; if (R.no === m.n) return; R.no = m.n; const o = tokoh(m.j); p.hidup = 0; p.hp = 0; p.matiT = 0; p.kait.st = 0; if (M.J[m.j]) M.J[m.j].tewas = m.n;
  const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1; Panggung.pecah(o, [dx / l, .3, dz / l], m.f & 1 || m.w >= 0 && S[m.w].rv > 2 ? 8 : 5); Sfx.di('tumbang', p.x, p.y + 1, p.z, { v: 1 }); if (!M.J[m.i] && q.hidup && m.i !== m.j) { q.hp = Math.min(K.nyawa, q.hp + K.bonusKill); }
  const tanda = []; if (m.i === M.aku && m.j !== M.aku) {
    C.kill++; C.runtunKini++; C.runtun = Math.max(C.runtun, C.runtunKini); C.multi = M.t - C.multiT < 4.2 ? C.multi + 1 : 1; C.multiT = M.t; if (m.w === -1) C.tebas++; else if (m.b === 2) C.kepala++; C.korban[m.j] = (C.korban[m.j] | 0) + 1; const T = k => tanda.push(Kata.ambil('m_' + k));
    if (!M.pertama) T('pertama'); if (C.multi > 1) T(Math.min(4, C.multi)); if (M.pembunuh === m.j) { T('dendam'); M.pembunuh = -1; } if (m.w >= 0 && m.b === 2) T('kepala'); if (m.f & 1) T('kilat'); else if (m.f & 2) T('belakang'); if (m.f & 8) T('kait'); else if (m.f & 4) T('udara'); if (m.d > 26) T('jauh'); if (q.hp < K.bonusKill + 12) T('tipis'); if (C.runtunKini > 2) tanda.push(`${C.runtunKini} ${Kata.ambil('m_runtun')}`);
    Hud.kill(m, tanda.slice(0, 2)); Sfx.kill(C.multi); Kontrol.getar([20, 30, 40]); if (C.multi === 3) Sfx.meme('airhorn', .5, .25); else if (C.runtunKini === 5) Sfx.meme('braam', .5, .2);
  }
  M.pertama = true; Hud.kabar(m); if (m.j === M.aku) { C.mati++; C.runtunKini = 0; C.oleh[m.i] = (C.oleh[m.i] | 0) + 1; M.pembunuh = m.i; akuTumbang(m); }
}
function akuTumbang(m) {
  const c = Panggung.cam; M.mata = [c.x, c.y, c.z, c.yaw, c.pitch]; M.pilih = false; Kontrol.setBidik(false); Kontrol.getar([90, 40, 140]); const p = M.H[M.aku]; Hud.tumbang(m); const k = m.f & 2 ? 'belakang' : m.w === -2 ? 'tinju' : m.w < 0 ? 'tebas' : m.b === 2 ? 'kepala' : M.H[m.i].skor > 4 && Math.random() < .3 ? 'runtun' : 'tumbang', t = Kata.ambil(k, { a: nama(m.i), b: save.name });
  nanti(260, () => { if (p.hidup || M.akhir) return; if (typeof Ejek !== 'undefined') Ejek.show(t, { who: `${nama(m.i)} pakai ${namaAlat(m.w, m.i)}`, face: Muka.face(M.orang[m.i].muka, 'sombong'), bad: true, at: 'atas', sec: 1.75 }); if (M.catat.mati % 2) Sfx.frog(.55); else Sfx.meme(Kata.gag(k === 'runtun' ? 'tumbang' : k), .6); });
}
function tamat(u) {
  if (M.akhir) return; u.S.forEach((s, i) => { if (M.H[i]) { M.H[i].skor = s | 0; M.H[i].mati = u.D[i] | 0; } }); const C = M.catat, s = save.stat, A = urutan(), n = A.indexOf(M.aku) + 1; M.akhir = { juara: u.i, n, podium: false, dulu: Gaya.semua(s) }; if (typeof Ejek !== 'undefined') Ejek.hide(); Kontrol.bersih(); Hud.usai(u.i === M.aku); Sfx.scene(.25); Sfx.main(u.i === M.aku ? 'cheer' : 'lose', { v: .7 });
  s.main++; if (n === 1) { s.menang++; if (M.mode === 'net') s.teman++; } for (const k of ['kill', 'mati', 'kepala', 'tebas', 'kait', 'emak']) s[k] = (s[k] | 0) + C[k]; s.runtun = Math.max(s.runtun | 0, C.runtun); M.akhir.baru = Gaya.semua(s).filter(x => !M.akhir.dulu.includes(x)); simpan();
  if (typeof Sosial !== 'undefined') { const net = M.mode === 'net' && M.orang.some((o, i) => i !== M.aku && !o.bot); nanti(1600, () => Sosial.hasil({ menang: n === 1 ? 1 : 0, lawan: net ? 'net' : 'bot', dari: Bot.LV, level: save.lv, uid: n === 1 ? (M.orang.find((o, i) => i !== M.aku && o.uid) || {}).uid || '' : M.orang[u.i].uid || '' })); }
  nanti(1900, () => { M.akhir.podium = true; Kontrol.lepasKunci(); Panggung.bersih(); Menu.hasil(); });
}
const urutan = () => M.H.map((p, i) => i).sort((a, b) => M.H[b].skor - M.H[a].skor || M.H[a].mati - M.H[b].mati || a - b);

// ---------- pemain jauh ----------
let paketT = 0; function kirimGerak(dt) { paketT += dt; if (paketT < .0245) return; paketT = Math.min(paketT - .025, .02); const isi = p => p.isiT > 0 ? 1 - p.isiT / S[p.sen[p.pakai]].isi : -1; Net.gerak(Net.bungkus(M.aku, M.H[M.aku], M.t, isi(M.H[M.aku]))); if (M.host) for (let i = 0; i < M.H.length; i++) if (i !== M.aku && M.bot[i] && !M.J[i]) Net.gerak(Net.bungkus(i, M.H[i], M.t, isi(M.H[i]))); }
function terimaGerak(s) {
  if (!M.on || !M.siap || !M.jalan || s.i === M.aku || !M.H[s.i] || M.host && M.orang[s.i].bot) return; let b = M.J[s.i]; if (!b) b = M.J[s.i] = { S: [], lag: .05, tunda: .09, urut: -1, jml: s.jumlah, tb: s.tbNo, tewas: -1, nyawa: s.nyawa, t: 0 }; if (b.urut >= 0) { const d = s.urut - b.urut & 65535; if (!d || d > 32768) return; } b.urut = s.urut; const l = (Net.jamTuan() - M.mulaiDi) / 1000 - s.t; b.lag += (l - b.lag) * (l > b.lag ? .35 : .025); b.S.push(s); if (b.S.length > 40) b.S.shift(); b.t = performance.now();
}
// Digambar sedikit di masa lalu (sebesar jeda paket) supaya selalu ada dua paket untuk dihubungkan: gerakannya mulus walau jaringannya tidak rata
function jauh(i, dt) {
  const b = M.J[i], p = M.H[i], Q = b.S, R = M.R[i]; if (!Q.length) return; const mau = jepit(b.lag + .032, .04, .32); b.tunda += (mau - b.tunda) * (1 - Math.exp(-dt * (mau > b.tunda ? 9 : 1.1))); const t = M.t - b.tunda; while (Q.length > 1 && Q[1].t <= t) Q.shift(); const a = Q[0], c = Q[1]; let u = 0, e = 0; const nyambung = c && c.nyawa === a.nyawa && Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) < 5; if (nyambung) u = jepit((t - a.t) / (c.t - a.t || 1), 0, 1); else if (!c) e = jepit(t - a.t, 0, .13);
  const f = (x, y) => x + (y - x) * u; p.x = nyambung ? f(a.x, c.x) : a.x + a.vx * e; p.y = nyambung ? f(a.y, c.y) : a.y + (a.darat ? 0 : a.vy * e); p.z = nyambung ? f(a.z, c.z) : a.z + a.vz * e; p.vx = nyambung ? f(a.vx, c.vx) : a.vx; p.vy = a.vy; p.vz = nyambung ? f(a.vz, c.vz) : a.vz; p.yaw = nyambung ? a.yaw + Bot.beda(c.yaw, a.yaw) * u : a.yaw; p.pitch = nyambung ? f(a.pitch, c.pitch) : a.pitch; p.ty = p.tp = 0; p.darat = a.darat; p.h = a.rendah ? K.rendah : K.tinggi; p.luncur = a.rendah; p.pakai = a.pakai; p.kebal = a.kebal ? .2 : 0; p.hp = a.hp; p.bidik = nyambung ? f(a.bidik, c.bidik) : a.bidik; p.gantiT = a.ganti ? .15 : 0; p.din = a.din; R.isi = a.isi;
  p.tb = a.tb < 0 ? -1 : a.tb + Math.min(.05, Math.max(0, t - a.t)); p.tbKe = a.tbKe; p.tbKilat = a.tbKilat; const k = p.kait; if (k.st !== a.kst) { if (a.kst === 1) { R.kaitT = 0; Sfx.di('kabel', p.x, p.y + 1, p.z, { v: .8, jauh: 32 }); } else if (a.kst === 2) Sfx.di('nancap', a.kx, a.ky, a.kz, { v: .9, jauh: 40 }); } k.st = a.kst; k.x = a.kx; k.y = a.ky; k.z = a.kz; k.j = a.kj;
  if (a.nyawa !== b.nyawa) { b.nyawa = a.nyawa; b.jml = a.jumlah; b.lahir = M.t; R.muncul = 1; const g = M.orang[i].gaya; p.sen = Aturan.bekal(g.u, g.k); } p.nyawa = a.nyawa; p.hidup = a.hidup && a.nyawa !== b.tewas ? 1 : 0; if (a.jumlah !== b.jml) { const n = a.jumlah - b.jml & 255; b.jml = a.jumlah; if (p.hidup && n < 12) { const w = p.sen[p.pakai], s = S[w], D = []; for (let q = 0; q < (s.pelet || 1); q++) { const sb = Aturan.sebar(p) * RAD * .7, r = Math.random() * 6.28, z = Math.sqrt(Math.random()) * sb; D.push(Aturan.arah(p.yaw + Math.cos(r) * z, p.pitch + Math.sin(r) * z)); } tembak(i, { w, D }, false); } }
  if (a.tbNo !== b.tb) { b.tb = a.tbNo; if (p.hidup && a.tb >= 0) Sfx.di(a.tbKilat ? 'kilatan' : 'ayun1', p.x, p.y + 1, p.z, { v: .9, jauh: 24 }); }
}
// Pesan tanding dari pemain lain (menu.js meneruskannya ke sini). Tuan room menyampaikan luka ke pemiliknya
function pesanTanding(m, slot) {
  if (!M.on || !M.siap || !M.jalan) return; const ok = i => Number.isInteger(i) && M.H[i];
  if (m.t === 'kena' && ok(m.i) && ok(m.j) && Number.isFinite(m.l) && m.l > 0 && m.l < 400) { if (slot !== undefined && slot !== m.i) return; if (m.j === M.aku || M.host && M.orang[m.j].bot) terimaLuka(m.j, m.i, m.l, { w: jepit(m.w | 0, -2, S.length - 1), b: m.b | 0, f: m.f | 0, d: m.d | 0 }, m.n); else if (M.host) Net.to(M.orang[m.j].id, m); }
  else if (m.t === 'mati' && ok(m.i) && ok(m.j)) { m.w = jepit(m.w | 0, -2, S.length - 1); if (M.host) { if (slot === m.j) resmi({ t: 'mati', j: m.j, i: m.i, w: m.w, b: m.b | 0, f: m.f | 0, d: m.d | 0, n: m.n | 0 }); } else tumbang(m); }
  else if (m.t === 'usai' && ok(m.i) && Array.isArray(m.S) && Array.isArray(m.D) && !M.host) tamat(m);
}

// ---------- gambar ----------
function gerakRupa(i, dt) {
  const p = M.H[i], R = M.R[i], v = Math.hypot(p.vx, p.vz); R.fase += v * dt * 1.5; R.diam += dt;
  // Gaya lari: senjata diturunkan dan ikut terayun. Lepas begitu menembak, membidik, mengisi, atau tidak di tanah
  const kaki = p.darat && !(p.luncur > 0) ? Math.min(1, v / 7.2) : 0, maju = (p.vx * Math.sin(p.yaw) - p.vz * Math.cos(p.yaw)) / 7.2, mauL = kaki > .75 && maju > .55 && R.diam > .32 && p.bidik < .05 && !(R.isi >= 0) && p.tb < 0 && p.gantiT <= 0 ? 1 : 0; R.lari += (mauL - R.lari) * (1 - Math.exp(-dt * (mauL ? 8 : 22))); R.jalan += (kaki - R.jalan) * (1 - Math.exp(-dt * 10)); R.tarik *= Math.exp(-dt * (i === M.aku ? 15 : 12)); R.kokang = Math.min(1, R.kokang + dt * 1.6); R.kaitT += dt; if (R.apiT > 0) R.apiT -= dt; if (!M.J[i]) R.isi = p.isiT > 0 ? 1 - p.isiT / S[p.sen[p.pakai]].isi : -1; if (R.muncul > 0) R.muncul -= dt * 3;
  const n = Math.floor(R.fase / Math.PI); if (n !== R.langkah) { R.langkah = n; if (p.hidup && (p.darat || p.din) && v > 3 && !(p.luncur > 0)) { const s = 'langkah' + (1 + Math.floor(Math.random() * 3)); if (i === M.aku) Sfx.main(s, { v: .34 }); else Sfx.di(s, p.x, p.y, p.z, { v: 1.5, jauh: 17 }); } }
}
const benjol = i => M.H[i].hp < 35 ? 'kaget' : 'biasa', sayatW = i => { const w = Gaya.SLOT[i % 4]; return w.map(v => .45 + v * .6); };
function tokoh(i) { const p = M.H[i], R = M.R[i], o = M.orang[i], w = p.sen[p.pakai], id = S[w].id, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { x: p.x, y: p.y - p.undak, z: p.z, yaw: p.yaw + p.ty, pitch: jepit(p.pitch + p.tp, -1.35, 1.35), h: p.h, vx: p.vx, vy: p.vy, vz: p.vz, darat: p.darat, fase: R.fase, din: p.din ? Math.sign(p.din[0] * c + p.din[1] * s) : 0, kait: p.kait.st ? [p.kait.x, p.kait.y, p.kait.z] : null, tb: p.tb, tbKe: p.tbKe, lari: R.lari, sen: id, corak: Gaya.warna(id, p.pakai ? o.gaya.ck : o.gaya.cu), pedang: o.gaya.pedang, isi: R.isi, tarik: R.tarik, kostum: o.muka, slot: Gaya.SLOT[i % 4], raut: benjol(i), ganti: jepit(p.gantiT / .3, 0, 1), bidik: p.bidik, sayat: sayatW(i), baruMuncul: R.muncul > 0 }; }
// Mata pemain sendiri: tinggi badan dihaluskan, sedikit miring waktu lari di dinding, dan melebar waktu melesat
const V = { yaw: 0, pitch: 0, ax: 0, ay: 0, fov: 1.2, g: 0 };
function kameraKu(dt) {
  const p = M.H[M.aku], c = Panggung.cam, D = Grafis.D, e = q => 1 - Math.exp(-dt * q), as = innerWidth / innerHeight, dasar = D.fov * RAD * (as > 1.9 ? .92 : 1); M.guncang *= Math.exp(-dt * 7);
  if (!p.hidup) { const m = M.mata || [p.x, p.y + 1.6, p.z, p.yaw, 0], q = M.H[M.pembunuh], u = Math.min(1, p.matiT * 1.6), h = 1 - (1 - u) ** 3; if (q && p.matiT > .15) { const x = q.x - c.x, y = q.y + 1.2 - c.y, z = q.z - c.z; c.yaw += Bot.beda(Math.atan2(x, -z), c.yaw) * e(5); c.pitch += (Math.atan2(y, Math.hypot(x, z)) - c.pitch) * e(5); } const f = [Math.sin(m[3]), Math.cos(m[3])], j = M.W.sinar(m[0], m[1], m[2], -f[0] * .8, .6, f[1] * .8, 3.4), l = (j ? Math.max(0, j.d - .3) : 3) * h; c.x = m[0] - f[0] * .8 * l; c.y = m[1] + .6 * l; c.z = m[2] + f[1] * .8 * l; c.roll += (0 - c.roll) * e(6); c.fov += (dasar - c.fov) * e(8); M.rasio = 1; return; }
  const m = Aturan.mata(p), R = M.R[M.aku], cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), samping = p.vx * cs + p.vz * sn, laju = Math.hypot(p.vx, p.vy, p.vz), g = M.guncang * D.guncang / 100; M.kamH += (p.h - M.kamH) * e(16); M.turun *= Math.exp(-dt * 9); const b = p.darat && !(p.luncur > 0) ? Math.min(1, Math.hypot(p.vx, p.vz) / 7.6) * (1 - p.bidik * .85) * D.guncang / 100 * D.goyang / 100 : 0;
  c.x = m[0]; c.z = m[2]; c.y = p.y - p.undak + M.kamH - .18 - Math.sin(Math.min(1, M.turun) * 1.57) * .13 + Math.abs(Math.sin(R.fase)) * .042 * b; c.yaw = p.yaw + p.ty + Math.sin(M.t * 61) * .006 * g; c.pitch = p.pitch + p.tp + Math.sin(M.t * 73 + 1) * .008 * g;
  const mr = p.din ? -Math.sign(p.din[0] * cs + p.din[1] * sn) * .15 : p.luncur > 0 ? .045 : -samping * .0022; M.kamR += (mr - M.kamR) * e(9); c.roll = M.kamR + Math.sin(R.fase) * .006 * b + Math.sin(M.t * 57 + 2) * .008 * g;
  const s = S[p.sen[p.pakai]], h = p.bidik * p.bidik * (3 - 2 * p.bidik), z = 1 + (s.zoom - 1) * h, lebar = jepit((laju - 11) / 16, 0, 1) * .16 * (1 - h); V.fov += (lebar - V.fov) * e(7); c.fov = 2 * Math.atan(Math.tan((dasar + V.fov) / 2) / z); M.rasio = Math.tan(c.fov / 2) / Math.tan(dasar / 2);
}
const T = { goyangX: 0, goyangY: 0, ayunX: 0, ayunY: 0, miring: 0 }, KB = [];
function lukis(dt) {
  const H = M.H, p = H[M.aku], R = M.R[M.aku], o = M.orang[M.aku], c = Panggung.cam, w = p.sen[p.pakai], s = S[w], e = q => 1 - Math.exp(-dt * q), A = { orang: H.map((q, i) => q.hidup && i !== M.aku ? tokoh(i) : null), aku: p.hidup ? tokoh(M.aku) : null, tangan: null, kabel: KB, fovTangan: .95, titik: [1, .16, .1], api: 0, apiR: 0, tambah: k => Gangguan.gambar(k, M.emak) };
  KB.length = 0; H.forEach((q, i) => { const k = q.kait; if (!k.st || !q.hidup) return; const g = Gaya.cari(Gaya.KABEL, M.orang[i].gaya.kabel), a = Aturan.mata(q), l = Math.hypot(k.x - a[0], k.y - a[1], k.z - a[2]); KB.push({ i: i === M.aku ? -1 : i, ke: [k.x, k.y, k.z], u: k.st === 2 ? 1 : Math.min(1, M.R[i].kaitT * K.kaitTerbang / Math.max(1, l)), tegang: k.st === 2 ? Math.min(1, .5 + M.R[i].kaitT * 4) : .35, w: g.w, pola: 9, cakar: 1, a, b: [k.x, k.y, k.z] }); });
  const intip = s.teropong && p.bidik > .86; if (p.hidup && !intip) {
    const dy = Bot.beda(c.yaw, V.yaw), dp = c.pitch - V.pitch, v = p.darat && !(p.luncur > 0) ? Math.min(1, Math.hypot(p.vx, p.vz) / 7.6) : 0, q = 1 - p.bidik * .9, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), sm = (p.vx * cs + p.vz * sn) / 7.6; if (dt) { T.ayunX += (jepit(-dy / dt * .012, -.09, .09) * q - T.ayunX) * e(12); T.ayunY += (jepit(dp / dt * .010, -.07, .07) * q - T.ayunY) * e(12); const gy = Grafis.D.goyang / 100; T.goyangX += (Math.sin(R.fase) * .013 * v * q * gy - T.goyangX) * e(18); T.goyangY += ((-Math.cos(2 * R.fase) * .009 * v * gy - (p.darat ? 0 : jepit(p.vy, -8, 8) * .0016) - M.turun * .05 + Math.sin(M.t * 1.7) * .0018) * q - T.goyangY) * e(18); T.miring += ((sm * -.05 + Math.sin(R.fase) * .018 * v * gy + (p.luncur > 0 ? -.22 : 0)) * q + M.kamR * .5 - T.miring) * e(10); }
    A.tangan = { lari: R.lari, jalan: R.jalan, fase: R.fase, goyang: Grafis.D.goyang / 100, napas: M.t * 1.9, kostum: o.muka, sen: s.id, bidik: p.bidik * p.bidik * (3 - 2 * p.bidik), isi: R.isi, goyangX: T.goyangX, goyangY: T.goyangY, ayunX: T.ayunX, ayunY: T.ayunY, miring: T.miring, tb: p.tb, tbKe: p.tbKe, tbKilat: p.tbKilat, ganti: jepit(p.gantiT / .3, 0, 1), tarik: R.tarik, tarikMiring: R.miringT * R.tarik, angkat: R.tarik * (s.dua ? .16 : .06), kokang: s.pompa ? R.kokang : 1, kosong: p.mag[p.pakai] <= 0, pedang: o.gaya.pedang, corak: Gaya.warna(s.id, p.pakai ? o.gaya.ck : o.gaya.cu), kait: p.kait.st > 0, sayat: sayatW(M.aku) }; if (R.apiT > 0) { A.api = s.pelet || s.teropong ? 1.25 : s.id === 'kilat' ? .35 : .8; A.apiR = R.fase * 7 % 6.28; }
  }
  V.yaw = c.yaw; V.pitch = c.pitch; const bd = p.hidup && !M.akhir ? Aturan.tembus(M.W, H, M.aku, Aturan.mata(p), Aturan.arah(c.yaw, c.pitch)) : null; M.incar = bd ? bd.j : -1; const out = Panggung.gambar(A, dt); if (out) { out.orang.forEach((q, i) => { if (q) M.R[i].moncong = q.moncong || M.R[i].moncong; }); if (out.tangan) { if (out.tangan.moncong) R.moncong = Panggung.keDunia(out.tangan.moncong, .95); if (out.tangan.keluar) R.keluar = Panggung.keDunia(out.tangan.keluar, .95); } else R.moncong = null; } Hud.bingkai(p, dt, intip);
}
