// Gambar pratinjau link (WhatsApp, Telegram, Discord): membuat pratinjau.jpg 1200x630 dan mengisi tag og di index.html halaman depan dan semua game.
// Jalankan: node tools/pratinjau.js            semua halaman
//           node tools/pratinjau.js catur      satu halaman ("depan" = halaman depan)
// Butuh Chrome dan ffmpeg. Ulangi setelah mengubah cover.svg atau menambah game. Game baru: tambahkan kalimatnya di KATA.
// ALAMAT = alamat situs yang sudah online, diakhiri garis miring. WhatsApp hanya mau memuat gambar dari alamat lengkap, jadi selama ini kosong gambarnya belum tentu muncul.
const ALAMAT = 'https://panzxx.github.io/warung-nyolot/';
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const AKAR = path.join(__dirname, '..'), CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', GAMES = new Function(fs.readFileSync(path.join(AKAR, 'games.js'), 'utf8') + ';return GAMES')();
// [judul di chat, kalimat di bawahnya, 'bawah' kalau label "Kamu ditantang!" di pojok atas menutupi muka]
const KATA = {
  depan: ['Warung Nyolot: game buat ngeselin teman', 'Sepuluh game gratis di browser. Kirim linknya, lalu bikin temanmu kesal.'],
  'archery-duel': ['Archery Duel: bisa main gak lu?', 'Temanmu sudah narik busur. Buka link ini untuk duel panah.'],
  penalti: ['Penalti Nyolot: berani adu penalti?', 'Temanmu nunggu di titik putih. Buka link ini untuk adu penalti.'],
  catur: ['Catur Nyolot: menterimu aman gak?', 'Temanmu sudah menata bidaknya. Buka link ini kalau berani.'],
  'tembus-tembok': ['Tembus Tembok: berani 1 lawan 1?', 'Sembunyi di balik tembok, tapi pelurunya tembus. Buka link ini untuk duel.'],
  pool: ['8-Ball Pool: berani satu meja?', 'Temanmu sudah megang stik. Buka link ini untuk bilyar online.', 'bawah'],
  layangan: ['Adu Layangan: benangmu setipis apa?', 'Temanmu sudah di atas genteng. Buka link ini untuk adu layangan.'],
  'ular-tangga': ['Ular Tangga Nyolot: awas ditelan', 'Temanmu sudah nyiapin ular buat kamu. Buka link ini untuk main.', 'bawah'],
  'kabel-nyolot': ['Kabel Nyolot: berani duel kabel?', 'Temanmu sudah nyantolin kabel ke tiang. Buka link ini untuk duel.'],
  'balap-nyolot': ['Balap Nyolot: berani seribu km/jam?', 'Temanmu sudah manasin mesin. Buka link ini kalau SIM-mu masih berlaku.'],
  'stickman-nyolot': ['Stickman Nyolot: jarimu secepat apa?', 'Enam hero, enam ulti, satu lawan satu. Buka link ini kalau berani digebuk bot.']
};
const GAYA = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&display=block"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#f6deb0;font-family:"Lilita One";color:#24140f}
.tenda{position:absolute;inset:0 0 auto;height:128px;background:repeating-linear-gradient(90deg,#dc2038 0 60px,#fff6e2 60px 120px);border-bottom:7px solid #24140f}.besar{position:absolute;left:0;top:0;width:1200px;height:675px}
.papan{position:absolute;left:34px;bottom:34px;padding:12px 34px 16px;border:8px solid #24140f;border-radius:30px;background:#fff6e2;box-shadow:0 11px 0 #24140f;transform:rotate(-1.5deg);font-size:92px;line-height:1}.cap{position:absolute;left:34px;top:34px;padding:7px 24px 10px;border:7px solid #24140f;border-radius:20px;background:#dc2038;color:#fff;font-size:42px;line-height:1.1;transform:rotate(-3deg)}.cap.bawah{left:56px;top:auto;bottom:184px}
.rak{position:absolute;inset:135px 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:7px;background:#24140f}.rak img{width:100%;height:100%;object-fit:cover;display:block}.tengah{left:50%;bottom:auto;top:80px;transform:translate(-50%,-50%) rotate(-1.5deg);white-space:nowrap;font-size:98px;padding:8px 44px 14px}</style>`;
const gambar = d => 'file:///' + path.join(AKAR, d, 'cover.svg').replace(/\\/g, '/');
function buat(dir) {
  const depan = dir === 'depan', map = depan ? '' : dir, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pratinjau-')), html = path.join(tmp, 'a.html'), png = path.join(tmp, 'a.png'), jadi = path.join(AKAR, map, 'pratinjau.jpg');
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8">${GAYA}` + (depan ? `<div class="tenda"></div><div class="rak">${GAMES.slice(0, 6).map(g => `<img src="${gambar(g.dir)}">`).join('')}</div><div class="papan tengah">Warung Nyolot</div>` : `<img class="besar" src="${gambar(dir)}"><div class="cap ${KATA[dir][2] || ''}">Kamu ditantang!</div><div class="papan">${GAMES.find(g => g.dir === dir).name}</div>`));
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--no-first-run', '--user-data-dir=' + path.join(tmp, 'p'), '--window-size=1200,630', '--virtual-time-budget=2600', '--screenshot=' + png, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore', timeout: 40000 });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'crop=1200:630:0:0', '-q:v', '4', jadi]); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  const file = path.join(AKAR, map, 'index.html'), [judul, isi] = KATA[dir], src = ALAMAT ? ALAMAT + (map && map + '/') + 'pratinjau.jpg' : 'pratinjau.jpg', M = (k, v) => `<meta property="og:${k}" content="${v}">`;
  const blok = ['<!-- pratinjau link, diisi tools/pratinjau.js -->', M('type', 'website'), M('site_name', 'Warung Nyolot'), M('locale', 'id_ID'), M('title', judul), M('description', isi), M('image', src), M('image:width', 1200), M('image:height', 630), '<meta name="twitter:card" content="summary_large_image">', '<!-- /pratinjau -->'].join('\n');
  let s = fs.readFileSync(file, 'utf8').replace(/<!-- pratinjau link[\s\S]*?<!-- \/pratinjau -->\n/, '').replace(/<meta (?:property="og:|name="twitter:)[^>]*>\n/g, ''); s = s.replace(/(<meta name="description"[^>]*>\n)/, (_, a) => a + blok + '\n'); fs.writeFileSync(file, s);
  console.log(dir.padEnd(14), Math.round(fs.statSync(jadi).size / 1024) + ' KB', ALAMAT ? src : '(ALAMAT masih kosong)');
}
const mau = process.argv[2]; for (const d of mau ? [mau] : ['depan', ...GAMES.map(g => g.dir)]) { if (!KATA[d]) { console.log('Belum ada kalimat untuk', d, 'di KATA'); continue; } buat(d); }
