// Penjaga: laporan error otomatis dan main tanpa internet. Dipakai halaman depan dan semua game.
// Pasang paling awal, supaya error dari script lain ikut tertangkap: <script src="../jaga.js?v=1" data-dir="FOLDER" defer></script>
// Laporan tidak berisi nama, akun, atau kode room. Tempatnya dibatasi 300 kotak per game (lihat `lapor` di firebase-rules.json), jadi tidak bisa membengkak.
const Jaga = (() => {
  const SELF = document.currentScript, DIR = SELF.dataset.dir || 'depan', DB = 'https://warung-nyolot-default-rtdb.asia-southeast1.firebasedatabase.app';
  const LOKAL = location.protocol === 'file:' || /^(localhost|127\.|\[::1\]|192\.168\.)/.test(location.hostname); // di laptop pembuat: tidak melapor dan tidak menyimpan file

  // ---------- laporan error ----------
  const sudah = new Set(), BIASA = /^Script error|ResizeObserver loop|AbortError|NotAllowedError|The play\(\) request|Failed to fetch|Load failed|NetworkError|network error|Importing a module script failed|dynamically imported module|The operation was aborted|keluar$|^database \d/i;
  const bersih = t => String(t == null ? '' : t).replace(/https?:\/\/[^\s)'"]+/g, u => { try { return new URL(u).pathname.split('/').slice(-3).join('/'); } catch { return ''; } }).replace(/[?&](room|ajak|auth)=[^\s&)]*/g, '').replace(/\s+/g, ' ').trim();
  const angka = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
  function mesin() {
    const u = navigator.userAgent, v = r => (u.match(r) || [])[1] || '', alat = /iPhone|iPod/.test(u) ? 'iPhone' : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Lain';
    const b = /SamsungBrowser\/(\d+)/.test(u) ? 'Samsung ' + v(/SamsungBrowser\/(\d+)/) : /Edg\//.test(u) ? 'Edge ' + v(/Edg\/(\d+)/) : /CriOS|Chrome\//.test(u) ? 'Chrome ' + v(/(?:CriOS|Chrome)\/(\d+)/) : /FxiOS|Firefox\//.test(u) ? 'Firefox ' + v(/(?:FxiOS|Firefox)\/(\d+)/) : /Safari/.test(u) ? 'Safari ' + v(/Version\/([\d.]+)/) : 'Lain';
    return `${b}, ${alat}, ${innerWidth}x${innerHeight}`.slice(0, 60);
  }
  function lapor(jenis, pesan, asal) {
    const m = bersih(pesan).slice(0, 200), f = bersih(asal).slice(0, 120), k = jenis + m + f; if (!m || LOKAL || sudah.size >= 5 || sudah.has(k) || BIASA.test(m)) return false; sudah.add(k);
    fetch(`${DB}/lapor/${DIR}/${angka(k) % 300}.json`, { method: 'PATCH', keepalive: true, body: JSON.stringify({ at: { '.sv': 'timestamp' }, j: jenis, m, f, b: mesin(), n: { '.sv': { increment: 1 } } }) }).catch(() => {}); return true;
  }
  const jejak = e => { const s = e && e.stack ? String(e.stack).split('\n').find(l => /\.js/.test(l)) || '' : ''; return s.trim(); };
  addEventListener('error', e => { if (e instanceof ErrorEvent) lapor('error', e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : jejak(e.error)); });
  addEventListener('unhandledrejection', e => { const r = e.reason; lapor('janji gagal', r && r.message ? `${r.name || 'Error'}: ${r.message}` : r, jejak(r)); });

  // Tombol mati: ketukan yang bersih di atas tombol, empat kali berturut-turut, tapi tidak satu pun menjadi klik.
  // Bug toko stik di Safari dulu persis seperti ini, dan tidak menimbulkan error apa pun.
  let tekan = null, gagal = 0, tunggu = []; const sebut = b => { const s = b.closest('section[id],dialog[id],[id]:not(button):not(a)'); return `${s ? '#' + s.id + ' ' : ''}${b.id ? '#' + b.id : b.tagName.toLowerCase() + (b.classList[0] ? '.' + b.classList[0] : '')}`; };
  addEventListener('pointerdown', e => { const b = e.pointerType === 'touch' && e.isPrimary && e.target instanceof Element && e.target.closest('button,a[href]'); tekan = b && !b.disabled ? { nama: sebut(b), x: e.clientX, y: e.clientY, t: performance.now() } : null; }, true);
  addEventListener('touchstart', e => { if (e.defaultPrevented) tekan = null; }, { passive: true }); // tombol yang memang tidak memakai klik
  addEventListener('pointercancel', () => { tekan = null; }, true);
  addEventListener('pointerup', e => { const k = tekan; tekan = null; if (!k || Math.hypot(e.clientX - k.x, e.clientY - k.y) > 10 || performance.now() - k.t > 600) return; tunggu.push(setTimeout(() => { if (++gagal >= 4) { gagal = 0; lapor('tombol mati', 'Tombol ditekan empat kali tanpa hasil: ' + k.nama); } }, 700)); }, true);
  addEventListener('click', e => { if (!(e.target instanceof Element && e.target.closest('button,a[href],input,label,select,summary'))) return; /* tombolnya keburu diganti: kliknya jatuh ke wadahnya, jadi tetap dihitung macet */ for (const t of tunggu) clearTimeout(t); tunggu = []; gagal = 0; }, true);

  // ---------- jari yang nyangkut ----------
  // Kabar "jari diangkat" (pointerup) kadang tidak sampai di HP: digeser sampai tepi layar, menarik stik berulang-ulang, atau layar berputar. Akibatnya stik dan tombol nyangkut.
  // Jari yang menempel dicatat dari dua jalur, pointer dan touch. Kalau menurut touch jarinya sudah tidak ada, game diberi pointercancel supaya melepasnya. Berlaku untuk semua game
  const tempel = new Map(); // pointerId -> { el, t, x, y, s: nomor jari di touch }
  const lepaskan = id => { const h = tempel.get(id); if (!h) return; tempel.delete(id); (h.el.isConnected ? h.el : document.body).dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: false, clientX: h.x, clientY: h.y })); };
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !e.isTrusted || !(e.target instanceof Element)) return; if (e.isPrimary) for (const id of [...tempel.keys()]) lepaskan(id); tempel.set(e.pointerId, { el: e.target, t: performance.now(), x: e.clientX, y: e.clientY, s: null }); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => tempel.delete(e.pointerId), true);
  const periksaJari = e => {
    if (e.type === 'touchstart') for (const t of e.changedTouches) { let h = null, d = 30; for (const x of tempel.values()) { const q = Math.hypot(x.x - t.clientX, x.y - t.clientY); if (x.s === null && q < d) { d = q; h = x; } } if (h) h.s = t.identifier; }
    if (!tempel.size) return; const ada = new Set([...e.touches].map(t => t.identifier)), w = performance.now(), mati = [...tempel].filter(([, h]) => h.s !== null ? !ada.has(h.s) : !ada.size && w - h.t > 80);
    if (mati.length) setTimeout(() => { for (const [id, h] of mati) if (tempel.get(id) === h) lepaskan(id); }, 50); // pointerup yang sah diberi kesempatan dulu
  };
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, periksaJari, { capture: true, passive: true });

  // ---------- pesan kecil ----------
  let pil = null, pilT = 0;
  function kabar(teks, lama = 3600) {
    if (!pil) { const css = document.createElement('style'); css.textContent = '#jagapil{position:fixed;z-index:95;left:50%;top:max(10px,var(--tepi-atas,env(safe-area-inset-top)));transform:translate(-50%,-160%);max-width:min(430px,calc(100vw - 28px));padding:11px 20px;border-radius:99px;background:#2a0c09f5;color:#fff3ec;font:500 15px/1.3 -apple-system,"Segoe UI",Roboto,system-ui,sans-serif;text-align:center;text-wrap:balance;pointer-events:none;box-shadow:inset 0 0 0 1px #ffb08a40,0 10px 34px #0006;transition:transform .22s cubic-bezier(.2,.9,.3,1.2);visibility:hidden}#jagapil.on{transform:translate(-50%,0);visibility:visible}'; document.head.append(css); pil = document.createElement('div'); pil.id = 'jagapil'; pil.setAttribute('role', 'status'); document.body.append(pil); }
    pil.textContent = teks; void pil.offsetWidth; pil.classList.add('on'); clearTimeout(pilT); pilT = setTimeout(() => pil.classList.remove('on'), lama);
  }

  // ---------- tanpa internet ----------
  // sw.js menyimpan file yang pernah dibuka. File yang terlanjur dimuat sebelum sw.js bangun dititipkan lewat pesan
  if ('serviceWorker' in navigator && isSecureContext && !LOKAL) {
    const titip = async () => { try { const r = await navigator.serviceWorker.ready; r.active.postMessage({ t: 'simpan', halaman: location.origin + location.pathname, urls: [...new Set(performance.getEntriesByType('resource').map(x => x.name))].slice(0, 400) }); } catch { /* tidak apa-apa */ } };
    addEventListener('load', () => { navigator.serviceWorker.register(new URL('sw.js', SELF.src).href).then(() => setTimeout(titip, 2500)).catch(() => {}); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) titip(); });
  }
  const putus = () => kabar(DIR === 'depan' ? 'Tanpa internet. Game yang pernah kamu buka tetap bisa dimainkan.' : 'Tanpa internet. Lawan bot tetap bisa.');
  addEventListener('offline', putus); addEventListener('online', () => kabar('Internet nyambung lagi.', 2200)); if (navigator.onLine === false) addEventListener('load', () => setTimeout(putus, 700));
  return { lapor, kabar, dir: DIR };
})();
