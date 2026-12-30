// Tata letak layar permainan: tiap bagian bisa digeser, dibesarkan, dan dibuat samar. Milik perangkat, disimpan di Grafis.D.tata.
// Isinya { id: [geser x, geser y, ukuran, kejelasan] }; geseran memakai bagian dari lebar dan tinggi layar supaya tetap pas di layar lain.
const Tata = (() => {
  const NAMA = { stik: 'Joystick', 'b-tembak': 'Tembak', 'b-tembak2': 'Tembak kiri', 'b-bidik': 'Bidik', 'b-lompat': 'Lompat', 'b-luncur': 'Meluncur', 'b-kait': 'Kabel', 'b-isi': 'Isi peluru', 'b-j1': 'Jurus 1', 'b-j2': 'Jurus 2', 'b-ul': 'Pamungkas', bawah: 'Pilihan senjata', darah: 'Darah', atas: 'Skor', sudut: 'Jeda dan chat', kunci: 'Kabel dan jurus' };
  const el = id => document.getElementById(id), batas = (v, a, b) => Math.min(b, Math.max(a, v)); let T = {}, cadangan = '{}', pilih = '', jari = null, selesai = null;
  const sah = d => { const o = {}; for (const k in NAMA) { const v = d && d[k]; if (Array.isArray(v) && v.length === 4 && v.every(Number.isFinite)) o[k] = [batas(v[0], -1, 1), batas(v[1], -1, 1), batas(v[2], .6, 1.8), batas(v[3], .15, 1)]; } return o; };
  const muat = t => { try { T = sah(JSON.parse(t)); } catch { T = {}; } };
  function terap() { for (const k in NAMA) { const e = el(k), v = T[k], s = e.style; if (!v) { for (const n of ['--dx', '--dy', '--sk', '--op']) s.removeProperty(n); continue; } s.setProperty('--dx', (v[0] * innerWidth).toFixed(1) + 'px'); s.setProperty('--dy', (v[1] * innerHeight).toFixed(1) + 'px'); s.setProperty('--sk', v[2]); if (v[3] < 1 || !polos(k)) s.setProperty('--op', v[3]); else s.removeProperty('--op'); } }
  // Tombol dan joystick punya kejelasan bersama di Setelan; bagian lain bawaannya penuh
  const polos = k => !k.startsWith('b-') && k !== 'stik', baru = k => [0, 0, 1, polos(k) ? 1 : Grafis.D.bayang / 100], skala = k => T[k] ? T[k][2] : 1;
  function segar() { for (const k in NAMA) el(k).classList.toggle('dipilih', k === pilih); const v = pilih ? T[pilih] || baru(pilih) : null; teks('#tata-nama', pilih ? NAMA[pilih] : 'Ketuk satu bagian, lalu geser'); for (const [id, n] of [['#tata-besar', 2], ['#tata-pekat', 3]]) { const e = $(id); e.disabled = !v; e.value = v ? Math.round(v[n] * 100) : 100; teks(e.nextElementSibling, v ? e.value + '%' : ''); } $('#tata-satu').disabled = !pilih || !T[pilih]; }
  const ubah = f => { if (!pilih) return; const v = T[pilih] || (T[pilih] = baru(pilih)); f(v); terap(); segar(); };
  // Yang dikenai = bagian terkecil di bawah jari, supaya tombol kecil di atas yang besar tetap bisa diambil
  function kena(x, y) { let b = '', n = 1e9; for (const k in NAMA) { const r = el(k).getBoundingClientRect(), a = r.width * r.height; if (a && x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6 && a < n) { n = a; b = k; } } return b; }
  const W = $('#tata'), P = $('#tata-panel');
  W.addEventListener('pointerdown', e => { if (e.target.closest('button,input')) return; e.preventDefault(); if (e.target.closest('#tata-panel')) { const r = P.getBoundingClientRect(); jari = { id: e.pointerId, panel: 1, x: e.clientX - r.left, y: e.clientY - r.top }; } else { pilih = kena(e.clientX, e.clientY); segar(); jari = pilih ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; } if (jari) try { W.setPointerCapture(e.pointerId); } catch { /* jarinya sudah lepas */ } });
  W.addEventListener('pointermove', e => {
    if (!jari || e.pointerId !== jari.id) return; if (jari.panel) { const r = P.getBoundingClientRect(); P.style.translate = 'none'; P.style.left = batas(e.clientX - jari.x, 0, innerWidth - r.width) + 'px'; P.style.top = batas(e.clientY - jari.y, 0, innerHeight - r.height) + 'px'; return; }
    const r = el(pilih).getBoundingClientRect(), dx = batas(e.clientX - jari.x, 4 - r.left, innerWidth - 4 - r.right), dy = batas(e.clientY - jari.y, 4 - r.top, innerHeight - 4 - r.bottom); jari.x += dx; jari.y += dy; ubah(v => { v[0] += dx / innerWidth; v[1] += dy / innerHeight; });
  });
  for (const n of ['pointerup', 'pointercancel']) W.addEventListener(n, () => { jari = null; });
  $('#tata-besar').oninput = e => ubah(v => { v[2] = e.target.value / 100; }); $('#tata-pekat').oninput = e => ubah(v => { v[3] = e.target.value / 100; });
  $('#tata-satu').onclick = () => { delete T[pilih]; terap(); segar(); }; $('#tata-semua').onclick = () => { T = {}; terap(); segar(); };
  const tutup = simpan => { if (simpan) { Grafis.D.tata = JSON.stringify(T); Grafis.simpan(); } else muat(cadangan); pilih = ''; segar(); W.hidden = true; $('#hud').classList.remove('atur'); terap(); Kontrol.rupa(); const f = selesai; selesai = null; if (f) f(); };
  $('#tata-batal').onclick = () => tutup(false); $('#tata-simpan').onclick = () => { tutup(true); toast('Letaknya disimpan'); };
  function buka(f) { selesai = f; cadangan = JSON.stringify(T); pilih = ''; P.style.translate = P.style.left = P.style.top = ''; W.hidden = false; $('#hud').classList.add('atur'); terap(); segar(); }
  muat(Grafis.D.tata); terap(); addEventListener('resize', terap);
  return { buka, tutup, terap, skala };
})();
