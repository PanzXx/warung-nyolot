# PhoenixArcade

Kumpulan game browser gratis, dimainkan sendirian melawan bot atau bersama teman lewat tautan. Tanpa server sendiri, tanpa proses build, tanpa biaya.

| Game | Jenis | Folder |
| --- | --- | --- |
| Street Rivals | Gulat jalanan 3D, lawan bot atau berdua di satu laptop | `street-rivals/` |
| Adu Jurus | Duel hero 3D satu lawan satu, bot dan online | `adu-jurus/` |
| Wildernest | Jelajah hutan 3D sebagai Phoenix, 1 sampai 4 pemain | `wildernest/` |
| Jurus Pamungkas | Duel hero, lawan bot | `stickman-nyolot/` |
| Sergap | Tembak-tembakan 2 sampai 4 pemain, bot dan online | `sergap/` |
| Kelebat | Duel kabel, bot dan online | `kabel-nyolot/` |
| Supersonik | Balapan pesawat 3D, bot dan online | `balap-nyolot/` |
| Archery Duel | Duel panah, bot dan online | `archery-duel/` |
| Skakmat | Catur 2 sampai 4 pemain, bot dan online | `catur/` |
| 8-Ball Pool | Biliar, bot dan online | `pool/` |

Nama folder memakai nama lama, supaya tautan yang sudah dibagikan dan progres pemain tetap jalan.

## Deploy ke GitHub Pages

1. Buat repository baru di <https://github.com/new>. Pilih **Public** (Pages gratis hanya untuk repo publik).
2. Di repo itu pilih **uploading an existing file**, lalu seret seluruh isi folder proyek ini (semua file dan semua folder game). Klik **Commit changes**.
3. Buka **Settings → Pages**. Pada *Source* pilih **Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu **Save**.
4. Tunggu sebentar, lalu buka `https://USERNAME.github.io/NAMA-REPO/`.

Upload lewat browser dibatasi 100 file sekali kirim. Kalau ditolak, kirim per folder.

Kalau nanti memperbarui game yang sudah online, upload ulang folder game itu. Kamu dan temanmu perlu memuat ulang halaman supaya versinya sama.

## Mencoba di komputer sendiri

Jalankan `python -m http.server 8123` di folder ini, lalu buka <http://localhost:8123>. Jangan membuka `index.html` dengan klik dua kali, karena bot catur butuh alamat `http`.

## Menambah game

Buat satu folder baru yang berdiri sendiri, taruh `cover.svg` (800×450), `cover.webp` (960×540), dan `ikon.svg` di dalamnya, lalu tambah satu baris di `games.js`. Supaya progresnya ikut tersimpan ke akun, pasang `akun.js` seperti di game lain.

## Akun dan penyimpanan

Pemain boleh main tanpa akun. Kalau mau progresnya kebawa ke perangkat lain, mereka membuat akun di halaman depan dengan username dan PIN 6 angka. Pengecualian: main online di Archery Duel dan 8-Ball Pool wajib pakai akun, karena room-nya disimpan di Firebase. Datanya ada di project Firebase `warung-nyolot` (paket gratis Spark). Aturan aksesnya di `firebase-rules.json`: tiap pemain hanya bisa membaca dan menulis datanya sendiri, dan isi room Archery Duel dan 8-Ball Pool hanya bisa dibuka oleh dua orang di dalamnya. Koin di 8-Ball Pool hanya bisa naik lewat hadiah yang dibatasi aturan (maksimal sekali per 20 detik, tiap klaim dibatasi jumlahnya), dan kulit hanya bisa dibeli dengan harga yang tepat. Kalau file itu diubah, terbitkan lagi di Firebase Console → Realtime Database → Rules.

Setiap `firebase-rules.json` berubah, isinya harus diterbitkan lagi: Firebase Console → Realtime Database → Rules, tempel seluruh isi file, lalu **Publish**. Tanpa itu, teman, undangan, rekor lawan teman, dan laporan error belum menyala, tapi semua game tetap bisa dimainkan.

Kalau ada error, browser pemain mengirim catatan teknis singkat (pesan error, nama game, jenis browser, ukuran layar) tanpa nama atau akun.

## Main tanpa internet

Game yang pernah dibuka tersimpan di perangkat, jadi lawan bot tetap bisa dimainkan tanpa sinyal. Main online tetap butuh internet.

## Pratinjau link di WhatsApp

Isi `ALAMAT` di `tools/pratinjau.js` dengan alamat situsmu, jalankan `node tools/pratinjau.js` (butuh Chrome dan ffmpeg), lalu upload ulang semua `index.html` dan `pratinjau.jpg`.

Paket gratisnya menampung 100 sambungan bersamaan, atau sekitar 50 duel panah sekaligus.

## Karya orang lain yang dipakai

- **Stockfish.js 19** (mesin catur bot), © Chess.com LLC dan pembuat Stockfish, lisensi GPLv3. Dipakai tanpa diubah. Kode sumbernya di <https://github.com/nmrugg/stockfish.js>, teks lisensinya di `catur/lib/stockfish-LICENSE.txt`.
- **chess.js 1.4.0** (aturan catur), © Jeff Hlywa, lisensi BSD, di `catur/lib/chess-LICENSE.txt`.
- **three.js** dan **PeerJS**, lisensi MIT. Font di dalam game dari Google Fonts. Model 3D dan rekaman CC0 dicatat di `balap-nyolot/ASET.md`, `sergap/ASET.md`, dan `wildernest/ASET.md`.
- `frog.mp3` adalah suara meme *Frog laughing* dari internet, bukan buatan proyek ini.

Untuk main online selain di Archery Duel dan 8-Ball Pool, server publik gratis PeerJS hanya mempertemukan kedua pemain. Setelah itu data permainan mengalir langsung antar browser, jadi kedua browser bisa mengetahui alamat IP satu sama lain. Sebagian jaringan seluler, kampus, atau kantor memblokir koneksi langsung; kalau gagal, ganti jaringan salah satu pemain.
