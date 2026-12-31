// Rangka Phoenix: nama tulang, induk, dan letaknya waktu sayap terbentang (meter, muka ke +Z, atas +Y, kiri = +X).
// Dipakai pemahat (tools/pahat-phoenix.js), gerak (js/gerak.js), dan game. Semua tulang tidak berputar di pose ini.
const RANGKA = (() => {
  const T = [], N = {}, tambah = (n, induk, x, y, z) => { N[n] = T.length; T.push({ n, p: induk ? N[induk] : -1, x, y, z }); };
  tambah('akar', null, 0, 0, 0); tambah('badan', 'akar', 0, 0, -.06); tambah('dada', 'badan', 0, .03, .14);
  tambah('leher1', 'dada', 0, .075, .29); tambah('leher2', 'leher1', 0, .175, .395); tambah('leher3', 'leher2', 0, .29, .455); tambah('kepala', 'leher3', 0, .395, .50);
  tambah('rahang', 'kepala', 0, .398, .575); tambah('jambul1', 'kepala', 0, .475, .505); tambah('jambul2', 'jambul1', 0, .575, .43);
  // sayap: bahu, siku, pergelangan, lima kipas bulu primer (P) beserta ujungnya (U), empat kipas sekunder (S), satu tersier (R)
  const BAHU = [.115, .115, .17], SIKU = [.47, .155, .035], PERGE = [.93, .165, .215], UJUNG = [1.25, .16, .12];
  for (const [s, k] of [['K', 1], ['N', -1]]) {
    tambah('bahu' + s, 'dada', k * BAHU[0], BAHU[1], BAHU[2]); tambah('siku' + s, 'bahu' + s, k * SIKU[0], SIKU[1], SIKU[2]); tambah('perge' + s, 'siku' + s, k * PERGE[0], PERGE[1], PERGE[2]);
    for (let i = 0; i < 5; i++) { const u = .12 + i / 4 * .88, a = arahBulu(.74 + i / 4 * .26), x = PERGE[0] + (UJUNG[0] - PERGE[0]) * u, y = PERGE[1] + (UJUNG[1] - PERGE[1]) * u, z = PERGE[2] + (UJUNG[2] - PERGE[2]) * u; tambah('P' + i + s, 'perge' + s, k * x, y, z); tambah('U' + i + s, 'P' + i + s, k * (x + Math.sin(a) * .42), y, z - Math.cos(a) * .42); }
    for (let i = 0; i < 4; i++) { const u = .06 + i / 3 * .86; tambah('S' + i + s, 'siku' + s, k * (SIKU[0] + (PERGE[0] - SIKU[0]) * u), SIKU[1] + (PERGE[1] - SIKU[1]) * u, SIKU[2] + (PERGE[2] - SIKU[2]) * u); }
    tambah('R' + s, 'bahu' + s, k * (BAHU[0] + (SIKU[0] - BAHU[0]) * .5), (BAHU[1] + SIKU[1]) / 2, (BAHU[2] + SIKU[2]) / 2);
  }
  for (const [s, k] of [['K', 1], ['N', -1]]) { tambah('paha' + s, 'badan', k * .085, -.085, -.02); tambah('betis' + s, 'paha' + s, k * .105, -.225, .055); tambah('telapak' + s, 'betis' + s, k * .105, -.37, -.03); tambah('jari' + s, 'telapak' + s, k * .105, -.475, .0); tambah('tumit' + s, 'telapak' + s, k * .105, -.475, -.02); }
  tambah('ekor', 'badan', 0, .015, -.40);
  for (const [s, x] of [['T', 0], ['K', 1], ['N', -1]]) for (let i = 0; i < 4; i++) { const a = x * .42, l = .10 + i * .36; tambah('ekor' + s + i, i ? 'ekor' + s + (i - 1) : 'ekor', Math.sin(a) * l, .015, -.40 - Math.cos(a) * l); }
  // arah bulu di sepanjang lengan (t: 0 bahu, .33 siku, .72 pergelangan, 1 ujung tangan), radian dari belakang ke luar
  function arahBulu(t) { const A = [[0, -6], [.33, 3], [.72, 20], [.80, 34], [.90, 60], [1, 97]]; for (let i = 1; i < A.length; i++) if (t <= A[i][0]) { const u = (t - A[i - 1][0]) / (A[i][0] - A[i - 1][0]); return (A[i - 1][1] + (A[i][1] - A[i - 1][1]) * u) * Math.PI / 180; } return 97 * Math.PI / 180; }
  return { T, N, BAHU, SIKU, PERGE, UJUNG, arahBulu };
})();
if (typeof module !== 'undefined') module.exports = RANGKA;
