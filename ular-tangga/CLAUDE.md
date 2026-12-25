# Ular Tangga Nyolot: panduan untuk AI

Ular tangga 2 sampai 4 pemain dengan kartu jahil, satu folder berdiri sendiri (path relatif, tanpa build, HTML/CSS/JS biasa). Baca file ini dulu, lalu buka hanya file yang perlu diubah.

## Gamenya
- Papan 8×8 (64 petak), disusun dari `seed`: 5 tangga, 4 ular, sampai 10 petak kartu. Tangga dan ular tidak saling silang waktu mulai.
- Duluan sampai 64 menang. Kelebihan 1 atau 2 petak masih sah, lebih dari itu mantul balik.
- Dapat 6 = lempar lagi, paling banyak dua kali. Mendarat di petak orang = dia kesenggol mundur 2.
- **Kartu jahil**, satu tiap giliran sebelum melempar, simpan paling banyak 4: Tukar Nasib, Dorong, Umpetin Dadu, Kulit Pisang, Pawang Ular, Dadu Dobel, Jimat. Mulai dengan 2 kartu yang berbeda.
- **Gangguan** tiap habis satu putaran, sama untuk semua: kucing (mengibas yang paling depan), Emak (yang paling depan lewat giliran), angin (semua maju 2), ayam (yang paling belakang dapat kartu).
- **Bot:** Udin Polos (asal), Mpok Usil (menilai satu langkah), Mbah Dukun (memainkan tiap pilihan sampai tamat puluhan kali). Dadunya jujur. Bisa lawan 1 sampai 3 bot.
- **Online** lewat PeerJS, 2 sampai 4 orang, tanpa akun, kursi kosong boleh diisi bot. Yang putus atau pergi diganti bot, dan bisa masuk lagi.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Aturan, kartu, gangguan, susunan papan | `js/aturan.js` |
| Kepintaran dan nama bot | `js/bot.js` (`LV`, `NAMA`) |
| Ejekan, chat, teks gangguan | `js/kata.js` |
| Gambar papan, ular, pion, dan gerakannya | `js/papan.js` |
| Giliran, adegan, dadu, kartu di layar, petunjuk pertama | `js/main.js` (`adegan` = naskah tiap kejadian) |
| Menu, room, chat, layar hasil | `js/menu.js`, `index.html` |
| Tampilan dan gambar kartu | `style.css`, `<symbol id="k-...">` di `index.html` |
| Musik dan suara khusus | `tools/buat-suara.js` (butuh Node.js dan ffmpeg) |

`js/extra.js` adalah pelengkap opsional: tidak perlu dibaca untuk perubahan biasa, dan jangan dihapus.

## Hal yang gampang terlewat
- **`aturan.js` harus menghasilkan hal yang sama di semua HP.** Jangan memakai `Math.random` atau waktu di situ. Angka dadu ikut di langkahnya: `{ t: 'dadu', n: [4] }` atau `{ t: 'kartu', k: 'dorong', ke: 2 }`.
- `Aturan.jalan(S, langkah)` mengubah `S` dan mengembalikan daftar kejadian. **`M.S` langsung maju, gambarnya menyusul lewat antrean** (`M.antri`); yang ditampilkan HUD adalah `M.lihat`.
- Semua jeda di `adegan` harus lewat `Papan.jeda` / `gerak`, bukan `setTimeout`. `Papan.pasang` membuang adegan lama supaya tidak menggerakkan pion pertandingan baru, dan jedanya tetap habis waktu halaman tersembunyi.
- Kejadian baru di `adegan` wajib punya `berita(judul, akibat)` (lamanya dihitung `baca` dari panjang teks) dan `catat` (riwayat di bawah daftar pemain). Jangan memakai `toast` untuk kejadian permainan, karena tidak menahan giliran.
- Semua lama gerakan dikali `Papan.laju` (CSS: `--laju`). Online selalu 1, supaya layar pemain tidak saling tertinggal. Tulis angkanya untuk tempo santai.
- Selama adegan, tangan dan daftar pemain memakai `M.lihat`, bukan `M.S`, supaya kartu baru tidak bocor sebelum dadunya berhenti.
- `Hub` (di `net.js`) = pembuat room, `Net` = tamu. Catatan langkah milik pembuat room yang benar. Langkah yang nomornya tidak cocok dibalas `sync`, lalu `samakan` memainkan sisanya atau menyusun ulang.
- Pesan online: `hello lobi start sync aksi minta say pergi bye brb full ping`. Selalu periksa isinya (`okAksi`, `okOrang`).
- Kalau aturan, format pesan, atau urutan `SAYS` / `EMOTE` / `MEMES` berubah, naikkan `PREFIX` di `js/net.js`. Tambah kalimat di belakang saja.
- Waktu mikir (10, 15, 25 detik) hanya berlaku online. Lawan bot berhenti selama layar tegak atau jeda.
- `--sisi` = lebar ruang di samping papan, dihitung `papan.js` (`ukur`). Panel kiri dan kanan tidak boleh lebih lebar dari itu.
- Setelah mengubah JS/CSS, naikkan semua `?v=` di `index.html` (sekarang 2). Kalau audio berubah, naikkan `VER` di `js/sfx.js`. Kalau sampul berubah, naikkan `cover.svg?v=` di `index.html` halaman depan.

## Keputusan pemilik
- Game ini harus bikin saling jahil dan saling ejek. Momen utamanya: ditelan ular, pionnya kelihatan menggelinding di badan ular, lalu dimuntahkan dari ekor dengan benjol.
- Ejekan besar hanya waktu aku terlibat atau jatuhnya parah. Sisanya balon kecil.
- **Tempo harus santai: tiap kejadian sempat dibaca** (keluhan pemilik: notifikasi dan dadu terlalu cepat). Dadu berputar 1,25 detik lalu hasilnya ditahan 0,85 detik; kartu yang baru didapat dipamerkan 3 detik lengkap dengan gunanya. Sekitar 5 detik per langkah. Yang mau buru-buru memakai Setelan → Tempo bot → Cepat.
- Wajib mendatar. Tawa dan tangis memakai `frog.mp3`.

## Cara mengetes
1. `node --check` tiap file di `js/`. `aturan.js` dan `bot.js` bisa dimuat di Node untuk mensimulasikan ribuan pertandingan. Patokan: 12 sampai 15 lemparan per orang, tidak ada yang buntu.
2. Lihat gambarnya di 667×375, 844×390, dan 1280×720: menu, giliran, lembar kartu, ditelan ular, hasil.
3. Memaksa keadaan dari konsol: ubah `M.S.pem[0].pos`, lalu `kirim({ t: 'dadu', n: [3] })`.
4. Online: beberapa browser dengan `save.id` berbeda. `M.log` dan `M.S` harus sama persis di semua. `Net.drop()` memutus koneksi tamu.
