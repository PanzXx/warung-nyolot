// Phoenix di layar: memuat model, bahan bulu, LOD, memilih dan memadukan klip, ekor berpegas. Satu Burung = satu pemain.
// Yang dibutuhkan cuma keadaan (mode, laju, putar, miring, aksi), jadi pemain jauh memakai kode yang sama dan bulu tidak pernah dikirim.
const Phoenix = (() => {
  const { sin, cos, abs, min, max, PI, exp, hypot } = Math, TAU = PI * 2, G = Gerak, h = G.halus, NT = RANGKA.T.length, UNI = { uWaktu: { value: 0 }, uMatahari: { value: new THREE.Vector3(.4, .7, .5) }, uCahaya: { value: new THREE.Color(1, .9, .75) }, uDerau: { value: null } }; let model = null, bahan = null;
  const LOKAL = RANGKA.T.map(t => t.p < 0 ? [t.x, t.y, t.z] : [t.x - RANGKA.T[t.p].x, t.y - RANGKA.T[t.p].y, t.z - RANGKA.T[t.p].z]);

  // bulu tipis tembus cahaya dari belakang. Api mengalir di sepanjang bulu dari pangkal ke ujung: merah tua, jingga, lalu kuning di yang paling panas. Bisa larut jadi abu waktu berubah wujud
  function olah(m) {
    m.userData.larut = { value: 0 }; m.userData.pijar = { value: 0 }; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.envMapIntensity = 1.05; m.shadowSide = THREE.DoubleSide;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, UNI, { uLarut: m.userData.larut, uPijar: m.userData.pijar }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAsal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsal = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler3D uDerau; uniform float uWaktu, uLarut, uPijar; uniform vec3 uMatahari, uCahaya; varying vec3 vAsal;`)
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
float larut = 1.; if (uLarut > .001) { larut = textureLod(uDerau, vAsal * 1.1,0.).a * .75 + textureLod(uDerau, vAsal * 3.4,0.).a * .25; larut = (larut - .5) * 1.5 + .5 - uLarut * 1.12 + .06; if (larut < 0.) discard; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= .70;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float ujung = clamp(smoothstep(.50, 1.80, abs(vAsal.x)) + (1.-smoothstep(-1.8,-.40,vAsal.z)), 0., 1.), denyut = .88 + .12 * sin(uWaktu * 2.1 + vAsal.z * 3. + abs(vAsal.x) * 2.);
vec2 arus = vec2(vMapUv.x * 9., vMapUv.y * 9.); float n1 = textureLod(uDerau, vec3(vAsal.x * .85, vAsal.y * 1.1 + uWaktu * .05, vAsal.z * .42 + uWaktu * .17),0.).a, n2 = textureLod(uDerau, vec3(vAsal.x * 3.1 + .3, vAsal.y * 3.4 - uWaktu * .08, vAsal.z * .95 + uWaktu * .40),0.).a, n3 = textureLod(uDerau, vec3(arus * .55, uWaktu * .12),0.).a;
float hl = smoothstep(.02, .42, max(diffuseColor.r, diffuseColor.g)), api = smoothstep(.40, .78, n1 * .42 + n2 * .40 + n3 * .22 + ujung * .10 + uPijar * .16) * denyut, urat = pow(1. - abs(n2 * 2. - 1.), 14.) * smoothstep(.42, .60, n1);
vec3 bara = mix(vec3(.95, .060, .008), vec3(2.6, .62, .06), api); bara = mix(bara, vec3(4.0, 2.1, .55), smoothstep(.70, 1., api) * ujung);
totalEmissiveRadiance = totalEmissiveRadiance * (.55 + api * 1.5 + uPijar * 2.2) * (.70 + ujung * .4) + bara * hl * (api * (.03 + ujung * .40 + uPijar * .4) + urat * (.12 + ujung * .40));
if (uLarut > .001) totalEmissiveRadiance += vec3(5.2, 1.5, .22) * (1. - smoothstep(0., .13, larut));`)
        .replace('#include <opaque_fragment>', `vec3 pdg = normalize(vViewPosition); float tembus = max(0., dot(-normal, uMatahari)), tepi = pow(1. - abs(dot(normal, pdg)), 3.); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * uCahaya * (tembus * .95 + pow(max(0., dot(-pdg, uMatahari)), 5.) * .75) * (1. - metalnessFactor); outgoingLight += (diffuseColor.rgb * .30 + vec3(.05, .022, .012)) * tepi * uCahaya * (.6 + api); { float lm = dot(outgoingLight, vec3(.30, .59, .11)); outgoingLight = max(vec3(0.), mix(vec3(lm), outgoingLight, 1.08)); outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.7 + .06 + max(0., .55 - roughnessFactor) * 1.9 + totalEmissiveRadiance); }
#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'phoenix'; return m;
  }
  // titik paling ujung yang dipegang tiap tulang bulu, dicari dari modelnya sendiri: tempat lidah api menempel
  const PEGANG = ['U0', 'U1', 'U2', 'U3', 'U4', 'S0', 'S1', 'S2', 'S3'].flatMap(n => [n + 'K', n + 'N']).concat(['ekorT3', 'ekorK3', 'ekorN3', 'ekorK2', 'ekorN2', 'jambul2']); let UJUNG = null;
  function cariUjung() { let g = null; model.traverse(o => { if (o.isSkinnedMesh && /LOD2/.test(o.name)) g = o; }); const P = g.geometry.attributes.position, I = g.geometry.attributes.skinIndex, W = g.geometry.attributes.skinWeight, nm = g.skeleton.bones.map(b => b.name); UJUNG = PEGANG.map(n => { const t = RANGKA.T[RANGKA.N[n]], i = nm.indexOf(n); let m = 0, o = [0, 0, 0]; for (let v = 0; v < P.count; v++) { let w = 0; for (let c = 0; c < 4; c++) if (I.getComponent(v, c) === i) w += W.getComponent(v, c); if (w < .55) continue; const x = P.getX(v) - t.x, y = P.getY(v) - t.y, z = P.getZ(v) - t.z, d = x * x + y * y + z * z; if (d > m) { m = d; o = [x, y, z]; } } return { n, o: o.map(q => q * (/^ekor|jambul/.test(n) ? .86 : .66)), l: Math.sqrt(m) }; }); }
  const muat = url => new Promise((ok, no) => new THREE.GLTFLoader().load(url, g => { model = g.scene; model.traverse(o => { if (o.isSkinnedMesh && !bahan) { bahan = o.material; for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap']) if (bahan[k]) bahan[k].anisotropy = 4; } }); cariUjung(); ok(); }, undefined, no));

  const SATU = { bentang: 'bentang', lipat: 'lipat', lepas: 'lepas', mendarat: 'mendarat', panggil: 'panggil', burst: 'burst', jadiPhoenix: 'jadiPhoenix', jadiRoh: 'jadiRoh' };
  // pegas teredam pas: o[i] = letak, o[i + 1] = laju
  const pegas = (o, i, tuju, om, dt) => { const d = o[i] - tuju, e = exp(-om * dt), t = (o[i + 1] + om * d) * dt; o[i + 1] = (o[i + 1] - om * t) * e; o[i] = tuju + (d + t) * e; }, LENTUR = new Float64Array(G.KUNCI.length).fill(34); for (const [k, v] of [['pe', 27], ['tl', 19], ['kb', 20], ['ek', 14], ['eP', 16], ['eY', 14], ['eR', 14], ['jb', 16], ['kY', 20], ['lY', 20]]) LENTUR[G.NO[k]] = v;
  class Burung {
    constructor(o = {}) {
      this.g = new THREE.Group(); this.isi = THREE.salinRangka(model); this.g.add(this.isi); this.bahan = olah(bahan.clone()); this.lod = [0, 1, 2].map(i => this.isi.getObjectByName('Phoenix_LOD' + i)); this.tulang = RANGKA.T.map(t => this.isi.getObjectByName(t.n)); this.lod.forEach((m, i) => { m.material = this.bahan; m.castShadow = true; m.receiveShadow = i < 2; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .1, -.4), 2.6); m.visible = i === 0; });
      this.dasar = o.lod || 0; this.w = {}; this.w.diam = 1; this.vw = {}; this.fase = 0; this.t = 0; this.P = G.baru(); this.PH = G.baru(); this.PV = new Float64Array(this.P.length); this.sk = [0, 0, 0, 0]; this.oy = 0; this.ly = null; this.H = G.hasil(); this.aksi = null; this.aw = 0; this.eks = [0, 0, 0, 0]; this.eky = [0, 0, 0, 0]; this.lama = { yaw: 0, pitch: 0, roll: 0 }; this.mk = 1; this.sapu = 0; this.larut = 0; this.pijar = 0; this.lewat = 0; this.jauh = 0; this.kepakLalu = 0; this.bunyi = null; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
    }
    main(k, mulai = 0) { if (!SATU[k]) return; this.lalu = this.aksi && this.aw > .05 ? { ...this.aksi, w: this.aw } : null; this.aksi = { k: SATU[k], t: mulai, u: 0 }; }
    // s: mode laju vy putar pitch roll cepat t(tongkat) yaw
    pilih(s) {
      const W = {}, l = s.laju; if (s.mode === 'darat' || s.mode === 'mendarat') { const j = h(.4, 1.8, l); W.diam = 1 - j; W.jalan = j; return W; } if (s.mode === 'hinggap') { W.hinggap = 1; return W; } let sisa = 1; const ambil = (k, v) => { v = min(1, max(0, v)) * sisa; if (v > .002) W[k] = (W[k] || 0) + v; sisa -= v; };
      if (s.mode === 'dekat') { ambil('melayang', .7); ambil('luncur', 1); return W; } if (s.mode === 'lepas') { ambil('naik', 1); return W; }
      ambil('melayang', 1 - h(2.5, 6.5, l)); ambil('turun', h(-.34, -.72, s.pitch) * h(12, 18, l)); ambil('naik', max(h(2.6, 6.5, s.vy) * (1 - h(22, 30, l) * .5), h(.2, .5, s.pitch) * .8) * (s.t > .1 || s.vy > 5 ? 1 : .2)); const b = h(.40, 1.15, abs(s.putar)) * .85; if (b > 0) ambil(s.putar > 0 ? 'belokKiri' : 'belokKanan', b); if (s.cepat) ambil('ngebut', h(15, 21, l)); if (s.t < .1 || l > 19) ambil('luncur', 1); ambil('terbang', 1); return W;
    }
    maju(s, dt, kamera) {
      dt = min(dt, .06); this.t += dt; const jarak = kamera ? hypot(kamera.x - s.x, kamera.y - s.y, kamera.z - s.z) : 0; this.jarak = jarak; let L = jarak < 13 ? 0 : jarak < 42 ? 1 : 2; L = max(L, this.dasar); for (let i = 0; i < 3; i++) this.lod[i].visible = i === L;
      // loncatan kecil dari fisika (menyentuh tanah, naik ke batu) dilebur pelan-pelan, dan angguk serta miringnya dipegas
      if (this.ly !== null) { const lc = s.y - this.ly - s.vy * dt; if (abs(lc) > .06 && abs(lc) < 2.5) this.oy = max(-.8, min(.8, this.oy - lc)); } this.ly = s.y; this.oy *= exp(-dt * 8); const O = this.sk; pegas(O, 0, s.pitch, 15, dt); pegas(O, 2, s.roll, 13, dt);
      this.g.position.set(s.x, s.y + this.oy, s.z); this.e.set(-O[0] * .82, s.yaw, O[2]); this.q.setFromEuler(this.e); this.g.quaternion.copy(this.q);
      // jauh dari kamera: gerakannya cukup dihitung sesekali
      this.lewat += dt; if (jarak > 42 && this.lewat < (jarak > 110 ? .09 : .04)) return; dt = min(.12, this.lewat); this.lewat = 0;
      const mau = this.pilih(s), om = s.mode === 'hinggap' ? 7.5 : 9.5; let jm = 0; for (const n in mau) if (this.w[n] === undefined) this.w[n] = this.vw[n] = 0; for (const n in this.w) { const j = [this.w[n], this.vw[n] || 0]; pegas(j, 0, mau[n] || 0, om, dt); this.w[n] = max(0, j[0]); this.vw[n] = j[1]; if (this.w[n] < .003 && !mau[n]) { delete this.w[n]; delete this.vw[n]; } else jm += this.w[n]; }
      let fr = 0, fw = 0; for (const n in this.w) { const K = G.klip[n]; if (['kepak', 'terbang', 'ngebut', 'naik', 'melayang', 'belokKiri', 'belokKanan'].includes(n)) { fr += this.w[n] * G.JUMLAH[n] / K.d; fw += this.w[n]; } } const lf = this.fase; if (fw > .01) this.fase += fr / fw * dt * TAU; this.kepakan = fw / (jm || 1); this.kepakBaru = Math.floor((this.fase - .4) / TAU) !== Math.floor((lf - .4) / TAU) && this.kepakan > .4;
      const P = this.P; P.fill(0); let aw = 0; if (this.aksi) { const a = this.aksi, K = G.klip[a.k]; a.t += dt; a.u += dt; aw = h(0, a.k === 'jadiPhoenix' ? .06 : a.k === 'lepas' ? .10 : .18, a.u) * (1 - h(K.d - .26, K.d, a.t)); this.aw = aw; if (a.t >= K.d) { this.aksi = null; aw = this.aw = 0; } } if (this.lalu) { this.lalu.t += dt; this.lalu.w *= exp(-dt * 12); if (this.lalu.w < .02) this.lalu = null; }
      const lw = this.lalu ? this.lalu.w * (1 - aw) : 0, sisa = (1 - aw - lw) / (jm || 1); for (const n in this.w) { const K = G.klip[n]; G.isi(n, this.t % K.d, this.fase, this.w[n] * sisa, P); } if (aw) G.isi(this.aksi.k, min(this.aksi.t, G.klip[this.aksi.k].d), this.fase, aw, P); if (lw) G.isi(this.lalu.k, min(this.lalu.t, G.klip[this.lalu.k].d), this.fase, lw, P);
      if (s.lihat) { P[G.NO.kY] += s.lihat[0] * .8; P[G.NO.lY] += s.lihat[0] * .3; P[G.NO.kP] += s.lihat[1] * .7; }
      // semua sudut sendi lewat pegas teredam, jadi pergantian gerakan tidak pernah menyentak; ujung sayap lebih lentur daripada pangkalnya
      const H1 = this.PH, V1 = this.PV, lb = this.lb = (this.lb || 1) + ((s.mode === 'lepas' || (this.aksi && this.aksi.k === 'berubah') ? .58 : 1) - (this.lb || 1)) * (1 - exp(-dt * (s.mode === 'lepas' ? 60 : 5))); for (let i = 0; i < P.length; i++) { const om2 = LENTUR[i] * lb, d = H1[i] - P[i], e = exp(-om2 * dt), t = (V1[i] + om2 * d) * dt; V1[i] = (V1[i] - om2 * t) * e; H1[i] = P[i] + (d + t) * e; } G.pose(H1, this.H); const Q = this.H.q, T = this.tulang; for (let i = 0; i < NT; i++) T[i].quaternion.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]);
      T[0].position.set(this.H.akar[0], this.H.akar[1], this.H.akar[2]); for (const [n, m] of [['bahuK', 1], ['bahuN', -1]]) { const i = RANGKA.N[n]; T[i].position.set(LOKAL[i][0] + this.H.bahu[0] * m, LOKAL[i][1] + this.H.bahu[1], LOKAL[i][2] + this.H.bahu[2]); }
      this.ekor(s, dt); this.bahan.userData.larut.value = this.larut; this.bahan.userData.pijar.value = this.pijar;
    }
    // ekor dan jambul tertinggal dari gerakan badan, makin ke ujung makin telat, lalu beriak pelan kena angin
    ekor(s, dt) {
      const L = this.lama, dy = Terbang.sudut(s.yaw - L.yaw) / dt, dp = (s.pitch - L.pitch) / dt; L.yaw = s.yaw; L.pitch = s.pitch; let y = max(-3, min(3, dy)) * .13, p = max(-3, min(3, dp)) * .11 + max(-.16, min(.16, -s.vy * .012)) * (s.mode === 'udara' ? 1 : 0); this.fe = (this.fe || 0) + dt * (2.4 + s.laju * .16); /* fase ditumpuk, bukan waktu x laju: kalau dikalikan, ekor menyentak tiap laju berubah */ this.an = (this.an || .01) + ((s.mode === 'udara' || s.mode === 'dekat' ? .035 + min(.06, s.laju * .0025) : .010) - (this.an || .01)) * (1 - exp(-dt * 3)); const an = this.an, N = RANGKA.N, T = this.tulang, q = this.q, e = this.e;
      for (let i = 0; i < 4; i++) { const k = 1 - exp(-dt * (9 - i * 1.7)); this.eks[i] += (y - this.eks[i]) * k; this.eky[i] += (p - this.eky[i]) * k; y = this.eks[i]; p = this.eky[i]; const f = this.fe - i * 1.05; for (const [n, o] of [['ekorT', 0], ['ekorK', .9], ['ekorN', -.9]]) { if (!i && o) continue; e.set(this.eky[i] * .9 + sin(f + o) * an * (.5 + i * .35), this.eks[i] * 1.1 + cos(f * .7 + o) * an * .5 * i, 0, 'YXZ'); q.setFromEuler(e); T[i ? N[n + i] : N.ekor].quaternion.multiply(q); } }
      e.set(-min(.5, s.laju * .013) + sin(this.t * 7) * min(.05, s.laju * .002), 0, 0); q.setFromEuler(e); T[N.jambul1].quaternion.multiply(q); T[N.jambul2].quaternion.multiply(q);
    }
    // letak ujung bulu ke-i di dunia
    ujung(i, v) { const u = UJUNG[i]; return this.titik(u.n, v, u.o[0], u.o[1], u.o[2]); }
    titik(n, v, x = 0, y = 0, z = 0) { const b = this.tulang[RANGKA.N[n]]; v.set(x, y, z); return b.localToWorld(v); }
    buang() { this.g.removeFromParent(); this.bahan.dispose(); for (const m of this.lod) m.skeleton.dispose(); }
  }
  return { muat, Burung, UNI, get UJUNG() { return UJUNG; }, get model() { return model; } };
})();
