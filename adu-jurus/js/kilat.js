// Petir biru (Renzo): garis patah bercabang yang intinya putih, tepinya biru tua, menyambar sekejap lalu putus-putus dan hilang. Semuanya satu kali gambar.
// sambung(a, b, o) = satu sambaran. o = { l: tebal inti (meter), n: lama (detik), k: kasar (bagian dari panjangnya), cabang, w: warna, tumbuh: detik sampai ujungnya tiba, datar: merayap di lantai, ikut: f() -> [a, b] tiap bingkai }
// bola(p, r, kuat) = bola petir, dipanggil tiap bingkai selama ada. Ledakannya berupa sambaran, tidak pernah lingkaran yang membesar.
const Kilat = (() => {
  const { min, max, hypot, random, floor, sin, cos, PI } = Math, N = 17, MAKS = 92, NB = 6, BIRU = Object.assign([.16, .46, 1], { dingin: 1 }), rnd = (a, b) => a + random() * (b - a); let T, m, gP, gA, gW, mb, bA, bB, hemat = 0; const L = [], BL = [];
  function siap() {
    T = THREE; hemat = Mesin.mutu ? 0 : 1; if (m) { if (!m.parent) { Mesin.layar.add(m); Mesin.layar.add(mb); } return; }
    const g = new T.BufferGeometry(), I = [], V = MAKS * N * 2; gP = new T.BufferAttribute(new Float32Array(V * 3), 3).setUsage(T.DynamicDrawUsage); gA = new T.BufferAttribute(new Float32Array(V * 2), 2).setUsage(T.DynamicDrawUsage); gW = new T.BufferAttribute(new Float32Array(V * 3), 3).setUsage(T.DynamicDrawUsage);
    for (let q = 0; q < MAKS; q++) for (let i = 0; i < N; i++) for (let s = 0; s < 2; s++) { const v = (q * N + i) * 2 + s; gA.array[v * 2] = s * 2 - 1; if (i < N - 1 && !s) I.push(v, v + 1, v + 3, v, v + 3, v + 2); }
    g.setAttribute('position', gP); g.setAttribute('aA', gA); g.setAttribute('aW', gW); g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    m = new T.Mesh(g, Mesin.bahan('in vec2 aA; in vec3 aW; out vec2 vA; out vec3 vW; void main(){ vA=aA; vW=aW; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', 'in vec2 vA; in vec3 vW; out vec4 o; void main(){ float s=abs(vA.x),h=exp(-s*s*6.)*smoothstep(1.,.7,s),m=smoothstep(.44,.14,s),c=smoothstep(.23,.11,s); vec3 w=vW*vW*h*.62+vW*m*.72+vec3(.80,.94,1.)*c*1.15; float a=clamp(h*.72+m*.6+c,0.,1.)*vA.y; if(a<.008) discard; if(cetak.a>.5) w=vec3(c+m*.4); o=vec4(w*vA.y,a*.92); }', Efek.campur())); m.frustumCulled = false; m.renderOrder = 32; m.visible = false; m.layers.enable(1); Mesin.layar.add(m);
    // bola petir: inti putih, arus yang berputar di kulitnya, lidah api listrik di pinggirnya
    const q = new T.InstancedBufferGeometry(); q.instanceCount = 0; q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); bA = new T.InstancedBufferAttribute(new Float32Array(NB * 4), 4).setUsage(T.DynamicDrawUsage); bB = new T.InstancedBufferAttribute(new Float32Array(NB * 4), 4).setUsage(T.DynamicDrawUsage); q.setAttribute('bA', bA); q.setAttribute('bB', bB); q.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    mb = new T.Mesh(q, Mesin.bahan('in vec4 bA,bB; out vec2 q; out vec4 vB; void main(){ q=position.xy; vB=bB; vec4 p=viewMatrix*vec4(bA.xyz,1.); p.xy+=position.xy*bA.w*2.4; p.z+=bA.w*.9; gl_Position=projectionMatrix*p; }', `in vec2 q; in vec4 vB; out vec4 o; mat2 pt(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
      float arus(vec2 p){ return smoothstep(.055,.0,abs(riak(p)*.62+riak(p*2.3+4.)*.38-.5)); }
      void main(){ float r=length(q)*2.4,t=waktu,k=vB.a,z=sqrt(max(0.,1.-r*r)); vec2 p=q*2.4*(1.35-.5*z); float dl=smoothstep(1.02,.92,r);
        float a1=arus(pt(t*5.)*p*2.6+vec2(0.,t*7.)),a2=arus(pt(-t*7.)*p*3.7+vec2(t*9.,3.)),inti=exp(-r*r*5.2); float sd=atan(q.y,q.x)*2.5465,id=floor(sd+floor(t*26.)*1.7),f=abs(fract(sd)-.5),h=acak(vec2(id,floor(t*26.))),lid=smoothstep(.10,.0,abs(f-.5+.28*riak(vec2(r*6.,id+t*9.)))*r)*smoothstep(1.+1.35*h,.9,r)*step(.35,h)*step(.86,r);
        float kul=dl*smoothstep(.55,1.,r)*.55; vec3 w=vB.rgb*vB.rgb*(exp(-r*2.1)*1.5*smoothstep(2.4,1.5,r)+kul)+vB.rgb*(a1+a2)*dl*.8+vec3(.85,.96,1.)*(inti*1.5+a1*a2*dl+lid*.9+(a1+a2)*dl*.35); float a=clamp(inti+dl*.35+(a1+a2)*dl*.4+lid+exp(-r*2.1)*.35*smoothstep(2.4,1.5,r),0.,1.); o=vec4(w*k,a*k*.7); if(a*k<.006) discard; }`, Efek.campur())); mb.frustumCulled = false; mb.renderOrder = 31; mb.visible = false; mb.layers.enable(1); Mesin.layar.add(mb);
  }
  // Garis patah dari a ke b: titik tengahnya digeser berulang-ulang, makin halus makin kecil. Patahannya sengaja tajam
  function patah(P, a, b, k, datar) {
    const pj = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let c = 0; c < 3; c++) { P[c] = a[c]; P[(N - 1) * 3 + c] = b[c]; } let g = k * pj * .5;
    for (let s = N - 1; s > 1; s /= 2) { const h = s / 2; for (let i = h; i < N; i += s) for (let c = 0; c < 3; c++) P[i * 3 + c] = (P[(i - h) * 3 + c] + P[(i + h) * 3 + c]) / 2 + (datar && c === 1 ? 0 : rnd(-g, g)); g *= .56; } return pj;
  }
  // Satu susunan sambaran: batang, cabang, dan ranting. s0..s1 = urutan tumbuhnya dihitung dari pangkal
  function susun(p) {
    const S = p.S; let n = 0; const ambil = () => S[n] || (S[n] = { P: new Float32Array(N * 3), r: new Float32Array(N) }), isi = (a, b, l, al, s0, s1, k) => { const q = ambil(); n++; q.pj = patah(q.P, a, b, k, p.datar); q.l = l; q.al = al; q.s0 = s0; q.s1 = s1; for (let i = 0; i < N; i++) q.r[i] = random(); return q; };
    const induk = isi(p.a, p.b, p.l, 1, 0, 1, p.k), pecah = (q, banyak, sk) => { for (let c = 0; c < banyak; c++) { const i = floor(rnd(2, N - 4)), P = q.P, a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], d = [P[(N - 1) * 3] - P[0], P[(N - 1) * 3 + 1] - P[1], P[(N - 1) * 3 + 2] - P[2]], l = q.pj * rnd(.16, .42) * sk, j = hypot(...d) || 1, b = d.map((v, e) => a[e] + (v / j * .75 + (p.datar && e === 1 ? 0 : rnd(-.85, .85))) * l); if (p.datar) b[1] = p.a[1]; else if (b[1] < .02) b[1] = .02; const u = q.s0 + (q.s1 - q.s0) * i / (N - 1), t = isi(a, b, q.l * .58, q.al * .8, u, min(1, u + .35), p.k * 1.15); if (sk === 1 && random() < .4) pecah(t, 1, .8); } };
    if (p.cabang) pecah(induk, hemat ? floor(p.cabang / 2) : p.cabang, 1); p.ns = n; p.kd = rnd(.72, 1);
  }
  function sambung(a, b, o = {}) { if (!m) return null; if (L.length > (hemat ? 20 : 44)) L.shift(); const p = { t: 0, n: .16, l: .018, k: .30, cabang: 0, w: BIRU, tumbuh: 0, ulang: .045, j: 0, S: [], ...o, a: [...a], b: [...b] }; L.push(p); susun(p); return p; }
  // Merayap di lantai dari satu titik ke segala arah
  function rayap(x, z, r, n = 5, o = {}) { const g = rnd(0, 6.28), y = o.y || .035; for (let i = 0; i < (hemat ? n * .6 : n); i++) { const a = g + i / n * 2 * PI + rnd(-.4, .4), q = r * rnd(.55, 1); sambung([x + cos(a) * r * .06, y, z + sin(a) * r * .06], [x + cos(a) * q, y, z + sin(a) * q], { datar: 1, l: .012, k: .5, cabang: 2, n: rnd(.14, .28), tumbuh: .05, ...o }); } }
  // Dari langit ke satu titik
  function langit(x, z, k = 1, o = {}) { const y = o.y || 0, t = o.dari || 11; for (let i = 0; i < (k > 1.2 ? 3 : 2); i++) sambung([x + rnd(-1.6, 1.6), t, z + rnd(-1.6, 1.6)], [x + rnd(-.05, .05), y + .02, z + rnd(-.05, .05)], { l: (i ? .022 : .05) * k, k: .20, cabang: i ? 2 : 6, n: .26 + .1 * k, tumbuh: i ? 0 : .03, w: o.w || BIRU }); rayap(x, z, 1.5 * k, 5 + floor(2 * k), { y: y + .035 }); }
  // Sambaran kecil di antara dua titik badan, ikut bergerak bersama badannya
  function badan(V, n = 1, o = {}) { const K = ['dada', 'kepala', 'kanan', 'kiri', 'kakiK', 'kakiN', 'pinggul']; for (let i = 0; i < n; i++) { const p = K[floor(random() * 7)], q = K[floor(random() * 7)]; if (p === q) continue; const d = [rnd(-.16, .16), rnd(-.1, .16), rnd(-.16, .16)], e = [rnd(-.16, .16), rnd(-.1, .16), rnd(-.16, .16)], f = () => [V.T[p].map((v, c) => v + d[c]), V.T[q].map((v, c) => v + e[c])], [a, b] = f(); sambung(a, b, { l: .007, k: .42, n: rnd(.07, .15), cabang: 1, ikut: f, ...o }); } }
  function bola(p, r, kuat = 1, w = [.22, .56, 1]) { if (BL.length < NB) BL.push([p[0], p[1], p[2], r, ...w, kuat]); }
  function langkah(dt) {
    if (!m) return; const P = gP.array, A = gA.array, W = gW.array, e = Mesin.kamera.position; let q = 0;
    for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].n) L.splice(i, 1);
    for (const p of L) {
      let gx = 0, gy = 0, gz = 0; if (p.ikut) { const [a, b] = p.ikut(); p.a = a; p.b = b; if (!p.a0) p.a0 = a; } if ((p.j += dt) > p.ulang) { p.j = 0; susun(p); p.a0 = p.a; } else if (p.a0) { gx = p.a[0] - p.a0[0]; gy = p.a[1] - p.a0[1]; gz = p.a[2] - p.a0[2]; }
      const u = p.t / p.n, tb = p.tumbuh ? p.t / p.tumbuh : 2, nyala = (1 - u * u) * p.kd, putus = max(0, u - .5) * 1.5;
      for (let c = 0; c < p.ns && q < MAKS; c++, q++) {
        const S = p.S[c], X = S.P; for (let i = 0; i < N; i++) {
          const a = max(0, i - 1) * 3, b = min(N - 1, i + 1) * 3, x = X[i * 3] + gx, y = X[i * 3 + 1] + gy, z = X[i * 3 + 2] + gz, tx = X[b] - X[a], ty = X[b + 1] - X[a + 1], tz = X[b + 2] - X[a + 2], ex = e.x - x, ey = e.y - y, ez = e.z - z, jr = hypot(ex, ey, ez); let wx = ty * ez - tz * ey, wy = tz * ex - tx * ez, wz = tx * ey - ty * ex; const l = hypot(wx, wy, wz) || 1, f = i / (N - 1), s = S.s0 + (S.s1 - S.s0) * f, lc = c ? 1 - .82 * f : p.runcing ? 1 - .9 * f : .55 + .45 * sin(min(1, f * 1.02) * PI), lb = (max(S.l * lc * (1 - .45 * u), jr * .0007) * 5) / l, al = s > tb || S.r[i] < putus ? 0 : S.al * nyala;
          for (let k = 0; k < 2; k++) { const v = (q * N + i) * 2 + k, g = (k * 2 - 1) * lb; P[v * 3] = x + wx * g; P[v * 3 + 1] = y + wy * g; P[v * 3 + 2] = z + wz * g; A[v * 2 + 1] = al; W[v * 3] = p.w[0]; W[v * 3 + 1] = p.w[1]; W[v * 3 + 2] = p.w[2]; }
        }
      }
    }
    m.visible = q > 0; if (q) { m.geometry.setDrawRange(0, q * (N - 1) * 6); gP.needsUpdate = gA.needsUpdate = gW.needsUpdate = true; }
    mb.visible = BL.length > 0; mb.geometry.instanceCount = BL.length; BL.forEach((b, i) => { bA.setXYZW(i, b[0], b[1], b[2], b[3]); bB.setXYZW(i, b[4], b[5], b[6], b[7]); }); if (BL.length) bA.needsUpdate = bB.needsUpdate = true; BL.length = 0;
  }
  return { siap, langkah, sambung, rayap, langit, badan, bola, BIRU, bersih() { L.length = BL.length = 0; if (m) m.visible = mb.visible = false; }, get n() { return L.length; } };
})();
