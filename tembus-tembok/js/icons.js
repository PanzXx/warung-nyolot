// Semua ikon antarmuka, foto profil, dan gambar kecil map (SVG buatan sendiri).
// Di HTML cukup tulis <i data-i="nama"></i>. Emote, ejekan, dan stiker sengaja tetap emoji.
const Icons = (() => {
  // Kotak 24x24. Garis mengikuti warna teks; class "f" = bidang terisi warna aksen
  const LINE = {
    users: '<circle class="f" cx="8.5" cy="8" r="3.6"/><path class="f" d="M2.2 19.5c0-4 2.6-6 6.3-6s6.3 2 6.3 6z"/><path d="M15.5 4.8a3.4 3.4 0 0 1 0 6.5M17.8 14.2c2.6.7 4 2.5 4 5.3"/>',
    bot: '<path d="M12 3.2v3.3"/><circle class="s" cx="12" cy="2.8" r="1.2"/><rect class="f" x="4" y="6.8" width="16" height="12.4" rx="3.6"/><path d="M1.8 11.5v3.6M22.2 11.5v3.6M9.4 15.8h5.2"/><circle class="s" cx="9" cy="11.7" r="1.3"/><circle class="s" cx="15" cy="11.7" r="1.3"/>',
    shirt: '<path class="f" d="M8.4 3.6 2.8 6.4l1.9 5 2.5-.9v9.9h9.6v-9.9l2.5.9 1.9-5-5.6-2.8c-.6 1.7-1.900 2.600-3.600 2.600s-3-.9-3.600-2.600z"/>',
    book: '<path class="f" d="M12 6.4C10 4.700 7 4 3 4.200v14c4-.2 7 .5 9 2.200 2-1.700 5-2.400 9-2.200v-14c-4-.2-7 .5-9 2.200z"/><path d="M12 6.400v14"/>',
    games: '<rect class="f" x="3" y="3" width="7.500" height="7.500" rx="2"/><rect class="f" x="13.500" y="3" width="7.500" height="7.500" rx="2"/><rect class="f" x="3" y="13.500" width="7.500" height="7.500" rx="2"/><rect class="f" x="13.500" y="13.500" width="7.500" height="7.500" rx="2"/>',
    sound: '<path class="f" d="M3.500 9.400h3.700l5-4.300v13.800l-5-4.300H3.500z"/><path d="M15.700 9a4.300 4.300 0 0 1 0 6M18.400 6.400a8 8 0 0 1 0 11.200"/>',
    mute: '<path class="f" d="M3.500 9.400h3.700l5-4.300v13.800l-5-4.300H3.500z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>',
    music: '<path d="M9 17.500V5.500l10.500-2v12"/><circle class="f" cx="6.300" cy="17.700" r="2.800"/><circle class="f" cx="16.800" cy="15.700" r="2.800"/>',
    back: '<path d="M14.800 5 8 12l6.800 7"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    aim: '<circle class="f" cx="12" cy="12" r="6.600"/><path d="M12 2v5.500M12 16.500V22M2 12h5.500M16.500 12H22"/>',
    laser: '<path class="f" d="M2.500 9h8v6h-8z"/><path d="M10.500 12h5"/><path d="M19.500 12h2.300M18.700 8.800l1.700-1.600M18.700 15.200l1.700 1.600"/>',
    clock: '<circle class="f" cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.500 2.200h5"/>',
    trophy: '<path d="M7 5.500H3.200c0 4 1.600 6 4.600 6.300M17 5.500h3.800c0 4-1.600 6-4.600 6.300"/><path class="f" d="M7 3.500h10v5.800c0 3.200-2 5.200-5 5.200s-5-2-5-5.200z"/><path d="M12 14.500v3.500M8 20.500h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    enter: '<path d="M11 4h8v16h-8M3.500 12H14M10.500 8l4 4-4 4"/>',
    share: '<path class="f" d="M21 3 2.800 10.200l6.700 3.300 3.300 6.900z"/><path d="M9.500 13.500 21 3"/>',
    copy: '<rect class="f" x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M5.500 15.500h-2v-12h12v2"/>',
    mic: '<rect class="f" x="8.800" y="2.500" width="6.400" height="11.500" rx="3.200"/><path d="M5.200 11.500c0 4 2.700 6.500 6.800 6.500s6.800-2.500 6.800-6.500M12 18v3.500"/>',
    play: '<path class="f" d="M7 4.500 19.500 12 7 19.500z"/>',
    skip: '<path class="f" d="M4 5.500 12.500 12 4 18.500zM12.500 5.500 21 12l-8.500 6.500z"/>',
    trash: '<path class="f" d="M5.800 7.500h12.400l-1 13H6.800z"/><path d="M3.500 7.500h17M9 7V3.800h6V7M10 11.500v5M14 11.500v5"/>',
    image: '<rect class="f" x="3" y="4" width="18" height="16" rx="3"/><circle class="s" cx="8.500" cy="9.300" r="1.500"/><path d="m3.500 17.500 5-4.500 3.500 3 4-4.500 4.500 4.500"/>',
    again: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M20 3v4.800h-4.800"/>',
    home: '<path class="f" d="M4 10.500 12 3.500l8 7V20h-5.500v-5.500h-5V20H4z"/>',
    check: '<path d="m4.500 12.500 5 5 10-11"/>',
    lock: '<rect class="f" x="4.500" y="10.500" width="15" height="10" rx="2.500"/><path d="M8 10.500V7.300a4 4 0 0 1 8 0v3.200"/>',
    chat: '<path class="f" d="M12 3.500c5.300 0 9.300 3.300 9.300 7.700s-4 7.700-9.300 7.700c-.9 0-1.800-.1-2.600-.3L4.800 21.200l.7-4.500c-1.800-1.400-2.800-3.300-2.800-5.500 0-4.400 4-7.700 9.300-7.700z"/><path d="M8.300 12.200c1.900 2.700 5.500 2.700 7.400 0"/><circle class="s" cx="9" cy="8.700" r="1.100"/><circle class="s" cx="15" cy="8.700" r="1.100"/>',
    hide: '<path class="f" d="M2.500 13h19v8h-19z"/><path d="M2.500 17h19M9 13v4M15.500 13v4M6 17v4M12.500 17v4"/><path d="M8.300 13c0-4.500 1.300-7 3.700-7s3.700 2.500 3.700 7"/><circle class="s" cx="10.700" cy="10" r=".8"/><circle class="s" cx="13.300" cy="10" r=".8"/>',
    wall: '<path class="f" d="M3 4.500h18v15H3z"/><path d="M3 9.500h18M3 14.500h18M9 4.500v5M15 9.500v5M9 14.500v5"/>',
    map: '<path class="f" d="m3 6.500 6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500L3 20z"/><path d="M9 4v13.500M15 6.500V20"/>',
    dance: '<circle class="f" cx="12.500" cy="4.800" r="2.500"/><path d="m4.500 6.500 4.500 3.700h6l4.500-5M12 10.200v5M12 15.200l-4 5.500M12 15.200l4.500 1.800-.5 4"/>',
    decoy: '<path d="M14.500 5.300a3.200 3.200 0 1 1 3 4.900M16.500 13c3.200.1 5 2.300 5 6.500h-4" stroke-dasharray="2.200 2.600"/><circle class="f" cx="8.700" cy="7.300" r="3.600"/><path class="f" d="M2.300 19.500c0-4.200 2.300-6.500 6.400-6.500s6.400 2.300 6.400 6.500z"/>',
    balloon: '<ellipse class="f" cx="12" cy="9" rx="6.800" ry="7.200"/><path d="m12 16.200-1.300 2h2.600zM12 18.200c0 2-2 2-1.500 4"/><circle class="s" cx="9.800" cy="8.300" r="1"/><circle class="s" cx="14.200" cy="8.300" r="1"/><path d="M9.800 11.800h4.400"/>',
    tag: '<path class="f" d="M3 4h8.500l9.300 9.300-7.500 7.500L3 11.500z"/><circle class="s" cx="7.300" cy="8.200" r="1.400"/>',
  };
  // Ikon berwarna: sama di semua HP, juga dipakai di item 3D dan kartu hasil
  const S = 'stroke="#24140f" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"';
  const FULL = {
    fart: `<path ${S} fill="#a4d65e" d="M6.500 19.500a4.300 4.300 0 0 1-.6-8.500A5.500 5.500 0 0 1 16 8.200a4.600 4.600 0 0 1 2.300 8.900c-.7 1.500-2 2.400-3.700 2.400z"/><path ${S} fill="none" d="M8.500 14.500c1.200-1.500 2.400-1.500 3.500 0s2.300 1.500 3.500 0"/><circle cx="5" cy="5.500" r="1.600" fill="#a4d65e" ${S}/><circle cx="19.500" cy="4.800" r="1.200" fill="#a4d65e" ${S}/>`,
    ice: `<path ${S} fill="#a9e4ff" d="m12 2.500 8.500 4.700v9.600L12 21.500l-8.500-4.700V7.200z"/><path ${S} fill="#e2f7ff" d="m12 2.500 8.500 4.700L12 12 3.500 7.200z"/><path ${S} fill="none" d="M12 12v9.500"/><path stroke="#fff" stroke-width="1.600" stroke-linecap="round" d="M6 11.500v3"/>`,
    blur: `<path ${S} fill="#9a6433" d="M12 3c1.500 0 1.700 2.200 3 2.600 1.500.5 3-1.200 4.200 0 1.300 1.300-.6 2.800 0 4.300.4 1.200 2.500 1 2.500 2.700s-2.300 1.500-2.700 3c-.4 1.600 1.200 3-.2 4.200-1.300 1-2.400-.9-3.900-.5-1.400.4-1.200 2.500-2.900 2.500s-1.500-2.300-3-2.800c-1.500-.4-3 1.300-4.200 0-1.200-1.400.7-2.700.2-4.200-.4-1.300-2.700-.9-2.700-2.700s2.200-1.400 2.700-2.800C5.500 7.800 3.700 6.500 5 5.300c1.300-1.100 2.600.8 4 .3C10.500 5.100 10.300 3 12 3z"/><circle cx="9.500" cy="10" r="1.700" fill="#c28d54"/><circle cx="14.300" cy="13.500" r="1.200" fill="#c28d54"/>`,
    clown: `<circle ${S} cx="4.700" cy="9" r="3.200" fill="#35a7f0"/><circle ${S} cx="19.300" cy="9" r="3.200" fill="#35a7f0"/><circle ${S} cx="12" cy="12.500" r="8" fill="#fff4ec"/><circle cx="9" cy="10.500" r="1.200" fill="#24140f"/><circle cx="15" cy="10.500" r="1.200" fill="#24140f"/><path ${S} fill="#fff" d="M7.700 15.200c1.800 3.600 6.800 3.600 8.600 0-2.500 1-6.100 1-8.600 0z"/><circle ${S} cx="12" cy="13" r="2" fill="#e8182e"/>`,
    flame: `<path ${S} fill="#ff7a2c" d="M12.500 2c.6 3.500 6.500 6 6.500 12a7 7 0 0 1-14 0c0-3 1.700-4.600 2.600-6.600.9.900 1.500 1.900 1.700 3C11.200 8.500 12.700 5.500 12.500 2z"/><path fill="#ffd23c" d="M12 12.500c1.800 1.600 3 2.900 3 4.700a3 3 0 0 1-6 0c0-1.800 1.600-2.700 3-4.700z"/>`,
    crown: `<path ${S} fill="#ffc526" d="m3 7.500 4.700 3.700L12 4.500l4.300 6.700L21 7.500l-1.700 11.700H4.700z"/><path ${S} d="M5 16h14"/>`,
    coin: `<circle ${S} cx="12" cy="12" r="9" fill="#ffc526"/><circle cx="12" cy="12" r="6" fill="none" stroke="#c98a10" stroke-width="1.300"/><path stroke="#7a4a08" stroke-width="1.700" stroke-linecap="round" fill="none" d="M14.500 9.700c-.5-.9-1.400-1.300-2.500-1.300-1.400 0-2.400.7-2.400 1.800 0 2.600 5 1.100 5 3.700 0 1.100-1.100 1.800-2.600 1.800-1.200 0-2.200-.5-2.600-1.400M12 7v10"/>`,
    cup: `<path ${S} fill="none" d="M7 5.500H3.200c0 4 1.600 6 4.600 6.300M17 5.500h3.800c0 4-1.600 6-4.600 6.300"/><path ${S} fill="#ffc526" d="M7 3.500h10v5.800c0 3.200-2 5.200-5 5.200s-5-2-5-5.200z"/><path ${S} fill="#ffc526" d="M11 14.500h2v3.500h3v2.500H8V18h3z"/>`,
  };
  const svg = (name, size = 24) => FULL[name] ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" aria-hidden="true">${FULL[name]}</svg>`
    : `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${LINE[name] || ''}</svg>`;

  // Ikon berwarna sebagai gambar, untuk kanvas (item 3D dan kartu hasil)
  const imgs = {};
  function image(name) {
    if (imgs[name]) return imgs[name];
    const im = new Image(); imgs[name] = im; im.ok = new Promise(r => { im.onload = im.onerror = r; }); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg(name, 256)); return im;
  }

  // ---------- foto profil ----------
  const INK = '#24140f', o = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, f, x = o) => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f, z = o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`;
  const FACE = {
    kasual: { bg: '#8fdcfa', back: s => c(13, 12, 5.5, s.hair) + c(35, 12, 5.5, s.hair), front: s => p('M13 25C11.500 14 17 9.500 24 9.500S36.500 14 35 25c-2-5.500-6-8-11-8s-9 2.500-11 8z', s.hair) },
    jelajah: { bg: '#ffd98a', back: () => '', front: s => p('M14 24c-.5-3 0-6 1-7h18c1 1 1.500 4 1 7-1.500-3-3-4-4-4.500H18c-1 .5-2.500 1.500-4 4.500z', s.hair) + p('M15.500 16.500C15.500 8.500 18.500 6 24 6s8.500 2.500 8.500 10.500z', '#e8bf5b') + p('M15.300 13.500h17.400v3.500H15.300z', '#a34a28') + `<ellipse cx="24" cy="17.500" rx="18" ry="3.600" fill="#e8bf5b" ${o}/>` },
    hansip: { bg: '#cfe6b4', back: () => '', front: s => p('M13.500 17C13 9.500 17 6.500 24 6.500S35 9.500 34.500 17z', s.top) + p('M12.500 17h23c1.800 0 2.200 3.500 0 3.500-7-1.500-16-1.500-23 0-2.200 0-1.800-3.500 0-3.500z', '#1d1512') + c(24, 12, 2.2, '#ffc526', 'stroke="#24140f" stroke-width="1.400"') },
    bapak: { bg: '#f2c3b0', back: () => '', front: () => p('M14 18.500 15.500 7.500h17l1.500 11c-6-2.300-14-2.300-20 0z', '#1d1512') + p('M18.500 30.500c1.500-2.500 4-2.500 5.500-1 1.500-1.500 4-1.500 5.500 1-2 1-3.800.8-5.500-.2-1.700 1-3.500 1.200-5.500.2z', '#1d1512', '') },
    ninja: { bg: '#b9bfe8', back: s => p('M34 17l8-3-1.500 5 3 3.500-9.500-1z', s.shoe), front: s => p('M12.800 25C12.800 14 17 9.500 24 9.500S35.200 14 35.200 25 31 37 24 37s-11.200-1-11.200-12zM15.500 21.500c-.8 6 1.500 6.500 8.500 6.500s9.300-.5 8.500-6.500z', s.top, o + ' fill-rule="evenodd"') + p('M13.200 17c7-1.700 14.600-1.700 21.600 0v4c-7-1.500-14.600-1.500-21.600 0z', s.shoe) },
    pocong: { bg: '#8f9bb5', back: s => p('M24 2.500c3.500 0 4 3.500 2 5.500h-4c-2-2-1.500-5.500 2-5.500z', s.hair) + p('M9 48C7 28 10 7.500 24 7.500S41 28 39 48z', s.hair), front: () => c(19.500, 24, 3.300, '#5b6a57', '') + c(28.500, 24, 3.300, '#5b6a57', '') },
    badut: { bg: '#ffd23c', back: s => [[11.500, 19], [36.500, 19], [13, 27], [35, 27]].map(([x, y]) => c(x, y, 5.500, s.hair)).join(''), front: () => p('M17.500 15.500 25 2.500l5.500 13c-4-1.700-9-1.700-13 0z', '#2f7de0') + c(25, 3.500, 2.200, '#fff') + p('M17.500 31c3 4 10 4 13 0-4 1-9 1-13 0z', '#e0243c', 'stroke="#24140f" stroke-width="1.500" stroke-linejoin="round"') + c(24, 26.500, 3, '#e8182e', 'stroke="#24140f" stroke-width="1.500"') },
  };
  // look: biasa, panik (mau kalah), sombong (unggul), nangis (kalah). bump 0-3 = benjol, mata lebam, benjol kedua
  const ln = (d, col = INK, w = 1.7) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`, two = f => [19.500, 28.500].map(f).join(''), LIP = '#8c2f2a';
  const LOOK = {
    biasa: () => [two(x => `<ellipse cx="${x}" cy="24" rx="2.500" ry="2.900" fill="#fff"/><circle cx="${x}" cy="24.300" r="1.500" fill="${INK}"/>`) + ln('m16.700 20.200 4.300 1.300M31.300 20.200 27 21.500'), ln('M21.500 31h5', LIP, 1.9)],
    panik: () => [two(x => `<ellipse cx="${x}" cy="23.500" rx="3.300" ry="3.700" fill="#fff"/><circle cx="${x}" cy="23.800" r="1" fill="${INK}"/>`) + ln('m16 19.500 4.500-2.300M32 19.500l-4.500-2.300') + `<path d="M36 13.500q3.200 5 0 6.500-3.200-1.500 0-6.500z" fill="#6cc4f2" stroke="${INK}" stroke-width="1"/>`, ln('M19.500 32q1.500-2.200 3 0t3 0 3 0', LIP, 1.9)],
    sombong: s => [two(x => `<ellipse cx="${x}" cy="24" rx="2.700" ry="3" fill="#fff"/><circle cx="${x + .7}" cy="24.900" r="1.400" fill="${INK}"/><path d="M${x - 2.8} 23.700a2.800 3 0 0 1 5.600 0z" fill="${s.id === 'pocong' ? '#5b6a57' : s.skin}"/>`) + ln('M16.700 23.700h5.600M25.700 23.700h5.600', INK, 1.500) + ln('m16.700 20.500 4.600.2M26.600 18.600q2.500-1.900 5-.4'), ln('M20 30.500q4.500 3 8.500-1.800', LIP, 2)],
    nangis: () => [ln('M17 24.500q2.500-2.500 5 0M26 24.500q2.500-2.500 5 0', INK, 2) + ln('m16.500 21 4.500-2M31.500 21 27 19') + `<path d="M17 26h3.400v7.500q-1.700 1.500-3.400 0zM27.600 26H31v7.500q-1.700 1.500-3.400 0z" fill="#7fd0f7"/>`, `<path d="M20.500 33.200q3.500-5 7 0z" fill="#5a1016" stroke="${INK}" stroke-width="1"/>`],
  };
  const lump = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.150}" fill="#ff8d86" ${o}/><path d="M${x - 1.500} ${y - 1.800}q1-1.500 2.600-1.300" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>`;
  const BUMP = [lump(32, 11, 4.4), `<path d="M12.700 29.300l6.800-2.500 1.200 3.200-6.800 2.500z" fill="#f6d3a4" stroke="${INK}" stroke-width="1.200" stroke-linejoin="round"/>`, lump(16, 11.5, 3.6)];
  function face(id, look = 'biasa', bump = 0) {
    const s = skinById(id), f = FACE[s.id] || FACE.kasual, body = s.id === 'pocong' ? '' : p('M5 49c0-8.500 7-12 19-12s19 3.500 19 12z', s.top), [eyes, lips] = LOOK[look](s);
    const mouth = ['ninja', 'bapak', 'badut'].includes(s.id) ? '' : lips, bruise = bump > 1 && s.id !== 'ninja' && s.id !== 'pocong' ? '<ellipse cx="28.500" cy="24" rx="4.600" ry="4.800" fill="#8a5a9c"/>' : '';
    const head = `<ellipse cx="24" cy="24.500" rx="10.500" ry="11.700" fill="${s.skin}" ${o}/>`, over = s.id === 'ninja' || s.id === 'pocong';
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="${f.bg}" d="M0 0h48v48H0z"/>${f.back(s)}${body}${head}${bruise}${over ? f.front(s) + eyes : eyes + f.front(s)}${mouth}${BUMP.slice(0, bump).join('')}</svg>`;
  }

  // ---------- gambar kecil map: tembok aslinya ----------
  function map(m) {
    if (!m) return `<svg viewBox="0 0 96 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#ffc526" d="M0 0h96v44H0z"/><path fill="#ffb400" d="M0 0h20L0 28zM44 0h22L30 44H8zM90 0h6v20L74 44H52z"/><g fill="#fff6e2" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"><rect x="27" y="14" width="19" height="19" rx="4" transform="rotate(-10 36 23)"/><rect x="50" y="11" width="19" height="19" rx="4" transform="rotate(9 59 20)"/></g><g fill="${INK}"><circle cx="32" cy="19.500" r="1.900"/><circle cx="36.500" cy="23.500" r="1.900"/><circle cx="41" cy="27.500" r="1.900"/><circle cx="55.500" cy="16.500" r="1.900"/><circle cx="63.500" cy="24.500" r="1.900"/></g></svg>`;
    const [sky, sea, wall] = m.theme.swatch, X = x => 48 + x * 5.300, Y = y => 38 - y * 7.300, dark = m.id === 'bulan' || m.id === 'kuburan' || m.id === 'api';
    const extra = { pantai: '<circle cx="80" cy="9" r="5" fill="#fff3b0"/><path fill="#fff" opacity=".9" d="M10 12c0-3 4-4 5.500-2 2-2.500 6-1 5.500 2z"/>', es: '<path fill="#fff" d="m4 25 9-14 9 14zM70 25l10-17 12 17z" opacity=".85"/>', api: '<path fill="#3a1a1c" d="m30 25 12-18h12l12 18z"/><path fill="#ffb03c" d="M42 7h12l-3 5-2-2-2 5-2-4z"/>', kuburan: '<circle cx="78" cy="9" r="5.500" fill="#f4f1cf"/><circle cx="75.500" cy="8" r="5" fill="' + sky + '"/>', bulan: '<circle cx="76" cy="9" r="6" fill="#4ea3e8"/><path fill="#7ed07a" d="M73 6c2-1 4 0 4 2s-3 3-4 1z"/><g fill="#fff"><circle cx="12" cy="6" r="1"/><circle cx="30" cy="11" r=".8"/><circle cx="50" cy="5" r="1"/><circle cx="92" cy="20" r=".8"/></g>' }[m.id] || '';
    return `<svg viewBox="0 0 96 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${sky}" d="M0 0h96v44H0z"/>${extra}<path fill="${sea}" d="M0 25h96v19H0z"/><path fill="${dark ? '#0004' : '#fff5'}" d="M0 25h96v1.500H0z"/>${m.solids.map(([a, b, y0, y1]) => `<path fill="${wall}" stroke="${INK}" stroke-width="1.300" d="M${X(a).toFixed(1)} ${Y(y1).toFixed(1)}H${X(b).toFixed(1)}V${Y(y0).toFixed(1)}H${X(a).toFixed(1)}z"/>`).join('')}<path fill="${INK}" opacity=".35" d="M0 38h96v6H0z"/></svg>`;
  }

  const fill = root => root.querySelectorAll('[data-i]').forEach(e => { if (!e.firstChild) e.innerHTML = svg(e.dataset.i, +e.dataset.s || 24); });
  fill(document); ['fart', 'ice', 'blur', 'cup', 'clown'].forEach(image);
  return { svg, image, face, map };
})();
