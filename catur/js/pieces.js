// Gambar bidak (SVG buatan sendiri). Semua bidak punya muka: n = biasa, p = panik, s = sombong, x = tumbang. bump = benjol raja (0-3).
const Pieces = (() => {
  const INK = '#1d1216';
  // Bentuk dasar di kotak 100x100. [siluet, aksen (kerah & alas), hiasan, [mata kiri, mata kanan], ukuran mata]
  const base = w => `<path d="M${50 - w} 91v-5q0-7 7-7h${2 * w - 14}q7 0 7 7v5z"/>`, bar = (x, y, w, h = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.500"/>`;
  const SHAPE = {
    p: ['<path d="M36 80c5-11 7-20 7-29h14c0 9 2 18 7 29z"/><circle cx="50" cy="33" r="17"/>', bar(35, 48, 30) + base(23), '', [[43.5, 33], [56.5, 33]], 5.4],
    r: ['<path d="M33 80l4-34h26l4 34z"/><path d="M27 17h11v7h6.500v-7h11v7H62v-7h11v24q0 6-6 6H33q-6 0-6-6z"/>', bar(33, 46, 34) + base(27), '<path d="M41 65h9M50 72h9" class="l"/>', [[42, 35], [58, 35]], 5.4],
    n: ['<path d="M31 80c-1-13 13-20 15-32-6 5-11 8-17 9-7 1-12-5-9-12l12-18c1-6 4-9 8-11l3-10 9 9c19 3 28 25 24 65z"/>', base(27), '<path d="M56 18c11 10 15 30 12 56" class="l"/><circle cx="26" cy="48" r="2.200" class="d"/>', [[43, 31]], 6.4],
    b: ['<path d="M37 80c4-9 6-17 6-26h14c0 9 2 17 6 26z"/><path d="M50 14c15 9 20 22 13 36H37c-7-14-2-27 13-36z"/><circle cx="50" cy="12" r="5.500"/>', bar(34, 49, 32) + base(25), '<path d="M59 21l-8 11" class="l"/>', [[43.5, 41], [56.5, 41]], 5],
    q: ['<path d="M34 80c5-9 7-15 7-22h18c0 7 2 13 7 22z"/><path d="M25 25l10 13 5-20 10 17 10-17 5 20 10-13-6 31H31z"/><circle cx="25" cy="23" r="5"/><circle cx="40" cy="15" r="5"/><circle cx="60" cy="15" r="5"/><circle cx="75" cy="23" r="5"/>', bar(31, 54, 38) + base(28), '', [[43, 45], [57, 45]], 5.4],
    k: ['<path d="M34 80c5-9 7-14 7-21h18c0 7 2 12 7 21z"/><path d="M50 24c13-6 28 0 26 15-1 9-7 12-9 18H33c-2-6-8-9-9-18-2-15 13-21 26-15z"/>', bar(31, 55, 38) + base(28) + '<path d="M46.500 4h7v6h6v7h-6v9h-7v-9h-6v-7h6z"/>', '', [[42, 41], [58, 41]], 5.8],
  };
  const COLOR = { w: { fill: '#fff4dc', trim: '#ffc526', line: '#d9b98a' }, b: { fill: '#4a3d55', trim: '#d8324a', line: '#75637f' },
    r: { fill: '#e2493f', trim: '#ffd76a', line: '#ff9a86' }, u: { fill: '#3b82e0', trim: '#ffe9b0', line: '#8fc0ff' }, g: { fill: '#a9a39c', trim: '#c9c3bb', line: '#8b857e' } }; // merah, biru, dan abu-abu (pasukan yang sudah tumbang) untuk 3-4 pemain

  function eyes(list, r, mood, lid) {
    return list.map(([x, y], i) => {
      if (mood === 'x') return `<path d="M${x - r * .8} ${y - r * .8}l${r * 1.6} ${r * 1.6}M${x + r * .8} ${y - r * .8}l${-r * 1.6} ${r * 1.6}" stroke="#fff" stroke-width="7.500" stroke-linecap="round"/><path d="M${x - r * .8} ${y - r * .8}l${r * 1.6} ${r * 1.6}M${x + r * .8} ${y - r * .8}l${-r * 1.6} ${r * 1.6}" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/>`;
      const big = mood === 'p' ? 1.35 : 1, side = list.length < 2 ? -1 : 0;
      const ball = `<ellipse cx="${x}" cy="${y}" rx="${r * big}" ry="${r * 1.12 * big}" fill="#fff" stroke="${INK}" stroke-width="2.200"/><circle cx="${x + side * 1.2}" cy="${y + (mood === 'p' ? 0 : mood === 's' ? 1.8 : .8)}" r="${mood === 'p' ? r * .32 : r * .5}" fill="${INK}"/>`;
      // Alis miring ke tengah = sok jago
      const d = list.length < 2 ? 1 : i ? -1 : 1, brow = mood === 'p' ? '' : `<path d="M${x - r * 1.15} ${y - r * 1.1 - d * 1.700}L${x + r * 1.15} ${y - r * 1.1 + d * 1.700}" stroke="${INK}" stroke-width="3.400" stroke-linecap="round"/>`;
      if (mood === 's') return ball + `<path d="M${x - r - .4} ${y + .4}a${r + .4} ${r * 1.2} 0 0 1 ${2 * r + .8} 0z" fill="${lid}" stroke="${INK}" stroke-width="2.200"/><path d="M${x - r * 1.15} ${y - r * (i ? 2.2 : 1.55)}q${r * 1.15} ${-r * (i ? .9 : .1)} ${r * 2.3} 0" fill="none" stroke="${INK}" stroke-width="3.200" stroke-linecap="round"/>`;
      return ball + brow;
    }).join('') + (mood === 'p' ? `<path d="M${list[list.length - 1][0] + r * 2.4} ${list[0][1] - r * 1.8}q5 8 0 10-5-2 0-10z" fill="#7fd4ff" stroke="${INK}" stroke-width="1.800"/>` : '');
  }
  // c = w b r u g, t = p n b r q k
  const LUMP = ['<circle cx="75" cy="25" r="7.500" fill="#ff8d86"/>', '<path d="M26 47l13-5 3 7-13 5z" fill="#f6d3a4"/>', '<circle cx="25" cy="26" r="6.500" fill="#ff8d86"/>'];
  function svg(c, t, mood = 'n', bump = 0) {
    const [body, trim, deco, ey, r] = SHAPE[t], k = COLOR[c];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><style>.l{fill:none;stroke:${k.line};stroke-width:3.500;stroke-linecap:round}.d{fill:${INK}}</style><defs><clipPath id="c">${body}${trim}</clipPath></defs>`
      + `<g fill="${INK}" stroke="${INK}" stroke-width="8.500" stroke-linejoin="round">${body}${trim}</g><g fill="${k.fill}">${body}</g><g fill="${k.trim}" stroke="${INK}" stroke-width="2.200">${trim}</g>`
      + `<path clip-path="url(#c)" d="M58 0h42v100H64q-8-50-6-100z" fill="${c === 'w' ? '#7a3f10' : '#0b0410'}" opacity="${c === 'w' ? .13 : c === 'b' ? .3 : .2}"/>${deco}${eyes(ey, r, mood, k.fill)}${bump ? `<g stroke="${INK}" stroke-width="2.600" stroke-linejoin="round">${LUMP.slice(0, bump).join('')}</g>` : ''}</svg>`;
  }
  const cache = {}, imgs = {};
  const uri = (c, t, mood = 'n', bump = 0) => cache[c + t + mood + bump] || (cache[c + t + mood + bump] = 'data:image/svg+xml,' + encodeURIComponent(svg(c, t, mood, bump)));
  // Gambar siap pakai untuk kanvas (kartu hasil)
  function image(c, t, mood = 'n') { const k = c + t + mood; if (!imgs[k]) { const im = new Image(); imgs[k] = im; im.ok = new Promise(r => { im.onload = im.onerror = r; }); im.src = uri(c, t, mood); } return imgs[k]; }
  return { uri, image, svg };
})();
