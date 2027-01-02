// Main tanpa internet. File yang pernah dibuka disimpan di perangkat, jadi game yang pernah dimainkan bisa dibuka lagi tanpa sinyal.
// Halaman: internet dulu, simpanan kalau gagal atau lebih dari 4 detik. File lain: simpanan dulu, lalu diperbarui diam-diam di belakang. Halaman selalu ditanyakan ulang ke server (no-cache), karena GitHub menyuruh browser menahannya 10 menit.
// Database, login, dan sambungan antarpemain tidak pernah disimpan. Kalau cara menyimpannya berubah, naikkan angka di NAMA.
const NAMA = 'warung-1', AKAR = new URL('./', self.location).href;
const LUAR = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net\/npm|www\.gstatic\.com\/firebasejs)\//, TETAP = /\.(mp3|wasm|png|jpg|woff2)$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('warung-') && n !== NAMA) await caches.delete(n); { const c = await caches.open(NAMA); for (const k of await c.keys()) if (/\/(penalti|tembus-tembok|ular-tangga|layangan|adidaya|street-rivals)\//.test(k.url)) await c.delete(k); } /* game yang sudah dihapus */ await self.clients.claim(); })()));

const polos = u => { const x = new URL(u); x.search = x.hash = ''; x.pathname = x.pathname.replace(/index\.html$/, ''); return x.href; }; // ?room= dan sejenisnya bukan halaman yang berbeda
const boleh = u => u.startsWith(AKAR) && !/\/sw\.js/.test(u) || LUAR.test(u);
const ambil = u => fetch(u, u.startsWith(AKAR) ? {} : { mode: 'cors', credentials: 'omit' }); // file dari luar diminta terbuka, supaya ukurannya dihitung wajar

async function simpan(kunci, res) {
  if (!res || res.status !== 200) return; const c = await caches.open(NAMA); await c.put(kunci, res);
  if (kunci.startsWith(AKAR) && kunci.includes('?')) for (const k of await c.keys(kunci, { ignoreSearch: true })) if (k.url !== kunci) await c.delete(k); // versi lama dibuang
}
async function halaman(e) {
  const k = polos(e.request.url), lama = caches.match(k), baru = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.status === 200) e.waitUntil(simpan(k, r.clone())); return r; });
  try { return await Promise.race([baru, new Promise((_, gagal) => setTimeout(async () => { if (await lama) gagal(new Error('lambat')); }, 4000))]); } catch {
    baru.catch(() => {}); return await lama || new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Belum tersimpan</title><body style="min-height:100vh;margin:0;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;box-sizing:border-box;background:#0c0304;color:#fff3ec;text-align:center;font:400 17px/1.45 system-ui,sans-serif"><h1 style="margin:0;font-size:32px;letter-spacing:-.02em">Belum tersimpan</h1><p style="margin:0;max-width:22em;color:#cda79b">Buka game ini sekali saat ada internet. Setelah itu bisa dimainkan tanpa sinyal.</p><a style="color:#ffab78" href="' + AKAR + '">Kembali ke PhoenixArcade</a>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
}
async function berkas(e) {
  const u = e.request.url, ada = await caches.match(u); if (ada && (TETAP.test(new URL(u).pathname) || !u.startsWith(AKAR) && !u.includes('googleapis'))) return ada;
  const baru = ambil(u).then(async r => { if (r.status === 200) await simpan(u, r.clone()); return r; });
  if (ada) { e.waitUntil(baru.catch(() => {})); return ada; } try { return await baru; } catch (x) { const mirip = u.startsWith(AKAR) && await caches.match(u, { ignoreSearch: true }); if (mirip) return mirip; throw x; }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url; if (r.method !== 'GET' || r.headers.has('range') || !boleh(u)) return;
  if (r.mode === 'navigate') e.respondWith(halaman(e)); else e.respondWith(berkas(e));
});
// Notifikasi undangan ditekan: pakai jendela yang sudah terbuka, atau buka yang baru
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = String((e.notification.data || {}).url || AKAR); if (!u.startsWith(AKAR)) return;
  e.waitUntil((async () => { const L = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = L.find(x => x.frameType === 'top-level') || L[0]; if (c) { try { await c.focus(); await c.navigate(u); return; } catch { /* buka jendela baru */ } } await self.clients.openWindow(u); })());
});
// Titipan dari jaga.js: halaman dan file yang dimuat sebelum sw.js mengambil alih
self.addEventListener('message', e => {
  const d = e.data || {}; if (d.t !== 'simpan' || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => { const daftar = [...new Set([polos(d.halaman), ...d.urls])].filter(boleh).slice(0, 400); for (let i = 0; i < daftar.length; i += 6) await Promise.all(daftar.slice(i, i + 6).map(async u => { if (await caches.match(u)) return; try { await simpan(u, await ambil(u)); } catch { /* dilewati */ } })); })());
});
