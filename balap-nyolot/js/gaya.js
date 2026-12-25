// Garasi: badan, cat, api, dan hiasan. Hanya mengubah rupa, tidak pernah mengubah laju. Terbuka lewat catatan (save.stat), jadi ikut akun tanpa simpanan tambahan.
const Gaya = (() => {
  const NAMA = { badan: 'Badan', cat: 'Cat', api: 'Api', hias: 'Hiasan' }, POLOS = { badan: 'capung', cat: 'batik', api: 'biru', hias: 'kosong' };
  const SYARAT = { main: n => `Main ${n} kali`, menang: n => `Menang ${n} kali`, serempet: n => `Nyerempet ${n} kali`, salip: n => `Nyalip ${n} kali`, hancur: n => `Meledak ${n} kali`, sadis: n => `Menang lawan Kesetanan ${n} kali`, emak: n => `Ditabrak emak ${n} kali`, km: n => `Tempuh ${n} km` };
  const D = {
    badan: [{ id: 'capung', nama: 'Capung' }, { id: 'lele', nama: 'Lele Terbang', syarat: ['main', 3] }, { id: 'bakso', nama: 'Gerobak Bakso', syarat: ['menang', 4] }],
    cat: [{ id: 'batik', nama: 'Merah Saga' }, { id: 'laut', nama: 'Laut Dalam' }, { id: 'rimba', nama: 'Rimba' }, { id: 'taksi', nama: 'Taksi', syarat: ['main', 2] }, { id: 'loreng', nama: 'Loreng Hansip', syarat: ['serempet', 40] }, { id: 'sasirangan', nama: 'Kain Ibu', syarat: ['salip', 20] }, { id: 'malam', nama: 'Arang', syarat: ['hancur', 15] }, { id: 'sultan', nama: 'Sultan', syarat: ['menang', 15] }],
    api: [{ id: 'biru', nama: 'Kompor Gas' }, { id: 'oren', nama: 'Arang Sate' }, { id: 'hijau', nama: 'Spirtus', syarat: ['serempet', 25] }, { id: 'pink', nama: 'Neon Salon', syarat: ['menang', 3] }, { id: 'emas', nama: 'Emas Cair', syarat: ['sadis', 2] }],
    hias: [{ id: 'kosong', nama: 'Polos' }, { id: 'bendera', nama: 'Bendera', syarat: ['main', 1] }, { id: 'payung', nama: 'Payung', syarat: ['km', 150] }, { id: 'wajan', nama: 'Wajan', syarat: ['hancur', 8] }, { id: 'ayam', nama: 'Ayam', syarat: ['emak', 3] }],
  };
  const cari = (k, id) => D[k].find(d => d.id === id) || D[k][0], terbuka = (d, s) => !d.syarat || (s[d.syarat[0]] | 0) >= d.syarat[1], sah = g => { const o = {}; for (const k in D) o[k] = cari(k, g && g[k]).id; return o; };
  const syarat = (d, s) => d.syarat ? `${SYARAT[d.syarat[0]](d.syarat[1])} (${Math.min(d.syarat[1], s[d.syarat[0]] | 0)}/${d.syarat[1]})` : '', dekat = s => { const A = Object.entries(D).flatMap(([k, v]) => v.filter(d => !terbuka(d, s)).map(d => ({ d, n: (s[d.syarat[0]] | 0) / d.syarat[1] }))).sort((a, b) => b.n - a.n); return A[0] ? `${A[0].d.nama}: ${syarat(A[0].d, s)}` : ''; }, semua = s => Object.values(D).flat().filter(d => terbuka(d, s)).map(d => d.nama);
  return { NAMA, POLOS, D, cari, terbuka, sah, syarat, dekat, semua, total: Object.values(D).flat().length };
})();
