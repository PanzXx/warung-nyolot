# Dragon War

Perang naga 3D di atas lautan awan, gaya anime. Empat naga beserta penunggangnya: Ignar (api, Valdrik), Velmora (es, Raina), Zarok (petir, Lucien), Nyxar (bayangan, Zenji). Lawannya bot saja, **belum ada online**. Three.js lokal, tanpa build. Asal aset di `ASET.md`.

**Mode:** Perang 4 naga (180 detik, skor terbanyak), Duel (dua kali menjatuhkan), Latihan (sebelas langkah, lawannya jinak). Tingkat: Santai, Ksatria, Raja Naga.

**Cara mainnya:** geser layar atau gerakkan tetikus untuk memutar kamera, naganya terbang ke arah itu (tongkat dan WASD tetap bisa); kejar lawan, tahan Sembur (tiap unsur beda), Melesat, Hindar, Tangkis, Terjang, dan satu jurus unsur. Lawan yang goyah bisa dilompati: duel di punggung naganya, kalau menang ia terlempar. Siapa pun yang terlempar bisa memanggil naganya sebelum jatuh terlalu dalam. Dua naga yang saling menerjang = adu cengkeram; dua semburan yang bertemu = adu semburan. Bilah bangkit penuh = Bangkit.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Angka terbang, tenaga, luka, semburan, jurus | `js/laga.js` (`K` = semua angka; satuan meter dan detik) |
| Adegan: adu cengkeram, adu semburan, lompat, duel di punggung, dijemput | `js/sinema.js` |
| Tingkat bot | `js/bot.js` (`TINGKAT`; `lincah` = kecepatan beloknya) |
| Bentuk naga | `js/rangka-naga.js` + `tools/pahat-naga.mjs` menjadi `aset/n-*.bin`; bahan dan geraknya `js/naga.js` |
| Penunggang | `js/penunggang.js`; badan dan posenya dari Adu Jurus lewat `tools/ambil-hero.js` (`js/pose-data.js` jangan diedit tangan) |
| Pulau, pohon, rumput, air terjun, laut awan, burung | `js/dunia.js`; dipahat `tools/pahat-pulau.mjs` dan `tools/pahat-pohon.mjs` |
| Langit dan awannya | `tools/langit.html`, dipanggang `tools/panggang-langit.js` menjadi `aset/langit-*.webp` |
| Partikel, petir, tebasan, bayangan susulan | `js/efek.js` |
| Bloom, berkas matahari, kabur kecepatan, getaran panas, ACES, nada | `js/pasca.js` |
| Mutu dan kelancaran | `js/mesin.js` |
| Kamera | `js/kamera.js`; arah pandang dan cara naga menyusulnya `kemudi()` di `js/kontrol.js` |
| Bilah, tombol, penanda lawan | `js/hud.js`, `style.css`; potongan gambarnya `aset/ui` (`tools/potong-ui.js`, letaknya `letak.json`) |
| Tombol sentuh, papan ketik, tetikus | `js/kontrol.js` |
| Menu, alur, misi, latihan, hasil | `js/utama.js` |
| Suara dan musik | resepnya `tools/resep-suara.js` (semuanya dihitung, tanpa rekaman), lalu `node tools/buat-suara.js CDP.js` menulis `audio/` dan letak tiap efek di `js/suara.js`; naikkan `?v=` mp3-nya |
| Sampul, ikon, layar pembuka | `tools/sampul.js` (dipotret dari dalam game), `ikon.svg` |

## Gampang terlewat
- `panaskan()` di `js/utama.js` menggambar semua bahan sekali waktu memuat, dan bahannya sengaja disimpan. Kalau dibuang, programnya disusun ulang di tengah permainan dan gamenya tersentak. Bahan atau efek baru harus ikut dipanaskan.
- `Mesin.mutu` tetap sejak dimuat; yang boleh turun di tengah jalan adalah `Mesin.rinci` dan ketajamannya. `?mutu=0..2` untuk mencoba.
- `#tirai` menutupi awal pertandingan sampai gambarnya lancar (paling lama 2,4 detik); selama itu waktunya ditahan.
- Jangan menganimasikan `filter` di HUD: tiap bingkai dihitung ulang dan membuat sentakan. Kilau tombol dan bilah memakai `::before` bergradasi dengan warna `--kl`.
- Kemudi: `f.arahK` (`y`, `p`) = arah pandang pemain, hanya ada selama ia terbang biasa. Naga membelok ke sana lewat `I.x` dan `I.y`, jadi batas beloknya tetap `K`. Selama tongkat dipakai terbalik: pandangan yang menyusul naga. Arahnya disamakan lagi dengan naga sesudah adegan, lahir lagi, atau pindah tempat (`f.lompatKamera`, atau `yaw` melompat). Bantuan membidik (`Laga.bantu`) waktu itu mendorong pandangannya, bukan naganya.
- Jari yang menahan tombol juga bisa menggeser kamera, jadi `#geser` harus tetap di bawah `#daerah` dan tombol.
- Petarung berstatus `adegan` milik `js/sinema.js`: bot melepas sasarannya dan peluru melewatinya. Adegan baru harus mengembalikan `st` ke `terbang`.
- Petir (`Efek.kilatan`) hanya bertambah tua waktu digambar, jadi menumpuk putih kalau simulasinya dimajukan tanpa menggambar.
- Isi bilah harus selalu dari angka `Laga`, dan jangan ada hiasan yang tampak seperti tombol.
- Di HP gamenya ada di dalam bingkai `datar.js`, jadi alat uji harus masuk ke bingkai itu.
- Kunci simpanan: `dragon-war` (ikut akun), `dragon-war-mutu`, `-sfx`, `-mus`, `-balik`, `-bantu`, `-peka`, `-geser` (milik perangkat).

## Keputusan pemilik
- Anime high fantasy yang sinematik: pulau melayang, awan berlapis seperti lukisan, naga bergaris tinta. Dunianya harus bagus; daun pohon Wildernest dianggap jelek dan tidak boleh terulang.
- Gerakan harus mulus, tidak kaku, dan tidak berulang-ulang.
- Kamera harus bisa digerakkan pemain, dan naganya mengikuti arah kamera.
- Tampilannya dari lembar UI pemilik. Semua yang tampak bisa ditekan harus berfungsi.
- Ledakan tidak boleh berupa cincin atau bola cahaya yang membesar.

## Mengetes
`node tools/uji.js ALAMAT CDP.js MODE TINGKAT NAGA KALI` = pertandingan penuh tanpa gambar (error, angka rusak, adegan tersangkut). `?uji=1` membuka `UJI` di konsol, `tools/lihat.html` = melihat naga, penunggang, dan pulau satu-satu. Tampilan: 844x390 dan 568x320.
