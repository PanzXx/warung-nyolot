// Adegan bidak dimakan: yang makan benar-benar menghajar korbannya, tiap jenis punya gaya sendiri.
// Cuma gambar di atas papan yang isinya sudah benar, jadi tidak menahan langkah, pre-move, atau jam. Dipakai Board dan Stage.
const Brawl = (() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  // key: [saat 0-1, maju (petak, 0 = tempat korban, null = dari kotak asal), naik, putaran, lebar, tinggi]. hit = saat pukulan masuk
  const ACT = {
    p: { ms: 560, hit: .46, say: ['JEDUK!', 'SERUDUK!', 'DUGG!'], key: [[0, null], [.28, -.9, 0, -20, 1, 1], [.46, -.28, 0, 44, 1.12, 1], [.64, -.5, .08, 6, 1, 1], [1, 0, 0, 0, 1, 1]] }, // menyundul
    n: { ms: 680, hit: .47, say: ['DUAK!', 'TENDANG!', 'HIYAA!'], key: [[0, null], [.17, -1, .7, -14, 1.25, 1.25], [.3, -.75, 0, 0, .25, 1], [.37, -.72, 0, 16, -1, 1], [.47, -.5, .1, -42, -1.1, 1.1], [.66, -.6, 0, 0, -1, 1], [.8, -.35, .1, 0, .3, 1.05], [1, 0, 0, 0, 1, 1]] }, // berbalik lalu menendang ke belakang
    b: { ms: 640, hit: .56, say: ['COLOK!', 'JLEB!', 'TUSUK!'], key: [[0, null], [.2, -.9, 0, -14, 1, 1], [.3, -.4, 0, 28, 1, 1.05], [.38, -.75, 0, 14, 1, 1], [.46, -.4, 0, 30, 1, 1.05], [.51, -.75, 0, 16, 1, 1], [.56, -.2, 0, 34, 1.05, 1.12], [1, 0, 0, 0, 1, 1]] }, // mencolok tiga kali
    r: { ms: 640, hit: .46, say: ['GEPREK!', 'GUBRAK!', 'PENYET!'], key: [[0, null], [.32, 0, 1.35, -6, 1.12, 1.12], [.46, 0, -.06, 0, 1.3, .68], [.6, 0, .16, 0, .92, 1.12], [.76, 0, 0, 0, 1.06, .94], [1, 0, 0, 0, 1, 1]] }, // melompat lalu menindih
    q: { ms: 720, hit: .46, say: ['PLAK!', 'TAMPAR!', 'PLAK PLAK!'], key: [[0, null], [.2, -.8, .04, -30, 1, 1], [.31, -.5, 0, 34, 1.06, 1], [.46, -.45, 0, -40, 1.1, 1], [.75, -.2, .18, 320, 1.08, 1.08], [1, 0, 0, 360, 1, 1]] }, // menampar dua kali lalu berputar
    k: { ms: 640, hit: .46, say: ['MINGGIR!', 'USIR!', 'HUSH!'], key: [[0, null], [.3, -1, 0, -20, 1.1, 1.1], [.46, -.3, 0, 24, 1.2, 1.08], [.68, -.3, 0, -4, 1.05, 1.05], [1, 0, 0, 0, 1, 1]] }, // mendorong pakai perut
  };
  const wait = t => still.matches || document.hidden ? 0 : ACT[t].ms * ACT[t].hit;
  // base & from = letak dalam ukuran bidaknya sendiri ([0, 0] kalau letaknya memakai left/top). look(m, 'p' | 'x') mengganti muka korban.
  function hit(att, vic, { t, base, from, look, box, at, dragged = false }) {
    const A = ACT[t], H = A.ms * A.hit, vx = base[0] - from[0], vy = base[1] - from[1], far = Math.hypot(vx, vy) || 1, dx = vx / far, dy = vy / far, s = dx < -.01 ? -1 : 1, start = dragged ? Math.min(far, .65) : far;
    const T = (x, up, rot, sx, sy, o = '') => `translate(${((base[0] + dx * x) * 100).toFixed(1)}%,${((base[1] + dy * x - up) * 100).toFixed(1)}%) ${o}rotate(${rot * s}deg) scale(${sx},${sy})`;
    if (att) { if (att.anim) att.anim.cancel(); att.el.classList.add('hajar'); const a = att.anim = att.el.animate(A.key.map(([o, x, up = 0, rot = 0, sx = 1, sy = 1]) => ({ offset: o, transform: T(x == null ? -start : x, up, rot, sx, sy), easing: o === 0 ? 'ease-out' : 'ease-in-out' })), { duration: A.ms }); a.onfinish = a.oncancel = () => { if (att.anim === a) { att.anim = null; att.el.classList.remove('hajar'); } }; }
    // Korban: panik dulu, kena, lalu terbang ke arah pukulan
    const e = vic.el, L = H + 900, k = ms => ms / L, spin = (Math.random() < .5 ? -1 : 1) * (520 + Math.random() * 420), out = 1.1 + Math.random() * 1.3, B = [{ offset: 0, transform: T(0, 0, 0, 1, 1) }]; look(vic, 'p'); e.classList.add('dead');
    if (t === 'b') for (const f of [.3, .46]) B.push({ offset: k(A.ms * f), transform: T(.1, .05, 14, 1, 1) }, { offset: k(A.ms * (f + .06)), transform: T(0, 0, 0, 1, 1) }); if (t === 'q') B.push({ offset: k(A.ms * .31), transform: T(.06, 0, 30, 1, 1) });
    B.push({ offset: k(H), transform: T(t === 'q' ? .02 : 0, 0, t === 'q' ? -24 : 0, 1, 1) });
    if (t === 'r') B.push({ offset: k(H + 40), transform: T(0, -.42, 0, 1.5, .14) }, { offset: k(H + 330), transform: T(0, -.42, 0, 1.5, .14), easing: 'ease-out' });
    B.push({ offset: k(H + (t === 'r' ? 560 : 330)), transform: T(out * .55, 1.35, spin * .4, 1.25, 1.25), opacity: 1, easing: 'ease-in' }, { offset: 1, transform: T(out, -2.6, spin, .9, .9), opacity: 0 });
    const f = e.animate(B, { duration: L, fill: 'forwards' }); f.onfinish = f.oncancel = () => e.remove();
    setTimeout(() => { if (!e.isConnected) return; look(vic, 'x'); const w = document.createElement('b'); w.className = 'plak'; w.textContent = A.say[Math.floor(Math.random() * A.say.length)]; w.style.left = Math.min(82, Math.max(18, at[0])) + '%'; w.style.top = Math.max(9, at[1]) + '%'; box.append(w); setTimeout(() => w.remove(), 800); }, H);
  }
  return { hit, wait, ok: () => !still.matches && !document.hidden };
})();

