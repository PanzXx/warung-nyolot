// Semua kalimat. {a} = pelaku, {b} = korban. Ejekan besar memakai panggung Ejek.
const Kata = (() => {
  const T = {
    hancur: ['{b} JADI RONGSOKAN. COCOK SAMA LINTASANNYA', 'BATUNYA DIAM LHO, {b}', 'REMNYA PAJANGAN YA, {b}?', 'SUREND DEK, {b}', 'APA COBA, {b}? ITU JELAS KELIHATAN', 'AMBATUKAMM, {b}!', 'LOCO! {b} NABRAK LAGI', 'WOILAH, {b}! SEGEDE ITU NGGAK KELIHATAN?', 'REMNYA GAK BERES, {b}', 'WELADALAH, {b} JADI KEMBANG API', 'MESIN {b} BLUKUTUK, TERUS BUM'],
    salip: ['{a} NUMPANG LEWAT', 'MINGGIR, {b}. {a} BURU-BURU', 'SA TAMPUNG KO, {b}', '{b} KETINGGALAN ANGKOT', 'KLAKSON DULU KEK, {a}', '{a} UNJUK KEBOLEHAN, {b} JADI PENONTON', 'AMBOY! {b} DILEWATIN KAYAK TIANG LISTRIK'],
    akhir: ['SEMUANYA KACUNG {a}', 'BISA MAIN GAK LU, {b}?', 'BAWAK LATAK, {b}. LATAK FINISNYA MANA?', '{b}, NAIK SEPEDA AJA SANA', 'HOKI KOK BANGGA? BIARIN', 'GUA KASIH PAHAM: GARIS FINIS ITU DI DEPAN', 'HAMBA PENAT NUNGGUIN {b} FINIS', 'GILA KAMU, {a}! {b}: KAMU YANG GILA!', '{b} HANYA BISA TERSENYUM'],
    buncit: ['{b} JURU KUNCI. KUNCINYA HILANG', 'KO SEMUA SA TAMPUNG, TERMASUK {b}', '{b} DITUNGGUIN TUKANG SAPU LINTASAN', '{b} NYASAR SAMPAI NGAWI SELATAN', 'WOILAH, {b} MASIH DI JALAN?'],
    solo: ['BAYANGANMU MASIH DI DEPAN, {b}', 'KALAH SAMA DIRI SENDIRI, {b}', 'WAKTUNYA KETINGGALAN DI TIKUNGAN', 'LUCU BANGET LOH YA, {b}. KALAH SAMA BAYANGAN'], soloRekor: ['BAYANGANMU KETINGGALAN, {b}', 'REKOR LAMA DIBUANG, {b}', 'AMBOY, {b}! BAYANGANMU SAMPAI PENAT'],
    kabur: ['{b} KABUR. BENSINNYA HABIS KATANYA', '{b} BELOK KE NGAWI. NGGAK BALIK LAGI'],
    // tulisan kecil di tengah layar
    nyerempet: ['NYEREMPET', 'TIPIS!', 'SEHELAI RAMBUT', 'HAMPIR NYIUM', 'DIKIT LAGI NANGIS', 'WOILAH!', 'AMBOY!'], ekor: ['NEMPEL TERUS', 'NUMPANG ANGIN'], jalur: ['JALUR CEPAT'], tabrak: ['ADUH!', 'ITU TEMBOK, BANG', 'KETOK MAGIC DULU', 'LECET DEH', 'WELADALAH!', 'GAK BERES NIH'], senggol: ['SENGGOL BACOK', 'WOY!', 'PERMISI DONG', 'MENDUT-MENDUT!'], emak: ['EMAK SELALU BENAR', 'SEIN KIRI, BELOK KANAN'], ayam: ['AYAM ORANG, WOY!', 'GANTI RUGI SEKANDANG', 'AYAMNYA KABUR KE NGAWI'], jemuran: ['KEMUL SARUNG TETANGGA', 'JEMURAN BU RT!'],
  };
  const GAG = { hancur: ['wilhelm', 'boom', 'scratch', 'bruh', 'salah'], akhir: ['airhorn', 'braam', 'boom'], buncit: ['biola', 'jangkrik'], kabur: ['tss'], emak: ['airhorn'], ayam: ['jago'], jemuran: ['scratch'] };
  const isi = (t, o = {}) => t.replace(/\{([ab])\}/g, (_, k) => String(o[k] ?? '').toUpperCase()), acakan = A => A[Math.floor(Math.random() * A.length)], pilih = (A, n) => A[Math.floor(Lintasan.acak(n)() * A.length)];
  const SEBAB = { dinding: 'dinding', batu: 'batu', pilar: 'pilar batu', bor: 'menara bor', stal: 'batu gua', gerobak: 'gerobak', pohon: 'pohon', akar: 'akar', arca: 'arca', perahu: 'perahu', emak: 'emak', tiang: 'tiang', menara: 'menara', mesin: 'mesin rongsok', peti: 'peti kemas', bangkai: 'bangkai pesawat', puing: 'puing' };
  const SAYS = ['Minggir, mobil presiden lewat', 'Sein dulu dong!', 'Itu tembok, bukan jalan pintas', 'Hoki doang itu', 'Pingku merah, sumpah', 'Itu sengaja kok', 'Ampun bang 🙏', 'Gampang banget, bro', 'Bisa main gak lu?', 'Kacung semua', 'Sa tampung ko', 'Ko semua sa tampung', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'], EMOTE = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🚀', '🐢'];
  return { T, ambil: (k, o, n) => isi(n === undefined ? acakan(T[k]) : pilih(T[k], n), o), gag: (k, n) => GAG[k] ? n === undefined ? acakan(GAG[k]) : pilih(GAG[k], n + 1) : '', kecil: k => acakan(T[k]), SEBAB, SAYS, EMOTE };
})();
