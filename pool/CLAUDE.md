# 8-Ball Pool: panduan untuk AI

Bilyar 8-ball, satu folder berdiri sendiri (path relatif, tanpa build, HTML/CSS/JS biasa). Baca file ini dulu.

## Isi
- Lawan **bot** empat meja, tiap meja beda warna kain: Kroco (mudah), Kacung (sedang), Juragan (susah), Setan Warung (iblis). Hadiah 50–100, 100–150, 150–200, 800–1.000.
- **Online** 1v1 lewat room RTDB `pool/{KODE}`. Butuh akun. Ada tanding ulang, dan kemenangan bisa diambil kalau lawan hilang lebih dari 40 detik di gilirannya.
- **Koin ($)** milik akun di `players/{uid}/pool`. Tamu memakai `pool-dompet` di perangkat dan koinnya tidak pindah ke akun.
- **17 stik** (common sampai ultimate). `ultima` 67.000 koin, efeknya eksklusif.
- Layar: lobi, pilih meja, online, stik (tab Toko, Koleksi, Punyaku), profil, pengaturan, cara main, hasil.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Gesekan, pantulan, putaran, bentuk lubang | `js/fisika.js` (meja 1980×990 mm, `BANTAL`, `LUBANG`, konstanta di atas) |
| Foul, giliran, bola 8, kalimat alasannya | `js/aturan.js` (`hitung`, `PESAN`) |
| Kepintaran bot | `js/bot.js` (`LV`) |
| Harga dan tingkat stik | `js/skin.js`, lalu samakan di `../firebase-rules.json` |
| Koin, beli, klaim hadiah | `js/dompet.js` |
| Room, sinkron tembakan | `js/net.js` |
| Meja, bola 3D, motif stik, efek, kucing | `js/render.js` (`Gambar`) |
| Muka pemain dan bot | `js/muka.js` (sama dengan `muka.js` di folder utama) |
| Menu, HUD, hasil, kalimat obrolan | `js/ui.js`, `index.html`, `style.css` |
| Bidikan, tenaga, alur giliran, ejekan, kejadian acak | `js/main.js` (`Game`) |
| Tombol, room, chat, tanding ulang | `js/app.js` |

## Kendali
- HP: geser di meja = memutar bidikan, ketuk = menghadap titik itu, batang kiri = tenaga (ditarik lalu dilepas, dikembalikan ke atas = batal), roda kanan = geseran halus, bola putih kanan = putaran.
- Laptop: gerak mouse = bidik, tahan lalu tarik mundur = tenaga, klik = kunci arah, panah dan spasi.
- Bola putih bisa digeser waktu memecah (di belakang garis) dan setelah lawan foul.
- Petunjuk pertama kali ada tiga langkah (`Simpan.tutor` 0–3).

## Fisika
- Luncur dan gelinding memakai rumus eksak, dan tiap tabrakan dimundurkan ke saat sentuhnya (`sejakSentuh`). Karena itu sudut potong sama persis di semua besar langkah: bot boleh menghitung dengan langkah 1/400, tembakan sungguhan 1/800. Jangan kembali ke "tumpang tindih lalu didorong".
- Angkanya dari meja sungguhan: gesek luncur 0,2, gelinding 0,013, pusaran 10,9 rad/dtk², bola 0,95. Gesek antarbola makin besar kalau pelan (`gesekBola`), jadi bola sasaran sedikit membelok (throw). Bantalan menyentuh 0,27 R di atas tengah bola dan makin menyerap kalau dihantam keras (`lentur`).
- Garis bidik memakai `Fisika.sesudah`, yaitu fisika yang sama dengan tembakannya. Kalau rumusnya berubah, garisnya ikut sendiri.
- Hanya `+ - * /` dan akar di dalam langkah, supaya dua HP mendapat hasil yang sama.
- Mengubah angka = cek lagi persentase masuk tiap bot (sekarang sekitar 37, 55, 70, dan 81 persen).

## Hal yang gampang terlewat
- `Ejek`, `Akun`, `Game`, dan lainnya dibuat dengan `const`, jadi **`window.Ejek` selalu kosong**. Panggil langsung, atau cek dengan `typeof`.
- Banyak baris panjang. Komentar `//` di tengah baris ikut mematikan kode sesudahnya; taruh di akhir baris atau pakai `/* */`.
- **Kunci room:** `n`, `at`, `init` hanya milik tuan rumah. Tamu yang ikut menulisnya membuat seluruh tembakannya ditolak. `turn` baru boleh ditulis setelah room ada.
- Tembakan online: `dx`, `dy`, `sx`, `sy` di −1..1 dan `v` di 0..1. Penembak mengirim juga keadaan meja sesudahnya, dan lawan memakai keadaan itu.
- `win` sampai sebelum tembakan penentunya selesai diputar, jadi `app.js` menunggu `Game.sibuk` mati.
- Mengubah `../firebase-rules.json` belum cukup, harus diterbitkan di Firebase Console → Realtime Database → Rules. Pola di sana tidak mengenal `{n,m}`.
- Sambungan database dijatah 100, jadi `Dompet` memutusnya 20 detik setelah tidak dipakai, kecuali selama di room.
- Nomor kalimat obrolan (`SAYS`, `EMOTE`, `MEMES`) dikirim ke lawan: tambah di belakang saja. 300 = minta tanding ulang.
- Id `#aman` membaca tepi aman iPhone; `--mk`, `--ma`, `--mt`, `--al` diisi `render.js` dan dipakai `style.css`.
- **Jangan membongkar tombol yang sedang tampil.** Safari di iPhone membatalkan ketukan kalau isi layar diganti waktu jarinya masih menempel, sedangkan scroll tetap jalan, jadi terlihat seperti semua tombol mati. Kartu stik dibuat sekali (`kartuStik`), dan kabar dompet hanya mengubah tulisannya (`isiKalauBeda`).
- Kalau server menolak menulis dompet (aturan belum diterbitkan), `Dompet` berhenti mencoba dan memakai dompet perangkat (`Dompet.ditolak`). Jangan menulis ulang dari dalam `onValue` tanpa batas: dulu itu berputar tanpa henti.
- Naikkan `?v=` script yang berubah di `index.html`. `otak.js` memakai versi `extra.js`, dan memuat `fisika`, `aturan`, dan `bot` dengan versi itu juga, jadi kalau salah satunya berubah, naikkan `extra.js`.

## Keputusan pemilik dan pembuat
- Harus terlihat seperti game 8 ball sungguhan: meja, bola, dan tombol mengilap. Versi pertama yang datar ditolak pemilik.
- RTDB, bukan Firestore, supaya proyeknya tidak memakai dua database.
- Hadiah tidak bisa dibuktikan tanpa server berbayar. Aturan membatasi: paling banyak 1.000 per klaim, jeda 20 detik, saldo harus cocok.
- Bola 8 masuk waktu pecah: rak disusun ulang. Setelah pecah meja masih terbuka.
- Kejadian acak: mati lampu dan kucing lewat, sama untuk kedua pemain (dihitung dari kode room dan nomor tembakan).

## Cara mengetes
1. `node --check` tiap file di `js/`.
2. Lihat gambarnya di 667×375, 740×360, 844×390, dan 1280×720: lobi, main, foul, menang, kalah.
3. Ganti keadaan meja dari konsol: `Game.uji.G = { ...Game.G, giliran: 0 }`, `Game.uji.acara('kucing')`, `Game.paksaSelesai(0)`.
4. Online: dua akun, satu bikin room dan satu gabung. Pastikan tidak ada penolakan dari database.
