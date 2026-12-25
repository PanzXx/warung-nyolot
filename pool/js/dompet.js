// Dompet koin dan stik. Pemain berakun: saldo ada di players/{uid}/pool (Firebase Realtime Database) dan tiap perubahan lewat
// transaksi, jadi aturan database ikut menilai. Tamu: saldo di perangkat saja (localStorage), tidak ikut pindah ke akun.
// Kalau server menolak (misalnya aturan terbaru belum diterbitkan), game tetap jalan dengan saldo perangkat.
const Dompet = (() => {
  const LOKAL = 'pool-dompet', CACHE = 'pool-dompet-akun', AWAL = 500, STAT = ['main', 'menang', 'kalah', 'masuk', 'bank', 'foul', 'online', 'bot'], MULUK = 99999999;
  const subs = [], mod = { semua: false, koin: false, gratis: false, punya: {}, pakai: '' }; // mod = pilihan pemilik, hanya di perangkat ini dan hilang saat dimuat ulang
  let data = null, live = null, path = '', ditolak = false, tidur = 0;
  const pemula = () => ({ koin: AWAL, kulit: { [Skin.START]: true }, pakai: Skin.START, stat: {}, last: null });
  function norm(d) {
    d = d && typeof d === 'object' ? d : pemula(); const o = { koin: Math.max(0, +d.koin || 0), kulit: { [Skin.START]: true, ...(d.kulit || {}) }, pakai: d.pakai, stat: {}, last: d.last || null };
    for (const k of STAT) o.stat[k] = Math.max(0, +(d.stat && d.stat[k]) || 0); if (!Skin.BY[o.pakai] || !o.kulit[o.pakai]) o.pakai = Skin.START; return o;
  }
  const baca = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } };
  data = norm(baca(LOKAL));
  // Yang dilihat pemain: saldo asli ditambah pilihan pemilik
  function get() { if (!mod.semua && !mod.koin && !mod.pakai && !Object.keys(mod.punya).length) return data; const kulit = { ...data.kulit, ...mod.punya }; if (mod.semua) for (const s of Skin.DAFTAR) kulit[s.id] = true; return { ...data, koin: mod.koin ? MULUK : data.koin, kulit, pakai: mod.pakai && kulit[mod.pakai] ? mod.pakai : data.pakai }; }
  const simpan = () => { if (live) tulis(CACHE, { uid: live.uid, data }); else tulis(LOKAL, data); }, kabar = () => { const d = get(); for (const f of subs) f(d); };

  // Sambungan database dijatah 100 untuk seluruh situs, jadi diputus lagi setelah 20 detik kalau tidak sedang main online
  function bangun() { if (!live) return; clearTimeout(tidur); try { live.D.goOnline(live.db); } catch { /* sudah tersambung */ } tidur = setTimeout(() => { if (live && !(typeof Net !== 'undefined' && Net.aktif)) live.D.goOffline(live.db); }, 20000); }
  // Dipanggil setelah masuk akun. l = { D, db, uid } dari Akun.live()
  function masuk(l) {
    live = l; path = `players/${l.uid}/pool`; const c = baca(CACHE); data = norm(c && c.uid === l.uid ? c.data : null); kabar(); bangun(); const ref = l.D.ref(l.db, path); let lepas = null, bikin = false;
    // Server menolak: berhenti mendengarkan dan pakai dompet perangkat sampai halaman dimuat ulang
    const tolak = () => { if (live !== l) return; live = null; ditolak = true; if (lepas) lepas(); if (!(typeof Net !== 'undefined' && Net.aktif)) l.D.goOffline(l.db); data = norm(baca(LOKAL)); kabar(); };
    // Dompet baru dibuat SEKALI. Aturan lama mengizinkan membaca tapi menolak menulis; kalau dicoba terus, kabar "kosong" datang lagi tanpa henti
    lepas = l.D.onValue(ref, s => { const v = s.val(); if (v) { data = norm(v); simpan(); kabar(); } else if (!bikin) { bikin = true; l.D.runTransaction(ref, cur => cur || norm(null), { applyLocally: false }).catch(tolak); } }, tolak);
  }
  // Satu perubahan. fn(salinan, stempel waktu) mengembalikan data baru, atau undefined untuk membatalkan. Hasil: Promise<boolean>
  function ubah(fn) {
    if (!live) { const nx = fn(norm(JSON.parse(JSON.stringify(data))), Date.now()); if (!nx) return Promise.resolve(false); data = norm(nx); simpan(); kabar(); return Promise.resolve(true); }
    bangun(); const l = live, telat = new Promise(r => setTimeout(r, 9000, false));
    return Promise.race([telat, l.D.runTransaction(l.D.ref(l.db, path), cur => fn(norm(cur), l.D.serverTimestamp()) || undefined).then(r => !!r.committed, () => false)]);
  }
  const tambah = (c, stat) => { for (const k in stat) c.stat[k] = (c.stat[k] || 0) + stat[k]; return c; };
  // Hadiah pertandingan. Dibatasi aturan: satu klaim tiap 20 detik, paling banyak 1000
  function klaim(r, alasan, stat) { r = Math.max(1, Math.min(1000, Math.round(r))); return ubah((c, st) => { c.koin += r; c.last = { r, why: alasan, at: st }; return tambah(c, stat || {}); }); }
  const catat = stat => ubah(c => tambah(c, stat));
  // Beli stik. Harga dicek ulang oleh aturan database
  async function beli(id) {
    if (!Skin.BY[id] || get().kulit[id]) return false; const bebas = mod.gratis || mod.koin, h = bebas ? 0 : Skin.harga(id);
    const ok = await ubah(c => { if (c.kulit[id] || c.koin < h) return undefined; c.koin -= h; c.kulit[id] = true; return c; }); if (!ok && bebas) { mod.punya[id] = true; kabar(); return true; } return ok;
  }
  async function pakai(id) { if (!get().kulit[id]) return false; if (!data.kulit[id]) { mod.pakai = id; kabar(); return true; } mod.pakai = ''; return ubah(c => c.kulit[id] ? (c.pakai = id, c) : undefined); }
  // Pilihan pemilik. Langsung berlaku di perangkat ini; 'semua' juga dicoba disimpan ke akun (aturan hanya mengizinkan admin)
  function atur(k, v) { mod[k] = v; if (!v && k === 'semua') mod.pakai = ''; kabar(); if (k === 'semua' && v && live) ubah(c => { for (const s of Skin.DAFTAR) c.kulit[s.id] = true; return c; }); }
  return { masuk, get, on: f => { subs.push(f); f(get()); }, klaim, catat, beli, pakai, atur, bangun, mod, STAT, get online() { return !!live; }, get ditolak() { return ditolak; } };
})();
if (typeof module !== 'undefined') module.exports = Dompet;
