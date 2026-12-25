// Kostum, jenis panah, dan pangkat. Semuanya cuma tampilan, tidak menambah kekuatan.
// robe = rok atau sarung ('pendek' sampai lutut, 'panjang' sampai kaki)
const SKINS = [
  { id: 'kasual', voice: 1.14, name: 'Kasual', skin: '#f2bd94', hair: '#2b1a17', top: '#fbfaf5', legs: '#f2bd94', shoe: '#ffffff', arm: '#f2bd94', robe: 'pendek', cloth: '#fbfaf5' },
  { id: 'jelajah', voice: 1, name: 'Penjelajah', skin: '#eab088', hair: '#b5702c', top: '#fff3d6', legs: '#a34a28', shoe: '#5b2f1c', arm: '#eab088', belt: '#5b2f1c' },
  { id: 'hansip', voice: .9, name: 'Hansip', skin: '#c98a5e', hair: '#1c1512', top: '#4f7a3a', legs: '#3d5f2e', shoe: '#1b1b1b', arm: '#4f7a3a', belt: '#1b1b1b' },
  { id: 'bapak', voice: .82, name: 'Bapak Sarung', skin: '#c98a5e', hair: '#1c1512', top: '#fdfdfd', legs: '#8c2f4b', shoe: '#6a4630', arm: '#c98a5e', robe: 'panjang', cloth: '#8c2f4b' },
  { id: 'ninja', voice: 1.05, name: 'Ninja', skin: '#eab088', hair: '#23232e', top: '#3a3a52', legs: '#2d2d40', shoe: '#c22f35', arm: '#3a3a52', belt: '#c22f35' },
  { id: 'pocong', voice: .72, name: 'Pocong', skin: '#9fb39a', hair: '#efeee4', top: '#efeee4', legs: '#efeee4', shoe: '#efeee4', arm: '#efeee4', robe: 'panjang', cloth: '#efeee4', hop: true },
  { id: 'badut', voice: 1.3, name: 'Badut', skin: '#fff4ec', hair: '#ff5a2a', top: '#ffd23c', legs: '#2f7de0', shoe: '#e0243c', arm: '#ff7fb5', belt: '#e0243c' },
];
const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];

// Pangkat dari XP, urut dari bawah. Tiap pangkat membuka satu jenis panah (urutannya sama)
const RANKS = [[0, 'Kroco'], [60, 'Kacung'], [160, 'Tukang Parkir'], [320, 'Hansip'], [550, 'Preman Pasar'], [850, 'Jawara Kampung'], [1250, 'Pemburu'], [1800, 'Pendekar'], [2600, 'Sultan Panah'], [4000, 'Dewa Panah']];
const ARROWS = [['kayu', 'Kayu biasa'], ['lidi', 'Sapu lidi'], ['sate', 'Sate ayam'], ['pentung', 'Pentungan hansip'], ['ikan', 'Ikan asin'], ['cabe', 'Cabe rawit'], ['elang', 'Bulu elang'], ['keris', 'Keris'], ['emas', 'Emas batangan'], ['petir', 'Petir']];
const rankOf = xp => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; return i; };
