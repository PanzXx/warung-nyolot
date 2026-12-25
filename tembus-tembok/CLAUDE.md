# Tembus Tembok: rangkuman untuk AI

Baca file ini dulu, lalu buka **hanya** file yang perlu diubah (lihat tabel "Ubah apa, buka mana"). Jangan membaca seluruh kode.
Status: game pertama, selesai (Desember 2026). Teks di layar memakai bahasa Indonesia santai.

## Gamenya
Duel sniper 3D kartun 1 lawan 1, gaya bercanda dan saling ejek. Lawan bot (4 tingkat) atau teman lewat ID room / link `?room=KODE`.

- Bergantian: satu sembunyi di balik tembok, satu menembak dari pulau seberang. Peluru menembus tembok dan meninggalkan lubang untuk mengintip.
- Kena sekali langsung mati, +1 poin. Bonus +1 kalau korban sedang pamer, +1 kalau memutus streak 3 (maksimal 3 poin sekaligus). Target 3, 5, atau 10 poin.
- Urutan giliran (`G.phase`): `count` 3 dtk → `aim` 15/30/45/60 dtk → `result` (meleset) atau `point` (kena) → giliran bertukar → `matchEnd`.
- Isi fase `point`: adegan mati 2,5 dtk (atau 4 dtk slow-mo kalau suara kodok muncul, peluang 50%) → selebrasi 5,5 dtk (emote + pilih hukuman) → replay 3,8 dtk (stiker; hanya pemenang yang bisa melewati).
- Fitur iseng: umpan (Q, sekali per pertandingan), pamer 2 dtk (E), item kentut/licin/burik (R), streak dan mahkota, hukuman (kepala gede, badut, nama "Beban"), kartu hasil, rekor lawan teman, rekaman ejekan 2 dtk.
- 5 map: `pantai` (suasana sore), `es` (licin), `api`, `kuburan` (nisan pendek), `bulan` (gravitasi .3).

## Teknis
HTML/CSS/JS biasa, tanpa build dan tanpa server sendiri, di-host di GitHub Pages. Semua path relatif, jadi folder ini boleh dipindah. Library dari CDN: three.js 0.170, PeerJS 1.5.4, Google Fonts (Lilita One, Nunito).
Semua `js/*.js` adalah script `defer` biasa yang berbagi variabel global. Urutannya di `index.html` penting:
`maps → world → skins → icons → bot → sfx → net → ragdoll → scenery → view → main → tricks → fun → extra`

## Ubah apa, buka mana
| Ingin mengubah | File |
| --- | --- |
| Durasi, peluru, target poin, peluang kodok, kecepatan lari, ukuran kena tembak | `js/world.js` (konstanta di atas) |
| Bentuk tembok, warna, licin, gravitasi map | `js/maps.js` |
| Kostum, harga, daftar selebrasi dan teksnya | `js/skins.js` (`SKINS`, `CELES`) |
| Kepintaran bot | `js/bot.js` (`LEVELS`) |
| Alur pertandingan, input, HUD, menu, toko, simpanan, chat cepat | `js/main.js` (`SAYS`, `EMOS`) |
| Suara meme: daftar, dan kalimat chat yang bersuara | `js/sfx.js` (`MEMES`, `GAGS`), isinya `../tools/suara-meme.js` |
| Suara meme mana untuk kejadian apa | `js/main.js` (`applyShot`, `applyEnd`) |
| Umpan, pamer, item iseng, streak, hukuman, replay, stiker | `js/tricks.js` |
| Kartu hasil dan gelarnya, rekor, rekaman ejekan | `js/fun.js` |
| Karakter, topi, muka, benjol, kamera, efek tembakan, kualitas gambar | `js/view.js` (`face`, `bump`, `setQuality`) |
| Pemandangan: langit, air, hiasan, cuaca, rumput dan debu | `js/scenery.js` (`lawn`, `weather`, `setRich`) |
| Fisika badan tumbang | `js/ragdoll.js` |
| Ikon SVG, foto profil, gambar kecil map | `js/icons.js` |
| Koneksi online | `js/net.js` |
| Kapan dan sekeras apa suara diputar | `js/sfx.js` |
| Isi suara dan musik | `tools/buat-suara.js` + `tools/synth.js`, hasilnya di `audio/` (butuh Node.js dan ffmpeg) |
| Susunan halaman, teks "Cara main" | `index.html` |
| Tampilan | `style.css` (warna di `:root`) |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.
Paling besar (baca sebagian saja): `view.js`, `scenery.js`, `main.js`, `tools/buat-suara.js`.

## Aturan yang gampang terlewat
- **Indeks 0 = aku, 1 = lawan** di semua array (`G.P`, `G.pts`, `G.ammo`, `G.holes`). `G.hider` = siapa yang sembunyi.
- **Keadaan pertandingan ada di objek `G`** (`main.js`).
- **Bot = pemain online tiruan**: ia mengirim pesan yang sama lewat `onMsg`. Fitur baru harus jalan untuk bot dan online.
- **Online:** penembak yang menentukan hasil tembakan, yang sembunyi mengirim posisinya. Pesan membawa nomor giliran `n`. Selalu periksa isi pesan dari lawan (`clamp`, cek tipe).
  Pesan: `hello start pos pick aim shot end cele say dance decoy taunt safe prank punish stamp skip voice again bye full ping`.
