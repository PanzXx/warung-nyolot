// Skin senjata dan tampilan tokoh. Hanya beda rupa: kuatnya selalu sama.
// Skin dibeli pakai koin. Koin tidak disimpan sebagai saldo: saldo = koin yang pernah didapat (save.stat.koin) dikurangi harga barang di save.owned,
// supaya dua perangkat yang digabung tidak pernah menggandakan uang.
const Gaya = (() => {
  // tk = tingkat 1..4, sekaligus nomor corak di shader (GL.CORAK). w = warna cahaya efeknya
  const SKIN = [
    { id: 'elit', tk: 1, tingkat: 'Elit', nama: 'Parang Pesisir', harga: 400, ket: 'Corak batik parang, biru tua dan krem. Tanpa efek.', w: [.95, .82, .60], css: 'repeating-linear-gradient(-48deg,#10213f 0 9px,#eadcba 9px 11px,#b4632c 11px 14px,#eadcba 14px 16px)' },
    { id: 'special', tk: 2, tingkat: 'Special', nama: 'Arus Dalam', harga: 1000, ket: 'Badannya menyala mengalir. Peluru dan percikannya ikut hijau laut.', w: [.10, .95, .72], css: 'repeating-linear-gradient(112deg,#04262a 0 10px,#1cf0b9 11px 12px,#06383b 14px 22px)' },
    { id: 'legend', tk: 3, tingkat: 'Legend', nama: 'Raja Petir', harga: 2400, ket: 'Pelurunya sambaran listrik. Yang tumbang disambar petir dari langit.', w: [.50, .80, 1], css: 'linear-gradient(118deg,#0b1737 30%,#8fd6ff 31% 33%,#0b1737 34% 52%,#f1c766 53% 60%,#0b1737 61%)' },
    { id: 'myth', tk: 4, tingkat: 'Myth', nama: 'Phoenix', harga: 5000, ket: 'Uratnya menyala tiap menembak, sayapnya mengembang tiap menumbangkan. Tahan tombol isi peluru buat memanggil burungnya.', w: [1, .42, .08], css: 'radial-gradient(ellipse at 60% 120%,#ff7a12,#8f1408 42%,#1d0507 88%)' }
  ];
  const BERSKIN = ['gledek', 'elang'], kode = (sen, id) => sen + '-' + id;
  const KABEL = [.78, .60, .34];
  // warna badan dan aksen tiap senjata tanpa skin
  const DASAR = { tawon: [[.95, .72, .18], [.17, .17, .19]], kilat: [[.88, .89, .91], [.18, .44, .80]], gledek: [[.27, .29, .31], [.80, .22, .16]], badak: [[.44, .46, .40], [.20, .21, .22]], elang: [[.16, .44, .48], [.93, .66, .20]] };
  let bebas = false; // akun yang memiliki semuanya
  // Bawaan yang dikirim ke lawan: { u: senjata pertama, k: senjata kedua, gledek: skin, elang: skin }. Dua senjatanya selalu berbeda
  const utama = Aturan.S.filter(s => !s.tajam).map(s => s.id), ada = (A, v, d) => A.includes(v) ? v : d;
  function sah(g) { g = g && typeof g === 'object' ? g : {}; const c = SKIN.map(d => d.id), h = { u: ada(utama, g.u, 'kilat'), k: ada(utama, g.k, 'gledek') }; if (h.u === h.k) h.k = h.u === 'gledek' ? 'kilat' : 'gledek'; for (const s of BERSKIN) h[s] = ada(c, g[s], ''); return h; }
  const skin = (sen, g) => g && g[sen] ? SKIN.find(d => d.id === g[sen]) || null : null, tingkat = (sen, g) => { const d = skin(sen, g); return d ? d.tk : 0; };
  // Badan .6 dan aksen .3: shader membedakan bagiannya dari angka ini
  const warna = (sen, g) => { const n = tingkat(sen, g), d = DASAR[sen] || DASAR.kilat; return n ? [[.6, .6, .6], [.3, .3, .3], n] : [d[0], d[1], 0]; };
  const punya = (sen, id, O) => bebas || O.includes(kode(sen, id)), harga = k => { const [s, id] = String(k).split('-'), d = SKIN.find(q => q.id === id); return d && BERSKIN.includes(s) ? d.harga : 0; };
  // Skin yang belum dibeli tidak pernah dibawa ke tanding, tapi pilihannya tetap tersimpan
  const dibawa = (g, O) => { const h = sah(g); for (const s of BERSKIN) if (h[s] && !punya(s, h[s], O)) h[s] = ''; return h; };
  const AWAL = 500, saldo = (stat, O) => bebas ? 999999 : Math.max(0, AWAL + (stat.koin | 0) - [...new Set(O)].reduce((n, k) => n + harga(k), 0));
  function undi(rnd = Math.random) { const p = A => A[Math.floor(rnd() * A.length)], sk = () => { const r = rnd(); return r < .45 ? '' : r < .7 ? 'elit' : r < .87 ? 'special' : r < .96 ? 'legend' : 'myth'; }; return sah({ u: p(utama), k: p(utama), gledek: sk(), elang: sk() }); }
  const SLOT = [[.91, .28, .20], [.16, .50, .88], [.96, .74, .16], [.30, .70, .36]], SLOT_CSS = ['#ff5a45', '#4aa3ff', '#ffc53d', '#5fd16c'];
  return { SKIN, BERSKIN, kode, KABEL, DASAR, SLOT, SLOT_CSS, utama, sah, skin, tingkat, warna, punya, dibawa, harga, saldo, undi, get bebas() { return bebas; }, set bebas(v) { bebas = v; } };
})();
