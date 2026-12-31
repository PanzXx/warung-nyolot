# Jurus Pamungkas: panduan untuk AI

Duel stickman 1 lawan 1 dari samping, lawan bot atau teman (PeerJS). Tujuh belas hero, tiap hero punya rantai serangan, tiga jurus (biasa dan kuat), ulti dengan dunianya sendiri, dan adegan penutup. WebGL2 tulisan sendiri. **Hero, nama, dan adegannya asli; jangan meniru atau menyebut tokoh, game, atau merek lain.**

Nama hero diganti Desember 2026 (`nama` di `js/jurus.js`): dp Kairo, kt Zenji, tb Varen, kp Gorran, tj Vexa, sb Corvin, lm Nerio, gb Magnus (botak, permintaan pemilik), gr Orion, ng Valdrik, kb Zayn, md Kaelan, jr Lucien, sk Alaric, hk Axel, vp Marlo, pj Bruno. Komentar di kode masih memakai nama lama; pegang `id`-nya.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka serangan, jurus, peluru, pasif, nama hero | `js/jurus.js` (`j(...)` = satu gerakan, `peluru(...)`, daftar hero di `W`) |
| Aturan bertarung: kena, tangkis, kombo, racun, virus, jam bidak, kapan sinematik jalan | `js/tarung.js` (angka umum di `K`) |
| Bot | `js/bot.js`, `js/otak.js` |
| Rupa, pose, jurus, dan ulti satu hero | `js/hero-{id}.js`; alat bersama (bidak, asap, jendela, tulisan piksel) di `js/alat-hero.js` |
| Kaki yang bergantian dan tendangan di kombo | `js/kaki.js` (`TENDANG`) |
| Potongan adegan sesudah kombo, layar hitam-merah-putih, rontgen | `js/sinema.js` (`POTONG`, `PALET`) |
| Adegan penutup waktu menang | `js/tamat.js` (`ADEGAN`) |
| Badan 3D Bruno (muka, otot, sarung, celana) | `tools/pahat-petinju.js`, jalankan dengan `node`, lalu naikkan `VB` di `js/petinju.js` |
| Rangka 3D, bahan, cahaya, dan ekspresi Bruno | `js/petinju.js` (`rangka`, `MUKA`, shader `tiga`) |
| Dunia ulti dan cara dunianya menutup | `js/gl.js` (`dunia1` dan seterusnya, `tutup`), didaftarkan di `js/gambar.js` |
| Kamera, kejadian, darah | `js/panggung.js` (`ON`), `js/efek.js` |
| Tombol, HUD, ikon jurus | `js/hud.js`, `js/tombol.js`, simbol `i-…` dan `h-{id}` di `index.html` |
| Kalimat hero | `js/sahut.js` |
| Online | `js/net.js`, `js/online.js`, `js/gulung.js` (menebak lalu menggulung balik) |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- `jurus.js`, `tarung.js`, `bot.js`, dan `gulung.js` murni hitungan dan harus sama persis di dua HP: tanpa `Math.random`, tanpa jam, dan keadaan petarung hanya berisi angka. Keadaan baru ditambahkan di pembuat petarung, supaya ikut disalin dan ikut sidik jarinya.
- Aturan bertarung berubah = naikkan `PREFIX` di `js/net.js`, supaya versi lama tidak bertemu versi baru.
- Hero baru: `jurus.js` (gerakan, peluru, `W`), `hero-{id}.js`, `sahut.js`, `sinema.js`, `kaki.js`, `tamat.js`, `WARNA` di `efek.js` dan `hud.js`, ikon `h-{id}`, dan dunia ultinya. Semua gerakannya harus punya pose.
- **Alaric** tidak memakai bola: tiap jurus terisi menurut jamnya (`jam`, `ct`), cincin di tombolnya menunjukkan sisa waktunya. Hero lain mengisi bola lewat pukulan.
- **Axel** menanam virus tiap pukulan; penuh = kiri dan kanan lawan tertukar (`rv`). **Marlo** meracuni (`rc`) lewat asap yang tinggal di arena.
- **Bruno** satu-satunya hero 3D. Posenya tetap pose 2D biasa; `js/petinju.js` memberinya kedalaman, menggambarnya ke kotak kecil sendiri, lalu menempelkannya di urutan badan (`fx.urut`). Selama jalanya belum termuat, atau waktu adegan penutup membengkokkan badan (`V.saring`), yang tampil badan 2D-nya. Tiap pukulannya mengisi `rk` di badan lawan; penuh dan kena pukulan berat = tulang patah, sempoyongan `K.PATAH` langkah.
- Sinematik (`sinema()` di `tarung.js`) ikut hitungan, jadi sama di dua layar: yang penuh paling cepat 15 detik sekali, yang singkat 4 detik. Kombo dilepas paksa sesudah 24 pukulan.
- Daftar kejadian: `S.ev`, ditangani `ON` di `panggung.js`, lalu diteruskan ke `hud`.

## Keputusan pemilik
- Bruno sengaja paling kuat (menang sekitar 70% lawan bot sekelas), banyak stun, dan ultinya meretakkan semua tulang. Jangan diturunkan sampai setara hero lain, tapi lawannya harus tetap punya jalan keluar. Murni tinju, tanpa tendangan. Mukanya gaya game, bukan foto.
- Tiap hero harus beda cara main, bukan ganti warna. Kontrol dan tombolnya boleh beda untuk hero tertentu.
- **Dua kaki harus ikut bertarung** di semua hero. Zayn = kombo cepat tangan dan kaki, bukan kaki saja.
- Kombo yang berhasil diberi potongan adegan sinematik. Hitam-merah-putih hanya untuk adegan tertentu, tidak semuanya.
- Tanpa pita atau tulisan besar melintang di tengah pertandingan. Ledakan tidak boleh berupa cincin yang membesar.

## Mengetes
- `node tools/uji.js bot 480 1000`: keseimbangan hero (angka kedua = seed, jalankan beberapa sekaligus). Bagian lain: `sama`, `acak`, `tembok`, `ulti`, `mati`. Selisih sampai 5% antar percobaan itu wajar.
- `node tools/uji-online.js`: dua layar dengan jaringan jelek harus tetap sama.