- **Kalau format pesan, `CELES`, `SAYS`, atau `EMOS` berubah**, naikkan versi `PREFIX` di `net.js` (sekarang `tembus-tembok-v6-`) supaya versi lama dan baru tidak bertemu.
- **Chat:** nomor 0+ = `SAYS`, 100+ = `EMOS`, 200+ = `Sfx.MEMES`. Tambah kalimat atau suara di **belakang** daftar, karena nomornya yang dikirim ke lawan. `{b}` = nama lawan. `Sfx.meme(nama, volume, jeda)` hanya membunyikan satu suara pada satu waktu dan tidak menimpa kodok.
- **Setiap selesai mengubah JS/CSS**, naikkan semua `?v=` di `index.html` (sekarang 33). Kalau file audio berubah, naikkan `VER` di `sfx.js`.
- **Muka dan benjol:** `Icons.face(id, look, bump)` untuk foto profil (`biasa`, `panik`, `sombong`, `nangis`; benjol 0 sampai 3) dan `ch.face(3 panik, 4 sombong)` + `ch.bump(n)` untuk badan 3D. Kapan panik dan benjol: `lookOf()` dan `bumpOf()` di `main.js`. Umpan harus memakai muka dan benjol yang sama dengan aslinya, supaya tidak ketahuan.
- **Gambar Hemat / Bagus** (`save.gfx`, di menu Setelan). Bagus menambah rumput bergoyang, debu, dan bayangan lembut. Kalau berat dan pemain belum pernah memilih, pindah ke Hemat sendiri. Hiasan yang hanya untuk Bagus diberi `userData.fine = true`.
- **Hiasan jangan membocorkan atau menutupi yang sembunyi:** debu langkah hanya untuk pemain sendiri, dan rumput dekat tembok lebih rendah dari betis.
- **Popup selebrasi** tetap seperti versi awal (`pop`/`big`), bukan `ejek.js`, karena banner besar menutupi layar (permintaan pemilik). `insult` dipakai di layar hasil lewat `Ejek.verdict`.
- **Wajib mendatar** (`data-putar`). Selama tegak, pertandingan lawan bot berhenti (`tick`). Di HP kelas `tegak` tidak pernah muncul, karena `datar.js` sudah memutar gamenya.
- **Joystick `#stick` di kiri bawah.** Ukurannya `--stk` di `style.css` (112px di layar pendek), dan tombol chat ikut geser ke kanannya. Gambarnya SVG di `index.html`: tiga segitiga arah, yang menyala saat ditekan.
- **`#menu` jangan diberi `pointer-events: none`**: diduga itu yang membuat menunya tidak bisa digulir di iPhone. Di HP mendatar, menu lawan bot dan lawan teman memakai dua kolom.
- **Celah tengah map (sekitar x = 0) harus terbuka**, karena penembak membidik dari sana.
- **Simpanan browser:** `tembus-tembok` (nama, uang, kostum, pengaturan, `id`, rekor) dan `tembus-tembok-suara` (rekaman). Game lain di website yang sama wajib memakai nama kunci berbeda.
- **Ikon antarmuka = SVG** (`<i data-i="nama"></i>`). Emoji hanya untuk emote, chat, ejekan, dan stiker.

## Keputusan pemilik (jangan diubah tanpa diminta)
- Semua suara ketawa dan nangis memakai `audio/frog.mp3`; suara ketawa buatan sendiri dulu terasa seram.
- Suara kodok saat musuh mati hanya 50%, dan urutannya slow-mo dulu, baru emote, baru replay.
- Kosakata andalan ada di ejekan dan chat semua game: bot, kroco, kacung, bisa main gak lu, sa tampung ko {b}, sa tampung demii, loco, hoki kok bangga, gua kasih paham, bawak latak, surend dek, apa coba, ambatukamm. Ejaannya sengaja begitu.
- Gelar "Beban Keluarga" sudah dihapus dari kartu hasil. Hukuman nama "Beban" tetap ada.

## Cara mengetes
1. `python -m http.server 8123` di folder induk, buka `http://127.0.0.1:8123/tembus-tembok/`.
2. `node --check js/namafile.js` untuk cek sintaks.
3. Uji cepat tanpa menunggu, di konsol: `G.mode='bot'; level='easy'; startMatch(1,0,'es',true,3,30); while(G.phase!=='matchEnd') step(.05)`.
4. Uji online: dua tab. Keduanya berbagi simpanan, jadi beri `save.id` yang berbeda.
5. Cek tampilan di 568×320, 640×360, 844×390, dan laptop.

Belum pernah dites di HP asli: rekam suara, kirim kartu ke WA, dan main antar jaringan berbeda.

Kalau kamu mengubah sesuatu yang disebut di file ini, perbarui juga file ini.
