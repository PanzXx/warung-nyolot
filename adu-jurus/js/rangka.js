// Rangka badan 3D: letak 38 tulang waktu berdiri lurus, dan ukuran tiap hero. Dipakai js/tulang.js (menggerakkan) dan tools/pahat.js (memahat).
// Satuan meter. Badan menghadap -z, tangan kanan di +x, telapak di y = 0.
const Rangka = (() => {
  const NT = 38; // 0 pinggul 1 perut 2 dada 3 kepala | 4-6 lengan kanan 7-9 kiri | 10-12 kaki kanan 13-15 kiri | 16-18 jubah | 19 20 21 ruas punggung di antara 0 1 2 dan leher (dibagi waktu memuat, lihat lentur di js/badan.js), 22 lepas | 23 leher | 24 25 selangka | 26 27 jari 28 29 jempol | 30 31 ujung kaki | 32-35 rok kanan kiri | 36 37 ujung jari
  const INDUK = [-1, 0, 1, 23, 24, 4, 5, 25, 7, 8, 0, 10, 11, 0, 13, 14, 2, 16, 17, 2, 2, 2, 2, 2, 2, 2, 6, 9, 6, 9, 12, 15, 0, 32, 0, 34, 26, 27];
  // bahu, pinggul = jarak sendi dari tengah; dada, pinggang, lengan, kaki = tebal; tinggi = besar badan di layar; kepala = besar kepala
  const u = (bahu, dada, pinggang, lengan, kaki, pinggul, tinggi, kepala = 1.1) => ({ bahu, dada, pinggang, lengan, kaki, pinggul, tinggi, kepala }), UKURAN = {
    dp: u(.188, .94, .86, .9, .92, .092, .98), kt: u(.184, .92, .86, .88, .92, .092, 1), tb: u(.178, .88, .8, .84, .9, .09, 1.07, 1.05), kp: u(.262, 1.3, 1.22, 1.38, 1.28, .125, 1.08, 1.12), tj: u(.172, .87, .8, .83, .93, .094, .97, 1.12), sb: u(.198, .98, .9, .95, .95, .095, .99), lm: u(.184, .92, .86, .88, .92, .092, .98), gb: u(.17, .86, .88, .8, .86, .09, .93, 1.17),
    gr: u(.2, 1, .88, 1, .98, .095, .99), ng: u(.222, 1.1, .96, 1.1, 1.04, .1, 1.05, 1.08), kb: u(.184, .92, .84, .88, .94, .092, .97, 1.12), md: u(.19, .96, .94, .92, .92, .092, 1), jr: u(.194, .96, .88, .92, .93, .092, 1.03, 1.08), sk: u(.208, 1.04, .94, 1, .98, .096, 1.06, 1.08), hk: u(.186, .94, .9, .9, .92, .092, .97, 1.12), vp: u(.19, .98, .96, .96, .98, .094, .98, 1.12),
    kr: u(.186, .98, .82, .88, .9, .092, 1.0, 1.10), rz: u(.188, .95, .82, .88, .93, .092, 1.02, 1.09), ak: u(.187, .94, .82, .88, .91, .092, 1.0, 1.09), rn: u(.164, .84, .75, .76, .9, .09, .99, 1.17), os: u(.232, 1.14, .94, 1.12, 1.06, .102, 1.08, 1.1), os2: u(.232, 1.14, .94, 1.12, 1.06, .102, 1.08, 1.1) };
  const jadi = {}; function sendi(h) {
    if (jadi[h]) return jadi[h]; const S = UKURAN[h], b = S.bahu, q = S.pinggul, B = [[0, .98, 0], [0, 1.1, 0], [0, 1.28, .005], [0, 1.6, .012], [b, 1.47, 0], [b + .01, 1.19, .008], [b + .012, .935, 0], 0, 0, 0, [q, .93, 0], [q + .005, .5, -.006], [q + .01, .085, .02], 0, 0, 0, [0, 1.46, .12], [0, 1.08, .17], [0, .72, .19], [0, 1.045, 0], [0, 1.19, .003], [0, 1.385, .01], [0, 1.3, 0], [0, 1.5, .02], [.04, 1.46, .005], 0, [b + .012, .85, 0], 0, [b + .004, .9, -.032], 0, [q + .014, .03, -.09], 0, [q + .03, .97, 0], [q + .06, .66, .01], 0, 0, [b + .01, .805, 0], 0];
    for (const [k, a] of [[7, 4], [8, 5], [9, 6], [13, 10], [14, 11], [15, 12], [25, 24], [27, 26], [29, 28], [31, 30], [34, 32], [35, 33], [37, 36]]) B[k] = [-B[a][0], B[a][1], B[a][2]]; return jadi[h] = B;
  }
  return { NT, INDUK, UKURAN, sendi };
})();
if (typeof module !== 'undefined') module.exports = Rangka;
