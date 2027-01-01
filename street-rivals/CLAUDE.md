# Street Rivals: panduan untuk AI

Gulat jalanan 3D satu lawan satu di arena bawah tanah. Enam belas petarung semi-realistis, tiga arena. Lawan bot, naik tangga (delapan lawan), berdua di satu keyboard, dan latihan. Three.js lokal (`lib/three.min.js`, global `THREE`, hanya kelas yang dipakai), tanpa build, belum online.

## Ubah apa, buka mana
| Mau ubah | Buka |
| --- | --- |
| Petarung: nama, gaya, angka | `js/data.js` |
| Aturan, kerusakan, pegangan, kuncian, pamungkas | `js/laga.js` (tanpa gambar, 60 langkah per detik, hasilnya sama untuk `seed` yang sama) |
| Gerakan sendiri: pukulan, tendangan, jatuh, kuda-kuda | `js/gerak.js` (`G`, `KUDA`) |
| Gerakan berdua: clinch, bantingan, kuncian | `js/pasang.js` (`P`) |
| Rangka kendali dan IK | `js/rig.js` |
| Model, keringat, memar, langkah kaki, muka | `js/raga.js` |
| Aturan menjadi pose | `js/tampil.js` |
| Arena, penonton, benda pecah | `js/arena.js` |
| Kamera dan sudut khusus | `js/kamera.js` |
| Keringat, debu, serpihan | `js/efek.js` |
| Suara dan musik (semua dihitung, tanpa berkas) | `js/sfx.js` |
| Kejadian menjadi kamera, suara, efek, ejekan | `js/tanding.js` (`kabar`) |
| Bot | `js/bot.js` |
| Tombol sentuh, keyboard, gamepad | `js/kontrol.js` |
| Darah, nama tombol, tulisan kabar | `js/hud.js` |
| Menu, tangga, latihan, hasil, kelancaran | `js/utama.js` |

## Cara kerja yang gampang terlewat
- `Laga.langkah([m0, m1])` mengisi `L.kej`. **Kosongkan setiap langkah**, `Tanding.kabar` yang membacanya.
- Gerakan berdua memakai satu titik asal bersama (`L.ps`): penyerang di 0 menghadap +Z, korban di depannya. Tangan boleh menempel ke badan lawan (titik awalan `L:`). Skala badannya disamakan lewat `kd`, jadi tinggi berbeda tetap pas.
- Ganti pose selalu lewat `sambung(T)`: selisihnya dihilangkan pelan, jadi tidak pernah melompat.
- Model dan tekstur hanya dimuat waktu dibutuhkan, dan `Raga.lupa` membuang yang tidak dipakai. Jangan memuat enam belas sekaligus.
- `compileAsync` kadang tidak pernah selesai. Batas waktunya di `Tanding.muat` jangan dihapus.
- Benda di antara kamera dan petarung disembunyikan (`halang`). Cahaya isi mengikuti kamera.
- Kelancaran: ketajaman turun dulu, baru 30 fps. **Model petarung tidak pernah diturunkan** (permintaan pemilik).
- Kerah bulu Don Marko diikat ke dada waktu dimuat; pakaian ditebalkan sedikit di shader supaya kulit tidak tembus.

## Keputusan pemilik
- Semi-realistis, bukan kartun atau kotak. Petarung tidak boleh diganti bentuk sederhana.
- Clinch, bantingan, dan kuncian adalah inti game ini: dua badan harus bergerak bersama.
- Semua orisinal: tanpa nama, tokoh, logo, atau musik dari game lain. Lisensi aset di `ASET.md`.
- Tanpa darah, tanpa cincin yang membesar, tanpa tulisan besar melintang, tanpa suara meme.

## Mengetes
- `node tools/uji-laga.js 480 2`: bot lawan bot tanpa gambar (macet, angka rusak, sebaran menang). Harus `buruk 0`.
- `tools/lab.html` (`sendiri`, `berdua`) untuk memeriksa pose, `tools/main.html` (`siap`, `jalan`, `potret`, `adegan`) untuk laga, muka, dan sampul. Keduanya butuh server lokal.
- Ukuran HP 844x390 dengan sentuhan: gamenya ada di dalam `<iframe>` dari `datar.js`, dan layar pembuka menelan ketukan pertama.
- Setiap berkas berubah, naikkan `?v=` di `index.html`. Aset: `V_ASET` di `raga.js`, `V_AR` di `arena.js`.
- Belum pernah dicoba di iPhone atau Android asli.
