// Sambungan langsung HP ke HP (WebRTC lewat PeerJS). Ada dua jalur:
//   pesan = pasti sampai dan urut, untuk kejadian penting (luka, mati, chat)
//   gerak = paket kecil 60 kali per detik, yang telat atau hilang dibuang. Inilah yang membuat musuh tidak terasa telat.
// Relay PeerJS sudah tidak ada, jadi kalau kedua jaringan tidak bisa saling tembus, memang tidak tersambung.
const Net = (() => {
  const PREFIX = 'kabel-nyolot-v14-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ES = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  let peer = null, conn = null, jalur = null, timer = 0, beat = 0, still = 0, prev = 0, friend = '', redial = null, C = null;
  let rtt = 0, selisih = 0, contoh = [], pasti = false, nomor = 0; // selisih = jam lawan dikurangi jamku (ms)
  const uji = { jeda: 0, goyang: 0, hilang: 0 }, bolehUji = ['localhost', '127.0.0.1'].includes(location.hostname); // delay buatan, hanya untuk pengetesan di laptop
  const kini = () => performance.now(), newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''), cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  function close() { clearTimeout(timer); clearInterval(beat); beat = 0; const p = peer; peer = null; conn = null; jalur = null; redial = null; friend = ''; still = 0; C = null; rtt = 0; selisih = 0; contoh = []; pasti = false; if (p) p.destroy(); }
  function explain(type) {
    return ({
      'peer-unavailable': 'Room tidak ditemukan. Cek ID-nya, dan pastikan temanmu masih membuka halaman room.',
      'network': 'Tidak bisa menghubungi server room. Cek internetmu lalu coba lagi.',
      'server-error': 'Server room sedang bermasalah. Coba lagi sebentar.',
      'browser-incompatible': 'Browser ini tidak mendukung main online. Coba Chrome terbaru.',
    })[type] || 'Koneksi gagal. Coba lagi, atau ganti jaringan (misalnya dari WiFi ke data seluler).';
  }

  // ---------- paket gerak ----------
  // [jenis u8][ack u8][urut u16][jam u32][x y vx vy i16][gx gy i8][hadap i16][hp u16][bendera u8][sambung u8][nyawa u8][jumlah kabel u8][sisa jarak terbang u16] + 8 bait tiap kabel. Jumlah kabelnya tanpa batas, yang dikirim MUAT terbaru.
  // Letak dikali 4, jadi arena paling lebar 8191. Nomor benda kabel u8: 255 = tidak kena, 254 = pagar, 253 = angkot, jadi benda paling banyak 252
  const MUAT = 16, buf = new DataView(new ArrayBuffer(28 + MUAT * 8)), i16 = (v, s) => Math.max(-32767, Math.min(32767, Math.round(v * s)));
  function bungkus(h, g, t, ack, nyawa) {
    const d = buf; d.setUint8(0, 1); d.setUint8(1, ack & 255); d.setUint16(2, nomor = nomor + 1 & 65535); d.setUint32(4, Math.max(0, Math.round(t * 1000))); d.setInt16(8, i16(h.x, 4)); d.setInt16(10, i16(h.y, 4)); d.setInt16(12, i16(h.vx, 10)); d.setInt16(14, i16(h.vy, 10)); d.setInt8(16, Math.round(g.x * 100)); d.setInt8(17, Math.round(g.y * 100)); d.setInt16(18, i16(Math.atan2(Math.sin(h.hadap), Math.cos(h.hadap)), 10000)); d.setUint16(20, Math.max(0, Math.round(h.hp)));
    d.setUint8(22, (h.mati ? 1 : 0) | (h.kebal > 0 ? 2 : 0) | (h.ulti ? 4 : 0) | (h.lurus > 0 ? 8 : 0)); d.setUint8(23, h.sambung & 255); d.setUint8(24, nyawa & 255); const K = h.kabel.slice(-MUAT); d.setUint8(25, K.length); d.setUint16(26, Math.min(65535, Math.ceil(h.sisa * 4))); let o = 28; for (const k of K) { d.setUint8(o, k.n & 255); d.setUint8(o + 1, k.b === null ? 255 : k.b < 0 ? 255 + k.b : k.b); d.setInt16(o + 2, i16(k.x, 4)); d.setInt16(o + 4, i16(k.y, 4)); d.setUint8(o + 6, (k.kait ? 1 : 0) | (k.kendur ? 2 : 0) | (k.tarik ? 4 : 0) | (k.hitung === false ? 8 : 0)); d.setUint8(o + 7, Math.min(255, Math.round((k.kait ? k.u - k.mulai : k.u) * 60))); o += 8; } return d.buffer.slice(0, o);
  }
  function buka(b) { const d = new DataView(b); if (b.byteLength < 28) return null; const k = [], n = Math.min(MUAT, d.getUint8(25)); for (let i = 0, o = 28; i < n && o + 8 <= b.byteLength; i++, o += 8) { const z = d.getUint8(o + 1), f = d.getUint8(o + 6), kait = !!(f & 1), u = d.getUint8(o + 7) / 60; k.push({ n: d.getUint8(o), b: z === 255 ? null : z > 252 ? z - 255 : z, x: d.getInt16(o + 2) / 4, y: d.getInt16(o + 4) / 4, kait, kendur: !!(f & 2), tarik: !!(f & 4), hitung: !(f & 8), u, mulai: 0, d: 0, dx: 0 }); } const f = d.getUint8(22); return { ack: d.getUint8(1), urut: d.getUint16(2), t: d.getUint32(4) / 1000, x: d.getInt16(8) / 4, y: d.getInt16(10) / 4, vx: d.getInt16(12) / 10, vy: d.getInt16(14) / 10, g: { x: d.getInt8(16) / 100, y: d.getInt8(17) / 100 }, hadap: d.getInt16(18) / 10000, hp: d.getUint16(20), mati: f & 1, kebal: !!(f & 2), ulti: !!(f & 4), lurus: !!(f & 8), sisa: d.getUint16(26) / 4, sambung: d.getUint8(23), nyawa: d.getUint8(24), kabel: k }; }
  const nantikan = f => { if (!bolehUji || !(uji.jeda || uji.hilang)) return f(); setTimeout(f, uji.jeda + Math.random() * uji.goyang); };
  function kirimGerak(b) { if (jalur && jalur.readyState === 'open') { if (bolehUji && Math.random() < uji.hilang) return true; if (jalur.bufferedAmount > 4096) return false; nantikan(() => { try { jalur && jalur.readyState === 'open' && jalur.send(b); } catch { /* sedang putus */ } }); return true; } return false; }
  // Mengukur bolak-balik dan selisih jam. Contoh tercepat yang dipakai, karena itu yang paling tidak terganggu antrean
  function ping() { const d = new DataView(new ArrayBuffer(9)); d.setUint8(0, 2); d.setFloat64(1, kini()); if (!kirimGerak(d.buffer)) send({ t: 'ping', a: kini() }); }
  function pong(a, b) { const r = kini() - a; if (!(r >= 0 && r < 5000)) return; rtt = rtt ? rtt + (r - rtt) * .25 : r; contoh.push([r, b + r / 2 - kini()]); if (contoh.length > 24) contoh.shift(); const m = contoh.reduce((p, q) => q[0] < p[0] ? q : p); selisih = pasti ? selisih + (m[1] - selisih) * .2 : m[1]; if (contoh.length > 3) pasti = true; }
  function terima(b) { still = 0; const j = new Uint8Array(b, 0, 1)[0]; if (j === 1) { const s = buka(b); if (s && C && C.onGerak) C.onGerak(s); } else if (j === 2 && b.byteLength >= 9) { const d = new DataView(new ArrayBuffer(17)); d.setUint8(0, 3); d.setFloat64(1, new DataView(b).getFloat64(1)); d.setFloat64(9, kini()); kirimGerak(d.buffer); } else if (j === 3 && b.byteLength >= 17) { const d = new DataView(b); pong(d.getFloat64(1), d.getFloat64(9)); } }
  function jalurCepat(c) { const pc = c.peerConnection; if (!pc || !pc.createDataChannel) return; try { const d = pc.createDataChannel('gerak', { negotiated: true, id: 40, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (conn === c && e.data instanceof ArrayBuffer) terima(e.data); }; d.onclose = () => { if (jalur === d) jalur = null; }; jalur = d; } catch { jalur = null; } }

  function wire(c, cb) {
    const old = conn; conn = c; C = cb; still = 0; if (old && old !== c) old.close(); jalurCepat(c); contoh = []; pasti = false;
    c.on('data', m => { if (conn !== c) return; still = 0; if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'ping') { send({ t: 'pong', a: m.a, b: kini() }); return; } if (m.t === 'pong') { pong(+m.a, +m.b); return; } if (m.t === 'gerak') { if (Array.isArray(m.b)) terima(new Uint8Array(m.b.slice(0, buf.byteLength)).buffer); return; } cb.onMsg(m); });
    c.on('close', () => { if (conn === c) { conn = null; jalur = null; if (redial) redial(800); } });
    // Hening dihitung hanya saat halaman ini benar-benar berjalan, jadi HP yang baru dibuka kuncinya tidak langsung menuduh temannya putus
    clearInterval(beat); prev = Date.now(); for (let i = 0; i < 5; i++) setTimeout(() => { if (conn === c) ping(); }, i * 60);
    beat = setInterval(() => { const now = Date.now(); still += Math.min(.5, (now - prev) / 1000); prev = now; ping(); if (still > 6 && redial && conn) { const d = conn; conn = null; jalur = null; d.close(); redial(0); } }, 250);
    cb.onConnect();
  }
  function open(id, cb, ready) {
    close();
    if (typeof Peer === 'undefined') { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; }
    const p = peer = id ? new Peer(id, { config: ES }) : new Peer({ config: ES }); let opened = false;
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
  function host(cb) {
    const code = newCode();
    open(PREFIX + code, { ...cb, onTaken: () => host(cb) }, p => {
      cb.onReady(code);
      p.on('connection', c => c.on('open', () => {
        const id = String((c.metadata || {}).id || '');
        if (friend && friend !== id) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
        friend = id || '-'; wire(c, cb);
      }));
    });
  }
  function join(code, id, cb) {
    // Pembuat room mungkin sedang di WhatsApp mengirim link, jadi coba beberapa kali dulu
    let tries = 0, p = null;
    const dial = () => {
      if (!p || peer !== p || conn) return;
      if (p.disconnected && !p.destroyed) p.reconnect();
      const c = p.disconnected ? null : p.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { id } }); clearTimeout(timer);
      timer = setTimeout(() => { if (peer !== p || conn) return; if (beat) dial(); else cb.onError('HP kalian tidak bisa tersambung langsung. Coba salah satu ganti jaringan (WiFi / data seluler), atau pakai hotspot yang sama.'); }, beat ? 4000 : 20000);
      if (c) c.on('open', () => { if (peer === p && !conn) { clearTimeout(timer); wire(c, cb); } else if (conn !== c) c.close(); });
    };
    const onMissing = () => { if (beat) return true; if (++tries >= 10) return false; cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true; };
    open(null, { ...cb, onMissing }, q => { p = q; redial = ms => { clearTimeout(timer); timer = setTimeout(dial, ms); }; dial(); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  function send(m) { const c = conn; if (c && c.open) { nantikan(() => { if (c.open) c.send(m); }); return true; } return false; }
  let selang = 0; function gerak(h, g, t, ack, nyawa) { const b = bungkus(h, g, t, ack, nyawa); if (jalur && jalur.readyState === 'open') return kirimGerak(b); if (selang++ % 3 === 0) send({ t: 'gerak', b: [...new Uint8Array(b)] }); }
  return { host, join, send, gerak, close, cleanCode, bungkus, buka, uji, quiet: () => still, get live() { return !!(conn && conn.open); }, get ping() { return Math.round(rtt); }, get cepat() { return !!(jalur && jalur.readyState === 'open'); }, get siapJam() { return pasti; }, jamLawan: () => kini() + selisih, drop() { if (conn) conn.close(); } };
})();
