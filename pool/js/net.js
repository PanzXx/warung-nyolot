// Duel online lewat room di Firebase Realtime Database: pool/{KODE}. Pemain yang menembak mengirim tembakannya (arah, tenaga,
// putaran) dan keadaan meja sesudahnya. Lawan memutar ulang tembakan yang sama, lalu memakai keadaan dari pengirim.
// Aturan database hanya menerima tulisan dari pemain yang sedang gilirannya. Yang boleh ditulis tamu: guest, gn, skin, sh, turn,
// status, win, p, dan say. Kunci n dan at hanya milik tuan rumah; kalau tamu ikut menulisnya, seluruh tembakannya ditolak.
const Net = (() => {
  const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let L = null, kode = '', aku = '', lawan = '', hostUid = '', guestUid = '', mi = 0, lastN = -1, offs = [], timer = null;
  const ref = p => L.D.ref(L.db, 'pool/' + kode + (p ? '/' + p : '')), stamp = () => L.D.serverTimestamp(), bersih = o => JSON.parse(JSON.stringify(o)); // buang undefined
  async function siap() { L = L || await Akun.live(); try { L.D.goOnline(L.db); } catch { /* sudah tersambung */ } aku = Akun.uid; return L; }
  const kode5 = () => Array.from({ length: 5 }, () => HURUF[Math.floor(Math.random() * HURUF.length)]).join('');
  // Keadaan permainan dikemas supaya ringan: bola [x, y, ada], grup, giliran
  const kemas = G => ({ b: G.b.map(o => [+o.x.toFixed(3), +o.y.toFixed(3), o.on ? 1 : 0]), k0: G.kel[0] || '', k1: G.kel[1] || '', g: G.giliran, c: G.cit ? 1 : 0, m: G.menang, p: G.pertama ? 1 : 0, n: G.n });
  const buka = g => ({ b: Object.values(g.b || {}).map(o => ({ x: o[0], y: o[1], on: o[2] === 1 })), kel: [g.k0 || null, g.k1 || null], giliran: g.g, cit: g.c === 1, menang: g.m, pertama: g.p === 1, n: g.n });

  // gaya = 'stik.muka', supaya lawan melihat stik dan foto profil kita. Giliran (turn) belum ditulis di sini: aturannya
  // membandingkan dengan host yang sudah tersimpan, jadi baru sah setelah room-nya ada.
  async function buat(nama, gaya) { await siap(); kode = kode5(); hostUid = aku; guestUid = lawan = ''; mi = 0; lastN = -1; try { await L.D.set(ref(''), { host: aku, hn: nama, status: 'nunggu', n: 0, skin: gaya, at: stamp() }); } catch (e) { kode = ''; throw e; } hadir(); return kode; }
  async function gabung(k, nama, gaya) {
    await siap(); kode = k.toUpperCase().replace(/[^A-Z0-9]/g, ''); const gagal = t => { kode = ''; throw Object.assign(new Error(t), { ramah: true }); }; if (kode.length !== 5) gagal('Kode room ada 5 huruf.');
    let room; try { room = (await L.D.get(ref(''))).val(); } catch (e) { kode = ''; throw e; } if (!room) gagal('Room itu tidak ada. Cek kodenya lagi.'); if (room.host === aku) gagal('Itu room kamu sendiri. Kirim kodenya ke teman.'); if (room.guest && room.guest !== aku) gagal('Room itu sudah penuh.');
    try { await L.D.update(ref(''), { guest: aku, gn: nama, skin: gaya }); } catch (e) { kode = ''; throw e; } hostUid = room.host; guestUid = aku; mi = 1; lawan = hostUid; lastN = -1; hadir(); return room;
  }
  // Pasang pendengar. cb: { guest, names, skin, init, status, win, presence, say, shot }
  function pantau(cb) {
    const D = L.D, lihat = (p, f) => offs.push(D.onValue(ref(p), s => f(s.val()), () => {}));
    lihat('guest', v => { if (!mi) { guestUid = lawan = v || ''; } cb.guest(v || ''); }); lihat('hn', v => cb.names(0, v || '')); lihat('gn', v => cb.names(1, v || '')); lihat('skin', v => cb.skin(v || ''));
    lihat('init', v => { if (v) { lastN = v.g.n; cb.init(v); } }); lihat('status', v => cb.status(v)); lihat('win', v => { if (v) cb.win(v); }); lihat('p', v => cb.presence(v || {})); lihat('say', v => cb.say(v || {}));
    offs.push(D.onChildAdded(ref('sh'), s => { const n = +s.key; if (n > lastN && s.val().by !== aku) { lastN = n; cb.shot(n, s.val()); } }, () => {}));
    return () => { for (const f of offs) try { f(); } catch { /* sudah lepas */ } offs = []; };
  }
  // Tanda hadir: ping berkala, dan 'off' terisi sendiri kalau koneksinya putus
  function hadir() { const D = L.D, o = ref(`p/${aku}/off`); D.onDisconnect(o).set(stamp()).catch(() => {}); const ping = () => { D.set(ref(`p/${aku}/ping`), stamp()).catch(() => {}); D.set(o, null).catch(() => {}); }; ping(); clearInterval(timer); timer = setInterval(ping, 15000); }
  function tembak(rec, nextUid, G2) { const data = { [`sh/${G2.n}`]: bersih(rec) }; if (nextUid) data.turn = nextUid; if (G2.menang >= 0) { data.status = 'selesai'; data.win = G2.menang === mi ? aku : lawan; } lastN = Math.max(lastN, G2.n); return L.D.update(ref(''), data); }
  // Mulai atau tanding ulang (tuan rumah saja): tembakan lama dibuang dan susunan rak yang sama dikirim ke dua layar
  function mulai(G0) { return L.D.update(ref(''), { init: { g: kemas(G0), x: Date.now() }, sh: null, win: null, status: 'main', turn: G0.giliran === 0 ? hostUid : guestUid, n: 0, at: stamp() }); }
  const sapa = i => L ? L.D.set(ref(`say/${aku}`), { i, t: stamp() }).catch(() => {}) : null, menangKabur = () => L.D.update(ref(''), { status: 'selesai', win: aku });
  function keluar() {
    clearInterval(timer); for (const f of offs) try { f(); } catch { /* sudah lepas */ } offs = [];
    if (L && kode) { const D = L.D; D.onDisconnect(ref(`p/${aku}/off`)).cancel().catch(() => {}); if (hostUid === aku) D.remove(ref('')).catch(() => {}); else D.set(ref('guest'), null).catch(() => {}); } kode = ''; lastN = -1; hostUid = guestUid = lawan = ''; mi = 0;
  }
  return { buat, gabung, pantau, tembak, mulai, sapa, keluar, kemas, buka, siap, menangKabur, get kode() { return kode; }, get aku() { return aku; }, get lawan() { return lawan; }, get mi() { return mi; }, get hostUid() { return hostUid; }, get guestUid() { return guestUid; }, get aktif() { return !!kode; } };
})();
if (typeof module !== 'undefined') module.exports = Net;
