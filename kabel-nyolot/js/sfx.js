// Pemutar suara. File-nya ada di audio/ dan dibuat oleh tools/buat-suara.js, kecuali frog.mp3 (dari pemilik game).
const Sfx = (() => {
  const VER = '?v=1', FILES = ['click', 'pop', 'cheer', 'frog', 'go', 'low', 'lose', 'win', 'ooh', 'say1', 'say2', 'say3', 'say4', 'tick', 'ting', 'womp', 'yes', 'kabel', 'bilah', 'tebas', 'ulti', 'luka', 'luka2', 'gugur', 'lurus', 'bentur', 'klakson', 'kereta', 'kebo', 'seruput', 'padam'];
  // Suara meme: [nama file, tulisannya di chat]. Urutannya jadi nomor pesan (200 + urutan), jadi tambah di belakang saja. Dibuat oleh ../tools/suara-meme.js
  const MEMES = [['boom', 'DUUUM'], ['airhorn', 'TETOT TETOT!'], ['bruh', 'Bruh'], ['tss', 'Ba dum tss'], ['jangkrik', 'Krik krik'], ['biola', 'Biola sedih'], ['salah', 'Tet tot, salah!'], ['dundun', 'Dun dun DUN'], ['scratch', 'Ngiiik'], ['ngorok', 'Groook'], ['jago', 'Kukuruyuuk'], ['wilhelm', 'AAARGH!'], ['kentut', 'Brooot'], ['braam', 'BRAAAM']];
  // Kalimat chat cepat yang punya suara sendiri
  const GAGS = { 'Sa tampung ko': 'boom', 'Ko semua sa tampung': 'boom', 'Sa tampung demii': 'airhorn', 'Loco': 'scratch', 'Hoki kok bangga': 'tss', 'Gua kasih paham': 'braam', 'Bawak latak': 'dundun', 'Surend dek': 'biola', 'Apa coba': 'bruh', 'Ambatukamm': 'wilhelm' };
  // Kabel menancap: lima suara yang sekeluarga dan sama kerasnya, jadi cocok untuk kabel keberapa pun. Diacak, tapi tidak pernah sama dua kali berturut-turut
  const KAIT = ['kait', 'kait2', 'kait3', 'kait4', 'kait5']; let kaitLalu = -1;
  function pilihKait() { let k = Math.floor(Math.random() * (KAIT.length - (kaitLalu >= 0 ? 1 : 0))); if (kaitLalu >= 0 && k >= kaitLalu) k++; kaitLalu = k; return KAIT[k]; }
  FILES.push(...KAIT, ...MEMES.map(m => m[0]));
  const LOOP = { mus_malam: 256 * 15 / 142 }; // panjang satu putaran (detik); file punya 0,25 detik tambahan di tiap ujung
  const vol = { mus: .5, sfx: .9 }, ready = {}, wait = {};
  let ac = null, master, sfx, mus, duck, muted = false, hidden = false, loop = null, want = '', dec = null, laugh = null, joke = null, calm = 1;
  const rnd = (a, b) => a + Math.random() * (b - a), one = (...a) => a[Math.floor(Math.random() * a.length)], nap = ms => new Promise(r => setTimeout(r, ms));
  // Koneksi jelek: coba lagi sampai 4 kali. Game yang dibuka langsung sebagai file memakai <audio> ('tag')
  async function fetchBuf(n) {
    for (let k = 0; k < 4 && location.protocol !== 'file:'; k++) {
      try { const r = await fetch('audio/' + n + '.mp3' + VER); if (!r.ok) throw r.status; dec = dec || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100); return await dec.decodeAudioData(await r.arrayBuffer()); }
      catch { await nap(500 * 2 ** k + Math.random() * 300); }
    }
    return 'tag';
  }
  const load = n => wait[n] || (wait[n] = fetchBuf(n).then(b => (ready[n] = b)));
  const to = (p, v, tau = .08, at = 0) => p.setTargetAtTime(v, ac.currentTime + at, Math.max(.001, tau));
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); const c = ac.createDynamicsCompressor();
        c.threshold.value = -9; c.ratio.value = 6; c.knee.value = 8; c.attack.value = .003; c.release.value = .18; c.connect(master); master.connect(ac.destination);
        sfx = ac.createGain(); mus = ac.createGain(); duck = ac.createGain(); sfx.connect(c); mus.connect(duck); duck.connect(c); levels(0); swap();
      }
      if (ac.state !== 'running') ac.resume();
    } catch { ac = null; }
  }
  function levels(tau = .08) { if (!ac) return; to(master.gain, muted ? 0 : 1, tau); to(sfx.gain, vol.sfx, tau); to(mus.gain, hidden ? 0 : vol.mus, tau); if (loop && loop.tag) loop.tag.volume = muted || hidden ? 0 : vol.mus * calm; }
  function tag(n, v, l) { const a = new Audio('audio/' + n + '.mp3'); a.volume = muted ? 0 : Math.min(1, v); a.loop = !!l; a.play().catch(() => {}); return a; }
  let bunyiKabel = 0;
  function play(n, { v = 1, rate = 1, at = 0 } = {}) {
    if (!ac) return null; const b = ready[n]; if (!b) { load(n); return null; }
    if (b === 'tag') { let a = null, off = false; const id = setTimeout(() => { if (!off) a = tag(n, v * vol.sfx); }, at * 1000); return { stop() { off = true; clearTimeout(id); if (a) a.pause(); } }; }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfx); s.start(ac.currentTime + at);
    return { stop(f = .25) { try { g.gain.setTargetAtTime(0, ac.currentTime, f / 3); s.stop(ac.currentTime + f * 2); } catch { /* sudah selesai */ } } };
  }
  async function swap() {
    const n = want; if (!ac || !n || loop) return; const b = ready[n] || await load(n); if (loop) return;
    if (b === 'tag') { loop = { tag: tag(n, vol.mus * calm, true) }; return; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + LOOP[n]; s.connect(mus); s.start(0, .25); loop = { s };
  }
  function dip(v = .4, hold = .3) { if (ac) { to(duck.gain, calm * v, .012); to(duck.gain, calm, .35, hold); } }
  // Semua suara ketawa dan nangis memakai kodok. Hanya satu yang bunyi pada satu waktu
  function frog(v = .8) { hushJoke(); if (laugh) laugh.stop(.1); laugh = play('frog', { v }); dip(.35, 3.6); }
  // Suara meme: hanya satu yang bunyi pada satu waktu, yang baru menghentikan yang lama. at = jeda detik
  function meme(n, v = .85, at = 0) { hushJoke(); if (!n) return; joke = play(n, { v, at }); if (joke) dip(.4, at + 1.2); }
  function hushJoke(f = .06) { if (joke) joke.stop(f); joke = null; }
  for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; levels(.1); });
  return {
    unlock, frog, MEMES, GAGS, meme, hush() { if (laugh) laugh.stop(.3); laugh = null; },
    async preload() { for (let i = 0; i < FILES.length; i += 6) await Promise.all(FILES.slice(i, i + 6).map(load)); },
    music(n) { want = n; swap(); }, scene(v) { calm = v; if (ac) to(duck.gain, v, .4); levels(); }, // musik lebih pelan di menu
    volumes(m, s, off) { vol.mus = m; vol.sfx = s; muted = off; levels(); },
    // v = keras, makin jauh dari pemain makin pelan
    // Kabel yang diberondong cukup berbunyi 25 kali per detik
    kabel(v = 1, meleset) { const n = performance.now(); if (n - bunyiKabel < 40) return; bunyiKabel = n; play('kabel', { v: .55 * v, rate: rnd(.94, 1.08) * (meleset ? .82 : 1) }); }, kait(v = 1) { play(pilihKait(), { v: .7 * v, rate: rnd(.97, 1.03) }); }, gulung(v = 1) { play('kabel', { v: .3 * v, rate: rnd(1.45, 1.6) }); }, putar(v = 1) { play('bilah', { v: .75 * v, rate: rnd(.95, 1.06) }); }, tebas(v = 1) { play('tebas', { v: .5 * v, rate: rnd(.92, 1.12) }); }, ulti(v = 1) { play('ulti', { v: .95 * v }); dip(.5, .5); },
    luka(besar, v = 1) { play(besar ? 'luka2' : 'luka', { v: (besar ? .85 : .5) * v, rate: rnd(.92, 1.08) }); }, gugur() { play('gugur', { v: 1 }); dip(.25, 1); }, lurus(v = 1) { play('lurus', { v: .6 * v }); }, bentur(v = 1) { play('bentur', { v: .6 * v, rate: rnd(.85, 1.1) }); }, tabrak(v = 1) { play('luka2', { v, rate: .7 }); play('bentur', { v, rate: .75 }); }, klakson(n = 'angkot') { if (n === 'odong') { [0, 4, 7, 4].forEach((d, i) => setTimeout(() => play('ting', { v: .55, rate: .8 * 2 ** (d / 12) }), i * 170)); return; } play(n === 'angkot' ? 'klakson' : n, { v: n === 'kereta' ? .75 : .6 }); }, minum(v = 1) { play('seruput', { v: .8 * v }); }, padam() { play('padam', { v: .8 }); }, nyala() { play('padam', { v: .5, rate: 1.5 }); }, kombo(n) { play('ting', { v: .7, rate: 2 ** (Math.min(9, (n - 2) * 2) / 12) }); },
    cheer() { play('cheer', { v: .7 }); }, ooh() { play('ooh', { v: .9 }); }, pop() { play('pop', { v: .6 }); }, ting() { play('ting', { v: .7 }); }, say(p = 1) { play(one('say1', 'say2', 'say3', 'say4'), { rate: p * rnd(.94, 1.08), v: .8 }); }, tick() { play('tick', { v: .5 }); }, low() { play('low', { v: .8 }); }, go() { play('go', { v: .7 }); }, click() { play('click', { rate: rnd(.95, 1.06) }); }, yes() { play('yes', { v: .8 }); }, womp() { play('womp', { v: .7 }); },
    win() { play('win'); dip(.3, 4); }, lose() { play('lose'); dip(.3, 3.5); },
    probe: () => ({ ac, out: master, ready, loop }), // hanya untuk pemeriksaan
  };
})();
