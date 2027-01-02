// Sahutan otomatis: petarung nyeletuk sendiri lewat balon kecil di atas kepalanya. Dijeda supaya tidak menutupi pertarungan.
const Sahut = (() => {
  const KATA = {
    ganti: ['Itu guling, cik', 'Meluk guling ya?', 'Salah orang, wak', 'Di belakangmu, rek', 'Eits, bukan aku itu'],
    bangkit: ['Sekarang baru serius', 'Jangan dibikin marah, loh ya', 'Woilah, sini kamu!', 'Gila kamu? Aku yang gila'],
    mulai: ['Gas, cik!', 'Siap-siap nangis, rek', 'Unjuk kebolehan dulu', 'Pelan-pelan aja, wak', 'Sini, sini', 'Pemanasan bentar ya'],
    tangkis: ['Eits, kebaca!', 'Ting! Merdu, kan?', 'Segitu doang?', 'Nah, loh ya', 'Mental, cik!', 'Tidak semudah itu', 'Weladalah, mental dia'],
    ditangkis: ['Loh, kok bisa?', 'Gak beres ini', 'Woilah, mental!', 'Curang, wak!', 'Hah?'],
    tahan: ['Aman, aman', 'Pegel juga, rek', 'Tembok nih, bos', 'Geli doang', 'Masih kokoh'],
    jebol: ['Lah, jebol!', 'Hamba penat', 'Woilah, bobol!', 'Kok bisa jebol?'],
    membobol: ['Jebol, kan?', 'Tembok triplek itu', 'Permisi, paket!', 'Gak ada pintunya sih'],
    telak: ['Aduh, gak beres!', 'Weladalah!', 'Sakit, cik!', 'Woilah!', 'Gila kamu!', 'Blukutuk blukutuk', 'Emak!'],
    memukul: ['Amboy, kena!', 'Kamu yang gila', 'Bonus buat kamu', 'Enak, rek?', 'Diskon, wak', 'Lagi, lagi'],
    sakti: ['Nyari siapa, cik?', 'Telat, wak', 'Itu angin doang', 'Di belakangmu', 'Lambat banget loh ya'],
    ulti: ['Minggir semua!', 'Maap ya, rek', 'Unjuk kebolehan!', 'Ini baru serius'],
    batalin: ['Gak jadi, cik!', 'Ulti kok bisa dibatalin', 'Jarinya kurang cepat, wak', 'Adegannya dipotong, ya', 'Udah? Segitu aja?'],
    dibatalin: ['Woilah, ultiku!', 'Loh, belum selesai itu!', 'Jariku kepleset!', 'Gak beres ini tombolnya', 'Nabungnya lama, lho'],
    teleport: ['Nengok belakang, cik', 'Di sini, wak', 'Loh, kok di situ?', 'Permisi, numpang lewat'],
    kombo: ['Belum selesai!', 'Lucu banget loh ya', 'Jangan turun dulu', 'Nambah, cik?'],
    lepas: ['Udah, udah!', 'Cukup, wak!', 'Gantian dong'],
    menang: ['Lucu banget loh ya', 'Pulang, mandi sana', 'Ngawi aman terkendali', 'Gampang, cik', 'Latihan lagi, rek', 'Besok lagi ya'],
    kalah: ['Hamba penat', 'Hanya bisa tersenyum', 'Tadi kepleset', 'Lantainya licin, wak', 'Gak beres ini lantai', 'Lima menit lagi, Mak']
  };
  // Celetukan khas tiap hero, dicampur dengan yang umum
  const KHAS = {
    dp: { mulai: ['Muter dulu biar pusing', 'Siapin minyak angin, cik'], memukul: ['Pusing, kan?', 'Muter lagi, wak'], ulti: ['Pegangan, rek!', 'Muter sampai besok'], menang: ['Aku juga pusing, wak'], kalah: ['Kebanyakan muter'] },
    kt: { mulai: ['Ssst...', 'Sebentar aja kok'], memukul: ['Udah kena dari tadi', 'Cek bajumu, cik'], ulti: ['Merem dulu, wak', 'Bulannya aku pinjam'], menang: ['Ssst, dia tidur'], kalah: ['Diam-diam kalah juga'] },
    tb: { mulai: ['Dari sini aja nyampe', 'Jangan dekat-dekat, gerah'], memukul: ['Kecolok, kan?', 'Itu baru ujungnya'], ulti: ['Titip salam ke awan, wak', 'Naik bentar, ya'], menang: ['Habis ini buat sate', 'Kamu kurang tinggi, rek'], kalah: ['Kepanjangan, rek'] },
    kp: { mulai: ['Aku lambat, kamu telat', 'Berat ini, sabar ya'], memukul: ['Ambruk, kan?', 'Maap, keberatan'], ulti: ['Lantainya nanti kuganti', 'Pak RT, maap ya!'], menang: ['Tumbang juga, wak'], kalah: ['Kapaknya jatuh duluan'] },
    tj: { mulai: ['Cuma bawa tangan, cik', 'Sini, pipimu mana'], memukul: ['Plak!', 'Masih ada yang kiri', 'Lima jari, satu tujuan'], ulti: ['Istirahat dulu, semuanya', 'Jamnya aku stop, ya'], menang: ['Tanganku yang pegel'], kalah: ['Kena keplak balik'] },
    sb: { mulai: ['Sini, kutarik', 'Jangan jauh-jauh, cik'], memukul: ['Nyangkut, kan?', 'Dapat ikan besar, rek'], ulti: ['Jalan-jalan yuk, wak', 'Kuantar ke alam sebelah'], menang: ['Ongkirnya kamu yang bayar'], kalah: ['Kesandung rantai sendiri'] },
    lm: { mulai: ['Awas licin, cik', 'Aku kenyal, kamu yang mental'], memukul: ['Lengket, kan?', 'Kesamber juga akhirnya'], ulti: ['Masuk dulu, wak, adem', 'Nyam!'], menang: ['Kenyang, rek', 'Rasanya kayak agar-agar'], kalah: ['Meleleh aku, wak'] },
    kr: { mulai: ['Pemanasan dulu, biar lentur', 'Dari situ juga sampai kok'], memukul: ['Kirain jauh, ya?', 'Tangannya duluan, orangnya nyusul'], ulti: ['Tarik... lepas!', 'Minggir, tinjunya lagi gede'], menang: ['Topinya aman, kan?', 'Santai, aku belum melar penuh'], kalah: ['Aduh, kendor'] },
    gb: { mulai: ['Hoaam...', 'Buruan, mau nyuci sarung'], memukul: ['Segitu aja kok', 'Baru satu, loh ya'], ulti: ['Sekali doang, janji', 'Niat dikit, deh'], menang: ['Udah? Gitu aja?', 'Lanjut tidur'], kalah: ['Lupa bangun tadi'] },
    gr: { mulai: ['Gelangku banyak, cik', 'Berdua aja, yuk'], memukul: ['Gelangnya nyusul, ya', 'Ketinggalan satu tuh'], ulti: ['Pintunya aku kunci, wak', 'Gak ada yang nolong, rek'], menang: ['Kembalikan gelangku', 'Itu baru separuh tenaga'], kalah: ['Gelangnya kekecilan'] },
    ng: { mulai: ['Khodamku belum sarapan', 'Aku gak sendirian, cik'], memukul: ['Digigit, kan?', 'Itu nagaku yang bungsu'], ulti: ['Keluar semua, nak!', 'Rombongan datang, wak'], menang: ['Naganya kenyang, rek', 'Khodam aman terkendali'], kalah: ['Khodamnya lagi cuti'] },
    md: { mulai: ['Bawa payung gak, cik?', 'Langitnya lagi bad mood'], memukul: ['Kehujanan, kan?', 'Ganti musim, ganti sakit, wak'], ulti: ['Semua musim, borongan!', 'Titip caping bentar, rek'], menang: ['Jemuranmu angkat, rek', 'Besok cerah, kamu enggak'], kalah: ['Salah ramalan aku, wak'] },
    sk: { mulai: ['Putih jalan dulu, cik', 'Aku sudah hitung delapan langkah'], memukul: ['Skak!', 'Pionmu ke mana, wak?'], ulti: ['Rajamu dikepung, rek', 'Tiga langkah lagi mat'], menang: ['Skak mati, salaman dulu', 'Ulangi dari pembukaan, loh ya'], kalah: ['Blunder aku, wak'] },
    hk: { mulai: ['Sandimu 123456, kan?', 'Bentar, aku masuk dulu'], memukul: ['Kena, cik, klik sembarangan sih', 'Kiri itu kanan, wak'], ulti: ['Hapus permanen? Ya, pasti', 'Berkas ini mencurigakan, rek'], menang: ['Sudah kukosongkan tempat sampahnya', 'Jangan lupa cadangan data'], kalah: ['Lupa disimpan tadi, wak'] },
    vp: { mulai: ['Santai, sekali hisap dulu', 'Rasa anggur nih, cik'], memukul: ['Batuk, kan?', 'Buka jendela, wak'], ulti: ['Satu RT kebagian, rek', 'Tahan napas, loh ya'], menang: ['Kabutnya turun, kamu juga', 'Baterainya masih separuh'], kalah: ['Lowbat aku, wak'] },
    jr: { mulai: ['Berdiri di situ aja, gak nyampe kok', 'Santai, aku ukur dulu'], memukul: ['Kurang dua senti, cik', 'Deketan dikit, wak'], ulti: ['Alamatmu di mana, rek?', 'Muter lagi, siapa tahu ketemu'], menang: ['Tanganku masih di saku, lho', 'Pas ukurannya, buat kalah'], kalah: ['Salah ukur, wak'] },
    kb: { mulai: ['Aku udah selesai, kamu baru mulai', 'Kedip dikit, ketinggalan'], memukul: ['Itu tadi enam kali, loh ya', 'Telat, cik'], ulti: ['Yuk, ketemu kamu yang kemarin', 'Pegangan, wak, agak ngebut'], menang: ['Udah menang dari kemarin', 'Pulang dulu, sebelum macet'], kalah: ['Kesandung waktu, rek'] },
    rn: { mulai: ['Hujannya ikut aku, cik', 'Payungnya cuma satu, maaf ya'], memukul: ['Basah, kan?', 'Anggun itu tenaga, rek'], ulti: ['Dengar, hujannya berhenti', 'Payungmu mana, wak?'], menang: ['Jemuranmu basah, ya? Maaf', 'Keringkan dulu rambutmu, cik'], kalah: ['Rambutku berantakan, wak'] },
    rz: { mulai: ['Kedip dulu, cik. Aku tunggu', 'Gak usah buru-buru'], memukul: ['Yang kamu pukul tadi siapa?', 'Di belakangmu, rek'], ulti: ['Dengar gunturnya? Belum, ya', 'Ssst... sebentar lagi'], menang: ['Kamu sudah kalah dari tadi, wak', 'Maaf, gunturnya telat'], kalah: ['Hm. Kedipku kelamaan'] },
    ak: { mulai: ['Salam dulu, baru ribut', 'Maju, cik. Pelan-pelan aja'], memukul: ['Kuda-kudamu goyah, rek', 'Jatuhnya yang rapi, wak'], ulti: ['Tanpa sihir, loh ya', 'Pegangan, agak kebanting ini'], menang: ['Latihan lagi, aku temani', 'Lantainya dingin, kan?'], kalah: ['Hormat. Kamu lebih rapi'] },
    os: { mulai: ['Tulangmu bagus, boleh pinjam?', 'Liangnya sudah kusiapkan, cik'], memukul: ['Kretek, kan?', 'Itu baru salam kenal'], ulti: ['Sidangnya dibuka, wak', 'Tutup mata, rek, ini seram'], menang: ['Koleksiku nambah satu', 'Kasus ditutup, cik'], kalah: ['Encok, wak, faktor tulang'] }
  };
  // Ejekan besar di akhir duel (panggung Ejek). {a} = nama yang menang
  const BESAR = {
    kalah: ['Dikalahin {a}? Gak beres ini', 'Itu tadi berantem apa senam?', 'Unjuk kebolehan apanya, cik', 'Hamba penat nonton kamu', 'Heronya aja malu digerakin kamu', 'Pulang dulu, rek, Emak nyariin', 'Kamu hanya bisa tersenyum, kan?', 'Lucu banget loh ya, senjatanya cuma pajangan', 'Weladalah, tumbang lagi tumbang lagi'],
    menang: ['Amboy, lawanmu jadi jemuran', 'Dia hanya bisa tersenyum', 'Gila kamu! Eh, kamu yang gila', 'Lawannya minta pulang, wak', 'Ngawi bangga sama kamu, cik', 'Bubar, bubar, tontonannya habis', 'Woilah, pelan-pelan, itu orang']
  };
  const lalu = {}, jeda = [0, 0]; let umum = 0, tampil = null, hero = ['', ''];
  function ambil(j, D = KATA[j]) { let n = Math.floor(Math.random() * D.length); if (n === lalu[j]) n = (n + 1) % D.length; lalu[j] = n; return D[n]; }
  // i = siapa yang nyeletuk, t = waktu simulasi, peluang 0..1, wajib = abaikan jeda (kalah dan menang)
  function picu(i, j, t, peluang = 1, wajib = false) { if (!tampil || !wajib && (t < jeda[i] || t < umum || Math.random() > peluang)) return; jeda[i] = t + 280; umum = t + 95; const k = (KHAS[hero[i]] || {})[j]; tampil(i, k && Math.random() < .45 ? ambil(hero[i] + j, k) : ambil(j), wajib ? 150 : 84); }
  return { KATA, KHAS, BESAR, ambil, picu, mulai(f, h) { tampil = f; if (h) hero = h; jeda[0] = jeda[1] = umum = 0; } };
})();
