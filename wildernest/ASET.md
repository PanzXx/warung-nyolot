# Sumber aset Wildernest

| Aset | Sumber | Lisensi |
|---|---|---|
| Model, bulu, rangka, dan 20 animasi Phoenix | dibuat sendiri lewat `tools/pahat-phoenix.js` dan `js/gerak.js`, mengikuti gambar konsep dari pemilik | milik proyek |
| `api.webp` (lidah api, bulu emas, kilau) | dipotong dari lembar gambar pemilik, jadi partikel, bukan karakternya | milik proyek |
| `rinci.webp` saluran merah (rumput) | [Poly Haven, leafy_grass](https://polyhaven.com/a/leafy_grass) | CC0 |
| `rinci.webp` saluran hijau (batu) | [Poly Haven, rock_face_03](https://polyhaven.com/a/rock_face_03) | CC0 |
| `rinci.webp` saluran biru (kulit kayu) | [Poly Haven, bark_brown_02](https://polyhaven.com/a/bark_brown_02) | CC0 |
| `pbr.jpg` (normal dan kekasaran, tiga lapis) | Poly Haven: [forest_floor](https://polyhaven.com/a/forest_floor), [rock_face_03](https://polyhaven.com/a/rock_face_03), [bark_brown_02](https://polyhaven.com/a/bark_brown_02) | CC0 |
| `lib/three.min.js` | [Three.js](https://threejs.org) r188, hanya bagian yang dipakai (`tools/three-entri.js`) | MIT, `lib/LICENSE-three.txt` |
| Huruf judul | [Marcellus](https://fonts.google.com/specimen/Marcellus) | SIL OFL |
| Semua suara | dibuat langsung oleh `js/suara.js` | milik proyek |

`phoenix-lengkap.glb` = versi untuk dipindah ke mesin game lain (Unity, Unreal, Godot, Blender): tekstur PNG, tiga tingkat rincian (`Phoenix_LOD0..2`, tampilkan satu saja), dan 20 klip animasi (Idle, Walk, Perch, WingSpread, WingFold, Flap, Fly, FlyFast, Glide, TurnLeft, TurnRight, Ascend, Descend, Hover, Takeoff, Land, Call, PhoenixBurst, TransformIn, TransformOut). Game di folder ini tidak memuatnya.
