// Sambungan langsung HP ke HP (WebRTC lewat PeerJS). Ada dua jalur:
//   pesan = pasti sampai dan urut, untuk kejadian penting (luka, mati, chat)
//   gerak = paket kecil 60 kali per detik, yang telat atau hilang dibuang. Inilah yang membuat musuh tidak terasa telat.
// Yang main boleh dua atau tiga. Kursi 0 = pembuat room, 1 dan 2 = tamu. Tiap tamu tersambung ke pembuat room, dan dua tamu juga saling tersambung langsung supaya ping-nya rendah;
// kalau jaringan dua tamu itu tidak bisa saling tembus, kiriman mereka dititipkan lewat pembuat room ('lewat' untuk pesan, paket jenis 4 dan 5 untuk gerak).
// Kalau kedua jaringan tidak bisa saling tembus, browser memakai server perantara dari ../relay.js.
const Net = (() => {
  const PREFIX = 'kabel-nyolot-v16-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ES = typeof Relay === 'undefined' ? { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } : Relay.ES;
  let peer = null, timer = 0, beat = 0, prev = 0, redial = null, C = null, aku = -1, nomor = 0; // aku = nomor kursiku, -1 = belum tahu
  const J = new Map(), T = new Map(), kenal = new Map(), panggil = new Map(); // J = kursi -> sambungan, T = kursi tamu lain -> id PeerJS-nya, kenal = id pemain -> kursinya, panggil = jam memanggil ulang tamu lain
  const uji = { jeda: 0, goyang: 0, hilang: 0 }, bolehUji = ['localhost', '127.0.0.1'].includes(location.hostname); // delay buatan, hanya untuk pengetesan di laptop
  const kini = () => performance.now(), newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''), cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  function close() { antri++; clearTimeout(timer); clearInterval(beat); panggil.forEach(clearTimeout); panggil.clear(); beat = 0; const p = peer; peer = null; J.clear(); T.clear(); kenal.clear(); redial = null; C = null; aku = -1; if (p) p.destroy(); }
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
  const siap = j => !!(j && j.jalur && j.jalur.readyState === 'open'), nyambung = j => !!(j && j.conn && j.conn.open);
  function kirimGerak(j, b) { if (!siap(j)) return false; if (bolehUji && Math.random() < uji.hilang) return true; if (j.jalur.bufferedAmount > 4096) return false; nantikan(() => { try { if (siap(j)) j.jalur.send(b); } catch { /* sedang putus */ } }); return true; }
  const kirimPesan = (j, m) => { if (!nyambung(j)) return false; const c = j.conn; nantikan(() => { if (c.open) c.send(m); }); return true; };
  // Mengukur bolak-balik dan selisih jam. Contoh tercepat yang dipakai, karena itu yang paling tidak terganggu antrean
  function ping(j) { const d = new DataView(new ArrayBuffer(9)); d.setUint8(0, 2); d.setFloat64(1, kini()); if (!kirimGerak(j, d.buffer)) kirimPesan(j, { t: 'ping', a: kini() }); }
  function pong(j, a, b) { const r = kini() - a; if (!(r >= 0 && r < 5000)) return; j.rtt = j.rtt ? j.rtt + (r - j.rtt) * .25 : r; j.contoh.push([r, b + r / 2 - kini()]); if (j.contoh.length > 24) j.contoh.shift(); const m = j.contoh.reduce((p, q) => q[0] < p[0] ? q : p); j.selisih = j.pasti ? j.selisih + (m[1] - j.selisih) * .2 : m[1]; if (j.contoh.length > 3) j.pasti = true; }
  const gerakDari = (b, s) => { const g = buka(b); if (g && C && C.onGerak) C.onGerak(g, s); };
  function terima(j, b) {
    j.hening = 0; const v = new Uint8Array(b), k = v[0];
    if (k === 1) gerakDari(b, j.s); else if (k === 2 && b.byteLength >= 9) { const d = new DataView(new ArrayBuffer(17)); d.setUint8(0, 3); d.setFloat64(1, new DataView(b).getFloat64(1)); d.setFloat64(9, kini()); kirimGerak(j, d.buffer); } else if (k === 3 && b.byteLength >= 17) { const d = new DataView(b); pong(j, d.getFloat64(1), d.getFloat64(9)); }
    else if (k === 4 && aku === 0 && v[1] !== j.s) { const q = v.slice(); q[0] = 5; q[1] = j.s; kirimGerak(J.get(v[1]), q.buffer); } else if (k === 5 && j.s === 0) gerakDari(b.slice(2), v[1]);
  }
  function jalurCepat(j) { const c = j.conn, pc = c.peerConnection; if (!pc || !pc.createDataChannel) return; try { const d = pc.createDataChannel('gerak', { negotiated: true, id: 40, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (J.get(j.s) === j && e.data instanceof ArrayBuffer && e.data.byteLength) terima(j, e.data); }; d.onclose = () => { if (j.jalur === d) j.jalur = null; }; j.jalur = d; } catch { j.jalur = null; } }
  // m = pesan dari kursi s, langsung ataupun titipan
  function olah(m, s) { if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'gerak') { if (Array.isArray(m.b)) { const b = new Uint8Array(m.b.slice(0, buf.byteLength)).buffer; if (b.byteLength) gerakDari(b, s); } return; } if (C) C.onMsg(m, s); }

  // Sambungan baru ke kursi s
  function wire(c, s, cb) {
    const lama = J.get(s), j = { s, conn: c, jalur: null, hening: 0, rtt: 0, selisih: 0, contoh: [], pasti: false, gilir: null }; J.set(s, j); C = cb; if (lama && lama.conn !== c) lama.conn.close(); jalurCepat(j); const ini = () => J.get(s) === j;
    c.on('data', m => {
      if (!ini()) return; j.hening = 0; if (!m || typeof m !== 'object') return; if (m.t === 'ping') { kirimPesan(j, { t: 'pong', a: m.a, b: kini() }); return; } if (m.t === 'pong') { pong(j, +m.a, +m.b); return; }
      if (m.t === 'lewat') { if (aku === 0) { if (m.ke !== s && J.has(m.ke)) kirimPesan(J.get(m.ke), { t: 'lewat', d: s, m: m.m }); } else if (s === 0 && T.has(m.d)) olah(m.m, m.d); return; } olah(m, s);
    });
    c.on('close', () => { if (ini()) hilang(j, 800); });
    // Hening dihitung hanya saat halaman ini benar-benar berjalan, jadi HP yang baru dibuka kuncinya tidak langsung menuduh temannya putus
    for (let i = 0; i < 5; i++) setTimeout(() => { if (ini()) ping(j); }, i * 60);
    if (!beat) { prev = Date.now(); beat = setInterval(() => { const now = Date.now(), d = Math.min(.5, (now - prev) / 1000); prev = now; for (const q of [...J.values()]) { q.hening += d; ping(q); if (q.hening > 6 && aku !== 0) { J.delete(q.s); q.conn.close(); hilang(q, 0); } } }, 250); }
    cb.onConnect(s);
  }
  function hilang(j, ms) { if (J.get(j.s) === j) J.delete(j.s); const cb = C; if (aku !== 0) { if (j.s === 0) { if (redial) redial(ms); } else dial2(j.s, ms + 400); } if (cb && cb.onPutus) cb.onPutus(j.s); }
  // Tamu ke tamu. Yang kursinya lebih besar yang memanggil, diulang sampai tersambung
  function dial2(s, ms) { clearTimeout(panggil.get(s)); if (!(aku > s) || !T.has(s)) return; panggil.set(s, setTimeout(() => { const p = peer, id = T.get(s); if (!p || p.destroyed || !id || nyambung(J.get(s))) return; dial2(s, 5000); if (p.disconnected) return; const c = p.connect(id, { reliable: true, serialization: 'json', metadata: {} }), cb = C; if (c) c.on('open', () => { if (peer === p && T.get(s) === id && !nyambung(J.get(s))) { clearTimeout(panggil.get(s)); wire(c, s, cb); } else c.close(); }); }, ms)); }
  // Daftar tamu lain dari pembuat room: [{ s, id }]
  function tetangga(D) { const ada = new Map(D.map(d => [d.s, d.id])); for (const s of [...T.keys()]) if (T.get(s) !== ada.get(s)) { T.delete(s); clearTimeout(panggil.get(s)); const j = J.get(s); if (j) { J.delete(s); j.conn.close(); } } for (const [s, id] of ada) if (!T.has(s)) { T.set(s, id); dial2(s, 0); } }
  // Orangnya sudah pergi: kursinya dikosongkan dan tidak dipanggil lagi
  function lepas(s) { const j = J.get(s); for (const [k, v] of kenal) if (v === s) kenal.delete(k); T.delete(s); clearTimeout(panggil.get(s)); if (s === 0) { redial = null; clearTimeout(timer); } if (j) { J.delete(s); setTimeout(() => j.conn.close(), 200); } }
  // PeerJS dimuat waktu menu Lawan teman dibuka, bukan di awal: menyiapkannya bisa makan beberapa detik di perangkat lemah
  let pustaka = null, antri = 0;
  const siapkan = () => typeof Peer !== 'undefined' ? Promise.resolve() : pustaka ||= new Promise((ok, no) => { const s = document.createElement('script'), gagal = () => { pustaka = null; s.remove(); no(); }, batas = setTimeout(gagal, 20000); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = () => { clearTimeout(batas); if (typeof Peer === 'undefined') gagal(); else ok(); }; s.onerror = () => { clearTimeout(batas); gagal(); }; document.head.append(s); });
  function open(id, cb, ready) {
    close(); const n = antri;
    if (typeof Peer === 'undefined') { siapkan().then(() => { if (n === antri) open(id, cb, ready); }, () => { if (n === antri) cb.onError('Komponen online gagal dimuat. Cek internet lalu coba lagi.'); }); return; }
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
  // maks() = paling banyak tamu
  function host(cb, maks) {
    const code = newCode();
    open(PREFIX + code, { ...cb, onTaken: () => host(cb, maks) }, p => {
      aku = 0; cb.onReady(code);
      p.on('connection', c => c.on('open', () => {
        if (peer !== p) return; const id = String((c.metadata || {}).id || '-'); let s = kenal.get(id); if (s === undefined) for (s = 1; [...kenal.values()].includes(s);) s++;
        if (s > maks()) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
        kenal.set(id, s); wire(c, s, cb);
      }));
    });
  }
  function join(code, id, cb) {
    // Pembuat room mungkin sedang di WhatsApp mengirim link, jadi coba beberapa kali dulu
    let tries = 0, p = null;
    const dial = () => {
      if (!p || peer !== p || nyambung(J.get(0))) return;
      if (p.disconnected && !p.destroyed) p.reconnect();
      const c = p.disconnected ? null : p.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { id } }); clearTimeout(timer);
      timer = setTimeout(() => { if (peer !== p || nyambung(J.get(0))) return; if (beat) dial(); else cb.onError('HP kalian tidak bisa tersambung langsung. Coba salah satu ganti jaringan (WiFi / data seluler), atau pakai hotspot yang sama.'); }, beat ? 4000 : 20000);
      if (c) c.on('open', () => { if (peer === p && !nyambung(J.get(0))) { clearTimeout(timer); wire(c, 0, cb); } else c.close(); });
    };
    const onMissing = () => { if (beat) return true; if (++tries >= 10) return false; cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true; };
    open(null, { ...cb, onMissing }, q => { p = q; p.on('connection', c => c.on('open', () => { const s = [...T].find(([, id]) => id === c.peer); if (peer === p && s) wire(c, s[0], cb); else c.close(); })); redial = ms => { clearTimeout(timer); timer = setTimeout(dial, ms); }; dial(); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  // Jalan ke kursi s: langsung kalau ada dan tidak sedang hening, kalau tidak lewat pembuat room
  const langsung = s => { const j = J.get(s); return nyambung(j) && (aku === 0 || s === 0 || j.hening < 1.2); }, titip = s => aku > 0 && s > 0 && nyambung(J.get(0));
  // Tanpa kursi = ke semuanya
  function send(m, s) { if (s === undefined) { let n = 0; for (const k of new Set([...J.keys(), ...T.keys()])) n += send(m, k) ? 1 : 0; return n > 0; } if (langsung(s)) return kirimPesan(J.get(s), m); return titip(s) && kirimPesan(J.get(0), { t: 'lewat', ke: s, m }); }
  function gerak(s, h, g, t, ack, nyawa) {
    const b = bungkus(h, g, t, ack, nyawa), lurus = langsung(s), j = J.get(lurus ? s : 0); if (!lurus && !titip(s)) return; if (siap(j)) { if (lurus) return kirimGerak(j, b); const q = new Uint8Array(b.byteLength + 2); q[0] = 4; q[1] = s; q.set(new Uint8Array(b), 2); return kirimGerak(j, q.buffer); }
    j.gilir ||= {}; if ((j.gilir[s] = (j.gilir[s] || 0) + 1) % 3 === 0) send({ t: 'gerak', b: [...new Uint8Array(b)] }, s);
  }
  const pingKe = s => Math.round(langsung(s) ? J.get(s).rtt : (J.get(0) || { rtt: 0 }).rtt * 2), jam = () => J.get(0) || (aku === 0 ? [...J.values()].find(j => j.pasti) : null);
  let selisih = 0; const jamLawan = () => { const j = J.get(0); if (j && j.pasti) selisih = j.selisih; return kini() + selisih; };
  return { siapkan, host, join, send, gerak, close, lepas, tetangga, langsung, pingKe, cleanCode, bungkus, buka, uji, duduk(s) { aku = s; }, hidup: s => nyambung(J.get(s)), get idku() { return peer ? peer.id : ''; }, get live() { return [...J.values()].some(nyambung); }, get ping() { return Math.max(0, ...[...J.keys()].map(pingKe)); }, get cepat() { return [...J.values()].some(siap); }, get siapJam() { const j = jam(); return !!(j && j.pasti); }, jamLawan, drop(s = [...J.keys()][0]) { const j = J.get(s); if (j) j.conn.close(); } };
})();
