// Kostum. Bisa dipilih bebas, tidak ada yang dijual.
const SKINS = [
  { id: 'kasual', voice: 1.14, name: 'Kasual', skin: '#f2bd94', hair: '#2b1a17', top: '#fbfaf5', bottom: '#fbfaf5', legs: '#f2bd94', shoe: '#ffffff', arm: '#f2bd94', hat: 'bun', skirt: true },
  { id: 'jelajah', voice: 1, name: 'Penjelajah', skin: '#eab088', hair: '#b5702c', top: '#fff3d6', bottom: '#a34a28', legs: '#a34a28', shoe: '#5b2f1c', arm: '#eab088', hat: 'straw' },
  { id: 'hansip', voice: 0.9, name: 'Hansip', skin: '#c98a5e', hair: '#1c1512', top: '#4f7a3a', bottom: '#3d5f2e', legs: '#3d5f2e', shoe: '#1b1b1b', arm: '#4f7a3a', hat: 'cap' },
  { id: 'bapak', voice: 0.82, name: 'Bapak Sarung', skin: '#c98a5e', hair: '#1c1512', top: '#fdfdfd', bottom: '#8c2f4b', legs: '#8c2f4b', shoe: '#6a4630', arm: '#c98a5e', hat: 'peci', skirt: true, long: true },
  { id: 'ninja', voice: 1.05, name: 'Ninja', skin: '#eab088', hair: '#23232e', top: '#2d2d3d', bottom: '#23232e', legs: '#23232e', shoe: '#c22f35', arm: '#2d2d3d', hat: 'ninja' },
  { id: 'pocong', voice: 0.72, name: 'Pocong', skin: '#9fb39a', hair: '#efeee4', top: '#efeee4', bottom: '#efeee4', legs: '#efeee4', shoe: '#efeee4', arm: '#efeee4', hat: 'pocong', skirt: true, long: true },
];
const CLOWN = { id: 'badut', voice: 1.3, name: 'Badut', skin: '#fff4ec', hair: '#ff5a2a', top: '#ffd23c', bottom: '#2f7de0', legs: '#2f7de0', shoe: '#e0243c', arm: '#ff7fb5', hat: 'badut' };
SKINS.push(CLOWN);
// Emak yang keluar rumah kalau kacanya pecah
const EMAK = { id: 'emak', voice: 1.35, name: 'Emak', skin: '#e0a377', hair: '#1c1512', top: '#e8559a', bottom: '#e8559a', legs: '#e0a377', shoe: '#2f7de0', arm: '#e0a377', hat: 'rol', skirt: true, long: true };
const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];

