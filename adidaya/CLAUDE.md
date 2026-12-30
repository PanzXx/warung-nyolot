# Adidaya: panduan untuk AI

Arena hero super 3D untuk 2 sampai 4 pemain, sudut pandang dari belakang badan. Bebas (sendiri-sendiri) atau tim 2 lawan 2, lawan bot atau teman. Sepuluh hero, tiga arena. Mesin gambarnya WebGL2 tulisan sendiri, tanpa pustaka 3D. **Hero, nama, dan rupanya asli; jangan meniru atau menyebut tokoh merek lain.**

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka umum (laju, lompat, darah, jeda geser, target, lama tanding), fisika badan, terbang, tali | `js/aturan.js` (`K`) |
| Hero: darah, pasif, jurus, luka, jeda, kapan bot memakainya | `js/hero.js` (`D.{id}.S[0..5]` = serangan, tiga jurus, pamungkas, jurus kombo) |
| Luka, peluru, zona, ledakan, efek kuncian, siapa mengenai siapa | `js/laga.js` |
| Denah tiga arena dan suasananya | `js/peta.js`, lalu `node tools/panggang.js` untuk menghitung ulang cahayanya |
| Cara pikir dan level bot | `js/bot.js` (`LV`) |
| Peti pasokan dan hujan batu | `js/paket.js` (jadwal dari `seed`), lukanya di `hujanan()` dalam `js/main.js` |
| Rupa tokoh (jala, warna, bahan) | `tools/pahat-hero.js` (bentuk tiap hero) dan `tools/pahat.js` (pemahatnya) → `gambar/t-{hero}.bin`; naikkan `VB` di `js/panggung.js`, lalu `tools/potret.js` untuk potret menu |
| Rangka (38 tulang), lompat, dash, kaki menapak | `js/tubuh.js` |
| Jalan dan lari ke segala arah | `langkah()` dan `arahLangkah()` di `js/tubuh.js` |
| Luka kepala, badan, kaki | `K.kepala`, `K.kaki`, `K.batasKepala`, `K.batasKaki` di `js/aturan.js`; pembacaannya di `js/laga.js` (`L.bagian`, `bg`) |
| Bantuan bidik, tombol serang yang digeser | `bantu()` dan `gerakJari()` di `js/kontrol.js` |
| Gerak jurus | `js/gerak.js`: satu gerak sendiri untuk tiap serangan dan jurus tiap hero |
| Efek jurus | `js/kilau.js` (`AKSI` = saat jurus keluar, `KOMBO` = tiap langkah jurus kombo, `PEL` = peluru, `ZON` = zona, `FX` = kejadian) |
| Kamera, urutan gambar, jejak senjata (`berjejak`), cahaya memancar (`pijar`) | `js/panggung.js`; shader di `js/gl.js` |
| Tingkat grafis dan tebakan perangkat | `js/grafis.js` (`TK`, `tebak`; naikkan angka `tkV` kalau tebakannya berubah, supaya perangkat lama menebak ulang) |
| Joystick, tombol, bidikan, papan ketik | `js/kontrol.js` |
| HUD, papan skor, pengumuman, latihan | `js/hud.js` |
| Menu, pilih hero, room, setelan, hasil | `js/menu.js`, `index.html`, `style.css` |
| Jalannya pertandingan, menyamakan gerak, skor | `js/main.js` |
| Sambungan dan paket | `js/net.js` |
| Kalimat ejekan, chat, saran | `js/kata.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `aturan`, `peta`, `hero`, `laga`, `bot`, `susun`, `gerak`, `tubuh`, dan `paket` murni hitungan dan bisa dijalankan di Node (`tools/muat.js`). **Mengubah angka hero = jalankan `node tools/uji.js 3`** (duel semua pasangan, sekitar setengah menit). Duel satu lawan satu, bebas berempat, dan tim memberi urutan hero yang berbeda, jadi lihat ketiganya sebelum menurunkan seseorang.
- **Yang menyerang menentukan kena atau tidak; yang kena menghitung darah, kematian, dan efek di badannya sendiri.** Pembuat room menjalankan bot dan menentukan akhir pertandingan. Semua lewat pembuat room.
- Skor akhir dikirim bersama pesan usai dan dikunci (`pasSkor`), supaya semua layar menampilkan angka yang sama walau kabar tumbangnya datang belakangan. `M.mauUsai` menunda pesan itu sampai kabar tumbang terakhir terkirim.
- `Net.siapJam` itu getter, bukan fungsi. `Net.live()` hanya berarti di tamu; di pembuat room pakai `Net.ada`.
- Pemain yang putus digantikan bot dan bisa masuk lagi. Kalau pembuat room pergi, tamu melanjutkan lawan bot.
- Tim ditentukan kursi: 1 dan 2 biru, 3 dan 4 merah. Kursi kosong di mode tim diisi bot.
- Jurus dengan `mode`: `tahan` (selama ditekan), `isi` (makin lama makin kuat), `bidik` (tahan untuk memilih tempat, geser ke "Batal" untuk urung). Tanpa `mode` = langsung keluar.
- Kelas CSS `.penuh` = pamungkas siap. Panel menu memakai `.halaman`.
- Di HP gamenya ada di dalam iframe `datar.js`, jadi alat uji harus masuk ke bingkai itu.
- Lima tingkat grafis: Kentang (HP lama), Rendah, Sedang (Helio G99), Tinggi, Epik (iPhone 13 Pro ke atas), ditambah Otomatis yang menurunkan resolusi lalu tingkatnya kalau tersendat. `pijar` hanya di Tinggi dan Epik. Setelannya di `adidaya-setelan` dan tetap milik perangkat.
- **Jurus kombo**: tiap serangan biasa mengisi `p.u.km` sampai sebanyak `pip` atau `rantai` hero itu (3 atau 4). Penuh dan ada yang kena (`p.u.kmK`) = serangan berikutnya otomatis menjadi `S[5]`. Isinya beberapa langkah, tiap langkah mengirim `L.fx('km', { i, q })`. Dash membatalkannya.
- **Langkah kaki dihitung, bukan pose tetap**: telapak yang menapak diam di tanah dan mundur sepelan laju badan, lutut dicari dari letak telapak. Pinggul menghadap arah gerak, dada tetap ke arah badan. Dihitung sesudah `tumpuk()`, jadi serangan biasa sambil berlari hanya memakai badan atas. Gerak bertanda `tendang` meminjam kaki sebentar. Jangan ada hero yang meluncur tanpa melangkah di tanah.
- **Arah badan (`p.hadap`) terpisah dari arah bidikan dan kamera (`p.yaw`)**, dihitung `hadapkan()` di `js/aturan.js` dan ikut dikirim di paket gerak. Berlari = badan berputar penuh ke arah joystick (putar balik sekitar 0,4 detik) dan kamera diam; berhenti = tetap menghadap ke sana; menyerang, membidik, atau menjaga = langsung menghadap bidikan, lalu kembali. Serangan dan efeknya memakai `yaw`, serangan dari belakang memakai `hadap`.
- **Bagian badan** (`g` di pesan `luka`: 1 kepala, 2 kaki, 0 badan) ditentukan penyerang. Ledakan dan zona tidak membedakan bagian. Peluru hanya menuju kepala kalau garis bidiknya memang di kepala; `L.peluru` membetulkan 85% selisih samping, tidak pernah tingginya.
- **Bantuan bidik** (`bantuK`, bawaan 85): melambat, ikut bergeser, dan menarik ke badan saat tombol serang ditahan. Geser tombolnya ke atas = sasaran pindah ke kepala. Ditarik menjauh melewati `batas` = lepas 0,55 detik. Mouse hanya mendapat 30 persennya.
- `L.fx(nama, isi)`: jangan memakai kunci `n` di `isi`, karena menimpa nama kejadiannya.
- **Dash mengikuti joystick menurut arah kamera**, ke mana pun; joystick diam = maju. Arah terakhir diingat 0,12 detik (`js/kontrol.js`).
- Model tokoh dimuat saat dibutuhkan (`Panggung.muatBadan`); pertandingan menunggu hero yang ikut, sisanya menyusul (`muatSisa`).
- Serangan biasa bercabang: `pilih()` menentukan nomor gerakannya (dekat = pukul, jauh = lempar), `N[nomor]` menimpa jeda dan waktunya. Baca waktunya lewat `Hero.waktu(h, k, n)`, bukan langsung dari `S[k]`.
- Gerak: waktu 0 sampai 1 = ancang-ancang sampai kena, di atas 1 = detik sesudah kena. Jangan membuat jurus dengan dua pose saja, dan panggul serta kaki harus ikut, bukan hanya lengan.
- Bentuk efek (`Kilau.bentuk`) digambar berkelompok oleh `bentukan()` di `js/panggung.js`. Jangan digambar satu per satu, FPS langsung turun.
- **Kerapatan jala hero** diatur di `RINCI` (`tools/pahat-hero.js`), sekitar 18 sampai 27 ribu segitiga untuk yang dekat dan 4 sampai 7 ribu untuk yang jauh. Bibir, mata, dan alis adalah tempelan (`tempel`), bukan pahatan, supaya batasnya rapi. Bahan kain ditentukan tiap petak supaya pinggirannya tegas.
- Lipatan kain dibuat di shader (`BADAN_F`), bukan di jala. Lembaran jubah dan rok ditandai `vT` nol: tanpa lipatan tambahan dan hampir tanpa cahaya tepi, supaya kain hitam tidak jadi abu-abu.
- Garis tepi hanya untuk lawan (merah) dan kawan (biru), bukan hero sendiri.
- **Kamera menyusul badan dengan pegas** (`menyusul()` di `js/panggung.js`). Tertinggal ke belakang boleh jauh, ke samping dan ke atas hanya beberapa senti, karena geseran itu menggeser bidikan. Usapan jari diratakan sekitar satu bingkai di `baca()` (`js/kontrol.js`).
- Penghalus tepi hanya bisa dipilih waktu halaman dibuka (`Grafis.haluskan`). Di Sedang hanya untuk HP: di laptop biayanya sekitar 3 ms tiap bingkai.
- Efek di dekat kamera sengaja memudar supaya layar tidak putih semua.
- Ledakan **tidak boleh berupa cincin yang membesar**: pakai distorsi, percikan, dan serpihan. Lingkaran diam sebagai tanda bahaya boleh.

## Keputusan pemilik
- Kendali sentuh nomor satu, FPS di atas gambar, sasaran utama Android menengah.
- Sepuluh hero harus beda cara main, bukan ganti warna. Tiap jurus terbaca dan ada penangkalnya.
- Tanpa cari lawan acak, peringkat global, turnamen, atau tantangan harian.
- Harus ramai dan terasa besar: jeda jurus pendek (3 sampai 10 detik), serangan biasa berguna dari dekat dan jauh, efek tebal, gerak lentur (masukan pemilik sesudah versi pertama: kaku, jeda lama, jurus tipis). Waktu geser tetap menentukan.
- Masukan kedua: serangan biasa harus beragam dan memunculkan jurus kombo, seluruh badan ikut bergerak, tiap jurus punya geraknya sendiri, efek lebih kacau. Ini game terberat di situs: Helio G99 harus lancar di Sedang, di bawahnya Kentang. Arenanya sudah disukai, jangan diubah.
- Masukan ketiga: lari dulu terasa seperti pin boling karena kaki terkunci sewaktu menyerang, jadi kaki harus selalu melangkah ke arah joystick. Tombol serang seperti analog yang bisa digeser ke kepala, luka beda tiap bagian badan, bantuan bidik sekitar 75% dan harus bisa lepas.
- Masukan keempat (dengan rekaman contoh): joystick memutar badan, bukan memaksa badan menghadap bidikan. Jangan dikembalikan ke lari menyamping terus-menerus.
- Masukan kelima: miring badan waktu berbelok harus kecil (paling banyak sekitar 10 derajat, dibatasi di `js/tubuh.js`) dan pinggul ikut bergeser, karena miring besar membuat pinggang tampak patah. Bantuan bidik naik ke 85%. Bidikan (`#bidikan`) membesar tiap kali serangan kena, lebih besar lagi di kepala.
- Masukan keenam: hero dulu terlihat kotak-kotak dan geraknya kurang halus. Muka, bahan, cahaya, dan kamera dibuat ulang tanpa menambah beban kartu grafis; jangan kembali ke garis hitam tebal atau corak kain kotak.

## Mengetes
- `node tools/uji.js [n] [arena, -1 semua] [level]`: keseimbangan hero dan kejadian aneh (macet, keluar arena).
- Online: dua browser dengan jeda sekitar 150 ms dan sebagian paket hilang. Cek skor akhir sama di kedua layar, putus-balik, dan pembuat room pergi.
- Layar terkecil yang harus muat: 568 x 320.
