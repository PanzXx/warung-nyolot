// Gambar pratinjau link (WhatsApp, Telegram, Discord): membuat pratinjau.jpg 1200x630 dan mengisi tag og di index.html halaman depan dan semua game.
// Jalankan: node tools/pratinjau.js            semua halaman
//           node tools/pratinjau.js catur      satu halaman ("depan" = halaman depan)
// Butuh Chrome dan ffmpeg. Ulangi setelah mengubah cover.svg atau menambah game. Game baru: tambahkan kalimatnya di KATA.
// ALAMAT = alamat situs yang sudah online, diakhiri garis miring. WhatsApp hanya mau memuat gambar dari alamat lengkap, jadi selama ini kosong gambarnya belum tentu muncul.
const ALAMAT = 'https://panzxx.github.io/warung-nyolot/';
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const AKAR = path.join(__dirname, '..'), CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', GAMES = new Function(fs.readFileSync(path.join(AKAR, 'games.js'), 'utf8') + ';return GAMES')();
// [judul di chat, kalimat di bawahnya]
const KATA = {
  depan: ['PhoenixArcade', 'Sepuluh game gratis langsung di browser, sendirian atau bersama teman.'],
  'archery-duel': ['Archery Duel', 'Temanmu sudah menarik busur. Buka untuk duel panah.'],
  catur: ['Skakmat', 'Temanmu sudah menata bidaknya. Buka untuk main catur.'],
  pool: ['8-Ball Pool', 'Temanmu sudah memegang stik. Buka untuk biliar online.'],
  'kabel-nyolot': ['Kelebat', 'Temanmu sudah menancapkan kabel. Buka untuk duel satu lawan satu.'],
  'balap-nyolot': ['Supersonik', 'Temanmu sudah di garis start. Buka untuk balapan pesawat.'],
  sergap: ['Sergap', 'Temanmu sudah mengokang senjata. Buka untuk tembak-tembakan di arena.'],
  'street-rivals': ['Street Rivals', 'Gulat jalanan bawah tanah. Enam belas petarung, satu yang berdiri.'],
  'adu-jurus': ['Adu Jurus', 'Temanmu ngajak adu jurus satu lawan satu. Berani nerima?'],
  wildernest: ['Wildernest', 'Temanmu sudah membentangkan sayap. Buka untuk terbang bareng di hutan.'],
  'stickman-nyolot': ['Jurus Pamungkas', 'Temanmu sudah mengasah senjata. Buka untuk duel satu lawan satu.']
};
const GAYA = `<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#000;color:#fff;font-family:"SF Pro Display","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.025em}
.besar{position:absolute;left:0;top:-22px;width:1200px;height:675px}.bawah{position:absolute;inset:auto 0 0;height:360px;background:linear-gradient(#0000,#000000a6 55%,#000000e6)}.nama{position:absolute;left:52px;bottom:46px;display:flex;align-items:center;gap:30px}.nama img{width:132px;height:132px;border-radius:30px;box-shadow:0 10px 30px #0006}.nama b{display:block;font-size:80px;line-height:1.05;font-weight:700}.nama small{font-size:32px;letter-spacing:-.01em;opacity:.82}
.depan{position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 38%,#8f1a0a,#0000),radial-gradient(90% 60% at 50% 115%,#c42a0a,#0000),#0c0304}.depan .burung{position:absolute;left:255px;top:14px;width:690px}.depan .merek{position:absolute;left:300px;top:352px;width:600px;filter:drop-shadow(0 4px 0 #1a0304) drop-shadow(0 8px 24px #000)}.depan div{position:absolute;inset:auto 0 30px;display:flex;justify-content:center;gap:18px}.depan div img{width:84px;height:84px;border-radius:19px;display:block}</style>`;
const gambar = (d, f) => 'file:///' + path.join(AKAR, d, f).replace(/\\/g, '/');
function buat(dir) {
  const depan = dir === 'depan', map = depan ? '' : dir, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pratinjau-')), html = path.join(tmp, 'a.html'), png = path.join(tmp, 'a.png'), jadi = path.join(AKAR, map, 'pratinjau.jpg');
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8">${GAYA}` + (depan ? `<div class="depan"><img class="burung" src="${gambar('', 'phoenix-diam.webp')}"><img class="merek" src="${gambar('', 'merek.webp')}"><div>${GAMES.map(g => `<img src="${gambar(g.dir, 'ikon.svg')}">`).join('')}</div></div>` : `<img class="besar" src="${gambar(dir, 'cover.svg')}"><div class="bawah"></div><div class="nama"><img src="${gambar(dir, 'ikon.svg')}"><div><b>${GAMES.find(g => g.dir === dir).name}</b><small>PhoenixArcade</small></div></div>`));
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--no-first-run', '--user-data-dir=' + path.join(tmp, 'p'), '--window-size=1200,630', '--virtual-time-budget=2600', '--screenshot=' + png, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore', timeout: 40000 });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'crop=1200:630:0:0', '-q:v', '4', jadi]); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  const file = path.join(AKAR, map, 'index.html'), [judul, isi] = KATA[dir], src = ALAMAT ? ALAMAT + (map && map + '/') + 'pratinjau.jpg' : 'pratinjau.jpg', M = (k, v) => `<meta property="og:${k}" content="${v}">`;
  const blok = ['<!-- pratinjau link, diisi tools/pratinjau.js -->', M('type', 'website'), M('site_name', 'PhoenixArcade'), M('locale', 'id_ID'), M('title', judul), M('description', isi), M('image', src), M('image:width', 1200), M('image:height', 630), '<meta name="twitter:card" content="summary_large_image">', '<!-- /pratinjau -->'].join('\n');
  let s = fs.readFileSync(file, 'utf8').replace(/<!-- pratinjau link[\s\S]*?<!-- \/pratinjau -->\n/, '').replace(/<meta (?:property="og:|name="twitter:)[^>]*>\n/g, ''); s = s.replace(/(<meta name="description"[^>]*>\n)/, (_, a) => a + blok + '\n'); fs.writeFileSync(file, s);
  console.log(dir.padEnd(14), Math.round(fs.statSync(jadi).size / 1024) + ' KB', ALAMAT ? src : '(ALAMAT masih kosong)');
}
const mau = process.argv[2]; for (const d of mau ? [mau] : ['depan', ...GAMES.map(g => g.dir)]) { if (!KATA[d]) { console.log('Belum ada kalimat untuk', d, 'di KATA'); continue; } buat(d); }
