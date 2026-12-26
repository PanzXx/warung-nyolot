// Layar penuh, dipakai halaman depan dan semua game. Pasang: <script src="../layar.js?v=5" defer></script> sebelum akun.js.
// Tambahkan data-putar untuk game yang wajib dimainkan mendatar. Di HP gamenya diputar oleh datar.js; di laptop yang jendelanya lebih tinggi daripada lebar, gamenya tertutup dan <html> berkelas `tegak`.
// Di dalam bingkai datar.js, layar penuh dan kunci arah diminta ke halaman luar (W).
// Browser selalu keluar dari layar penuh saat pindah halaman, jadi di sini masuk lagi pada sentuhan pertama.
// Di HP otomatis (kecuali pernah dimatikan), di laptop hanya kalau tombolnya pernah ditekan.
// Game wajib mendatar di HP: layar penuh dan kunci arahnya selalu dicoba lagi pada sentuhan berikutnya, supaya HP-nya (bilah notifikasi, baterai) ikut mendatar, kecuali pemain menekan "Layar biasa".
// iPhone tidak mengizinkan layar penuh lewat tombol, dan tidak mengizinkan situs mengunci arah layar sama sekali. Gantinya "Tambah ke Layar Utama", yang memakai manifest.webmanifest.
const Layar = (() => {
  const doc = document, land = 'putar' in doc.currentScript.dataset, W = window.Datar && Datar.luar ? parent : window, D = W.document, root = D.documentElement, jari = matchMedia('(pointer: coarse)').matches, KEY = land && jari ? 'warung-layar-datar' : 'warung-layar', ask = root.requestFullscreen || root.webkitRequestFullscreen, bye = D.exitFullscreen || D.webkitExitFullscreen;
  const can = !!ask && !!(D.fullscreenEnabled || D.webkitFullscreenEnabled), full = () => !!(D.fullscreenElement || D.webkitFullscreenElement), mm = q => W.matchMedia(q).matches;
  const app = W.navigator.standalone === true || mm('(display-mode: standalone)') || !full() && mm('(display-mode: fullscreen)') && mm('(pointer: coarse)'), iphone = !can && /iPhone|iPod/.test(navigator.userAgent), home = !doc.querySelector('a.more');
  let pref = null; try { pref = localStorage.getItem(KEY); } catch { /* mode privat */ }
  const want = () => pref === '1' || pref !== '0' && !home && mm('(pointer: coarse)'), keep = v => { pref = v; try { localStorage.setItem(KEY, v); } catch { /* abaikan */ } };
  let was = false, asked = -9e9, leaving = false, fails = 0;

  // Kotak tanya (confirm) dari browser juga mengeluarkan layar penuh. Itu bukan kemauan pemain, jadi tidak dicatat sebagai "matikan"
  const sure = window.confirm; window.confirm = t => { asked = performance.now(); const r = sure.call(window, t); asked = performance.now(); return r; };
  addEventListener('pagehide', () => { leaving = true; }); addEventListener('pageshow', () => { leaving = false; });
  async function enter() { try { await ask.call(root, { navigationUI: 'hide' }); fails = 0; } catch { fails++; return false; } return land ? flat() : true; }
  // Kunci mendatar. Hanya bisa di Android dan hanya saat layar penuh; browser lain menolak, jadi pemain memutar HP-nya sendiri
  async function flat() { try { await W.screen.orientation.lock('landscape'); return true; } catch { return false; } }
  function toggle() { if (!can) { tips(); return; } if (full()) { keep('0'); was = false; bye.call(D); } else { keep('1'); fails = 0; enter(); } }
  function changed() { draw(); if (full()) { was = true; return; } if (!was) return; was = false; if (land && jari || performance.now() - asked < 1500) return; setTimeout(() => { if (!leaving && !doc.hidden && !full()) keep('0'); }, 600); }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, changed);
  if (can && !app) for (const e of ['pointerup', 'keydown']) addEventListener(e, x => { const t = x.target; if (full() || !want() || fails > 2 || !(t instanceof Element) || t.closest('a[href],input,select,textarea,button[data-layar],#putar') || x.key === 'Escape' || x.type === 'pointerup' && x.pointerType === 'mouse' && x.button) return; enter(); }, true);

  // Sudah layar penuh (atau dibuka dari Layar Utama) tapi HP-nya masih tegak: minta dikunci lagi
  const tegak = () => W.matchMedia('(orientation:portrait)').matches; let sibuk = false;
  if (land && jari && can) addEventListener('pointerup', async () => { if (sibuk || !tegak() || !(app || full()) || pref === '0') return; sibuk = true; if (!await flat() && app && !full() && fails < 3) await enter(); setTimeout(() => { sibuk = false; }, 1500); }, true);

  // ---------- tombol ----------
  const ICON = ['M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500', 'M9.500 4v5.500H4M20 9.500h-5.500V4M14.500 20v-5.500H20M4 14.500h5.500V20'], btn = doc.createElement('button');
  btn.type = 'button'; btn.dataset.layar = ''; btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>'; btn.onclick = toggle;
  function draw() { const f = full(); btn.querySelector('path').setAttribute('d', ICON[+f]); btn.lastChild.textContent = f ? 'Layar biasa' : 'Layar penuh'; }
  const css = doc.createElement('style'); css.textContent = `.layarduo{display:flex;flex-wrap:wrap;justify-content:center;column-gap:22px}button.more[data-layar]{border:0;padding:0;background:none;color:inherit;font:inherit;font-size:15px;cursor:pointer;box-shadow:none}
#layartips{--p:#f5f5f8fa;--t:#1d1d1f;--t2:#66666c;color-scheme:light dark;box-sizing:border-box;margin:auto;width:min(390px,calc(100vw - 24px));max-height:calc(100dvh - 20px);overflow:auto;scrollbar-width:none;padding:24px;border:0;border-radius:34px;background:var(--p);color:var(--t);font:400 16px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;text-align:left;box-shadow:inset 0 0 0 1px #ffffff40,0 24px 70px #00000059}@media (prefers-color-scheme:dark){#layartips{--p:#242428fa;--t:#f5f5f7;--t2:#a8a8ae}}#layartips::backdrop{background:#0006}#layartips h2{margin:0 0 8px;color:inherit;font:700 23px/1.15 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;letter-spacing:-.02em;text-shadow:none}#layartips ol{margin:0 0 14px;padding-left:22px}#layartips li{margin:6px 0}#layartips p{margin:0 0 14px;color:var(--t2)}
#layartips button{display:block;width:100%;min-height:50px;border:0;border-radius:99px;background:#0071e3;color:#fff;font:600 17px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;box-shadow:none;cursor:pointer}`; doc.head.append(css); draw();
  if (!app && (can || iphone)) { const link = doc.querySelector('a.more'), spot = doc.querySelector('#layarbtn'); if (link) { const box = doc.createElement('div'); box.className = 'layarduo'; btn.className = 'more'; link.replaceWith(box); box.append(link, btn); } else if (spot) { btn.className = spot.className; spot.replaceWith(btn); btn.id = 'layarbtn'; } } else { const s = doc.querySelector('#layarbtn'); if (s) s.remove(); }

  // ---------- wajib mendatar ----------
  if (land) {
    const tall = matchMedia('(orientation:portrait)'), touch = mm('(pointer: coarse)'), gate = doc.createElement('div'); gate.id = 'putar'; gate.hidden = true; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'putarjudul');
    gate.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><g><rect x="33" y="10" width="54" height="100" rx="14" fill="none" stroke="currentColor" stroke-width="5"/><rect x="50" y="17" width="20" height="5.500" rx="2.750" fill="currentColor"/><path d="M50 101h20" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></g></svg><h2 id="putarjudul">${touch ? 'Putar HP-mu' : 'Lebarkan jendelanya'}</h2><p></p><button type="button">Putar layar</button><a href="../">Semua game</a>`;
    const note = gate.querySelector('p'), go = gate.querySelector('button'), HINT = iphone ? 'Game ini dimainkan mendatar. Layarnya tidak ikut berputar? Buka Pusat Kontrol, lalu matikan kunci rotasi.' : touch ? 'Game ini dimainkan mendatar, biar lapangannya lega.' : 'Game ini dimainkan mendatar. Jendelanya harus lebih lebar daripada tinggi.'; note.textContent = HINT;
    go.hidden = !touch || !can || !(screen.orientation && screen.orientation.lock); go.onclick = async () => { keep('1'); fails = 0; if (!(full() ? await flat() : await enter())) note.textContent = 'HP-mu tidak bisa diputar otomatis. Nyalakan putar otomatis di setelan cepat, lalu miringkan HP-mu.'; };
    const check = () => { const t = tall.matches; if (gate.hidden === !t) return; gate.hidden = !t; doc.documentElement.classList.toggle('tegak', t); note.textContent = HINT; if (t && doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur(); dispatchEvent(new Event('resize')); };
    tall.addEventListener('change', check); addEventListener('keydown', e => { if (!gate.hidden && !gate.contains(e.target) && e.key !== 'Tab') e.stopImmediatePropagation(); }, true);
    css.textContent += `#putar{position:fixed;inset:0;z-index:90;display:grid;align-content:center;justify-items:center;gap:12px;padding:24px;background:#1c1c1e;color:#f5f5f7;text-align:center;font:400 17px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;touch-action:none}#putar[hidden]{display:none}#putar svg{width:min(34vw,130px);margin-bottom:8px;overflow:visible}#putar g{transform-origin:60px 60px;animation:putarhp 2.8s infinite cubic-bezier(.6,0,.3,1)}#putar h2{margin:0;color:inherit;font:700 clamp(26px,7vw,36px)/1.1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;letter-spacing:-.025em;text-shadow:none;-webkit-text-stroke:0}#putar p{margin:0;max-width:22em;color:#a8a8ae;text-shadow:none}#putar button{min-height:50px;margin-top:8px;padding:0 30px;border:0;border-radius:99px;background:#0071e3;color:#fff;font:600 17px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,system-ui,sans-serif;box-shadow:none;cursor:pointer}#putar button[hidden]{display:none}#putar button:active{transform:scale(.97)}#putar a{display:grid;place-items:center;min-height:44px;padding:0 14px;color:#409cff}@keyframes putarhp{0%,18%{transform:rotate(0)}48%,82%{transform:rotate(-90deg)}100%{transform:rotate(0)}}@media (prefers-reduced-motion:reduce){#putar g{animation:none;transform:rotate(-90deg)}}`;
    doc.body.append(gate); check(); if (app) flat();
  }

  // iPhone: hanya pemiliknya yang bisa memutar layarnya. Diberi tahu sekali saja
  if (land && iphone && tegak()) { let sudah = true; try { sudah = localStorage.getItem('warung-miring'); localStorage.setItem('warung-miring', '1'); } catch { /* mode privat */ } if (!sudah) { const n = doc.createElement('button'); n.type = 'button'; n.id = 'miring'; n.textContent = 'Mau HP-nya ikut landscape? Matikan kunci rotasi di Pusat Kontrol, lalu miringkan HP.'; css.textContent += '#miring{position:fixed;z-index:80;left:50%;bottom:calc(10px + var(--tepi-bawah,0px));transform:translateX(-50%);max-width:min(560px,calc(100vw - 24px));min-height:44px;padding:10px 18px;border:0;border-radius:22px;background:#29292df5;color:#f5f5f7;font:400 15px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 10px 34px #00000059}'; doc.body.append(n); n.onclick = () => n.remove(); setTimeout(() => n.remove(), 9000); } }

  // ---------- petunjuk untuk iPhone ----------
  let box = null; function tips() {
    if (!box) { box = doc.createElement('dialog'); box.id = 'layartips'; box.innerHTML = '<h2>Layar penuh di iPhone</h2><p>Safari di iPhone tidak punya tombol layar penuh. Pasang dulu, sekali saja:</p><ol><li>Buka halaman ini di <b>Safari</b></li><li>Tekan tombol <b>Bagikan</b></li><li>Pilih <b>Tambah ke Layar Utama</b></li><li>Buka dari ikon barunya</li></ol><p>Progres di ikon itu terpisah dari Safari. Masuk akun supaya progresnya sama.</p><button type="button">Oke</button>'; box.querySelector('button').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); }; doc.body.append(box); }
    box.showModal();
  }
  return { toggle, tips, full, get app() { return app; } };
})();
