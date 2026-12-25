// Lima map. solids & props = bentuk tembok [x0, x1, y0, y1] (dipakai aturan main), theme = tampilan.
// Celah tengah (sekitar x = 0) harus terbuka karena penembak membidik dari sana.
const each = (list, skip = 1.2) => list.filter(s => s[3] >= skip).map(s => [s[0], s[1], s[3]]);

const MAPS = (() => {
  const ice = [[-8.6, -6.5, 0, 2.6], [-5.5, -3.3, 0, 3.1], [-2.5, -1.1, 0, 2.2], [1.1, 2.5, 0, 2.2], [3.3, 5.5, 0, 3.1], [6.5, 8.6, 0, 2.6]];
  const tomb = [[-8.4, -6.2, 0, 3], [-5.6, -4.6, 0, 1.35], [-4, -3.2, 0, 2.3], [-2.5, -1.5, 0, 1.35], [1.5, 2.5, 0, 1.35], [3.2, 4, 0, 2.3], [4.6, 5.6, 0, 1.35], [6.2, 8.4, 0, 3]];
  return [
    {
      id: 'pantai', name: 'Pantai', note: 'arena klasik', grav: 1, slip: false,
      solids: [[-7.6, -4.6, 0, 3], [-3.8, -1.1, 0, 3], [1.1, 3.8, 0, 3], [4.6, 7.6, 0, 3], [-4.6, -3.8, 2.6, 3], [3.8, 4.6, 2.6, 3]],
      caps: [[-7.6, -1.1, 3], [1.1, 7.6, 3]], foots: [[-7.6, -4.6], [-3.8, -1.1], [1.1, 3.8], [4.6, 7.6]],
      props: [{ kind: 'barrel', x: 4.2, w: .72, h: 1 }, { kind: 'crate', x: -4.2, w: .76, h: .7 }, { kind: 'crate', x: 8.5, w: 1, h: 1 }],
      theme: {
        sky: { a: '#4a78cf', b: '#ffa873', c: '#ffe0a3', sun: '#ffc163', amt: 1.25, stars: 0, dir: [-.36, .2, -1] },
        hemi: ['#fff0e2', '#b98a63', 1.85], light: ['#ffcf9c', 2.6], low: true,
        wall: { mortar: '#4b3324', cols: ['#b07f55', '#be8d62', '#a07050', '#b1794c', '#946a48', '#c59a6e', '#a88764'], hi: '#e2b78a', lo: '#6d472f', crack: 'rgba(45,22,12,.6)', moss: ['#6f8a2c', '#8ba637', '#57702a', '#a5bd4a'], rows: 8, per: 4, low: [.62, .56, .55] },
        cap: ['#a78a69', true], ground: { base: '#c98a45', strokes: ['rgba(120,66,26,.24)', 'rgba(244,190,110,.3)', 'rgba(90,46,18,.2)'], pebble: '#9c6231', edge: '#a9c24f', wet: '#8b6a4c' },
        water: { kind: 'sea', deep: '#1b5596', mid: '#3a8fc4', shal: '#6fd8c6', haze: '#ffd9a4', skyc: '#ffbd8a', foam: 1 },
        grass: ['#6f9a35', '#8bb443', '#5b8430'], rock: '#9c8f85', deco: 'pantai', dust: { n: 120, color: '#ffe6b0', size: .045, fall: -.006, sway: 1.8, blink: 1 }, swatch: ['#ffa873', '#3a8fc4', '#b07f55'],
      },
    },
    {
      id: 'es', name: 'Kutub Es', note: 'lantai licin!', grav: 1, slip: true,
      solids: ice, caps: each(ice), foots: ice,
      props: [{ kind: 'snowman', x: 6, w: .8, h: 1.45 }, { kind: 'mound', x: -6, w: .95, h: .75 }, { kind: 'iceblock', x: 2.9, w: .72, h: .9 }, { kind: 'iceblock', x: -9.2, w: .8, h: .8 }],
      theme: {
        sky: { a: '#3a86d6', b: '#a3d3f1', c: '#f9e3ea', sun: '#ffe2d0', amt: .8, stars: 0, dir: [-.3, .22, -1] },
        hemi: ['#eef6ff', '#b4cbe6', 1.9], light: ['#fff1e0', 2.2],
        wall: { mortar: '#e6f3fb', cols: ['#9fcdea', '#b7dbf1', '#88bddf', '#a9d4ec', '#7bb0d6', '#c8e6f5', '#96c5e3'], hi: '#f6fcff', lo: '#5f93be', crack: 'rgba(60,115,170,.5)', moss: ['#ffffff', '#f2f9ff', '#e4f1fb', '#ffffff'], rows: 6, per: 3, low: [.72, .84, .95] },
        cap: ['#f7fbff', false], ground: { base: '#e6eff8', strokes: ['rgba(140,178,216,.38)', 'rgba(255,255,255,.85)', 'rgba(110,152,200,.24)'], pebble: '#c0d4e6', edge: '#ffffff', wet: '#9cc6e2' },
        water: { kind: 'sea', deep: '#0c4777', mid: '#2380b4', shal: '#93e6ee', haze: '#eee6ee', skyc: '#c6e1f2', foam: .7 },
        grass: null, rock: '#a9bfd2', deco: 'es', weather: { n: 700, color: '#ffffff', size: .075, fall: .11, sway: .7, blink: 0 }, swatch: ['#f9e3ea', '#2380b4', '#b7dbf1'],
      },
    },
    {
      id: 'api', name: 'Gunung Api', note: 'nunduk di bawah jendela', grav: 1, slip: false,
      solids: [-1, 1].flatMap(s => [[1.1, 2.5, 0, 3], [3.4, 5.6, 0, 3], [6.6, 8.2, 0, 3], [2.5, 3.4, 0, 1.25], [2.5, 3.4, 2.1, 3], [5.6, 6.6, 0, 1.25], [5.6, 6.6, 2.1, 3]].map(([a, b, c, d]) => s > 0 ? [a, b, c, d] : [-b, -a, c, d])),
      caps: [[-8.2, -1.1, 3], [1.1, 8.2, 3]], foots: [[-8.2, -1.1], [1.1, 8.2]],
      props: [{ kind: 'barrel', x: -8.9, w: .72, h: 1 }, { kind: 'crate', x: 9.1, w: .9, h: .9 }],
      theme: {
        sky: { a: '#1b0c18', b: '#74221f', c: '#ff9145', sun: '#ff7a2a', amt: 1.1, stars: 0, dir: [.16, .1, -1] },
        hemi: ['#ffc09c', '#ff6a2a', 1.55], light: ['#ffd9b0', 2.1],
        wall: { mortar: '#241519', cols: ['#6a5a62', '#78666c', '#5c4f58', '#6f5e64', '#544850', '#84726f', '#63555d'], hi: '#a08a88', lo: '#392c33', crack: '#ff6a1a', moss: null, rows: 7, per: 3, low: [.95, .6, .5], glow: 1 },
        cap: ['#6b5a5c', true], ground: { base: '#5d4e50', strokes: ['rgba(20,10,12,.4)', 'rgba(150,126,120,.35)', 'rgba(20,10,12,.3)'], pebble: '#3a2f33', edge: '#7a6560', wet: '#ff8a4a' },
        water: { kind: 'lava', deep: '#2a0d0c', mid: '#ff5312', shal: '#ffd34a', haze: '#ff8a40', skyc: '#5a1a14', foam: 0 },
        grass: null, rock: '#40343a', deco: 'api', weather: { n: 420, color: '#ffa23c', size: .07, fall: -.09, sway: 1.1, blink: 1 }, swatch: ['#74221f', '#ff5312', '#5c4f58'],
      },
    },
    {
      id: 'kuburan', name: 'Kuburan', note: 'nisannya pendek, jongkok!', grav: 1, slip: false,
      solids: tomb, caps: each(tomb), foots: tomb,
      props: [{ kind: 'pumpkin', x: -9.1, w: .85, h: .7 }, { kind: 'coffin', x: 9.1, w: .8, h: 1.5 }, { kind: 'pumpkin', x: 2.85, w: .5, h: .42 }],
      signs: [[-5.1, 'SKILL'], [-2, 'SINYAL'], [2, 'MENTAL'], [5.1, 'HARGA DIRI']],
      theme: {
        sky: { a: '#0b1034', b: '#2d3f78', c: '#86b8a4', sun: '#dfeaff', amt: .55, stars: .6, dir: [-.12, .2, -1] },
        hemi: ['#a8c0f0', '#4a5a48', 1.7], light: ['#d2e2ff', 2],
        wall: { mortar: '#2c3434', cols: ['#7a8583', '#8b9591', '#6b7775', '#818b88', '#626e6c', '#98a29d', '#74807d'], hi: '#bcc7c2', lo: '#465150', crack: 'rgba(20,28,28,.6)', moss: ['#3f5a32', '#4f6e3a', '#314a2a', '#5c7c42'], rows: 7, per: 3, low: [.52, .6, .57] },
        cap: ['#7f8b88', true], ground: { base: '#65643f', strokes: ['rgba(30,36,18,.4)', 'rgba(140,150,86,.32)', 'rgba(70,44,28,.4)'], pebble: '#4b4a38', edge: '#7ba058', wet: '#4a5a42' },
        water: { kind: 'sea', deep: '#0c2529', mid: '#1c4c47', shal: '#4c8a60', haze: '#86b8a4', skyc: '#5f9296', foam: .3 },
        grass: ['#4d6b33', '#5f7f3e', '#3c5729'], rock: '#5c6664', deco: 'kuburan', weather: { n: 90, color: '#d8ff6a', size: .1, fall: -.012, sway: 2.2, blink: 1 }, swatch: ['#2d3f78', '#1c4c47', '#7a8583'],
      },
    },
    {
      id: 'bulan', name: 'Bulan', note: 'gravitasi rendah', grav: .3, slip: false,
      solids: [[-8.4, -6, 0, 2.8], [-5.1, -3.8, 0, 1.4], [-3.1, -1.1, 0, 2.8], [1.1, 2, 0, 2.8], [2, 2.8, 0, 1.25], [2, 2.8, 2.05, 2.8], [2.8, 3.8, 0, 2.8], [4.6, 5.6, 0, 1.4], [6.3, 8.4, 0, 2.8]],
      caps: [[-8.4, -6, 2.8], [-5.1, -3.8, 1.4], [-3.1, -1.1, 2.8], [1.1, 3.8, 2.8], [4.6, 5.6, 1.4], [6.3, 8.4, 2.8]], foots: [[-8.4, -6], [-5.1, -3.8], [-3.1, -1.1], [1.1, 3.8], [4.6, 5.6], [6.3, 8.4]],
      props: [{ kind: 'canister', x: -3.45, w: .54, h: 1 }, { kind: 'canister', x: 4.2, w: .54, h: 1 }, { kind: 'pod', x: 9.2, w: .9, h: .9 }],
      theme: {
        sky: { a: '#03040c', b: '#080b20', c: '#161d40', sun: '#ffffff', amt: 0, stars: 1, dir: [-.42, .3, -1] },
        hemi: ['#b4c0ff', '#777b94', 1.45], light: ['#ffffff', 2.9],
        wall: { mortar: '#454b60', cols: ['#c9ced8', '#d9dde4', '#b9bfcb', '#f0903a', '#aab1bf', '#e4e7ec', '#b1b8c6'], hi: '#ffffff', lo: '#8088a0', crack: 'rgba(60,66,90,.45)', moss: null, rows: 4, per: 2, rivets: true, low: [.68, .7, .8] },
        cap: ['#8c94aa', false], ground: { base: '#989ca9', strokes: ['rgba(60,64,80,.3)', 'rgba(220,223,235,.32)', 'rgba(45,48,62,.25)'], pebble: '#6c7080', edge: '#b0b4c0', wet: '#8f93a1' },
        water: { kind: 'moon', deep: '#4c5060', mid: '#8b8f9d', shal: '#a9adba', haze: '#161d40', skyc: '#0a0e24', foam: 0 },
        grass: null, rock: '#7d8190', deco: 'bulan', swatch: ['#080b20', '#8b8f9d', '#f0903a'],
      },
    },
  ];
})();
const mapById = id => MAPS.find(m => m.id === id) || MAPS[0];
