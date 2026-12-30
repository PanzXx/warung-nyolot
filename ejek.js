// Ejekan kecil, dipakai semua game. Pasang: <script src="../ejek.js?v=3" defer></script> sebelum script game yang lain.
// Kotak kecil berisi muka dan satu kalimat. Tidak menggelapkan layar, tidak menutupi arena, dan tidak pernah menghalangi sentuhan.
// Letaknya bisa digeser tiap game lewat --ejek-atas dan --ejek-bawah di style.css game itu.
const Ejek = (() => {
  const doc = document, make = (t, c) => { const e = doc.createElement(t); if (c) e.className = c; return e; };
  const css = make('style'); css.textContent = `
.ejek{position:fixed;left:0;right:0;z-index:15;display:flex;justify-content:center;pointer-events:none;bottom:var(--ejek-bawah,calc(12px + var(--tepi-bawah,env(safe-area-inset-bottom))))}.ejek[hidden]{display:none}.ejek.atas{bottom:auto;top:var(--ejek-atas,calc(66px + var(--tepi-atas,env(safe-area-inset-top))))}.ejek.isi{position:absolute;z-index:40}
.ejek>div{display:flex;align-items:center;gap:9px;max-width:min(400px,56vw);padding:5px 14px 5px 6px;border-radius:15px;background:#14161ce8;color:#fff;box-shadow:0 3px 12px #0005;animation:ejekmasuk .18s ease-out both}.ejek.isi>div{max-width:92%}.ejek.bad>div{background:#8a1c29eb}.ejek>div.polos{padding-left:14px}
.ejek i{flex:none;width:34px;height:34px;border-radius:10px;overflow:hidden;background:#ffffff1f}.ejek i svg,.ejek i img{display:block;width:100%;height:100%;object-fit:cover}
.ejek p{margin:0;min-width:0;text-align:left;font-size:15px;line-height:1.2;font-weight:700;text-shadow:none;letter-spacing:0;text-transform:none}.ejek small{display:block;font-size:12px;line-height:1.25;font-weight:600;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ejek.pergi{opacity:0;transition:opacity .18s}@keyframes ejekmasuk{from{opacity:0;transform:translateY(7px)}}
#over h2.vonis,#hasil h2.vonis{text-wrap:balance;overflow-wrap:anywhere}#over h2.vonis{font-size:clamp(23px,6dvh,32px);line-height:1.06;color:#b3142a}#over h2.vonis small{display:block;margin-bottom:3px;font:900 16px/1.2 Nunito,system-ui,sans-serif;color:#24140f}
@media (max-height:345px){#over .panel{gap:6px;padding:9px 12px}#over .btn{min-height:42px}#over h2.vonis{font-size:21px}.ejek p{font-size:14px}}
@media (prefers-reduced-motion:reduce){.ejek>div{animation:none}}`; doc.head.append(css);

  const box = make('div', 'ejek'); box.hidden = true; box.setAttribute('role', 'status'); doc.body.append(box); let t1 = 0, t2 = 0, home = null;
  // Lama tampil (detik) mengikuti panjang kalimat, supaya selalu sempat dibaca
  const time = text => Math.min(2.6, Math.max(1.6, 1 + String(text).length * .03));
  // who = kecil di atas kalimat. face = gambar muka. bad = aku yang diejek. at = 'atas' atau 'bawah'
  function show(text, { who = '', face = '', bad = false, at = '', sec = time(text), delay = 0 } = {}) {
    clearTimeout(t1); clearTimeout(t2); if (delay > 0) { hide(); t1 = setTimeout(show, delay, text, { who, face, bad, at, sec }); return; }
    box.hidden = true; void box.offsetWidth; box.className = `ejek${home ? ' isi' : ''}${bad ? ' bad' : ''}${at === 'atas' ? ' atas' : ''}`; box.textContent = ''; const d = make('div', face ? '' : 'polos'), p = make('p');
    if (face) { const i = make('i'); i.innerHTML = face; d.append(i); } if (who) { const s = make('small'); s.textContent = who; p.append(s); } p.append(String(text)); d.append(p); box.append(d); box.hidden = false;
    t1 = setTimeout(() => { box.classList.add('pergi'); t2 = setTimeout(hide, 200); }, Math.min(sec, 2.6) * 1000);
  }
  function hide() { clearTimeout(t1); clearTimeout(t2); box.hidden = true; }
  // Pindahkan ke dalam satu elemen (papan catur). null = selayar penuh
  function into(e) { home = e; (e || doc.body).append(box); }
  // Judul layar hasil: yang kalah langsung melihat ejekannya, bukan cuma "Kamu kalah"
  function verdict(h, title, text) { h.textContent = ''; h.classList.toggle('vonis', !!text); if (text) { const s = make('small'); s.textContent = title; h.append(s, text); } else h.textContent = title; }
  return { show, hide, into, time, verdict, get on() { return !box.hidden; } };
})();
