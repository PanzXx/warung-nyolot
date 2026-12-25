// Perekat: tombol menu, mode bot, room online, obrolan, dan dompet akun. Akun baru siap setelah akun.js jalan (script terakhir),
// jadi semuanya dibaca di dalam fungsi, dan mulai jalan di event load.
const App = (() => {
  const $ = q => document.querySelector(q), kodeUrl = (new URL(location.href).searchParams.get('room') || '').toUpperCase();
  let lepasPantau = null, mulai = false, nama = ['', ''], gaya = ['', ''], hadir = {}, sayLama = {}, mauLagi = [false, false], sedangGabung = false;
  const masukAkun = () => typeof Akun !== 'undefined' && !!Akun.name, gayaKu = () => { const s = Ui.saya(); return `${s.stik}.${s.muka}`; };
  function mainBot(lv) { keluarRoom(); Game.mulaiBot(lv, Ui.saya()); }

  // ---------- online ----------
  const kabar = t => { $('#online-status').textContent = t || ''; }, sebab = e => e && e.ramah ? e.message : /permission|denied/i.test(String(e && (e.code || e.message))) ? 'Server menolak. Pemilik situs perlu menerbitkan aturan database yang terbaru.' : 'Belum tersambung. Cek internetmu, lalu coba lagi.';
  function segarRoom() {
    const ada = Net.aktif && !sedangGabung, lawan = 1 - Net.mi; $('#online-pilih').hidden = ada; $('#online-room').hidden = !ada; if (typeof Sosial !== 'undefined') Sosial.room(ada && !Net.mi ? Net.kode : ''); if (!ada) return; $('#online-kode').textContent = Net.kode; const siapa = nama[lawan], a = $('#lawan-ava'); $('#online-salin').hidden = Net.mi === 1; $('#online-keluar').textContent = Net.mi ? 'Keluar room' : 'Tutup room'; a.classList.toggle('tunggu', !siapa); a.innerHTML = siapa ? Muka.face((gaya[lawan] || '.kasual').split('.')[1], 'sombong') : ''; $('#lawan-nama').textContent = siapa || 'Menunggu'; kabar(siapa ? 'Lawan sudah masuk. Siap-siap.' : 'Kirim link atau kode ini ke temanmu.');
  }
  // Main online butuh akun. Tamu diarahkan ke jendela masuk dulu
  function pastiMasuk() { if (masukAkun()) return true; kabar('Main online perlu akun. Tanpa email, cukup username dan PIN.'); if (typeof Akun !== 'undefined') Akun.login(); return false; }
  async function bikinRoom() { if (!pastiMasuk() || sedangGabung) return; sedangGabung = true; kabar('Menyiapkan room…'); try { bersih(); gaya[0] = gayaKu(); nama[0] = Akun.name; await Net.buat(Akun.name, gaya[0]); sedangGabung = false; pantauRoom(); segarRoom(); } catch (e) { sedangGabung = false; segarRoom(); kabar(sebab(e)); } }
  async function gabungRoom(k) { if (!pastiMasuk() || sedangGabung) return; sedangGabung = true; kabar('Mencari room…'); try { bersih(); const room = await Net.gabung(k, Akun.name, gayaKu()); nama = [room.hn, Akun.name]; gaya = [room.skin, gayaKu()]; sedangGabung = false; pantauRoom(); segarRoom(); } catch (e) { sedangGabung = false; segarRoom(); kabar(sebab(e)); } }
  function pantauRoom() {
    if (lepasPantau) lepasPantau();
    lepasPantau = Net.pantau({
      guest: v => { if (Net.mi === 0) { if (v && !mulai) setTimeout(cobaMulai, 1600); if (!v) { if (mulai) lawanPergi(); nama[1] = ''; } } segarRoom(); }, names: (i, n) => { if (n) nama[i] = n; segarRoom(); },
      skin: v => { if (Net.mi === 0 && v && Net.lawan) gaya[1] = v; segarRoom(); }, // ditulis tuan rumah waktu bikin room, lalu diganti tamu waktu masuk
      init: v => { mulai = true; mauLagi = [false, false]; const P = [0, 1].map(i => { const [stik, muka] = (gaya[i] || '').split('.'); return { nama: nama[i] || 'Lawan', stik: Skin.BY[stik] ? stik : Skin.START, muka: muka || 'kasual' }; }); P[Net.mi] = Ui.saya(); Game.mulaiOnline(v, P, Net.mi, Net.kode); },
      status: v => { if (v == null && Net.aktif && Net.mi === 1) lawanPergi(); }, win: v => { const cek = () => { if (!Net.aktif || !Game.G || Game.G.menang >= 0) return; if (Game.sibuk) setTimeout(cek, 400); else Game.paksaSelesai(v === Net.aku ? Net.mi : 1 - Net.mi, v === Net.aku ? 'Lawan tidak kembali' : 'Kamu terlalu lama hilang'); }; setTimeout(cek, 1500); }, presence: p => { hadir = p; cekKabur(); },
      say: o => { for (const [uid, s] of Object.entries(o)) { if (uid === Net.aku || !s || sayLama[uid] === s.t) continue; const awal = sayLama[uid] === undefined && !mulai; sayLama[uid] = s.t; if (awal) continue; if (s.i === 300) { mauLagi[1] = true; if (Ui.aktif === 's-hasil') $('#hasil-lagi').textContent = 'Lawan minta tanding ulang'; cobaUlang(); } else terima(s.i); } },
      shot: (n, rec) => Game.terimaTembakan(n, rec)
    });
    Game.onTembak = (tem, out) => { const G = out.G, rec = { by: Net.aku, dx: tem.dx, dy: tem.dy, v: tem.v, sx: tem.sx, sy: tem.sy, g: Net.kemas(G) }; if (tem.cx !== undefined) { rec.cx = tem.cx; rec.cy = tem.cy; } Net.tembak(rec, G.menang >= 0 ? '' : G.giliran === 0 ? Net.hostUid : Net.guestUid, G).catch(() => Ui.toast('Tembakanmu belum terkirim. Cek internetmu.', 3500)); };
  }
  function cobaMulai() { if (Net.mi === 0 && Net.lawan && !mulai) { mulai = true; Net.mulai(Aturan.baru()).catch(e => { mulai = false; kabar(sebab(e)); }); } }
  function cobaUlang() { if (Net.mi === 0 && mauLagi[0] && mauLagi[1]) Net.mulai(Aturan.baru()).catch(() => Ui.toast('Belum bisa mulai lagi. Coba sekali lagi.')); }
  function lawanPergi() { if (Game.G && Game.G.menang < 0) Game.paksaSelesai(Game.aku, 'Lawan keluar dari room'); else if (Ui.aktif === 's-hasil') { const b = $('#hasil-lagi'); b.disabled = true; b.textContent = 'Lawan sudah pergi'; } else if (Net.mi === 1) { keluarRoom(); segarRoom(); kabar('Room ditutup oleh temanmu.'); } }
  // Lawan putus lebih dari 40 detik waktu gilirannya: kemenangan boleh diambil
  function cekKabur() { const p = hadir[Net.lawan], G = Game.G; $('#kabur-btn').hidden = !(Game.mode === 'online' && G && G.menang < 0 && G.giliran !== Game.aku && p && p.off && Date.now() - p.off > 40000); }
  function bersih() { nama = ['', '']; gaya = ['', '']; hadir = {}; sayLama = {}; mauLagi = [false, false]; mulai = false; }
  function keluarRoom() { if (lepasPantau) { lepasPantau(); lepasPantau = null; } if (Net.aktif) { Net.keluar(); Dompet.bangun(); } bersih(); $('#kabur-btn').hidden = true; }

  // ---------- obrolan ----------
  function terima(i) { const s = Game.sapa(i, true); if (!s.teks) return; Ui.kata(1, s.teks, s.emote); if (s.meme) Sfx.meme(s.meme, .85); else Sfx.tik(); }
  function kirim(i) { $('#chat').hidden = true; const s = Game.sapa(i); Ui.kata(0, s.teks, s.emote); if (s.meme) Sfx.meme(s.meme, .85); if (Game.mode === 'online') Net.sapa(i); else if (Math.random() < .55) setTimeout(() => { if (Game.mode === 'bot') { const e = Math.random() < .5; terima(e ? 100 + Math.floor(Math.random() * Ui.EMOTE.length) : Math.floor(Math.random() * Ui.SAYS.length)); } }, 1100); }

  // ---------- jeda, hasil ----------
  const jeda = v => { $('#jeda').hidden = !v; Game.jeda = v; $('#jeda-suara').textContent = Sfx.on ? 'Matikan suara' : 'Nyalakan suara'; };
  function keMenu() { jeda(false); if (Game.mode === 'online' && Game.G && Game.G.menang < 0 && Net.lawan && typeof Sosial !== 'undefined') Sosial.kabur(Net.lawan); keluarRoom(); Game.reset(); Ui.bukaUtama(); }
  function lagi() { if (Game.mode !== 'online') return mainBot(Game.lv); mauLagi[0] = true; const b = $('#hasil-lagi'); b.disabled = true; b.textContent = 'Menunggu lawan…'; Net.sapa(300); cobaUlang(); }
  async function sambungDompet() { if (!masukAkun() || Dompet.online || Dompet.ditolak) return; try { Dompet.masuk(await Akun.live()); } catch { /* tetap main dengan saldo perangkat */ } }

  function init() {
    Gambar.init($('#game')); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { Gambar.size(); if (Game.G) Ui.kendali(false); }, 60); }); Game.pasangInput(); Ui.init({ bot: mainBot, online: segarRoom, tinggal: () => { keluarRoom(); kabar(''); } }); Ui.isiChat(kirim);
    const klik = (q, f) => $(q).addEventListener('click', f), kirimLink = async () => { const url = `${location.origin}${location.pathname}?room=${Net.kode}`, text = `Sini main bilyar kalau berani. Kode room: ${Net.kode}`; if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch { /* dibatalkan */ } return; } try { await navigator.clipboard.writeText(`${text} ${url}`); Ui.toast('Link disalin. Tempel di chat temanmu.'); } catch { Ui.toast(`Kirim kode ini: ${Net.kode}`, 4000); } };
    klik('#btn-menu', () => jeda(true)); klik('#jeda-lanjut', () => jeda(false)); klik('#jeda-keluar', keMenu); klik('#jeda-suara', () => { const v = !Sfx.on; Ui.Simpan.set('suara', v); Sfx.nyala(v); jeda(true); }); klik('#hasil-lagi', lagi); klik('#hasil-menu', keMenu); klik('#online-buat-btn', bikinRoom); klik('#online-gabung-btn', () => gabungRoom($('#online-kode-in').value.trim())); klik('#online-salin', kirimLink); klik('#online-keluar', () => { keluarRoom(); segarRoom(); kabar(''); }); klik('#kabur-btn', () => Net.menangKabur().catch(() => Ui.toast('Belum bisa. Coba lagi.'))); klik('#profil-masuk', () => { if (typeof Akun !== 'undefined') Akun.login(); });
    klik('#btn-chat', () => { $('#chat').hidden = !$('#chat').hidden; }); $('#chat').addEventListener('pointerdown', e => { if (e.target.id === 'chat') e.target.hidden = true; }); $('#online-kode-in').addEventListener('keydown', e => { if (e.key === 'Enter') gabungRoom(e.target.value.trim()); }); addEventListener('pointerdown', () => Sfx.unlock(), { capture: true });
    Sfx.nyala(Ui.Simpan.get().suara); Dompet.on(Ui.segar); requestAnimationFrame(Game.frame); Ui.bukaUtama(); if (document.fonts) document.fonts.ready.then(() => Gambar.size()); setInterval(cekKabur, 3000);
  }
  addEventListener('load', () => { init(); sambungDompet(); if (kodeUrl) { Ui.buka('s-online'); segarRoom(); $('#online-kode-in').value = kodeUrl; gabungRoom(kodeUrl); } }); addEventListener('pagehide', () => { if (Net.aktif) keluarRoom(); });
  return { mainBot, bikinRoom, gabungRoom, keMenu, sambungDompet };
})();
