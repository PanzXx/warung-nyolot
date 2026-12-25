// Semua kalimat. {a} = pelaku, {b} = korban, {n} = petak. Dipilih dari seed, jadi semua pemain membaca kalimat yang sama.
const Kata = (() => {
  const T = {
    ular: ['{b} JADI SARAPAN ULAR', 'GLEK! SUREND DEK, {b}', 'ULARNYA KENYANG, {b} YANG MULES', 'APA COBA, {b}? UDAH TAU ADA ULAR', '{b} KELUAR LEWAT BELAKANG', 'BAWAK LATAK, {b}', 'WOILAH, {b}! ITU MULUT ULAR, BUKAN PINTU', '{b} BLUKUTUK DI PERUT ULAR'],
    nyaris: ['UDAH MAU MENANG, EH DITELAN', '{b} PULANG KAMPUNG DARI PETAK {n}', 'AMBATUKAMM, {b}! WARUNGNYA UDAH KELIATAN ITU', 'DIKIT LAGI, {b}. DIKIT LAGI KE BAWAH', 'WELADALAH! DARI PETAK {n} PULANG KE NGAWI'],
    dorong: ['{b} DIDORONG {a}. GITU AJA JATUH', 'MINGGIR, {b}. {a} MAU LEWAT', 'GUA KASIH PAHAM, {b}', 'KUDA-KUDANYA GAK BERES, {b}'],
    pisang: ['{b} KEPLESET PISANG. KLASIK', 'ITU PISANG, {b}, BUKAN KARPET', 'LOCO! MATA {b} DI MANA?', 'AMBOY, {b} MAIN PEROSOTAN'],
    tukar: ['{b} DITUKER SAMA NASIBNYA {a}', 'MAKASIH TEMPATNYA, {b}. SALAM, {a}', '{a} KEGIRANGAN, {b} HANYA BISA TERSENYUM'],
    pawang: ['ULARNYA NURUT SAMA {a}. SUREND, {b}', '{a} KIRIM ULAR, {b} YANG TERIMA', 'PAKET ULAR UNTUK {b}. COD YA', '{a} UNJUK KEBOLEHAN, {b} YANG DIGIGIT'],
    curi: ['DADU {b} DI KANTONG {a}', '{b} NGGAK KEBAGIAN DADU. NONTON AJA', 'DADUNYA {b} SUDAH SAMPAI NGAWI'],
    kucing: ['{b} DIKIBAS KUCING. YANG DEPAN EMANG APES', 'KUCING AJA KESEL SAMA {b}', 'LUCU BANGET LOH YA KUCINGNYA. {b} NGGAK KETAWA'],
    menang: ['SEMUANYA KACUNG {a}', 'KO SEMUA SA TAMPUNG', 'SA TAMPUNG DEMII', '{b}, MAIN CONGKLAK AJA SANA', 'HOKI KOK BANGGA? BIARIN', 'BISA MAIN GAK LU, {b}?', 'HAMBA PENAT NUNGGUIN {b}', 'GILA KAMU, {a}! {b}: KAMU YANG GILA!'],
    kabur: ['{b} KABUR. PIONNYA DITINGGAL', '{b} DIPANGGIL EMAK, KATANYA', '{b} PINDAH KE NGAWI. PIONNYA NGGAK DIAJAK'],
    senggol: ['Minggir!', 'Ini petak gua', 'Sempit, woy', 'Permisi, bos lewat', 'Permisi, wak'], tangga: ['Dadah, kroco!', 'Naik lift, bos', 'Jalur orang dalam', 'Gampang banget, bro', 'Amboy, naik!'], kebal: ['Kebal, wlee', 'Jimatku asli', 'Nggak mempan', 'Santai, rek. Kebal'], enam: ['Enam! Lagi!', 'Dadunya sayang aku', 'Amboy, enam!'], mantul: ['Kelewatan. Balik lagi!', 'Rem dong', 'Weladalah, mundur lagi'], ngejek: ['Hoki doang itu', 'Rasain', 'Sa tampung ko', 'Kasihan amat', 'Surend dek', 'Kacung!', 'Lucu banget loh ya'], aduh: ['Itu sengaja kok', 'Dadunya curang', 'Woy!', 'Awas ya nanti', 'Woilah!', 'Dadunya gak beres'], mikir: ['Lempar aja lama banget', 'Mikir apa tidur?', 'Keburu subuh, woy', 'Hamba penat nungguin']
  };
  const GAG = { ular: ['kentut', 'wilhelm', 'bruh'], nyaris: ['dundun', 'biola', 'wilhelm'], dorong: ['boom', 'bruh'], pisang: ['tss', 'salah'], tukar: ['scratch', 'airhorn'], pawang: ['dundun', 'braam'], curi: ['jangkrik', 'tss'], kucing: ['scratch', 'bruh'], menang: ['airhorn', 'braam', 'boom'], kabur: ['tss'] };
  const isi = (t, o = {}) => { const kecil = /[a-z]/.test(t.replace(/\{.\}/g, '')); return t.replace(/\{([abn])\}/g, (_, k) => { const v = String(o[k] ?? ''); return kecil ? v : v.toUpperCase(); }); };
  const pilih = (L, seed, i, s) => L[Math.floor(Aturan.acak(seed, i, s) * L.length)], ambil = (k, seed, i, o) => isi(pilih(T[k], seed, i, 41), o), gag = (k, seed, i) => GAG[k] ? pilih(GAG[k], seed, i, 42) : '';
  const ACARA = { kucing: ['Kucing lewat', 'Yang paling depan dikibas'], emak: ['Emak manggil', 'Yang paling depan disuruh beli garam, lewat satu giliran'], angin: ['Angin kencang', 'Semua pion kedorong maju 2 petak'], ayam: ['Ayam bawa kartu', 'Yang paling belakang dapat kartu jahil'] };
  // Nomor urutnya yang dikirim ke teman, jadi tambah di belakang saja
  const SAYS = ['Lempar aja lama banget', 'Awas ular di depan', 'Itu petakku', 'Hoki doang itu', 'Dadunya curang', 'Itu sengaja kok', 'Ampun bang 🙏', 'Gampang banget, bro', 'Bisa main gak lu?', 'Kacung semua', 'Sa tampung ko', 'Ko semua sa tampung', 'Sa tampung demii', 'Loco', 'Hoki kok bangga', 'Gua kasih paham', 'Bawak latak', 'Surend dek', 'Apa coba', 'Ambatukamm'], EMOTE = ['😂', '🤡', '🥱', '😭', '👋', '💀', '🐍', '🎲'];
  return { ambil, gag, isi, asal: k => T[k][Math.floor(Math.random() * T[k].length)], ACARA, SAYS, EMOTE };
})();
