// Enam belas petarung. asli = tinggi model Ara (meter), tinggi = tinggi di game. Angka 1 sampai 10.
// gaya: jalanan, tendang, gulat, brutal, kunci (menentukan kuda-kuda, rangkaian pukulan, dan bantingan)
const PETARUNG = [
  { id: 'raka', nama: 'Raka', julukan: 'Sikut Kota', gaya: 'kunci', asli: 1.952, tinggi: 1.84, tenaga: 6, laju: 8, tahan: 6, gulat: 8 },
  { id: 'bongkar', nama: 'Bongkar', julukan: 'Tukang Runtuh', gaya: 'brutal', asli: 2.351, tinggi: 2.06, tenaga: 10, laju: 3, tahan: 10, gulat: 7 },
  { id: 'titus', nama: 'Titus', julukan: 'Beban Mati', gaya: 'gulat', asli: 2.143, tinggi: 1.95, tenaga: 9, laju: 4, tahan: 8, gulat: 9 },
  { id: 'deon', nama: 'Deon', julukan: 'Raja Blok', gaya: 'jalanan', asli: 2.102, tinggi: 1.89, tenaga: 7, laju: 6, tahan: 7, gulat: 6 },
  { id: 'viktor', nama: 'Viktor', julukan: 'Blok Sembilan', gaya: 'brutal', asli: 2.037, tinggi: 1.88, tenaga: 8, laju: 6, tahan: 7, gulat: 6 },
  { id: 'nihil', nama: 'Nihil', julukan: 'Tanpa Muka', gaya: 'gulat', asli: 1.934, tinggi: 1.8, tenaga: 6, laju: 9, tahan: 5, gulat: 8 },
  { id: 'saskia', nama: 'Saskia', julukan: 'Garis Finis', gaya: 'tendang', asli: 1.886, tinggi: 1.76, tenaga: 6, laju: 9, tahan: 5, gulat: 5 },
  { id: 'rustam', nama: 'Rustam', julukan: 'Serigala Debu', gaya: 'jalanan', asli: 1.932, tinggi: 1.83, tenaga: 7, laju: 6, tahan: 8, gulat: 6 },
  { id: 'kirana', nama: 'Kirana', julukan: 'Tendangan Senja', gaya: 'tendang', asli: 1.691, tinggi: 1.72, tenaga: 6, laju: 10, tahan: 4, gulat: 5 },
  { id: 'mara', nama: 'Mara', julukan: 'Repetisi Terakhir', gaya: 'gulat', asli: 1.854, tinggi: 1.8, tenaga: 7, laju: 7, tahan: 6, gulat: 8 },
  { id: 'bobo', nama: 'Bobo', julukan: 'Badut Pasar', gaya: 'jalanan', asli: 2.003, tinggi: 1.85, tenaga: 7, laju: 5, tahan: 8, gulat: 6 },
  { id: 'marko', nama: 'Don Marko', julukan: 'Tuan Tanah', gaya: 'brutal', asli: 2.087, tinggi: 1.92, tenaga: 9, laju: 3, tahan: 9, gulat: 7 },
  { id: 'romeo', cat: '#a8325c', nama: 'Romeo', julukan: 'Jas Delima', gaya: 'tendang', asli: 2.090, tinggi: 1.86, tenaga: 6, laju: 8, tahan: 5, gulat: 5 },
  { id: 'togar', nama: 'Togar', julukan: 'Sersan', gaya: 'kunci', asli: 1.990, tinggi: 1.84, tenaga: 7, laju: 6, tahan: 8, gulat: 8 },
  { id: 'jarwo', nama: 'Jarwo', julukan: 'Mandor', gaya: 'jalanan', asli: 1.949, tinggi: 1.8, tenaga: 8, laju: 5, tahan: 8, gulat: 7 },
  { id: 'malik', nama: 'Malik', julukan: 'Tiang Listrik', gaya: 'tendang', asli: 2.424, tinggi: 2.05, tenaga: 7, laju: 7, tahan: 6, gulat: 5 },
];
const TENTANG = Object.fromEntries(PETARUNG.map(p => [p.id, p]));
