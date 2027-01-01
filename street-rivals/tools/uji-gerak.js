// Memeriksa animasi tanpa browser: rangka aslinya dihitung, lalu dicari tangan yang melar, bahu terpuntir, kaki meluncur, badan tembus, dan lompatan pose.
//   node tools/uji-gerak.js laga [detik] [tingkat bot] [seed]      16 pasangan petarung, empat proses, kira-kira 10 detik
//   node tools/uji-gerak.js pasang "viktor,raka titus,kirana" [id gerakan ...]   semua (atau beberapa) gerakan berdua
// Ukurannya dibaca dari tools/lab.html, jadi yang dihitung di sini sama dengan yang dilihat di sana.
const fs = require('fs'), path = require('path'), vm = require('vm'), { fork } = require('child_process'), G = path.join(__dirname, '..'), g = globalThis, diam = () => {};
const PASANGAN = 'viktor,raka bongkar,bobo mara,togar saskia,titus kirana,jarwo malik,deon romeo,nihil rustam,marko raka,bongkar bobo,mara togar,saskia titus,kirana jarwo,malik deon,romeo nihil,rustam marko,viktor'.split(' ');
function lab() {
  const el = () => ({ style: {}, append: diam, appendChild: diam, setAttribute: diam, addEventListener: diam, getContext: () => null }), baca = f => fs.readFileSync(path.join(G, f), 'utf8');
  g.self = g.window = g; g.document = { body: el(), createElement: el, createElementNS: el, addEventListener: diam };
  const jalan = (f, kode) => vm.runInThisContext((kode ?? baca(f)).replace(/^const (Gerak|Pasang|Rig|Rekam|Raga|Laga|Tampil|TENTANG|PETARUNG|Bot) =/gm, 'globalThis.$1 =').replace(/^const /gm, 'var '), { filename: f });
  jalan('lib/three.min.js');
  // tekstur dibuang dari GLB supaya pemuatnya tidak butuh browser
  const polos = b => { const n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n).toString()), buang = o => { for (const k in o) if (/Texture$/.test(k)) delete o[k]; }, jauh = x => !/texture|webp|basisu/i.test(x); delete J.images; delete J.textures; delete J.samplers; for (const m of J.materials || []) { buang(m); buang(m.pbrMetallicRoughness || {}); delete m.extensions; } J.extensionsUsed = (J.extensionsUsed || []).filter(jauh); J.extensionsRequired = (J.extensionsRequired || []).filter(jauh); let s = Buffer.from(JSON.stringify(J)); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 32)]); const isi = b.slice(20 + n), h = Buffer.from(b.slice(0, 20)); h.writeUInt32LE(20 + s.length + isi.length, 8); h.writeUInt32LE(s.length, 12); return Buffer.concat([h, s, isi]); };
  const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), berkas = u => path.join(G, String(u).split('?')[0]);
  THREE.GLTFLoader.prototype.load = function (u, ok, _, no) { this.parse(ab(polos(fs.readFileSync(berkas(u)))), '', ok, no); };
  g.fetch = async u => { const b = fs.readFileSync(berkas(u)); return { ok: true, status: 200, arrayBuffer: async () => ab(b), json: async () => JSON.parse(b.toString()) }; };
  g.Palsu = class { constructor() { this.domElement = el(); this.shadowMap = {}; for (const n of ['setPixelRatio', 'setSize', 'setScissorTest', 'setViewport', 'setScissor', 'setClearColor', 'render', 'clear']) this[n] = diam; } };
  for (const f of ['data', 'rig', 'rekam', 'gerak', 'pasang', 'raga', 'laga', 'tampil', 'bot']) jalan(`js/${f}.js`);
  jalan('lab', baca('tools/lab.html').match(/<script>\r?\n([\s\S]*?)<\/script>/)[1].replace(/new T.WebGLRenderer\([^)]*\)/g, 'new Palsu()').replace(/^let /gm, 'var ').replace(/^(async )?function (\w+)/gm, 'globalThis.$2 = $1function $2'));
}
const tulis = (D, n) => D.sort((x, y) => y.v / y.b * Math.log(1 + y.n) - x.v / x.b * Math.log(1 + x.n)).slice(0, n).forEach(d => console.log(d.v.toFixed(2).padStart(7), String(d.n).padStart(5), d.k.padEnd(56), d.w));

