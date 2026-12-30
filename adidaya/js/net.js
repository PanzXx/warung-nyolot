// Sambungan langsung antar HP (WebRTC lewat PeerJS), bentuk bintang: semua tamu tersambung ke pembuat room, yang meneruskan ke tamu lain.
//   pesan = pasti sampai dan urut (lobi, jurus, luka, tumbang, chat). gerak = paket kecil 40 kali per detik, yang telat atau hilang dibuang.
const Net = (() => {
  const PREFIX = 'adidaya-v3-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ES = typeof Relay === 'undefined' ? { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } : Relay.ES;
  const uji = { jeda: 0, goyang: 0, hilang: 0 }, bolehUji = ['localhost', '127.0.0.1'].includes(location.hostname), kini = () => performance.now(); // delay buatan, hanya jalan di laptop penguji
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''), cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  let peer = null, tuan = false, C = null, timer = 0, beat = 0, prev = 0, redial = null, tutup = false; const line = new Map(); // id -> { c, cepat, still, rtt, selisih, contoh }. Tamu hanya punya satu: 'tuan'
  function explain(type) { return ({ 'peer-unavailable': 'Room tidak ditemukan. Cek kodenya, dan pastikan temanmu masih membuka halaman room.', 'network': 'Tidak bisa menghubungi server room. Cek internetmu lalu coba lagi.', 'server-error': 'Server room sedang bermasalah. Coba lagi sebentar.', 'browser-incompatible': 'Browser ini tidak mendukung main online. Coba Chrome terbaru.' })[type] || 'Koneksi gagal. Coba lagi, atau ganti jaringan (misalnya dari WiFi ke data seluler).'; }
  function close() { clearTimeout(timer); clearInterval(beat); beat = 0; redial = null; const p = peer; peer = null; line.clear(); C = null; tuan = false; if (p) p.destroy(); }

  const nantikan = f => { if (!bolehUji || !uji.jeda) return f(); setTimeout(f, uji.jeda + Math.random() * uji.goyang); };
  const hidup = v => !!(v && v.c && v.c.open), siap = v => !!(v && v.cepat && v.cepat.readyState === 'open');
  function kirimCepat(v, b) { if (siap(v)) { if (bolehUji && Math.random() < uji.hilang) return; if (v.cepat.bufferedAmount > 6000) return; nantikan(() => { try { siap(v) && v.cepat.send(b); } catch { /* sedang putus */ } }); } else if (hidup(v) && (v.lambat = (v.lambat | 0) + 1) % 3 === 0) kirimKe(v, { t: 'g', b: [...new Uint8Array(b)] }); }
  function kirimKe(v, m) { if (!hidup(v)) return false; nantikan(() => { if (hidup(v)) v.c.send(m); }); return true; }

  // ---------- paket gerak: 42 bait ----------
  // [1][slot][urut u16][waktu ms u32][x y z i16, 1/500 m][vx vy vz i8][yaw pitch i16][bendera u32][nyawa ke][darah u16][ulti][perisai][tameng][dingin][benang x y z i16][sasaran i8][panas][waktu mati][arah badan]
  // Bendera: 9 keadaan badan, lalu KEADAAN dari p.st berturut-turut. Keadaan baru: tambah di belakang, paling banyak 23
  const KEADAAN = ['hilang', 'lebur', 'kebal', 'tandai', 'beku', 'pusing', 'angkat', 'cepat', 'bakar', 'akar', 'gelap', 'gelapku', 'susup', 'ringan', 'tahanCC', 'lambat', 'bisu', 'berat', 'rantai'];
  let nomor = 0; const jep = (v, m) => Math.max(-m, Math.min(m, Math.round(v))), u8 = v => Math.max(0, Math.min(255, Math.round(v) || 0)), putar = a => Math.atan2(Math.sin(a), Math.cos(a));
  function bungkus(i, p, t) {
    const d = new DataView(new ArrayBuffer(42)), k = p.tali; let f = (p.hidup ? 1 : 0) | (p.darat || p.lekat > 0 ? 2 : 0) | (p.terbang ? 4 : 0) | (k ? 8 : 0) | (p.luncur > 0 ? 16 : 0) | (p.geser > 0 ? 32 : 0) | (p.u.jaga ? 64 : 0) | (p.tahan[2] > 0 ? 128 : 0) | (p.paksa ? 256 : 0); KEADAAN.forEach((n, q) => { if (p.st[n] > 0) f |= 1 << 9 + q; });
    d.setUint8(0, 1); d.setUint8(1, i); d.setUint16(2, nomor = nomor + 1 & 65535); d.setUint32(4, Math.max(0, Math.round((t + 100) * 1000))); d.setInt16(8, jep(p.x * 500, 32767)); d.setInt16(10, jep(p.y * 500, 32767)); d.setInt16(12, jep(p.z * 500, 32767)); d.setInt8(14, jep(p.vx * 3, 127)); d.setInt8(15, jep(p.vy * 3, 127)); d.setInt8(16, jep(p.vz * 3, 127)); d.setInt16(17, jep(putar(p.yaw) * 10000, 32767)); d.setInt16(19, jep(p.pitch * 10000, 32767)); d.setUint32(21, f >>> 0);
    d.setUint8(25, p.nyawa); d.setUint16(26, Math.max(0, Math.round(p.hp * 100))); d.setUint8(28, u8(p.ult * 2)); d.setUint8(29, u8(p.perisai)); d.setUint8(30, u8(p.u.tameng)); d.setUint8(31, u8((p.u.dingin || 0) * 20)); if (k) { d.setInt16(32, jep(k.x * 500, 32767)); d.setInt16(34, jep(k.y * 500, 32767)); d.setInt16(36, jep(k.z * 500, 32767)); } d.setInt8(38, p.sasaran); d.setUint8(39, u8((p.u.panas || 0) * 250)); d.setUint8(40, u8(p.matiT * 40)); d.setUint8(41, 1 + Math.round((putar(p.hadap) + Math.PI) / (2 * Math.PI) * 254)); return d.buffer;
  }
  function buka(b) {
    if (b.byteLength < 42) return null; const d = new DataView(b), f = d.getUint32(21), g = n => f >>> n & 1, m = n => d.getInt16(n) / 500; return { i: d.getUint8(1), urut: d.getUint16(2), t: d.getUint32(4) / 1000 - 100, x: m(8), y: m(10), z: m(12), vx: d.getInt8(14) / 3, vy: d.getInt8(15) / 3, vz: d.getInt8(16) / 3, yaw: d.getInt16(17) / 10000, pitch: d.getInt16(19) / 10000, hidup: g(0), darat: g(1), terbang: g(2), tali: g(3) ? { x: m(32), y: m(34), z: m(36) } : null, luncur: g(4), geser: g(5), jaga: g(6), isi: g(7), paksa: g(8), f, nyawa: d.getUint8(25), hp: d.getUint16(26) / 100, ult: d.getUint8(28) / 2, perisai: d.getUint8(29), tameng: d.getUint8(30), dingin: d.getUint8(31) / 20, sasaran: d.getInt8(38), panas: d.getUint8(39) / 250, matiT: d.getUint8(40) / 40, hadap: d.getUint8(41) ? (d.getUint8(41) - 1) / 254 * 2 * Math.PI - Math.PI : d.getInt16(17) / 10000 };
  }

  // ---------- jam bersama: contoh tercepat yang dipakai, karena paling tidak terganggu antrean ----------
  function ping(v) { const d = new DataView(new ArrayBuffer(9)); d.setUint8(0, 2); d.setFloat64(1, kini()); siap(v) ? kirimCepat(v, d.buffer) : kirimKe(v, { t: 'ping', a: kini() }); }
  function pong(v, a, b) { const r = kini() - a; if (!(r >= 0 && r < 5000)) return; v.rtt = v.rtt ? v.rtt + (r - v.rtt) * .25 : r; v.contoh.push([r, b + r / 2 - kini()]); if (v.contoh.length > 24) v.contoh.shift(); const m = v.contoh.reduce((p, q) => q[0] < p[0] ? q : p); v.selisih = v.pasti ? v.selisih + (m[1] - v.selisih) * .2 : m[1]; if (v.contoh.length > 3) v.pasti = true; }
  function terima(id, v, b) { v.still = 0; const j = new Uint8Array(b, 0, 1)[0]; if (j === 1) { const s = buka(b); if (!s) return; if (tuan) for (const [k, o] of line) if (k !== id) kirimCepat(o, b); C && C.onGerak(s, id, v.rtt / 2); } else if (j === 2 && b.byteLength >= 9) { const d = new DataView(new ArrayBuffer(17)); d.setUint8(0, 3); d.setFloat64(1, new DataView(b).getFloat64(1)); d.setFloat64(9, kini()); kirimCepat(v, d.buffer); } else if (j === 3 && b.byteLength >= 17) { const d = new DataView(b); pong(v, d.getFloat64(1), d.getFloat64(9)); } }
  function pasang(id, c) {
    const lama = line.get(id), v = { c, cepat: null, still: 0, rtt: 0, selisih: 0, contoh: [], pasti: false }; line.set(id, v); if (lama && lama.c && lama.c !== c) lama.c.close();
    const pc = c.peerConnection; if (pc && pc.createDataChannel) try { const d = pc.createDataChannel('gerak', { negotiated: true, id: 40, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (line.get(id) === v && e.data instanceof ArrayBuffer && e.data.byteLength) terima(id, v, e.data); }; v.cepat = d; } catch { v.cepat = null; }
    c.on('data', m => { if (line.get(id) !== v) return; v.still = 0; if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'ping') { kirimKe(v, { t: 'pong', a: m.a, b: kini() }); return; } if (m.t === 'pong') { pong(v, +m.a, +m.b); return; } if (m.t === 'g') { if (Array.isArray(m.b) && m.b.length < 64) terima(id, v, new Uint8Array(m.b).buffer); return; } C && C.onMsg(m, id); });
    c.on('close', () => { if (line.get(id) !== v) return; v.c = v.cepat = null; if (redial) redial(800); else if (tuan && C) C.onPutus(id); }); for (let i = 0; i < 5; i++) setTimeout(() => ping(v), i * 60);
    // Hening dihitung hanya saat halaman ini benar-benar berjalan
    if (!beat) { prev = Date.now(); beat = setInterval(() => { const n = Date.now(), d = Math.min(.5, (n - prev) / 1000); prev = n; for (const [k, o] of line) { if (!hidup(o)) continue; o.still += d; ping(o); if (o.still > 7) { const q = o.c; o.c = o.cepat = null; q.close(); if (redial) redial(0); else if (tuan && C) C.onPutus(k); } } }, 250); }
  }
  function open(id, cb, ready) {
    close(); C = cb; if (typeof Peer === 'undefined' && !Lokal.mau) { cb.onError('Komponen online gagal dimuat. Cek internet lalu muat ulang halaman.'); return; } const p = peer = Lokal.peer(id, { config: ES }); let sudah = false;
    p.on('open', () => { if (peer === p && !sudah) { sudah = true; ready(p); } }); p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && cb.onTaken) { cb.onTaken(); return; } if (e.type === 'peer-unavailable' && cb.onMissing && cb.onMissing()) return; if (beat || sudah && tuan) return; cb.onError(explain(e.type)); });
  }
  // cb pembuat room: onReady(kode), boleh(id), onJoin(id), onPutus(id), onMsg(pesan, id), onGerak(paket, id, telat), onError(teks)
  function host(cb) { const code = newCode(); open(PREFIX + code, { ...cb, onTaken: () => host(cb) }, p => { tuan = true; cb.onReady(code); p.on('connection', c => c.on('open', () => { if (peer !== p) return; const id = String((c.metadata || {}).id || ''); if (!/^[a-z0-9]{8,16}$/.test(id) || !cb.boleh(id)) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; } pasang(id, c); cb.onJoin(id); })); }); }
  // cb tamu: onConnect(), onWait(), onMsg(pesan), onGerak, onError, onHilang()
  function join(code, id, cb) {
    let tries = 0, p = null; const dial = () => { if (!p || peer !== p || hidup(line.get('tuan'))) return; const mati = p.disconnected; if (mati && !p.destroyed) p.reconnect(); const c = mati ? null : p.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { id } }); clearTimeout(timer); timer = setTimeout(() => { if (peer !== p || hidup(line.get('tuan'))) return; if (beat) dial(); else cb.onError('HP kalian tidak bisa tersambung langsung. Coba salah satu ganti jaringan (WiFi / data seluler), atau pakai hotspot yang sama.'); }, beat ? c ? 3000 : 700 : 20000); if (c) c.on('open', () => { if (peer === p && !hidup(line.get('tuan'))) { clearTimeout(timer); pasang('tuan', c); cb.onConnect(); } else c.close(); }); };
    const onMissing = () => { if (beat) { redial(1200); return true; } if (++tries >= 10) return false; cb.onWait(); clearTimeout(timer); timer = setTimeout(dial, 3000); return true; }; open(null, { ...cb, onMissing }, q => { p = q; redial = ms => { clearTimeout(timer); timer = setTimeout(dial, ms); }; dial(); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); });
  const T = () => line.get('tuan');
  return {
    PREFIX, KEADAAN, host, join, close, cleanCode, bungkus, buka, uji, to: (id, m) => kirimKe(line.get(id), m), all(m, kecuali) { for (const [id, v] of line) if (id !== kecuali) kirimKe(v, m); }, send(m) { return tuan ? (this.all(m), true) : kirimKe(T(), m); },
    gerak(b) { for (const v of line.values()) kirimCepat(v, b); }, live: id => hidup(line.get(id || 'tuan')), lepas(id) { const v = line.get(id); line.delete(id); if (v && v.c) setTimeout(() => v.c && v.c.close(), 300); }, quiet: id => (line.get(id || 'tuan') || { still: 99 }).still,
    jamTuan: () => tuan ? kini() : kini() + ((T() || {}).selisih || 0), get siapJam() { return tuan || !!(T() || {}).pasti; }, get ping() { let m = 0; for (const v of line.values()) if (hidup(v)) m = Math.max(m, v.rtt); return Math.round(m); }, get tuan() { return tuan; }, get ada() { return !!peer; }, putusUji() { for (const v of line.values()) if (v.c) v.c.close(); },
  };
})();
