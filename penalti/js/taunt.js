// Isi ejekan dan cara menampilkannya. Kedua layar memilih kalimat yang sama dari seed + nomor tendangan,
// jadi korban membaca persis yang "diucapkan" lawannya. Kalimat selalu ditujukan ke yang rugi.
const Taunt = (() => {
  const TXT = {
    goal: ['KIPER APA PATUNG?', 'GOOOL! JAUH AMAT LONCATNYA', 'NENEKKU JUGA BISA NAHAN ITU', 'MAKASIH YA, BAIK BANGET', 'SALAH ARAH, BOS', 'KIPERNYA LAGI CUTI?', 'GAWANGNYA KEGEDEAN?', 'TERIMA KASIH, DATANG LAGI', 'NGAPAIN KE SITU?', 'BOLANYA DI SEBELAH SINI, WOY', 'BISA MAIN GAK LU, {b}?', 'KACUNG LU, {b}!', 'SA TAMPUNG KO, {b}', 'GUA KASIH PAHAM, {b}', 'KIPER KOK BOT', 'AMBATUKAMM! GOL!', 'KROCO JAGA GAWANG', 'WOILAH, {b}! BOLA SEGEDE ITU LOLOS', 'KIPERNYA GAK BERES'],
    pojok: ['POJOK ATAS! MANDI SANA', 'SARANG LABA-LABA DIBERSIHIN', 'POJOKAN. FOTO DULU, FOTO!', 'ITU MAH LUKISAN, BUKAN GOL', 'GUA KASIH PAHAM, {b}', 'AMBOY! MASUK POJOK, {b} BENGONG'],
    pelan: ['BOLANYA NGESOT AJA MASUK', 'SEPELAN ITU? TETEP GOL!', 'BOLA JALAN KAKI, KIPER TIDUR', 'KURA-KURA AJA NYALIP, TETEP MASUK', 'LOCO! BOLA GITU AJA LOLOS', 'BOLANYA MENDUT-MENDUT, TETEP GOL'],
    tengah: ['DI TENGAH, LHO. DI TENGAH!', 'TINGGAL DIEM AJA PADAHAL', 'LURUS DOANG, KAMU MALAH LONCAT', 'APA COBA, {b}? ITU DI TENGAH', 'WELADALAH, {b}. ITU LURUS DOANG'],
    bohong: ['DIBOHONGIN KOK MAU', 'JANJI DOANG, KAYAK MANTAN', 'PERCAYA SAMA AKU? SALAH SENDIRI', 'KENA TIPU! KASIHAN', 'LOCO! GAMPANG DIBOHONGIN', 'BAWAK LATAK, {b}', 'LUCU BANGET LOH YA, {b} PERCAYA'],
    jujur: ['KAN UDAH DIBILANGIN KE SITU', 'UDAH DIKASIH TAU, TETEP GOL', 'AKU JUJUR, KAMUNYA YANG CURIGAAN', 'UDAH JUJUR, MASIH NGGAK PERCAYA. HAMBA PENAT'],
    save: ['MASIH PAGI, UDAH DITAHAN', 'NENDANG APA NYAPA?', 'EITS, NGGAK BISA MASUK', 'BOLA AKU SITA YA', 'LATIHAN DI RUMAH DULU SANA', 'ARAHNYA KEBACA, KAYAK KORAN', 'TIKETNYA MANA? NGGAK BOLEH MASUK', 'SUREND DEK, {b}', 'BISA MAIN GAK LU, {b}?', 'NENDANG KOK KAYAK BOT', 'KROCO BELAJAR NENDANG', 'SA TAMPUNG BOLANYA, {b}', 'TENDANGANNYA GAK BERES, {b}', 'HAMBA PENAT NUNGGU BOLANYA SAMPE'],
    muka: ['MUKA JUGA TERMASUK TANGAN', 'SAKIT, TAPI KAMU GAGAL', 'DITAHAN PAKAI MUKA. MUKA!', 'HOKI KOK BANGGA? BIARIN', 'WOILAH! MUKANYA JADI TEMBOK'], perut: ['MASUK KE PERUT, BUKAN KE GAWANG', 'KENYANG! MAKASIH BOLANYA', 'PERUT BLUKUTUK, GAWANG AMAN'], pantat: ['DITAHAN PAKAI PANTAT!', 'PANTATKU LEBIH JAGO DARI KAKIMU'], kaki: ['PAKAI KAKI AJA CUKUP', 'NGGAK SENGAJA KETENDANG, HEHE'],
    over: ['NENDANG APA BUANG SAMPAH?', 'BOLANYA PULANG KAMPUNG', 'GANTI RUGI KACA SANA', 'ITU GAWANG, BUKAN LANGIT', 'EMAK KELUAR! LARI!', 'APA COBA, {b}?', 'LOCO! NEMBAK SATELIT?', 'BOLANYA MENDARAT DI NGAWI SELATAN'],
    wide: ['GAWANGNYA DI SEBELAH SINI', 'KAMBING NGGAK SALAH APA-APA', 'MELEBAR SEJAUH HARAPAN', 'NENDANG SAMBIL MEREM YA?', 'BAWAK LATAK, {b}', 'TENDANGAN BOT', 'GAWANGNYA DI SINI, {b}. BUKAN DI NGAWI'],
    post: ['TIANGNYA LEBIH JAGO DARI AKU', 'SENJATA MAKAN TUAN!', 'NENDANG MUKA SENDIRI, KREATIF', 'LOCO! KENA SENDIRI', 'TIANGNYA UNJUK KEBOLEHAN'],
    emak: ['EMAK LAGI LEWAT, WOY!', 'KUALAT LU, {b}', 'EMAK JADI KIPER CADANGAN', 'DURHAKA! EMAK KOK DITENDANG', 'SANDAL EMAK SIAP TERBANG, {b}', 'APA COBA, {b}? ITU EMAK ORANG', 'SA TAMPUNG KO, {b}. KATA EMAK', 'WELADALAH, EMAK KOK DIJADIIN SASARAN'],
    durian: ['DURIAN KOK DIPELUK'], bom: ['KETAHAN SIH, TAPI MELEDAK'],
    mikir: ['Nendang aja lama banget', 'Kopinya keburu dingin nih', 'Mikir apa tidur?', 'Keburu lebaran, woy', 'Apa coba, lama amat', 'Buruan, kroco', 'Hamba penat nungguin', 'Woilah, lama amat'],
    menang: ['PULANG SANA, CUCI BAJU', 'PIALANYA BUAT GANJEL PINTU', 'GAMPANG GITU LHO', 'MAU DIAJARIN? BAYAR YA', 'JUARA ANTAR GANG!', 'SA TAMPUNG KO, {b}', '{b} RESMI JADI KACUNG', 'SUREND DEK, {b}', 'SA TAMPUNG DEMII', 'AMBATUKAMM, {b}!', '{b} PULANG KE NGAWI. JALAN KAKI', 'GILA KAMU! {b}: KAMU YANG GILA!', '{b} HANYA BISA TERSENYUM'],
  };
  const hash = (a, b) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 1, 0xC2B2AE35); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); return (h ^ (h >>> 13)) >>> 0; };
  // {b} = yang rugi. Kalimat berhuruf besar semua memakai nama berhuruf besar juga
  const fill = (t, b) => t.replace(/\{b\}/g, () => /[a-z]/.test(t.replace(/\{b\}/g, '')) ? b : String(b).toUpperCase());
  const pick = (k, seed, n, b = '') => fill(TXT[k][hash(seed, n) % TXT[k].length], b);
  // Suara meme pengiring; '' = diam, supaya tidak bunyi terus
  const GAG = { goal: ['airhorn', 'salah', 'bruh', '', ''], pojok: ['airhorn', 'boom'], pelan: ['bruh', 'jangkrik'], tengah: ['tss', 'bruh'], bohong: ['tss', 'dundun'], jujur: ['bruh', 'salah'], save: ['salah', 'scratch', 'airhorn', ''], muka: ['boom'], perut: ['kentut'], pantat: ['kentut'], kaki: ['tss'], over: ['bruh', 'jangkrik', ''], wide: ['jangkrik', 'bruh', ''], post: ['boom'], emak: ['dundun', 'bruh', 'wilhelm'], durian: ['wilhelm'] };
  const gag = (o, vow, seed) => { const l = GAG[kind(o, vow, seed)]; return l && l[hash(seed + 31, o.n) % l.length]; };
  // Jenis kalimat untuk satu hasil tendangan. vow = janji penendang (-1, 0, 1, atau null)
  const line = (o, vow, seed, b) => pick(kind(o, vow, seed), seed, o.n, b);
  function kind(o, vow, seed) {
    const n = o.n, dice = hash(seed + 77, n) % 100, z = Rules.zone(o.x);
    if (o.type === 'goal') { if (vow != null && dice < 75) return vow === z ? 'jujur' : 'bohong'; if (o.p < .4) return 'pelan'; if (o.y > 1.55 && Math.abs(o.x) > 1.7) return 'pojok'; if (z === 0 && Math.abs(o.d.x) > 1.2) return 'tengah'; return 'goal'; }
    if (o.type === 'save') { if (o.kind === 'bom') return 'bom'; if (o.kind === 'durian' && dice < 60) return 'durian'; return o.part !== 'tangan' && dice < 80 ? o.part : 'save'; }
    return o.type;
  }

  // Tulisan besar. Tidak menghalangi sentuhan
  function banner(text, { sec = 1.8, bad = false, small = '', top = false } = {}) {
    const e = document.querySelector('#boom'); e.hidden = true; void e.offsetWidth; e.textContent = ''; e.classList.toggle('bad', bad); e.classList.toggle('top', top);
    if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } const b = document.createElement('b'); b.textContent = text; e.append(b); e.hidden = false; e.style.animationDuration = sec + 's';
    clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000 - 30);
  }
  // Gelembung di atas kepala pemain i; posisinya diikuti main.js tiap gambar
  function bubble(i, text, { emo = false, sec = 2.4 } = {}) { const e = document.querySelector('#bub' + i); e.hidden = true; void e.offsetWidth; e.textContent = text; e.classList.toggle('emo', emo); e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000); }
  const quiet = () => { Ejek.hide(); for (const s of ['#boom', '#bub0', '#bub1']) { const e = document.querySelector(s); clearTimeout(e._t); e.hidden = true; } };
  return { TXT, pick, fill, gag, line, banner, bubble, quiet, hash };
})();
