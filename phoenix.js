// Burung phoenix yang mengepak di atas api: satu kanvas WebGL yang dipindah ke panggung halaman yang sedang dibuka (Game atau Tentang).
// Burungnya potongan logo (phoenix.webp: sayap kiri, sayap kanan, badan), dilenturkan di vertex shader. Letak dan besarnya mengikuti kotak gambar diam (.diam) di CSS.
// Ringan: berhenti kalau tidak terlihat, 30 gambar per detik di Android, ketajaman turun sendiri kalau tersendat. Tanpa WebGL atau gerakan dikurangi = gambar diam.
const Phoenix = (() => {
  const akar = document.documentElement, diam = matchMedia('(prefers-reduced-motion:reduce)').matches, robot = akar.matches('.android,.ringan');
  let c = null, g = null, P = null, tuan = null, lihat = false, id = 0, t = 0, dulu = 0, lahir = 0, kobarT = -9, ledak = [0, 0, -9], tajam = robot ? 1 : Math.min(1.5, devicePixelRatio || 1), lambat = 0, hitung = 0, siap = false, mata = null, K = null;
  const BISING = 'uniform sampler2D n;', HALUS = 'precision mediump float;';
  const VAPI = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  // Api berlapis warna rata seperti logonya. depan = lapisan pendek di muka burung
  const FAPI = 'precision highp float;' + BISING + `uniform vec2 u;uniform float t,tinggi,kobar,depan,pudar;uniform vec3 b;
void main(){vec2 p=gl_FragCoord.xy/u.y;float y=p.y/tinggi;vec4 k=vec4(0.);
if(depan<.5){vec2 q=(gl_FragCoord.xy-b.xy)/b.z;float s=exp(-dot(q,q)*3.2)*(.5+.12*sin(t*2.1)+kobar*.3);k=vec4(vec3(.62,.07,.02)*s,s*.35);}
if(y<1.7){vec2 q=p*vec2(1.7,.5);float w=texture2D(n,q*.45+vec2(.0,-t*.07)).r-.5;q.x+=w*.3*y;
float f=texture2D(n,q*.8+vec2(t*.012,-t*.2)).r*.62+texture2D(n,q*1.9+vec2(-t*.02,-t*.42)).g*.38;f=f*1.25+.18-y*.92+kobar*.22;
float e=.035;vec4 w1=vec4(.50,.03,.02,1.),w2=vec4(.93,.16,.04,1.),w3=vec4(1.,.55,.08,1.),w4=vec4(1.,.87,.42,1.);
vec4 h=w1*smoothstep(.34-e,.34+e,f);h=mix(h,w2,smoothstep(.50-e,.50+e,f));h=mix(h,w3,smoothstep(.68-e,.68+e,f));h=mix(h,w4,smoothstep(.86-e,.86+e,f));
float z=smoothstep(0.,pudar,p.y);h.rgb*=mix(vec3(.8,.14,.1),vec3(1.),z);h*=z*z*(depan>.5?.92:1.);k=h+k*(1.-h.a);}gl_FragColor=k;}`;
  const VBUR = `attribute vec2 a;uniform vec4 r,s;uniform vec3 bahu;uniform vec4 m;uniform vec2 u;uniform float t,kuat;varying vec2 v,q;
void main(){v=(s.xy+a*s.zw)/vec2(1010.,1070.);vec2 p=r.xy+a*r.zw;
if(bahu.z!=0.){vec2 d=p-bahu.xy;float j=length(d)/560.,o=(sin(t-j*1.25)*.17-.03)*kuat*(.25+.9*j)*bahu.z,cs=cos(o),sn=sin(o);d=vec2(d.x*cs-d.y*sn,d.x*sn+d.y*cs);d.x*=1.-.07*kuat*max(0.,sin(t-j*1.25-1.2))*j;p=bahu.xy+d;}
else{float h=clamp((480.-p.y)/280.,0.,1.);p.x+=sin(t*.5)*9.*h*h;p.y+=sin(t-.9)*5.*h;}
q=p/1254.;p=m.xy+p*m.z;gl_Position=vec4(p/u*2.-1.,0.,1.);gl_Position.y=-gl_Position.y;}`;
  const FBUR = 'precision highp float;' + BISING + `uniform sampler2D g;uniform float ada,t;varying vec2 v,q;
void main(){vec4 k=texture2D(g,v);float z=ada*1.5-texture2D(n,q*1.7).r*.45-(1.-ada)*q.y*.1-(.55-q.y)*.35;float a=smoothstep(.0,.05,z);
float kilau=smoothstep(.9,1.,sin((q.x*.8+q.y)*7.-t*.8));k.rgb*=1.+kilau*.35;k.rgb=mix(vec3(1.,.78,.3)*k.a,k.rgb,smoothstep(.03,.2,z));gl_FragColor=k*a;}`;
  const VBARA = `attribute vec4 a;uniform vec2 u;uniform float t,s;uniform vec3 l;varying vec2 k;varying float w;
void main(){vec2 p;float h,b;if(l.z<0.){h=fract(a.x+t*(.05+a.y*.07));p=vec2(fract(a.z+sin(t*.35+a.w*6.3)*.03+h*.08),h*1.02);b=(1.8+a.w*4.2)*(1.-h*.5);w=min(1.,h*7.)*(1.-h)*(.55+.45*sin(t*6.+a.x*40.));}
else{h=l.z/(.7+a.y*.8);float r=a.x*6.283,v=.18+a.w*.5;p=vec2(l.x+cos(r)*v*h*u.y/u.x,l.y+sin(r)*v*h+.18*h-.34*h*h);b=(2.5+a.z*5.)*(1.-h);w=h<1.?1.-h:0.;}
float r=t*(1.+a.y*3.)+a.x*9.;k=vec2(cos(r),sin(r));gl_PointSize=max(1.,b*s*1.5);gl_Position=vec4(p*2.-1.,0.,1.);}`;
  const FBARA = HALUS + `varying vec2 k;varying float w;void main(){vec2 p=gl_PointCoord-.5;p=vec2(p.x*k.x-p.y*k.y,p.x*k.y+p.y*k.x);float d=abs(p.x)*1.5+abs(p.y);float a=smoothstep(.5,.38,d)*w;gl_FragColor=vec4(mix(vec3(1.,.27,.05),vec3(1.,.8,.35),w)*a,a*.4);}`;
  const prog = (v, f) => { const p = g.createProgram(); for (const [j, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(j); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('phoenix: ' + g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a] = g.getUniformLocation(p, a); } return { p, u }; };
  const gambar1 = (sumber, ulang) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); if (sumber instanceof Uint8Array) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 128, 128, 0, g.RGBA, g.UNSIGNED_BYTE, sumber); else { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, sumber); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } const w = ulang ? g.REPEAT : g.CLAMP_TO_EDGE; for (const [a, b] of [[g.TEXTURE_WRAP_S, w], [g.TEXTURE_WRAP_T, w], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b); return x; };
  // Bising yang menyambung di tepinya, dihitung sekali. Dua saluran dengan butir berbeda
  function bising() { const N = 128, d = new Uint8Array(N * N * 4), kisi = {}, acak = k => kisi[k] ??= Math.random(), h = x => x * x * (3 - 2 * x), satu = (x, y, s, o) => { const a = x / N * s, b = y / N * s, i = a | 0, j = b | 0, u = h(a - i), v = h(b - j), k = (p, q) => acak(o + '_' + p % s + '_' + q % s); return (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v; }; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { d[i] = 255 * (satu(x, y, 6, 'a') * .6 + satu(x, y, 13, 'b') * .28 + satu(x, y, 29, 'c') * .12); d[i + 1] = 255 * (satu(x, y, 8, 'd') * .62 + satu(x, y, 19, 'e') * .38); d[i + 3] = 255; } return d; }
  const penyangga = d => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); return b; }, pakai = (b, n) => { g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, n, g.FLOAT, false, 0, 0); };
  function rakit(im) {
    P = { api: prog(VAPI, FAPI), bur: prog(VBUR, FBUR), bara: prog(VBARA, FBARA) }; P.n = gambar1(bising(), true); P.g = gambar1(im, false); P.layar = penyangga([-1, -1, 1, -1, -1, 1, 1, 1]);
    const X = 14, Y = 14, d = []; for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) d.push((i + a) / X, (j + b) / Y); P.jala = penyangga(d); P.nJala = d.length / 2; P.nBara = robot ? 26 : 46; P.bara1 = penyangga(Array.from({ length: 60 * 4 }, Math.random));
    g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
  }
  // [letak di logo x, y, l, t], [letak di phoenix.webp], [bahu x, y, arah]
  const BAGIAN = [[[20, 10, 545, 655], [0, 0, 545, 655], [528, 492, 1]], [[772, 34, 454, 632], [554, 0, 454, 632], [806, 488, -1]], [[414, 190, 415, 410], [0, 660, 415, 410], [0, 0, 0]]];
  function ukur() { if (!tuan) return; const im = tuan.querySelector('.diam'), w = tuan.clientWidth, h = tuan.clientHeight; if (!w || !h) return; const W = Math.round(w * tajam), H = Math.round(h * tajam); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const gy = getComputedStyle(tuan), a = tuan.getBoundingClientRect(), b = im.getBoundingClientRect(); K = { x: (b.left - a.left) * tajam, y: (b.top - a.top) * tajam, s: b.width * tajam / 1254, tinggi: +gy.getPropertyValue('--nyala') || .4, pudar: +gy.getPropertyValue('--pudar') || .1 }; }
  function lukis() {
    const { width: W, height: H } = c, ada = Math.min(1, (t - lahir) / 1.5), kb = Math.max(0, 1 - (t - kobarT) / 1.3), k2 = Math.max(kb * kb, (1 - ada) * 1.1), kuat = 1 + kb * .9; g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, P.g); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, P.n);
    const naik = (1 - ada) * (1 - ada) * 190 + Math.sin(P.kepak - 2.2) * -11, api = depan => { const { p, u } = P.api; g.useProgram(p); pakai(P.layar, 2); g.uniform1i(u.n, 0); g.uniform2f(u.u, W, H); g.uniform1f(u.t, t); g.uniform1f(u.tinggi, K.tinggi * (depan ? .52 : 1)); g.uniform1f(u.kobar, k2); g.uniform1f(u.depan, depan); g.uniform1f(u.pudar, K.pudar); g.uniform3f(u.b, K.x + 627 * K.s, H - K.y - 400 * K.s, 620 * K.s); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
    api(0);
    { const { p, u } = P.bur; g.useProgram(p); pakai(P.jala, 2); g.uniform1i(u.n, 0); g.uniform1i(u.g, 1); g.uniform2f(u.u, W, H); g.uniform1f(u.t, P.kepak); g.uniform1f(u.kuat, kuat); g.uniform1f(u.ada, ada); g.uniform4f(u.m, K.x, K.y + naik * K.s, K.s, 0); for (const [r, s, b] of BAGIAN) { g.uniform4fv(u.r, r); g.uniform4fv(u.s, s); g.uniform3fv(u.bahu, b); g.drawArrays(g.TRIANGLES, 0, P.nJala); } }
    g.enable(g.SCISSOR_TEST); g.scissor(0, 0, W, Math.ceil(H * Math.min(1, K.tinggi * .9))); api(1); g.disable(g.SCISSOR_TEST);
    { const { p, u } = P.bara; g.useProgram(p); pakai(P.bara1, 4); g.uniform2f(u.u, W, H); g.uniform1f(u.t, t); g.uniform1f(u.s, tajam); g.uniform3f(u.l, 0, 0, -1); g.drawArrays(g.POINTS, 0, P.nBara); const um = t - ledak[2]; if (um < 1.5) { g.uniform3f(u.l, ledak[0], ledak[1], um); g.drawArrays(g.POINTS, 0, robot ? 30 : 60); } }
  }
  function bingkai(w) {
    id = 0; if (!lihat || document.hidden || !tuan) return; id = requestAnimationFrame(bingkai); const jeda = w - dulu; if (robot && jeda < 30) return; dulu = w; const dt = Math.min(.05, jeda / 1000); t += dt; P.kepak = (P.kepak || 0) + dt * (2.5 + Math.max(0, 1 - (t - kobarT) / 1.3) * 7);
    if (!K) ukur(); if (!K) return; lukis(); if (!siap) { siap = true; } tuan.classList.add('hidup');
    if (++hitung > 20 && jeda < 200) { lambat += jeda > (robot ? 45 : 25) ? 1 : 0; if (hitung > 110) { if (lambat > 35 && tajam > .75) { tajam = Math.max(.75, tajam * .75); K = null; } lambat = hitung = 0; } }
  }
  const jalan = () => { if (!id && lihat && P && tuan && !document.hidden) { dulu = performance.now(); id = requestAnimationFrame(bingkai); } };
  async function mulai() {
    if (c || diam) return; c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); g = c.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!g) return;
    try { const im = new Image(); im.src = 'phoenix.webp?v=1'; await im.decode(); rakit(im); } catch (e) { console.warn(e); g = null; return; } // gagal dirakit: gambar diam tetap tampil
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null; if (tuan) tuan.classList.remove('hidup'); c.remove(); }); mata = new IntersectionObserver(L => { for (const x of L) if (x.target === tuan) { lihat = x.isIntersecting; jalan(); } }); new ResizeObserver(() => { K = null; }).observe(document.body); document.addEventListener('visibilitychange', jalan); lahir = t; if (tuan) pindah(tuan);
  }
  function pindah(e) { if (tuan) { tuan.classList.remove('hidup'); if (mata) mata.unobserve(tuan); } tuan = e; K = null; lihat = false; if (!P || !e) return; e.prepend(c); lahir = t; mata.observe(e); }
  // Api menyala besar dan percikannya menyebar dari titik yang disentuh (bagian dari panggung, 0 sampai 1 dari kiri bawah)
  const kobar = (x = .5, y = .5) => { kobarT = t; ledak = [x, y, t]; jalan(); };
  return { mulai, pindah, kobar };
})();
