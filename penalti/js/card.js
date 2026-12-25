// Rekor lawan teman dan kartu hasil yang bisa dibagikan.
const Card = (() => {
  const key = () => M.mode === 'net' && opp.id ? 'p' + opp.id : '', text = r => `${r.w} – ${r.l}`;
  function record() { const k = key(), r = k && save.rec[k]; if (!k) return ''; return r ? `Rekor: Kamu ${text(r)} ${opp.name}` : `Duel pertama lawan ${opp.name}`; }
  function count(w) { const k = key(); if (!k || w == null) return; const r = save.rec[k] || (save.rec[k] = { w: 0, l: 0 }); r.name = opp.name; w ? r.l++ : r.w++; r.at = Date.now(); store(); }
  function drawRecords() {
    const box = $('#records'), list = Object.values(save.rec).sort((a, b) => b.at - a.at).slice(0, 3); box.hidden = !list.length; box.textContent = ''; if (list.length) { const h = document.createElement('h3'); h.innerHTML = Icons.svg('trophy', 22); h.append('Rekor kalian'); box.append(h); }
    list.forEach(r => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = text(r); p.append('Kamu ', b, ' ' + r.name); box.append(p); });
  }
  // Gelar pemenang dan yang kalah, dari kelakuan mereka
  function titles(w) {
    const l = 1 - w, a = M.st[w], b = M.st[l], gap = goals(w) - goals(l), why = M.over.why;
    return [
      a.lie >= 2 ? 'Tukang Tipu Bersertifikat' : a.face >= 2 ? 'Kiper Muka Tembok' : a.save >= 3 ? 'Satpam Gawang' : M.res[w].length >= 3 && a.goal === M.res[w].length ? 'Kaki Sultan' : gap === 1 ? 'Hoki Kok Bangga' : 'Raja Penalti Gang',
      why === 'left' ? 'Kabur Sebelum Dibantai' : why === 'afk' ? 'Ketiduran di Lapangan' : b.over >= 2 ? 'Pemecah Kaca Tetangga' : b.emak >= 2 ? 'Penendang Emak Orang' : b.wide >= 2 ? 'Musuh Bebuyutan Kambing' : b.post >= 2 ? 'Penendang Muka Sendiri' : b.fooled >= 2 ? 'Korban Janji Manis' : !b.save ? 'Kiper Numpang Foto' : gap === 1 ? 'Nyaris (Tetap Kalah)' : 'Donatur Gol Tetap',
    ];
  }
  let blob = null, turn = 0;
  function paint() {
    const my = ++turn, w = M.over.w, l = 1 - w, t = titles(w), names = [w, l].map(nameOf), st = M.st, sc = [goals(w), goals(l)], res = [w, l].map(i => M.res[i].slice()), rec = record(); blob = null; $('#sharecard').disabled = true;
    const pics = [View.portrait(w, 1, false), View.portrait(l, 3, true)], c = $('#card'); c.hidden = $('#sharecard').hidden = false;
    const go = () => {
      if (my !== turn) return; const g = c.getContext('2d'), W = 1080, H = 1350, ink = '#24140f', F = (s, z) => { g.font = `${z}px "Lilita One", "Arial Black", sans-serif`; return g.measureText(s).width; }; c.width = W; c.height = H;
      const write = (s, x, y, z, fill, line = 0, max = 960) => { while (F(s, z) > max && z > 20) z--; if (line) { g.lineWidth = line; g.strokeStyle = ink; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
      const box = (x, y, w, h, r, f, line = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = ink; g.stroke(); } };
      const label = (icon, s, y, z, max) => { while (F(s, z) > max && z > 20) z--; const w = F(s, z), k = z * 1.25; g.drawImage(Icons.image(icon), W / 2 - (w + k + 16) / 2, y - z * .98, k, k); write(s, W / 2 + (k + 16) / 2, y, z, '#fff', 12, max); };
      g.lineJoin = 'round'; g.textAlign = 'center'; for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#6fae4a' : '#7dbb55'; g.fillRect(0, i * 150, W, 150); } g.strokeStyle = '#ffffff55'; g.lineWidth = 10; g.strokeRect(40, 270, W - 80, 700); g.beginPath(); g.arc(W / 2, 620, 150, 0, 7); g.stroke();
      write('PENALTI NYOLOT', W / 2, 92, 60, '#ffc526', 14); write(`${names[0]} MENANG!`.toUpperCase(), W / 2, 200, 96, '#fff', 20);
      [0, 1].forEach(i => { const x = i ? 650 : 70, z = 360, y = 262; g.save(); g.beginPath(); g.roundRect(x, y, z, z, 36); g.clip(); if (i) g.filter = 'grayscale(.75)'; g.drawImage(pics[i], x, y, z, z); g.restore(); g.beginPath(); g.roundRect(x, y, z, z, 36); g.lineWidth = 9; g.strokeStyle = ink; g.stroke(); write(names[i], x + z / 2, y + z + 22, 52, i ? '#fff' : '#ffdf6b', 14, 380);
        const r = res[i].slice(-8), q = 40; r.forEach((v, k) => { const px = x + z / 2 + (k - (r.length - 1) / 2) * (q + 8), py = 706; g.beginPath(); g.arc(px, py, q / 2, 0, 7); g.fillStyle = v ? '#4fbf3a' : '#dc2038'; g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); }); });
      write(`${sc[0]} – ${sc[1]}`, W / 2, 470, 130, '#fff', 22, 196);
      label('cup', t[0], 826, 52, 860); box(60, 860, 960, 128, 28, '#dc2038'); label('clown', t[1], 945, 62, 820);
      box(60, 1016, 960, 252, 28, '#fff6e2'); const row = (s, a, b, y) => { write(a, 150, y, 48, ink); write(s, W / 2, y, 36, '#7a4a26', 0, 560); write(b, 930, y, 48, ink); }; const out = s => s.over + s.wide + s.post + s.emak;
      row('ditahan', st[w].save, st[l].save, 1080); row('meleset konyol', out(st[w]), out(st[l]), 1160); row('ketipu janji', st[w].fooled, st[l].fooled, 1240); write(rec || 'Berani adu penalti?', W / 2, 1322, 38, '#fff', 9);
      c.toBlob(b => { if (my === turn) { blob = b; $('#sharecard').disabled = !b; } }, 'image/png');
    };
    Promise.all([document.fonts ? document.fonts.load('60px "Lilita One"') : 0, Icons.image('cup').ok, Icons.image('clown').ok]).then(go, go);
  }
  function hide() { turn++; $('#card').hidden = $('#sharecard').hidden = true; }
  document.querySelector('#sharecard').onclick = async () => {
    if (!blob) return; const file = new File([blob], 'hasil-penalti-nyolot.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* batal */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return { record, count, drawRecords, paint, hide };
})();
