// Pemutar suara. File-nya ada di folder audio/ dan dibuat oleh tools/buat-suara.js (bukan rekaman orang lain).
const Sfx = (() => {
  const VER = '?v=1', HIT = { pantai: 'brick', es: 'ice', api: 'stone', kuburan: 'stone', bulan: 'metal' };
  const FILES = ['click', 'shot1', 'shot2', 'shotfar', 'bolt', 'hit_brick', 'hit_ice', 'hit_stone', 'hit_metal', 'pop', 'frog', 'boing', 'bonk', 'thud', 'fly', 'fart', 'whoosh', 'scream1', 'scream2', 'scream3', 'yelp', 'say1', 'say2', 'say3', 'say4',
    'tick', 'go', 'low', 'late', 'cash', 'ammo', 'yes', 'womp', 'win', 'lose', 'step_pantai', 'step_es', 'step_api', 'step_kuburan', 'step_bulan', 'cele0', 'cele1', 'cele4', 'cele5'];
  // Suara meme: [nama file, tulisannya di chat]. Urutannya jadi nomor pesan (200 + urutan), jadi tambah di belakang saja. Dibuat oleh ../tools/suara-meme.js
  const MEMES = [['boom', 'DUUUM'], ['airhorn', 'TETOT TETOT!'], ['bruh', 'Bruh'], ['tss', 'Ba dum tss'], ['jangkrik', 'Krik krik'], ['biola', 'Biola sedih'], ['salah', 'Tet tot, salah!'], ['dundun', 'Dun dun DUN'], ['scratch', 'Ngiiik'], ['ngorok', 'Groook'], ['jago', 'Kukuruyuuk'], ['wilhelm', 'AAARGH!'], ['kentut', 'Brooot'], ['braam', 'BRAAAM']];
  // Kalimat chat cepat yang punya suara sendiri
  const GAGS = { 'Sa tampung ko, {b}': 'boom', 'Ko semua sa tampung': 'boom', 'Sa tampung demii': 'airhorn', 'Loco': 'scratch', 'Hoki kok bangga': 'tss', 'Gua kasih paham': 'braam', 'Bawak latak': 'dundun', 'Surend dek': 'biola', 'Apa coba': 'bruh', 'Ambatukamm': 'wilhelm' };
  FILES.push(...MEMES.map(m => m[0]));
  // Panjang satu putaran (detik). File-nya punya 0,25 detik tambahan di tiap ujung supaya sambungannya mulus.
  const bars = (n, bpm) => n * 15 / bpm, LOOP = { mus_menu: bars(256, 104), mus_pantai: bars(256, 112), mus_es: bars(256, 92), mus_api: bars(256, 126), mus_kuburan: bars(384, 138), mus_bulan: bars(256, 104), amb_pantai: 16, amb_es: 16, amb_api: 15, amb_kuburan: 16, amb_bulan: 16 };
  // Suasana musik tiap sudut kamera: [volume, batas nada tinggi]. Lewat teropong musik terdengar teredam.
  const SCENE = { menu: [1, 20000], hide: [.85, 20000], watch: [.7, 6000], scope: [.5, 850], kill: [.22, 1500], cele: [0, 1500], over: [.3, 20000], replay: [.3, 900] };
  const vol = { mus: .6, sfx: .9 }, ready = {}, wait = {}, loops = { mus: null, amb: null };
  let ac = null, master, bus = {}, tone, duck, muted = false, hidden = false, scene = '', cele = null, laugh = null, joke = null, want = { mus: null, amb: null }, dec = null;
  const rnd = (a, b) => a + Math.random() * (b - a), one = (...a) => a[Math.floor(Math.random() * a.length)];

  // Decode tidak perlu menunggu sentuhan pertama, jadi efek sudah siap sebelum dipakai.
  // Koneksi jelek: coba lagi sampai 4 kali. Game yang dibuka langsung sebagai file memakai <audio> ('tag').
  const nap = ms => new Promise(r => setTimeout(r, ms));
  async function fetchBuf(n) {
    for (let k = 0; k < 4 && location.protocol !== 'file:'; k++) {
      try {
        const r = await fetch('audio/' + n + '.mp3' + VER); if (!r.ok) throw r.status;
        dec = dec || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
        return await dec.decodeAudioData(await r.arrayBuffer());
      } catch { await nap(500 * 2 ** k + Math.random() * 300); }
    }
    return 'tag';
  }
  const load = n => wait[n] || (wait[n] = fetchBuf(n).then(b => (ready[n] = b)));
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; c.knee.value = 8; c.attack.value = .003; c.release.value = .18; c.connect(master); master.connect(ac.destination);
        for (const k of ['sfx', 'mus', 'amb']) { bus[k] = ac.createGain(); }
        tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = .5; tone.frequency.value = 20000; duck = ac.createGain();
        bus.mus.connect(tone); tone.connect(duck); duck.connect(c); bus.sfx.connect(c); bus.amb.connect(c);
        levels(0); const s = scene; scene = ''; setScene(s || 'menu'); swap('mus'); swap('amb');
      }
      if (ac.state !== 'running') ac.resume();
    } catch { ac = null; }
  }
  const to = (p, v, tau = .08, at = 0) => { const t = ac.currentTime + at; p.setTargetAtTime(v, t, Math.max(.001, tau)); };
  function levels(tau = .08) {
    if (!ac) return;
    to(master.gain, muted ? 0 : 1, tau); to(bus.sfx.gain, vol.sfx, tau); to(bus.mus.gain, hidden ? 0 : vol.mus, tau); to(bus.amb.gain, hidden ? 0 : vol.sfx, tau);
    for (const k in loops) if (loops[k] && loops[k].tag) loops[k].tag.volume = muted || hidden ? 0 : (k === 'mus' ? vol.mus : vol.sfx);
  }
  function tag(n, v, loop) { const a = new Audio('audio/' + n + '.mp3'); a.volume = muted ? 0 : Math.min(1, v); a.loop = !!loop; a.play().catch(() => {}); return a; }
  // Mainkan efek. pan -1 kiri .. 1 kanan, rate = tinggi nada, at = jeda detik
  function play(n, { v = 1, rate = 1, pan = 0, at = 0 } = {}) {
    if (!ac) return null; const b = ready[n]; if (!b) { load(n); return null; }
    if (b === 'tag') { let a = null, off = false; const id = setTimeout(() => { if (!off) a = tag(n, v * vol.sfx); }, at * 1000); return { stop() { off = true; clearTimeout(id); if (a) a.pause(); } }; }
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(bus.sfx); } else g.connect(bus.sfx);
    s.start(t); return { stop(f = .25) { try { g.gain.setTargetAtTime(0, ac.currentTime, f / 3); s.stop(ac.currentTime + f * 2); } catch { /* sudah selesai */ } } };
  }
  // Ganti lagu/suasana dengan perpindahan halus
  async function swap(k) {
    const n = want[k]; if (!ac || (loops[k] && loops[k].n === n)) return;
    const b = n ? ready[n] || await load(n) : null; if (want[k] !== n || (loops[k] && loops[k].n === n)) return;
    const old = loops[k]; loops[k] = null;
    if (old) { if (old.tag) old.tag.pause(); else { to(old.g.gain, 0, .3); old.s.stop(ac.currentTime + 1.6); } if (old.n !== n) { delete ready[old.n]; delete wait[old.n]; } }
    if (!n) return;
    if (b === 'tag') { loops[k] = { n, tag: tag(n, k === 'mus' ? vol.mus : vol.sfx, true) }; return; }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + LOOP[n]; g.gain.value = 0; to(g.gain, 1, .35); s.connect(g); g.connect(bus[k]); s.start(0, .25); loops[k] = { n, s, g };
  }
  // Semua suara ketawa memakai kodok. Hanya satu yang bunyi: ketawa baru menghentikan yang lama.
  // times = jeda mulai (detik), boleh lebih dari satu supaya ketawanya bersambung
  function frog(v, ...times) { hushJoke(); if (laugh) laugh.stop(.1); const all = times.map(at => play('frog', { v, at })); return laugh = { stop: f => all.forEach(h => h && h.stop(f)) }; }
  // Suara meme: hanya satu yang bunyi pada satu waktu, yang baru menghentikan yang lama. at = jeda detik
  function meme(n, v = .85, at = 0) { hushJoke(); if (!n) return; joke = play(n, { v, at }); if (joke) dip(.4, at + 1.2); }
  function hushJoke(f = .06) { if (joke) joke.stop(f); joke = null; }
  function setScene(m) { if (m === scene || !SCENE[m]) return; scene = m; if (ac) { to(duck.gain, SCENE[m][0], m === 'cele' ? .1 : .3); to(tone.frequency, SCENE[m][1], .15); } }
  function dip(v = .4, hold = .3) { if (ac && scene) { to(duck.gain, SCENE[scene][0] * v, .012); to(duck.gain, SCENE[scene][0], .35, hold); } }
  for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; levels(.1); });

  return {
    unlock, scene: setScene, load, MEMES, GAGS, meme,
    async preload() { for (let i = 0; i < FILES.length; i += 6) await Promise.all(FILES.slice(i, i + 6).map(load)); }, // bertahap, 6 sekaligus
    // id map, atau 'menu'
    music(id) { want.mus = 'mus_' + id; want.amb = id === 'menu' ? null : 'amb_' + id; Object.values(want).forEach(n => n && load(n)); swap('mus'); swap('amb'); },
    volumes(mus, sfx, m) { vol.mus = mus; vol.sfx = sfx; muted = m; levels(); },
    shot(own, reload) { dip(); if (own) { play(one('shot1', 'shot2'), { rate: rnd(.96, 1.04) }); if (reload) play('bolt', { v: .8, at: .42 }); } else play('shotfar', { rate: rnd(.97, 1.03) }); },
    wall(map, near, pan) { play('hit_' + HIT[map], { v: near ? 1 : .4, rate: rnd(.88, 1.1), pan, at: near ? .02 : .17 }); },
    pop() { play('pop', { rate: rnd(.92, 1.1) }); dip(.3, .6); },
    // Badan yang masih memantul tidak ikut berbunyi saat selebrasi
    boing(v = 1) { if (scene !== 'cele') play('boing', { v: .25 + v * .5, rate: rnd(.85, 1.3) }); },
    bonk() { if (scene !== 'cele') play(one('bonk', 'thud'), { rate: rnd(.85, 1.15) }); },
    // Jeritan mengikuti nada suara kostum
    frog() { frog(1, .12); dip(.35, 3.6); },
    scream(p = 1) { play(one('scream1', 'scream2'), { rate: p * rnd(.95, 1.06), at: .06 }); },
    fly(p = 1, slow) { const k = slow ? .78 : 1; play('fly', { v: .8, rate: k * rnd(.96, 1.04), at: .04 }); play('scream3', { v: .75, rate: p * k, at: .1 }); },
    point(mine) { play(mine ? 'yes' : 'womp', { v: .8, at: 1.15 }); },
    say(p = 1) { play(one('say1', 'say2', 'say3', 'say4'), { rate: p * rnd(.94, 1.08) }); },
    giggle() { frog(.7, 0); },
    dance() { const h = play('cele0', { v: .45 }); if (h) setTimeout(() => h.stop(.4), 2300); dip(.3, 2.2); },
    fart() { play('fart', { rate: rnd(.85, 1.15) }); dip(.4, 1); }, whoosh() { play('whoosh'); }, womp() { play('womp', { v: .7 }); }, stamp() { play('thud', { v: .8, rate: rnd(1.2, 1.5) }); },
    // Rekaman ejekan lawan: contoh suara mono 16 kHz
    voice(pcm) { if (!ac) return; const b = ac.createBuffer(1, pcm.length, 16000), s = ac.createBufferSource(); b.getChannelData(0).set(pcm); s.buffer = b; s.connect(bus.sfx); s.start(ac.currentTime + .15); },
    // soft = ada rekaman suara yang diputar, jadi jingle dikecilkan
    cele(i, soft) { const v = soft ? .35 : 1; if (cele) cele.stop(.12); hushJoke(.2); play('whoosh', { v: .7 }); cele = i === 2 || i === 3 ? frog(v, .06, 3.75) : play('cele' + i, { v, at: .06 }); }, // 2 = Ngakak, 3 = Nangis,
    endCele() { if (cele) cele.stop(.5); cele = null; },
    step(map, v = 1) { play('step_' + map, { v, rate: rnd(.86, 1.16) }); },
    cash() { play('cash'); }, ammo() { play('ammo'); }, tick(n) { play('tick', { rate: [1, 1.12, 1][n % 3] }); }, go() { play('go'); dip(.5, .5); }, low(n) { play('low', { v: .6 + (5 - n) * .1 }); }, late() { play('late', { v: .8 }); }, click() { play('click', { rate: rnd(.95, 1.06) }); },
    win() { play('win'); dip(.4, 4); }, lose() { play('lose'); dip(.4, 3.5); },
    // hanya untuk pemeriksaan
    probe() { return { ac, out: master, loops, want, scene, ready }; },
  };
})();
