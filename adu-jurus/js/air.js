// Air yang mengalir: pipa air lentur yang mengikuti jalur bebas (selendang, cambuk, sungai, air terjun). Seperti Benda: tiap bingkai ditaruh ulang (mulai, alir, selesai).
// alir(f, r, o): f(u) = titik [x, y, z] untuk u 0..1, r(u) = jari-jari meter, o = { w: warna, a: kepekatan 0..1, pj: panjang meter (kerapatan alirannya), pipih, n: jumlah ruas }
const Air = (() => {
  const { sin, cos, PI, hypot, min, max } = Math, MAKS = 14, R = 34, K = 9, NV = MAKS * R * K, W0 = [.26, .66, .98]; let T, m, gP, gN, gA, gW, n = 0;
  function siap() {
    T = THREE; if (m) { if (!m.parent) Mesin.layar.add(m); return; } const g = new T.BufferGeometry(), I = []; gP = new T.BufferAttribute(new Float32Array(NV * 3), 3); gN = new T.BufferAttribute(new Float32Array(NV * 3), 3); gA = new T.BufferAttribute(new Float32Array(NV * 4), 4); gW = new T.BufferAttribute(new Float32Array(NV * 3), 3); g.setAttribute('position', gP); g.setAttribute('normal', gN); g.setAttribute('aA', gA); g.setAttribute('aW', gW);
    for (let p = 0; p < MAKS; p++) for (let i = 0; i < R - 1; i++) for (let k = 0; k < K - 1; k++) { const a = p * R * K + i * K + k; I.push(a, a + 1, a + K, a + 1, a + K + 1, a + K); } g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1));
    // warnanya bertingkat seperti gambar tangan: biru dalam, biru terang, lalu putih buih di lekuk arusnya. Ujungnya habis menjadi lubang-lubang, bukan memudar
    m = new T.Mesh(g, Mesin.bahan('in vec4 aA; in vec3 aW; out vec3 vN,vP,vW; out vec4 vA; void main(){ vA=aA; vW=aW; vN=normal; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `in vec3 vN,vP,vW; in vec4 vA; out vec4 o; void main(){ vec3 n=normalize(vN),v=normalize(mata-vP); float a=vA.y*6.2832,nv=abs(dot(n,v)); vec2 q=vec2(cos(a),sin(a))*1.3+vA.w; float g=riak(q*1.4+vec2(0.,vA.x*2.1-waktu*8.))*.62+riak(q*3.1+vec2(vA.x*1.2,vA.x*4.6-waktu*15.))*.38;
      if(g*.86+.1<1.-vA.z) discard; float s=dot(n,arah)*.5+.5,t=1.-nv; vec3 c=mix(vW*vW*.55,vW*.78,smoothstep(.26,.34,g+s*.25)); c=mix(c,mix(vW,vec3(.85,.96,1.),.45),smoothstep(.55,.60,g*.75+s*.32)); c=mix(c,vec3(.97,1.,1.),smoothstep(.64,.69,g*.80+t*.26)); c+=vec3(.55,.75,.85)*smoothstep(.62,.80,t)*.6; vec3 h=normalize(arah+v); c+=vec3(.9)*smoothstep(.93,.96,dot(normalize(n+vec3(g-.5,0.,.5-g)*.5),h)); c*=mix(vec3(1.),sinar,.25);
      o=vec4(akhir(udara(c,vP),.6),mix(.74,1.,max(smoothstep(.45,.8,t),smoothstep(.5,.65,g)))); }`, { transparent: true })); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; Mesin.layar.add(m);
  }
  const mulai = () => { n = 0; };
  function alir(f, r, o = {}) {
    if (!m || n >= MAKS) return; const P = gP.array, N = gN.array, A = gA.array, W = gW.array, w = o.w || W0, bs = o.a === undefined ? 1 : o.a, pj = o.pj || 3, pi = o.pipih || 1, ft = typeof r === 'function' ? r : () => r, fa = typeof bs === 'function' ? bs : () => bs, bb = (n * 7.31) % 5 + (o.fase || 0); let sx = 0, sy = 1, sz = 0, a = f(0), j = n * R * K;
    for (let i = 0; i < R; i++) {
      const u = i / (R - 1), p = f(u), b = f(min(1, u + .012)), c = f(max(0, u - .012)); let tx = b[0] - c[0], ty = b[1] - c[1], tz = b[2] - c[2], l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; void a;
      // kerangka yang dibawa sepanjang jalur supaya pipanya tidak terpuntir
      let d = sx * tx + sy * ty + sz * tz; sx -= tx * d; sy -= ty * d; sz -= tz * d; l = hypot(sx, sy, sz); if (l < .05) { sx = -tz; sy = 0; sz = tx; l = hypot(sx, sz) || 1; } sx /= l; sy /= l; sz /= l; const ex = ty * sz - tz * sy, ey = tz * sx - tx * sz, ez = tx * sy - ty * sx, q = i === 0 || i === R - 1 ? .001 : ft(u), al = fa(u);
      for (let k = 0; k < K; k++, j++) { const g = k / (K - 1) * 2 * PI, co = cos(g), si = sin(g), nx = ex * co / pi + sx * si, ny = ey * co / pi + sy * si, nz = ez * co / pi + sz * si, nl = hypot(nx, ny, nz) || 1; P[j * 3] = p[0] + (ex * co * pi + sx * si) * q; P[j * 3 + 1] = p[1] + (ey * co * pi + sy * si) * q; P[j * 3 + 2] = p[2] + (ez * co * pi + sz * si) * q; N[j * 3] = nx / nl; N[j * 3 + 1] = ny / nl; N[j * 3 + 2] = nz / nl; A[j * 4] = u * pj; A[j * 4 + 1] = k / (K - 1); A[j * 4 + 2] = al; A[j * 4 + 3] = bb; W[j * 3] = w[0]; W[j * 3 + 1] = w[1]; W[j * 3 + 2] = w[2]; }
    } n++;
  }
  function selesai() { if (!m) return; m.visible = n > 0; if (!n) return; m.geometry.setDrawRange(0, n * (R - 1) * (K - 1) * 6); for (const g of [gP, gN, gA, gW]) g.needsUpdate = true; }
  // lancip di kedua ujung, gemuk di tengah
  const lancip = (r, k = .5) => u => r * sin(min(1, max(0, u)) * PI) ** k;
  return { siap, mulai, alir, selesai, lancip, get n() { return n; } };
})();
