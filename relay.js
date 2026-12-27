// Pengaturan sambungan antar-HP untuk semua game PeerJS. Isinya STUN (mencari jalan langsung) dan TURN (server perantara Metered).
// Browser selalu mencoba jalan langsung dulu; perantara hanya dipakai kalau gagal, misalnya beda WiFi dan beda rumah. Jatahnya 500 MB per bulan, habis = kembali hanya jalan langsung, tanpa tagihan.
// NAMA dan SANDI = satu credential di dasbor Metered (TURN Server > Credentials, label "game"). Memang terlihat di situs dan hanya berlaku untuk perantara; JANGAN memakai Secret Key akun. Kalau disalahgunakan: hapus credential itu, buat baru, ganti di sini, naikkan ?v= di kelima index.html.
const Relay = (() => {
  const NAMA = 'f46bd3d0c521c45af88cf59e', SANDI = 'U/Ea5uikfubY7hCy', H = 'global.relay.metered.ca';
  const ES = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  if (NAMA && SANDI) ES.iceServers.push({ urls: [`turn:${H}:80`, `turn:${H}:443`, `turns:${H}:443?transport=tcp`], username: NAMA, credential: SANDI });
  if (['localhost', '127.0.0.1'].includes(location.hostname) && /[?&]relay=1/.test(location.search)) ES.iceTransportPolicy = 'relay'; // ?relay=1 di laptop = jalan langsung dimatikan, untuk mengetes
  return { ES };
})();
