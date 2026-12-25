// Koneksi langsung antar pemain (WebRTC) lewat PeerJS. Server publik PeerJS hanya mempertemukan kedua browser.
const Net = (() => {
  const PREFIX = 'tembus-tembok-v6-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let peer = null, conn = null, timer = 0, lastMsg = 0, ping = 0;

  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join('');
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

  function close() {
    clearTimeout(timer); clearInterval(ping);
    const p = peer; peer = null; conn = null;
    if (p) p.destroy();
  }
  function explain(type) {
    return ({
      'peer-unavailable': 'Room tidak ditemukan. Cek ID-nya, dan pastikan temanmu masih membuka halaman room.',
      'network': 'Tidak bisa menghubungi server room. Cek internetmu lalu coba lagi.',
      'server-error': 'Server room sedang bermasalah. Coba lagi sebentar.',
      'browser-incompatible': 'Browser ini tidak mendukung main online. Coba Chrome terbaru.',
    })[type] || 'Koneksi gagal. Coba lagi, atau ganti jaringan (misalnya dari WiFi ke data seluler).';
  }
  function wire(c, cb) {
    conn = c; lastMsg = performance.now();
    c.on('data', m => {
      if (conn !== c) return;
      lastMsg = performance.now();
      if (m && typeof m === 'object' && typeof m.t === 'string' && m.t !== 'ping') cb.onMsg(m);
    });
    c.on('close', () => { if (conn === c) cb.onClose(); });
    clearInterval(ping);
    ping = setInterval(() => send({ t: 'ping' }), 2000);
    cb.onConnect();
  }
  function open(id, cb, ready) {
    close();
    if (typeof Peer === 'undefined') { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; }
    const p = peer = id ? new Peer(id) : new Peer();
    let opened = false;
    p.on('open', () => { if (peer === p && !opened) { opened = true; ready(p); } });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => {
      if (peer !== p) return;
      if (e.type === 'unavailable-id' && cb.onTaken) { cb.onTaken(); return; }
      if (e.type === 'peer-unavailable' && cb.onMissing && cb.onMissing()) return;
      if (conn && conn.open) return; // pertandingan tidak perlu server room lagi
      cb.onError(explain(e.type));
    });
  }
  function host(cb) {
    const code = newCode();
    open(PREFIX + code, { ...cb, onTaken: () => host(cb) }, p => {
      cb.onReady(code);
      p.on('connection', c => {
        c.on('open', () => {
          if (conn) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
          wire(c, cb);
        });
      });
    });
  }
  function join(code, cb) {
    // Pembuat room mungkin sedang di WhatsApp mengirim link, jadi coba beberapa kali dulu
    let tries = 0, p = null;
    const dial = () => {
      if (!p || peer !== p || conn) return;
      const c = p.connect(PREFIX + code, { reliable: true });
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (peer === p && !conn) cb.onError('Tidak bisa tersambung langsung ke temanmu. Coba salah satu ganti jaringan (WiFi / data seluler).');
      }, 20000);
      if (c) c.on('open', () => { clearTimeout(timer); if (peer === p && !conn) wire(c, cb); });
    };
    const onMissing = () => {
      if (++tries >= 10) return false;
      cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true;
    };
    open(null, { ...cb, onMissing }, q => { p = q; dial(); });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect();
  });
  function send(m) { if (conn && conn.open) conn.send(m); }
  return { host, join, send, close, cleanCode, silence: () => conn ? (performance.now() - lastMsg) / 1000 : 0 };
})();
