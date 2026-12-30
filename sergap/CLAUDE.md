# Sergap: panduan untuk AI

Tembak-tembakan sudut pandang mata untuk 2 sampai 4 pemain, lawan bot atau teman. Lari, meluncur, tembak kabel ke tembok, dan pakai jurus tokoh. Yang pertama mencapai target menang (10, 30, atau 40 menurut jumlah pemain). Mesin gambarnya WebGL2 tulisan sendiri. **Nama, tokoh, dan arenanya asli; jangan meniru atau menyebut game lain.**

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Darah, laju, meluncur, kabel, tinju, senjata (`S`), isi ulang | `js/aturan.js` |
| Jurus tiap tokoh: jeda, luka, lama, benda yang dilempar, kapan bot memakainya | `js/jurus.js` |
| Rupa, ikon, dan bunyi jurus | `js/ajian.js` |
| Denah enam arena dan suasananya | `js/peta.js`, lalu `node tools/panggang.js [nomor]`, naikkan `VER` di `js/panggung.js`, dan ganti `gambar/{id}.webp` kalau rupanya berubah |
| Cara pikir dan level bot | `js/bot.js` (`LV`) |
| Tayangan ulang tumbang (hanya berdua) | `js/ulang.js` |
| Bentuk senjata, tokoh, tangan, gerak isi ulang | `js/bentuk.js` |
| Skin Phoenix (senjata, sayap, burung, api) | `js/kulit.js` memuat dan menggambar, `KULIT_*` di `js/gl.js` bahannya, `tools/potong-phoenix.js` memotong `tools/lembar-phoenix.png` (butuh ffmpeg). Sesudah memotong ulang, naikkan `VK` di `js/kulit.js` |
| Garis peluru, percikan, urutan gambar | `js/panggung.js`; efek skin di `js/kilau.js`; shader di `js/gl.js` |
| Tombol, bidikan, gyro, papan ketik | `js/kontrol.js`; letak tombol di `style.css` dan `js/tata.js` |
| HUD, angka luka, layar pengaruh jurus | `js/hud.js` |
| Senjata yang boleh dibawa, skin, harga | `js/gaya.js` |
| Menu, gudang, room, setelan | `js/menu.js`, `index.html`, `style.css` |
| Jalannya pertandingan, siapa mengenai siapa | `js/main.js` |
| Sambungan dan paket gerak | `js/net.js` (naikkan `PREFIX` kalau bentuk paketnya berubah) |
| Kalimat | `js/kata.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. `js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Yang gampang terlewat
- **Kartu kill (`#kartu`)**: waktu menghilang cukup lepas kelas `ada`. Kalau kelas skinnya (`sk4`) ikut dilepas, kartunya melar jadi kotak besar selama memudar (pernah jadi bug).
- **Hentakan** ada dua: `rv` di `js/aturan.js` menggeser bidikan sungguhan (ikut memengaruhi keseimbangan), sedangkan pegas `R.en` di `js/main.js` hanya menggerakkan tangan dan kamera, besarnya mengikuti `rv`. Bagian kamera mengikuti setelan guncangan.
- **Skin Phoenix** memakai bentuk 3D dari gambar, hanya dimuat kalau ada yang memakainya. Selama belum termuat (dan untuk serpihan tumbang, `K.polos`) dipakai balok bercorak. Jalanya satu sisi, sisi lain dicerminkan. Di pandangan sendiri sayapnya sengaja hanya mengembang 42% supaya musuh tidak tertutup. Urat baranya menyala terus di semua grafis (pemilik minta nyala aktif), api di larasnya meredup waktu membidik.
- `aturan`, `peta`, `susun`, `jurus`, dan `bot` murni hitungan dan jalan di Node. **Sesudah mengubah angka: `node tools/uji.js aturan`, `bot`, dan `senjata`.**
- Yang menembak menentukan kena; yang kena menghitung darah dan kematiannya sendiri. Pembuat room menjalankan bot dan mengesahkan skor.
- `Aturan.langkah` menulis kejadian ke daftar `J` (`tembak`, `isi`, `satu`, `penuh`, `batal`, `pukul`, `kenaPukul`, `jurus`), lalu `kejadian()` di `js/main.js` yang membunyikan dan menggambarnya.
- **Isi ulang bertanda `satu` (Gledek): pelurunya bertambah satu tiap selongsong masuk**, dan menembak memotongnya begitu ada peluru. Senjata lain: menembak di tengah isi ulang membatalkannya dan sisa pelurunya tetap.
- Garis peluru sendiri memakai `awet` di `Panggung.peluru`, karena garisnya nyaris segaris dengan mata dan tanpa itu tidak kelihatan.
- Shotgun: tiap butir menghitung bagian badannya sendiri dan punya angka luka sendiri.
- Tayangan ulang hanya kalau pemainnya tepat dua (bot terhitung). Pertandingan aslinya tetap berjalan di belakangnya, dan `bangunT()` menunggu sampai selesai.
- Arena ditulis separuh, separuhnya lagi hasil putaran 180 derajat. `s` di `TEMA` = arena lama yang diperluas; angka di denahnya masih angka lama. `L` harus bilangan bulat.
- Jongkok bawaannya ditahan (`tahanJ`), bisa diganti jadi ketuk di Setelan.
- Di HP gamenya ada di dalam iframe `datar.js`, jadi alat uji harus masuk ke bingkai itu.

## Keputusan pemilik
- Skin Myth Phoenix dibuat ulang (Desember 2026) karena yang lama terlihat murahan: efek tembak, kena, kill, kartu kill, dan suara semuanya punya gaya sendiri. Kekuatan senjatanya tidak boleh ikut berubah.
- Senjata hanya SMG (Tawon, Kilat), shotgun (Gledek, Badak), sniper (Elang), ditambah tinju dan kabel. **Pedang dihapus, jangan dikembalikan.**
- Darah 200. Tiap tokoh dua jurus dan satu pamungkas.
- Arena baru harus lapang dan sedikit pagar supaya enak meluncur.
- Musuh memerah sebentar kalau kena. Tidak ada tulisan besar melintang di tengah permainan.
- Harus lancar di Android menengah (Helio G99).

## Mengetes
- Online: dua browser, jeda sekitar 100 ms dan sebagian paket hilang (`Net.uji`). Cek skor sama, jurus terlihat di seberang, dan yang keluar digantikan bot.
- Layar terkecil yang harus muat: 568 x 320, termasuk halaman room dan pilihan arena.
