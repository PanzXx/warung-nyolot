# Adidaya: panduan untuk AI

Arena hero super 3D untuk 2 sampai 4 pemain, sudut pandang dari belakang badan. Bebas (sendiri-sendiri) atau tim 2 lawan 2, lawan bot atau teman. Sepuluh hero, tiga arena. Mesin gambarnya WebGL2 tulisan sendiri, tanpa pustaka 3D. **Hero, nama, dan rupanya asli; jangan meniru atau menyebut tokoh merek lain.**

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka umum (laju, lompat, darah, jeda geser, target, lama tanding), fisika badan, terbang, tali | `js/aturan.js` (`K`) |
| Hero: darah, pasif, jurus, luka, jeda, kapan bot memakainya | `js/hero.js` (`D.{id}.S[0..4]` = serangan, tiga jurus, pamungkas) |
| Luka, peluru, zona, ledakan, efek kuncian, siapa mengenai siapa | `js/laga.js` |
| Denah tiga arena dan suasananya | `js/peta.js`, lalu `node tools/panggang.js` untuk menghitung ulang cahayanya |
| Cara pikir dan level bot | `js/bot.js` (`LV`) |
| Peti pasokan dan hujan batu | `js/paket.js` (jadwal dari `seed`), lukanya di `hujanan()` dalam `js/main.js` |
| Rupa dan gerak tokoh | `js/tubuh.js`: `JURUS` = pose per saat, `GAYA[hero][jurus]` = pose yang dipakai; lalu `tools/potret.js` untuk potret menu |
| Efek jurus | `js/kilau.js` (`AKSI` = saat jurus keluar, `PEL` = peluru, `ZON` = zona, `FX` = kejadian) |
| Kamera, urutan gambar, tingkat grafis | `js/panggung.js`, `js/grafis.js`; shader di `js/gl.js` |
| Joystick, tombol, bidikan, papan ketik | `js/kontrol.js` |
| HUD, papan skor, pengumuman, latihan | `js/hud.js` |
| Menu, pilih hero, room, setelan, hasil | `js/menu.js`, `index.html`, `style.css` |
| Jalannya pertandingan, menyamakan gerak, skor | `js/main.js` |
| Sambungan dan paket | `js/net.js` |
| Kalimat ejekan, chat, saran | `js/kata.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `aturan`, `peta`, `hero`, `laga`, `bot`, `susun`, `tubuh`, dan `paket` murni hitungan dan bisa dijalankan di Node (`tools/muat.js`). **Mengubah angka hero = jalankan `node tools/uji.js 3`** (duel semua pasangan, sekitar setengah menit). Duel satu lawan satu, bebas berempat, dan tim memberi urutan hero yang berbeda, jadi lihat ketiganya sebelum menurunkan seseorang.
- **Yang menyerang menentukan kena atau tidak; yang kena menghitung darah, kematian, dan efek di badannya sendiri.** Pembuat room menjalankan bot dan menentukan akhir pertandingan. Semua lewat pembuat room.
- Skor akhir dikirim bersama pesan usai dan dikunci (`pasSkor`), supaya semua layar menampilkan angka yang sama walau kabar tumbangnya datang belakangan. `M.mauUsai` menunda pesan itu sampai kabar tumbang terakhir terkirim.
- `Net.siapJam` itu getter, bukan fungsi. `Net.live()` hanya berarti di tamu; di pembuat room pakai `Net.ada`.
- Pemain yang putus digantikan bot dan bisa masuk lagi. Kalau pembuat room pergi, tamu melanjutkan lawan bot.
- Tim ditentukan kursi: 1 dan 2 biru, 3 dan 4 merah. Kursi kosong di mode tim diisi bot.
- Jurus dengan `mode`: `tahan` (selama ditekan), `isi` (makin lama makin kuat), `bidik` (tahan untuk memilih tempat, geser ke "Batal" untuk urung). Tanpa `mode` = langsung keluar.
- Kelas CSS `.penuh` = pamungkas siap. Panel menu memakai `.halaman`.
- Di HP gamenya ada di dalam iframe `datar.js`, jadi alat uji harus masuk ke bingkai itu.
- Empat tingkat grafis: Kentang, Rendah, Sedang, Tinggi, ditambah Otomatis yang menurunkan resolusi kalau tersendat. Setelannya di `adidaya-setelan` dan tetap milik perangkat.
- Serangan biasa bercabang: `pilih()` menentukan nomor gerakannya (dekat = pukul, jauh = lempar), `N[nomor]` menimpa jeda dan waktunya. Baca waktunya lewat `Hero.waktu(h, k, n)`, bukan langsung dari `S[k]`.
- Pose: waktu 0 sampai 1 = ancang-ancang sampai kena, di atas 1 = detik sesudah kena. Jangan membuat jurus dengan dua pose saja, hasilnya kaku.
- Bentuk efek (`Kilau.bentuk`) digambar berkelompok oleh `bentukan()` di `js/panggung.js`. Jangan digambar satu per satu, FPS langsung turun.
- Ledakan **tidak boleh berupa cincin yang membesar**: pakai distorsi, percikan, dan serpihan. Lingkaran diam sebagai tanda bahaya boleh.

## Keputusan pemilik
- Kendali sentuh nomor satu, FPS di atas gambar, sasaran utama Android menengah.
- Sepuluh hero harus beda cara main, bukan ganti warna. Tiap jurus terbaca dan ada penangkalnya.
- Tanpa cari lawan acak, peringkat global, turnamen, atau tantangan harian.
- Harus ramai dan terasa besar: jeda jurus pendek (3 sampai 10 detik), serangan biasa berguna dari dekat dan jauh, efek tebal, gerak lentur (masukan pemilik sesudah versi pertama: kaku, jeda lama, jurus tipis). Waktu geser tetap menentukan.

## Mengetes
- `node tools/uji.js [n] [arena, -1 semua] [level]`: keseimbangan hero dan kejadian aneh (macet, keluar arena).
- Online: dua browser dengan jeda sekitar 150 ms dan sebagian paket hilang. Cek skor akhir sama di kedua layar, putus-balik, dan pembuat room pergi.
- Layar terkecil yang harus muat: 568 x 320.
