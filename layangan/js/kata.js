// Semua kalimat. {b} = yang rugi, {n} = sisa benang lawannya. Dipilih dari seed, jadi kedua pemain membaca kalimat yang sama.
const Kata = (() => {
  const T = {
    nyaris: ['BENANGNYA TINGGAL {n}%, KOK KAMU YANG LEPAS?', 'DIKIT LAGI MENANG, EH TERBANG SENDIRI', '{b} MOTONG BENANG SENDIRI. JENIUS', 'LAWAN SEKARAT, {b} YANG BUBAR', 'AMBATUKAMM, {b}! PUNYA SENDIRI ITU', 'WELADALAH, {b}! LAWANNYA TINGGAL {n}% PADAHAL'],
    sendiri: ['DITARIK MENTOK, YA PUTUS', '{b} LAWAN BENANG SENDIRI, KALAH', 'LOCO! REMNYA MANA?', 'NGGAK DISENTUH PUN LEPAS', 'APA COBA, {b}? ITU BENANG, BUKAN TAMBANG', 'BAWAK LATAK, {b}', 'TANGANNYA GAK BERES, {b}'],
    putus: ['LAYANGAN PUTUS! KEJAR SANA', 'SUREND DEK, {b}', 'SA TAMPUNG KO, {b}', 'BENANG JAHIT KOK DIADU', 'GUA KASIH PAHAM, {b}', 'GAMPANG BANGET, BRO', 'BISA MAIN GAK LU, {b}?', 'KACUNG LAYANGAN, {b}', 'DADAH! KIRIM SALAM KE BULAN', 'LAYANGANNYA {b} MENDARAT DI NGAWI', 'WOILAH, {b}! TINGGAL GULUNGANNYA', '{b} HANYA BISA TERSENYUM'],
    magrib: ['MAGRIB! {b} DIPANGGIL EMAK', 'KEBURU MAGRIB, {b} KEBURU KALAH', 'PULANG, {b}. MANDI SANA', 'BENANG {b} UDAH KAYAK MI INSTAN', 'HAMBA PENAT, {b}. PULANG YUK'],
    seri: ['DUA-DUANYA LEPAS. KOMPAK AMAT', 'YANG MENANG BOCAH YANG NGEJAR', 'NGGAK ADA YANG MENANG, ANGIN DOANG', 'DUA-DUANYA GAK BERES'],
    menang: ['{b} RESMI JADI KACUNG LAYANGAN', 'SA TAMPUNG DEMII', 'KO SEMUA SA TAMPUNG', 'SUREND DEK, {b}. BESOK BAWA TAMBANG', '{b}, MAIN KELERENG AJA SANA', 'HOKI KOK BANGGA? BIARIN', 'LUCU BANGET LOH YA, {b}. LAYANGAN HABIS SEMUA', '{b} PULANG KE NGAWI SELATAN. JALAN KAKI'],
    kabur: ['{b} KABUR. LAYANGANNYA DITINGGAL', '{b} DIPANGGIL EMAK, KATANYA', '{b} KABUR KE NGAWI, KATANYA'],
    mikir: ['Keburu magrib, woy', 'Mikir apa tidur?', 'Tarik aja lama banget', 'Benangku keburu jamuran', 'Buruan, kroco', 'Hamba penat nungguin'],
    pohon: ['Pohonnya nggak salah, lho', 'Mau metik mangga?', 'Layangan apa mangga tuh?', 'Woilah, pohon orang itu'], burung: ['Burungnya di pihakku', 'Dikira cacing tuh', 'Kasihan, dipatok', 'Burungnya gak beres'], potong: ['Kena!', 'Tajam, kan?', 'Tipis tuh benangnya', 'Rasain', 'Amboy, tajamnya'], aduh: ['Itu sengaja kok', 'Anginnya curang', 'Hoki doang itu', 'Woy, gelasannya beli di mana?', 'Weladalah!'], bohong: ['Dibohongin kok mau', 'Percaya sama aku? Salah sendiri', 'Loco, gampang dibohongin', 'Lucu banget loh ya, percaya']
  };
  const GAG = { nyaris: ['wilhelm', 'scratch', 'biola'], sendiri: ['bruh', 'salah', 'kentut'], putus: ['airhorn', 'boom', 'dundun'], magrib: ['ngorok', 'tss'], seri: ['jangkrik', 'bruh'], menang: ['braam', 'airhorn', 'boom'], kabur: ['tss'] };
  const isi = (t, b, n = 0) => t.replace(/\{n\}/g, n).replace(/\{b\}/g, () => /[a-z]/.test(t.replace(/\{.\}/g, '')) ? b : String(b).toUpperCase());
  const ambil = (k, seed, i, b = '', n = 0) => isi(T[k][Math.floor(Aturan.acak(seed, i, 41) * T[k].length)], b, n), gag = (k, seed, i) => GAG[k][Math.floor(Aturan.acak(seed, i, 42) * GAG[k].length)], asal = k => T[k][Math.floor(Math.random() * T[k].length)];
  const ACARA = { burung: ['Burung galak lewat', 'Yang paling tinggi bakal dipatuk'], labil: ['Angin labil', 'Bisa balik arah mendadak'], turun: ['Angin turun', 'Semua layangan merosot satu tingkat'] };
  const GERTAK = { naik: 'Aku mau naik, sumpah.', sambar: 'Awas, aku nyambar nih.', sabet: 'Habis ini aku nyabet.' };
  const SAYS = ['Tarik aja lama banget', 'Benangmu tipis tuh', 'Awas pohon mangga', 'Keburu magrib, woy', 'Anginnya di pihakku', 'Gampang banget', 'Hoki doang itu', 'Itu sengaja kok', 'Ampun bang 🙏', 'Gampang banget, bro', 'Bisa main gak lu, {b}?', 'Kacung lu, {b}!', '{b} bot', 'Sa tampung ko, {b}', 'Ko semua sa tampung', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'];
  const EMOTE = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🪁', '🔥'];
  return { ambil, gag, asal, isi, ACARA, GERTAK, SAYS, EMOTE };
})();
