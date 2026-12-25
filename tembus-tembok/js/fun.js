// Di luar ronde: rekor lawan teman, rekaman ejekan, dan kartu hasil.
const Fun = (() => {
  // ---------- rekor abadi ----------
  const key = () => G.mode === 'net' && opp.id ? 'p' + opp.id : '';
  function record() {
    const k = key(), r = k && save.rec[k]; if (!k) return '';
    return r ? `Rekor: Kamu ${r.w} – ${r.l} ${opp.name}` : `Duel pertama lawan ${opp.name}`;
  }
  function count(won) {
    const k = key(); if (!k) return;
    const r = save.rec[k] || (save.rec[k] = { w: 0, l: 0 }); r.name = opp.name; won ? r.w++ : r.l++; r.at = Date.now(); store();
  }
  function drawRecords() {
    const box = $('#records'), list = Object.values(save.rec).sort((a, b) => b.at - a.at).slice(0, 3); box.hidden = !list.length; box.textContent = '';
    list.forEach(r => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = `${r.w} – ${r.l}`; p.append('Kamu ', b, ' ' + r.name); box.append(p); }); if (list.length) { const h = document.createElement('h3'); h.innerHTML = Icons.svg('trophy', 22); h.append('Rekor kalian'); box.prepend(h); }
  }

  // ---------- rekaman ejekan ----------
  // Dikirim sebagai suara mentah 16 kHz (mu-law, 8 bit) supaya bisa diputar di semua browser
  const RATE = 16000, SEC = 2, KEY = 'tembus-tembok-suara';
  let mine = null, theirs = null, rec = null;
  const pack = f => { let s = ''; for (const v of f) s += String.fromCharCode(Math.round((Math.sign(v) * Math.log1p(255 * Math.min(1, Math.abs(v))) / Math.log(256) + 1) * 127.5)); return btoa(s); };
  function unpack(t) {
    if (typeof t !== 'string' || t.length > RATE * SEC * 1.4 || t.length < 400) return null;
    try { return Float32Array.from(atob(t), c => { const y = c.charCodeAt(0) / 127.5 - 1; return Math.sign(y) * (256 ** Math.abs(y) - 1) / 255; }); } catch { return null; }
  }
  // Buang hening di awal, samakan kerasnya, haluskan ujungnya
  function tidy(x) {
    let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); if (top < .01) return null;
    let a = x.findIndex(v => Math.abs(v) > top * .08); a = Math.max(0, a - 400);
    const y = Float32Array.from(x.subarray(a, a + RATE * SEC), v => v * .85 / top); if (y.length < 1600) return null;
    for (let i = 0; i < 160; i++) { y[i] *= i / 160; y[y.length - 1 - i] *= i / 160; } return y;
  }
  try { mine = unpack(localStorage.getItem(KEY)); } catch { /* mode privat */ }
  const say = t => setText('#vmsg', t);
  function drawVoice(t) { $('#vplay').hidden = $('#vdel').hidden = !mine; setText('#vrec span', mine ? 'Rekam ulang' : 'Rekam 2 detik'); say(typeof t === 'string' ? t : mine ? 'Rekamanmu diputar di HP teman tiap kamu dapat poin.' : 'Rekam suaramu. Nanti diputar di HP teman tiap kamu dapat poin.'); }
  async function capture() {
    if (rec) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return say('Browser ini tidak bisa merekam suara.');
    let mic; rec = true;
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { rec = null; return say('Izin mikrofon belum diberikan. Buka izin situs ini, lalu coba lagi.'); }
    try {
      const bits = []; rec = new MediaRecorder(mic); rec.ondataavailable = e => bits.push(e.data);
      const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = no; });
      Sfx.volumes(0, 0, save.mute); rec.start(); say('Ngomong sekarang!'); $('#vrec').disabled = true;
      setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, SEC * 1000 + 250); await done;
      const buf = await new Blob(bits, { type: rec.mimeType }).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const y = tidy((await new C(1, 1, RATE).decodeAudioData(buf)).getChannelData(0));
      if (!y) drawVoice('Suaranya tidak kedengaran. Coba lebih dekat ke mikrofon.');
      else { mine = y; try { localStorage.setItem(KEY, pack(y)); } catch { /* penuh: dipakai sesi ini saja */ } drawVoice(); }
    } catch (e) { console.warn(e); drawVoice('Rekaman gagal. Coba lagi.'); }
    mic.getTracks().forEach(t => t.stop()); rec = null; $('#vrec').disabled = false; drawSound();
  }
  $('#vrec').onclick = capture;
  $('#vplay').onclick = () => { if (mine) Sfx.voice(mine); };
  $('#vdel').onclick = () => { mine = null; try { localStorage.removeItem(KEY); } catch { /* abaikan */ } drawVoice(); };
  const sendVoice = () => { theirs = null; if (mine) Net.send({ t: 'voice', d: pack(mine) }); };
  const heard = d => { theirs = unpack(d); };
  // Dipanggil saat lawan selebrasi. true = ada rekaman yang diputar
  function taunt() { if (G.mode !== 'net' || !theirs) return false; Sfx.voice(theirs); return true; }

  // ---------- kartu hasil ----------
  let blob = null, turn = 0;
  function titles(w) { // gelar pemenang & yang kalah, dari kelakuan mereka
    const l = 1 - w, a = G.st[w], b = G.st[l], miss = b.shots - b.hits, gap = G.pts[w] - G.pts[l];
    return [
      a.lolos >= 2 ? 'Raja Pamer' : a.best >= 3 ? 'Tukang Bantai' : a.shots > 2 && a.hits / a.shots >= .6 ? 'Mata Elang' : gap === 1 ? 'Hoki Kok Bangga' : 'Sniper Kampung',
      b.fooled ? 'Korban Boneka' : !G.pts[l] ? 'Samsak Berjalan' : b.wall >= 5 && miss / b.shots > .6 ? 'Penembak Tembok Profesional' : gap === 1 ? 'Nyaris (Tetap Kalah)' : 'Donatur Poin Tetap',
    ];
  }
  function finish(won) {
    count(won); const my = ++turn; blob = null; $('#sharecard').disabled = true;
    const w = won ? 0 : 1, l = 1 - w, pics = [View.portrait(w, 1, false), View.portrait(l, 3, true)], t = titles(w), names = [w, l].map(i => (i ? opp.name : save.name) + (G.pun[i].beban ? ' si Beban' : '')), st = G.st, pts = G.pts.slice(), rec = record(), map = World.map.name;
    const c = $('#card'); c.hidden = $('#sharecard').hidden = false;
    const paint = () => {
      const g = c.getContext('2d'), W = 1080, H = 1350, ink = '#24140f'; c.width = W; c.height = H;
      const text = (s, x, y, size, fill, line = 0, max = 960) => { g.font = `${size}px "Lilita One", "Arial Black", sans-serif`; while (g.measureText(s).width > max && size > 20) g.font = `${--size}px "Lilita One", "Arial Black", sans-serif`; if (line) { g.lineWidth = line; g.strokeStyle = ink; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
      const box = (x, y, w, h, r, f, line = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = ink; g.stroke(); } };
      // Teks dengan ikon di kirinya, berdua di tengah
      const label = (icon, s, y, size, line, max) => { g.font = `${size}px "Lilita One", "Arial Black", sans-serif`; const w = Math.min(max, g.measureText(s).width), k = size * 1.25, im = Icons.image(icon); if (im.complete) g.drawImage(im, W / 2 - (w + k + 16) / 2, y - size * .98, k, k); text(s, W / 2 + (k + 16) / 2, y, size, '#fff', line, max); };
      g.lineJoin = 'round'; g.textAlign = 'center'; g.fillStyle = '#ffc526'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffb400'; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(W / 2, 560); g.arc(W / 2, 560, 1300, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
      text('TEMBUS TEMBOK', W / 2, 92, 60, '#fff', 14); text(`${names[0]} MENANG!`.toUpperCase(), W / 2, 200, 96, '#fff', 20);
      [[0, 50, '#8fdcfa'], [1, 560, '#d9c9c0']].forEach(([i, x, bg]) => { box(x, 250, 470, 470, 36, bg); g.save(); g.beginPath(); g.roundRect(x + 4, 254, 462, 462, 32); g.clip(); if (i) g.filter = 'grayscale(.75)'; g.drawImage(pics[i], x, 250, 470, 470); g.restore(); text(names[i], x + 235, 312, 54, i ? '#fff' : '#ffdf6b', 14, 430); });
      box(W / 2 - 150, 640, 300, 170, 40, '#fff6e2'); text(`${pts[w]} – ${pts[l]}`, W / 2, 762, 116, '#a5532f', 0, 260);
      label('cup', t[0], 880, 50, 12, 800); box(60, 915, 960, 130, 28, '#dc2038'); label('clown', t[1], 1002, 66, 12, 780);
      const row = (s, a, b, y) => { text(a, 150, y, 48, ink, 0, 200); text(s, W / 2, y, 38, '#7a4a26', 0, 520); text(b, 930, y, 48, ink, 0, 200); };
      box(60, 1070, 960, 200, 28, '#fff6e2'); row('kena / tembakan', `${st[w].hits}/${st[w].shots}`, `${st[l].hits}/${st[l].shots}`, 1130); row('nembak tembok doang', st[w].wall, st[l].wall, 1190); row('ketipu boneka', st[w].fooled, st[l].fooled, 1250);
      text(rec || `Map ${map}`, W / 2, 1322, 36, ink);
    };
    const go = () => { if (my !== turn) return; paint(); c.toBlob(b => { if (my === turn) { blob = b; $('#sharecard').disabled = !b; } }, 'image/png'); };
    paint(); Promise.all([document.fonts ? document.fonts.load('60px "Lilita One"') : 0, Icons.image('cup').ok, Icons.image('clown').ok]).then(go, go);
  }
  function hideCard() { turn++; $('#card').hidden = $('#sharecard').hidden = true; }
  $('#sharecard').onclick = async () => {
    if (!blob) return; const file = new File([blob], 'hasil-tembus-tembok.png', { type: 'image/png' });
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* batal */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return { record, drawRecords, drawVoice, sendVoice, heard, taunt, finish, hideCard };
})();
