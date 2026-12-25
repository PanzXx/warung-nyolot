// Suara game bilyar. Meme dan tawa memakai rekaman di audio/ (sama seperti game lain, tawa selalu frog.mp3).
// Bunyi bola (tok, pantulan rel, lubang) dibuat sendiri dengan sintesis, jadi ringan dan tidak perlu file tambahan.
const Sfx = (() => {
  const VER = '?v=1', FILES = ['frog', 'boom', 'airhorn', 'bruh', 'tss', 'jangkrik', 'biola', 'salah', 'dundun', 'scratch', 'ngorok', 'jago', 'wilhelm', 'kentut', 'braam', 'win', 'lose', 'cheer', 'ooh', 'yes', 'pop', 'ting', 'womp'];
  // Suara meme: [nama file, tulisannya di chat]. Urutannya jadi nomor pesan (200 + urutan), jadi tambah di belakang saja.
  const MEMES = [['boom', 'DUUUM'], ['airhorn', 'TETOT TETOT!'], ['bruh', 'Bruh'], ['tss', 'Ba dum tss'], ['jangkrik', 'Krik krik'], ['biola', 'Biola sedih'], ['salah', 'Tet tot, salah!'], ['dundun', 'Dun dun DUN'], ['scratch', 'Ngiiik'], ['ngorok', 'Groook'], ['jago', 'Kukuruyuuk'], ['wilhelm', 'AAARGH!'], ['kentut', 'Brooot'], ['braam', 'BRAAAM']];
  // Kalimat chat cepat yang punya suara sendiri
  const GAGS = { 'Sa tampung ko, {b}': 'boom', 'Ko semua sa tampung': 'boom', 'Sa tampung demii': 'airhorn', 'Loco': 'scratch', 'Hoki kok bangga': 'tss', 'Gua kasih paham': 'braam', 'Bawak latak': 'dundun', 'Surend dek': 'biola', 'Apa coba': 'bruh', 'Ambatukamm': 'wilhelm' };
  let ac = null, master = null, noise = null, joke = null, nyala = true;
  const buf = {}, tunggu = {};
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        for (const n of FILES.concat(MEMES.map(m => m[0]))) load(n);
      }
      if (ac.state !== 'running') ac.resume();
    } catch { /* tanpa suara */ }
  }
  function load(n) {
    if (!ac || location.protocol === 'file:') return null;
    return tunggu[n] || (tunggu[n] = fetch('audio/' + n + '.mp3' + VER).then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a)).then(b => (buf[n] = b)).catch(() => null));
  }
  function play(n, { v = 1, at = 0 } = {}) {
    if (!ac || !nyala) return null; const b = buf[n]; if (!b) { load(n); return null; }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(master); s.start(ac.currentTime + at);
    return { stop(f = .1) { try { g.gain.setTargetAtTime(0, ac.currentTime, f / 3); s.stop(ac.currentTime + f * 2); } catch { /* sudah selesai */ } } };
  }
  // Satu meme pada satu waktu. Tidak menimpa tawa kodok.
  function meme(n, v = .85, at = 0) { if (joke) joke.stop(.06); joke = null; if (!n) return; joke = play(n, { v, at }); }
  function frog(v = .8) { play('frog', { v }); }
  function nyalaSuara(on) { nyala = !!on; if (!on && joke) joke.stop(.05); }
  // Bunyi sintesis
  function bunyi(f0, f1, dur, tipe, vol, at = 0) {
    if (!ac || !nyala) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipe; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function serpih(freq, Q, dur, vol, at = 0) {
    if (!ac || !nyala) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = Q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .3, dur + .02);
  }
  // Bola beradu: dua nada tinggi pendek seperti gading, plus sedikit desis. Makin keras makin nyaring
  const klik = (v = .5) => { const k = Math.min(1, .15 + v); bunyi(3100 + Math.random() * 300, 2500, .035, 'sine', .34 * k); bunyi(5600, 4800, .016, 'triangle', .16 * k); serpih(3600, .9, .022, .3 * k); };
  const pantul = (v = .5) => { bunyi(170, 62, .11, 'sine', Math.min(.42, .1 + v * .4)); serpih(480, .8, .07, Math.min(.25, .04 + v * .2)); };
  // Bola jatuh: gedebuk, lalu menggelinding di dalam lubang
  const masuk = () => { bunyi(210, 74, .2, 'sine', .5); serpih(700, .8, .07, .32); for (let i = 0; i < 4; i++) serpih(1500 - i * 180, 3, .03, .16 - i * .03, .1 + i * .065); };
  const stik = (v = .5) => { bunyi(900, 300, .05, 'triangle', .2 + v * .3); serpih(1700, 1.4, .035, .2 + v * .4); };
  const pecah = () => { for (let i = 0; i < 9; i++) serpih(2600 + Math.random() * 2400, 1.2, .03, .34 - i * .03, i * .017 + Math.random() * .01); bunyi(120, 45, .25, 'sine', .5); };
  const tik = () => serpih(3000, 4, .012, .1), koin = () => { for (let i = 0; i < 6; i++) bunyi(1500 + i * 130, 1700 + i * 130, .07, 'square', .045, i * .07); }, meong = () => { bunyi(620, 940, .16, 'sawtooth', .07); bunyi(940, 520, .34, 'sawtooth', .07, .15); };
  // Nada berurutan (kemenangan, ultima, dentingan)
  function nada(list, jeda = .09, tipe = 'triangle', vol = .22) { list.forEach((f, i) => bunyi(f, f, .22, tipe, vol, i * jeda)); }
  return {
    unlock, meme, frog, MEMES, GAGS, FILES, nyala: nyalaSuara, get on() { return nyala; },
    klik, pantul, masuk, stik, pecah, tik, koin, meong, nada, bunyi,
    menang: () => nada([523, 659, 784, 1046], .11), kalah: () => { nada([392, 330, 262], .2, 'sine', .25); frog(.7); },
    ultima: () => nada([880, 1175, 1568], .07, 'sine', .18)
  };
})();
