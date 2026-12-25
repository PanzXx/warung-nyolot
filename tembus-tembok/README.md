# Tembus Tembok

Duel sniper 1 lawan 1 di browser (HP dan laptop). Lawan bot, atau ajak teman lewat ID room / link undangan.
Tidak ada server sendiri, tidak ada proses build, dan tidak ada biaya.

## Deploy dan mencoba di komputer sendiri

Game ini bagian dari situs kumpulan game. Caranya ada di `README.md` di folder induk. Alamatnya nanti `https://USERNAME.github.io/NAMA-REPO/tembus-tembok/`.

## Mengubah game

| Ingin mengubah | File |
| --- | --- |
| Pilihan waktu tembak, lama selebrasi, jumlah peluru, pilihan target poin | `js/world.js` |
| Map: bentuk tembok, warna, licin, gravitasi | `js/maps.js` |
| Kepintaran bot | `js/bot.js` (`LEVELS`) |
| Kostum, harga, dan selebrasi | `js/skins.js` |
| Chat cepat dan emote | `js/main.js` (`SAYS`, `EMOS`), samakan di kedua pemain |
| Pemandangan tiap map (langit, air, hiasan) | `js/scenery.js` |
| Kamera, karakter, efek tembakan | `js/view.js` |
| Fisika badan yang tumbang | `js/ragdoll.js` |
| Ikon, foto profil, dan gambar map (SVG) | `js/icons.js` |
| Koneksi online | `js/net.js` |
| Umpan, pamer, item iseng, streak, hukuman, replay | `js/tricks.js` |
| Kartu hasil, rekor lawan teman, rekaman ejekan | `js/fun.js` |
| Kapan suara diputar dan seberapa keras | `js/sfx.js` |
| Isi suara dan lagu | `tools/buat-suara.js`, lalu jalankan `node tools/buat-suara.js` (butuh Node.js dan ffmpeg) |

## Data yang disimpan

Kostum, uang, rekor, dan rekaman ejekan disimpan di browser masing-masing. Rekaman ejekan hanya dikirim langsung ke lawan saat main online, tidak ke server mana pun.

## Suara

Semua efek, suara karakter, dan musik di folder `audio` dihitung oleh program di folder `tools`, bukan diambil dari rekaman atau lagu orang lain. Pengecualiannya dua: `frog.mp3` adalah suara meme *Frog laughing* dari internet (bukan buatan proyek ini), dipakai untuk semua suara ketawa dan nangis, dan melodi *Ride of the Valkyries* (Wagner, 1870, domain publik) di selebrasi Heli. Peluang munculnya kodok diatur lewat `FROG_P` di `js/world.js`. Folder `tools` tidak dipakai saat game berjalan.

## Layanan luar yang dipakai

- [three.js](https://threejs.org) (3D) dan [PeerJS](https://peerjs.com) (online), dimuat dari jsDelivr.
- Font dari Google Fonts.
- Server publik gratis PeerJS untuk mempertemukan dua pemain. Setelah itu data permainan mengalir langsung antar browser jika jaringan mengizinkan. Karena langsung, kedua browser bisa mengetahui alamat IP satu sama lain.

Sebagian jaringan seluler, kampus, atau kantor memblokir koneksi langsung. Kalau gagal tersambung, ganti jaringan salah satu pemain.
Hasil tembakan dihitung di browser penembak, jadi game ini cocok untuk main dengan teman, bukan untuk kompetisi anti-cheat.
