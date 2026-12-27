// Rekor, statistik, dan sertifikat hasil pertandingan yang bisa dibagikan.
const Card = (() => {
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0, key = () => M.mode === 'net' ? 'p' + M.foeId : 'b' + level;
  const record = () => { const r = save.rec[key()]; return r ? `${M.names[0]} ${r.w} – ${r.l} ${M.names[1]}` : ''; };
  // Catat hasil satu pertandingan. w = pemenang (0 aku, 1 lawan). Hasil: { xp, up } untuk ditampilkan
  function count(w) {
    const S = save.stat, k = key(), r = save.rec[k] || (save.rec[k] = { w: 0, l: 0 }), s = M.st[0]; r.name = M.names[1]; r.at = Date.now(); w ? r.l++ : r.w++; S.main++; w ? S.kalah++ : S.menang++; S.runtun = w ? 0 : S.runtun + 1; S.rekor = Math.max(S.rekor, S.runtun); S.tembak += s.tembak; S.kena += s.kena; S.kepala += s.kepala;
    const was = rankOf(save.xp), gain = (M.mode === 'net' ? w ? 15 : 50 : w ? 4 : { easy: 10, normal: 20, hard: 35, hell: 60 }[level]) + s.kepala * 2; save.xp += gain; store(); if (typeof Akun !== 'undefined') Akun.save(); const is = rankOf(save.xp); if (M.mode === 'net') Net.profile({ rank: is }); return { xp: gain, up: is > was ? is : 0 };
  }
  function drawRecords(box, list) { box.hidden = !list.length; box.textContent = ''; if (!list.length) return; const h = document.createElement('h3'); h.innerHTML = Icons.svg('trophy', 22); h.append('Rekor'); box.append(h); list.sort((a, b) => b.at - a.at).slice(0, 5).forEach(r => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = `${r.w} – ${r.l}`; p.append('Kamu ', b, ' ' + r.name); box.append(p); }); }
  const friends = () => Object.entries(save.rec).filter(([k]) => k[0] === 'p').map(([, r]) => r);
  function drawStats() {
    const S = save.stat, n = rankOf(save.xp), next = RANKS[n + 1]; $('#rank').textContent = RANKS[n][1]; $('#rankbar i').style.width = (next ? (save.xp - RANKS[n][0]) / (next[0] - RANKS[n][0]) * 100 : 100) + '%'; $('#ranknote').textContent = next ? `${save.xp} XP. Kurang ${next[0] - save.xp} lagi jadi ${next[1]}.` : `${save.xp} XP. Sudah mentok, mau ngapain lagi?`;
    const box = $('#nums'); box.textContent = ''; for (const [a, b] of [['Pertandingan', S.main], ['Menang', S.menang], ['Kalah', S.kalah], ['Persen menang', pct(S.menang, S.main) + '%'], ['Akurasi', pct(S.kena, S.tembak) + '%'], ['Kena kepala', S.kepala], ['Menang beruntun', S.runtun], ['Beruntun terbaik', S.rekor]]) { const d = document.createElement('div'), n = document.createElement('b'), t = document.createElement('span'); n.textContent = b; t.textContent = a; d.append(n, t); box.append(d); }
    drawRecords($('#allrec'), Object.values(save.rec));
  }

  // Gelar yang kalah, dari kelakuannya
  function title(l) { const a = M.st[l], b = M.st[1 - l]; if (M.over.why === 'kabur') return 'Kabur Sebelum Dibantai'; if (!a.kena) return 'Nggak Kena Sekali Pun'; if (b.kepala >= 3) return 'Kepala Magnet Panah'; if (a.tembak >= 6 && a.kena / a.tembak < .2) return 'Petani Panah Teladan'; if (b.kena >= 8) return 'Samsak Berjalan'; if (M.sc[1 - l] - M.sc[l] === 1) return 'Nyaris (Tetap Kacung)'; return 'Isi Room Bersertifikat'; }
  let blob = null, turn = 0;
  function paint() {
    const my = ++turn, w = M.over.w, l = 1 - w, names = [M.names[w], M.names[l]], look = [M.looks[w].look, M.looks[l].look], st = [M.st[w], M.st[l]], sc = [M.sc[w], M.sc[l]], tag = title(l), r = save.rec[key()], rec = r && r.w + r.l > 1 ? ` Rekor ${w ? r.l : r.w} – ${w ? r.w : r.l}.` : '', why = M.over.why; blob = null; $('#sharecard').disabled = true; const c = $('#card'); c.hidden = $('#sharecard').hidden = false;
    const go = () => {
      if (my !== turn) return; const g = c.getContext('2d'), W = 1080, H = 1350, F = (s, z, f = '"Lilita One","Arial Black",sans-serif') => { g.font = `${z}px ${f}`; return g.measureText(s).width; }; c.width = W; c.height = H; g.textAlign = 'center'; g.lineJoin = 'round';
      const write = (s, x, y, z, fill, { line = 0, max = 900, font } = {}) => { while (F(s, z, font) > max && z > 14) z--; if (line) { g.lineWidth = line; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); return z; }, body = 'Nunito,system-ui,sans-serif';
      const box = (x, y, w, h, r, f, line, col = INK) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = col; g.stroke(); } };
      g.fillStyle = '#dc2038'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) if (i % 2) { g.fillStyle = '#fffaf0'; g.fillRect(i * 120, 0, 120, H); } box(34, 34, W - 68, H - 68, 34, '#fff6e2', 12); box(60, 60, W - 120, H - 120, 22, null, 6, '#c9962e'); box(74, 74, W - 148, H - 148, 14, null, 2.5, '#c9962e');
      write('PHOENIX ARCADE  •  ARCHERY DUEL', W / 2, 136, 32, '#7a4a26'); write('SERTIFIKAT', W / 2, 254, 124, '#dc2038', { line: 16 }); write('RESMI KACUNG', W / 2, 336, 74, INK);
      const face = (x, y, z, id, look, nose) => { box(x - z / 2, y - z / 2, z, z, 34, Icons.bg(id), 9); g.save(); g.beginPath(); g.roundRect(x - z / 2, y - z / 2, z, z, 34); g.clip(); g.translate(x, y + z * .13); const k = z * .62; g.scale(k, -k); Actor.head(g, id, { x: 0, y: 0, a: 0 }, look, nose); g.restore(); };
      face(236, 522, 250, look[1], 'nangis', true); write('Dengan ini dinyatakan bahwa', 648, 452, 34, '#6b4022', { max: 520, font: body }); write(names[1], 648, 552, 92, INK, { max: 540 }); g.fillStyle = INK; g.fillRect(400, 578, 496, 5); write(`“${tag}”`, 648, 634, 40, '#b3142a', { max: 540 });
      write('resmi menjadi kacung dari', W / 2 - 110, 722, 34, '#6b4022', { max: 700, font: body }); write(names[0], W / 2 - 110, 822, 92, '#ffc526', { line: 18, max: 580 }); face(846, 806, 166, look[0], 'ngakak', false); g.save(); g.translate(846, 726); g.scale(.86, .86); g.beginPath(); [[-54, 12], [-64, -46], [-26, -18], [0, -62], [26, -18], [64, -46], [54, 12]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffc526'; g.fill(); g.restore();
      write((why === 'kabur' ? 'karena kabur dari arena.' : `setelah kalah ${sc[0]} – ${sc[1]}.`) + rec, W / 2 - 110, 886, 34, '#6b4022', { max: 580, font: body }); box(120, 922, W - 240, 190, 24, '#ffffff', 6);
      [['Akurasi', s => pct(s.kena, s.tembak) + '%'], ['Kena kepala', s => s.kepala], ['Panah terbuang', s => s.tembak - s.kena]].forEach(([t, f], i) => { const x = 270 + i * 270; write(t, x, 968, 32, '#7a4a26', { max: 250 }); write(String(f(st[0])), x - 66, 1048, 54, '#2f8f3a', { max: 104 }); write('vs', x, 1040, 20, '#9b7a55', { font: body }); write(String(f(st[1])), x + 66, 1048, 54, '#dc2038', { max: 104 }); write(names[0], x - 66, 1086, 21, '#7a5b3a', { max: 122, font: body }); write(names[1], x + 66, 1086, 21, '#7a5b3a', { max: 122, font: body }); });
      const d = new Date(); write('Ditetapkan ' + d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) + ', pukul ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), 360, 1166, 27, '#6b4022', { max: 520, font: body });
      g.beginPath(); g.moveTo(230, 1212); g.bezierCurveTo(260, 1160, 300, 1262, 330, 1200); g.bezierCurveTo(350, 1160, 380, 1250, 410, 1196); g.bezierCurveTo(430, 1170, 460, 1230, 500, 1190); g.lineWidth = 6; g.strokeStyle = '#1f3f9a'; g.stroke(); write('Pak RT, saksi mata', 360, 1258, 28, INK, { font: body });
      g.save(); g.translate(800, 1196); g.rotate(-.2); g.globalAlpha = .82; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.lineWidth = 9; g.strokeStyle = '#dc2038'; g.stroke(); g.beginPath(); g.arc(0, 0, 68, 0, 7); g.lineWidth = 3; g.stroke(); write('SAH', 0, 14, 58, '#dc2038'); write('KACUNG', 0, 46, 24, '#dc2038'); write('RESMI', 0, -36, 22, '#dc2038'); g.restore();
      c.toBlob(b => { if (my === turn) { blob = b; $('#sharecard').disabled = !b; } }, 'image/png');
    };
    Promise.all(document.fonts ? [document.fonts.load('60px "Lilita One"'), document.fonts.load('700 30px Nunito')] : []).then(go, go);
  }
  function hide() { turn++; $('#card').hidden = $('#sharecard').hidden = true; }
  document.querySelector('#sharecard').onclick = async () => {
    if (!blob) return; const file = new File([blob], 'sertifikat-kacung.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* batal */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return { count, record, drawRecords, drawStats, friends, paint, hide };
})();
