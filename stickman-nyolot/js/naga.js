// Naga 3D untuk Sisik. Bentuknya dihitung sendiri waktu dimuat (tanpa berkas model), badannya mengikuti lintasan apa pun di ruang: x kanan, y atas, z ke arah penonton.
// Separuh yang di belakang (z < 0) digambar sebelum para petarung dan separuh depannya sesudahnya, jadi naganya benar-benar melilit mereka.
const Naga = (() => {
  const N = 24; // titik lintasan tiap naga
  // ---------- program ----------
  GL.S.naga = [GL.KEP + GL.KAMERA + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; uniform vec4 T[${N}],U[${N}],at; out vec3 nn; out vec4 v; out vec3 ps; out float sr; flat out int bh;
void main(){ vec4 l=a; vec3 n=b.xyz; if(c.y>.5){ float s=sin(at.y),k=cos(at.y); vec2 h=vec2(.15,-.35),q=vec2(l.w,l.z)-h; l.w=h.x+q.x*k+q.y*s; l.z=h.y-q.x*s+q.y*k; n=vec3(n.x,-n.z*s+n.y*k,n.z*k+n.y*s); }
 float g=c.z*(sin(at.x*.11+a.x*30.+a.w*1.3+a.y)*.30+sin(at.x*.071+a.y*2.)*.16); l.y+=g*.7; l.z+=g;
 float q=clamp(a.x,0.,1.)*float(${N - 1}); int i=min(int(q),${N - 2}); float t=q-float(i),t2=t*t,t3=t2*t; vec3 p0=T[max(i-1,0)].xyz,p1=T[i].xyz,p2=T[i+1].xyz,p3=T[min(i+2,${N - 1})].xyz;
 vec3 C=.5*((2.*p1)+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t2+(3.*p1-p0-3.*p2+p3)*t3),d=.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t2); vec3 f=-normalize(d+vec3(1e-4,0.,0.)),u=mix(U[i].xyz,U[i+1].xyz,t); u=normalize(u-f*dot(u,f)); vec3 r=cross(f,u);
 vec3 w=C+(r*l.y+u*l.z+f*l.w)*at.z; nn=r*n.x+u*n.y+f*n.z; ps=w; sr=a.x; bh=int(b.w+.5); v=vec4(c.x,c.w,l.w,c.y); float k=1./(1.-clamp(w.z,-2400.,700.)/1500.); gl_Position=vec4(keLayar(kam.xy+(w.xy-kam.xy)*k),-w.z/3000.,1.); }`,
  GL.KEP + `in vec3 nn; in vec4 v; in vec3 ps; in float sr; flat in int bh; uniform vec4 at,bt,pt,kb,datar; uniform vec3 cA,cB,cC; out vec4 o;
void main(){ if(pt.w!=0.&&ps.z*pt.w<0.) discard; if(sr>pt.y||ps.y<pt.z) discard; vec3 n=normalize(nn); float nd=abs(n.z),e=fwidth(nd)*1.4+.02,al=smoothstep(0.,e,nd); if(datar.a>0.){ o=vec4(datar.rgb,1.)*al; return; }
 float l=dot(n,normalize(vec3(-.30,.80,.52)))*.5+.5,rp=smoothstep(.30,.66,l)*.62+l*.38,rim=pow(1.-nd,2.4),kl=pow(max(0.,dot(n,normalize(vec3(-.22,.62,.75)))),26.); vec3 k;
 if(bh==0){ float pt2=v.x; vec2 p=vec2(sr*bt.x,pt2*7.); bool perut=pt2>.70; if(perut){ float x=fract(p.x*.62),h=smoothstep(0.,.16,x)*(1.-.45*x),w=fwidth(p.x)*.62; h=mix(h,.70,smoothstep(.25,.8,w)); k=cB*(.16+.62*h)*rp*1.05; } else { float b=floor(p.x); vec2 q=vec2(fract(p.x),fract(p.y+.5*mod(b,2.))-.5); float r=length(vec2((q.x-.1)*.95,q.y*1.25)),h=smoothstep(.62,.50,r)*(1.-.62*q.x)+.16,w=fwidth(p.x)+fwidth(p.y)*.5; h=mix(h,.62,smoothstep(.35,1.1,w)); float tb=smoothstep(.10,.0,abs(r-.52))*(1.-smoothstep(.3,.8,w)); k=cA*(.18+1.10*h)*(rp*1.25+.05)+cB*kl*h*.9+cC*tb*.05; k+=cB*.55*smoothstep(.24,.0,pt2)*h*rp; } }
 else if(bh==1){ k=mix(cB*.55,cB*1.25,v.y)*(.22+rp)+vec3(1.5,1.2,.7)*kl; }
 else if(bh==2){ vec3 api=mix(cA*.85,cC*.42,smoothstep(.05,.70,v.y)); api=mix(api,cB*vec3(1.5,1.15,.7),smoothstep(.55,1.,v.y)*.85); k=api*(.35+.75*rp); }
 else if(bh==3){ k=cB*3.2+vec3(1.4,.8,.2); al=1.; }
 else if(bh==4){ k=vec3(.92,.84,.66)*(.25+rp)+kl*.8; }
 else if(bh==5){ k=cC*(.5+1.7*bt.w)+vec3(1.1,.45,.05)*bt.w; }
 else k=cA*(.30+.95*rp)+cB*kl*.45;
 k+=cC*rim*(bh==3?0.:bh==2?.12:.30); float a=al*bt.y; if(bt.z>0.){ vec3 h=k*.55+cC*(.16+rim*.95); k=mix(k,h,bt.z); a*=mix(1.,clamp(.42+rim*.7+(bh==3||bh==1?.4:0.),0.,1.),bt.z); }
 float g=max(smoothstep(.035,0.,pt.y-sr)*step(pt.y,.999),smoothstep(16.,0.,ps.y-pt.z)*step(-900.,pt.z)); k+=cC*g*2.6+vec3(1.2,.5,.08)*g; k=mix(k,kb.rgb,kb.a*smoothstep(-120.,-1150.,ps.z)); o=vec4(k,1.)*a; }`];

  // ---------- bentuk ----------
  // Satu titik = [s (0 leher .. 1 ekor), kanan, atas, depan | arah permukaan, bahan | sudut, rahang, kibaran, gradasi]. Ukurannya dalam jari-jari badan
  // bahan: 0 sisik badan, 1 emas (tanduk, alis, bibir), 2 lidah api (surai, sirip), 3 mata, 4 gigi dan cakar, 5 dalam mulut, 6 kulit polos
  function rakit(halus) {
    const V = [], I = []; let n = 0; const titik = (s, p, m, bahan, sudut = 0, rahang = 0, kibar = 0, grad = 0) => { const l = Math.hypot(m[0], m[1], m[2]) || 1; V.push(s, p[0], p[1], p[2], m[0] / l, m[1] / l, m[2] / l, bahan, sudut, rahang, kibar, grad); return n++; }, sambung = (a, b, S, tutup) => { for (let j = 0; j < S; j++) { const k = tutup ? (j + 1) % S : j + 1; I.push(a + j, b + j, a + k, a + k, b + j, b + k); } };
    // pipa lewat titik-titik P (kanan, atas, depan), jari-jarinya R. pipih = tebalnya ke arah kanan-kiri
    const pipa = (s, P, R, S, bahan, o = {}) => { let lalu = -1; const m = P.length; for (let i = 0; i < m; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; d.forEach((v, q) => { d[q] = v / L; }); const acu = Math.abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0]; let x = [d[1] * acu[2] - d[2] * acu[1], d[2] * acu[0] - d[0] * acu[2], d[0] * acu[1] - d[1] * acu[0]]; const lx = Math.hypot(...x) || 1; x = x.map(v => v / lx); const y = [x[1] * d[2] - x[2] * d[1], x[2] * d[0] - x[0] * d[2], x[0] * d[1] - x[1] * d[0]], u = i / (m - 1), lancip = (R[Math.max(0, i - 1)] - R[Math.min(m - 1, i + 1)]) / L, awal = n; for (let j = 0; j < S; j++) { const t = j / S * 6.2832, c = Math.cos(t), e = Math.sin(t), pp = o.pipih || 1, arah = [0, 1, 2].map(q => (x[q] * c / pp + y[q] * e) + d[q] * lancip); titik(s, [0, 1, 2].map(q => P[i][q] + (x[q] * c * pp + y[q] * e) * R[i]), arah, bahan, .5, o.rahang || 0, (o.kibar || 0) * u * u, o.grad === undefined ? u : o.grad); } if (lalu >= 0) sambung(lalu, awal, S, 1); lalu = awal; } };
    // kulit kepala: irisan lonjong berderet ke depan [depan, lebar, tinggi, pusat atas]
    const kulit = (D, S, bahan, rahang = 0, datarBawah = 0) => { let lalu = -1; D.forEach(([f, hr, hu, u0], i) => { const awal = n, a = D[Math.max(0, i - 1)], b = D[Math.min(D.length - 1, i + 1)], m = (a[1] - b[1]) / (b[0] - a[0] || 1); for (let j = 0; j < S; j++) { const t = j / S * 6.2832, x = Math.sin(t), y = Math.cos(t); titik(0, [x * hr, u0 + (y < 0 ? y * (datarBawah || 1) : y) * hu, f], [x / hr, y / hu, m / hr], bahan, .5, rahang, 0, i / (D.length - 1)); } if (lalu >= 0) sambung(lalu, awal, S, 1); lalu = awal; }); const [f, , , u0] = D[D.length - 1], c = titik(0, [0, u0, f + .06], [0, 0, 1], bahan, .5, rahang, 0, 1); for (let j = 0; j < S; j++) I.push(lalu + j, c, lalu + (j + 1) % S); };
    const bola = (p, r, bahan, S = 8, o = {}) => { let lalu = -1; for (let i = 0; i <= 5; i++) { const t = i / 5 * 3.1416, awal = n; for (let j = 0; j < S; j++) { const q = j / S * 6.2832, d = [Math.sin(t) * Math.cos(q), Math.cos(t), Math.sin(t) * Math.sin(q)]; titik(0, [p[0] + d[0] * r[0], p[1] + d[1] * r[1], p[2] + d[2] * r[2]], [d[0] / r[0], d[1] / r[1], d[2] / r[2]], bahan, .5, o.rahang || 0, 0, o.grad || 0); } if (lalu >= 0) sambung(lalu, awal, S, 1); lalu = awal; } };
    const tajam = (s, a, b, r, bahan, o = {}) => pipa(s, [a, [(a[0] * .5 + b[0] * .5) + (o.lekuk ? o.lekuk[0] : 0), (a[1] * .5 + b[1] * .5) + (o.lekuk ? o.lekuk[1] : 0), (a[2] * .5 + b[2] * .5) + (o.lekuk ? o.lekuk[2] : 0)], b], [r, r * .66, .015], o.sisi || (halus ? 6 : 4), bahan, o);
    // badan
    const TB = [[0, .86], [.04, .78], [.12, .86], [.34, 1], [.6, .88], [.8, .58], [.93, .28], [1, .08]], tebal = s => { let i = 0; while (i < TB.length - 2 && TB[i + 1][0] < s) i++; const [a, x] = TB[i], [b, y] = TB[i + 1], u = Math.min(1, Math.max(0, (s - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); }, RB = halus ? 84 : 46, SB = halus ? 14 : 8; let lalu = -1; for (let i = 0; i <= RB; i++) { const s = i / RB, r = tebal(s), awal = n; for (let j = 0; j <= SB; j++) { const t = j / SB * 6.2832, x = Math.sin(t), y = Math.cos(t); titik(s, [x * r * .92, y * r, 0], [x, y, 0], 0, 1 - Math.abs(1 - j / SB * 2)); } if (lalu >= 0) sambung(lalu, awal, SB, 0); lalu = awal; }
    // sirip punggung
    const F = halus ? 34 : 20; for (let i = 0; i < F; i++) { const s = .05 + i / F * .93, r = tebal(s), h = (1.15 - s * .75) * (i % 2 ? .74 : 1.1); tajam(s, [0, r * .80, .28 * h], [0, r + h * .86, -h * 1.15], .40 * h + .05, 2, { pipih: .28, kibar: .22, lekuk: [0, .06, .12] }); }
    // ekor berapi
    for (let i = 0; i < (halus ? 9 : 5); i++) { const a = i / (halus ? 9 : 5) * 6.2832; tajam(1, [0, 0, .3], [Math.sin(a) * .62, Math.cos(a) * .92, -1.9 - (i % 3) * .75], .24, 2, { pipih: .5, kibar: .6 }); }
    // kepala dan rahang
    const SK = halus ? 14 : 9; kulit([[-1, .80, .84, .04], [-.5, .98, .96, .10], [0, 1.12, 1.04, .16], [.55, 1.06, .92, .18], [1.05, .84, .64, .12], [1.55, .66, .46, .04], [2.2, .60, .40, .02], [2.75, .62, .44, .02], [3.05, .50, .36, .0], [3.22, .24, .18, -.02]], SK, 6, 0, .52); kulit([[-.2, .86, .40, -.42], [.4, .84, .40, -.52], [1.1, .62, .32, -.58], [1.9, .48, .26, -.56], [2.5, .44, .24, -.52], [2.85, .22, .13, -.48]], SK, 6, 1); bola([0, -.34, 1.1], [.50, .17, 1.35], 5, 8);
    for (const s of [-1, 1]) {
      bola([s * .30, .40, 2.86], [.20, .17, .24], 6, 7); bola([s * .80, .50, 1.02], [.15, .17, .26], 3, 7); pipa(0, [[s * .52, .66, 1.62], [s * .86, .84, 1.08], [s * 1.04, 1.02, .42], [s * 1.10, 1.36, -.34]], [.10, .19, .20, .03], halus ? 6 : 4, 1, { grad: .8 }); // lubang hidung, mata, alis
      pipa(0, [[s * 1.0, -.20, .25], [s * .80, -.20, 1.05], [s * .63, -.20, 1.9], [s * .58, -.18, 2.7], [s * .22, -.18, 3.14]], [.05, .085, .085, .085, .06], 5, 1, { grad: .6 }); pipa(0, [[s * .84, -.38, .3], [s * .62, -.42, 1.1], [s * .48, -.42, 1.9], [s * .40, -.40, 2.55]], [.05, .075, .075, .05], 5, 1, { grad: .6, rahang: 1 }); // bibir emas
      // tanduk bercabang
      pipa(0, [[s * .44, .86, .10], [s * .62, 1.36, -.50], [s * .84, 1.70, -1.20], [s * .98, 1.92, -2.00], [s * 1.24, 2.46, -2.74]], [.25, .22, .18, .13, .02], halus ? 7 : 5, 1); pipa(0, [[s * .84, 1.70, -1.20], [s * 1.02, 2.24, -1.24], [s * 1.12, 2.78, -1.62]], [.15, .11, .015], 5, 1); pipa(0, [[s * .96, 1.88, -1.90], [s * 1.34, 1.86, -2.34], [s * 1.66, 2.02, -2.84]], [.11, .08, .015], 5, 1);
      // kumis
      pipa(0, [[s * .50, .10, 2.86], [s * .98, .42, 2.80], [s * 1.52, .30, 2.10], [s * 1.98, -.16, 1.0], [s * 2.22, -.30, -.4], [s * 2.46, .16, -1.8], [s * 2.6, .7, -3.0]], [.10, .085, .07, .055, .045, .03, .01], 5, 1, { kibar: 2.2, grad: .7 });
      // gigi
      for (const [f, r, l] of [[2.72, .46, .62], [2.3, .52, .30], [1.9, .54, .34], [1.5, .56, .28], [1.12, .62, .26]]) tajam(0, [s * r, -.16, f], [s * (r - .02), -.16 - l, f + .02], .10, 4, { sisi: 4, grad: .5 }); for (const [f, r, l] of [[2.45, .34, .50], [2.0, .40, .26], [1.55, .44, .28]]) tajam(0, [s * r, -.42, f], [s * r, -.42 + l, f + .04], .085, 4, { sisi: 4, grad: .5, rahang: 1 });
      // surai di pipi dan janggut
      for (const [u, f, d] of [[-.05, -.2, 1.9], [-.45, -.35, 1.6], [.30, -.3, 2.1]]) tajam(0, [s * .86, u, f], [s * (1.65 + .2 * u), u * 1.5, f - d], .30, 2, { kibar: .5, pipih: .5 }); tajam(0, [s * .26, -.66, 2.2], [s * .42, -1.75, 1.3], .20, 2, { kibar: .7, rahang: 1, pipih: .6 });
      // kaki: paha, siku, telapak, cakar, dan api di sikunya
      for (const [q, k] of [[.21, 1], [.55, .88]]) { const g = (x, y, z) => [s * x * k, y * k, z * k]; pipa(q, [g(.62, -.42, 0), g(1.42, -.98, -.62), g(1.56, -1.62, .02), g(1.56, -2.06, .62)], [.52 * k, .36 * k, .25 * k, .27 * k], halus ? 8 : 5, 6); for (const z of [-.34, 0, .34]) tajam(q, g(1.56 + z, -2.10, .74), g(1.56 + z * 1.9, -2.52, 1.52), .13 * k, 4, { sisi: 5, lekuk: [0, .16 * k, .1 * k], grad: .5 }); tajam(q, g(1.56, -2.10, .5), g(1.56, -2.5, -.1), .11 * k, 4, { sisi: 4, grad: .5 }); tajam(q, g(1.38, -.86, -.62), g(1.75, -.40, -2.0), .30 * k, 2, { pipih: .4, kibar: .4 }); }
    }
    // surai di sekeliling tengkuk: tiga baris lidah api
    for (const [q, m, d] of halus ? [[0, 9, 2.1], [.025, 8, 2.3], [.05, 7, 2]] : [[0, 7, 2.1], [.035, 6, 2.2]]) for (let i = 0; i < m; i++) { const a = (i / (m - 1) - .5) * 4.1, x = Math.sin(a), y = Math.cos(a); tajam(q, [x * .74, y * .76 + .08, -.3], [x * 1.55, y * 1.62 + .2, -.3 - d - (i % 2) * .5], .36, 2, { pipih: .55, kibar: .5, lekuk: [x * .16, y * .16, .1] }); }
    return { v: new Float32Array(V), i: new Uint16Array(I) };
  }

  // ---------- wadah tiap bingkai ----------
  let g = null; const MESH = [], SLOT = []; let n = 0; const O = { halus: 1, banyak: 1 };
  function siap() { g = GL.g; }
  function mesh(q) { if (MESH[q]) return MESH[q]; const m = rakit(q), vao = g.createVertexArray(), vb = g.createBuffer(), ib = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, m.v, g.STATIC_DRAW); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 48, i * 16); } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.i, g.STATIC_DRAW); g.bindVertexArray(null); return MESH[q] = { vao, n: m.i.length }; }
  // Naga baru di bingkai ini. fn(u) = letak [x, y, z] di lintasannya, u = letak kepalanya; badannya mengikuti ke belakang sepanjang `panjang`.
  // o: r tebal badan, mulut 0..1, hantu 0..1 (tembus pandang), a kepekatan, lihat 0..1 (berapa banyak badannya sudah keluar), tanah (di bawahnya tidak tampak), c warna nyala, kulit, emas, kabut [r, g, b, kuat], lurus (panjangnya tidak diukur ulang)
  function tambah(fn, u, panjang, o = {}) {
    if (n >= 12) return null; const q = SLOT[n] || (SLOT[n] = { T: new Float32Array(N * 4), U: new Float32Array(N * 4) }); n++; Object.assign(q, { r: 20, mulut: 0, hantu: 0, a: 1, lihat: 1, tanah: -999, c: [2.3, .115, .085], kulit: [.29, .007, .013], emas: [.90, .46, .085], kabut: [0, 0, 0, 0], jam: 0 }, o); q.panjang = panjang;
    const T = q.T, U = q.U, L = panjang / (N - 1), e = 1e-3; let z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { const p = fn(u), x = p[0], y = p[1], z = p[2], p2 = fn(u - e), d = Math.hypot(p2[0] - x, p2[1] - y, p2[2] - z) / e; T[i * 4] = x; T[i * 4 + 1] = y; T[i * 4 + 2] = z; z0 = Math.min(z0, z); z1 = Math.max(z1, z); u -= L / Math.max(d, 1); }
    // punggungnya selalu berusaha menghadap ke atas, tetapi tidak pernah berbalik mendadak
    let ux = 0, uy = 1, uz = 0; for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1) * 4, b = Math.min(N - 1, i + 1) * 4; let dx = T[a] - T[b], dy = T[a + 1] - T[b + 1], dz = T[a + 2] - T[b + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const naik = i ? .10 : 1; uy += naik; let k = ux * dx + uy * dy + uz * dz; ux -= dx * k; uy -= dy * k; uz -= dz * k; k = Math.hypot(ux, uy, uz); if (k < .05) { ux = -dy; uy = dx; uz = 0; k = Math.hypot(ux, uy) || 1; } ux /= k; uy /= k; uz /= k; U[i * 4] = ux; U[i * 4 + 1] = uy; U[i * 4 + 2] = uz; }
    q.z0 = z0 - q.r * 2.6; q.z1 = z1 + q.r * 2.6; return q;
  }
  // lapis -1 = separuh belakang, 1 = separuh depan. siapkan(p) memasang kamera, komik = warna rata waktu bingkai komik
  function gambar(lapis, p, siapkan, komik) {
    let ada = 0; for (let i = 0; i < n; i++) if (lapis < 0 ? SLOT[i].z0 < 0 : SLOT[i].z1 >= 0) ada++; if (!ada) return; siapkan(p); const m = mesh(O.halus ? 1 : 0); g.bindVertexArray(m.vao); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LEQUAL); g.clear(g.DEPTH_BUFFER_BIT); g.uniform4fv(p.u.datar, komik ? [...komik, 1] : [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) { const q = SLOT[i]; if (lapis < 0 ? q.z0 >= 0 : q.z1 < 0) continue; const belah = q.z0 < 0 && q.z1 >= 0 ? lapis : 0; g.uniform4fv(p.u['T[0]'], q.T); g.uniform4fv(p.u['U[0]'], q.U); g.uniform4f(p.u.at, q.jam % 6283, q.mulut * .85, q.r, 0); g.uniform4f(p.u.bt, q.panjang / q.r * 1.35, q.a, q.hantu, q.mulut); g.uniform4f(p.u.pt, 0, q.lihat >= 1 ? 2 : q.lihat, q.tanah, belah); g.uniform4fv(p.u.kb, q.kabut); g.uniform3fv(p.u.cA, q.kulit); g.uniform3fv(p.u.cB, q.emas); g.uniform3fv(p.u.cC, q.c);
      if ((q.hantu > 0 || q.a < 1) && !komik) { g.colorMask(false, false, false, false); g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); g.colorMask(true, true, true, true); } g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); }
    g.disable(g.DEPTH_TEST); g.bindVertexArray(null);
  }
  // Letak titik ruang itu di dunia datar, menurut kamera sekarang
  const datar = (x, y, z, K) => { const k = 1 / (1 - Math.min(700, z) / 1500); return [K.x + (x - K.x) * k, K.y + (y - K.y) * k, k]; };
  return { siap, tambah, gambar, datar, rakit, O, get n() { return n; }, set n(v) { n = v; }, get m() { return 0; } };
})();
