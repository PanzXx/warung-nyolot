// Ikon antarmuka dan wajah (buatan sendiri, segaya dengan game lain di situs ini).
// Di HTML cukup tulis <i data-i="nama"></i>. Emote dan chat sengaja tetap emoji.
const INK = '#24140f';
const Icons = (() => {
  // Kotak 24x24. Garis mengikuti warna teks; class "f" = bidang terisi warna aksen, "s" = bidang sewarna teks
  const LINE = {
    games: '<rect class="f" x="3" y="3" width="7.5" height="7.5" rx="2"/><rect class="f" x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect class="f" x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect class="f" x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    bow: '<path class="f" d="M7 3c8.500 1.500 12.500 5.500 14 14-3-3-4.500-6.500-7.300-9.300S10 5.500 7 3z"/><path d="M7 3 21 17M3 21 15.500 8.500M3 21v-4.500M3 21h4.500"/>',
    users: '<circle class="f" cx="8.5" cy="8" r="3.6"/><path class="f" d="M2.2 19.5c0-4 2.6-6 6.3-6s6.3 2 6.3 6z"/><path d="M15.5 4.8a3.4 3.4 0 0 1 0 6.500M17.800 14.200c2.600.7 4 2.500 4 5.300"/>',
    bot: '<path d="M12 3.200v3.300"/><circle class="s" cx="12" cy="2.800" r="1.200"/><rect class="f" x="4" y="6.800" width="16" height="12.400" rx="3.600"/><path d="M1.800 11.500v3.600M22.200 11.500v3.600M9.400 15.800h5.200"/><circle class="s" cx="9" cy="11.700" r="1.300"/><circle class="s" cx="15" cy="11.700" r="1.300"/>',
    shirt: '<path class="f" d="M8.500 3.500 2.500 7l2.300 4.700 2.200-1V20.500h10V10.700l2.200 1L21.500 7l-6-3.500c-.7 1.600-1.900 2.400-3.500 2.400s-2.800-.8-3.500-2.400z"/>',
    book: '<path class="f" d="M12 6.400C10 4.700 7 4 3 4.200v14c4-.2 7 .5 9 2.200 2-1.700 5-2.400 9-2.200v-14c-4-.2-7 .5-9 2.200z"/><path d="M12 6.400v14"/>',
    sound: '<path class="f" d="M3.500 9.400h3.700l5-4.300v13.800l-5-4.300H3.500z"/><path d="M15.700 9a4.300 4.300 0 0 1 0 6M18.400 6.400a8 8 0 0 1 0 11.200"/>',
    mute: '<path class="f" d="M3.500 9.400h3.700l5-4.300v13.800l-5-4.300H3.500z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>',
    music: '<path d="M9 17.500V5.500l10.500-2v12"/><circle class="f" cx="6.300" cy="17.700" r="2.800"/><circle class="f" cx="16.800" cy="15.700" r="2.800"/>',
    back: '<path d="M14.800 5 8 12l6.800 7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m4.500 12.500 5 5 10-11"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    stat: '<rect class="f" x="3.500" y="12" width="4.500" height="8.500" rx="1.200"/><rect class="f" x="9.800" y="4" width="4.500" height="16.500" rx="1.200"/><rect class="f" x="16" y="8.500" width="4.500" height="12" rx="1.200"/>',
    trophy: '<path d="M7 5.500H3.200c0 4 1.600 6 4.600 6.300M17 5.500h3.800c0 4-1.600 6-4.600 6.300"/><path class="f" d="M7 3.500h10v5.800c0 3.200-2 5.200-5 5.200s-5-2-5-5.200z"/><path d="M12 14.500v3.500M8 20.500h8"/>',
    map: '<path class="f" d="m3 6.500 6-2.500 6 2.500 6-2.500v13.500L15 20l-6-2.500L3 20z"/><path d="M9 4v13.500M15 6.500V20"/>',
    enter: '<path d="M11 4h8v16h-8M3.500 12H14M10.500 8l4 4-4 4"/>', share: '<path class="f" d="M21 3 2.800 10.200l6.700 3.300 3.300 6.900z"/><path d="M9.500 13.500 21 3"/>',
    copy: '<rect class="f" x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M5.500 15.500h-2v-12h12v2"/>',
    image: '<rect class="f" x="3" y="4" width="18" height="16" rx="3"/><circle class="s" cx="8.500" cy="9.300" r="1.500"/><path d="m3.500 17.500 5-4.500 3.500 3 4-4.500 4.500 4.500"/>',
    again: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M20 3v4.800h-4.800"/>', home: '<path class="f" d="M4 10.500 12 3.500l8 7V20h-5.500v-5.500h-5V20H4z"/>',
    lock: '<rect class="f" x="4.500" y="10.500" width="15" height="10" rx="2.500"/><path d="M8 10.500V7.300a4 4 0 0 1 8 0v3.200"/>',
    chat: '<path class="f" d="M12 3.500c5.300 0 9.300 3.300 9.300 7.700s-4 7.700-9.300 7.700c-.9 0-1.800-.1-2.600-.3L4.800 21.200l.7-4.500c-1.800-1.400-2.800-3.300-2.800-5.500 0-4.400 4-7.700 9.300-7.700z"/><path d="M8.300 12.200c1.900 2.700 5.500 2.700 7.400 0"/><circle class="s" cx="9" cy="8.700" r="1.100"/><circle class="s" cx="15" cy="8.700" r="1.100"/>',
    wind: '<path d="M3 9h11.500a2.800 2.800 0 1 0-2.700-3.500M3 13h15.500a2.800 2.800 0 1 1-2.700 3.500M3 17h7"/>', heart: '<path class="f" d="M12 20.500C5 15.800 2.500 12.300 2.500 8.800c0-5 6.500-6.800 9.500-2 3-4.800 9.500-3 9.500 2 0 3.500-2.500 7-9.500 11.700z"/>',
    dance: '<circle class="f" cx="12.500" cy="4.800" r="2.500"/><path d="m4.500 6.500 4.500 3.700h6l4.500-5M12 10.200v5M12 15.200l-4 5.500M12 15.200l4.500 1.800-.5 4"/>', fire: '<path class="f" d="M12 2.500c.5 4 5.500 6 5.500 11.500a5.500 5.500 0 0 1-11 0c0-2.500 1.200-3.800 2.200-5 .3 1.500 1 2.300 1.800 2.500C10 8.500 10.500 5 12 2.500z"/>',
    left: '<path class="s" d="M16.500 4.500v15L4.500 12z"/>', right: '<path class="s" d="M7.500 4.500v15l12-7.500z"/>', up: '<path class="s" d="M12 3.500 20 12h-4.500v3.500h-7V12H4z"/><path d="M6 20h12"/>', down: '<path class="s" d="M12 16 20 7.500h-4.500V4h-7v3.500H4z"/><path d="M6 20h12"/>',
  };
  const S = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
  const FULL = {
    clown: `<circle ${S} cx="4.700" cy="9" r="3.200" fill="#35a7f0"/><circle ${S} cx="19.300" cy="9" r="3.200" fill="#35a7f0"/><circle ${S} cx="12" cy="12.500" r="8" fill="#fff4ec"/><circle cx="9" cy="10.500" r="1.200" fill="${INK}"/><circle cx="15" cy="10.500" r="1.200" fill="${INK}"/><path ${S} fill="#fff" d="M7.700 15.200c1.800 3.600 6.800 3.600 8.600 0-2.500 1-6.100 1-8.600 0z"/><circle ${S} cx="12" cy="13" r="2" fill="#e8182e"/>`,
    crown: `<path ${S} fill="#ffc526" d="m3 7.500 4.700 3.700L12 4.500l4.300 6.700L21 7.500l-1.700 11.700H4.700z"/><path ${S} d="M5 16h14"/>`,
  };
  const svg = (name, size = 24) => FULL[name] ? `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" aria-hidden="true">${FULL[name]}</svg>` : `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${LINE[name] || ''}</svg>`;

  // ---------- wajah ----------
  // Satu sumber untuk foto profil (SVG) dan kepala di arena (kanvas). Kotak 48x48, kepala di (24; 24,5).
  // Tiap bagian = [jalur, isi, tebal garis]. Tebal 0 = tanpa garis
  const dot = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;
  const HEAD = {
    kasual: { bg: '#8fdcfa', back: s => [[dot(13, 12, 5.5), s.hair], [dot(35, 12, 5.5), s.hair]], front: s => [['M13 25C11.500 14 17 9.500 24 9.500S36.500 14 35 25c-2-5.500-6-8-11-8s-9 2.500-11 8z', s.hair]] },
    jelajah: { bg: '#ffd98a', back: () => [], front: s => [['M14 24c-.5-3 0-6 1-7h18c1 1 1.500 4 1 7-1.500-3-3-4-4-4.500H18c-1 .5-2.500 1.500-4 4.500z', s.hair], ['M15.500 16.500C15.500 8.500 18.500 6 24 6s8.500 2.500 8.500 10.500z', '#e8bf5b'], ['M15.300 13.500h17.400v3.500H15.300z', '#a34a28'], [dot(24, 17.5, 18, 3.6), '#e8bf5b']] },
    hansip: { bg: '#cfe6b4', back: () => [], front: s => [['M13.500 17C13 9.500 17 6.500 24 6.500S35 9.500 34.500 17z', s.top], ['M12.500 17h23c1.800 0 2.200 3.500 0 3.500-7-1.500-16-1.500-23 0-2.200 0-1.800-3.500 0-3.500z', '#1d1512'], [dot(24, 12, 2.2), '#ffc526', 1.4]] },
    bapak: { bg: '#f2c3b0', back: () => [], front: () => [['M14 18.500 15.500 7.500h17l1.500 11c-6-2.300-14-2.300-20 0z', '#1d1512']], beard: [['M18.500 30.500c1.500-2.500 4-2.500 5.500-1 1.500-1.500 4-1.500 5.500 1-2 1-3.800.8-5.500-.2-1.700 1-3.500 1.200-5.500.2z', '#1d1512', 0]] },
    ninja: { bg: '#b9bfe8', over: true, back: s => [['M14 17l-8-3 1.500 5-3 3.500 9.500-1z', s.shoe]], front: s => [['M12.800 25C12.800 14 17 9.500 24 9.500S35.200 14 35.200 25 31 37 24 37s-11.200-1-11.200-12zM15.500 21.500c-.8 6 1.500 6.500 8.500 6.500s9.300-.5 8.500-6.500z', s.top], ['M13.200 17c7-1.700 14.600-1.700 21.600 0v4c-7-1.500-14.600-1.500-21.600 0z', s.shoe]] },
    pocong: { bg: '#8f9bb5', over: true, back: s => [['M24 2.500c3.500 0 4 3.500 2 5.500h-4c-2-2-1.500-5.500 2-5.500z', s.hair], ['M11 40C9 22 12 7.500 24 7.500S39 22 37 40z', s.hair]], front: () => [[dot(19.5, 24, 3.3), '#5b6a57', 0], [dot(28.5, 24, 3.3), '#5b6a57', 0]] },
    badut: { bg: '#ffd23c', back: s => [[11.5, 19], [36.5, 19], [13, 27], [35, 27]].map(([x, y]) => [dot(x, y, 5.5), s.hair]), front: () => [['M17.500 15.500 25 2.500l5.500 13c-4-1.700-9-1.700-13 0z', '#2f7de0'], [dot(25, 3.5, 2.2), '#fff']], beard: [['M17.500 31c3 4 10 4 13 0-4 1-9 1-13 0z', '#e0243c', 1.5], [dot(24, 26.5, 3), '#e8182e', 1.5]] },
  };
  // Raut muka: { fill: [[jalur, isi]], line: [[jalur, warna, tebal]] }
  const EYES = [19.5, 28.5], both = f => EYES.map(f).join(''), white = [both(x => dot(x, 24, 2.5, 2.9)), '#fff'], pupil = (dx, dy, r = 1.5) => [both(x => dot(x + dx, 24.3 + dy, r)), INK], brow = ['m16.700 20.200 4.300 1.300M31.300 20.200 27 21.500', INK, 1.7], flat = ['M21.500 31h5', '#8c2f2a', 1.9];
  const LOOK = {
    biasa: { fill: [white, pupil(0, 0)], line: [brow, flat] }, kedip: { fill: [], line: [[both(x => `M${x - 2.4} 24.500h4.800`), INK, 2], flat] }, bidik: { fill: [[dot(28.5, 24, 2.7, 3.1), '#fff'], [dot(29.6, 24.3, 1.5), INK]], line: [['M17 24.500c1.500 1 3.500 1 5 0M16.700 21l4.300 1M31.800 19.700 27 21', INK, 1.7], ['M22.500 31.500c1.500-1 3.500-1 5 0', '#8c2f2a', 1.9]] },
    sakit: { fill: [['M20 30.500h8c0 5-8 5-8 0z', '#7a1f1f']], line: [['m17 21.500 4.500 2.500-4.500 2.500M31 21.500 26.500 24l4.500 2.500', INK, 2]] }, tewas: { fill: [['M22 30.500h5v3.500c0 3-5 3-5 0z', '#f0788c']], line: [[both(x => `M${x - 2.3} 21.700l4.600 4.600M${x + 2.3} 21.700l-4.600 4.600`), INK, 2], ['M19.500 30.500h9', INK, 1.7]] },
    ngakak: { fill: [['M18 28.500h12c0 8.500-12 8.500-12 0z', '#7a1f1f'], ['M20.500 33c2-1.500 5-1.500 7 0-2 2.300-5 2.300-7 0z', '#f0788c']], line: [[both(x => `M${x - 2.6} 25c.8-3.500 4.400-3.500 5.200 0`), INK, 2]] }, nangis: { fill: [['M21 33.500c0-4 6-4 6 0z', '#7a1f1f']], line: [[both(x => `M${x - 2.6} 23c.8 3 4.400 3 5.200 0`), INK, 2], [both(x => `M${x} 26v6`), '#4db4ee', 2.4], ['m17 20 4-1.500M31 20l-4-1.500', INK, 1.7]] },
    sengak: { fill: [white, pupil(.5, .5, 1.6), [both(x => `M${x - 2.7} 23.800a2.700 3 0 0 1 5.400 0z`), '#caa183']], line: [[both(x => `M${x - 2.6} 23.800h5.200`), INK, 1.7], ['M20.500 31c2.500 1.500 5.500 1 7.500-1.500', '#8c2f2a', 1.9]] }, kaget: { fill: [[both(x => dot(x, 23.5, 3.2, 3.6)), '#fff'], pupil(0, -.8, 1), [dot(24, 32, 2, 2.6), '#7a1f1f']], line: [['m16.500 18.500 4-1.500M31.500 18.500l-4-1.500', INK, 1.7]] },
  };
  LOOK.panik = { fill: [[both(x => dot(x, 23.5, 3.2, 3.6)), '#fff'], pupil(0, .3, .95), ['M35.500 13.500q3.200 5 0 6.500-3.200-1.500 0-6.500z', '#6cc4f2']], line: [['m16 19.500 4.500-2.300M32 19.500l-4.500-2.300', INK, 1.7], ['M19.500 32q1.500-2.200 3 0t3 0 3 0', '#8c2f2a', 1.9]] };
  LOOK.sombong = { fill: [white, pupil(.7, .5, 1.5), [both(x => `M${x - 2.7} 23.600a2.700 3 0 0 1 5.400 0z`), '#caa183']], line: [[both(x => `M${x - 2.6} 23.600h5.200`), INK, 1.7], ['m16.700 20.500 4.600.2M26.600 18.600q2.500-1.900 5-.4', INK, 1.8], ['M20 30.500q4.500 3 8.500-1.800', '#8c2f2a', 2]] };
  // Benjol setelah kena panah: 1 = benjol, 2 = tambah mata lebam dan plester, 3 = benjol kedua
  const lebam = [dot(28.5, 24, 4.6, 4.8), '#8a5a9c'], BENJOL = [[[dot(32, 11, 4.4, 5), '#ff8d86', 2], ['M30.500 9.300q1-1.500 2.600-1.300', '#0000', 1.2]], [['M12.700 29.300l6.800-2.500 1.200 3.200-6.800 2.500z', '#f6d3a4', 1.4]], [[dot(16, 11.5, 3.6, 4.2), '#ff8d86', 2]]];
  const MOUTH = ['#7a1f1f', '#f0788c']; // mulut ninja tertutup masker
  // Urutan gambar satu kepala. Tiap isi: [jalur, isi, tebal, warna garis, digeser ke arah hadap?]
  function parts(id, look = 'biasa', nose = false, bump = 0) {
    const s = skinById(id), h = HEAD[s.id], L = LOOK[look] || LOOK.biasa, out = [], add = (list, near) => list.forEach(([d, f, w = 2]) => out.push([d, f, w, INK, near]));
    const eyes = () => { L.fill.forEach(([d, f]) => { if (s.id !== 'ninja' || !MOUTH.includes(f)) out.push([d, f, 0, '', true]); }); L.line.forEach(([d, c, w]) => { if (c !== '#8c2f2a' || !h.beard && s.id !== 'ninja') out.push([d, null, w, c, true]); }); };
    add(h.back(s)); add([[dot(24, 24.5, 10.5, 11.7), s.skin]]); if (bump > 1 && !h.over) out.push([...lebam, 0, '', true]); if (h.over) { add(h.front(s)); eyes(); } else { eyes(); if (h.beard) add(h.beard, true); add(h.front(s)); } if (nose) add([[dot(24, 27.5, 3.2), '#e8182e', 1.6]], true); for (let i = 0; i < Math.min(3, bump); i++) add(BENJOL[i], i === 1); return out;
  }
  const draw = ([d, f, w, c]) => `<path d="${d}" fill="${f || 'none'}" fill-rule="evenodd"${w ? ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
  function face(id, look, nose, bump) { const s = skinById(id); return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="${HEAD[s.id].bg}" d="M0 0h48v48H0z"/>${s.id === 'pocong' ? draw(['M8 49c0-12 6-16 16-16s16 4 16 16z', s.top, 2, INK]) : draw(['M5 49c0-8.500 7-12 19-12s19 3.500 19 12z', s.top, 2, INK])}${parts(id, look, nose, bump).map(draw).join('')}</svg>`; }

  const fill = root => root.querySelectorAll('[data-i]').forEach(e => { if (!e.firstChild) e.innerHTML = svg(e.dataset.i, +e.dataset.s || 24); });
  fill(document);
  return { svg, face, parts, LOOK, bg: id => HEAD[skinById(id).id].bg };
})();