// Kucing yang suka duduk di papan dan menutupi beberapa kotak. Datangnya dihitung dari seed dan nomor langkah, jadi di layar lawan muncul di kotak yang sama.
// Diusir dengan tiga ketukan, atau pergi sendiri. Langkahnya tidak berubah, cuma mengganggu.
const Kucing = (() => {
  let el = null, taps = 0, timer = 0; const still = matchMedia('(prefers-reduced-motion:reduce)');
  const SAY = ['Meong', 'Papan gua ini', 'Langkahmu jelek', 'Capek, numpang duduk', 'Apa liat-liat?', 'Bidakmu bau', 'Bisa main gak lu?', 'Kacung, elus gua'];
  const due = (seed, ply, every) => { const k = Taunt.hash(seed ^ 0x51ed, Math.floor(ply / every)); return ply > 7 && k % 100 < 75 && ply % every === (k >>> 8) % every ? k >>> 12 : -1; };
  const ART = `<svg viewBox="22 12 164 184" aria-hidden="true"><g stroke="#24140f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path class="ekor" d="M150 168c42 2 44-34 30-52-5-6-15-1-12 7 7 17 0 26-22 23z" fill="#e8872b"/><path d="M42 180c-8-48 12-86 58-86s66 38 58 86c-1 8-8 10-16 10H58c-8 0-15-2-16-10z" fill="#f59a36"/><path d="M76 188c-6-34 4-58 24-58s30 24 24 58z" fill="#fff1d8" stroke-width="0"/><path d="M50 74 44 22l34 22h44l34-22-6 52c8 34-16 58-50 58S42 108 50 74z" fill="#f59a36"/><path d="M55 40l3 18 13-9zM145 40l-3 18-13-9z" fill="#ffb8b0" stroke-width="3"/><path d="M100 45v16M86 47l3 12M114 47l-3 12M47 88l15 3M153 88l-15 3M48 150l16 2M152 150l-16 2" fill="none" stroke="#b85a14"/><ellipse cx="100" cy="106" rx="27" ry="18" fill="#fff1d8" stroke-width="0"/><g class="mata"><ellipse cx="76" cy="82" rx="14" ry="13" fill="#e8f28a" stroke-width="5"/><ellipse cx="124" cy="82" rx="14" ry="13" fill="#e8f28a" stroke-width="5"/><path d="M76 78v12M124 78v12" stroke-width="7"/><path d="M61 79q15-9 30-1M109 78q15-8 30 1" fill="none" stroke-width="7"/></g><path d="M94 97h12l-6 7z" fill="#e0606a" stroke-width="3"/><path d="M100 105q-2 11-13 8M100 105q3 10 15 4" fill="none" stroke-width="5"/><path d="M62 102l-26-5M62 109l-25 5M138 102l26-5M138 109l25 5" stroke-width="3"/><path d="M66 190c-2-18 26-18 24 0zM110 190c-2-18 26-18 24 0z" fill="#fff1d8"/></g></svg>`;
  function off() { clearTimeout(timer); if (el) el.remove(); el = null; }
  // spot = {x, y, w} dalam persen papan; swipe() menjatuhkan satu bidak di dekatnya waktu kucingnya kesal
  function visit(root, spot, { sec = 7, k = 0, swipe } = {}) {
    off(); taps = 0; const e = el = document.createElement('button'); e.type = 'button'; e.className = 'kucing'; e.setAttribute('aria-label', 'Ada kucing duduk di papan. Ketuk tiga kali untuk mengusir'); e.style.cssText = `left:${spot.x}%;top:${spot.y}%;width:${spot.w}%`; e.innerHTML = `${ART}<q></q><span><i></i><i></i><i></i></span>`; e.querySelector('q').textContent = SAY[k % SAY.length];
    const shoo = () => { if (el !== e || taps > 2) return; e.querySelectorAll('i')[taps++].className = 'on'; e.querySelector('q').textContent = taps < 3 ? ['Hah?', 'Berani ya?'][taps - 1] : 'MEONG!'; if (!still.matches) e.animate([0, -7, 6, -4, 0].map(r => ({ transform: `rotate(${r}deg)` })), { duration: 220 }); if (taps < 3) Sfx.boing(); else go(true); };
    for (const t of ['pointerup', 'pointermove', 'contextmenu']) e.addEventListener(t, x => x.stopPropagation()); e.addEventListener('pointerdown', x => { x.stopPropagation(); x.preventDefault(); shoo(); }); e.onclick = x => { if (!x.detail) shoo(); };
    function go(angry) { clearTimeout(timer); if (el !== e) return; e.style.pointerEvents = 'none'; el = null; if (angry) { Sfx.meow(1.25); if (swipe) swipe(); } if (still.matches) { e.remove(); return; } const s = spot.x + spot.w / 2 < 50 ? -1 : 1; e.animate([{ transform: 'none' }, { transform: 'scale(1.12,.8)', offset: .18 }, { transform: `translate(${s * 60}%,-85%) rotate(${s * 16}deg)`, offset: .5 }, { transform: `translate(${s * 190}%,30%) rotate(${s * 40}deg)`, opacity: 0 }], { duration: 620, easing: 'ease-in' }).onfinish = () => e.remove(); }
    root.append(e); if (!still.matches) e.animate([{ transform: 'translateY(-160%) scale(.9,1.15)', opacity: 0 }, { transform: 'translateY(0) scale(1.18,.78)', opacity: 1, offset: .6 }, { transform: 'scale(.95,1.08)', offset: .8 }, { transform: 'none' }], { duration: 480, easing: 'ease-in' }); Sfx.meow(); timer = setTimeout(() => go(false), sec * 1000);
  }
  return { due, visit, off, get on() { return !!el; } };
})();
