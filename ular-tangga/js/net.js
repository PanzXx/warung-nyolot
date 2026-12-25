// Koneksi langsung antar pemain (WebRTC) lewat PeerJS. Server publik PeerJS hanya mempertemukan kedua browser.
// Net = sisi tamu (satu sambungan ke pembuat room). Hub di bawah = sisi pembuat room (satu sambungan ke tiap tamu, semua pesan lewat dia).
// Kalau putus di tengah pertandingan, tamu menelepon ulang dan menu.js menyamakan catatan lewat pesan 'sync'.
const Net = (() => {
  const PREFIX = 'ular-nyolot-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let peer = null, conn = null, timer = 0, beat = 0, still = 0, prev = 0, friend = '', redial = null;
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join('');
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

  function close() { clearTimeout(timer); clearInterval(beat); beat = 0; const p = peer; peer = null; conn = null; redial = null; friend = ''; still = 0; if (p) p.destroy(); }
  function explain(type) {
    return ({
      'peer-unavailable': 'Room tidak ditemukan. Cek ID-nya, dan pastikan temanmu masih membuka halaman room.',
      'network': 'Tidak bisa menghubungi server room. Cek internetmu lalu coba lagi.',
      'server-error': 'Server room sedang bermasalah. Coba lagi sebentar.',
      'browser-incompatible': 'Browser ini tidak mendukung main online. Coba Chrome terbaru.',
    })[type] || 'Koneksi gagal. Coba lagi, atau ganti jaringan (misalnya dari WiFi ke data seluler).';
  }
  function wire(c, cb) {
    const old = conn; conn = c; still = 0; if (old && old !== c) old.close();
    c.on('data', m => { if (conn !== c) return; still = 0; if (m && typeof m === 'object' && typeof m.t === 'string' && m.t !== 'ping') cb.onMsg(m); });
    c.on('close', () => { if (conn === c) { conn = null; if (redial) redial(1500); } });
    // Hening dihitung hanya saat halaman ini benar-benar berjalan, jadi HP yang baru dibuka kuncinya tidak langsung menuduh temannya putus
    clearInterval(beat); prev = Date.now();
    beat = setInterval(() => { const now = Date.now(); still += Math.min(1.5, (now - prev) / 1000); prev = now; send({ t: 'ping' }); if (still > 8 && redial && conn) { const d = conn; conn = null; d.close(); redial(0); } }, 1000);
    cb.onConnect();
  }
  function open(id, cb, ready) {
    close();
    if (typeof Peer === 'undefined') { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; }
    const p = peer = id ? new Peer(id) : new Peer(); let opened = false;
    p.on('open', () => { if (peer === p && !opened) { opened = true; ready(p); } });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => {
      if (peer !== p) return;
      if (e.type === 'unavailable-id' && cb.onTaken) { cb.onTaken(); return; }
      if (e.type === 'peer-unavailable' && cb.onMissing && cb.onMissing()) return;
      if (beat) return; // sudah pernah tersambung: urusan menyambung ulang ada di redial
      cb.onError(explain(e.type));
    });
  }
  function join(code, id, cb) {
    // Pembuat room mungkin sedang di WhatsApp mengirim link, jadi coba beberapa kali dulu
    let tries = 0, p = null;
    const dial = () => {
      if (!p || peer !== p || conn) return;
      if (p.disconnected && !p.destroyed) p.reconnect();
      const c = p.disconnected ? null : p.connect(PREFIX + code, { reliable: true, metadata: { id } }); clearTimeout(timer);
      timer = setTimeout(() => { if (peer !== p || conn) return; if (beat) dial(); else cb.onError('Tidak bisa tersambung langsung ke temanmu. Coba salah satu ganti jaringan (WiFi / data seluler).'); }, beat ? 5000 : 20000);
      if (c) c.on('open', () => { if (peer === p && !conn) { clearTimeout(timer); wire(c, cb); } else if (conn !== c) c.close(); });
    };
    const onMissing = () => { if (beat) return true; if (++tries >= 10) return false; cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true; };
    open(null, { ...cb, onMissing }, q => { p = q; redial = ms => { clearTimeout(timer); timer = setTimeout(dial, ms); }; dial(); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  function send(m) { if (conn && conn.open) { conn.send(m); return true; } return false; }
  return { PREFIX, newCode, explain, join, send, close, cleanCode, quiet: () => still, get live() { return !!(conn && conn.open); }, drop() { if (conn) conn.close(); } };
})();

const Hub = (() => {
  let peer = null, line = new Map(), beat = 0, prev = 0; // line: id tamu -> {c, still}
  function close() { clearInterval(beat); const p = peer; peer = null; line = new Map(); if (p) p.destroy(); }
  // cb: onReady(kode), onError(teks), allow(id), onJoin(id), onMsg(id, pesan)
  function host(cb) {
    close(); if (typeof Peer === 'undefined') { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; }
    const code = Net.newCode(), p = peer = new Peer(Net.PREFIX + code); let up = false;
    p.on('open', () => { if (peer === p && !up) { up = true; cb.onReady(code); } });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id') { host(cb); return; } if (!up) cb.onError(Net.explain(e.type)); });
    p.on('connection', c => c.on('open', () => {
      if (peer !== p) return; const id = String((c.metadata || {}).id || ''); if (!/^[a-z0-9]{8,16}$/.test(id) || !cb.allow(id)) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      const old = line.get(id), me = { c, still: 0 }; line.set(id, me); if (old && old.c) old.c.close();
      c.on('data', m => { if (line.get(id) !== me) return; me.still = 0; if (m && typeof m === 'object' && typeof m.t === 'string' && m.t !== 'ping') cb.onMsg(id, m); }); c.on('close', () => { if (line.get(id) === me) me.c = null; }); cb.onJoin(id);
    }));
    prev = Date.now(); beat = setInterval(() => { const now = Date.now(), d = Math.min(1.5, (now - prev) / 1000); prev = now; for (const v of line.values()) { v.still += d; if (v.c && v.still > 8) { const c = v.c; v.c = null; c.close(); } } all({ t: 'ping' }); }, 1000);
  }
  const live = id => { const v = line.get(id); return !!(v && v.c && v.c.open); };
  function to(id, m) { if (live(id)) line.get(id).c.send(m); }
  function all(m, skip) { for (const id of line.keys()) if (id !== skip) to(id, m); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  return { host, to, all, close, live, kick(id) { const v = line.get(id); line.delete(id); if (v && v.c) setTimeout(() => v.c.close(), 300); }, quiet: id => line.has(id) ? line.get(id).still : 0, drop(id) { const v = line.get(id); if (v && v.c) v.c.close(); } };
})();
