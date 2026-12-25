# Kabel Nyolot: panduan untuk AI

Duel 1 lawan 1 waktu nyata dilihat dari atas, terinspirasi cara main Fanny di Mobile Legends: tembak kabel ke benda, ketarik, terbang, lalu pedang memutar sendiri waktu nabrak musuh. Duluan 5 tebasan, menang. Tokoh, nama, dan gambarnya buatan sendiri; **jangan memakai nama, gambar, atau suara milik Moonton**, karena situsnya publik.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Laju kabel, luka, cooldown, jangkauan, peta, jadwal angkot dan mati lampu | `js/aturan.js` (semua angka di `K`, peta di `SEPARUH`) |
| Level dan cara pikir bot | `js/bot.js` (`LV`) |
| Tombol, joystick, mouse, papan ketik | `js/kontrol.js` |
| Serangan, kematian, HUD, menyamakan gerak lawan | `js/main.js` |
| Sambungan, paket gerak, ping | `js/net.js` |
| Menu, room, chat, hasil | `js/menu.js`, `index.html`, `style.css` |
| Kalimat ejekan, chat, langkah latihan | `js/kata.js` |
| Gambar arena dan benda | `js/lukis.js` (dilukis sekali saat dibuka, jadi tekstur) |
| Gambar dan gerak tokoh | `js/tokoh.js` |
| Kamera, cahaya, percikan, urutan gambar | `js/panggung.js`; shader di `js/gl.js` |
| Suara | `tools/buat-suara.js` lalu `js/sfx.js` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`.

## Yang gampang terlewat
- `aturan.js` dan `bot.js` murni, bisa dijalankan di Node. **Ubah angka = jalankan ribuan detik simulasi bot dulu**, cepat dan jujur.
- Peta ditulis separuh, separuhnya hasil putaran 180 derajat supaya adil. Jalan angkot (y 660 sampai 840) harus kosong.
- Angkot dan mati lampu dihitung dari jam pertandingan dan `seed`, tidak dikirim. Jam tamu mengikuti jam pembuat room (`Net.jamLawan`).
- Arah tarikan = jumlah semua kabel. Dua kabel yang searah laju memunculkan "STRAIGHT!" dan bonus laju.
- Gesekan hanya sekali tiap kabel (`izin`), jadi menyambung kabel = menggesek lagi.
- Presisi shader harus `highp`; `mediump` membuat gambar pecah di HP.

## Online
- PeerJS hanya mempertemukan. Jalur `pesan` (pasti sampai): luka, mati, teh, chat. Jalur `gerak` (`negotiated`, id 40, tanpa kirim ulang): paket 26 sampai 50 bait, 60 kali per detik.
- Pemain sendiri bergerak saat itu juga. Lawan dihitung maju selama paketnya di jalan, lalu selisihnya dihaluskan.
- **Yang menyerang yang menentukan kena, yang kena yang menentukan darah dan kematiannya**, pembuat room yang menentukan pemenang (`habis`).
- Luka yang belum diakui lawan disimpan di `M.tunda` supaya darahnya tidak naik turun.
- Relay PeerJS sudah tidak ada. Kalau kedua jaringan tidak bisa saling tembus, memang tidak tersambung; pesannya menyuruh ganti jaringan.
- Halaman yang dimuat ulang memulai nomor paket dari awal, karena itu `hello` mengosongkan `M.urut`.

## Keputusan pemilik
- Tanpa mana, kabel tanpa cooldown. Putar 3,5 detik, ulti 14 detik.
- Grafiknya harus paling HD dan beda dari game lain. Delay harus serendah mungkin dan angkanya kelihatan.
- Ejekan memakai panggung `Ejek`: besar waktu aku tumbang (selama 3 detik menunggu bangun), kecil waktu aku yang menebas supaya bisa terus main.

## Mengetes
Buka dua jendela di `localhost`. `Net.uji.jeda = 40; Net.uji.goyang = 15; Net.uji.hilang = .05` = delay dan paket hilang buatan (hanya jalan di localhost). Cek di 568x320, 844x390, dan laptop.
