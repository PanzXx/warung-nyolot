// Game yang wajib mendatar langsung tampil mendatar di HP, walaupun HP-nya dipegang tegak dan putar otomatisnya mati.
// Pasang di <head>, TANPA defer: <script src="../datar.js?v=2"></script>, sesudah tag meta dan manifest, sebelum font dan style.css.
// Caranya: di HP, halaman ini hanya jadi bingkai. Gamenya dibuka lagi di dalam <iframe> seukuran layar yang diputar 90 derajat selama layarnya tegak.
// Karena itu di dalam game semuanya tetap biasa: innerWidth, media query, vh, dan letak sentuhan sudah versi mendatar, jadi kode game tidak perlu tahu apa-apa.
// Di laptop bingkainya tidak dipakai. layar.js mengurus layar penuh, dari dalam bingkai ia memakai halaman luar.
window.Datar = (() => {
  const doc = document, root = doc.documentElement;

  // ---------- di dalam bingkai ----------
  if (window.name === 'datar' && parent !== window) {
    const luar = parent.Datar, u = new URL(location.href), ganti = history.replaceState.bind(history); u.searchParams.delete('datar'); ganti(history.state, '', u);
    // Alamat di luar ikut berubah, supaya ?room= yang sudah dipakai tidak dibuka lagi waktu halamannya dimuat ulang
    history.replaceState = (s, t, a) => { ganti(s, t, a); try { parent.history.replaceState(null, '', location.href); } catch { /* abaikan */ } };
    // Tautan membuka halaman penuh, bukan di dalam bingkainya
    addEventListener('click', e => { const a = e.target instanceof Element && e.target.closest('a[href]'); if (a && !a.target && !a.getAttribute('href').startsWith('#')) a.target = '_top'; }, true);
    // Papan ketik HP muncul tegak, jadi mengetiknya di kotak yang tegak juga. Fokus yang bukan dari jari (jendela baru dibuka) diabaikan
    let jari = null; addEventListener('pointerdown', e => { jari = e.target instanceof Element ? e.target : null; }, true);
    addEventListener('focusin', e => { const i = e.target; if (!luar.tegak || !i.matches('textarea,input:not([type=range],[type=checkbox],[type=radio],[type=button],[type=submit])')) return; i.blur(); if (jari && jari.closest('label,input,textarea')) { jari = null; luar.ketik(i); } });
    setTimeout(luar.pas); return { luar, tepi(t) { for (const [k, v] of Object.entries(t)) root.style.setProperty('--tepi-' + k, v + 'px'); } };
  }
  if (parent !== window || !matchMedia('(pointer: coarse)').matches) return {};

  // ---------- halaman luar ----------
  const warna = (doc.querySelector('meta[name=theme-color]') || {}).content || '#000', u = new URL(location.href); u.searchParams.set('datar', '1');
  // <plaintext> membuat sisa halaman ini dibaca sebagai tulisan biasa yang tersembunyi, jadi gamenya hanya jalan sekali, di dalam bingkai
  doc.write(`<style>html,body{margin:0;height:100%;overflow:hidden;background:${warna};overscroll-behavior:none;-webkit-text-size-adjust:100%}#bingkai{position:fixed;inset:0;overflow:hidden}#bingkai iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:${warna}}#ukurtepi{position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#ketik{position:fixed;inset:0;z-index:2;background:#0008}#ketik[hidden]{display:none}#ketik form{display:grid;gap:10px;padding:calc(16px + env(safe-area-inset-top)) 16px 18px;background:#210a08;color:#fff3ec;border-radius:0 0 28px 28px;font:400 16px/1.3 -apple-system,Roboto,system-ui,sans-serif}#ketik label{display:grid;gap:7px}#ketik input{box-sizing:border-box;width:100%;min-height:54px;padding:0 14px;border:0;border-radius:17px;background:#3a1712;color:#fff3ec;font:400 20px -apple-system,Roboto,system-ui,sans-serif}#ketik button{min-height:50px;border:0;border-radius:99px;background:linear-gradient(#ea4a14,#b9150c);color:#fff;font:600 17px -apple-system,Roboto,system-ui,sans-serif}</style>
<div id="bingkai"><iframe name="datar" title="${doc.title.replace(/[<"&]/g, '')}" allow="fullscreen; camera; autoplay; clipboard-write; web-share; screen-wake-lock; accelerometer; gyroscope" allowfullscreen></iframe></div><div id="ukurtepi"></div><div id="ketik" hidden><form><label><span></span><input></label><button>Oke</button></form></div><plaintext hidden>`);
  const q = s => doc.querySelector(s), kotak = q('#bingkai'), f = q('iframe'), papan = q('#ketik'); let tegak = false, tujuan = null; f.src = u.href;
  function pas() {
    if (!papan.hidden) return; const w = kotak.clientWidth, h = kotak.clientHeight, p = getComputedStyle(q('#ukurtepi')), [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(p['padding' + k]) || 0); if (!w || !h) return; tegak = h > w;
    Object.assign(f.style, tegak ? { width: h + 'px', height: w + 'px', transform: `translateX(${w}px) rotate(90deg)` } : { width: w + 'px', height: h + 'px', transform: 'none' });
    // Lekuk kamera ikut diputar: atas layar = kiri game
    try { const D = f.contentWindow.Datar; if (D && D.tepi) D.tepi(tegak ? { atas: r, kanan: b, bawah: l, kiri: t } : { atas: t, kanan: r, bawah: b, kiri: l }); } catch { /* bingkainya belum siap */ }
  }
  new ResizeObserver(pas).observe(kotak); f.addEventListener('load', () => { pas(); f.contentWindow.focus(); });

  // ---------- kotak ketik tegak ----------
  const isi = papan.querySelector('input'), tutup = () => { if (papan.hidden) return; papan.hidden = true; isi.blur(); const i = tujuan; tujuan = null; if (i) i.dispatchEvent(new i.ownerDocument.defaultView.Event('change', { bubbles: true })); pas(); };
  function ketik(i) {
    tujuan = i; const l = i.labels && i.labels[0]; papan.querySelector('span').textContent = (l ? [...l.childNodes].filter(n => n !== i).map(n => n.textContent).join(' ').trim() : '') || i.getAttribute('aria-label') || i.placeholder || 'Ketik di sini';
    for (const k of ['type', 'inputmode', 'maxlength', 'autocomplete', 'autocapitalize', 'placeholder']) { const v = i.getAttribute(k); if (v === null) isi.removeAttribute(k); else isi.setAttribute(k, v); } isi.spellcheck = false; isi.value = i.value; papan.hidden = false; isi.focus();
  }
  isi.oninput = () => { if (tujuan) { tujuan.value = isi.value; tujuan.dispatchEvent(new tujuan.ownerDocument.defaultView.Event('input', { bubbles: true })); } };
  papan.querySelector('form').onsubmit = e => { e.preventDefault(); tutup(); }; papan.onclick = e => { if (e.target === papan) tutup(); };
  pas(); return { pas, ketik, get tegak() { return tegak; }, get bingkai() { return f; } };
})();
