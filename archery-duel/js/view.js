// Kamera, efek, dan urutan gambar. Membaca keadaan pertandingan (M) dan tidak pernah mengubahnya.
// Pemain 1 (lawan) memakai sudut pandangnya sendiri, jadi seluruh gambarnya dicerminkan.
const View = (() => {
  const R = Rules, { clamp, mix, smooth } = R, exp = Math.exp, sin = Math.sin, PI = Math.PI, FACE = ['sengak', 'sengak', 'ngakak', 'nangis', 'ngakak', 'sengak'];
  let stage, back, front, g, W = 1, H = 1, D = 1, cap = 2, S = 40, CX = 0, GY = 0, box = null, map = 'sawah', dock = { left: 0, bottom: null }, time = 0, BD = 1, drift = 0, shake = 0, slow = 0, cam = { z: 1, x: 0, y: 0, cx: 0, up: 0, i: -1 }, see = null, Z = 40, hold = 0, hen = null, slack = 0, bits = [], ground = [], label = null;
  const blank = () => ({ id: 'kasual', type: 'kayu', phi: 0, amp: 0, s: 0, air: 0, squash: 0, wasY: 0, look: '', lookT: 0, mood: 'biasa', bump: 0, stuck: [], rag: null, move: -1, mt: 0, aim: 0, pull: 0, flash: 0, nose: false, crown: false, fate: -1, ft: 0, act: -1, actT: 0, loose: 0 }), A = [blank(), blank()];

  // ---------- ukuran layar ----------
  function size() {
    W = innerWidth; H = innerHeight; const tall = H > W, left = tall ? 0 : dock.left; D = Math.min(devicePixelRatio || 1, cap, Math.sqrt(2.6e6 / (W * H))); GY = dock.bottom != null ? H - dock.bottom : tall ? H - Math.min(250, H * .32) : H * .8; S = Math.min((W - left) / (tall ? 20 : 21.4), GY / (tall ? 5.4 : 8.5)); CX = left + (W - left) / 2;
    // Latar digambar lebih tajam dari layar, karena ikut diperbesar kamera
    BD = Math.min(D * 1.5, Math.sqrt(5e6 / (W * H))); for (const [c, d] of [[back, BD], [front, D]]) { c.width = Math.round(W * d); c.height = Math.round(H * d); } box = { S, x0: -CX / S, x1: (W - CX) / S, top: GY / S, low: -(H - GY) / S }; see = box; Z = S * cam.z; paintBack();
  }
  function paintBack() { const c = back.getContext('2d'); c.setTransform(S * BD, 0, 0, -S * BD, CX * BD, GY * BD); Scene.paint(c, map, box); }
  function init() { stage = document.querySelector('#stage'); back = document.querySelector('#back'); front = document.querySelector('#front'); g = front.getContext('2d'); size(); addEventListener('resize', size); if (document.fonts) document.fonts.load('40px "Lilita One"').then(paintBack, () => {}); }
  // left dan bottom = bagian layar yang tertutup menu (piksel). null = tata letak pertandingan
  function setDock(left = 0, bottom = null) { if (dock.left === left && dock.bottom === bottom) return; dock = { left, bottom }; size(); }
  function setMap(m) { if (m === map) return; map = m; paintBack(); }
  const px = (i, x) => CX + (i ? -x : x) * S, py = y => GY - y * S;
  const screen = (i, x, y) => ({ x: cam.x + cam.z * px(i, x), y: cam.y + cam.z * py(y) });

  // ---------- serpihan ----------
  // Semua serpihan memakai koordinat layar pemain ini (x positif = kanan)
  const add = o => { if (bits.length > 170) bits.shift(); bits.push({ t: 0, vx: 0, vy: 0, gy: 0, life: 1, r: .1, a: 0, w: 0, ...o }); }, U = (a, b) => a + Math.random() * (b - a);
  const puff = (x, y, n = 6, c = '#fff', p = 1) => { for (let k = 0; k < n; k++) add({ k: 'puff', x: x + U(-.15, .15), y: y + U(0, .15), vx: U(-1.6, 1.6) * p, vy: U(.2, 1.4) * p, life: U(.3, .6), r: U(.1, .2) * p, c }); };
  const stars = (x, y, n = 8, c = '#ffd23c') => { for (let k = 0; k < n; k++) { const a = U(0, 7), v = U(2, 6); add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: sin(a) * v + 1.5, gy: -10, life: U(.45, .9), r: U(.09, .17), a: U(0, 7), w: U(-9, 9), c }); } };
  const confetti = n => { for (let k = 0; k < n; k++) add({ k: 'conf', x: U(box.x0, box.x1), y: box.top + U(0, 2.5), vx: U(-.6, .6), vy: U(-3.4, -1.6), life: U(2.6, 4.2), r: U(.09, .15), a: U(0, 7), w: U(-7, 7), c: ['#dc2038', '#ffc526', '#1f63d8', '#58b947', '#ff7fb5'][k % 5] }); };
  const words = (x, y, s, c = '#fff', z = .5, life = 1.1) => add({ k: 'text', x, y, vy: 1.5, gy: -1.2, life, r: z, s, c });
  function drawBits(dt) {
    bits = bits.filter(p => (p.t += dt) < p.life && p.y > -3); for (const p of bits) {
      p.vy += p.gy * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const u = p.t / p.life, x = p.x, y = p.y, r = p.r; g.globalAlpha = 1;
      if (p.k === 'puff') { g.globalAlpha = (1 - u) * .75; g.fillStyle = p.c; g.beginPath(); g.arc(x, y, r * (1 + u * 1.6), 0, 7); g.fill(); }
      else if (p.k === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const a = p.a + k * PI / 5, q = (k % 2 ? .45 : 1) * r * (1 - u * .5); g.lineTo(x + Math.cos(a) * q, y + sin(a) * q); } g.closePath(); g.lineWidth = .05; g.strokeStyle = INK; g.stroke(); g.fillStyle = p.c; g.fill(); }
      else if (p.k === 'conf') { g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-r, -r * .6, r * 2, r * 1.2); g.restore(); }
      else if (p.k === 'drop') { g.lineWidth = .04; g.strokeStyle = p.c; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + .2); g.stroke(); if (y < .05) p.t = p.life; }
      else if (p.k === 'fire') { const q = r * (1 - u * .5); for (const [z, c] of [[1, '#ff5a1f'], [.62, '#ffc526'], [.32, '#fff4b8']]) { g.beginPath(); g.moveTo(x - q * z, y); g.quadraticCurveTo(x - q * z * .6, y + q * 1.7 * z, x + sin(time * 17 + x * 9) * q * .3, y + q * 2.7 * z); g.quadraticCurveTo(x + q * z * .7, y + q * 1.5 * z, x + q * z, y); g.fillStyle = c; g.fill(); } }
      else if (p.k === 'ring') { g.globalAlpha = 1 - u; g.lineWidth = .09 * (1 - u) + .02; g.strokeStyle = p.c; g.beginPath(); g.arc(x, y, r * (.3 + u), 0, 7); g.stroke(); }
      else if (p.k === 'text') { g.globalAlpha = Math.min(1, (1 - u) * 3); const z = Math.max(r, 13 / Z) * (u < .12 ? .6 + u * 4.2 : 1.1), w = p.s.length * z * .3; Scene.text(g, p.s, w * 2 > see.x1 - see.x0 ? (see.x0 + see.x1) / 2 : clamp(x, see.x0 + w, see.x1 - w), y, z, p.c, z * .3); }
    } g.globalAlpha = 1;
  }

  // ---------- pemain ----------
  function reset(looks) { bits = []; ground = []; slow = shake = hold = 0; cam.i = -1; label = hen = null; looks.forEach((l, i) => { A[i] = { ...blank(), id: l.look, type: l.arrow, nose: !!l.nose }; }); }
  const setLook = (i, id, type) => { A[i].id = id; A[i].type = type; };
  function body(M, i, dt, t) {
    const a = A[i], night = map === 'kuburan', opt = { nose: a.nose, bump: a.bump, stuck: a.stuck, type: a.type, glow: night ? '#cfe0ff66' : null, line: Math.max(.055, 1.15 / Z) }, skin = skinById(a.id); a.lookT -= dt; a.flash = Math.max(0, a.flash - dt * 2.2);
    if (a.rag) {
      const w = dt * (slow > 0 ? .22 : 1); a.rag.step(w); const J = a.rag.joints(); a.ft += w; fate(M, i, a, J, w); if (a.gone) return; if (a.fate === 1 && a.ft > 2.3) return; Actor.paint(g, skin, J, { ...opt, look: a.fate === 0 && a.ft > 1.9 ? 'nangis' : 'tewas' }); return;
    }
    const b = R.pose(M.body[i], t), { x, y } = b, ease = k => Math.min(1, dt * k); a.air += ((y > .03 ? 1 : 0) - a.air) * ease(18); if (a.wasY > .06 && y <= .03) { a.squash = 1; puff(i ? -x : x, .03, 7, dust(), 1.3); Sfx.land(); } a.wasY = y; a.squash *= exp(-dt * 8); a.loose = Math.max(0, a.loose - dt);
    if (a.act >= 0 && ((a.actT -= dt) < 0 || M.aim[i] || y > .03)) a.act = -1; const danc = a.move >= 0 ? a.move : a.act, aim = M.aim[i]; if (danc >= 0) a.mt += dt; if (aim) { const k = i ? ease(16) : 1; a.aim = a.wasAim ? a.aim + (aim.a - a.aim) * k : aim.a; a.pull = a.wasAim ? a.pull + (aim.p - a.pull) * k : aim.p; } a.wasAim = !!aim;
    const J = Actor.pose({ x, y, c: 0, phi: a.phi, amp: a.amp, air: a.air, squash: a.squash, lean: 0, t: time + i, hop: skin.hop, move: danc, mt: a.mt, rest: clamp((t - M.last[i]) / 900, 0, 1), ...(aim || a.loose > 0 ? { aim: a.aim, pull: aim ? a.pull : 0, arrow: !!aim } : {}) });
    const look = a.lookT > 0 ? a.look : danc >= 0 ? FACE[danc] : aim || a.loose > 0 ? 'bidik' : (time * .27 + i * .4) % 1 < .035 ? 'kedip' : a.mood; a.head = { x: J.head.x, y: J.head.y }; const flip = y > .01 ? tumble(b) : 0; if (flip) { g.save(); g.translate(x, y + .95); g.rotate(flip); g.translate(-x, -y - .95); } Actor.paint(g, skin, J, { ...opt, look }); if (a.crown) crown(J.head); if (flip) g.restore(); if (danc === 3 && Math.random() < dt * 14) add({ k: 'drop', x: (i ? -1 : 1) * (J.head.x + U(-.2, .3)), y: J.head.y, vy: -2, gy: -6, life: .5, c: '#4db4ee' });
  }
  // Berputar waktu terpental: kena kepala salto penuh ke belakang, kena kaki nyungsep ke depan, sisanya terjengkang
  const tumble = b => b.z === R.HEAD ? PI * 2 * smooth(b.u, 0, 1) : sin(PI * b.u) * (b.z < 3 ? -.9 : 1.25);
  const dust = () => ({ sawah: '#c9b08a', gang: '#cfc8bd', pantai: '#fbe9b8', kuburan: '#8f97b0' })[map];
  function crown(h) { g.save(); g.translate(h.x, h.y); g.rotate(h.a); g.translate(0, .5 + sin(time * 3) * .02); g.beginPath(); [[-.27, 0], [-.31, .3], [-.13, .15], [0, .37], [.13, .15], [.31, .3], [.27, 0]].forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = .1; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffc526'; g.fill(); g.restore(); }
  // Nasib yang kalah: 0 = kehujanan sendirian lalu kesambar, 1 = langsung dibuatkan nisan, 2 = diterbangkan roket
  function fate(M, i, a, J, dt) {
    const f = a.ft, m = i ? -1 : 1; if (a.fate === 0 && f > 1.2) {
      const x = J.head.x, y = Math.max(2.5, J.head.y + 1.9), k = smooth(f, 1.2, 1.7); g.save(); if (i) g.scale(-1, 1); Scene.cloud(g, m * x, y, .85 * k, '#7f869c', 1); g.restore(); if (f > 1.6 && Math.random() < dt * 60) add({ k: 'drop', x: m * x + U(-.75, .75), y: y - .4, vy: -7, life: 1, c: '#6cc4f2' });
      if (f > 3 && !a.zap) { a.zap = 1; a.rag.kick(U(-1, 1), 5); shake = .25; Sfx.zap(); stars(m * x, J.head.y, 10); } if (f > 3 && f < 3.22) { g.beginPath(); [[0, y - .3], [-.2, y - .9], [.08, y - .85], [-.1, Math.max(.2, J.head.y + .2)], [.35, y - .72], [.1, y - .75], [.3, y - .3]].forEach(([p, q], n) => n ? g.lineTo(x + p, q) : g.moveTo(x + p, q)); g.closePath(); g.lineWidth = .1; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffe93b'; g.fill(); }
    }
    if (a.fate === 1 && f > 1.3) {
      if (!a.tomb) { a.tomb = clamp(J.hip.x, box.x0 + 1.2, -1.4); if (i) a.tomb = clamp(J.hip.x, -box.x1 + 1.2, -1.4); } const x = a.tomb, k = smooth(f, 1.3, 1.75), y = -1.9 * (1 - k); if (f > 1.72 && !a.zap) { a.zap = 1; shake = .2; Sfx.land(1); puff(m * x, .1, 12, dust(), 1.5); }
      if (f <= 2.3) Actor.paint(g, skinById(a.id), J, { look: 'tewas', nose: a.nose, bump: a.bump, stuck: a.stuck, line: Math.max(.055, 1.15 / Z) }); g.save(); g.beginPath(); g.rect(x - 2, 0, 4, 5); g.clip(); g.beginPath(); g.moveTo(x - .82, y); g.lineTo(x - .82, y + 1); g.arc(x, y + 1, .82, PI, 0, true); g.lineTo(x + .82, y); g.closePath(); g.lineWidth = .12; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#b9c0cf'; g.fill(); g.restore();
      g.save(); g.beginPath(); g.rect(x - 2, 0, 4, 5); g.clip(); g.translate(x, 0); if (i) g.scale(-1, 1); const nm = M.names[i].toUpperCase(); Scene.text(g, 'R.I.P.', 0, y + 1.42, .24, '#5b6276'); Scene.text(g, nm, 0, y + 1.05, Math.min(.34, 2.3 / nm.length), INK); Scene.text(g, 'gugur karena', 0, y + .7, .17, '#5b6276'); Scene.text(g, 'SKILL ISSUE', 0, y + .46, .22, '#b3142a'); g.restore();
    }
    if (a.fate === 2 && f > 1.1) {
      if (f < 2.7) { a.rag.kick((-J.hip.x - 5.6) * dt * .5, (f < 1.5 ? 24 : 40) * dt); if (!a.zap) { a.zap = 1; Sfx.whoosh(); Sfx.fart(); } for (const p of [J.fF, J.fB]) if (Math.random() < dt * 50) { add({ k: 'fire', x: m * p.x, y: p.y - .2, vy: -4, life: .3, r: .16 }); add({ k: 'puff', x: m * p.x, y: p.y - .3, vy: -2, vx: U(-.6, .6), life: .8, r: .2, c: '#fff' }); } } 
      if (!a.tomb && J.hip.y > see.top + 1) { a.tomb = 1; const y = see.top - 90 / Z; add({ k: 'ring', x: m * J.hip.x, y, life: .7, r: .9, c: '#fff' }); stars(m * J.hip.x, y, 5, '#fff'); Sfx.ting(); }
    }
  }

  // ---------- kejadian ----------
  function release(i, m) { const a = A[i]; a.aim = m.a; a.loose = .26; a.flash = 1; a.act = -1; }
  // Panah r menancap di pemain i. z = anggota tubuh (Rules.PART), b = badan saat kena
  function hit(i, z, p, ang, d, r) {
    const a = A[i], m = i ? -1 : 1, head = z === R.HEAD, J = Actor.pose({ x: p.b.x, y: 0, c: 0, phi: a.phi, amp: a.amp }); if (!a.rag && a.stuck.length < 9 && r) { const s = Actor.stick(J, z, p.x, p.y, ang, r.type); s.r = r; a.stuck.push(s); } a.look = 'sakit'; a.lookT = 1.1; a.act = -1; a.flash = 1; a.bump++; hold = .38; shake = Math.max(shake, head ? .28 : .15);
    const x = m * p.x; stars(x, p.y, head ? 14 : 8, head ? '#ff5a5a' : '#ffd23c'); add({ k: 'ring', x, y: p.y, life: .3, r: head ? 1.3 : .9, c: '#fff' }); words(x + m * -.2, p.y + .75, `-${d}`, head ? '#ff6b6b' : '#fff', head ? .76 : .6, 1.3); words(x, p.y + (head ? 1.5 : 1.35), R.PART[z].toUpperCase() + (head ? '!' : ''), '#ffd23c', head ? .54 : .42, 1.4);
  }
  function unstick(i, r) { A[i].stuck = A[i].stuck.filter(s => s.r !== r); }
  function land(i, h, r) { const m = i ? -1 : 1; if (h.kind === 'gone') return; if (h.kind === 'ayam') { grab(m * h.x, h.y, r.type); return; } ground.push({ x: m * h.x, y: h.y, a: i ? PI - Math.atan2(h.vy, h.vx) : Math.atan2(h.vy, h.vx), type: r.type, i, t: time }); if (ground.length > 26) ground.shift(); puff(m * h.x, h.y + .05, 5, h.kind === 'wall' ? '#d98a68' : dust()); if (r.A.hot) for (let k = 0; k < 4; k++) add({ k: 'fire', x: m * h.x + U(-.35, .35), y: h.kind === 'wall' ? h.y : 0, life: U(.8, 1.7), r: U(.1, .19) }); }
  function die(i, z, dir, M) {
    const a = A[i], b = R.pose(M.body[i], M.t), aim = M.aim[i], J = Actor.pose({ x: b.x, y: b.y, c: 0, phi: a.phi, amp: a.amp, ...(aim ? { aim: aim.a, pull: aim.p } : {}) }), big = z === R.HEAD ? 1.35 : 1; let hits = 0; delete J.bow;
    a.rag = Ragdoll.make(J, { v: { x: -U(2.4, 4) * big, y: U(4.2, 5.8) * big }, at: [0, 'fF', 'kF', 'eF', 'hip', 'neck', 'head'][z] || 'neck', hit: { x: dir * -7 * big, y: 3 }, spin: U(2, 5) * (z < 3 ? -1 : 1), edge: (i ? box.x1 : -box.x0) - .45, onHit(v, p) { if (hits++ < 7) { Sfx.thud(Math.min(1, v / 9)); puff((i ? -1 : 1) * p.x, .05, 3, dust()); } } });
    a.fate = -1; a.ft = 0; a.move = -1; slow = 1.15; shake = .3; cam.i = i;
  }
  const setFate = (i, k) => { const a = A[i]; if (a.rag && a.fate < 0) { a.fate = k; a.ft = 0; } };
  function dance(i, k) { const a = A[i]; if (a.rag) return; if (a.move !== k) a.mt = 0; a.move = k; }
  function gesture(i, k) { const a = A[i]; if (a.rag || a.move >= 0) return; a.act = k; a.actT = k === 4 ? 1.1 : 1.6; a.mt = 0; }
  const lookAs = (i, look, sec) => { A[i].look = look; A[i].lookT = sec; };

  // ---------- satu gambar ----------
  function arrows(M, t) {
    for (const r of M.arrows) {
      if (r.end) continue; const i = r.s, m = i ? -1 : 1, v = Math.max(r.m.t, t), p = R.at(r.A, v), x = m * p.x, dark = M.fog * (x > 0 ? .7 : .2); g.globalAlpha = 1 - dark;
      g.beginPath(); g.moveTo(x, p.y); for (let k = 1; k <= 7; k++) { const q = R.at(r.A, Math.max(r.m.t, v - k * 17)); g.lineTo(m * q.x, q.y); } g.lineWidth = .05; g.strokeStyle = r.A.hot ? '#ff8a3c88' : '#ffffff77'; g.stroke();
      g.save(); g.translate(x, p.y); if (i) g.scale(-1, 1); g.rotate(Math.atan2(p.vy, p.vx)); const z = Math.max(1, 17 / Z / .95); g.scale(z, z); Actor.arrow(g, r.type, r.A.hot ? time + 1 : 0); g.restore(); if (r.A.hot && Math.random() < .5) add({ k: 'puff', x, y: p.y, vy: .4, life: .35, r: .07, c: '#ffb14a' });
      if (p.y > see.top + .2) { const s = 9 / Z; g.globalAlpha = 1; g.beginPath(); g.moveTo(x, see.top - s * .6); g.lineTo(x - s, see.top - s * 2.3); g.lineTo(x + s, see.top - s * 2.3); g.closePath(); g.lineWidth = 4 / Z; g.strokeStyle = INK; g.stroke(); g.fillStyle = i ? '#ff8a94' : '#ffd23c'; g.fill(); }
    } g.globalAlpha = 1;
  }
  // ---------- ayam iseng ----------
  function drawHen(M, dt) {
    const want = M.phase === 'play' && R.hen(M.E, M.i); if (want && !hen) { hen = { st: 'in', t: 0, y: want.y, s: Math.random() < .5 ? -1 : 1, px: 0, py: 0 }; Sfx.boing(.7); } if (!hen) return; const h = hen, r = M.fly; h.t += dt; if (!want && h.st === 'in') Object.assign(h, { st: 'out', t: 0 });
    let x = sin(time * 1.3) * .32, y = h.y + sin(time * 3.1) * .13; if (h.st === 'in') { const k = smooth(h.t, 0, .9); x = mix(h.s * 11.5, x, k); y = mix(h.y + 2.5, y, k); if (r && r.h.kind === 'ayam') { const q = smooth(M.t, r.h.t - 230, r.h.t); x = mix(x, (r.s ? -1 : 1) * r.h.x, q); y = mix(y, r.h.y - .3, q); } }
    if (h.st === 'grab') { x = h.x; y = h.gy - .3 + sin(time * 5) * .06; if (h.t > 1.25) Object.assign(h, { st: 'out', t: 0, y, s: h.x < 0 ? -1 : 1 }); } else if (h.st === 'out') { x = h.px + h.s * dt * (3 + h.t * 14); y = h.py + dt * 2.4; if (Math.abs(x) > 13) { hen = null; return; } }
    const vx = x - h.px; h.px = x; h.py = y; const left = h.st === 'out' || h.st === 'in' && h.t < .9 ? vx < 0 : r ? r.s === 0 : M.who === 0; g.save(); g.translate(x, y); g.scale(left ? -1.15 : 1.15, 1.15); Ayam.paint(g, { t: time, flap: h.st === 'grab' ? .55 : 1, smug: h.st === 'grab', type: h.got, line: Math.max(.05, 1.1 / Z) }); g.restore(); if (Math.random() < dt * 1.5) feather(x, y);
  }
  const feather = (x, y, p = 1) => add({ k: 'conf', x, y, vx: U(-1.6, 1.6) * p, vy: U(-.6, 1.6) * p, gy: -1.6, life: U(.9, 1.7), r: U(.06, .12), a: U(0, 7), w: U(-5, 5), c: Math.random() < .3 ? '#ffe9b0' : '#ffffff' });
  function grab(x, y, type) { if (!hen) hen = { px: x, py: y }; Object.assign(hen, { st: 'grab', t: 0, x, gy: y, got: type }); for (let k = 0; k < 22; k++) feather(x, y, 2.4); add({ k: 'ring', x, y, life: .3, r: 1.2, c: '#fff' }); words(x, y + 1.3, 'DITANGKIS!', '#ffd23c', .6, 1.4); hold = .3; shake = Math.max(shake, .15); }

  // ---------- kamera ----------
  // Waktu membidik kedua pemain muat di layar. Sesudah itu kamera mengikuti panah dan mendekat ke yang kena. Hasil: { z = perbesaran, x = tengah layar (meter), y = yang harus kelihatan, soft }
  const where = (M, i, t) => (i ? -1 : 1) * (A[i].rag ? A[i].rag.P.hip.x : R.pose(M.body[i], t).x), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Di posisi mendatar kamera paling banyak mendekat 40% (permintaan pemilik)
  function shot(M, t) {
    const tall = H > W, near = (x, a, b, soft = 5, y = 0) => ({ z: tall ? a : b, x, y, soft }), dim = M.fog > .05 || R.fog(M.E, M.i) > 0;
    if (cam.i >= 0 && slow > .02 && A[cam.i].rag) return near(where(M, cam.i, t), 2.1, 1.4, 7, A[cam.i].rag.P.hip.y); if (M.mode === 'demo' || dock.bottom != null || dock.left || calm) return { z: 1, x: 0, y: 0, soft: 5 };
    const a = where(M, 0, t), b = where(M, 1, t), bird = M.phase === 'play' && R.hen(M.E, M.i), wide = () => ({ z: clamp((box.x1 - box.x0) / (b - a + 5), 1, tall ? 1.6 : 1.1), x: (a + b) / 2, y: tall ? 0 : bird ? bird.y + .75 : 4.9, soft: 4 }), r = M.fly, e = M.arrows[0];
    if (r) { const v = Math.max(r.m.t, t), p = R.at(r.A, v), m = r.s ? -1 : 1, close = r.h.t - v < 300 && r.h.kind !== 'gone' || r.close && Math.abs(r.close.t - v) < 220; return near(m * p.x, close ? 2.35 : 1.75, close ? 1.4 : 1.2, 10, p.y + (tall ? 0 : .7)); }
    if (M.phase === 'count') return t < -1900 && !dim ? near(M.first ? b : a, 1.9, 1.25) : dim ? { z: 1, x: 0, y: 0, soft: 4 } : wide();
    if (M.phase === 'play' && !M.open && e && e.end) return e.h.kind === 'gone' ? wide() : near(e.rec.z && !dim ? e.s ? a : b : (e.s ? -1 : 1) * e.h.x, e.rec.z ? 2.1 : 1.6, e.rec.z ? 1.35 : 1.2, 5, e.h.kind === 'ayam' ? e.h.y + (tall ? 0 : .7) : 0);
    if (M.phase === 'after' || M.phase === 'dead') { if (!tall || !(M.w === 0 || M.w === 1) || M.phase === 'dead') return wide(); const l = 1 - M.w, f = A[l]; return near(f.fate < 0 || f.ft < 2.7 ? l ? b : a : M.w ? b : a, 1.7, 1.25, 4); }
    if (dim) return { z: 1, x: 0, y: 0, soft: 4 }; return M.who === 1 && M.t - M.from > 500 ? near(b, 1.75, 1.1, 3) : wide();
  }
  function aimCam(M, t, dt) {
    const c = shot(M, t), k = 1 - exp(-dt * c.soft), kz = 1 - exp(-dt * Math.min(6, c.soft)); cam.z += (c.z - cam.z) * kz; cam.cx += (c.x - cam.cx) * k; if (Math.abs(cam.z - c.z) < .002) cam.z = c.z; Z = S * cam.z; const up = Math.max(0, (H > W ? H * .32 : 70) - (GY - Z * c.y)); // di posisi miring, papan skor menutupi sekitar 60 piksel teratas
    cam.up += (up - cam.up) * k; if (cam.up < .3) cam.up = 0;
    cam.x = clamp(W / 2 - cam.z * px(0, cam.cx), W - cam.z * W, 0); cam.y = clamp(GY - cam.z * GY + cam.up, H - cam.z * H, 0); see = { x0: (-cam.x / cam.z - CX) / S, x1: ((W - cam.x) / cam.z - CX) / S, top: (GY + cam.y / cam.z) / S };
  }
  // Gerak lambat: sesaat sebelum kena, saat nyaris kena, dan sekejap sesudahnya. Hanya mengubah cepatnya waktu di layar ini, hasilnya sudah pasti
  function pace(M, dt) { if (hold > 0) { hold -= dt; return slow > 0 ? 1 : .28; } const r = M.fly; if (!r || M.mode === 'demo' || calm) return 1; return r.rec.z && r.h.t - M.t < 120 || r.h.kind === 'ayam' && r.h.t - M.t < 120 || r.close && Math.abs(r.close.t - M.t) < 85 ? .24 : 1; }

  // dt = waktu permainan (bisa sedang diperlambat), real = waktu sebenarnya
  function frame(M, dt, real = dt) {
    time += dt; adapt(real); slow = Math.max(0, slow - dt); shake *= exp(-dt * 7); if (!M.E) return; const t = M.t, w = M.wind * M.side; drift += w * dt * .55;
    aimCam(M, t, real); const q = shake > .01 ? shake * S * .5 : 0, sx = cam.x + sin(time * 71) * q, sy = cam.y + sin(time * 93) * q, css = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${cam.z.toFixed(4)})`; if (back.style.transform !== css) back.style.transform = css;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, front.width, front.height); g.setTransform(Z * D, 0, 0, -Z * D, (sx + cam.z * CX) * D, (sy + cam.z * GY) * D); g.lineJoin = g.lineCap = 'round';
    Scene.clouds(g, map, box, drift); Scene.flag(g, map, w, time); for (const a of ground) { g.save(); g.translate(a.x, a.y); g.rotate(a.a); g.beginPath(); g.rect(-2, -1, 1.84, 2); g.clip(); Actor.arrow(g, a.type); g.restore(); }
    const fogged = M.fog; g.save(); g.globalAlpha = 1; const foe = A[1]; let hide = foe.rag || M.phase === 'after' ? 0 : fogged * (1 - foe.flash * .75); if (hide < .97) { g.scale(-1, 1); if (hide > .02) ghost(M, dt, t, 1 - hide); else body(M, 1, dt, t); } else { const b = R.pose(M.body[1], t); foe.wasY = 0; foe.head = { x: b.x, y: 2 }; foe.flash = Math.max(0, foe.flash - dt * 2.2); foe.wasAim = false; } g.restore();
    if (fogged) Scene.fog(g, box, fogged, time); body(M, 0, dt, t); drawHen(M, dt); arrows(M, t); Scene.bits(g, map, box, drift, time); if (fogged) Scene.fog(g, box, fogged * .3, time + 40); hint(M); if (Hook.draw) Hook.draw(g, { S: Z, box, time, body: i => A[i] }); drawBits(dt * (slow > 0 ? .35 : 1)); g.setTransform(D, 0, 0, D, 0, 0); if (M.draw) aimUi(M.draw); if (label) tag();
  }
  // Lawan di dalam kabut: digambar di kanvas kecil dulu supaya tembus pandangnya rata
  let tmp = null; function ghost(M, dt, t, a) { if (!tmp) tmp = document.createElement('canvas'); if (tmp.width !== front.width || tmp.height !== front.height) { tmp.width = front.width; tmp.height = front.height; } const old = g, c = tmp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tmp.width, tmp.height); c.setTransform(old.getTransform()); c.lineJoin = c.lineCap = 'round'; g = c; body(M, 1, dt, t); g = old; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(tmp, 0, 0); g.restore(); }
  // Titik-titik arah panah untuk semua pemain: hanya 40% awal lintasannya, sisanya harus dikira-kira
  const PEEK = .4;
  function hint(M) {
    const d = M.draw; if (!d || d.p < .1) return; const r = R.arrow(0, M.body[0].to, d.a, d.p, windOf(0, M.i), M.i), w = R.MAPS[M.E.map].wall, n = (r.vy + Math.sqrt(r.vy * r.vy + 2 * R.G * r.y)) / R.G * 1000 * PEEK / 42;
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5 / Z; for (let k = 1; k <= n; k++) { const q = R.at(r, k * 42); if (q.y < 0 || w && Math.abs(q.x) < w.w && q.y < w.h) break; g.globalAlpha = 1 - .65 * k / n; g.beginPath(); g.arc(q.x, q.y, Math.max(.075, 3 / Z), 0, 7); g.stroke(); g.fill(); } g.globalAlpha = 1;
  }
  // Petunjuk tarikan di dekat jari: garis tarik, lingkaran tenaga, sudut
  function aimUi(d) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(d.x0, d.y0); g.lineTo(d.x, d.y); g.lineWidth = 7; g.strokeStyle = '#24140f66'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ffffffcc'; g.stroke(); g.beginPath(); g.arc(d.x0, d.y0, 15, 0, 7); g.lineWidth = 8; g.strokeStyle = '#24140f99'; g.stroke(); g.fillStyle = '#ffffff33'; g.fill();
    g.beginPath(); g.arc(d.x0, d.y0, 15, -PI / 2, -PI / 2 + PI * 2 * d.p); g.lineWidth = 5; g.strokeStyle = d.shaky ? '#ff5a5a' : d.p >= .995 ? '#ffc526' : '#7fd957'; g.stroke(); g.beginPath(); g.arc(d.x, d.y, 8, 0, 7); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill();
    const s = `${Math.round(d.a)}°  ${Math.round(d.p * 100)}%${d.shaky ? '  gemeteran!' : ''}`, y = d.y0 - 30 < 80 ? d.y0 + 42 : d.y0 - 30; g.font = '20px "Lilita One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const x = clamp(d.x0, 90, W - 90); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = d.shaky ? '#ff9a9a' : '#fff'; g.fillText(s, x, y);
  }
  function tag() { const h = A[0].head; if (!h) return; const p = screen(0, h.x, h.y + .75), y = p.y - 8 + sin(time * 6) * 4; g.font = '18px "Lilita One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(label, p.x, y - 8); g.fillStyle = '#ffd23c'; g.fillText(label, p.x, y - 8); g.beginPath(); g.moveTo(p.x, y + 6); g.lineTo(p.x - 7, y - 4); g.lineTo(p.x + 7, y - 4); g.closePath(); g.lineWidth = 4; g.stroke(); g.fill(); }
  // Kalau perangkatnya keberatan, ketajaman diturunkan sedikit demi sedikit
  let slowT = 0, seen = 0; function adapt(dt) { if (document.hidden || dt >= .049 && seen < 60) return; seen++; slack += (dt - slack) * .05; slowT = slack > .024 ? slowT + dt : 0; if (slowT > 2 && cap > .9) { cap = Math.max(.9, Math.min(cap, devicePixelRatio || 1) - .35); slowT = 0; slack = .016; size(); } }
  const headAt = i => { const a = A[i], h = a.rag ? { x: a.rag.P.head.x, y: a.fate === 1 && a.tomb ? 2 : a.rag.P.head.y } : a.head; return h ? screen(i, h.x, h.y + .62) : { x: W * (i ? .75 : .25), y: H / 2 }; };
  // Gambar kecil arena untuk tombol pilihan
  function thumb(c, m) { const x = c.getContext('2d'), s = c.width / 13; x.setTransform(s, 0, 0, -s, c.width / 2, c.height * .84); Scene.paint(x, m, { S: s, x0: -6.5, x1: 6.5, top: c.height * .84 / s, low: -c.height * .16 / s }); }
  return { init, size, setDock, setMap, reset, setLook, release, hit, unstick, land, die, setFate, dance, gesture, lookAs, frame, headAt, thumb, stars, confetti, words, puff, screen, say(s) { label = s; }, set shake(v) { shake = v; }, crown(i, v) { A[i].crown = v; }, mood(i, v) { A[i].mood = v; }, pace, bump: i => A[i].bump, get edge() { return box; }, probe: () => ({ A, box, see, S, D, cam, bits, slack, hen }) };
})();
