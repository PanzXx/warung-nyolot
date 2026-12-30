# Kelebat: panduan untuk AI

Duel 1 lawan 1 waktu nyata dilihat dari atas, terinspirasi cara main hero contoh di Mobile Legends: tembak kabel ke benda, ketarik, terbang, lalu pedang memutar sendiri waktu nabrak musuh. Duluan 5 tebasan, menang. Tokoh, nama, dan gambarnya buatan sendiri; **jangan memakai nama, gambar, atau suara milik Moonton**, karena situsnya publik.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Laju kabel, luka, cooldown, jangkauan, peta, jadwal angkot dan mati lampu | `js/aturan.js` (semua angka di `K`, empat arena di `PETA`) |
| Level dan cara pikir bot | `js/bot.js` (`LV`; `rute` = cari jalan, hanya di arena luas) |
| Tombol, joystick, mouse, papan ketik | `js/kontrol.js` |
| Serangan, kematian, HUD, menyamakan gerak lawan | `js/main.js` |
| Sambungan, paket gerak, ping | `js/net.js` |
| Menu, room, chat, hasil | `js/menu.js`, `index.html`, `style.css` |
| Kalimat ejekan, chat, langkah latihan | `js/kata.js` |
| Gambar arena dan benda | `js/lukis.js` (suasana tiap arena di `TEMA`, tanahnya di `tanahGang` / `tanahStasiun` / `tanahSawah`; dilukis ulang waktu pindah arena, sekitar 0,2 detik) |
| Tanah, batu, menara, sungai, dan peta kecil Alas Subuh | `js/alas.js`; shader tanahnya `ALASB` (dibakar) dan `ALAS` (ditempel, plus air) di `js/gl.js` |
| Kostum, pedang, kabel, efek, dan syarat bukanya | `js/gaya.js` |
| Gambar dan gerak tokoh | `js/tokoh.js` (`dandan(id, gaya)` = tokoh yang sudah berkostum) |
| Kamera, cahaya, percikan, kabel, tebasan (`jurus`), sayatan waktu kena (`belah`), urutan gambar | `js/panggung.js`; shader di `js/gl.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `aturan.js` dan `bot.js` murni, bisa dijalankan di Node. **Ubah angka = jalankan ribuan detik simulasi bot dulu**, cepat dan jujur.
- Tiga arena kecil (3200 x 1500): Gang Malam (angkot), Stasiun Tua (kereta), Sawah Sore (kebo). Jalan di tengahnya (y 660 sampai 840) harus kosong. Satu arena luas (4680 x 4680): Alas Subuh (odong-odong). Denahnya ditulis dalam ukuran asli 7200, lalu `susut(.65, .7, …)` di `aturan.js` mengecilkan semuanya (angka pertama letak, kedua tebal batu): **mau lebih besar atau kecil, ubah dua angka itu saja**. Angka letak di `alas.js` juga ukuran 7200, dikali `KS`. Tiap arena ditulis separuh, separuhnya hasil putaran 180 derajat supaya adil.
- **Alas Subuh** bertata letak tiga jalur ala MOBA (permintaan pemilik), gambarnya buatan sendiri: markas di kiri bawah dan kanan atas, tiga jalur, sungai menyilang, 9 menara dan 1 inti tiap sisi, hutan berisi tebing dan semak. Menara dan inti hanya tempat kabel menancap, tidak menembak. Tebingnya kapsul (`x, y, x2, y2, r`), dibuat `rangkai()`.
- Ukuran arena berubah-ubah: pakai `Aturan.L` dan `Aturan.T` (atau `L`, `T` yang disegarkan di `Panggung.siapkan`), jangan menulis 3200 atau 1500. Di shader ukurannya `layar.zw`. `luas` = arena besar: ada peta kecil, kabut pengganti mati lampu, dan hanya benda di sekitar layar yang digambar.
- Jangkauan (`K.kabel`), laju kabel, bantuan bidik, dan laju terbang (`K.tarik`) ikut arena: Alas Subuh punya angkanya sendiri di `PETA` (1100, kameranya sedikit lebih jauh lewat `jauh`). Dengan angka itu 9.000 tembakan acak 98% kena, rata-rata berjarak 500. Kalau skalanya diubah, ukur lagi.
- `Aturan.pakai(i)` mengganti isi `BENDA`, `TEH`, dan `ANGKOT` di tempat. Pindah arena selalu lewat `Panggung.peta(i)` supaya gambarnya ikut.
- Yang lewat di jalan tetap bernama `angkot` di kode dan paket; bunyi, kalimat, dan lukanya mengikuti `ANGKOT.jenis`.
- **Gaya hanya beda rupa, kuatnya sama.** `save.gaya` = `{ kostum, pedang, kabel, efek }`, dikirim di `hello`, selalu disaring `Gaya.sah`. Terbukanya dihitung dari `save.stat`, jadi tidak ada daftar milik yang disimpan. Gaya baru: satu baris di `Gaya.DAFTAR` dan gambarnya; kalau atlas penuh, gamenya melempar error waktu arena dilukis, jadi coba keempat arena.
- `save.peta` = pilihan terakhir, -1 = acak. Online: pembuat room yang memilih, dikirim di pesan `start` (`peta`). Gambar pilihannya di `gambar/peta-*.webp`.
- **Mekanisme kabelnya hasil mengukur dua rekaman contoh milik pemilik, bingkai demi bingkai. Jangan diganti dengan kira-kira.** S = laju satu kabel (`K.tarik`, 500; di Alas Subuh 600). Satu kabel: 1x, tetap sejak menancap sampai kaitnya, tanpa percepatan. Dua kabel terbaru: garis tengah sudut keduanya (bukan titik tengah kaitnya), laju menurut sudutnya (`SUDUT`: sampai 100 derajat 2x, 125 = 1,7x, 140 = 1,3x, 150 = 0,9x, 160 ke atas 0,78x), jauhnya (jarak 1 + jarak 2) x cos(setengah sudut) x 1,15. Jaraknya habis = berhenti saat itu juga dan ujung kabel ditarik balik. Jalan kaki 262, sekitar 0,52 S (aslinya 0,4; pemilik minta dicepatkan 5%). Rekaman ketiga pemilik diukur lagi dan tidak menemukan mekanisme baru: jangan diutak-atik lagi tanpa bukti.
- Angkot dan mati lampu dihitung dari jam pertandingan dan `seed`, tidak dikirim. Jam tamu mengikuti jam pembuat room (`Net.jamLawan`).
- **Jumlah kabel tanpa batas selama terbang.** Kabel baru selalu dipasangkan dengan kabel yang terakhir menancap, walau kaitnya sudah di belakang: itu yang membuat kabel ketiga sering jadi rem dan kabel keempat melesat lagi. Yang lebih lama jadi `kendur` (tidak menarik, tetap digambar). Semuanya hilang waktu mendarat (kejadian `darat`). Pakai `Aturan.menarik(k)`, jangan `k.kait`, untuk menanyakan kabel yang masih menarik.
- **Arah, laju, dan jarak dikunci waktu kabel menancap (`h.arah`, `h.deras`, `h.sisa`) dan tidak berubah sederajat pun sampai kabel berikutnya menancap** (keluhan pemilik: masih mengayun). Diukur, bukan dikira: di antara dua kabel perubahannya harus 0 derajat, kecuali badannya menyenggol benda atau dibonceng `angkot`. `h.sisa > 0` = sedang ditarik; joystick tidak membelokkan selama itu.
- Pasangan kabel yang lajunya di atas 1,5x memunculkan kejadian `dobel`; sudutnya di bawah `K.lurus` (45 derajat) memunculkan "STRAIGHT!" (`lurus`). Tidak ada bonus laju lain.
- Di `kontrol.js` tiap jari punya bidikan sendiri (`jari`), letak lepasnya ikut dibaca, sentuhan di dekat tombol dihitung menekan tombol, dan `pointercancel` tetap menembak. Mouse memakai `mousedown`, karena `pointerdown` tidak datang untuk tombol kedua.
- **Geser map seperti MOBA** (permintaan pemilik): sentuhan di arena yang bergeser lebih dari `GESER` titik, atau peta kecil yang dipegang, mengisi `Kontrol.intip`, dan `Panggung.kamera` mengikutinya sampai jarinya dilepas. Begitu dilepas, kamera sudah kembali di tokohnya dalam `BALIK` (0,26 detik) sejauh apa pun geserannya; pemilik minta paling lama 0,5 detik. Di laptop: tahan klik tengah atau klik peta kecil. Ketukan, geseran kilat yang pendek, dan semua geseran di sekitar tombol kabel tetap mengeluarkan kabel. Bisa juga waktu tumbang.
- Gesekan hanya sekali tiap kabel (`izin`), jadi menyambung kabel = menggesek lagi. Tiap gesekan menambah darah penggesek 15% dari lukanya (`K.hisap`, `Aturan.hisapan`); darahnya ditambah di perangkat penggesek sendiri dan sampai ke lawan lewat paket gerak.
- Suara kabel menancap ada lima (`kait` sampai `kait5`), diacak tanpa pernah sama dua kali berturut-turut, dan harus cocok untuk kabel keberapa pun (permintaan pemilik): panjang, keras, dan awalnya sama, jadi nadanya tidak lagi naik menurut jumlah kabel. Bunyinya pengait menggigit batu: pendek, berat, kering. **Jangan memakai dengung logam (`logam`)**, pemilik menyebutnya seperti kaleng dipukul.
- **Kedua sisi tiap menara harus bisa dilewati**: celah ke batu terdekat paling sedikit 140 di tiap sisi (badan 68). Batu yang menjorok ke jalur tengah pernah dimundurkan karena keluhan pemilik.
- **Harus kuat di HP kentang** (permintaan pemilik). `Panggung.tingkat`: 2 = HD, 1 = hemat, 0 = ringan (shader `TANAH0`, `AKHIR0`, tekstur separuh, percikan dikurangi, layar 0,9 lalu 0,68). Otomatis menebak dari kartu grafis dan memori, turun sendiri kalau tersendat, dan mengingatnya dua hari di `kabel-nyolot-tingkat2`. Shader atau efek baru harus dicek di ketiga tingkat.
- **Tanah Alas Subuh dibakar ke petak** (`petak()` di `js/gl.js`): shader tanah yang mahal hanya jalan sekali untuk tiap petak 256 titik yang baru masuk layar, lalu tiap bingkai tinggal ditempel. Yang bergerak (air) dan cahaya tetap dihitung tiap bingkai. Apa pun yang mengubah `tanah`, `basah`, atau `pantul` harus lewat `Gl.pasang`, karena itu yang membatalkan petaknya.
- Layar 120 Hz dibatasi 60 bingkai per detik supaya hemat baterai (`irama` di `js/main.js`, setelan FPS, disimpan di `kabel-nyolot-fps`, milik perangkat). Layar 60 dan 90 Hz tidak dibatasi.
- Penyangga titik dipakai bergilir delapan buah. Jangan kembali ke satu penyangga yang ditulis berkali-kali tiap bingkai, itu berat di Mali.
- Yang dulu membuat berat dan jangan diulang: `isVertexArray`/`getParameter` tiap bingkai, membaca `clientWidth` sesudah HUD berubah, dan memuat PeerJS di awal. PeerJS sekarang dimuat `Net.siapkan()` waktu menu Lawan teman dibuka.
- Presisi shader harus `highp`; `mediump` membuat gambar pecah di HP.

## Online
- PeerJS hanya mempertemukan. Jalur `pesan` (pasti sampai): luka, mati, teh, chat. Jalur `gerak` (`negotiated`, id 40, tanpa kirim ulang; letak dikali 4, benda yang dikait satu bait, jadi paling banyak 252 benda tiap arena): paket 28 sampai 156 bait (paling banyak 16 kabel terbaru yang dikirim), 60 kali per detik.
- Pemain sendiri bergerak saat itu juga. Lawan dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan. Karena lajunya tetap dan sisa jaraknya ikut dikirim, tebakannya hampir selalu tepat (selisih tengah 0 titik).
- **Yang menyerang yang menentukan kena, yang kena yang menentukan darah dan kematiannya**, pembuat room yang menentukan pemenang (`habis`).
- Luka yang belum diakui lawan disimpan di `M.tunda` supaya darahnya tidak naik turun.
- Server STUN dan perantara (TURN) ada di `../relay.js`, dipakai semua game PeerJS. Browser mencoba jalan langsung dulu, perantara hanya kalau gagal. Jatahnya 500 MB per bulan (Metered, tanpa tagihan); kalau habis, kembali hanya jalan langsung dan pesan gagalnya menyuruh ganti jaringan. Mengetes tanpa jalan langsung: `?relay=1` di localhost. Mabar tanpa internet (scan QR) ada di `../lokal.js`.
- Halaman yang dimuat ulang memulai nomor paket dari awal, karena itu `hello` mengosongkan `M.urut`.
- Kalau fisika atau isi paket berubah, naikkan `PREFIX` di `js/net.js` (sekarang v15) supaya versi lama tidak bertemu versi baru.

## Keputusan pemilik
- Kabel pertama tidak boleh sudah sampai tembok sebelum kabel kedua sempat dikeluarkan (keluhan pemilik). Arena dilebarkan dan dibuat tiga atas permintaannya.
- Cara terbangnya harus semirip mungkin dengan rekaman contoh dari pemilik. `K.tarik` dipilih supaya waktu tempuh satu kabel sama dengan setelan pemilik sebelumnya (jarak 440 sekitar 1 detik dari ditekan); jangan diubah tanpa diminta. Jangan ada ayunan seperti bandul jam.
- Satu arena harus bertata letak tiga jalur; rupanya boleh beda. Ukurannya sengaja jauh lebih kecil dari aslinya (keluhan pemilik: 1 lawan 1 di arena 7200 terlalu besar dan kabel sering tidak sampai; 3960 ternyata terlalu sempit, jadi sekarang 4680). Ada pilihan kostum, pedang, kabel, dan efek tebasan.
- Kabel tidak dibatasi dua; hilangnya waktu mendarat.
- **Nabrak tembok = semua kabel yang menancap lepas dan langsung turun**, berapa pun jumlah kabelnya (`K.jatuh`). Menyerempet miring sekali tetap terbang.
- **Setiap tekanan atau geseran kabel harus mengeluarkan kabel**, secepat apa pun, tanpa cooldown. `K.jeda` bukan penolak: kabel yang lebih rapat dari itu tetap keluar dan menarik, hanya tidak menambah laju atau gesekan (`k.hitung`). Yang ditekan selama ulti disimpan di `M.antre`.
- Tanpa mana, kabel tanpa cooldown. Putar 3,5 detik, ulti 14 detik.
- Grafiknya harus paling HD dan beda dari game lain. Delay harus serendah mungkin dan angkanya kelihatan.
- Ejekan memakai kapsul kecil `Ejek` di atas layar.

## Mengetes
Buka dua jendela di `localhost`. `Net.uji.jeda = 40; Net.uji.goyang = 15; Net.uji.hilang = .05` = delay dan paket hilang buatan (hanya jalan di localhost). Cek di 568x320, 844x390, dan laptop.
