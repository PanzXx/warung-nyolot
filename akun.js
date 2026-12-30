// Akun PhoenixArcade: username + PIN, dan progres semua game disimpan di Firebase.
// Dipakai halaman depan (login) dan tiap game (menyimpan; game online bisa membuka jendela masuk dan database langsung).
// Kalau file ini gagal dimuat, game tetap jalan seperti biasa.
// Konfigurasi ini memang publik. Yang menjaga data adalah aturan database (firebase-rules.json).
const Akun = (() => {
  const CONF = { apiKey: 'AIzaSyDZnoZJbvGn5HPLf4rSn2dREaO0uFYe-Ks', authDomain: 'warung-nyolot.firebaseapp.com', projectId: 'warung-nyolot', appId: '1:725370613818:web:28b0f084d22c12ab4d4503' };
  const DB = 'https://warung-nyolot-default-rtdb.asia-southeast1.firebasedatabase.app', SDK = 'https://www.gstatic.com/firebasejs/12.9.0/';
  const MAIL = '@pemain.warung-nyolot.firebaseapp.com', KEY = 'warung-akun', PROFIL = 'warung-profil', DEVICE = ['mute', 'mus', 'sfx', 'gfx', 'gfxFix'], SELF = document.currentScript; // DEVICE: pengaturan suara dan gambar tetap milik perangkat
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const obj = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
  const sum = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + '-' + h; };
  let me = null, loading = null;
  { const m = obj(read(KEY)); if (typeof m.uid === 'string' && typeof m.name === 'string') me = { uid: m.uid, name: m.name, seen: m.seen || {}, peran: m.peran }; }
  const keep = () => localStorage.setItem(KEY, JSON.stringify(me));

  // SDK Firebase baru diunduh kalau memang dipakai
  function sdk() {
    return loading ||= Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]).then(async ([A, U]) => {
      const app = A.initializeApp(CONF), auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] });
      await auth.authStateReady(); return { U, auth, app };
    }).catch(e => { loading = null; throw e; });
  }
  const mine = auth => { const u = auth.currentUser; if (!u || !me || u.uid !== me.uid) throw Object.assign(new Error('keluar'), { code: 'keluar' }); return u; };
  // Jalur mana pun di database lewat REST biasa (tidak memakai jatah 100 sambungan). Dipakai juga oleh sosial.js. e.status 401 = ditolak aturan
  const api = (path, method = 'GET', body) => method === 'GET' && me && path === 'roles/' + me.uid ? peran() : tanya(path, method, body);
  async function tanya(path, method, body) {
    const { auth } = await sdk(), u = mine(auth);
    const r = await fetch(`${DB}/${path}.json?auth=${await u.getIdToken()}`, { method, keepalive: method !== 'GET' && JSON.stringify(body || '').length < 30000, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw Object.assign(new Error('database ' + r.status), { status: r.status }); return r.json();
  }
  const call = async (path, method, body, root = 'players') => { const { auth } = await sdk(); return api(`${root}/${mine(auth).uid}${path && '/' + path}`, method, body); };

  // Database langsung (real-time) untuk game online. Dipisah dari call() karena tiap sambungan dihitung kuota
  let direct = null;
  const live = () => direct ||= Promise.all([sdk(), import(SDK + 'firebase-database.js')]).then(([{ auth, app }, D]) => ({ D, db: D.getDatabase(app, DB), uid: mine(auth).uid, name: me.name })).catch(e => { direct = null; throw e; });

  // Status akun, hanya bisa diisi dari Firebase Console. Jawaban terakhir diingat di perangkat, jadi tetap terbaca tanpa internet; begitu ada internet, jawaban server yang dipakai
  async function peran() {
    const u = me.uid, dulu = me.peran, jawab = tanya('roles/' + u, 'GET').then(v => { if (me && me.uid === u && (v || '') !== (me.peran || '')) { me.peran = v || ''; keep(); } return v; });
    if (!dulu) return jawab; jawab.catch(() => {});
    try { return await Promise.race([jawab, new Promise(r => setTimeout(r, navigator.onLine === false ? 0 : 2500, dulu))]); } catch (e) { if (e.code === 'keluar' || e.status) throw e; return dulu; }
  }
  let rank = null;
  const role = () => rank ||= (async () => { if (!me) throw new Error('belum masuk'); return peran(); })().catch(e => { rank = null; if (e.code === 'keluar') login(true); return null; });

  // Data akun jadi dasar. Rekor diambil yang terbesar, kostum digabung, supaya progres dari dua perangkat tidak saling hapus
  function blend(cloud, local, both) {
    const out = both ? { ...local, ...cloud } : { ...cloud }; for (const k of DEVICE) if (k in local) out[k] = local[k];
    if (!both) return out;
    if (Array.isArray(local.owned) && Array.isArray(cloud.owned)) out.owned = [...new Set([...cloud.owned, ...local.owned])];
    for (const n of ['cash', 'xp']) if (Number.isFinite(local[n]) && Number.isFinite(cloud[n])) out[n] = Math.max(local[n], cloud[n]);
    if (local.stat && cloud.stat) { out.stat = { ...cloud.stat }; for (const [n, v] of Object.entries(local.stat)) if (Number.isFinite(v)) out.stat[n] = Math.max(v, +cloud.stat[n] || 0); }
    if (local.rec && cloud.rec) {
      out.rec = { ...cloud.rec };
      for (const [k, a] of Object.entries(local.rec)) {
        const b = cloud.rec[k]; if (!a || !b) { if (a) out.rec[k] = a; continue; }
        const r = out.rec[k] = { ...((a.at || 0) > (b.at || 0) ? a : b) }; for (const n of ['w', 'l', 'd']) if (n in a || n in b) r[n] = Math.max(a[n] | 0, b[n] | 0);
      }
    }
    return out;
  }
  // Samakan satu game. mayWrite() ditanya tepat sebelum simpanan perangkat diganti. Hasil: 'sama', 'ganti', atau 'tunda'
  async function sync(key, mayWrite = () => true) {
    const cloud = await call('games/' + key), local = read(key), seen = me.seen[key] || {}, dirty = local != null && sum(local) !== seen.sum; let result = 'sama';
    let text = local;
    if (cloud && cloud.at !== seen.at) {
      text = JSON.stringify(blend(obj(cloud.data), obj(local), dirty)); if (!mayWrite()) return 'tunda';
      if (text !== local) { localStorage.setItem(key, text); result = 'ganti'; }
      if (!dirty) { me.seen[key] = { at: cloud.at, sum: sum(text) }; keep(); return result; }
    } else if (!dirty) return result;
    await call('games/' + key, 'PUT', { at: { '.sv': 'timestamp' }, data: text }); const at = await call(`games/${key}/at`);
    me.seen[key] = { at, sum: sum(text) }; keep(); return result;
  }

  const TEXT = { 'auth/email-already-in-use': 'Username itu sudah dipakai. Coba yang lain, atau pilih Masuk.', 'auth/invalid-credential': 'Username atau PIN salah.', 'auth/user-not-found': 'Username atau PIN salah.', 'auth/wrong-password': 'Username atau PIN salah.', 'auth/too-many-requests': 'Kebanyakan salah. Tunggu beberapa menit, lalu coba lagi.' };
  const why = e => TEXT[e && e.code] || 'Gagal tersambung. Cek internetmu, lalu coba lagi.';
  async function enter(fresh, name, pin, bring, keys) {
    const { U, auth } = await sdk(), { user } = await U[fresh ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword'](auth, name + MAIL, pin);
    if (!bring) for (const k of keys) localStorage.removeItem(k);
    me = { uid: user.uid, name, seen: {} }; keep(); await call('name', 'PUT', name).catch(() => {}); dispatchEvent(new Event('akun-ganti'));
  }
  async function leave(keys) {
    for (const k of keys) await sync(k); // simpan dulu; kalau gagal, tidak jadi keluar
    const { U, auth } = await sdk(); await U.signOut(auth); for (const k of keys) localStorage.removeItem(k); localStorage.removeItem(KEY); me = rank = null; dispatchEvent(new Event('akun-ganti'));
  }

  // ---------- di dalam game ----------
  const game = SELF && SELF.dataset.game; let push = () => {};
  if (game && me) {
    let touched = false, busy = false, frozen = false, last = null; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { once: true, capture: true });
    const run = async first => {
      if (busy || frozen || !first && read(game) === last) return; busy = true;
      try { const now = read(game), r = await sync(game, () => first && !touched); if (r === 'ganti') location.reload(); else if (r === 'tunda') frozen = true; /* digabung saat game dibuka lagi */ else last = now; } catch { /* dicoba lagi nanti */ }
      busy = false;
    };
    push = () => run(); run(true); setInterval(run, 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) run(); });
  }

  // ---------- jendela masuk ----------
  const CSS = `
#akun{--p:#210a08fa;--k:#3a1712;--t:#fff3ec;--t2:#cda79b;--i:#ff8a5c24;--g:#ffb39526;--s:#6b2415;color-scheme:dark;box-sizing:border-box;margin:auto;width:min(400px,100% - 24px);max-height:calc(100dvh - 20px);padding:20px;border:0;border-radius:34px;background:var(--p);color:var(--t);box-shadow:inset 0 0 0 1px #ffb08a40,0 24px 70px #00000059;overflow:auto;scrollbar-width:none;font:400 16px/1.42 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;text-align:left;text-shadow:none;letter-spacing:normal}#akun::backdrop{background:#0006}#akun *{box-sizing:border-box;margin:0;font-family:inherit;text-transform:none;letter-spacing:inherit}
#akun header{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;padding-left:4px}#akun h2{color:var(--t);font-size:25px;font-weight:700;line-height:1.15;letter-spacing:-.02em;text-shadow:none;-webkit-text-stroke:0;overflow-wrap:anywhere}#akun #akunx{flex:none;width:44px;min-height:44px;padding:0;background:var(--i);color:var(--t);font-weight:500}
#akun form,#akunin{display:grid;gap:12px}#akun [hidden]{display:none!important}#akun .dua{display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:99px;background:var(--i)}#akun .dua button{min-height:40px;padding:0 6px;background:none;color:var(--t);font-size:15px}#akun .dua [aria-pressed=true]{background:var(--s);box-shadow:0 2px 8px #0000001f}
#akun button{min-height:50px;padding:0 20px;border:0;border-radius:99px;background:linear-gradient(#ea4a14,#b9150c);color:#fff;font-size:17px;font-weight:600;box-shadow:none;text-shadow:none;cursor:pointer;transition:transform .2s}#akun button:active{transform:scale(.97)}#akun button:disabled{opacity:.5}
#akun label{display:grid;gap:5px;padding:0 4px;font-size:14px;color:var(--t2)}#akun input:not([type=checkbox]){width:calc(100% + 8px);min-height:50px;margin:0 -4px;padding:0 17px;border:0;border-radius:17px;background:var(--k);color:var(--t);font-size:18px;font-weight:400;box-shadow:inset 0 0 0 1px var(--g)}#akun .cek{display:flex;align-items:center;gap:11px;font-size:15px;color:var(--t)}#akun .cek input{width:24px;height:24px;min-height:0;flex:none;accent-color:#ff5a2a}
#akun small{padding:0 4px;font-size:14px;line-height:1.4;color:var(--t2)}#akun #akunmsg{margin:12px 4px 0;font-size:15px}#akun #akunmsg:empty{margin:0}#akun #akunmsg.bad{color:#ff9186}#akun :focus-visible{outline:3px solid #ff5a2a;outline-offset:2px}
@media (max-height:480px) and (min-width:560px){#akun{width:min(560px,100% - 24px);padding:14px 18px}#akun header{margin-bottom:9px}#akun form{grid-template-columns:1fr 1fr;gap:9px 12px}#akun form>*{grid-column:1/-1}#akun form>label:not(.cek){grid-column:auto}#akun input:not([type=checkbox]){min-height:44px}#akun form>button{min-height:46px}#akun #akunmsg{margin-top:8px}}
@media (max-width:560px) and (orientation:portrait){#akun{margin-bottom:max(12px,env(safe-area-inset-bottom))}}`;
  const HTML = `<header><h2 id="akuntitle"></h2><button id="akunx" type="button" aria-label="Tutup">✕</button></header>
  <form id="akunform" novalidate>
    <div class="dua"><button type="button" data-fresh="1">Buat akun</button><button type="button" data-fresh="0">Sudah punya</button></div>
    <label>Username<input id="akunuser" maxlength="14" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
    <label>PIN 6 angka<input id="akunpin" type="password" inputmode="numeric" maxlength="6"></label>
    <label class="cek" id="akunbringbox"><input id="akunbring" type="checkbox" checked>Gabungkan progres di perangkat ini ke akunku</label>
    <small id="akunwarn">Tidak perlu email. Jangan pakai PIN ATM atau PIN HP. Catat PIN-nya, karena kalau lupa tidak bisa dipulihkan.</small>
    <button id="akungo"></button>
  </form>
  <div id="akunin"><p>Koin, kostum, dan rekormu ikut ke perangkat mana pun yang masuk dengan akun ini.</p><button id="akunout" type="button">Keluar</button></div>
  <p id="akunmsg" role="status"></p>`;
  // keys = nama simpanan semua game; done = dipanggil setelah berhasil masuk; look = dipanggil tiap tampilan berubah
  function panel(keys, { done = () => {}, look = () => {} } = {}) {
    keys = [...new Set([...keys, PROFIL])]; // level dan lencana ikut akun juga
    const $ = q => document.querySelector(q), box = document.createElement('dialog'), css = document.createElement('style'); css.textContent = CSS; box.id = 'akun'; box.setAttribute('aria-labelledby', 'akuntitle'); box.innerHTML = HTML; document.head.append(css); document.body.append(box);
    const form = $('#akunform'), msg = $('#akunmsg'), user = $('#akunuser'), pin = $('#akunpin'), bring = $('#akunbring'); let fresh = true;
    const has = () => keys.some(k => { const d = obj(read(k)); return d.cash > 0 || d.xp > 0 || (d.owned || []).length > 1 || Object.keys(d.rec || {}).length > 0; });
    const tell = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
    const draw = () => {
      look(); $('#akunin').hidden = !me; form.hidden = !!me; $('#akuntitle').textContent = me ? `Halo, ${me.name}` : fresh ? 'Buat akun' : 'Masuk';
      for (const b of box.querySelectorAll('[data-fresh]')) b.setAttribute('aria-pressed', fresh === (b.dataset.fresh === '1'));
      $('#akungo').textContent = fresh ? 'Buat akun' : 'Masuk'; pin.autocomplete = fresh ? 'new-password' : 'current-password'; $('#akunbringbox').hidden = fresh || !has(); $('#akunwarn').hidden = !fresh;
    };
    const expired = () => { me = rank = null; localStorage.removeItem(KEY); draw(); tell('Sesi habis. Masuk lagi, ya.', true); };
    const all = async () => { if (!me) return; tell('Menyimpan progres…'); try { for (const k of keys) await sync(k); tell('Progres semua game tersimpan.'); } catch (e) { if (e.code === 'keluar') expired(); else tell('Progres belum tersimpan. Cek internetmu.', true); } };
    const open = () => { if (!me) tell(''); draw(); box.showModal(); }; $('#akunx').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); };
    for (const b of box.querySelectorAll('[data-fresh]')) b.onclick = () => { fresh = b.dataset.fresh === '1'; tell(''); draw(); };
    const lockUi = v => { for (const b of box.querySelectorAll('button:not(#akunx)')) b.disabled = v; };
    form.onsubmit = async e => {
      e.preventDefault(); const n = user.value.trim().toLowerCase(), p = pin.value;
      if (!/^[a-z0-9_]{3,14}$/.test(n)) return tell('Username 3 sampai 14 huruf, angka, atau garis bawah.', true);
      if (!/^\d{6}$/.test(p)) return tell('PIN harus 6 angka.', true);
      if (fresh && (/^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p))) return tell('PIN itu gampang ditebak. Pakai yang lain.', true);
      lockUi(true); tell('Sebentar…');
      try { await enter(fresh, n, p, fresh || $('#akunbringbox').hidden || bring.checked, keys); pin.value = ''; draw(); await all(); done(); } catch (err) { tell(why(err), true); }
      lockUi(false);
    };
    $('#akunout').onclick = async () => { lockUi(true); tell('Menyimpan sebelum keluar…'); try { await leave(keys); fresh = false; draw(); tell('Sudah keluar. Progresmu aman di akun.'); } catch { tell('Belum bisa keluar karena progres terakhir belum tersimpan. Cek internetmu.', true); } lockUi(false); };
    return { open, draw, all, expired };
  }
  function page(keys) {
    const btn = document.querySelector('#akunbtn'), P = panel(keys, { look: () => { btn.textContent = me ? me.name : 'Masuk'; } });
    btn.onclick = P.open; P.draw(); P.all(); addEventListener('pageshow', e => { if (e.persisted) P.all(); });
  }
  // Masuk dari dalam game online. Setelah berhasil, halaman dimuat ulang supaya progres akunnya terpakai. expired = sesi lama sudah tidak berlaku
  let asked = null;
  async function login(expired) {
    asked ||= new Promise(ok => { if (typeof GAMES !== 'undefined') return ok(GAMES); const s = document.createElement('script'); s.src = new URL('games.js', SELF.src).href; s.onload = () => ok(GAMES); s.onerror = () => ok([]); document.head.append(s); })
      .then(list => panel([...new Set([game, ...list.map(g => g.save)])], { done: () => location.reload() }));
    const P = await asked; if (expired) P.expired(); P.open();
  }
  return { page, login, live, blend, role, api, sync, save: () => push(), get name() { return me && me.name; }, get uid() { return me && me.uid; } };
})();
