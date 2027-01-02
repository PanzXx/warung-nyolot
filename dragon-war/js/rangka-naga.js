// Rangka naga: 58 tulang. Dipakai gamenya dan alat pahatnya, jadi kalau letaknya berubah, naganya harus dipahat ulang (tools/pahat-naga.mjs).
// Waktu dipahat semua tulang lurus tanpa putaran: naga melayang, sayap terbuka penuh, hadap -z. Nama bertanda ' = sisi kiri (x negatif).
const RangkaNaga = (() => {
  const TULANG = [['pinggul', -1, 0, 0, 2.6], ['pg1', 0, 0, .04, 1.1], ['pg2', 1, 0, .06, -.6], ['dada', 2, 0, .10, -2.1],
    ['lh1', 3, 0, .24, -3.9], ['lh2', 4, 0, .44, -4.8], ['lh3', 5, 0, .68, -5.7], ['lh4', 6, 0, .93, -6.55], ['lh5', 7, 0, 1.15, -7.35], ['lh6', 8, 0, 1.33, -8.05], ['kepala', 9, 0, 1.46, -8.7], ['rahang', 10, 0, 1.36, -8.95],
    ['ek1', 0, 0, 0, 3.6], ['ek2', 12, 0, .02, 4.7], ['ek3', 13, 0, .03, 5.8], ['ek4', 14, 0, .04, 6.9], ['ek5', 15, 0, .05, 8.0], ['ek6', 16, 0, .04, 9.1], ['ek7', 17, 0, .02, 10.2], ['ek8', 18, 0, -.01, 11.3], ['ek9', 19, 0, -.04, 12.4], ['ek10', 20, 0, -.07, 13.5]];
  const SISI = [['bahu', 'dada', .80, .50, -2.75], ['siku', 'bahu', 3.3, .95, -1.55], ['tangan', 'siku', 6.5, 1.05, -4.1],
    ['j1a', 'tangan', 6.5, 1.05, -4.1], ['j1b', 'j1a', 10.3, 1.05, -3.75], ['j2a', 'tangan', 6.5, 1.05, -4.1], ['j2b', 'j2a', 9.9, .95, -1.4], ['j3a', 'tangan', 6.5, 1.05, -4.1], ['j3b', 'j3a', 8.6, .85, .35], ['j4a', 'tangan', 6.5, 1.05, -4.1], ['j4b', 'j4a', 7.0, .75, .75],
    ['kd1', 'dada', .72, -.62, -2.75], ['kd2', 'kd1', .98, -1.62, -2.0], ['kd3', 'kd2', .95, -2.30, -2.75],
    ['kb1', 'pinggul', .70, -.22, 2.35], ['kb2', 'kb1', 1.10, -1.15, 1.45], ['kb3', 'kb2', 1.02, -1.85, 2.75], ['kb4', 'kb3', 1.0, -2.42, 2.45]];
  const no = Object.fromEntries(TULANG.map((t, i) => [t[0], i])); for (const s of [1, -1]) for (const [n, p, x, y, z] of SISI) { const k = s > 0 ? '' : "'"; no[n + k] = TULANG.length; TULANG.push([n + k, no[p + k] !== undefined ? no[p + k] : no[p], s * x, y, z]); }
  return { TULANG, no, H: TULANG.map(t => [t[2], t[3], t[4]]), INDUK: TULANG.map(t => t[1]), NB: TULANG.length, UJUNG: [[14.4, .55, -1.3], [12.9, .35, 2.6], [10.1, .20, 5.0], [6.9, .10, 5.6]] };
})();
