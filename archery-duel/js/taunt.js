// Isi ejekan dan cara menampilkannya. Kedua layar memilih kalimat yang sama dari seed + nomor kejadian.
// {a} = yang menembak atau menang, {b} = yang kena atau kalah, {n} = angka. Namanya diambil dari username akun.
// Semua tulisan tidak bisa disentuh, jadi tidak pernah menghalangi bidikan.
const Taunt = (() => {
  const TXT = {
    kepala: ['KEPALA {b} BOLONG, ISINYA ANGIN', 'PAS DI JIDAT. MAAF YA, {b}', 'TOPI BARU BUAT {b}', '{b} JADI TUSUK SATE', 'HELM MANA HELM, {b}?', 'HEADSHOT! BANGUN, {b}!', '{b} SALTO GRATIS', 'GUA KASIH PAHAM, {b}', 'LOCO! PALANYA KENA', 'WELADALAH, JIDAT {b} ADA ANTENANYA'],
    dada: ['BISA MAIN GAK LU, {b}?', 'TEMBUS KE HATI, {b}. SAKIT YA?', '{b} = PAPAN TARGET', '{b} CUMA ISI ROOM', 'PANAHNYA BETAH DI BADAN {b}', 'TERBANG TUH, {b}!', 'SA TAMPUNG KO, {b}', 'AMBATUKAMM, {b}!', '{a} UNJUK KEBOLEHAN, {b} JADI SASARANNYA'],
    perut: ['PERUT {b} KENA. BELUM SARAPAN, YA?', 'AWAS TUMPAH, {b}', 'KROCO MULES', '{b} MASUK ANGIN PERMANEN', 'BAWAK LATAK, {b}', 'PERUT {b} BLUKUTUK'],
    lengan: ['TANGAN {b} KENA. ALASAN BARU TUH', 'AIM {b} MAKIN HANCUR DONG', 'UDAH NGGAK JAGO, TANGANNYA KENA PULA', 'APA COBA, {b}?', 'TANGANNYA GAK BERES TUH, {b}'],
    paha: ['PAHA {b} DITUSUK. SATE SPESIAL', 'NYARIS MASA DEPAN {b} HILANG', 'JALAN NGANGKANG LU, {b}', 'LOCO, {b}!', 'WOILAH, {b}! JALANNYA PELAN-PELAN'],
    kaki: ['PINCANG LU, {b}?', 'KENA JEMPOL. PALING SAKIT TUH', 'JANGAN JOGET, {b}', '{b} DIPANAH NYAMUK', 'APA COBA, {b}?', '{b} HANYA BISA TERSENYUM. SAMBIL PINCANG'],
    pagar: ['{b} MENTAL KEPENTOK PAGAR', 'PAGARNYA MINTA GANTI RUGI, {b}', '{b} JADI BOLA PANTUL', 'MANTUL, {b}. KAYAK BOT DILEMPAR', 'SA TAMPUNG KO DI PAGAR, {b}', 'PAGARNYA MENDUT-MENDUT, {b} MENTAL LAGI'],
    meleset: ['{a} NEMBAK APA BUANG SAMPAH?', 'BISA MAIN GAK LU, {a}?', 'TANAHNYA SALAH APA, {a}?', 'BIDIKAN BOT', '{a} LAGI NANEM PANAH', 'MELESET SEJAUH HARAPAN', 'MATA DIPAKE, {a}', 'ITU PANAH APA SURAT CINTA?', 'APA COBA, {a}?', 'LOCO! ITU NEMBAK APA?', 'BIDIKANNYA GAK BERES, {a}', 'LUCU BANGET LOH YA, {a}. ANGIN KOK DIPANAH'],
    jauh: ['MUSUHNYA DI DEPAN, {a}', 'PANAHNYA PULANG KAMPUNG', 'MAU NEMBAK SIAPA ITU, {a}?', 'PANAH {a} NYARI SINYAL', 'APA COBA, {a}? JAUH AMAT', 'PANAHNYA MENDARAT DI NGAWI, {a}', 'WOILAH, {a}! KEJAUHAN ITU'],
    nyaris: ['NYARIS! TETEP AJA NOL', 'DIKIT LAGI, {a}. DIKIT LAGI NANGIS', 'HAMPIR ITU ARTINYA GAGAL, {a}', 'NYEREMPET DOANG', 'AMBOY! DIKIT LAGI, {a}. TETEP NOL'],
    tembok: ['HALANGAN 1, {a} 0', 'PAK RT MARAH TUH, {a}', 'LEWAT ATAS, {a}. ATAS!', 'ITU NGGAK BISA DITEMBUS, {a}', 'WELADALAH, {a}. TEMBOKNYA SALAH APA?'],
    tutorial: ['{a} MELESET {n} KALI. MAU TUTORIAL?', '{n} KALI MELESET. {a} BOT, YA?', '{n} PANAH TERBUANG. {a} DONATUR?', 'SUREND DEK, {a}. {n} KALI MELESET', '{n} KALI MELESET. HAMBA PENAT, {a}'],
    sekarat: ['{b} SEKARAT, MASIH SOK', 'HP {b} TINGGAL NAMA', 'TITIP PESAN TERAKHIR, {b}?', '{b} BUTUH P3K', 'SUREND DEK, {b}'],
    waktu: ['WAKTU HABIS, {a}. KELAMAAN MIKIR', '{a} KETIDURAN. GILIRANNYA HANGUS', 'NARIK BUSUR AJA NGGAK SEMPAT, {a}?', 'HAMBA PENAT NUNGGUIN {a}'],
    diam: ['NEMBAK, {a}! INI BUKAN PAMERAN BUSUR', '{a} LAGI BACA TUTORIAL?', '{a} KETIDURAN?', 'WOILAH, {a}! BUSURNYA DIAPAIN ITU?'],
    ayam: ['DITANGKIS AYAM, {a}!', '{a} KALAH SAMA AYAM', 'AYAMNYA AJA JAGO NANGKIS, {a}', 'AYAM 1, {a} 0', 'LOCO! AYAMNYA JADI KIPER', 'AYAM GUA KASIH PAHAM, {a}', 'AYAMNYA UNJUK KEBOLEHAN, {a} BENGONG'],
    nyasar: ['ADA AYAM NYASAR. AWAS DITANGKIS', 'AYAM SIAPA INI? MASUK ARENA', 'AYAM PAK RT LEPAS LAGI', 'ADA AYAM DARI NGAWI. NYASAR DIA'],
    api: ['PANAH API! LAMA BANGET SIH KALIAN', 'KELAMAAN. SEKARANG PAKAI API!'],
    kabut: ['KABUT! {b} ILANG', 'GELAP. {b} NGUMPET DI MANA?', '{b} ILANG. UDAH SAMPAI NGAWI KALI'],
    ronde: ['KACUNG LU, {b}!', 'BISA MAIN GA LU, {b}? BOT!', 'SKILL ISSUE, {b}', '{b} CUMA ISI ROOM', 'GANTI GAME AJA, {b}', 'KROCO PULANG SANA, {b}', '{b} BUTUH JOKI', 'UDAH? GITU DOANG, {b}?', 'EZ BANGET, {b}', 'TIDUR SIANG DULU, {b}', 'SA TAMPUNG KO, {b}', 'GUA KASIH PAHAM, {b}', 'SUREND DEK, {b}', 'SA TAMPUNG DEMII', 'BAWAK LATAK, {b}', '{b} HANYA BISA TERSENYUM', 'LUCU BANGET LOH YA, {b}'],
    mulus: ['HP {a} MASIH UTUH. {b} NGAPAIN AJA?', '{b} NGGAK KENA SEKALI PUN. BOT!', 'NOL BESAR. {b} MAIN PAKAI KAKI?', 'WOILAH! {a} MASIH WANGI, {b} BABAK BELUR'],
    tipis: ['NYAWA {a} TINGGAL SEUPIL, {b} TETEP KALAH', 'HOKI DOANG, TAPI TETEP MENANG', 'HOKI KOK BANGGA, {a}?', 'WELADALAH, {a}! NYARIS IKUT TUMBANG'],
    menang: ['{b} RESMI JADI KACUNG {a}', 'PULANG SANA, {b}', '{b} TERBUKTI BOT', 'CARI LAWAN YANG SEPANTARAN, {b}', 'GG. GAMPANG GITU, {b}', 'SA TAMPUNG KO, {b}', 'AMBATUKAMM! {b} TUMBANG', 'GUA KASIH PAHAM, {b}', 'GILA KAMU, {a}! {b}: KAMU YANG GILA!', '{b} PULANG KE NGAWI SELATAN. JALAN KAKI'],
    kabur: ['{b} KABUR. MENTAL KERUPUK!', 'KABUR KOK BANGGA, {b}?', '{b} KABUR KE NGAWI. PANAHNYA DITINGGAL'],
    belum: ['SABAR, BELUM GILIRANMU', 'ANTRE, KROCO', 'GANTIAN DONG, SERAKAH AMAT', 'SANTAI, REK. BELUM GILIRANMU'],
  };
  // Suara meme pengiring; '' = diam, supaya tidak bunyi terus
  const GAG = { perut: ['kentut', '', ''], pagar: ['tss', ''], sekarat: ['biola', ''], meleset: ['jangkrik', 'bruh', 'salah', '', ''], jauh: ['jangkrik', 'bruh', 'scratch'], tembok: ['tss', 'salah', 'bruh', ''], tutorial: ['biola', 'dundun'], waktu: ['ngorok'], diam: ['ngorok'], ayam: ['jago'], nyasar: ['scratch'], kaki: ['bruh', '', ''] };
  const gag = (k, seed, n) => GAG[k] && GAG[k][Rules.hash(seed + 31, n) % GAG[k].length];
  const TAGS = ['Kacung', 'Kroco', 'Isi Room', 'Bot', 'Figuran', 'Samsak']; // gelar yang nempel di nama setelah kalah satu ronde
  const $1 = s => document.querySelector(s), fill = (t, o, up) => t.replace(/\{(\w)\}/g, (_, k) => { const v = String(o[k] ?? ''); return up ? v.toUpperCase() : v; });
  const line = (k, seed, n, o) => fill(TXT[k][Rules.hash(seed, n) % TXT[k].length], o, true);
  const show = (e, sec) => { e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000 - 30); }, again = e => { e.hidden = true; void e.offsetWidth; };

  // Tulisan besar di tengah: hanya saat ronde mulai dan selesai
  function banner(text, { sec = 1.8, bad = false, small = '' } = {}) { const e = $1('#boom'), t = $1('#toast'); clearTimeout(t._t); t.hidden = true; again(e); e.textContent = ''; e.classList.toggle('bad', bad); if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } const b = document.createElement('b'); b.textContent = text; e.append(b); e.style.animationDuration = sec + 's'; show(e, sec); }
  // Komentar kecil di atas selama bertanding
  function toast(text, bad = false, sec = 2.1) { const e = $1('#toast'); again(e); e.textContent = text; e.classList.toggle('bad', bad); e.style.animationDuration = sec + 's'; show(e, sec); }
  // Gelembung di atas kepala pemain i; posisinya diikuti main.js
  function bubble(i, text, { emo = false, sec = 2.4 } = {}) { const e = $1('#bub' + i); again(e); e.textContent = text; e.classList.toggle('emo', emo); show(e, sec); }
  const quiet = () => { Ejek.hide(); for (const s of ['#boom', '#toast', '#bub0', '#bub1']) { const e = $1(s); clearTimeout(e._t); e.hidden = true; } };
  return { TXT, TAGS, gag, line, fill, banner, toast, bubble, quiet };
})();