async function bagian(daftar, detik, tingkat, seed) { // bot lawan bot; tiap anomali dicatat bersama keadaan dan bingkainya
  lab(); const H = {}, J = [{ k: '', d: '', t: 0 }, { k: '', d: '', t: 0 }]; let kini = '';
  const ket = i => { const f = L.f[i], p = L.ps; return p && f.st === 'pasang' ? `berdua ${p.id}${p.jenis === 'gerak' ? '' : ' ' + p.jenis} ${i === p.a ? 'penyerang' : 'korban'}` : f.st + (f.g && f.g.id ? ' ' + f.g.id : ''); };
  g.catat = (n, v, b, t) => { if (!(v > b)) return; const i = n[1] === ':' ? +(n[0] === 'b') : -1, k = i < 0 ? n.replace('tembus_', 'tembus ') + ' | ' + ket(0) + (L.ps ? '' : ' + ' + ket(1)) : n.slice(2) + ' | ' + ket(i) + (J[i].t < 9 && /loncat|mustahil|puntir/.test(n) ? ' <= ' + J[i].d : ''), h = H[k] || (H[k] = { v: 0, b: b || 15, n: 0, w: '' }); h.n++; if (v > h.v) { h.v = v; h.w = `${kini} t${t} @${L.ps ? L.ps.t : L.f[Math.max(0, i)].t}`; } };
  const arena = { R: 5.3, tepi: (x, z) => { const a = Math.abs(Math.atan2(x, z)); return a > .9 && a < 2.1 ? 'pagar' : 'tembok'; }, benda: [{ no: 0, x: 3, z: 2, r: .5 }] };
  for (const p of daftar) { await siap(...p.split(',')); let s = seed, t = 0; while (t < detik * 60) { mulai(2.2, s, arena); const g0 = PG.gambar.bind(PG); PG.gambar = (a, b) => { for (const i of [0, 1]) { const k = ket(i), j = J[i]; if (k !== j.k) { j.d = j.k; j.k = k; j.t = 0; } else j.t++; } return g0(a, b); }; const O = [new Bot.Otak(tingkat, s + 5), new Bot.Otak(tingkat, s * 3 + 11)]; kini = p + '#' + s++; for (let sisa = 70; t < detik * 60 && sisa; t++) { langkah(l => [O[0].pikir(l, 0), O[1].pikir(l, 1)]); if (L.fase === 'usai') sisa--; } } }
  return H;
}
async function pasang(daftar, ids) { // gerakan berdua satu per satu: hanya yang lewat batas yang ditulis
  lab(); const B = { mustahil: .1, tangan_kurang: .06, kaki_kurang: .05, gelang: 70, puntir_bahu: 128, puntir_paha: 85, kaki_tenggelam: .04, tangan_tenggelam: .04, kepala_tenggelam: .03, pinggul_tenggelam: .03, kaki_meluncur: 2.6, loncat: 45, pinggul_loncat: 9.5, tembus: .1 };
  for (const p of daftar) { await siap(...p.split(',')); for (const id of ids.length ? ids : Object.keys(Pasang.P)) { const o = berdua(id, { kol: 4, w: 8, h: 8, lihat: 4 }).o, r = []; for (const k in o) { const m = String(o[k]).match(/^([\d.]+)@(\d+) x(\d+)$/), q = k.replace(/^[ab]:/, ''), j = Object.keys(B).filter(x => q.startsWith(x)).sort((a, b) => b.length - a.length)[0]; if (m && j && +m[1] > B[j] && (+m[3] > 1 || /loncat/.test(j))) r.push([+m[1] / B[j], `${k} ${m[1]}@${m[2]} x${m[3]}`]); } if (r.length) console.log(p.padEnd(16), id.padEnd(15), r.sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]).join(' | ')); } }
}
const [, , mode = 'laga', ...A] = process.argv;
if (mode === 'anak') bagian(JSON.parse(A[0]), +A[1], +A[2], +A[3]).then(H => process.send(H, () => process.exit()));
else if (mode === 'pasang') pasang((A[0] || 'viktor,raka bongkar,bobo saskia,titus titus,kirana').split(' '), A.slice(1));
else { const H = {}, S = {}; let sisa = 4; for (let i = 0; i < 4; i++) fork(__filename, ['anak', JSON.stringify(PASANGAN.filter((_, n) => n % 4 === i)), A[0] || 60, A[1] || 2, A[2] || 1]).on('message', D => { for (const k in D) { const h = H[k] || (H[k] = { ...D[k], v: 0, n: 0, k }); h.n += D[k].n; if (D[k].v > h.v) { h.v = D[k].v; h.w = D[k].w; } } }).on('exit', c => { if (c) console.log('GAGAL: satu bagian berhenti dengan kode', c); if (--sisa) return; for (const k in H) { const q = k.split(' ')[0].replace(/_(ki|ka)$|_(Left|Right).*|_(Hips|Head|Neck|Spine\d?)$/, ''), s = S[q] || (S[q] = [0, 0]); s[0] += H[k].n; s[1] = Math.max(s[1], H[k].v); } console.log('jumlah bingkai yang lewat batas dan nilai terburuknya, dari', 16 * 60 * (A[0] || 60), 'bingkai'); for (const [k, [n, v]] of Object.entries(S).sort((a, b) => b[1][0] - a[1][0])) console.log(k.padEnd(20), String(n).padStart(6), v.toFixed(2).padStart(8)); console.log('\nterburuk, jumlah bingkai, apa | keadaan, kapan'); tulis(Object.values(H), 30); }); }
