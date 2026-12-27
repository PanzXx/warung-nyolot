// Sisi pembuat room untuk 3-4 pemain: satu sambungan ke tiap tamu, semua pesan lewat sini. Tamu tetap memakai Net.join() biasa.
// ID room diawali angka jumlah pemain (3 atau 4), jadi satu kolom ID cukup untuk semua mode.
const Hub = (() => {
  let peer = null, line = new Map(), beat = 0, prev = 0; // line: id tamu -> {c, still}
  function close() { clearInterval(beat); const p = peer; peer = null; line = new Map(); if (p) p.destroy(); }
  // cb: onReady(kode), onError(teks), allow(id), onJoin(id), onMsg(id, pesan)
  function host(n, cb) {
    close(); if (typeof Peer === 'undefined' && !Lokal.mau) { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; }
    const code = n + Net.newCode().slice(1), p = peer = Lokal.peer(Net.PREFIX + code, { config: Net.ES }); let up = false;
    p.on('open', () => { if (peer === p && !up) { up = true; cb.onReady(code); } });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id') { host(n, cb); return; } if (!up) cb.onError(Net.explain(e.type)); });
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
