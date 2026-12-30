// Skin Phoenix: jala senjata, sayap, burung, dan gambar apinya. Bahannya dari tools/potong-phoenix.js, baru dimuat kalau ada yang memakai skin itu.
// Selama belum termuat, senjatanya digambar dengan balok bercorak seperti skin lain (Bentuk.senjata).
const Kulit = (() => {
  const VK = 1, { L, atlas: [AW, AT], jala: J } = KULIT_LETAK, B = Bentuk, { sin } = Math; const awal = []; let gl = null, minta = 0, tA = null, tR = null, V = null, siap = false; const M4 = new Float32Array(16), t1 = B.satuan(), t2 = B.satuan();
  const gambarnya = n => new Promise((ok, no) => { const g = new Image(); g.onload = () => ok(g); g.onerror = () => no(new Error('gagal memuat ' + n)); g.src = `gambar/${n}?v=${VK}`; });
  function tekstur(g, unit, pra) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pra); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && !pra) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t; }
  // g = konteks kartu grafis. Aman dipanggil berkali-kali; gagal = dicoba lagi pada panggilan berikutnya
  async function muat(g) {
    if (minta || !g) return; minta = 1; gl = g; for (const n of ['lambang', 'kobar', 'cakar']) { const q = new Image(); q.src = `gambar/phoenix-${n}.webp?v=1`; awal.push(q); } try {
      const [a, r, b] = await Promise.all([gambarnya('phoenix-atlas.webp'), gambarnya('phoenix-relief.webp'), fetch(`gambar/phoenix-senjata.bin?v=${VK}`).then(q => { if (!q.ok) throw new Error('jala ' + q.status); return q.arrayBuffer(); })]);
      tA = tekstur(a, 4, true); tR = tekstur(r, 5, false); V = J.map(j => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, p); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, j.o, j.v * 16), gl.STATIC_DRAW); for (const [k, n, tp, nm, of] of [[0, 4, gl.SHORT, false, 0], [1, 4, gl.BYTE, true, 8], [2, 2, gl.UNSIGNED_SHORT, false, 12]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, tp, nm, 16, of); } const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b, j.o + j.v * 16, j.i), gl.STATIC_DRAW); gl.bindVertexArray(null); let n = 0; return { v, b: j.b.map(([, c]) => { const o = [n * 2, c]; n += c; return o; }) }; });
      siap = B.kulit.siap = true;
    } catch (e) { minta = 0; console.warn(e.message); }
  }
  const kirim = (U, m) => { M4[0] = m[0]; M4[1] = m[1]; M4[2] = m[2]; M4[3] = 0; M4[4] = m[3]; M4[5] = m[4]; M4[6] = m[5]; M4[7] = 0; M4[8] = m[6]; M4[9] = m[7]; M4[10] = m[8]; M4[11] = 0; M4[12] = m[9]; M4[13] = m[10]; M4[14] = m[11]; M4[15] = 1; gl.uniformMatrix4fv(U.uM, false, M4); };
  // Sayap: lipat 0..1 = terlipat rapat (membidik), buka 0..1 = terbentang. s = sisi
  function letakSayap(q, s, T) { const h = q.pasang, b = q.sayap, l = q.lipat, kp = sin(T * (2.2 + 8 * b) - (s > 0 ? .1 : 0)) * (.035 + .20 * b) * (1 - l); B.salin(q.m, t2); B.geser(t2, s * h[0], h[1], h[2]); B.putar(t2, 2, -s * ((.42 + .66 * b) * (1 - l * .8) + kp)); B.putar(t2, 0, (.52 - .62 * b) + l * .30); B.putar(t2, 1, s * (.10 + .25 * b)); return t2; }
  /* D = K.jala: { m, amb, ada, panas, sayap, lipat, pompa, saja (hanya sayapnya), pasang, bs }. U = seragam yang sudah terpasang. teduh < 0 = baca bayangan */
  function lukis(D, U, T, kasar, bayang) {
    if (!siap || !D.length) return; const g = V[kasar ? 1 : 0]; gl.bindVertexArray(g.v); if (!bayang) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tA); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tR); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uA, 4); gl.uniform1i(U.uR, 5); }
    const gbr = (b, s) => { gl.uniform1f(U.uCermin, s); gl.drawElements(gl.TRIANGLES, g.b[b][1], gl.UNSIGNED_SHORT, g.b[b][0]); }, dua = b => { gl.frontFace(gl.CW); gbr(b, 1); gl.frontFace(gl.CCW); gbr(b, -1); };
    for (const q of D) {
      if (!bayang) { gl.uniform1i(U.uKe, q.amb | 0); gl.uniform1f(U.uPanas, q.panas || 0); gl.uniform1f(U.uAda, q.ada === undefined ? 1 : q.ada); } gl.uniform1f(U.uLentur, 0); gl.uniform1f(U.uBesar, 1);
      if (!q.saja) { kirim(U, q.m); dua(0); B.salin(q.m, t1); B.geser(t1, 0, 0, (q.pompa || 0) * .062); kirim(U, t1); dua(1); }
      if (q.bs > .03) { gl.disable(gl.CULL_FACE); gl.uniform1f(U.uBesar, q.bs); gl.uniform1f(U.uLentur, (.5 + 1.1 * q.sayap + sin(T * (2.2 + 8 * q.sayap) - 1.1) * (.15 + .8 * q.sayap)) * (1 - q.lipat)); for (const s of [1, -1]) { kirim(U, letakSayap(q, s, T)); gbr(2, s); } if (!bayang) gl.enable(gl.CULL_FACE); }
    }
  }
  // Gambar api dan bulu untuk percikan bertekstur: [x, y, lebar * 1024 + tinggi, lebar / tinggi]
  const S = {}; for (const k of ['depan', 'samping', 'letus', 'cakar', 'tiang', 'bulu', 'sayap', 'burung']) S[k] = [L[k][0], L[k][1], L[k][2] * 1024 + L[k][3], L[k][2] / L[k][3]];
  return { muat, lukis, S, L, get siap() { return siap; }, get atlas() { return tA; } };
})();
