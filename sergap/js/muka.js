// Foto profil: tujuh tokoh, empat raut (biasa, panik, sombong, nangis), dan benjol 0-3. Isinya sama dengan muka.js di folder utama.
const AVATARS = [
  { id: 'kasual', name: 'Kasual', skin: '#f2bd94', hair: '#2b1a17', top: '#fbfaf5', shoe: '#ffffff' },
  { id: 'jelajah', name: 'Penjelajah', skin: '#eab088', hair: '#b5702c', top: '#fff3d6', shoe: '#5b2f1c' },
  { id: 'hansip', name: 'Hansip', skin: '#c98a5e', hair: '#1c1512', top: '#4f7a3a', shoe: '#1b1b1b' },
  { id: 'bapak', name: 'Bapak Sarung', skin: '#c98a5e', hair: '#1c1512', top: '#fdfdfd', shoe: '#6a4630' },
  { id: 'ninja', name: 'Ninja', skin: '#eab088', hair: '#23232e', top: '#2d2d3d', shoe: '#c22f35' },
  { id: 'pocong', name: 'Pocong', skin: '#9fb39a', hair: '#efeee4', top: '#efeee4', shoe: '#efeee4' },
  { id: 'badut', name: 'Badut', skin: '#fff4ec', hair: '#ff5a2a', top: '#ffd23c', shoe: '#e0243c' },
];
const avatarById = id => AVATARS.find(a => a.id === id) || AVATARS[0];


const Muka = (() => {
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
    const s = avatarById(id), f = FACE[s.id] || FACE.kasual, body = s.id === 'pocong' ? '' : p('M5 49c0-8.500 7-12 19-12s19 3.500 19 12z', s.top), [eyes, lips] = LOOK[look](s);
    const mouth = ['ninja', 'bapak', 'badut'].includes(s.id) ? '' : lips, bruise = bump > 1 && s.id !== 'ninja' && s.id !== 'pocong' ? '<ellipse cx="28.500" cy="24" rx="4.600" ry="4.800" fill="#8a5a9c"/>' : '';
    const head = `<ellipse cx="24" cy="24.500" rx="10.500" ry="11.700" fill="${s.skin}" ${o}/>`, over = s.id === 'ninja' || s.id === 'pocong';
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="${f.bg}" d="M0 0h48v48H0z"/>${f.back(s)}${body}${head}${bruise}${over ? f.front(s) + eyes : eyes + f.front(s)}${mouth}${BUMP.slice(0, bump).join('')}</svg>`;
  }
  // Kepala saja tanpa latar dan bahu, dipasang di badan yang digambar langit.js
  function kepala(id, look = 'biasa', bump = 0) {
    const s = avatarById(id), f = FACE[s.id] || FACE.kasual, [eyes, lips] = LOOK[look](s), over = s.id === 'ninja' || s.id === 'pocong', mouth = ['ninja', 'bapak', 'badut'].includes(s.id) ? '' : lips;
    const bruise = bump > 1 && !over ? '<ellipse cx="28.500" cy="24" rx="4.600" ry="4.800" fill="#8a5a9c"/>' : '', back = s.id === 'pocong' ? p('M24 2.500c3.500 0 4 3.500 2 5.500h-4c-2-2-1.500-5.500 2-5.500z', s.hair) + p('M10 38C10 20 13 7.500 24 7.500S38 20 38 38z', s.hair) : f.back(s);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 0 42 42" width="252" height="252">${back}<ellipse cx="24" cy="24.500" rx="10.500" ry="11.700" fill="${s.skin}" ${o}/>${bruise}${over ? f.front(s) + eyes : eyes + f.front(s)}${mouth}${BUMP.slice(0, bump).join('')}</svg>`;
  }
  return { face, kepala, daftar: AVATARS };
})();
