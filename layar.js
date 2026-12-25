// Layar penuh, dipakai halaman depan dan semua game. Pasang: <script src="../layar.js?v=3" defer></script> sebelum akun.js.
// Tambahkan data-putar untuk game yang wajib dimainkan mendatar. Di HP gamenya diputar oleh datar.js; di laptop yang jendelanya lebih tinggi daripada lebar, gamenya tertutup dan <html> berkelas `tegak`.
// Di dalam bingkai datar.js, layar penuh dan kunci arah diminta ke halaman luar (W).
// Browser selalu keluar dari layar penuh saat pindah halaman, jadi di sini masuk lagi pada sentuhan pertama.
// Di HP otomatis (kecuali pernah dimatikan), di laptop hanya kalau tombolnya pernah ditekan.
// iPhone tidak mengizinkan layar penuh lewat tombol. Gantinya "Tambah ke Layar Utama", yang memakai manifest.webmanifest.
const Layar = (() => {
  const doc = document, land = 'putar' in doc.currentScript.dataset, W = window.Datar && Datar.luar ? parent : window, D = W.document, root = D.documentElement, KEY = 'warung-layar', ask = root.requestFullscreen || root.webkitRequestFullscreen, bye = D.exitFullscreen || D.webkitExitFullscreen;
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
  function changed() { draw(); if (full()) { was = true; return; } if (!was) return; was = false; if (performance.now() - asked < 1500) return; setTimeout(() => { if (!leaving && !doc.hidden && !full()) keep('0'); }, 600); }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, changed);
  if (can && !app) for (const e of ['pointerup', 'keydown']) addEventListener(e, x => { const t = x.target; if (full() || !want() || fails > 2 || !(t instanceof Element) || t.closest('a[href],input,select,textarea,[data-layar],#putar') || x.key === 'Escape' || x.type === 'pointerup' && x.pointerType === 'mouse' && x.button) return; enter(); }, true);

  // ---------- tombol ----------
  const ICON = ['M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500', 'M9.500 4v5.500H4M20 9.500h-5.500V4M14.500 20v-5.500H20M4 14.500h5.500V20'], btn = doc.createElement('button');
  btn.type = 'button'; btn.dataset.layar = ''; btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>'; btn.onclick = toggle;
  function draw() { const f = full(); btn.querySelector('path').setAttribute('d', ICON[+f]); btn.lastChild.textContent = f ? 'Layar biasa' : 'Layar penuh'; }
  const css = doc.createElement('style'); css.textContent = `.layarduo{display:flex;flex-wrap:wrap;justify-content:center;column-gap:22px}button.more[data-layar]{border:0;padding:0;background:none;color:inherit;font:inherit;font-size:15px;cursor:pointer;box-shadow:none}
#layartips{margin:auto;width:min(380px,calc(100vw - 32px));padding:20px;border:4px solid #24140f;border-radius:20px;background:#fff6e2;color:#24140f;font:700 16px/1.45 Nunito,system-ui,sans-serif;box-shadow:0 7px 0 #24140f}#layartips::backdrop{background:#24140f99}#layartips h2{font:400 27px/1.1 "Lilita One","Arial Black",sans-serif;margin:0 0 8px}#layartips ol{margin:0 0 14px;padding-left:22px}#layartips li{margin:5px 0}#layartips p{margin:0 0 14px}
#layartips button{display:block;width:100%;min-height:48px;border:3px solid #24140f;border-radius:14px;background:#ffc526;color:#24140f;font:400 20px "Lilita One","Arial Black",sans-serif;box-shadow:0 4px 0 #24140f;cursor:pointer}`; doc.head.append(css); draw();
  if (!app && (can || iphone)) { const link = doc.querySelector('a.more'), spot = doc.querySelector('#layarbtn'); if (link) { const box = doc.createElement('div'); box.className = 'layarduo'; btn.className = 'more'; link.replaceWith(box); box.append(link, btn); } else if (spot) { btn.className = spot.className; spot.replaceWith(btn); btn.id = 'layarbtn'; } } else { const s = doc.querySelector('#layarbtn'); if (s) s.remove(); }

  // ---------- wajib mendatar ----------
  if (land) {
    const tall = matchMedia('(orientation:portrait)'), touch = mm('(pointer: coarse)'), gate = doc.createElement('div'); gate.id = 'putar'; gate.hidden = true; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'putarjudul');
    gate.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><g><rect x="35" y="12" width="50" height="96" rx="11" fill="#fff6e2" stroke="#24140f" stroke-width="6"/><rect x="43" y="24" width="34" height="68" rx="3" fill="#dc2038"/><circle cx="54" cy="52" r="4" fill="#24140f"/><circle cx="67" cy="52" r="4" fill="#24140f"/><path d="M52 69q8.500-9 17 0" fill="none" stroke="#24140f" stroke-width="4" stroke-linecap="round"/><path d="M54 100h12" stroke="#24140f" stroke-width="4" stroke-linecap="round"/></g></svg><h2 id="putarjudul">${touch ? 'Putar HP-mu dulu' : 'Lebarkan jendelanya dulu'}</h2><p></p><button type="button">Putar layar</button><a href="../">Semua game</a>`;
    const note = gate.querySelector('p'), go = gate.querySelector('button'), HINT = iphone ? 'Game ini dimainkan mendatar. Layarnya tidak ikut berputar? Buka Pusat Kontrol, lalu matikan kunci rotasi.' : touch ? 'Game ini dimainkan mendatar, biar lapangannya lega.' : 'Game ini dimainkan mendatar. Jendelanya harus lebih lebar daripada tinggi.'; note.textContent = HINT;
    go.hidden = !touch || !can || !(screen.orientation && screen.orientation.lock); go.onclick = async () => { keep('1'); fails = 0; if (!(full() ? await flat() : await enter())) note.textContent = 'HP-mu tidak bisa diputar otomatis. Nyalakan putar otomatis di setelan cepat, lalu miringkan HP-mu.'; };
    const check = () => { const t = tall.matches; if (gate.hidden === !t) return; gate.hidden = !t; doc.documentElement.classList.toggle('tegak', t); note.textContent = HINT; if (t && doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur(); dispatchEvent(new Event('resize')); };
    tall.addEventListener('change', check); addEventListener('keydown', e => { if (!gate.hidden && !gate.contains(e.target) && e.key !== 'Tab') e.stopImmediatePropagation(); }, true);
    css.textContent += `#putar{position:fixed;inset:0;z-index:90;display:grid;align-content:center;justify-items:center;gap:12px;padding:24px;background:#ffc526;color:#24140f;text-align:center;font:700 18px/1.4 Nunito,system-ui,sans-serif;touch-action:none}#putar[hidden]{display:none}#putar svg{width:min(46vw,190px);overflow:visible}#putar g{transform-origin:60px 60px;animation:putarhp 2.4s infinite cubic-bezier(.6,0,.3,1)}#putar h2{margin:0;font:400 clamp(30px,9vw,46px)/1.05 "Lilita One","Arial Black",sans-serif;color:#24140f;text-shadow:none;-webkit-text-stroke:0}#putar p{margin:0;max-width:21em;color:#24140f;text-shadow:none}#putar button{min-height:56px;padding:0 30px;border:4px solid #24140f;border-radius:16px;background:#dc2038;color:#fff;font:400 24px "Lilita One","Arial Black",sans-serif;box-shadow:0 5px 0 #24140f;cursor:pointer}#putar button[hidden]{display:none}#putar button:active{translate:0 4px;box-shadow:0 1px 0 #24140f}#putar a{display:grid;place-items:center;min-height:44px;padding:0 14px;color:#24140f}@keyframes putarhp{0%,18%{transform:rotate(0)}48%,82%{transform:rotate(-90deg)}100%{transform:rotate(0)}}@media (prefers-reduced-motion:reduce){#putar g{animation:none;transform:rotate(-90deg)}}`;
    doc.body.append(gate); check(); if (app) flat();
  }

  // ---------- petunjuk untuk iPhone ----------
  let box = null; function tips() {
    if (!box) { box = doc.createElement('dialog'); box.id = 'layartips'; box.innerHTML = '<h2>Layar penuh di iPhone</h2><p>Safari di iPhone tidak punya tombol layar penuh. Pasang dulu, sekali saja:</p><ol><li>Buka halaman ini di <b>Safari</b></li><li>Tekan tombol <b>Bagikan</b></li><li>Pilih <b>Tambah ke Layar Utama</b></li><li>Buka dari ikon barunya</li></ol><p>Progres di ikon itu terpisah dari Safari. Masuk akun supaya progresnya sama.</p><button type="button">Oke</button>'; box.querySelector('button').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); }; doc.body.append(box); }
    box.showModal();
  }
  return { toggle, tips, full, get app() { return app; } };
})();
