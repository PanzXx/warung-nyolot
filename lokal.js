// Mabar tanpa internet untuk semua game PeerJS. Satu HP menyalakan hotspot (atau satu WiFi), lalu kedua HP saling scan QR. QR menggantikan server room: isinya alamat lokal dan kunci sambungan.
// Urutannya: host menampilkan QR -> tamu men-scan lalu menampilkan QR balasan -> host men-scan balasannya -> tersambung. Tamu berikutnya: ulangi dari tombol "Tampilkan QR" di room.
// Game tidak perlu tahu: net.js meminta Lokal.peer(id, opsi), yang mengembalikan tiruan Peer (PeerLokal) waktu mode ini dipakai, dan Peer biasa selain itu. Bentuknya sengaja sama: on, connect, destroy, dan sambungan dengan send, close, metadata, peerConnection.
// Izin kamera juga yang membuat browser mau memberi alamat lokal aslinya, jadi kamera dinyalakan sebelum QR dibuat.
// Halamannya harus pernah dibuka sekali waktu ada internet, supaya sw.js menyimpannya. Pasang sesudah relay.js dan sebelum js/net.js.
const Lokal = (() => {
  const SELF = document.currentScript, AKAR = new URL('./', SELF.src).href, GAME = SELF.dataset.dir || '', luar = window.name === 'datar' && parent !== window ? parent : window, T = luar.document;
  const PUSTAKA = { qrcode: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', jsQR: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js' }, TANDA = 'PX1', acak = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32 % 31]).join('');
  let minta = null, kini = null; // minta = { host: true } atau { tali } untuk Peer berikutnya, kini = PeerLokal yang sedang dipakai
  const q = s => document.querySelector(s), tidur = ms => new Promise(r => setTimeout(r, ms));

  // ---------- tiruan PeerJS ----------
  class Kabar { constructor() { this._ = {}; } on(n, f) { (this._[n] ||= []).push(f); return this; } emit(n, ...a) { for (const f of (this._[n] || []).slice()) f(...a); } }
  // Tali = satu RTCPeerConnection ke satu HP. Game boleh menutup dan membuka sambungan berkali-kali di atasnya (gilir), tanpa scan ulang
  class Tali {
    constructor() {
      this.pc = new RTCPeerConnection(); this.ch = this.pc.createDataChannel('utama', { negotiated: true, id: 0 }); this.gilir = 0; this.conn = null; this.peer = null; this.mati = false; this.antre = [];
      this.buka = new Promise(ok => { this.ch.onopen = () => ok(true); }); this.ch.onclose = () => this.putus(); this.ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!this.peer) this.antre.push(m); else this.terima(m); };
      this.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(this.pc.connectionState) && this.ch.readyState !== 'connecting') this.putus(); };
    }
    pasang(p) { this.peer = p; for (const m of this.antre.splice(0)) this.terima(m); }
    kirim(g, m, k) { try { if (this.ch.readyState === 'open') this.ch.send(JSON.stringify([g, m, k])); } catch { /* sedang putus */ } }
    terima([g, m, k]) {
      const c = this.conn; if (k === 'halo') { if (c) c.tutup(); this.gilir = g; const b = this.conn = new Sambungan(this, g, m); b.open = true; this.kirim(g, null, 'siap'); this.peer.emit('connection', b); b.emit('open'); return; }
      if (!c || c.g !== g) return; if (k === 'siap') { if (!c.open) { c.open = true; c.emit('open'); } } else if (k === 'dah') c.tutup(); else c.emit('data', m);
    }
    sambung(metadata) { const c = new Sambungan(this, ++this.gilir, metadata); if (this.conn) this.conn.close(); this.conn = c; if (!this.mati) this.kirim(c.g, metadata || {}, 'halo'); return c; }
    putus() { if (this.mati) return; this.mati = true; if (this.conn) this.conn.tutup(); if (this.peer && this.peer.tali) this.peer.tali.delete(this); try { this.pc.close(); } catch { /* sudah tutup */ } }
  }
  class Sambungan extends Kabar {
    constructor(t, g, metadata) { super(); this.t = t; this.g = g; this.metadata = metadata || {}; this.open = false; this.peer = 'lokal'; this.habis = false; this.peerConnection = { createDataChannel: (n, o) => t.pc.createDataChannel(n, { ...o, id: o.id + g % 400 * 2 }) }; } // nomor jalur baru tiap gilir, karena yang lama belum tentu sudah lepas
    send(m) { if (this.open) this.t.kirim(this.g, m); }
    close() { if (this.habis) return; this.t.kirim(this.g, null, 'dah'); this.tutup(); }
    tutup() { if (this.habis) return; this.habis = true; this.open = false; if (this.t.conn === this) this.t.conn = null; setTimeout(() => this.emit('close')); }
  }
  class PeerLokal extends Kabar {
    constructor(id, m) { super(); this.id = id || 'lokal-' + acak(8); this.host = !!m.host; this.tali = new Set(); this.disconnected = false; this.destroyed = false; this.open = false; if (m.tali) this.tambah(m.tali); setTimeout(() => { if (this.destroyed) return; this.open = true; this.emit('open', this.id); if (this.host) Panel.host(); }); }
    tambah(t) { this.tali.add(t); t.pasang(this); }
    connect(id, o = {}) { const t = [...this.tali][0]; if (t && t.tuan === id) return t.sambung(o.metadata); const c = new Sambungan({ kirim() {}, pc: null }, 0, o.metadata); return c; } // tamu ke tamu tidak ada jalurnya di sini, jadi lewat pembuat room
    reconnect() {}
    destroy() { if (this.destroyed) return; this.destroyed = true; if (kini === this) { kini = null; label(); Panel.tutup(); } const S = [...this.tali]; for (const t of S) if (t.conn) t.conn.close(); setTimeout(() => S.forEach(t => t.putus()), 400); }
  }
  function peer(id, o) { const m = minta; minta = null; if (!m) return id ? new Peer(id, o) : new Peer(o); kini = new PeerLokal(id, m); label(); return kini; }

  // ---------- isi QR ----------
  // Dari SDP hanya yang perlu: ufrag, pwd, sidik jari sertifikat, dan alamat lokal. Sisanya sama di semua browser, jadi ditulis ulang di sisi penerima
  const b64 = h => btoa(String.fromCharCode(...h.split(':').map(x => parseInt(x, 16)))).replace(/=+$/, ''), hex = b => Array.from(atob(b), c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  async function kumpul(pc) { // alamat lokal sampai lengkap, paling lama 2,5 detik
    if (pc.iceGatheringState !== 'complete') await Promise.race([new Promise(ok => pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok())), tidur(2500)]);
    const s = pc.localDescription.sdp, a = r => (s.match(r) || [])[1] || '', C = [...s.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => [m[1], m[2]]).filter(([i]) => !/^(127\.|169\.254\.|::1|fe80)/i.test(i));
    const nilai = i => /^(192\.168|10\.|172\.)/.test(i) ? 0 : /\.local$/.test(i) ? 1 : i.includes(':') ? 3 : 2; C.sort((x, y) => nilai(x[0]) - nilai(y[0])); return [a(/^a=ice-ufrag:(\S+)/m), a(/^a=ice-pwd:(\S+)/m), b64(a(/^a=fingerprint:sha-256 (\S+)/mi)), C.slice(0, 5).map(c => c.join('_')).join(',')];
  }
  const sdp = ([u, p, f, c], jawab) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + u, 'a=ice-pwd:' + p, 'a=fingerprint:sha-256 ' + hex(f), 'a=setup:' + (jawab ? 'active' : 'actpass'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...c.split(',').filter(Boolean).map((x, i) => { const [ip, port] = x.split('_'); return `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${ip} ${port} typ host`; }), ''].join('\r\n');
  const baca = t => { const a = String(t || '').split('~'); if (a[0] !== TANDA || a.length !== 9) return null; return { jenis: a[1], nomor: a[2], game: a[3], id: a[4], isi: a.slice(5) }; }, tulis = (jenis, nomor, id, isi) => [TANDA, jenis, nomor, GAME, id, ...isi].join('~');
  // Dijalankan di ruang sendiri, karena sebagian game punya `exports` global yang membuat pustakanya salah tempat
  const jadi = {}, muat = n => jadi[n] ||= (async () => { try { const r = await fetch(PUSTAKA[n], { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw 0; const m = { exports: {} }; new Function('module', 'exports', 'define', await r.text())(m, m.exports, undefined); return m.exports.default || m.exports; } catch { jadi[n] = null; throw new Error('pustaka'); } })();

  // ---------- kamera ----------
  let kamera = null; const matikan = () => { if (kamera) kamera.getTracks().forEach(t => t.stop()); kamera = null; };
  async function nyala() { if (kamera && kamera.getVideoTracks().some(t => t.readyState === 'live')) return kamera; if (!navigator.mediaDevices) throw new Error('kamera'); kamera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); return kamera; }
  async function pindai(video, masih, dapat) {
    let mesin = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) mesin = new BarcodeDetector({ formats: ['qr_code'] }); } catch { /* pakai jsQR */ } video.srcObject = await nyala(); video.play().catch(() => {}); const js = mesin ? null : await muat('jsQR');
    const k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true });
    while (masih()) {
      const w = video.videoWidth, h = video.videoHeight; if (w && h) { const s = Math.min(1, 720 / Math.max(w, h)); k.width = Math.round(w * s); k.height = Math.round(h * s); x.drawImage(video, 0, 0, k.width, k.height); let t = ''; try { if (mesin) t = ((await mesin.detect(k))[0] || {}).rawValue || ''; else { const d = js(x.getImageData(0, 0, k.width, k.height).data, k.width, k.height, { inversionAttempts: 'dontInvert' }); t = d ? d.data : ''; } } catch { /* bingkai berikutnya */ } if (t && masih() && await dapat(t)) return; }
      await tidur(110);
    }
  }

  // ---------- jendelanya ----------
  // Dipasang di halaman luar, jadi tetap tegak waktu HP dipegang tegak (lihat datar.js)
  const GAYA = `.lokal{position:fixed;inset:0;z-index:2147483000;display:grid;overflow:auto;background:#0c0304f5;color:#fff3ec;font:400 16px/1.42 -apple-system,"Segoe UI",Roboto,system-ui,sans-serif;-webkit-user-select:none;user-select:none}.lokal[hidden]{display:none}.lokal *{box-sizing:border-box}
.lokal section{position:static;margin:auto;background:none;border:0;width:min(100%,430px);display:grid;gap:14px;justify-items:center;text-align:center;padding:calc(18px + env(safe-area-inset-top)) calc(20px + env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) calc(20px + env(safe-area-inset-left))}
.lokal h2{margin:0;padding:0;background:none;color:#fff3ec;font-family:inherit;text-shadow:none;-webkit-text-stroke:0;text-transform:none;font-size:24px;line-height:1.15;letter-spacing:-.02em;font-weight:700}.lokal p{margin:0;color:#dcb9ad;font:inherit;text-shadow:none}.lokal ol{margin:0;padding-left:20px;text-align:left;color:#dcb9ad;display:grid;gap:6px}
.lokal .teks,.lokal .aksi{display:grid;gap:12px;width:100%}.lokal .aksi{gap:9px}.lokal .layar{position:relative;width:min(74vw,56vh,320px);aspect-ratio:1;border-radius:22px;overflow:hidden;background:#fff}.lokal .layar[hidden]{display:none}.lokal canvas,.lokal video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;image-rendering:pixelated}.lokal video{background:#1b0a08;image-rendering:auto}
.lokal .bidik{position:absolute;inset:14%;border:3px solid #fff;border-radius:18px;box-shadow:0 0 0 999px #0005}.lokal [hidden]{display:none!important}
.lokal button{width:100%;min-height:50px;padding:0 18px;border:0;border-radius:99px;background:#3a1712;color:#fff3ec;font:600 17px/1.2 -apple-system,"Segoe UI",Roboto,system-ui,sans-serif;cursor:pointer;box-shadow:none;text-shadow:none;text-transform:none;letter-spacing:0;-webkit-text-stroke:0}.lokal button.u{background:linear-gradient(#ea4a14,#b9150c)}.lokal button:focus-visible{outline:3px solid #ffb58a;outline-offset:2px}
@media (orientation:landscape) and (max-height:560px){.lokal section{width:min(100%,780px);gap:10px 26px}.lokal section.dgn{grid-template-columns:auto 1fr;align-items:center;text-align:left}.lokal section.dgn .layar{grid-row:1/3;width:min(80vh,300px)}.lokal h2{font-size:21px}.lokal .aksi.dua{grid-template-columns:1fr 1fr}.lokal button{min-height:46px}.lokal ol{gap:3px}.lokal{font-size:15px}}`;
  const Panel = (() => {
    let el = null, sesi = 0, tali = null; const $ = s => el.querySelector(s);
    function siap() {
      if (el && el.isConnected) return; const g = T.createElement('style'); g.textContent = GAYA; T.head.append(g); el = T.createElement('div'); el.className = 'lokal'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Mabar tanpa internet');
      el.innerHTML = '<section><div class="layar"><canvas></canvas><video playsinline muted></video><i class="bidik"></i></div><div class="teks" aria-live="polite"><h2></h2><div class="isi"></div></div><div class="aksi"></div></section>'; $('video').muted = true; T.body.append(el);
    }
    // tombol = [[tulisan, fungsi, utama]], gambar = 'qr' | 'kamera' | ''
    function tampil(judul, isi, tombol, gambar = '') {
      siap(); el.hidden = false; $('h2').textContent = judul; const d = $('.isi'); d.replaceChildren(); if (Array.isArray(isi)) { const o = T.createElement('ol'); for (const t of isi) { const l = T.createElement('li'); l.textContent = t; o.append(l); } d.append(o); } else { const p = T.createElement('p'); p.textContent = isi; d.append(p); }
      $('.layar').hidden = !gambar; $('canvas').hidden = gambar !== 'qr'; $('video').hidden = $('.bidik').hidden = gambar !== 'kamera'; $('section').classList.toggle('dgn', !!gambar);
      const A = $('.aksi'); A.replaceChildren(...tombol.map(([t, f, u]) => { const b = T.createElement('button'); b.type = 'button'; b.textContent = t; if (u) b.className = 'u'; b.onclick = f; return b; })); A.classList.toggle('dua', tombol.length === 2);
    }
    const pesan = t => { const p = $('.isi p'); if (p) p.textContent = t; };
    function tutup() { sesi++; matikan(); if (tali) { tali.putus(); tali = null; } if (el) { el.hidden = true; $('video').srcObject = null; } }
    async function gambarQR(t) { const Q = (await muat('qrcode'))(0, 'L'); Q.addData(t); Q.make(); const n = Q.getModuleCount(), k = $('canvas'), s = 8, x = k.getContext('2d'); k.width = k.height = (n + 8) * s; x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.width); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (Q.isDark(r, c)) x.fillRect((c + 4) * s, (r + 4) * s, s, s); }
    function galat(e, ulang) {
      const n = e && e.name, t = n === 'NotAllowedError' || n === 'SecurityError' ? 'Kameranya belum diizinkan. Izinkan kamera untuk situs ini di pengaturan browser, lalu coba lagi.' : n === 'NotFoundError' || e.message === 'kamera' ? 'Perangkat ini tidak punya kamera yang bisa dipakai untuk scan QR.' : e.message === 'pustaka' ? 'Mode ini belum tersimpan di perangkatmu. Buka game ini sekali saat ada internet, tunggu sebentar, lalu coba lagi.' : 'Ada yang gagal. Coba lagi.';
      matikan(); tampil('Belum bisa', t, [['Coba lagi', ulang, true], ['Tutup', tutup]]);
    }
    function awal() {
      sesi++; tampil('Mabar tanpa internet', ['Satu HP menyalakan hotspot. Tidak perlu paket data.', 'HP lain masuk ke WiFi hotspot itu. Satu WiFi rumah juga bisa.', 'Pilih siapa yang jadi host, lalu saling scan QR.'], [['Jadi host', () => { tutup(); mulaiHost(); }, true], ['Gabung ke teman', tamu], ['Batal', tutup]]);
    }
    async function host() {
      tutup(); const s = sesi, p = kini, masih = () => s === sesi && kini === p && p; if (!p) return; tampil('Menyiapkan QR', 'Izinkan kamera kalau diminta. Kamera dipakai untuk scan QR balasan temanmu.', [['Batal', tutup]]);
      try {
        await nyala(); if (!masih()) { if (!kini || el.hidden) matikan(); return; } const t = tali = new Tali(), nomor = acak(4); await t.pc.setLocalDescription(await t.pc.createOffer()); const isi = await kumpul(t.pc); if (!masih()) return; await gambarQR(tulis('o', nomor, p.id, isi)); if (!masih()) return;
        const balas = async () => {
          tampil('Scan QR balasan', 'Arahkan kamera ke QR yang sekarang muncul di HP temanmu.', [['Lihat QR-ku lagi', lihat], ['Batal', tutup]], 'kamera'); const v = ++tahap;
          try { await pindai($('video'), () => masih() && tahap === v, async teks => {
            const d = baca(teks); if (!d) { pesan('Itu bukan QR dari game ini.'); return false; } if (d.jenis !== 'a') { pesan('Itu QR untuk host. Temanmu harus memilih Gabung ke teman.'); return false; } if (d.nomor !== nomor) { pesan('QR balasannya sudah kedaluwarsa. Minta temanmu scan QR-mu lagi.'); return false; }
            tampil('Menyambungkan', 'Sebentar...', [['Batal', tutup]]); await t.pc.setRemoteDescription({ type: 'answer', sdp: sdp(d.isi, true) }); const ok = await Promise.race([t.buka, tidur(15000)]); if (!masih()) return true;
            if (!ok) { gagal(host); return true; } tali = null; p.tambah(t); tutup(); return true;
          }); } catch (e) { if (masih()) galat(e, host); }
        }, lihat = () => { tahap++; tampil('Suruh temanmu scan ini', 'Temanmu buka game yang sama, pilih Mabar tanpa internet, lalu Gabung ke teman.', [['Temanku sudah scan', balas, true], ['Tutup', tutup]], 'qr'); }; let tahap = 0; lihat();
      } catch (e) { if (s === sesi) galat(e, host); }
    }
    const gagal = ulang => tampil('Belum tersambung', 'Pastikan kedua HP ada di hotspot atau WiFi yang sama, dan VPN dimatikan. Lalu scan ulang.', [['Coba lagi', ulang, true], ['Tutup', tutup]]);
    async function tamu() {
      tutup(); const s = sesi, masih = () => s === sesi; tampil('Scan QR host', 'Arahkan kamera ke QR di HP yang jadi host.', [['Batal', tutup]], 'kamera');
      try { await pindai($('video'), masih, async teks => {
        const d = baca(teks); if (!d) { pesan('Itu bukan QR dari game ini.'); return false; } if (d.jenis !== 'o') { pesan('Itu QR balasan. Scan QR dari HP yang jadi host.'); return false; } if (d.game !== GAME) { pesan('QR itu dari game lain. Buka game yang sama dengan host.'); return false; }
        const t = tali = new Tali(); t.tuan = d.id; await t.pc.setRemoteDescription({ type: 'offer', sdp: sdp(d.isi, false) }); await t.pc.setLocalDescription(await t.pc.createAnswer()); const isi = await kumpul(t.pc); if (!masih()) return true;
        await gambarQR(tulis('a', d.nomor, '', isi)); if (!masih()) return true; matikan(); tampil('Tunjukkan ke host', 'Minta host menekan Temanku sudah scan, lalu arahkan kameranya ke QR ini.', [['Ulangi scan', tamu], ['Batal', tutup]], 'qr');
        t.buka.then(() => { if (!masih()) return; tali = null; tutup(); masuk(t); }); return true;
      }); } catch (e) { if (masih()) galat(e, tamu); }
    }
    return { awal, host, tamu, tutup };
  })();

  // ---------- menempel ke menu game ----------
  let lolos = false; const pakai = m => { minta = m; setTimeout(() => { if (minta === m) minta = null; }, 8000); }, sendiri = f => { lolos = true; try { f(); } finally { lolos = false; } };
  const mulaiHost = () => { pakai({ host: true }); sendiri(() => q('#buat,#create').click()); };
  function masuk(t) { const F = q('#gabung,#joinform'); pakai({ tali: t }); sendiri(() => { F.querySelector('input').value = t.tuan.slice(-5); F.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); F.querySelector('input').value = ''; }); }
  // Selama jadi host tanpa internet, tombol kirim link menjadi tombol QR
  let lama = null; function label() { const b = q('#bagi,#share'), s = q('#salin,#copy'), h = !!(kini && kini.host); if (!b) return; const n = [...b.childNodes].filter(x => x.nodeType === 3 && x.data.trim()).pop(); if (!n) return; if (h && lama === null) { lama = n.data; n.data = 'Tampilkan QR'; } else if (!h && lama !== null) { n.data = lama; lama = null; } if (s) s.style.display = h ? 'none' : ''; }
  // Ada internet? Ditanyakan langsung ke situsnya, karena HP yang tersambung ke hotspot tanpa paket tetap mengaku online
  let ada = true, cekan = null; const cek = () => cekan ||= (async () => { let ok = navigator.onLine; if (ok) { const c = new AbortController(), t = setTimeout(() => c.abort(), 3000); try { await fetch(AKAR + 'relay.js?cek=' + Date.now(), { method: 'HEAD', cache: 'no-store', signal: c.signal }); } catch { ok = false; } clearTimeout(t); } ada = ok; cekan = null; tanda(); return ok; })();
  let tombol = null; const tanda = () => { if (tombol) tombol.dataset.internet = ada ? 'ada' : 'tidak'; };
  addEventListener('DOMContentLoaded', () => {
    const F = q('#gabung,#joinform'), B = q('#buat,#create'); if (!F || !B) return; tombol = document.createElement('button'); tombol.type = 'button'; tombol.id = 'lokal'; tombol.className = (F.querySelector('button') || B).className; tombol.onclick = () => { cek(); Panel.awal(); }; tombol.textContent = 'Mabar tanpa internet'; tanda(); F.after(tombol); if (!parseFloat(getComputedStyle(tombol.parentNode).rowGap)) tombol.style.marginTop = '10px';
    new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) cek(); }).observe(tombol); addEventListener('offline', cek); addEventListener('online', cek);
    // Tanpa internet, tombol room biasa langsung masuk ke mode ini
    addEventListener('click', e => { const t = e.target instanceof Element ? e.target : null; if (!t || lolos) return; if (kini && kini.host && t.closest('#bagi,#share')) { e.preventDefault(); e.stopImmediatePropagation(); Panel.host(); } else if (!ada && t.closest('#buat,#create')) { e.preventDefault(); e.stopImmediatePropagation(); setTimeout(mulaiHost); /* menekan tombol yang sama di tengah klik diabaikan browser */ } }, true);
    addEventListener('submit', e => { if (!lolos && !ada && e.target === F) { e.preventDefault(); e.stopImmediatePropagation(); Panel.tamu(); } }, true);
  });
  // Pembaca dan pembuat QR diambil diam-diam selagi ada internet, supaya tersimpan untuk nanti
  addEventListener('load', () => setTimeout(() => { if (navigator.onLine) for (const u of Object.values(PUSTAKA)) fetch(u, { mode: 'cors', credentials: 'omit' }).catch(() => {}); }, 6000));
  return { peer, get mau() { return !!minta; }, get aktif() { return !!kini; }, awal: Panel.awal };
})();
