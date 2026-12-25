// Ayam iseng yang terbang di atas halangan dan menangkis panah. Kapan muncul dan sebesar apa jangkauannya ada di rules.js; di sini cuma gambarnya.
// Digambar di sekitar (0, 0), tinggi sekitar 1 meter, menghadap ke kanan.
const Ayam = (() => {
  const sin = Math.sin, PI = Math.PI;
  function blob(g, w, f, path) { g.beginPath(); path(); g.lineWidth = w * 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = f; g.fill(); }
  // o = { t: waktu, flap: kecepatan kepak, smug: baru menangkis, type: panah di paruhnya atau null, line: tebal garis }
  function paint(g, { t, flap = 1, smug = false, type = null, line = .05 }) {
    const w = line, k = sin(t * 26 * flap); g.save(); g.lineJoin = g.lineCap = 'round'; g.rotate(sin(t * 3) * .08);
    for (const s of [-1, 1]) { const x = -.05 + s * .12, sw = sin(t * 9 + s) * .12; g.beginPath(); g.moveTo(x, -.32); g.lineTo(x + sw, -.58); for (const d of [-.09, .03, .13]) { g.moveTo(x + sw, -.58); g.lineTo(x + sw + d, -.67); } g.lineWidth = .055 + w; g.strokeStyle = INK; g.stroke(); g.lineWidth = .055; g.strokeStyle = '#ff9d2e'; g.stroke(); }
    blob(g, w, '#f0e2c4', () => { g.moveTo(-.34, .02); g.quadraticCurveTo(-.86, .12, -.8, .52); g.quadraticCurveTo(-.66, .36, -.6, .4); g.quadraticCurveTo(-.56, .3, -.28, .26); g.closePath(); });
    blob(g, w, '#fffaf0', () => { g.moveTo(-.42, .08); g.quadraticCurveTo(-.4, -.42, .04, -.4); g.quadraticCurveTo(.4, -.36, .36, .06); g.quadraticCurveTo(.5, .3, .42, .5); g.quadraticCurveTo(.3, .72, .12, .52); g.quadraticCurveTo(.06, .3, -.12, .26); g.quadraticCurveTo(-.34, .26, -.42, .08); g.closePath(); });
    blob(g, w, '#e5282f', () => { g.moveTo(.13, .6); g.quadraticCurveTo(.1, .82, .22, .74); g.quadraticCurveTo(.27, .9, .34, .74); g.quadraticCurveTo(.46, .8, .41, .58); g.quadraticCurveTo(.27, .68, .13, .6); g.closePath(); });
    blob(g, w * .8, '#e5282f', () => { g.ellipse(.45, .3, .055, .09, 0, 0, 7); }); blob(g, w * .8, '#ff9d2e', () => { g.moveTo(.41, .52); g.lineTo(.66, .43); g.lineTo(.41, .37); g.closePath(); });
    g.beginPath(); g.ellipse(.3, .52, .085, .095, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = w * .7; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(.325, .505, .042, 0, 7); g.fillStyle = INK; g.fill();
    g.beginPath(); if (smug) { g.moveTo(.2, .53); g.lineTo(.4, .53); } else { g.moveTo(.19, .66); g.lineTo(.4, .585); } g.lineWidth = .06; g.strokeStyle = INK; g.stroke();
    if (type) { g.save(); g.translate(.98, .36); g.rotate(sin(t * 5) * .1); g.beginPath(); g.rect(-1.4, -.4, 1.8, .8); Actor.arrow(g, type); g.restore(); }
    g.save(); g.translate(-.02, .1); g.rotate(.35 + k * .95); blob(g, w, '#ffe9c2', () => { g.moveTo(.1, -.02); g.quadraticCurveTo(-.02, .3, -.5, .24); g.quadraticCurveTo(-.4, .14, -.44, .08); g.quadraticCurveTo(-.32, .04, -.34, -.04); g.quadraticCurveTo(-.1, -.16, .1, -.02); g.closePath(); }); g.restore(); g.restore();
  }
  return { paint };
})();
