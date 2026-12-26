// Semua kalimat. {a} = yang nebas, {b} = yang tumbang. Dipilih dari seed dan urutan kematian, jadi kedua pemain membaca kalimat yang sama.
const Kata = (() => {
  const T = {
    gesek: ['{b} DIPARUT KAYAK KEJU', 'GUA KASIH PAHAM, {b}', 'SUREND DEK, {b}', '{b} KENA GESEK. KARTUNYA NGGAK ADA SALDO', 'APA COBA, {b}? BERDIRI DOANG', 'SA TAMPUNG KO, {b}', 'WOILAH, {b}! BARU JUGA BANGUN', 'KUDA-KUDANYA GAK BERES, {b}'],
    ulti: ['{b} DIPANEN {a}', 'AMBATUKAMM, {b}!', 'BAWAK LATAK, {b}', 'KO SEMUA SA TAMPUNG, TERMASUK {b}', '{b} DIPOTONG RAPI. MODEL MANGKOK', '{a} UNJUK KEBOLEHAN, {b} JADI PROPERTI', '{b} MENDARAT DI NGAWI SELATAN'],
    tebas: ['{b} KALAH SAMA PUKULAN BIASA', 'PAKAI JURUS AJA NGGAK PERLU, {b}', '{b} TUMBANG KENA SISAAN', 'LUCU BANGET LOH YA, {b}. PUKULAN BIASA ITU'],
    putar: ['{b} MASUK BLENDER', '{b} KENA KIPAS ANGIN {a}', 'LOCO! {b} NYAMPERIN KIPAS', 'KABELNYA MENDUT-MENDUT, {b} YANG MENTAL'],
    angkot: ['{b} DITABRAK ANGKOT. SALAH JURUSAN', '{b} NAIK ANGKOT DARI DEPAN', 'ANGKOTNYA LECET, {b}. GANTI RUGI', 'ANGKOT JURUSAN NGAWI, {b} IKUT SEBENTAR'],
    kereta: ['{b} KETINGGALAN KERETA. EH, KETABRAK', '{b} DIJEMPUT KERETA KENANGAN', 'PALANGNYA SUDAH TURUN, {b}', 'WELADALAH, {b} NYEGAT KERETA PAKAI BADAN'],
    kebo: ['{b} DISERUDUK KEBO', '{b} KALAH PINTAR SAMA KEBO', 'KEBONYA MINTA MAAF, {b} JUGA HARUS', 'WOILAH! KEBO SEGEDE ITU NGGAK KELIHATAN, {b}?'],
    odong: ['{b} DILINDES ODONG-ODONG', '{b} KALAH SAMA MAINAN BOCAH', 'ODONG-ODONGNYA TETAP NYANYI, {b}', 'HAMBA PENAT, {b}. ITU ODONG-ODONG LHO'],
    akhir: ['SEMUANYA KACUNG {a}', 'BISA MAIN GAK LU, {b}?', 'SA TAMPUNG DEMII', '{b}, MAIN LAYANGAN AJA SANA', 'HOKI KOK BANGGA? BIARIN', 'HAMBA PENAT LAWAN {b}', '{b} HANYA BISA TERSENYUM', 'GILA KAMU, {a}! {b}: KAMU YANG GILA!'],
    kabur: ['{b} KABUR. KABELNYA DITINGGAL', '{b} DIPANGGIL EMAK, KATANYA', '{b} PINDAH KE NGAWI, KATANYA'],
    // celetukan di balon
    ngejek: ['Hoki doang itu', 'Rasain!', 'Kasihan amat', 'Kacung!', 'Gitu doang?', 'Tidur, bang?', 'Lucu banget loh ya', 'Gak beres, cik'], nabrak: ['Itu tembok, bang', 'Rem dong!', 'Aduh, siapa naruh ini?', 'Weladalah, tembok!'], sakit: ['Woy!', 'Aduh duh', 'Curang!', 'Awas ya', 'Woilah!'], lurus: ['Lurus, kayak nasibku', 'Minggir!', 'Numpang lewat', 'Amboy, lurusnya!'], minum: ['Seger!', 'Es tehnya punyaku', 'Haus, bos', 'Amboy, seger!'], sekarat: ['Bentar, bentar!', 'Gencatan senjata dulu', 'Emaaak!', 'Hamba penat']
  };
  const GAG = { gesek: ['boom', 'bruh', 'scratch'], ulti: ['braam', 'airhorn', 'dundun'], tebas: ['tss', 'bruh'], putar: ['boom', 'scratch'], angkot: ['wilhelm', 'salah', 'tss'], kereta: ['wilhelm', 'braam'], kebo: ['wilhelm', 'salah', 'tss'], odong: ['wilhelm', 'salah'], akhir: ['airhorn', 'braam', 'boom'], kabur: ['tss'] };
  const isi = (t, o = {}) => { const kecil = /[a-z]/.test(t.replace(/\{.\}/g, '')); return t.replace(/\{([ab])\}/g, (_, k) => { const v = String(o[k] ?? ''); return kecil ? v : v.toUpperCase(); }); };
  const pilih = (L, seed, i, s) => L[Math.floor(Aturan.acak(seed + i * 131 + s)() * L.length)], sebut = k => k === 'angkot' ? Aturan.ANGKOT.jenis : k, ambil = (k, seed, i, o) => isi(pilih(T[sebut(k)], seed, i, 41), o), gag = (k, seed, i) => GAG[k = sebut(k)] ? pilih(GAG[k], seed, i, 42) : '';
  // Nomor urutnya yang dikirim ke teman, jadi tambah di belakang saja
  const SAYS = ['Sini kalau berani', 'Kabelnya kusut, bang?', 'Itu tembok, bukan musuh', 'Hoki doang itu', 'Pingku merah, sumpah', 'Itu sengaja kok', 'Ampun bang 🙏', 'Gampang banget, bro', 'Bisa main gak lu?', 'Kacung semua', 'Sa tampung ko', 'Ko semua sa tampung', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'], EMOTE = ['😂', '🤡', '🥱', '😭', '👋', '💀', '⚡', '🗡️'];
  // Runtunan tebasan tanpa mendarat
  const KOMBO = ['', '', 'DOBEL', 'TRIPEL', 'BLENDER', 'KESETANAN'], kombo = n => KOMBO[Math.min(5, n)];
  // Latihan: [kalimat, cara di laptop]
  const TUTOR = [
    ['Geser jempol kiri buat jalan', 'Jalan pakai W A S D'],
    ['Tahan tombol <b>Kabel</b>, arahkan ke tiang atau tembok, lepas', 'Arahkan mouse ke tiang atau tembok, tekan <b>klik kanan</b>'],
    ['Selagi ketarik, <b>susul kabel kedua</b>. Lajunya langsung dobel, terbangnya lurus di tengah dua kabel', 'Selagi ketarik, <b>susul kabel kedua</b>. Lajunya langsung dobel, terbangnya lurus di tengah dua kabel'],
    ['<b>Straight cable:</b> dua kabel ke arah yang mirip, terbangnya paling jauh. Kabel ke arah berlawanan jadi <b>rem</b>', '<b>Straight cable:</b> dua kabel ke arah yang mirip, terbangnya paling jauh. Kabel ke arah berlawanan jadi <b>rem</b>'],
    ['Sekarang terbang nabrak orang-orangan itu. <b>Pedangnya muter sendiri</b>', 'Sekarang terbang nabrak orang-orangan itu. <b>Pedangnya muter sendiri</b>'],
    ['Tanda silang merah bikin ulti makin sakit. Deketin, pencet <b>Ulti</b>', 'Tanda silang merah bikin ulti makin sakit. Deketin, tekan <b>R</b>']
  ];
  return { ambil, gag, isi, asal: k => T[k][Math.floor(Math.random() * T[k].length)], SAYS, EMOTE, kombo, TUTOR };
})();
