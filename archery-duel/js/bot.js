// Bot. Pada gilirannya ia memilih sudut dan tarikan, lalu main.js menarik busurnya pelan-pelan seperti orang.
// Bot memakai sudut pandangnya sendiri: dirinya di kiri, musuhnya di kanan.
const Bot = (() => {
  // err = goyang bidikan (derajat), wind = seberapa paham angin, learn = sisa kesalahan tiap meleset dari tempat yang sama (makin kecil makin cepat belajar), head = seberapa sering mengincar kepala
  const LEVELS = {
    easy: { name: 'Udin Rabun', face: 'bapak', label: 'Mudah', note: 'Minus delapan, lupa kacamata', err: 9.5, wind: .2, learn: .85, head: .1 },
    normal: { name: 'Bang Jago', face: 'jelajah', label: 'Normal', note: 'Omongannya tinggi, panahnya rendah', err: 6.3, wind: .6, learn: .7, head: .2 },
    hard: { name: 'Robin Hutan', face: 'ninja', label: 'Sulit', note: 'Saudara jauhnya Robin Hood', err: 3.6, wind: .85, learn: .6, head: .35 },
    hell: { name: 'Arjuna KW', face: 'pocong', label: 'Neraka', note: 'Katanya KW, tapi kok kena terus', err: 1.8, wind: 1, learn: .5, head: .55 },
  };
  const R = Rules, U = (a, b) => a + Math.random() * (b - a), N = () => (Math.random() + Math.random() + Math.random() - 1.5) / .5, to = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
  // x = tempat bot, foe = tempat musuh menurut bot, ax = angin menurut bot, miss = berapa kali meleset sejak musuhnya terakhir pindah. Hasil: { a, p, think (lama mikir), hold (lama menahan) }
  function plan(level, { x, foe, ax, miss, map }) {
    const L = LEVELS[level], y = Math.random() < L.head ? 1.85 : U(.25, 1.4), w = ax * L.wind, aim = (p, lob) => { const a = R.solve(R.grip(x, 45), { x: foe, y }, p, w, lob); return a == null ? null : R.solve(R.grip(x, a), { x: foe, y }, p, w, lob) ?? a; };
    let p = .4; while (p < 1 && aim(p) == null) p += .02; p = Math.min(1, p + U(.01, .1)); let a = aim(p); const blocked = () => a == null || R.fly(R.arrow(0, x, a, p, w, 0), null, map).kind === 'wall'; if (blocked() || Math.random() < .35) a = aim(p, true); while (blocked() && p < 1) { p = Math.min(1, p + .04); a = aim(p, true); } // tarikan secukupnya, dan melambung kalau terhalang
    return { a: to(R.clamp((a ?? 45) + N() * L.err * L.learn ** miss, ...R.LIMIT), 2), p: to(R.clamp(p * (1 + N() * L.err * .013 * L.learn ** miss), .3, 1), 3), think: U(500, 1500), hold: U(150, 700) };
  }
  return { LEVELS, plan };
})();
if (typeof module !== 'undefined') module.exports = Bot;
