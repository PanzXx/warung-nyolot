# Kabel Nyolot: panduan untuk AI

Duel 1 lawan 1 waktu nyata dilihat dari atas, terinspirasi cara main Fanny di Mobile Legends: tembak kabel ke benda, ketarik, terbang, lalu pedang memutar sendiri waktu nabrak musuh. Duluan 5 tebasan, menang. Tokoh, nama, dan gambarnya buatan sendiri; **jangan memakai nama, gambar, atau suara milik Moonton**, karena situsnya publik.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Laju kabel, luka, cooldown, jangkauan, peta, jadwal angkot dan mati lampu | `js/aturan.js` (semua angka di `K`, tiga arena di `PETA`) |
| Level dan cara pikir bot | `js/bot.js` (`LV`) |
| Tombol, joystick, mouse, papan ketik | `js/kontrol.js` |
| Serangan, kematian, HUD, menyamakan gerak lawan | `js/main.js` |
| Sambungan, paket gerak, ping | `js/net.js` |
| Menu, room, chat, hasil | `js/menu.js`, `index.html`, `style.css` |
| Kalimat ejekan, chat, langkah latihan | `js/kata.js` |
| Gambar arena dan benda | `js/lukis.js` (suasana tiap arena di `TEMA`, tanahnya di `tanahGang` / `tanahStasiun` / `tanahSawah`; dilukis ulang waktu pindah arena, sekitar 0,2 detik) |
| Gambar dan gerak tokoh | `js/tokoh.js` |
| Kamera, cahaya, percikan, urutan gambar | `js/panggung.js`; shader di `js/gl.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `aturan.js` dan `bot.js` murni, bisa dijalankan di Node. **Ubah angka = jalankan ribuan detik simulasi bot dulu**, cepat dan jujur.
- Ada tiga arena seukuran (3200 x 1500): Gang Malam (angkot), Stasiun Tua (kereta), Sawah Sore (kebo). Tiap arena ditulis separuh, separuhnya hasil putaran 180 derajat supaya adil. Jalan di tengah (y 660 sampai 840) harus kosong.
- `Aturan.pakai(i)` mengganti isi `BENDA`, `TEH`, dan `ANGKOT` di tempat. Pindah arena selalu lewat `Panggung.peta(i)` supaya gambarnya ikut. Kalau ukuran arena berubah, ganti juga angka `3200.,1500.` di `js/gl.js`.
- Yang lewat di jalan tetap bernama `angkot` di kode dan paket; bunyi, kalimat, dan lukanya mengikuti `ANGKOT.jenis`.
- `save.peta` = pilihan terakhir, -1 = acak. Online: pembuat room yang memilih, dikirim di pesan `start` (`peta`). Gambar pilihannya di `gambar/peta-*.webp`.
- **Kabel pertama sengaja pelan** (`tarik`, `hentak`, `cepat` = urutan kabel ke-1, 2, 3) supaya jempol sempat membidik kabel kedua: jarak 440 harus ditempuh sedikit di atas 1 detik.
- Angkot dan mati lampu dihitung dari jam pertandingan dan `seed`, tidak dikirim. Jam tamu mengikuti jam pembuat room (`Net.jamLawan`).
- **Jumlah kabel tanpa batas selama terbang.** Kabel yang sudah dilewati, sampai, atau berlawanan arah dengan kabel baru jadi `kendur` (tidak menarik, digambar tipis); semuanya hilang waktu mendarat (kejadian `darat`: tidak ada kabel yang menarik dan laju di bawah `K.terbang`, atau tertahan benda selama `K.macet`). Pakai `Aturan.menarik(k)`, jangan `k.kait`, untuk menanyakan kabel yang masih menarik.
- **Tarikan selalu garis lurus, tidak pernah mengayun.** Yang menarik (`k.tarik`) paling banyak dua kabel terbaru: satu kabel = lurus ke kaitnya, dua kabel = lurus ke titik tengah keduanya, lalu lepas dan meluncur terus. Waktu garisnya ganti (`h.garis`), lajunya langsung dibelokkan. Kabel lama yang masih di depan menunggu giliran. Dua kabel yang searah laju memunculkan "STRAIGHT!" dan bonus laju.
- Gesekan hanya sekali tiap kabel (`izin`), jadi menyambung kabel = menggesek lagi.
- Presisi shader harus `highp`; `mediump` membuat gambar pecah di HP.

## Online
- PeerJS hanya mempertemukan. Jalur `pesan` (pasti sampai): luka, mati, teh, chat. Jalur `gerak` (`negotiated`, id 40, tanpa kirim ulang): paket 26 sampai 154 bait (paling banyak 16 kabel terbaru yang dikirim), 60 kali per detik.
- Pemain sendiri bergerak saat itu juga. Lawan dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan.
- **Yang menyerang yang menentukan kena, yang kena yang menentukan darah dan kematiannya**, pembuat room yang menentukan pemenang (`habis`).
- Luka yang belum diakui lawan disimpan di `M.tunda` supaya darahnya tidak naik turun.
- Relay PeerJS sudah tidak ada. Kalau kedua jaringan tidak bisa saling tembus, memang tidak tersambung; pesannya menyuruh ganti jaringan.
- Halaman yang dimuat ulang memulai nomor paket dari awal, karena itu `hello` mengosongkan `M.urut`.
- Kalau fisika atau isi paket berubah, naikkan `PREFIX` di `js/net.js` (sekarang v4) supaya versi lama tidak bertemu versi baru.

## Keputusan pemilik
- Kabel pertama tidak boleh sudah sampai tembok sebelum kabel kedua sempat dikeluarkan (keluhan pemilik). Arena dilebarkan dan dibuat tiga atas permintaannya.
- Laju tarikan sudah disetel pemilik (dipelankan dua kali, lalu dinaikkan 10%); jangan diubah tanpa diminta. Jangan ada ayunan seperti bandul jam.
- Kabel tidak dibatasi dua; hilangnya waktu menyentuh tanah.
- Tanpa mana, kabel tanpa cooldown. Putar 3,5 detik, ulti 14 detik.
- Grafiknya harus paling HD dan beda dari game lain. Delay harus serendah mungkin dan angkanya kelihatan.
- Ejekan memakai panggung `Ejek`: besar waktu aku tumbang (selama 3 detik menunggu bangun), kecil waktu aku yang menebas supaya bisa terus main.

## Mengetes
Buka dua jendela di `localhost`. `Net.uji.jeda = 40; Net.uji.goyang = 15; Net.uji.hilang = .05` = delay dan paket hilang buatan (hanya jalan di localhost). Cek di 568x320, 844x390, dan laptop.
