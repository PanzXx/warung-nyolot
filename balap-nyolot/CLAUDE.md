# Balap Nyolot: panduan untuk AI

Balapan pesawat melayang 3D sekitar 1.000 km/jam, tiga lintasan (Gurun Rongsokan, Ngarai Kapur, Rimba Basah). Lawan bot, teman online sampai 4 orang, atau Sendirian melawan bayangan rekor. Terinspirasi video sebuah game browser; jangan memakai nama atau asetnya.

## Ubah apa, buka mana
| Mau ubah | Buka |
|---|---|
| Laju, boost, tabrakan, nyerempet | `js/aturan.js` (angka di `K`) |
| Bentuk lintasan dan letak rintangan | `js/lintasan.js` |
| Rasa tombol panah | `js/setir.js`; sentuhan dan papan ketik di `js/kontrol.js` |
| Bot | `js/bot.js` |
| Emak, ayam, jemuran | `js/gangguan.js` |
| Setelan grafis dan kenyamanan, Auto | `js/grafis.js` |
| Shader, blur, bloom | `js/gl.js`; kamera dan mutu di `js/panggung.js` |
| Suasana tiap lintasan | `js/tema-*.js`; perakit dunianya `js/alam.js` |
| Pesawat, serpihan, garasi | `js/pesawat.js`, `js/efek.js`, `js/gaya.js` |
| Putaran balapan dan HUD | `js/main.js`; menu, room, hasil di `js/menu.js` |
| Sambungan | `js/net.js`; bayangan rekor di `js/bayang.js` |
| Kalimat dan suara | `js/kata.js`, `js/sfx.js`, `tools/` |

Setelah mengubah berkas, naikkan `?v=` di `index.html`. Asal aset ada di `ASET.md`; aset baru harus CC0 dan dicatat di sana.

## Yang gampang terlewat
- `aturan.js`, `lintasan.js`, `setir.js`, dan `bot.js` murni dan jalan di Node. Ubah angka = simulasikan dulu.
- **Grafis tidak pernah menyentuh fisika.** Setelannya di kunci `balap-grafis`, bayangan rekor di `balap-bayang`; keduanya milik perangkat, tidak ikut akun.
- Auto menebak dari perangkat, mengukur, lalu menurunkan resolusi dulu baru efek.
- Gangguan dihitung dari waktu dan `seed`, tidak dikirim.
- Online berbentuk bintang: tamu tersambung ke pembuat room. Kalau fisika, lintasan, atau isi paket berubah, naikkan `PREFIX` di `js/net.js` (sekarang v1).
- `lib/three.min.js` hanya berisi bagian Three.js yang dipakai; daftarnya di `tools/three-entri.js`.

## Keputusan pemilik
- Belok memakai dua tombol panah kiri dan kanan, bukan joystick atau setir geser.
- Grafik HD dengan pilihan Auto dan Custom.
- Serunya dari kemampuan main: tanpa kotak hadiah acak dan tanpa tantangan harian.
