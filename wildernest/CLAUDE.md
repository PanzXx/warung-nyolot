# Wildernest

Jelajah hutan 3D 1 sampai 4 orang. Pemain mulai sebagai roh hutan kecil, lalu berubah menjadi Phoenix, terbang bebas, dan hinggap di pohon raksasa. Tidak ada menang atau kalah. Three.js lokal, PeerJS, tanpa build. Di `games.js` diberi `santai: true`, jadi tidak tampil di rekor Profil dan tidak memanggil `Sosial.hasil`. `akun.js` dipakai supaya bisa mengajak teman; belum ada progres yang disimpan. Sampul (`cover.svg`, `cover.webp`, `pembuka.webp`) adalah potret dari dalam game: latar dan burungnya dipisah supaya bisa bergerak.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Bentuk, bulu, warna Phoenix | `tools/pahat-phoenix.js`, lalu `node tools/pahat-phoenix.js` (tambah `lengkap` untuk `phoenix-lengkap.glb`) dan naikkan `?v=` glb di `js/main.js` |
| Tulang | `js/rangka.js` (depan = +Z, kiri = +X, akhiran K kiri, N kanan) |
| Animasi | `js/gerak.js`: tiap klip mengisi sudut sendi; dicampur sebagai angka, baru dijadikan putaran tulang |
| Pilihan animasi, bahan bulu, ekor yang tertinggal | `js/phoenix.js` |
| Rasa terbang, mendarat, hinggap | `js/terbang.js` (`K` = semua angka) |
| Letak pohon, danau, pulau, dahan tempat hinggap | `js/bumi.js` (hitungan murni, dipakai juga oleh tes) |
| Tampilan dunia | `js/alam.js` |
| Partikel dan jejak ujung sayap | `js/api.js`; kapan munculnya: `kejadian` dan `terus` di `js/main.js` |
| Wujud roh, tombol dan kamera, suara, jaringan | `js/roh.js`, `js/kontrol.js`, `js/suara.js`, `js/net.js` |

## Gampang terlewat
- Jaringan hanya mengirim keadaan (26 byte, 15 kali per detik) dan nomor aksi terakhir. Animasi, bulu, dan efek dihitung ulang di tiap perangkat oleh kode yang sama. Jangan mengirim tulang.
- `Burung.main(klip, mulai)`: peralihan memakai umur sendiri (`u`), jadi klip boleh dimulai dari tengah tanpa menyentak.
- Daun dan dahan antara kamera dan pemain dilubangi lewat `uPemain` di `js/alam.js`.
- Mutu 0 hemat, 1 sedang (bawaan HP), 2 tinggi (`wildernest-mutu`). Resolusi menyesuaikan sendiri dari waktu tiap gambar.
- Ledakan tidak boleh berupa cincin atau bola cahaya yang membesar; pakai percikan, lidah api, dan bulu.
- Kunci simpanan: `wildernest-nama`, `wildernest-mutu`, `wildernest-bisu`. `PREFIX` room `wildernest-v1-`, naikkan kalau isi paket berubah.

## Mengetes
`node tools/uji.js` = fisika terbang, 145 tempat hinggap, tabrakan, batas dunia (di bawah satu detik). Tampilan: buka lewat server lokal; `window.WN` hanya ada di `localhost`.
