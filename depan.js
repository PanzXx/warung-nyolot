// Isi dan perilaku halaman depan: game yang ditonjolkan, daftar game, empat halaman (Game, Teman, Profil, Tentang), dan kaca. Isi Teman dan Profil dari profil.js.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = s => [...document.querySelectorAll(s)], akar = document.documentElement, buat = (t, c, teks) => { const e = document.createElement(t); if (c) e.className = c; if (teks) e.textContent = teks; return e; }, gambar = (src, c, l, t) => { const i = buat('img', c); i.alt = ''; i.width = l; i.height = t; i.decoding = 'async'; i.src = src; return i; };
  const V = '?v=5', hidup = !akar.matches('.android,.ringan') && !matchMedia('(prefers-reduced-motion:reduce)').matches; // sampul bergerak (cover.svg) hanya di perangkat yang kuat, selain itu cover.webp yang diam

  // ---------- daftar game ----------
  const [utama, ...lain] = GAMES, U = $('#unggulan'), isi = buat('div', 'isi'), seni = gambar(utama.dir + (hidup ? '/cover.svg' : '/cover.webp') + V, 'seni', 960, 540); U.href = utama.dir + '/';
  isi.append(buat('small', '', 'Terbaru'), buat('h2', '', utama.name), buat('p', '', utama.line), buat('span', 'mulai', 'Main')); U.append(seni, isi);
  for (const g of lain) {
    const li = buat('li'), a = buat('a'), gbr = buat('span', 'gbr'), app = buat('span', 'app'), t = buat('span'), im = gambar(`${g.dir}/cover.webp${V}`, '', 960, 540), ik = gambar(`${g.dir}/ikon.svg${V}`, 'ikon', 54, 54); im.loading = ik.loading = 'lazy';
    a.href = g.dir + '/'; gbr.append(im); t.append(buat('h3', '', g.name), buat('small', '', `${g.jenis}, ${g.info.toLowerCase()}`)); app.append(ik, t, buat('span', 'mulai', 'Main')); a.append(gbr, app, buat('p', '', g.line)); li.append(a); $('#games').append(li);
    if (hidup && matchMedia('(hover:hover)').matches) { let gerak = null; a.addEventListener('pointerenter', () => { gerak = gambar(`${g.dir}/cover.svg${V}`, '', 960, 540); gerak.style.opacity = 0; const e = gerak; e.onload = () => { e.style.opacity = 1; }; gbr.append(e); }); a.addEventListener('pointerleave', () => { const e = gerak; if (!e) return; e.style.opacity = 0; setTimeout(() => e.remove(), 320); }); }
  }
  try { const m = JSON.parse(localStorage.getItem('warung-akun')); if (m && typeof m.name === 'string') $('#akunbtn').textContent = m.name; } catch { /* belum punya akun */ }

  // ---------- halaman: #game, #teman, #profil, #tentang, #laporan ----------
  const HAL = ['game', 'teman', 'profil', 'tentang', 'laporan'], letak = {}; let kini = '';
  function buka() {
    const h = HAL.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'game'; if (h === kini) return; if (kini) { letak[kini] = scrollY; document.body.classList.add('pindah'); } kini = h;
    for (const s of $$('[data-hal]')) s.hidden = s.dataset.hal !== h; const t = h === 'laporan' ? 'profil' : h; $$('#tab a').forEach((a, i) => { const v = a.hash === '#' + t; if (v) { a.setAttribute('aria-current', 'page'); $('#tab').style.setProperty('--n', i); } else a.removeAttribute('aria-current'); });
    scrollTo(0, h === 'game' ? letak.game || 0 : 0); dispatchEvent(new CustomEvent('hal', { detail: h }));
  }
  history.scrollRestoration = 'manual'; addEventListener('hashchange', buka); buka(); window.Hal = { get kini() { return kini; } };
  // Phoenix: panggungnya pindah ke halaman yang sedang dibuka. Dimulai sesudah halaman tampil supaya tidak menahan muatnya
  const PG = { game: $('#hero'), tentang: $('#tentang-pg') }, burung = () => Phoenix.pindah(PG[kini] || null); addEventListener('hal', burung); burung(); addEventListener('load', () => setTimeout(() => Phoenix.mulai(), 120));
  const titikDi = (pg, e) => { const r = pg.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect(), x = e.detail ? e.clientX : b.x + b.width / 2, y = e.detail ? e.clientY : b.y + b.height / 2; Phoenix.kobar((x - r.x) / r.width, 1 - (y - r.y) / r.height); };
  // Tentang: phoenix berkobar dan guritanya melompat. Disentuh, atau sendiri tiap tujuh detik
  const gurita = $('#gurita'), lompat = () => { gurita.classList.remove('lompat'); void gurita.offsetWidth; gurita.classList.add('lompat'); }; gurita.addEventListener('animationend', e => { if (e.animationName === 'lompat') gurita.classList.remove('lompat'); });
  PG.game.addEventListener('click', e => titikDi(PG.game, e)); $('#sentuhburung').addEventListener('click', e => { titikDi(PG.tentang, e); lompat(); }); gurita.addEventListener('click', e => { titikDi(PG.tentang, e); lompat(); });
  let giliran = 0; addEventListener('hal', () => { clearInterval(giliran); if (kini === 'tentang') { setTimeout(lompat, 900); giliran = setInterval(() => { if (document.hidden) return; Phoenix.kobar(.5, .6); setTimeout(lompat, 260); }, 7000); } }); if (kini === 'tentang') dispatchEvent(new CustomEvent('hal', { detail: kini }));
  // Selama phoenix terlihat, bilah atas cukup logonya
  function warna() { const atas = kini === 'game' && (innerWidth < 700 || scrollY < PG.game.offsetHeight - 90); $('header').classList.toggle('atas', atas); }
  for (const e of ['scroll', 'resize', 'hal']) addEventListener(e, warna, { passive: true }); warna();
  $('#tab').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash === '#' + kini) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); } });

  // ---------- pindah ke game: gambar mana yang ikut terbang. Browser yang belum mendukung memakai pudar singkat ----------
  const kartu = [U, ...$$('#games a')], milik = u => kartu.find(a => u && new URL(u).pathname.startsWith(new URL(a.href).pathname)), terbang = (a, vt) => { if (!a || !vt) return; const im = $('.seni,.gbr', a); im.style.viewTransitionName = 'sampul'; const off = () => { im.style.viewTransitionName = ''; }; vt.finished.then(off, off); };
  addEventListener('pageswap', e => { if (e.viewTransition && e.activation) terbang(milik(e.activation.entry.url), e.viewTransition); });
  addEventListener('pagereveal', e => { if (e.viewTransition && window.navigation && navigation.activation && navigation.activation.from) terbang(milik(navigation.activation.from.url), e.viewTransition); });
  if (!('onpagereveal' in window)) for (const a of kartu) a.addEventListener('click', e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); document.body.classList.add('pergi'); setTimeout(() => { location.href = a.href; }, 160); });
  addEventListener('pageshow', () => document.body.classList.remove('pergi'));

  // Tanpa internet: game yang belum pernah dibuka diberi tanda
  async function tandai() { for (const a of kartu) { let ada = navigator.onLine !== false; if (!ada && 'caches' in window) ada = !!(await caches.match(a.href).catch(() => null)); (a === U ? a : a.parentNode).classList.toggle('jauh', !ada); } }
  for (const e of ['load', 'online', 'offline']) addEventListener(e, tandai);

  // ---------- kaca ----------
  // Tepi yang membiaskan, seperti lensa: peta geser dibuat seukuran tombolnya, lalu dipasang sebagai filter di backdrop-filter. Hanya Chromium yang bisa; yang lain memakai blur biasa dari depan.css
  if (akar.classList.contains('lensa')) {
    const NS = 'http://www.w3.org/2000/svg'; let no = 0;
    const pasang = el => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h || el.dataset.uk === w + 'x' + h) return; el.dataset.uk = w + 'x' + h; const R = h / 2, tebal = Math.min(17, h * .36), c = document.createElement('canvas'), q = c.getContext('2d'), D = q.createImageData(c.width = w, c.height = h);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.max(0, Math.abs(px) - (w / 2 - R)), jauh = Math.hypot(qx, py) || 1, dalam = R - jauh, t = Math.max(0, 1 - dalam / tebal), k = dalam < 0 ? 0 : t * t; D.data[i] = 128 - Math.sign(px) * qx / jauh * k * 127; D.data[i + 1] = 128 - py / jauh * k * 127; D.data[i + 2] = 128; D.data[i + 3] = 255; }
      q.putImageData(D, 0, 0); const id = 'lensa' + ++no, f = document.createElementNS(NS, 'filter'), I = document.createElementNS(NS, 'feImage'), G = document.createElementNS(NS, 'feDisplacementMap'); for (const [k, v] of Object.entries({ id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
      for (const [k, v] of Object.entries({ href: c.toDataURL(), x: 0, y: 0, width: w, height: h, result: 'p' })) I.setAttribute(k, v); for (const [k, v] of Object.entries({ in: 'SourceGraphic', in2: 'p', scale: 46, xChannelSelector: 'R', yChannelSelector: 'G' })) G.setAttribute(k, v); f.append(I, G); const lama = el.dataset.lensa && document.getElementById(el.dataset.lensa); if (lama) lama.remove(); el.dataset.lensa = id; $('#lensa').append(f); el.style.backdropFilter = `blur(5px) url(#${id}) saturate(1.7)`;
    };
    const mata = new ResizeObserver(L => { for (const x of L) pasang(x.target); }); const semua = () => { for (const el of $$('.kaca')) mata.observe(el); }; semua(); addEventListener('load', semua);
  }
  // Android: kalau geserannya ternyata berat, blur di bilah tab dimatikan. Diukur sekali dari 40 gambar pertama waktu digeser
  if (akar.matches('.android:not(.ringan)')) addEventListener('scroll', () => { let n = 0, t0 = 0, lambat = 0, dulu = 0; const ukur = t => { if (dulu && t - dulu > 24) lambat++; dulu = t; if (!n++) t0 = t; if (n < 40 && t - t0 < 1500) requestAnimationFrame(ukur); else if (lambat > n * .25) akar.classList.add('ringan'); }; requestAnimationFrame(ukur); }, { once: true, passive: true });
}
