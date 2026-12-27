// Sambungan langsung HP ke HP (WebRTC lewat PeerJS). Ada dua jalur:
//   pesan = pasti sampai dan urut: kenalan, siap, mulai, keluar
//   gerak = paket tombol dari gulung.js tiap langkah, yang hilang tidak diminta ulang karena paket berikutnya membawa tombol yang sama lagi
// Kalau kedua jaringan tidak bisa saling tembus, memang tidak tersambung (tidak ada relay).
// Kalau isi paket, jurus.js, atau tarung.js berubah, NAIKKAN angka di PREFIX: dua versi simulasi yang berbeda tidak boleh bertemu.
const Net = (() => {
  const PREFIX = 'stickman-nyolot-v4-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ES = typeof Relay === 'undefined' ? { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } : Relay.ES;
  let peer = null, conn = null, jalur = null, timer = 0, beat = 0, still = 0, prev = 0, friend = '', redial = null, C = null, rtt = 0, selang = 0;
  const uji = { jeda: 0, goyang: 0, hilang: 0 }, bolehUji = ['localhost', '127.0.0.1'].includes(location.hostname); // delay buatan, hanya untuk pengetesan di laptop
  const kini = () => performance.now(), kodeBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''), rapikan = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  function lepas() { giliran++; clearTimeout(timer); clearInterval(beat); beat = 0; const p = peer; peer = null; conn = null; jalur = null; redial = null; friend = ''; still = 0; C = null; rtt = 0; return p; }
  function close() { const p = lepas(); if (p) p.destroy(); }
  // Pamit: pesannya sempat terkirim dulu, baru sambungannya ditutup
  function pamit(m) { send(m); const p = lepas(); if (p) setTimeout(() => p.destroy(), 300); }
  const SEBAB = {
    'peer-unavailable': 'Room tidak ditemukan. Cek kodenya, dan pastikan temanmu masih membuka halaman room.',
    'network': 'Tidak bisa menghubungi server room. Cek internetmu lalu coba lagi.',
    'server-error': 'Server room sedang bermasalah. Coba lagi sebentar.',
    'browser-incompatible': 'Browser ini tidak mendukung main online. Coba Chrome terbaru.'
  }, jelaskan = t => SEBAB[t] || 'Koneksi gagal. Coba lagi, atau ganti jaringan (misalnya dari WiFi ke data seluler).';

  const nantikan = f => { if (!bolehUji || !(uji.jeda || uji.hilang)) f(); else setTimeout(f, uji.jeda + Math.random() * uji.goyang); };
  function cepat(b) { const j = jalur; if (!j || j.readyState !== 'open') return false; if (bolehUji && Math.random() < uji.hilang || j.bufferedAmount > 4096) return true; nantikan(() => { try { if (j.readyState === 'open') j.send(b); } catch { /* sedang putus */ } }); return true; }
  function gerak(b) { if (!cepat(b) && selang++ % 2 === 0) send({ t: 'gerak', b: [...new Uint8Array(b)] }); }
  function ping() { const d = new DataView(new ArrayBuffer(9)); d.setUint8(0, 2); d.setFloat64(1, kini()); if (!cepat(d.buffer)) send({ t: 'ping', a: kini() }); }
  function pong(a) { const r = kini() - a; if (r >= 0 && r < 5000) rtt = rtt ? rtt + (r - rtt) * .2 : r; }
  function terima(b) { still = 0; if (!b.byteLength) return; const j = new Uint8Array(b, 0, 1)[0]; if (j === 1) { if (C && C.onGerak) C.onGerak(b); } else if (j === 2 && b.byteLength === 9) { const d = b.slice(0); new DataView(d).setUint8(0, 3); cepat(d); } else if (j === 3 && b.byteLength === 9) pong(new DataView(b).getFloat64(1)); }
  function jalurCepat(c) { const pc = c.peerConnection; if (!pc || !pc.createDataChannel) return; try { const d = pc.createDataChannel('gerak', { negotiated: true, id: 40, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (conn === c && e.data instanceof ArrayBuffer) terima(e.data); }; d.onclose = () => { if (jalur === d) jalur = null; }; jalur = d; } catch { jalur = null; } }

  function wire(c, cb) {
    const old = conn; conn = c; C = cb; still = 0; if (old && old !== c) old.close(); jalurCepat(c);
    c.on('data', m => { if (conn !== c) return; still = 0; if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'ping') send({ t: 'pong', a: m.a }); else if (m.t === 'pong') pong(+m.a); else if (m.t === 'gerak') { if (Array.isArray(m.b) && m.b.length < 300) terima(new Uint8Array(m.b).buffer); } else cb.onMsg(m); });
    c.on('close', () => { if (conn === c) { conn = null; jalur = null; if (redial) redial(800); } });
    // Hening dihitung hanya saat halaman ini benar-benar berjalan, jadi HP yang baru dibuka kuncinya tidak langsung menuduh temannya putus
    clearInterval(beat); prev = Date.now(); ping(); beat = setInterval(() => { const now = Date.now(); still += Math.min(.5, (now - prev) / 1000); prev = now; ping(); if (still > 6 && redial && conn) { const d = conn; conn = null; jalur = null; d.close(); redial(0); } }, 250);
    cb.onConnect();
  }
  // Dimuat hanya waktu mau main online, supaya lawan bot tidak ikut menunggu
  let minta = null, giliran = 0; const muatPeer = () => typeof Peer !== 'undefined' ? Promise.resolve() : minta ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => { minta = null; s.remove(); no(); }; document.head.append(s); });
  async function open(id, cb, ready) {
    close(); const g = giliran; try { await muatPeer(); } catch { if (g === giliran) cb.onError('Komponen online gagal dimuat. Cek internetmu lalu coba lagi.'); return; } if (g !== giliran) return;
    const p = peer = id ? new Peer(id, { config: ES }) : new Peer({ config: ES }); let opened = false;
    p.on('open', () => { if (peer === p && !opened) { opened = true; ready(p); } });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && cb.onTaken) { cb.onTaken(); return; } if (e.type === 'peer-unavailable' && cb.onMissing && cb.onMissing()) return; if (beat) return; /* sudah pernah tersambung: urusan menyambung ulang ada di redial */ cb.onError(jelaskan(e.type)); });
  }
  function host(cb) {
    const code = kodeBaru(); open(PREFIX + code, { ...cb, onTaken: () => host(cb) }, p => {
      cb.onReady(code); p.on('connection', c => c.on('open', () => { if (peer !== p) return; const id = String((c.metadata || {}).id || '-'); if (friend && friend !== id) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; } friend = id; wire(c, cb); }));
    });
  }
  function join(code, id, cb) {
    let tries = 0, p = null; // pembuat room mungkin sedang di WhatsApp mengirim link, jadi coba beberapa kali dulu
    const dial = () => {
      if (!p || peer !== p || conn) return; if (p.disconnected && !p.destroyed) p.reconnect(); const c = p.disconnected ? null : p.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { id } }); clearTimeout(timer);
      timer = setTimeout(() => { if (peer !== p || conn) return; if (beat) dial(); else cb.onError('HP kalian tidak bisa tersambung langsung. Coba salah satu ganti jaringan (WiFi / data seluler), atau pakai hotspot yang sama.'); }, beat ? 4000 : 20000);
      if (c) c.on('open', () => { if (peer === p && !conn) { clearTimeout(timer); wire(c, cb); } else if (conn !== c) c.close(); });
    };
    const onMissing = () => { if (beat) return true; if (++tries >= 10) return false; cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true; };
    open(null, { ...cb, onMissing }, q => { p = q; redial = ms => { clearTimeout(timer); timer = setTimeout(dial, ms); }; dial(); });
  }
  // Temannya pamit dari room: kursinya dibuka lagi untuk siapa saja yang punya kodenya
  function kosongkan() { const c = conn; clearInterval(beat); beat = 0; conn = null; jalur = null; friend = ''; rtt = 0; if (c) c.close(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  function send(m) { const c = conn; if (c && c.open) { nantikan(() => { if (c.open) c.send(m); }); return true; } return false; }
  return { host, join, send, gerak, close, pamit, kosongkan, rapikan, uji, get live() { return !!(conn && conn.open); }, get ping() { return rtt; }, get cepat() { return !!(jalur && jalur.readyState === 'open'); }, putus() { if (conn) conn.close(); } };
})();
