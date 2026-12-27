// Semua kalimat. {a} = pelaku, {b} = korban. Ejekan besar memakai panggung Ejek.
const Kata = (() => {
  const T = {
    // waktu aku tumbang
    tumbang: ['{b} TUMBANG LAGI. NYENYAK?', 'BISA MAIN GAK LU, {b}?', 'SUREND DEK, {b}', 'SA TAMPUNG KO, {b}', 'APA COBA, {b}? BERDIRI DI SITU', 'GUA KASIH PAHAM, {b}', 'AMBATUKAMM, {b}!', 'WOILAH, {b}! BARU JUGA BANGUN', '{b} HANYA BISA TERSENYUM', 'LUCU BANGET LOH YA, {b}', 'WELADALAH, {b} JADI BALOK', 'BAWAK LATAK, {b}'],
    kepala: ['KEPALA {b} KEGEDEAN', 'JIDAT {b} LAPANG BANGET', 'LOCO! KENA JIDAT', '{b} LUPA PAKAI HELM'], tebas: ['{b} DIIRIS TIPIS', '{b} JADI IRISAN TEMPE', 'JANGAN DEKAT-DEKAT, {b}', '{b} KETEBAS SEBELUM SALAM'], tinju: ['{b} KENA BOGEM MENTAH', '{b} DIJOTOS SAMPAI TIDUR', 'KALAH SAMA TANGAN KOSONG, {b}?'], belakang: ['NOLEH DONG, {b}', '{b} DITUSUK DARI BELAKANG', 'PUNGGUNG {b} NGGAK ADA MATANYA'], runtun: ['{a} NGGAK KENYANG-KENYANG', 'KO SEMUA SA TAMPUNG, KATA {a}', 'GILA KAMU, {a}! KAMU YANG GILA'],
    // tulisan di kartu kill
    m_kepala: ['KENA JIDAT', 'PAS DI KEPALA'], m_kilat: ['TEBASAN KILAT', 'LEWAT DOANG, KENA'], m_belakang: ['DARI BELAKANG', 'NGGAK SOPAN'], m_udara: ['SAMBIL TERBANG', 'UNJUK KEBOLEHAN'], m_kait: ['KETARIK KABEL', 'DIJEMPUT'], m_jauh: ['DARI SEBERANG KAMPUNG', 'JAUH BANGET'], m_dendam: ['BALAS DENDAM', 'UTANG LUNAS'], m_pertama: ['PEMBUKA'], m_2: ['DUA SEKALIGUS'], m_3: ['TIGA SEKALIGUS'], m_4: ['BORONGAN'], m_runtun: ['BERUNTUN'], m_tipis: ['DARAH TINGGAL SETETES'],
    menang: ['SEMUANYA KACUNG {a}', '{b} CUMA FIGURAN', 'HOKI KOK BANGGA? BIARIN', 'AMBOY! {a} BORONG SEMUA', 'HAMBA PENAT NEMBAKIN {b}'], kalah: ['BISA MAIN GAK LU, {b}?', '{b} JADI SASARAN LATIHAN', '{b} PULANG AJA, MAGRIB', 'LATAKNYA KETINGGALAN, {b}', 'GAK BERES NIH, {b}', '{b} BLUKUTUK SAMPAI NGAWI'],
    kabur: ['{b} KABUR. KATANYA DIPANGGIL MAMA', '{b} NYASAR KE NGAWI'], emak: ['EMAK SELALU BENAR', 'SEIN KIRI, BELOK KANAN', 'MINGGIR, EMAK BURU-BURU'], habis: ['PELURUNYA HABIS', 'KOSONG, CIK'], macet: ['TITIK TEMU KABEL TERLALU JAUH', 'NGGAK NYAMPE']
  };
  const GAG = { tumbang: ['wilhelm', 'boom', 'bruh', 'scratch', 'salah', 'kentut'], kepala: ['bruh', 'boom'], tebas: ['scratch', 'wilhelm'], tinju: ['boom', 'bruh'], belakang: ['dundun', 'bruh'], kalah: ['biola', 'jangkrik'], menang: ['airhorn', 'braam'], kabur: ['tss'], emak: ['airhorn'] };
  const acak = A => A[Math.floor(Math.random() * A.length)], isi = (t, o = {}) => t.replace(/\{([ab])\}/g, (_, k) => String(o[k] ?? '').toUpperCase());
  const SAYS = ['Sini kalau berani', 'Hoki doang itu', 'Pingku merah, sumpah', 'Jangan ngumpet dong', 'Itu sengaja kok', 'Ampun bang 🙏', 'Gampang banget, bro', 'Bisa main gak lu?', 'Kacung semua', 'Sa tampung ko', 'Ko semua sa tampung', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'], EMOTE = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🔫', '🐢'];
  return { T, SAYS, EMOTE, ambil: (k, o) => isi(acak(T[k]), o), gag: k => GAG[k] ? acak(GAG[k]) : '' };
})();
