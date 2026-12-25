// Pemutar suara. File-nya ada di audio/ dan dibuat oleh tools/buat-suara.js, kecuali frog.mp3 (dari pemilik game).
const Sfx = (() => {
  const VER = '?v=1', FILES = ['click', 'kick', 'net', 'cheer', 'ooh', 'peluit', 'tampar', 'frog', 'post', 'pop', 'clap', 'boing', 'bonk', 'whoosh', 'yelp', 'scream1', 'scream2', 'kaca', 'omel', 'kambing', 'ayam', 'ledak', 'pecah', 'fart', 'say1', 'say2', 'say3', 'say4', 'tick', 'low', 'go', 'yes', 'womp', 'win', 'lose', 'cele0', 'cele1', 'cele4', 'cele5'];
  // Suara meme: [nama file, tulisannya di chat]. Urutannya jadi nomor pesan (200 + urutan), jadi tambah di belakang saja. Dibuat oleh ../tools/suara-meme.js
  const MEMES = [['boom', 'DUUUM'], ['airhorn', 'TETOT TETOT!'], ['bruh', 'Bruh'], ['tss', 'Ba dum tss'], ['jangkrik', 'Krik krik'], ['biola', 'Biola sedih'], ['salah', 'Tet tot, salah!'], ['dundun', 'Dun dun DUN'], ['scratch', 'Ngiiik'], ['ngorok', 'Groook'], ['jago', 'Kukuruyuuk'], ['wilhelm', 'AAARGH!'], ['kentut', 'Brooot'], ['braam', 'BRAAAM']];
  // Kalimat chat cepat yang punya suara sendiri
  const GAGS = { 'Sa tampung ko, {b}': 'boom', 'Ko semua sa tampung': 'boom', 'Sa tampung demii': 'airhorn', 'Loco': 'scratch', 'Hoki kok bangga': 'tss', 'Gua kasih paham': 'braam', 'Bawak latak': 'dundun', 'Surend dek': 'biola', 'Apa coba': 'bruh', 'Ambatukamm': 'wilhelm' };
  FILES.push(...MEMES.map(m => m[0]));
  const LOOP = { mus_lapangan: 256 * 15 / 136 }; // panjang satu putaran (detik); file punya 0,25 detik tambahan di tiap ujung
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
    music(n) { want = n; swap(); }, scene(v) { calm = v; if (ac) to(duck.gain, v, .4); levels(); }, // musik lebih pelan saat berpikir
    volumes(m, s, off) { vol.mus = m; vol.sfx = s; muted = off; levels(); },
    kick(p = .7) { play('kick', { v: .6 + p * .4, rate: rnd(.92, 1.06) }); play('whoosh', { v: .5, at: .03 }); }, net() { play('net'); }, cheer() { play('cheer', { v: .8 }); }, ooh() { play('ooh', { v: .9 }); }, clap() { play('clap', { v: .8 }); play('bonk', { v: .4 }); },
    whistle() { play('peluit', { v: .7 }); }, slap() { play('tampar'); }, post() { play('post'); }, glass() { play('kaca'); }, goat(r = 1) { play('kambing', { rate: r * rnd(.95, 1.05) }); }, hen() { play('ayam', { rate: rnd(.95, 1.1), v: .8 }); }, blast() { play('ledak'); dip(.3, 1); }, splat() { play('pecah'); }, scold() { play('omel'); },
    pop() { play('pop', { v: .7 }); }, boing(v = .6) { play('boing', { v: .6 * v }); }, bonk() { play('bonk', { v: .5, rate: rnd(.9, 1.1) }); }, whoosh() { play('whoosh', { v: .7 }); }, yelp() { play('yelp', { rate: rnd(.95, 1.1) }); }, scream() { play(one('scream1', 'scream2'), { v: .8, rate: rnd(.95, 1.1) }); }, fart() { play('fart'); },
    say(p = 1) { play(one('say1', 'say2', 'say3', 'say4'), { rate: p * rnd(.94, 1.08) }); }, tick() { play('tick', { v: .7 }); }, low() { play('low', { v: .8 }); }, go() { play('go', { v: .7 }); }, click() { play('click', { rate: rnd(.95, 1.06) }); }, yes() { play('yes', { v: .8 }); }, womp() { play('womp', { v: .7 }); },
    // Selebrasi: ngakak (2) dan nangis (3) memakai kodok, sisanya punya lagu sendiri
    cele(k) { this.hush(); hushJoke(.2); if (k === 2 || k === 3) { frog(.9); return; } laugh = play('cele' + k, { v: .9 }); dip(.12, 4.6); },
    win() { play('win'); dip(.3, 4); }, lose() { play('lose'); dip(.3, 3.5); },
    probe: () => ({ ac, out: master, ready, loop }), // hanya untuk pemeriksaan
  };
})();
