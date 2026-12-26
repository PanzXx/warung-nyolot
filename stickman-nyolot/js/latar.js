// Arena: warna langit dan lantai, plus siluet lapis tengah (pedang raksasa, gapura, gerobak angkringan) yang dilukis sekali di awal.
const Latar = (() => {
  const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), srgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), kali = (a, k) => a.map(v => v * k);
  const TEMA = {
    senja: { atas: '#3a4258', antara: '#6d7285', bawah: '#b79f98', surya: '#ffbf8c', kuat: .74, srg: [.155, .205], dasarA: '#6e6a75', dasarB: '#1d1f29', kabut: '#a89a9c', gunung: ['#8b8c9e', '#6f7288', '#555971', '#3f4358'], siluet: '#262a39', daun: [[.95, .32, .26], [.95, .55, .42]] }
  };
  function acak(b) { let r = b | 0 || 1; return () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return (r >>> 0) / 4294967296; }; }

  // ---------- siluet lapis tengah ----------
  function lukis(t) {
    const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = acak(77), bumi = q => H - 26 - 16 * Math.sin(q * Math.PI * 4 / W + 1) - 9 * Math.sin(q * Math.PI * 10 / W);
    x.fillStyle = x.strokeStyle = t.siluet; x.lineJoin = x.lineCap = 'round';
    const pedang = (px, tinggi, miring, tebal) => { x.save(); x.translate(px, bumi(px) + 30); x.rotate(miring); const b = tinggi * .74; x.beginPath(); x.moveTo(-tebal * .5, 0); x.lineTo(-tebal * .46, -b); x.lineTo(tebal * .46, -b); x.lineTo(tebal * .5, 0); x.fill(); x.beginPath(); x.moveTo(-tebal * 1.7, -b - tebal * .1); x.quadraticCurveTo(0, -b - tebal * .75, tebal * 1.7, -b - tebal * .1); x.lineTo(tebal * 1.6, -b + tebal * .34); x.quadraticCurveTo(0, -b - tebal * .1, -tebal * 1.6, -b + tebal * .34); x.fill(); x.fillRect(-tebal * .17, -tinggi + tebal * .3, tebal * .34, tinggi - b); x.beginPath(); x.arc(0, -tinggi + tebal * .1, tebal * .34, 0, 7); x.fill();
      if (r() < .6) { const p = tebal * (1.3 + r() * 1.1), a = r() < .5 ? 1 : -1; x.beginPath(); x.moveTo(a * tebal * .4, -b - tebal * .3); x.bezierCurveTo(a * p, -b - tebal * .2, a * p * .8, -b + p * .8, a * p * 1.7, -b + p * (.8 + r())); x.bezierCurveTo(a * p * .8, -b + p * 1.5, a * p * .7, -b + p * .9, a * tebal * .3, -b + tebal * .6); x.fill(); } x.restore(); };
    const gapura = (px, l, h) => { const y = bumi(px) + 12, k = l * .065; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px + s * l * .5 - k * .7, y); x.lineTo(px + s * l * .455 - k * .5, y - h); x.lineTo(px + s * l * .455 + k * .5, y - h); x.lineTo(px + s * l * .5 + k * .7, y); x.fill(); } x.beginPath(); x.moveTo(px - l * .72, y - h - k * 2.1); x.quadraticCurveTo(px, y - h - k * .5, px + l * .72, y - h - k * 2.1); x.lineTo(px + l * .68, y - h - k * .5); x.quadraticCurveTo(px, y - h + k * 1.1, px - l * .68, y - h - k * .5); x.fill(); x.fillRect(px - l * .56, y - h * .8, l * 1.12, k); x.fillRect(px - k * .6, y - h, k * 1.2, h * .2); x.lineWidth = 2; x.beginPath(); x.moveTo(px - l * .44, y - h * .72); x.quadraticCurveTo(px, y - h * .55, px + l * .44, y - h * .72); x.stroke(); };
    const pinus = (px, h, s) => { const y = bumi(px) + 14; x.lineWidth = h * .045; x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + s * h * .16, y - h * .35, px - s * h * .1, y - h * .55, px + s * h * .16, y - h * .95); x.stroke(); for (let i = 0; i < 7; i++) { const u = .42 + i * .092, cx = px + s * h * (.12 - .3 * (i % 2)) * (1.25 - u) * 1.6, cy = y - h * u; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(cx + (r() - .5) * h * .34 * (1.3 - u), cy + (r() - .5) * h * .05, h * (.055 + r() * .07) * (1.4 - u), h * (.022 + r() * .02), (r() - .5) * .3, 0, 7); x.fill(); } } };
    x.beginPath(); x.moveTo(0, H); for (let q = 0; q <= W; q += 8) x.lineTo(q, bumi(q)); x.lineTo(W, H); x.fill();
    gapura(1420, 270, 240); pinus(300, 290, 1); pinus(212, 200, -1); pinus(1850, 250, -1);
    for (const [p, h, m, l] of [[610, 330, .16, 17], [742, 200, -.22, 12], [880, 350, -.09, 19], [1016, 170, .3, 10], [1120, 250, .1, 14], [1610, 300, -.16, 17], [1712, 190, .24, 11], [70, 260, -.2, 14], [440, 150, -.35, 9]]) pedang(p, h, m, l);
    for (let i = 0; i < 150; i++) { const q = r() * W, y = bumi(q) + 2; x.lineWidth = 1 + r(); x.beginPath(); x.moveTo(q, y); x.quadraticCurveTo(q + 2, y - 7, q + (r() - .3) * 14, y - 8 - r() * 12); x.stroke(); }
    // gerobak angkringan di tengah medan perang: tetap buka
    { const q = 520, y = bumi(q) + 6; x.fillRect(q - 27, y - 30, 54, 20); x.beginPath(); x.moveTo(q - 38, y - 58); x.lineTo(q + 38, y - 58); x.lineTo(q + 31, y - 74); x.lineTo(q - 31, y - 74); x.fill(); x.fillRect(q - 26, y - 60, 3, 50); x.fillRect(q + 23, y - 60, 3, 50); for (const s of [-15, 15]) { x.beginPath(); x.arc(q + s, y - 7, 7, 0, 7); x.fill(); } x.beginPath(); x.arc(q + 46, y - 33, 5, 0, 7); x.fill(); x.fillRect(q + 41, y - 29, 10, 22); }
    // makin ke bawah makin tenggelam kabut
    x.globalCompositeOperation = 'source-atop'; const k = srgb(t.kabut).map(v => Math.round(v * 255)), g = x.createLinearGradient(0, H * .12, 0, H); g.addColorStop(0, `rgba(${k},.10)`); g.addColorStop(.55, `rgba(${k},.34)`); g.addColorStop(.86, `rgba(${k},.78)`); g.addColorStop(1, `rgba(${k},.96)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    { const q = 520, y = bumi(q) - 46, l = x.createRadialGradient(q, y, 0, q, y, 60); l.addColorStop(0, 'rgba(255,214,130,1)'); l.addColorStop(.10, 'rgba(255,190,96,.7)'); l.addColorStop(.35, 'rgba(255,170,80,.18)'); l.addColorStop(1, 'rgba(255,170,80,0)'); x.globalCompositeOperation = 'source-over'; x.fillStyle = l; x.fillRect(q - 60, y - 60, 120, 120); }
    return c;
  }
  return { TEMA, lin, srgb, kali, lukis, acak };
})();
