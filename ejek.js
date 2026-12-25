// Panggung ejekan, dipakai semua game. Pasang: <script src="../ejek.js?v=1" defer></script> sebelum script game yang lain.
// Pita besar dengan muka yang mengejek; latarnya digelapkan supaya mata ke situ. Tidak pernah menghalangi sentuhan.
// Game yang memanggilnya wajib menahan giliran berikutnya selama Ejek.time(teks), kecuali catur yang jamnya jalan terus.
const Ejek = (() => {
  const doc = document, make = (t, c) => { const e = doc.createElement(t); if (c) e.className = c; return e; };
  const css = make('style'); css.textContent = `
.ejek{position:fixed;inset:0;z-index:15;pointer-events:none;overflow:hidden;display:grid;align-items:center;container-type:size}.ejek[hidden]{display:none}.ejek.isi{position:absolute;z-index:40;border-radius:inherit}
.ejek::before{content:"";position:absolute;inset:0;background:linear-gradient(#170b0799 50%,#170b0700 74%);animation:ejekgelap .2s both}.ejek.bad::before{background:radial-gradient(ellipse at 50% 50%,#1c0608b3 25%,#5c0a16eb)}.ejek.bawah::before{background:linear-gradient(#5c0a1600 12%,#5c0a16d9 62%,#1c0608f2)}.ejek.isi::before{background:#170b0780}.ejek.ringan::before{display:none}
.ejek.bawah{align-items:end;padding-bottom:max(5cqh,var(--tepi-bawah,env(safe-area-inset-bottom)))}.ejek.atas{align-items:start;padding-top:max(82px,24cqh)}.ejek.ringan.atas{padding-top:max(82px,21cqh)}
.ejek>div{position:relative;display:flex;align-items:center;justify-content:center;gap:3cqw;margin:0 -4cqw;padding:2.6cqh 7cqw 3.2cqh;rotate:-2deg;background:#ffc526;color:#24140f;border:solid #24140f;border-width:5px 0;box-shadow:0 0 0 5px #fff6e2,0 14px 0 4px #24140f66;animation:ejekmasuk .3s cubic-bezier(.2,1.2,.4,1) both}
.ejek.bad>div{background:#dc2038;color:#fff}.ejek.isi>div{border-width:4px 0;box-shadow:0 0 0 3px #fff6e2;padding-block:12px}.ejek.ringan>div{background:#24140f;color:#fff6e2;border-width:0;box-shadow:0 0 0 3px #ffc526;padding-block:9px 11px}
.ejek i{flex:none;width:min(24cqh,17cqw,150px);aspect-ratio:1;border:4px solid #24140f;border-radius:22%;overflow:hidden;background:#fff6e2;rotate:-5deg;scale:1.12;animation:ejekmuka .42s .12s cubic-bezier(.2,1.6,.4,1) both,ejekgoyang .5s .6s infinite alternate ease-in-out}.ejek.isi i{width:min(19cqw,96px);border-width:3px}.ejek.isi>div{padding-inline:7.5cqw}.ejek.ringan i{width:min(17cqh,60px);border-width:3px;scale:1}
.ejek i svg{display:block;width:100%;height:100%}.ejek i.pic{border:0;border-radius:0;background:center/100% 100% no-repeat;overflow:visible}.ejek.isi i.pic{position:absolute;right:7cqw;bottom:calc(100% - 9cqw);width:23cqw;max-width:130px}
.ejek p{margin:0;min-width:0;text-align:center}.ejek small{display:block;font:900 min(5cqh,21px)/1.2 Nunito,system-ui,sans-serif}.ejek.isi small{font-size:clamp(14px,4.4cqw,20px)}.ejek.ringan small{display:none}
.ejek b{display:block;font:400 1em/.98 "Lilita One","Arial Black",sans-serif;text-wrap:balance}.ejek b span{display:inline-block;animation:ejekkata .2s calc(.16s + var(--k)*.07s) cubic-bezier(.2,1.4,.4,1) both}
.ejek.bad b{text-shadow:0 .055em 0 #24140f}.ejek.pergi{opacity:0;transition:opacity .22s}.ejek.pergi>div{translate:30% 0;transition:translate .22s ease-in}
@keyframes ejekgelap{from{opacity:0}}@keyframes ejekmasuk{from{translate:-105% 0}}@keyframes ejekmuka{from{scale:0;rotate:-50deg}}@keyframes ejekgoyang{to{rotate:5deg}}@keyframes ejekkata{from{scale:2.1;opacity:0}}
#over h2.vonis{font-size:clamp(25px,7dvh,38px);line-height:1.02;color:#b3142a;text-wrap:balance;overflow-wrap:anywhere}#over h2.vonis small{display:block;margin-bottom:3px;font:900 16px/1.2 Nunito,system-ui,sans-serif;color:#24140f}
@media (max-height:345px){#over .panel{gap:6px;padding:9px 12px}#over .btn{min-height:42px}#over h2.vonis{font-size:22px}}
@media (prefers-reduced-motion:reduce){.ejek *,.ejek::before{animation:none!important}}`; doc.head.append(css);

  const box = make('div', 'ejek'); box.hidden = true; box.setAttribute('role', 'status'); doc.body.append(box); let t1 = 0, t2 = 0, home = null;
  // Lama tampil (detik) mengikuti panjang kalimat, supaya selalu sempat dibaca
  const time = (text, bad) => Math.min(4.6, Math.max(2.5, 1.5 + String(text).length * .045) + (bad ? .5 : 0));
  // Huruf sebesar mungkin yang masih muat di pita
  function fit(b, light, at) { const W = box.clientWidth, H = box.clientHeight, inside = home, max = H * (light ? .2 : inside ? .46 : at === 'atas' ? .27 : at ? .37 : .44); let s = light ? Math.min(W * .055, H * .1, 44) : Math.min(W * (inside ? .125 : .115), H * (at === 'atas' ? .16 : .22), 128); const words = [...b.children]; for (; s > 15; s *= .94) { b.style.fontSize = s + 'px'; if (b.offsetHeight <= max && words.every(w => w.offsetWidth <= b.clientWidth + 1)) break; } }
  // who = kecil di atas kalimat. face = gambar SVG muka, pic = alamat gambar (bidak). bad = aku yang diejek. light = komentar kecil tanpa latar gelap. at = 'atas' atau 'bawah', supaya yang sedang joget tetap kelihatan
  function show(text, { who = '', face = '', pic = '', bad = false, light = false, at = '', sec = time(text, bad), delay = 0 } = {}) {
    clearTimeout(t1); clearTimeout(t2); if (delay > 0) { hide(); t1 = setTimeout(show, delay, text, { who, face, pic, bad, light, at, sec }); return; }
    box.hidden = true; box.className = `ejek${home ? ' isi' : ''}${bad ? ' bad' : ''}${light ? ' ringan' : ''}${at ? ' ' + at : ''}`; box.textContent = ''; const band = make('div'), p = make('p'), b = make('b');
    if (face) { const i = make('i'); i.innerHTML = face; band.append(i); } if (who) { const s = make('small'); s.textContent = who; p.append(s); }
    String(text).split(' ').forEach((w, k) => { const s = make('span'); s.style.setProperty('--k', k); s.textContent = w; b.append(k ? ' ' : '', s); }); p.append(b); band.append(p);
    if (pic) { const i = make('i', 'pic'); i.style.backgroundImage = `url("${pic}")`; band.append(i); } box.append(band); box.hidden = false; fit(b, light, at);
    if (bad && !light && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([50, 40, 110]);
    t1 = setTimeout(() => { box.classList.add('pergi'); t2 = setTimeout(hide, 240); }, sec * 1000);
  }
  function hide() { clearTimeout(t1); clearTimeout(t2); box.hidden = true; }
  // Pindahkan panggung ke dalam satu elemen (papan catur). null = selayar penuh
  function into(e) { home = e; (e || doc.body).append(box); }
  // Judul layar hasil: yang kalah langsung melihat ejekannya, bukan cuma "Kamu kalah"
  function verdict(h, title, text) { h.textContent = ''; h.classList.toggle('vonis', !!text); if (text) { const s = make('small'); s.textContent = title; h.append(s, text); } else h.textContent = title; }
  return { show, hide, into, time, verdict, get on() { return !box.hidden; } };
})();
