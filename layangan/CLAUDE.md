# Adu Layangan: panduan untuk AI

Game strategi memotong benang lawan, satu folder berdiri sendiri (path relatif, tanpa build, HTML/CSS/JS biasa). Baca file ini dulu, lalu buka hanya file yang perlu diubah.

## Gamenya
- Tiap ronde kedua pemain **memilih barengan dan rahasia**: arah tarikan (Naik, Sambar, Sabet kiri, Sabet kanan) dan ketegangan benang (10 sampai 100).
- **Sambar motong Sabet, Sabet motong Naik, Naik motong Sambar.** Makin tegang makin tajam, tapi lewat garis hijau benangnya bisa putus sendiri. Batasnya turun kalau angin kencang, benang sudah aus, atau menyabet melawan angin.
- Sambar bikin turun, Naik bikin tinggi. Turun dari posisi paling bawah = **nyangkut pohon**, ronde berikutnya cuma bisa nyabut.
- Menang duel: benang lawan putus, atau benang lebih utuh waktu **magrib** (7 ronde). Dua duel duluan juara, paling banyak 5 duel.
- **Gangguan** diumumkan sebelum memilih dan sama untuk kedua pemain: burung (mematuk yang paling tinggi), angin labil (bisa balik arah), angin turun (semua merosot setingkat).
- **Gertak**: bilang mau ngapain, boleh bohong. Bang Gaspol gampang percaya, Ujang Licik menghitung seberapa sering kamu jujur.
- **Bot:** Pak Anteng (defensif), Bang Gaspol (agresif), Ujang Licik (hafal kebiasaan, suka bohong). Hadiah 40, 70, 120 koin.
- **Online** lewat PeerJS, tanpa akun, dengan kode room atau link `?room=KODE`. Bisa sambung ulang dan masuk lagi setelah halaman dimuat ulang.
- **Toko:** 12 layangan dan 6 benang, cuma gaya, tidak menambah kekuatan.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Kerusakan, batas aman, risiko, gangguan, jumlah ronde | `js/aturan.js` |
| Kepintaran, gaya, hadiah, omongan bot | `js/bot.js` (`LV`) |
| Ejekan, kalimat chat, teks gangguan dan gertak | `js/kata.js` |
| Gambar dan harga layangan, warna benang | `js/kulit.js` |
| Tempat layangan nyasar | `js/nyasar.js` (`TEMPAT`) |
| Langit, kampung, pemain, gerakan adegan | `js/langit.js` (`main` = naskah satu ronde) |
| Alur ronde, HUD, kendali, petunjuk pertama | `js/main.js` |
| Menu, toko, room, chat, layar hasil | `js/menu.js`, `index.html` |
| Tampilan | `style.css` |
| Musik suling dan suara benang | `tools/buat-suara.js` (butuh Node.js dan ffmpeg) |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Hal yang gampang terlewat
- **`aturan.js` harus menghasilkan hal yang sama di kedua HP.** Jangan memakai `Math.random` atau waktu di situ; acaknya dari `seed`, ronde, dan nomor keperluan.
- **Keadaan resmi vs layar.** `M.S` dan `M.log` memakai indeks 0 = pembuat room. Di layar aku selalu di kiri, jadi untuk tamu semuanya dicerminkan (`lokalS`, `lokalInfo`, `lokalCuaca`, `resmi`), termasuk kiri/kanan dan arah angin.
- Pesan online: `hello start sync say again bye brb lock gertak full ping`. Kunci `t` = jenis pesan, jadi ketegangan dikirim sebagai `kuat`. Selalu periksa isi pesan dari lawan.
- Kalau aturan, format pesan, atau urutan `SAYS` / `EMOTE` / `MEMES` berubah, naikkan `PREFIX` di `js/net.js`. Tambah kalimat di belakang saja, karena nomornya yang dikirim.
- Kerusakan dari burung (10) dan pohon (8) sudah termasuk di `info.kena`. `main.js` memisahkannya untuk ditampilkan, jadi kalau angkanya diubah, ubah di dua tempat.
- Bot baru memilih setelah pemain mengunci, tapi **hanya diberi tahu omongannya, bukan pilihannya**.
- `Ejek`, `Akun`, dan lainnya dibuat dengan `const`, jadi `window.Ejek` selalu kosong. Panggil langsung.
- Simpanan `layangan-nyolot`: `owned`, `cash`, `rec`, `stat` digabung otomatis oleh akun.
- Setelah mengubah JS/CSS, naikkan semua `?v=` di `index.html` (sekarang 3). Kalau audio berubah, naikkan versi di `js/sfx.js`. Kalau sampul berubah, naikkan `cover.svg?v=` di `index.html` halaman depan.

## Keputusan pemilik
- Momen nyolotnya: lawan hampir putus, malah layangan sendiri yang terbang entah ke mana. Karena itu ada foto tempat terakhir layangannya terlihat, tampil bareng ejekan besar dan di layar hasil.
- Tampilan harus niat dan tidak datar. Muka panik, sombong, nangis, dan benjol ikut keadaan. Tawa dan tangis memakai `frog.mp3`.
- **UI pertandingan harus kecil dan tidak menutupi langit atau pemain.** Ukuran kendali ikut `--p` di `style.css`; keterangan bawah (`#kabar`) cukup satu baris, baris kedua hanya untuk peringatan. Area sentuh tetap minimal 44 px.
- Kamera agak jauh dan pemainnya berjauhan: `MUNDUR` (jarak kamera), `BERDIRI` (posisi pemain), dan `TERBANG` (posisi layangan) di atas `js/langit.js`. Pemain tidak boleh tertutup tombol arah atau tombol Gertak.
- Wajib mendatar. Lawan bot berhenti selama layar tegak, online tetap jalan. Di HP kelas `tegak` tidak pernah muncul, karena `datar.js` sudah memutar gamenya.

## Cara mengetes
1. `node --check` tiap file di `js/`. `aturan.js` dan `bot.js` bisa dimuat langsung di Node untuk mensimulasikan ribuan duel.
2. Lihat gambarnya di 667×375, 740×360, 844×390, dan 1280×720: menu, memilih, adu, putus, magrib, hasil.
3. Memaksa keadaan dari konsol: ubah `M.S.pem[1].benang`, lalu `hud(); rondeBaru(); pilih('sambar'); setTegang(100); kunci()`.
4. Online: dua iframe, beri `save.id` yang berbeda. `M.S` dan `M.log` di kedua sisi harus sama persis. `Net.drop()` memutus koneksi.
