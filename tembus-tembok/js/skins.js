const SKINS = [
  { id: 'kasual', voice: 1.14, name: 'Kasual', price: 0, skin: '#f2bd94', hair: '#2b1a17', top: '#fbfaf5', bottom: '#fbfaf5', legs: '#f2bd94', shoe: '#ffffff', arm: '#f2bd94', hat: 'bun', skirt: true },
  { id: 'jelajah', voice: 1, name: 'Penjelajah', price: 40, skin: '#eab088', hair: '#b5702c', top: '#fff3d6', bottom: '#a34a28', legs: '#a34a28', shoe: '#5b2f1c', arm: '#eab088', hat: 'straw' },
  { id: 'hansip', voice: 0.9, name: 'Hansip', price: 80, skin: '#c98a5e', hair: '#1c1512', top: '#4f7a3a', bottom: '#3d5f2e', legs: '#3d5f2e', shoe: '#1b1b1b', arm: '#4f7a3a', hat: 'cap' },
  { id: 'bapak', voice: 0.82, name: 'Bapak Sarung', price: 120, skin: '#c98a5e', hair: '#1c1512', top: '#fdfdfd', bottom: '#8c2f4b', legs: '#8c2f4b', shoe: '#6a4630', arm: '#c98a5e', hat: 'peci', skirt: true, long: true },
  { id: 'ninja', voice: 1.05, name: 'Ninja', price: 180, skin: '#eab088', hair: '#23232e', top: '#2d2d3d', bottom: '#23232e', legs: '#23232e', shoe: '#c22f35', arm: '#2d2d3d', hat: 'ninja' },
  { id: 'pocong', voice: 0.72, name: 'Pocong', price: 250, skin: '#9fb39a', hair: '#efeee4', top: '#efeee4', bottom: '#efeee4', legs: '#efeee4', shoe: '#efeee4', arm: '#efeee4', hat: 'pocong', skirt: true, long: true },
];
// Kostum hukuman, tidak dijual
const CLOWN = { id: 'badut', voice: 1.3, name: 'Badut', skin: '#fff4ec', hair: '#ff5a2a', top: '#ffd23c', bottom: '#2f7de0', legs: '#2f7de0', shoe: '#e0243c', arm: '#ff7fb5', hat: 'badut' };
const skinById = id => id === 'badut' ? CLOWN : SKINS.find(s => s.id === id) || SKINS[0];

// Selebrasi tiap +1 poin. Urutan harus sama di kedua pemain.
const CELES = [
  { e: '🕺', name: 'Joget', t: ['GAMPANG BANGET!', 'MAKASIH POINNYA!', 'LAGI DONG!', 'SA TAMPUNG KO, {b}!', 'KACUNG LU, {b}!', 'UNJUK KEBOLEHAN DULU!'] },
  { e: '😎', name: 'Dab', t: ['DUDUK MANIS, DEK', 'SKILL ISSUE!', 'BELAJAR DULU YA', 'GUA KASIH PAHAM, {b}', 'HOKI? INI SKILL, KROCO', 'LAWANNYA GAK BERES'] },
  { e: '🤣', name: 'Ngakak', t: ['NGAKAK SAMPE GULING!', 'KOK DIEM AJA?', 'LAWAK BANGET MATINYA', 'BISA MAIN GAK LU, {b}?', 'AMBATUKAMM!', 'LUCU BANGET LOH YA!'] },
  { e: '😭', name: 'Nangis', t: ['CUP CUP, NANGIS YA?', 'HUHU KASIHAN', 'MAU TISU?', 'SUREND DEK, {b}', '{b} HANYA BISA TERSENYUM'] },
  { e: '🚁', name: 'Heli', t: ['TERBANG DULU BOS!', 'LEVEL KITA BEDA', 'DADAH DARI ATAS', 'SA TAMPUNG DEMII!', 'NGAWI KELIHATAN DARI SINI'] },
  { e: '👋', name: 'Dadah', t: ['DADAH BEBAN!', 'PULANG SANA', 'SAMPAI KETEMU DI TANAH', 'BAWAK LATAK, {b}!', 'KROCO PULANG SANA', 'HAMBA PENAT. PULANG SANA'] },
];
