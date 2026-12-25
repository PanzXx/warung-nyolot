// Rekor lawan teman dan kartu hasil yang bisa dibagikan.
const Card = (() => {
  const key = () => M.mode === 'net' && opp.id ? 'p' + opp.id : '', score = r => `${r.w} – ${r.l}`, ties = r => r.d ? ` (${r.d} remis)` : '';
  function record() { const k = key(), r = k && save.rec[k]; if (!k) return ''; return r ? `Rekor: Kamu ${score(r)} ${opp.name}${ties(r)}` : `Duel pertama lawan ${opp.name}`; }
  function count(w) { const k = key(); if (!k || M.over.why === 'lost') return; const r = save.rec[k] || (save.rec[k] = { w: 0, l: 0, d: 0 }); r.name = opp.name; w == null ? r.d++ : w ? r.l++ : r.w++; r.at = Date.now(); store(); }
  function drawRecords() {
    const box = $('#records'), list = Object.values(save.rec).sort((a, b) => b.at - a.at).slice(0, 3); box.hidden = !list.length; box.textContent = '';
    if (list.length) { const h = document.createElement('h3'); h.innerHTML = Icons.svg('trophy', 22); h.append('Rekor kalian'); box.append(h); }
    list.forEach(r => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = score(r); p.append('Kamu ', b, ' ' + r.name + ties(r)); box.append(p); });
  }
  // Gelar pemenang & yang kalah, dari jalannya pertandingan
  function titles(w) {
    const n = M.uci.length, l = 1 - w, a = M.st[w], b = M.st[l], why = M.over.why;
    return [
      why === 'mate' && n <= 24 ? 'Tukang Skakmat Kilat' : a.pre >= 8 ? 'Raja Pre-move' : M.min && M.left[w] < 10000 ? 'Menang Mepet Waktu' : a.take - b.take >= 12 ? 'Tukang Jagal' : a.check >= 8 ? 'Tukang Skak' : 'Grandmaster Warkop',
      why === 'left' ? 'Kabur Tanpa Pamit' : why === 'time' ? 'Kelamaan Mikir' : why === 'resign' ? 'Pengibar Bendera Putih' : n <= 24 ? 'Cuma Numpang Lewat' : b.lostQ && b.lostQ <= 24 ? 'Donatur Menteri' : a.take - b.take >= 12 ? 'Penyedia Bidak Gratis' : a.check >= 8 ? 'Samsak Skak' : 'Hampir Bisa Main Catur',
    ];
  }
  let blob = null, turn = 0;
  const faceImg = id => { const im = new Image(); im.ok = new Promise(r => { im.onload = im.onerror = r; }); im.src = 'data:image/svg+xml,' + encodeURIComponent(Icons.face(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" ')); return im; };
  function paint() {
    const my = ++turn; blob = null; $('#sharecard').disabled = true; const even = M.over.w == null, w = even ? 0 : M.over.w, l = 1 - w, t = even ? ['Sama-sama Bingung', 'Nggak Ada yang Bisa Disombongin'] : titles(w), names = [w, l].map(nameOf), faces = [w, l].map(i => faceImg(i ? opp.face : save.face));
    const st = M.st, men = M.ch.board().flat().filter(Boolean), over = M.over, me = M.me, last = M.last, n = Math.ceil(M.uci.length / 2), rec = record(), css = getComputedStyle(document.documentElement), light = css.getPropertyValue('--light').trim(), dark = css.getPropertyValue('--dark').trim();
    const lostKing = even ? '' : over.w ? me : foe(me), pics = men.map(p => Pieces.image(p.color, p.type, p.type === 'k' && p.color === lostKing ? 'x' : 'n'));
    const c = $('#card'); c.hidden = $('#sharecard').hidden = false;
    const go = () => {
      if (my !== turn) return; const g = c.getContext('2d'), W = 1080, H = 1350, ink = '#24140f', F = (s, z) => { g.font = `${z}px "Lilita One", "Arial Black", sans-serif`; return g.measureText(s).width; }; c.width = W; c.height = H;
      const text = (s, x, y, z, fill, line = 0, max = 960) => { while (F(s, z) > max && z > 20) z--; if (line) { g.lineWidth = line; g.strokeStyle = ink; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
      const box = (x, y, w, h, r, f, line = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = ink; g.stroke(); } };
      const label = (icon, s, y, z, max) => { while (F(s, z) > max && z > 20) z--; const w = F(s, z), k = z * 1.25, im = Icons.image(icon); g.drawImage(im, W / 2 - (w + k + 16) / 2, y - z * .98, k, k); text(s, W / 2 + (k + 16) / 2, y, z, '#fff', 12, max); };
      g.lineJoin = 'round'; g.textAlign = 'center'; g.fillStyle = '#2f7a64'; g.fillRect(0, 0, W, H); g.fillStyle = '#00000018'; for (let i = 0; i < 1400; i += 120) { g.fillRect(i, 0, 60, H); g.fillRect(0, i, W, 60); }
      text('CATUR NYOLOT', W / 2, 92, 60, '#ffc526', 14); text((even ? 'REMIS!' : `${names[0]} MENANG!`).toUpperCase(), W / 2, 200, 96, '#fff', 20);
      const S = 640, X = 54, Y = 250, q = S / 8; box(X - 10, Y - 10, S + 20, S + 20, 22, '#6d3f1f');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? dark : light; g.fillRect(X + x * q, Y + y * q, q, q); }
      const at = s => { const x = 'abcdefgh'.indexOf(s[0]), y = 8 - s[1]; return me === 'b' ? [7 - x, 7 - y] : [x, y]; }; g.fillStyle = '#ffd23c80'; if (last) for (const s of [last.from, last.to]) { const [x, y] = at(s); g.fillRect(X + x * q, Y + y * q, q, q); }
      men.forEach((p, i) => { const [x, y] = at(p.square); g.save(); g.translate(X + x * q + q / 2, Y + y * q + q / 2); if (p.type === 'k' && p.color === lostKing) g.rotate(Math.PI / 2.1); g.drawImage(pics[i], -q / 2, -q / 2, q, q); g.restore(); });
      [0, 1].forEach(i => { const y = 240 + i * 340, z = 290; box(736, y, z, z, 36, '#fff', 0); g.save(); g.beginPath(); g.roundRect(736, y, z, z, 36); g.clip(); if (i && !even) g.filter = 'grayscale(.85)'; g.drawImage(faces[i], 736, y, z, z); g.restore(); g.beginPath(); g.roundRect(736, y, z, z, 36); g.lineWidth = 8; g.strokeStyle = ink; g.stroke(); text(names[i], 881, y + 318, 46, i ? '#fff' : '#ffdf6b', 13, 290); });
      label('cup', t[0], 990, 50, 800); box(60, 1020, 960, 124, 28, '#dc2038'); label('clown', t[1], 1102, 62, 820);
      const row = (s, a, b, y) => { text(a, 150, y, 46, ink, 0, 200); text(s, W / 2, y, 36, '#7a4a26', 0, 520); text(b, 930, y, 46, ink, 0, 200); }; box(60, 1166, 960, 126, 28, '#fff6e2'); row('nilai bidak dimakan', st[w].take, st[l].take, 1216); row('bikin skak', st[w].check, st[l].check, 1272);
      text(rec || `Selesai di langkah ${n}`, W / 2, 1334, 34, '#fff', 8);
      c.toBlob(b => { if (my === turn) { blob = b; $('#sharecard').disabled = !b; } }, 'image/png');
    };
    Promise.all([document.fonts ? document.fonts.load('60px "Lilita One"') : 0, Icons.image('cup').ok, Icons.image('clown').ok, ...faces.map(f => f.ok), ...pics.map(p => p.ok)]).then(go, go);
  }
  // Kartu dengan gambar sendiri (mode 3-4 pemain). imgs harus punya .ok
  function custom(imgs, draw) {
    const my = ++turn; blob = null; $('#sharecard').disabled = true; const c = $('#card'); c.hidden = $('#sharecard').hidden = false;
    const go = () => {
      if (my !== turn) return; const g = c.getContext('2d'), W = 1080, H = 1350, ink = '#24140f'; c.width = W; c.height = H; g.lineJoin = 'round'; g.textAlign = 'center'; g.fillStyle = '#2f7a64'; g.fillRect(0, 0, W, H); g.fillStyle = '#00000018'; for (let i = 0; i < 1400; i += 120) { g.fillRect(i, 0, 60, H); g.fillRect(0, i, W, 60); }
      const wide = (s, z) => { g.font = `${z}px "Lilita One", "Arial Black", sans-serif`; return g.measureText(s).width; };
      const text = (s, x, y, z, fill, line = 0, max = 960) => { while (wide(s, z) > max && z > 20) z--; if (line) { g.lineWidth = line; g.strokeStyle = ink; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
      const box = (x, y, w, h, r, f, line = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = ink; g.stroke(); } };
      draw(g, { text, box, W, H }); c.toBlob(b => { if (my === turn) { blob = b; $('#sharecard').disabled = !b; } }, 'image/png');
    };
    Promise.all([document.fonts ? document.fonts.load('60px "Lilita One"') : 0, ...imgs.map(i => i.ok)]).then(go, go);
  }
  function hide() { turn++; $('#card').hidden = $('#sharecard').hidden = true; }
  document.querySelector('#sharecard').onclick = async () => {
    if (!blob) return; const file = new File([blob], 'hasil-catur-nyolot.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* batal */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return { record, count, drawRecords, paint, hide, custom, faceImg };
})();
