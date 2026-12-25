// Aturan Ular Tangga Nyolot, tanpa layar dan tanpa jaringan. Bisa dimuat di Node untuk simulasi.
// Semua HP menjalankan catatan langkah yang sama, jadi di sini DILARANG memakai Math.random atau waktu. Yang acak dari seed; angka dadu ikut di langkahnya.
const Aturan = (() => {
  const SISI = 8, AKHIR = SISI * SISI, MAKS_KARTU = 4, LONGGAR = 2, MUNDUR = { dorong: 5, pisang: 4, senggol: 2, kucing: 4 };
  // bobot = seberapa sering keluar. sasaran = harus memilih korban
  const KARTU = {
    tukar: { nama: 'Tukar Nasib', bobot: 2, sasaran: true, ket: 'Tukar tempat dengan korban. Enak kalau dia lagi di depan.' },
    dorong: { nama: 'Dorong', bobot: 3, sasaran: true, ket: 'Korban mundur 5 petak. Syukur-syukur jatuh ke mulut ular.' },
    curi: { nama: 'Umpetin Dadu', bobot: 3, sasaran: true, ket: 'Dadunya kamu kantongi. Korban lewat satu giliran.' },
    pisang: { nama: 'Kulit Pisang', bobot: 3, sasaran: true, ket: 'Dua kulit pisang di depan korban. Yang nginjak mundur 4 petak.' },
    pawang: { nama: 'Pawang Ular', bobot: 2, sasaran: true, ket: 'Ular terdekat pindah ke kaki korban, langsung dicaplok.' },
    dobel: { nama: 'Dadu Dobel', bobot: 3, ket: 'Lemparan ini pakai dua dadu.' },
    jimat: { nama: 'Jimat', bobot: 3, ket: 'Kebal sekali dari ular, pisang, senggolan, atau kartu teman.' }
  };
  const acak = (seed, ...k) => { let h = seed | 0; for (const v of k) { h = Math.imul(h ^ (v + 0x9e3779b9 | 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };

  // ---------- papan ----------
  // Petak 1 di kiri bawah, jalannya berkelok. Hasilnya dalam satuan petak, y ke bawah
  function letak(n) { if (n < 1) return { x: -.62, y: SISI - .5 }; const r = Math.floor((n - 1) / SISI), k = (n - 1) % SISI; return { x: (r % 2 ? SISI - 1 - k : k) + .5, y: SISI - .5 - r }; }
  const jarak = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
  const potong = (a, b, c, d) => { const s = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
  // Papan disusun dari seed: tangga dan ular tidak saling silang dan ujungnya tidak tertindih, supaya gampang dibaca
  function papan(seed) {
    for (let coba = 0; ; coba++) {
      let i = 0; const r = () => acak(seed, coba, i++, 11), garis = [], pakai = new Set([1, AKHIR]), tangga = [], ular = [];
      const pas = (a, b) => { if (a < 2 || b > AKHIR - 1 || pakai.has(a) || pakai.has(b)) return false; const A = letak(a), B = letak(b), L = Math.hypot(A.x - B.x, A.y - B.y); if (B.y > A.y - .9 || Math.abs(A.x - B.x) > 3.2 || L > 6.2) return false; return garis.every(([C, D]) => !potong(A, B, C, D) && Math.min(jarak(A, C, D), jarak(B, C, D), jarak(C, A, B), jarak(D, A, B)) > .72); };
      const taruh = (L, lo, hi, n1, n2, balik) => { for (let k = 0; k < 60; k++) { const a = lo + Math.floor(r() * (hi - lo + 1)), d = n1 + Math.floor(r() * (n2 - n1 + 1)), [x, y] = balik ? [a - d, a] : [a, a + d]; if (!pas(x, y)) continue; garis.push([letak(x), letak(y)]); pakai.add(x); pakai.add(y); L.push(balik ? [y, x] : [x, y]); return true; } return false; };
      const jadi = taruh(ular, 58, 62, 24, 38, true) && taruh(tangga, 3, 14, 22, 36) && taruh(ular, 40, 54, 12, 24, true) && taruh(tangga, 18, 34, 14, 26) && taruh(ular, 26, 38, 10, 18, true) && taruh(tangga, 36, 50, 9, 14) && taruh(ular, 17, 25, 9, 14, true) && taruh(tangga, 2, 22, 9, 18) && taruh(tangga, 24, 48, 8, 16);
      if (!jadi && coba < 400) continue; const kartu = []; for (let k = 0; k < 200 && kartu.length < 10; k++) { const n = 2 + Math.floor(r() * 60); if (!pakai.has(n) && kartu.every(m => Math.abs(m - n) > 2)) { pakai.add(n); kartu.push(n); } } return { tangga, ular, kartu };
    }
  }

  // ---------- pertandingan ----------
  function baru(seed, n) { const S = { seed, n, papan: papan(seed), pem: [], pisang: [], giliran: Math.floor(acak(seed, 3) * n), mulai: 0, sudah: false, lagi: 0, ambil: 0, langkah: 0, putaran: 0, menang: -1 }; S.mulai = S.giliran; for (let i = 0; i < n; i++) S.pem.push({ pos: 0, kartu: [], jimat: false, lewat: false, dobel: false, benjol: 0 }); for (let k = 0; k < 2; k++) for (const p of S.pem) { let c = undi(S); while (p.kartu.includes(c)) c = undi(S); p.kartu.push(c); } return S; }
  const salin = S => ({ ...S, papan: { tangga: S.papan.tangga, ular: S.papan.ular.map(u => u.slice()), kartu: S.papan.kartu }, pem: S.pem.map(p => ({ ...p, kartu: p.kartu.slice() })), pisang: S.pisang.map(q => ({ ...q })) });
  function undi(S) { const L = Object.entries(KARTU), T = L.reduce((a, [, k]) => a + k.bobot, 0); let v = acak(S.seed, S.ambil++, 7) * T; for (const [id, k] of L) if ((v -= k.bobot) < 0) return id; return 'jimat'; }
  const kebal = (S, E, q, dari) => { if (!S.pem[q].jimat) return false; S.pem[q].jimat = false; E.push({ t: 'jimat', p: q, dari }); return true; };
  const istimewa = (S, n) => S.papan.tangga.some(t => t.includes(n)) || S.papan.ular.some(u => u.includes(n));

  // Apa yang terjadi di petak tempat p berhenti. sendiri = dia sampai karena lemparannya, jadi boleh dapat kartu dan menyenggol orang
  function sampai(S, E, p, sendiri) {
    const P = S.pem[p];
    for (let k = 0; k < 8; k++) {
      const n = P.pos, i = S.pisang.findIndex(q => q.n === n && q.dari !== p); if (i >= 0) { S.pisang.splice(i, 1); E.push({ t: 'injak', p, n }); if (!kebal(S, E, p, 'pisang')) { P.pos = Math.max(1, n - MUNDUR.pisang); E.push({ t: 'geser', p, dari: n, ke: P.pos, sebab: 'pisang' }); continue; } }
      const t = S.papan.tangga.find(q => q[0] === n); if (t) { P.pos = t[1]; E.push({ t: 'tangga', p, dari: n, ke: t[1] }); continue; }
      const u = S.papan.ular.findIndex(q => q[0] === n); if (u >= 0 && !kebal(S, E, p, 'ular')) { P.pos = S.papan.ular[u][1]; P.benjol = Math.min(3, P.benjol + 1); E.push({ t: 'ular', p, u, dari: n, ke: P.pos }); continue; } break;
    }
    if (P.pos >= AKHIR) { S.menang = p; E.push({ t: 'menang', p }); return; }
    if (!sendiri) return; if (S.papan.kartu.includes(P.pos)) { if (P.kartu.length < MAKS_KARTU) { const k = undi(S); P.kartu.push(k); E.push({ t: 'dapat', p, k }); } }
    if (P.pos > 0) S.pem.forEach((Q, q) => { if (q === p || Q.pos !== P.pos || S.menang >= 0) return; E.push({ t: 'senggol', p, q }); if (kebal(S, E, q, 'senggol')) return; const d = Q.pos; Q.pos = Math.max(1, d - MUNDUR.senggol); if (Q.pos !== d) { E.push({ t: 'geser', p: q, dari: d, ke: Q.pos, sebab: 'senggol' }); sampai(S, E, q, false); } });
  }

  // Gangguan tiap habis satu putaran: sama untuk semua pemain, diundi dari seed
  function gangguan(S, E) {
    const v = acak(S.seed, S.putaran, 21); if (S.putaran < 2 || v > .3) return; const m = Math.max(...S.pem.map(p => p.pos)), depan = S.pem.findIndex(p => p.pos === m), sendirian = S.pem.filter(p => p.pos === m).length === 1, b = Math.min(...S.pem.map(p => p.pos)), buntut = S.pem.findIndex(p => p.pos === b);
    if (v < .1 && sendirian && m > 8) { E.push({ t: 'acara', a: 'kucing', p: depan }); if (!kebal(S, E, depan, 'kucing')) { S.pem[depan].pos = m - MUNDUR.kucing; E.push({ t: 'geser', p: depan, dari: m, ke: m - MUNDUR.kucing, sebab: 'kucing' }); sampai(S, E, depan, false); } }
    else if (v < .17 && sendirian && m > 8) { E.push({ t: 'acara', a: 'emak', p: depan }); if (!kebal(S, E, depan, 'emak')) S.pem[depan].lewat = true; }
    else if (v < .24) { E.push({ t: 'acara', a: 'angin', p: -1 }); S.pem.forEach((P, p) => { if (P.pos < 1 || P.pos > AKHIR - 3 || S.menang >= 0) return; const d = P.pos; P.pos += 2; E.push({ t: 'geser', p, dari: d, ke: d + 2, sebab: 'angin' }); sampai(S, E, p, false); }); }
    else if (S.pem[buntut].kartu.length < MAKS_KARTU) { const k = undi(S); E.push({ t: 'acara', a: 'ayam', p: buntut }); S.pem[buntut].kartu.push(k); E.push({ t: 'dapat', p: buntut, k }); }
  }
  function ganti(S, E) {
    S.lagi = 0; S.sudah = false; for (let k = 0; k < S.n * 2; k++) { S.giliran = (S.giliran + 1) % S.n; if (S.giliran === S.mulai) { S.putaran++; gangguan(S, E); if (S.menang >= 0) return; } const P = S.pem[S.giliran]; if (!P.lewat) break; P.lewat = false; E.push({ t: 'lewat', p: S.giliran }); }
  }

  // Langkah = { t: 'dadu', n: [angka] } atau { t: 'kartu', k, ke }. Tidak sah = null dan S tidak berubah
  function boleh(S, a) {
    if (!a || S.menang >= 0) return false; const P = S.pem[S.giliran]; if (a.t === 'dadu') return Array.isArray(a.n) && a.n.length === (P.dobel ? 2 : 1) && a.n.every(v => Number.isInteger(v) && v >= 1 && v <= 6); if (a.t !== 'kartu' || S.sudah || !Object.hasOwn(KARTU, a.k)) return false;
    if (a.k === 'dobel') return !P.dobel; if (a.k === 'jimat') return !P.jimat; const Q = S.pem[a.ke]; if (!Q || !Number.isInteger(a.ke) || a.ke === S.giliran) return false;
    return a.k === 'tukar' ? Q.pos !== P.pos : a.k === 'dorong' ? Q.pos > 1 : a.k === 'curi' ? !Q.lewat : a.k === 'pisang' ? kulit(S, a.ke).length > 0 : Q.pos >= 12 && !istimewa(S, Q.pos);
  }
  const kulit = (S, q) => [1, 2, 3, 4, 5, 6].map(d => S.pem[q].pos + d).filter(n => n > 1 && n < AKHIR && !istimewa(S, n) && !S.pisang.some(x => x.n === n)).sort((a, b) => acak(S.seed, S.langkah, a, 31) - acak(S.seed, S.langkah, b, 31)).slice(0, 2);
  function jalan(S, a) {
    if (!boleh(S, a)) return null; const E = [], p = S.giliran, P = S.pem[p]; S.langkah++;
    if (a.t === 'kartu') {
      const i = P.kartu.indexOf(a.k), q = a.ke, Q = S.pem[q]; if (i >= 0) P.kartu.splice(i, 1); S.sudah = true; E.push({ t: 'kartu', p, k: a.k, ke: q });
      if (a.k === 'dobel') P.dobel = true; else if (a.k === 'jimat') P.jimat = true; else if (a.k === 'pisang') { const L = kulit(S, q); for (const n of L) S.pisang.push({ n, dari: p }); E.push({ t: 'tebar', p, L }); }
      else if (!kebal(S, E, q, a.k)) {
        if (a.k === 'tukar') { const d = P.pos; P.pos = Q.pos; Q.pos = d; E.push({ t: 'tukar', p, q, a: P.pos, b: Q.pos }); } else if (a.k === 'curi') Q.lewat = true;
        else if (a.k === 'dorong') { const d = Q.pos; Q.pos = Math.max(1, d - MUNDUR.dorong); E.push({ t: 'geser', p: q, dari: d, ke: Q.pos, sebab: 'dorong' }); sampai(S, E, q, false); }
        else { const n = Q.pos, U = S.papan.ular; let u = 0; U.forEach((x, k) => { if (Math.abs(x[0] - n) < Math.abs(U[u][0] - n)) u = k; }); let e = U[u][1]; if (e > n - 8) { const asal = U[u]; U[u] = [0, 0]; e = Math.max(2, n - 10); while (e > 2 && istimewa(S, e)) e--; if (istimewa(S, e)) e = asal[1] < n ? asal[1] : 1; } U[u] = [n, e]; E.push({ t: 'pawang', u, n, e }); sampai(S, E, q, false); }
      }
      return E;
    }
    const j = a.n.reduce((x, y) => x + y, 0), dari = P.pos; let ke = dari + j; E.push({ t: 'dadu', p, n: a.n }); const mantul = ke > AKHIR + LONGGAR; if (mantul) ke = 2 * AKHIR - ke; ke = Math.min(ke, AKHIR); P.pos = ke; E.push({ t: 'maju', p, dari, ke, mantul }); const dobel = P.dobel; P.dobel = false; sampai(S, E, p, true); if (S.menang >= 0) return E;
    if (a.n[0] === 6 && !dobel && S.lagi < 2 && !P.lewat) { S.lagi++; S.sudah = false; E.push({ t: 'lagi', p }); } else ganti(S, E); return E;
  }
  return { SISI, AKHIR, LONGGAR, MAKS_KARTU, MUNDUR, KARTU, acak, letak, papan, baru, salin, istimewa, boleh, jalan };
})();
if (typeof module !== 'undefined') module.exports = Aturan;
