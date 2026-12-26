# Kabel Nyolot: panduan untuk AI

Duel 1 lawan 1 waktu nyata dilihat dari atas, terinspirasi cara main Fanny di Mobile Legends: tembak kabel ke benda, ketarik, terbang, lalu pedang memutar sendiri waktu nabrak musuh. Duluan 5 tebasan, menang. Tokoh, nama, dan gambarnya buatan sendiri; **jangan memakai nama, gambar, atau suara milik Moonton**, karena situsnya publik.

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
| Tanah, batu, menara, sungai, dan peta kecil Alas Subuh | `js/alas.js`; shader tanahnya `ALAS` di `js/gl.js` |
| Kostum, pedang, kabel, efek, dan syarat bukanya | `js/gaya.js` |
| Gambar dan gerak tokoh | `js/tokoh.js` (`dandan(id, gaya)` = tokoh yang sudah berkostum) |
| Kamera, cahaya, percikan, kabel, tebasan (`jurus`), sayatan waktu kena (`belah`), urutan gambar | `js/panggung.js`; shader di `js/gl.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `aturan.js` dan `bot.js` murni, bisa dijalankan di Node. **Ubah angka = jalankan ribuan detik simulasi bot dulu**, cepat dan jujur.
- Tiga arena kecil (3200 x 1500): Gang Malam (angkot), Stasiun Tua (kereta), Sawah Sore (kebo). Jalan di tengahnya (y 660 sampai 840) harus kosong. Satu arena luas (4680 x 4680): Alas Subuh (odong-odong). Denahnya ditulis dalam ukuran asli 7200, lalu `susut(.65, .7, …)` di `aturan.js` mengecilkan semuanya (angka pertama letak, kedua tebal batu): **mau lebih besar atau kecil, ubah dua angka itu saja**. Angka letak di `alas.js` juga ukuran 7200, dikali `KS`. Tiap arena ditulis separuh, separuhnya hasil putaran 180 derajat supaya adil.
- **Alas Subuh** meniru tata letak Land of Dawn (permintaan pemilik), gambarnya buatan sendiri: markas di kiri bawah dan kanan atas, tiga jalur, sungai menyilang, 9 menara dan 1 inti tiap sisi, hutan berisi tebing dan semak. Menara dan inti hanya tempat kabel menancap, tidak menembak. Tebingnya kapsul (`x, y, x2, y2, r`), dibuat `rangkai()`.
- Ukuran arena berubah-ubah: pakai `Aturan.L` dan `Aturan.T` (atau `L`, `T` yang disegarkan di `Panggung.siapkan`), jangan menulis 3200 atau 1500. Di shader ukurannya `layar.zw`. `luas` = arena besar: ada peta kecil, kabut pengganti mati lampu, dan hanya benda di sekitar layar yang digambar.
- Jangkauan (`K.kabel`), laju kabel, bantuan bidik, dan `K.naik` ikut arena: Alas Subuh punya angkanya sendiri di `PETA` (1100, kameranya sedikit lebih jauh lewat `jauh`). Dengan angka itu 9.000 tembakan acak 98% kena, rata-rata berjarak 500. Kalau skalanya diubah, ukur lagi.
- `Aturan.pakai(i)` mengganti isi `BENDA`, `TEH`, dan `ANGKOT` di tempat. Pindah arena selalu lewat `Panggung.peta(i)` supaya gambarnya ikut.
- Yang lewat di jalan tetap bernama `angkot` di kode dan paket; bunyi, kalimat, dan lukanya mengikuti `ANGKOT.jenis`.
- **Gaya hanya beda rupa, kuatnya sama.** `save.gaya` = `{ kostum, pedang, kabel, efek }`, dikirim di `hello`, selalu disaring `Gaya.sah`. Terbukanya dihitung dari `save.stat`, jadi tidak ada daftar milik yang disimpan. Gaya baru: satu baris di `Gaya.DAFTAR` dan gambarnya; kalau atlas penuh, gamenya melempar error waktu arena dilukis, jadi coba keempat arena.
- `save.peta` = pilihan terakhir, -1 = acak. Online: pembuat room yang memilih, dikirim di pesan `start` (`peta`). Gambar pilihannya di `gambar/peta-*.webp`.
- **Kabel pertama sengaja pelan** (`tarik`, `hentak`, `cepat` = urutan kabel ke-1, 2, 3) supaya jempol sempat membidik kabel kedua: jarak 440 harus ditempuh sedikit di atas 1 detik.
- Angkot dan mati lampu dihitung dari jam pertandingan dan `seed`, tidak dikirim. Jam tamu mengikuti jam pembuat room (`Net.jamLawan`).
- **Jumlah kabel tanpa batas selama terbang.** Kabel yang sudah dilewati, sampai, atau berlawanan arah dengan kabel baru jadi `kendur` (tidak menarik, digambar tipis); semuanya hilang waktu mendarat (kejadian `darat`: tidak ada kabel yang menarik dan laju di bawah `K.terbang`, atau tertahan benda selama `K.macet`). Pakai `Aturan.menarik(k)`, jangan `k.kait`, untuk menanyakan kabel yang masih menarik.
- **Arah terbang dikunci waktu kabel menancap (`h.arah`) dan tidak berubah sederajat pun sampai kabel berikutnya menancap** (keluhan pemilik: masih mengayun; belokan halus yang dulu dibuang). Diukur, bukan dikira: di antara dua kabel perubahannya harus 0 derajat, kecuali badannya menyenggol benda atau kabelnya menancap di `angkot` yang bergerak. Laju terbawa ke kabel berikutnya, naik pelan selama terus ditarik (`naik`), dan lebih tinggi kalau dua kabelnya rapat. Lewat di antara dua kabel = meluncur lepas sejauh jarak datangnya (`h.luncur`), joystick tidak membelokkan selama terbang.
- **Tarikan menuju garis lurus, tidak pernah mengayun.** Yang menarik (`k.tarik`) paling banyak dua kabel terbaru: satu kabel = lurus ke kaitnya, dua kabel = lurus ke titik tengah keduanya, lalu lepas dan meluncur terus. Kabel yang lebih lama langsung kendur, dan kalau salah satu pasangan selesai pasangannya ikut, supaya arahnya tidak pindah sendiri. Dua kabel yang searah laju memunculkan "STRAIGHT!" dan bonus laju.
- Di `kontrol.js` tiap jari punya bidikan sendiri (`jari`), letak lepasnya ikut dibaca, sentuhan di dekat tombol dihitung menekan tombol, dan `pointercancel` tetap menembak. Mouse memakai `mousedown`, karena `pointerdown` tidak datang untuk tombol kedua.
- Gesekan hanya sekali tiap kabel (`izin`), jadi menyambung kabel = menggesek lagi.
- Presisi shader harus `highp`; `mediump` membuat gambar pecah di HP.

## Online
- PeerJS hanya mempertemukan. Jalur `pesan` (pasti sampai): luka, mati, teh, chat. Jalur `gerak` (`negotiated`, id 40, tanpa kirim ulang; letak dikali 4, benda yang dikait satu bait, jadi paling banyak 252 benda tiap arena): paket 26 sampai 154 bait (paling banyak 16 kabel terbaru yang dikirim), 60 kali per detik.
- Pemain sendiri bergerak saat itu juga. Lawan dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan.
- **Yang menyerang yang menentukan kena, yang kena yang menentukan darah dan kematiannya**, pembuat room yang menentukan pemenang (`habis`).
- Luka yang belum diakui lawan disimpan di `M.tunda` supaya darahnya tidak naik turun.
- Relay PeerJS sudah tidak ada. Kalau kedua jaringan tidak bisa saling tembus, memang tidak tersambung; pesannya menyuruh ganti jaringan.
- Halaman yang dimuat ulang memulai nomor paket dari awal, karena itu `hello` mengosongkan `M.urut`.
- Kalau fisika atau isi paket berubah, naikkan `PREFIX` di `js/net.js` (sekarang v13) supaya versi lama tidak bertemu versi baru.

## Keputusan pemilik
- Kabel pertama tidak boleh sudah sampai tembok sebelum kabel kedua sempat dikeluarkan (keluhan pemilik). Arena dilebarkan dan dibuat tiga atas permintaannya.
- Laju tarikan sudah disetel pemilik (dipelankan dua kali, dinaikkan 10%, lalu dipelankan 10%; dipelankan 12% lagi ternyata terlalu lambat dan dikembalikan); jangan diubah tanpa diminta. Jangan ada ayunan seperti bandul jam.
- Satu arena harus bertata letak Land of Dawn; rupanya boleh beda. Ukurannya sengaja jauh lebih kecil dari aslinya (keluhan pemilik: 1 lawan 1 di arena 7200 terlalu besar dan kabel sering tidak sampai; 3960 ternyata terlalu sempit, jadi sekarang 4680). Ada pilihan kostum, pedang, kabel, dan efek tebasan.
- Kabel tidak dibatasi dua; hilangnya waktu menyentuh tanah.
- **Nabrak tembok = semua kabel yang menancap lepas dan langsung turun**, berapa pun jumlah kabelnya (`K.jatuh`). Menyerempet miring sekali tetap terbang.
- **Setiap tekanan atau geseran kabel harus mengeluarkan kabel**, secepat apa pun, tanpa cooldown. `K.jeda` bukan penolak: kabel yang lebih rapat dari itu tetap keluar dan menarik, hanya tidak menambah laju atau gesekan (`k.hitung`). Yang ditekan selama ulti disimpan di `M.antre`.
- Tanpa mana, kabel tanpa cooldown. Putar 3,5 detik, ulti 14 detik.
- Grafiknya harus paling HD dan beda dari game lain. Delay harus serendah mungkin dan angkanya kelihatan.
- Ejekan memakai panggung `Ejek`: besar waktu aku tumbang (selama 3 detik menunggu bangun), kecil waktu aku yang menebas supaya bisa terus main.

## Mengetes
Buka dua jendela di `localhost`. `Net.uji.jeda = 40; Net.uji.goyang = 15; Net.uji.hilang = .05` = delay dan paket hilang buatan (hanya jalan di localhost). Cek di 568x320, 844x390, dan laptop.
