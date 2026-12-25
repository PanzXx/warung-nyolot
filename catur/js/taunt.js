// Isi ejekan dan cara menampilkannya. Kedua layar memilih kalimat yang sama dari seed + nomor langkah,
// jadi korban membaca persis yang "diucapkan" lawannya. Kalimat selalu ditujukan ke yang rugi.
const Taunt = (() => {
  const TXT = {
    p: ['Pion aja nggak dijagain', 'Hap! Cemilan', 'Nyicil dulu ya', 'Satu-satu, santai', 'Pionmu ngekos di mana?', 'Kecil-kecil, aku makan', 'Makasih recehnya', 'Itu pion apa sedekah?', 'Sa tampung ko, {b}', 'Kroco kemakan', 'Apa coba, maju sendirian?', 'Woilah, dilepas gitu aja?', 'Amboy, cemilan lagi'],
    n: ['Kudanya ketangkep satpam', 'Kuda lumping tumbang', 'Kudanya aku jadiin odong-odong', 'Lompat dong, kok diem?', 'Kudamu kurang vitamin', 'Kuda kok nggak bisa kabur', 'Bisa main gak lu, {b}?', 'Loco! Kudanya ngapain?', 'Kudanya kabur ke Ngawi'],
    b: ['Gajah segede itu nggak kelihatan?', 'Gajahnya pulang ke Lampung', 'Gajahmu jalannya miring, jatuh deh', 'Gajah di pelupuk mata, hilang juga', 'Gajahnya aku parkir di luar ya', 'Gua kasih paham, {b}', 'Bawak latak, {b}', 'Gajahnya gak beres, nyungsep'],
    r: ['BENTENG APA GUBUK?', 'BENTENGNYA DIGUSUR!', 'BENTENG RATA SAMA TANAH', 'KONTRAKAN HABIS, BENTENG KELUAR', 'BENTENG KOK DARI TRIPLEK', 'IZIN BANGUNANNYA MANA?', 'GUA KASIH PAHAM, {b}', 'BAWAK LATAK, {b}', 'KACUNG LU, {b}!', 'WELADALAH! BENTENGNYA ROBOH'],
    q: ['RESHUFFLE KABINET!', 'MENTERI HILANG, NEGARA BUBAR', 'MENTERINYA KETINGGALAN, KAK', 'MENTERI KOK DIJADIIN TUMBAL', 'TANPA MENTERI BISA APA?', 'MENTERIMU RESIGN HARI INI', 'ITU MENTERI APA PION?', 'AMBATUKAMM! MENTERINYA GUGUR', 'BISA MAIN GAK LU, {b}?', 'KACUNG LU, {b}!', 'SA TAMPUNG MENTERIMU, {b}', 'MENTERINYA PINDAH TUGAS KE NGAWI', '{b} HANYA BISA TERSENYUM'],
    free: ['GRATISAN! MAKASIH YA', 'NGGAK DIJAGA? YA AKU MAKAN', 'PROMO SPESIAL: BIDAK GRATIS', 'KAMU LUPA ATAU IKHLAS?', 'INI JEBAKAN APA KELALAIAN?', 'DITINGGAL SENDIRI, KASIHAN', 'APA COBA, {b}?', 'LANGKAH BOT', 'LOCO! GRATISAN', 'LUCU BANGET LOH YA, DITINGGAL'],
    ep: ['EN PASSANT! NGGAK TAU ADA ATURAN INI?', 'EN PASSANT. COBA GOOGLING DULU'],
    promo: ['PION NAIK PANGKAT!', 'DARI PION JADI BOS', 'PIONKU LEBIH SUKSES DARI KAMU', 'NIH, MENTERI BARU. KAMU PUNYA?', 'KROCO NAIK JADI BOS', 'PIONKU UNJUK KEBOLEHAN'],
    chk: ['Skak! Lari sana', 'Rajanya keringetan tuh', 'Skak. Deg-degan ya?', 'Awas kepala!', 'Skak dulu biar panik', 'Rajamu gemeteran', 'Surend dek, {b}', 'Skak, kacung', 'Apa coba, {b}?', 'Weladalah, skak!', 'Rajamu gak beres tuh'],
    castle: ['Ngumpet dulu biar kamu capek', 'Rumah baru, pagar tinggi'],
    slow: ['Mikir apa tidur?', 'Kopinya keburu dingin nih', 'Keburu lebaran, woy', 'Nunggu wangsit ya?', 'Loading berapa persen?', 'Aku tinggal mandi dulu ya', 'Apa coba, mikir mulu', 'Buruan, kroco', 'Hamba penat nungguin', 'Woilah, lama amat'],
    mate: ['SKAKMAT! PULANG SANA', 'TAMAT. BELAJAR LAGI YA', 'SKAKMAT! CATURNYA DIJUAL AJA', 'RAJANYA TIDUR, KAMU JUGA SANA', 'GG. GAMPANG GITU LHO', 'SKAKMAT! MAU DIAJARIN?', 'SA TAMPUNG KO, {b}', '{b} RESMI JADI KACUNG', 'SA TAMPUNG DEMII', 'GUA KASIH PAHAM, {b}', 'AMBATUKAMM! SKAKMAT!', 'GILA KAMU! {b}: KAMU YANG GILA!', 'SKAKMAT! RAJANYA TELAT KABUR KE NGAWI'],
    time: ['WAKTU HABIS! KELAMAAN MIKIR', 'JAMNYA AJA CAPEK NUNGGUIN KAMU', 'BOT AJA LEBIH CEPAT', 'HAMBA PENAT. JAMNYA JUGA'], resign: ['BENDERA PUTIH BERKIBAR!', 'NYERAH? PILIHAN BIJAK', 'KACUNG NYERAH JUGA', 'WELADALAH, NYERAH DIA'],
    draw: ['REMIS. SAMA-SAMA BINGUNG', 'REMIS? NGGAK SERU AH', 'REMIS. DUA-DUANYA GAK BERES'],
    // Khusus 3-4 pemain
    king: ['RAJANYA DICAPLOK!', 'RAJA KOK DITINGGAL?', 'RAJA GRATIS! MAKASIH YA', 'KIRAIN PION, TERNYATA RAJA', 'SA TAMPUNG RAJAMU, {b}', 'RAJA KROCO TUMBANG', 'WOILAH! RAJANYA KETINGGALAN'],
    fork: ['SKAK BORONGAN!', 'BELI SATU DAPAT DUA', 'SEMUA KENA, ADIL KAN?', 'SKAK RAMAI-RAMAI!', 'KO SEMUA SA TAMPUNG!', 'KO SEMUA SA TAMPUNG, LOCO!', 'AMBOY! SEKALI SKAK, RAME KORBANNYA'],
    stale: ['BUNTU! MALAH DAPAT POIN', 'NGGAK BISA GERAK, KAYAK JAKARTA'],
  };
  const hash = (a, b) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 1, 0xC2B2AE35); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); return (h ^ (h >>> 13)) >>> 0; };
  // {b} = yang rugi. Kalimat berhuruf besar semua memakai nama berhuruf besar juga
  const fill = (t, b) => t.replace(/\{b\}/g, () => /[a-z]/.test(t.replace(/\{b\}/g, '')) ? b : String(b).toUpperCase());
  const pick = (k, seed, ply, b = '') => fill(TXT[k][hash(seed, ply) % TXT[k].length], b);
  // Suara untuk bidak yang dimakan: kodok atau meme, tidak pernah dua-duanya. dice 0-99
  function gag(t, dice, v = 1) { const at = { q: 60, r: 40, free: 25 }[t] || 0; if (dice < at) Sfx.frog({ q: 1, r: .7, free: .6 }[t] * v); else Sfx.meme({ q: 'boom', r: ['tss', 'bruh', 'boom'][dice % 3], free: dice < 75 ? ['bruh', 'salah'][dice % 2] : '', small: dice < 12 ? 'tss' : dice < 20 ? 'bruh' : '' }[t], .8 * v, .2); }

  // Gelembung kecil di bar pemain i (0/1, atau elemen kartu pemain di mode 3-4 pemain)
  function bubble(i, text, { emo = false, sec = 3.4 } = {}) {
    const e = (typeof i === 'number' ? document.querySelector('#bar' + i) : i).querySelector('.bub'); e.hidden = true; void e.offsetWidth; e.textContent = text; e.classList.toggle('emo', emo); e.hidden = false;
    clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000);
  }
  // Tulisan besar di tengah papan. Tidak menghalangi sentuhan, dan makin singkat kalau waktunya mepet
  // Kalau ada bidak yang sedang dihajar, tulisannya menunggu dulu supaya adegannya kelihatan
  let free = 0, later = 0; const hold = ms => { free = performance.now() + ms; };
  function banner(text, opt = {}) { clearTimeout(later); const w = free - performance.now(); if (w > 30) { document.querySelector('#boom').hidden = true; later = setTimeout(() => { if (document.querySelector(frame).offsetParent) paint(text, opt); }, w); } else paint(text, opt); }
  function paint(text, opt = {}) {
    if (opt.info) { note(text, opt); return; } const { c = '', t = '', sec = 1.7, bad = false, small = '' } = opt;
    const e = document.querySelector('#boom'); e.hidden = true; void e.offsetWidth; e.textContent = ''; e.classList.toggle('bad', bad);
    if (t) { const m = document.createElement('i'); m.style.backgroundImage = `url("${Pieces.uri(c, t, 'x')}")`; e.append(m); }
    if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); }
    const b = document.createElement('b'); b.textContent = text; e.append(b); e.hidden = false; e.style.animationDuration = sec + 's';
    clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000 - 30);
  }
  // Keterangan biasa (giliran, warna), bukan ejekan
  function note(text, { sec = 1.7, bad = false, small = '' } = {}) {
    const e = document.querySelector('#boom'); e.hidden = true; void e.offsetWidth; e.textContent = ''; e.classList.toggle('bad', bad);
    if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); }
    const b = document.createElement('b'); b.textContent = text; e.append(b); e.hidden = false; e.style.animationDuration = sec + 's';
    clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, sec * 1000 - 30);
  }
  // Pindahkan tulisan besar ke bingkai papan yang sedang dipakai
  let frame = '#frame';
  function at(sel) { frame = sel; document.querySelector(sel).append(document.querySelector('#boom')); }
  function shake(hard) { const b = document.querySelector(frame); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const k = hard ? 9 : 4; b.animate([0, 1, -1, .7, -.6, .3, 0].map((v, i) => ({ transform: `translate(${v * k}px,${(i % 2 ? -1 : 1) * v * k * .5}px)` })), { duration: hard ? 420 : 260 }); }

  // Reaksi terhadap satu langkah. mv = langkah chess.js, i = pelaku (0 aku, 1 lawan)
  function move(mv, i, { seed, ply, name, foe: loser, face, free, check, fast }) {
    const sec = fast ? 1.5 : undefined, say = k => pick(k, seed, ply, loser), dice = hash(seed + 77, ply) % 100, foe = mv.color === 'w' ? 'b' : 'w', bad = i === 1;
    const big = (k, t, hard) => { banner(say(k), { c: foe, t, sec, bad, face, by: i, small: name + ':' }); shake(hard); };
    if (mv.captured === 'q') { big('q', 'q', true); gag('q', dice); return; }
    if (mv.promotion) { banner(say('promo'), { sec, bad, face, by: i, small: name + ':' }); Sfx.meme('airhorn', .7, .5); return; }
    if (mv.captured === 'r') { big('r', 'r', true); gag('r', dice); return; }
    if (mv.isEnPassant()) { big('ep', 'p', false); Sfx.meme('dundun', .8, .2); return; }
    if (mv.captured && mv.captured !== 'p' && free) { big('free', mv.captured, false); gag('free', dice); return; }
    if (mv.captured) { bubble(i, say(mv.captured), { sec: fast ? 2 : 3.6 }); gag('small', dice); return; }
    if (check && dice < 65) { bubble(i, say('chk'), { sec: fast ? 1.8 : 3.2 }); return; }
    if ((mv.isKingsideCastle() || mv.isQueensideCastle()) && dice < 50) bubble(i, say('castle'));
  }
  return { TXT, pick, fill, gag, bubble, banner, hold, shake, move, hash, at };
})();
