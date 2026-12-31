// Phoenix di layar: memuat model, bahan bulu, LOD, memilih dan memadukan klip, ekor berpegas. Satu Burung = satu pemain.
// Yang dibutuhkan cuma keadaan (mode, laju, putar, miring, aksi), jadi pemain jauh memakai kode yang sama dan bulu tidak pernah dikirim.
const Phoenix = (() => {
  const { sin, cos, abs, min, max, PI, exp, hypot } = Math, TAU = PI * 2, G = Gerak, h = G.halus, NT = RANGKA.T.length, UNI = { uWaktu: { value: 0 }, uMatahari: { value: new THREE.Vector3(.4, .7, .5) }, uCahaya: { value: new THREE.Color(1, .9, .75) } }; let model = null, bahan = null;
  const LOKAL = RANGKA.T.map(t => t.p < 0 ? [t.x, t.y, t.z] : [t.x - RANGKA.T[t.p].x, t.y - RANGKA.T[t.p].y, t.z - RANGKA.T[t.p].z]);

  // bulu tipis tembus cahaya dari belakang, ujungnya menyala pelan seperti bara, dan bisa larut jadi abu waktu berubah wujud
  function olah(m) {
    m.userData.larut = { value: 0 }; m.userData.pijar = { value: 0 }; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.envMapIntensity = .75; m.shadowSide = THREE.DoubleSide;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, UNI, { uLarut: m.userData.larut, uPijar: m.userData.pijar }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAsal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsal = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uWaktu, uLarut, uPijar; uniform vec3 uMatahari, uCahaya; varying vec3 vAsal;
float acakW(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float asapW(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(acakW(i), acakW(i + vec3(1, 0, 0)), f.x), mix(acakW(i + vec3(0, 1, 0)), acakW(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(acakW(i + vec3(0, 0, 1)), acakW(i + vec3(1, 0, 1)), f.x), mix(acakW(i + vec3(0, 1, 1)), acakW(i + 1.), f.x), f.y), f.z); }`)
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
float larut = 1.; if (uLarut > .001) { larut = asapW(vAsal * 9.) * .7 + asapW(vAsal * 27.) * .3 - uLarut * 1.12 + .06; if (larut < 0.) discard; }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float nyala = asapW(vec3(vAsal.x * 5., vAsal.y * 5. + uWaktu * .7, vAsal.z * 5. + uWaktu * 1.6)); totalEmissiveRadiance *= .35 + nyala * nyala * 2.2 + uPijar * 2.4; if (uLarut > .001) totalEmissiveRadiance += vec3(2.6, .85, .16) * (1. - smoothstep(0., .13, larut));`)
        .replace('#include <opaque_fragment>', `float tembus = max(0., dot(-normal, uMatahari)); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * uCahaya * (tembus * .85 + pow(max(0., dot(-normalize(vViewPosition), uMatahari)), 5.) * .55) * (1. - metalnessFactor); outgoingLight += diffuseColor.rgb * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .14 * uCahaya; { float lm = dot(outgoingLight, vec3(.30, .59, .11)); outgoingLight = max(vec3(0.), mix(vec3(lm), outgoingLight, 1.05)); outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.6 + .05 + max(0., .55 - roughnessFactor) * 1.6 + totalEmissiveRadiance); }
#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'phoenix'; return m;
  }
  const muat = url => new Promise((ok, no) => new THREE.GLTFLoader().load(url, g => { model = g.scene; model.traverse(o => { if (o.isSkinnedMesh && !bahan) { bahan = o.material; for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap']) if (bahan[k]) bahan[k].anisotropy = 4; } }); ok(); }, undefined, no));

  const SATU = { bentang: 'bentang', lipat: 'lipat', lepas: 'lepas', mendarat: 'mendarat', panggil: 'panggil', burst: 'burst', jadiPhoenix: 'jadiPhoenix', jadiRoh: 'jadiRoh' };
  class Burung {
    constructor(o = {}) {
      this.g = new THREE.Group(); this.isi = THREE.salinRangka(model); this.g.add(this.isi); this.bahan = olah(bahan.clone()); this.lod = [0, 1, 2].map(i => this.isi.getObjectByName('Phoenix_LOD' + i)); this.tulang = RANGKA.T.map(t => this.isi.getObjectByName(t.n)); this.lod.forEach((m, i) => { m.material = this.bahan; m.castShadow = true; m.receiveShadow = i < 2; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .1, -.4), 2.6); m.visible = i === 0; });
      this.dasar = o.lod || 0; this.w = {}; this.w.diam = 1; this.fase = 0; this.t = 0; this.P = G.baru(); this.H = G.hasil(); this.aksi = null; this.aw = 0; this.eks = [0, 0, 0, 0]; this.eky = [0, 0, 0, 0]; this.lama = { yaw: 0, pitch: 0, roll: 0 }; this.mk = 1; this.sapu = 0; this.larut = 0; this.pijar = 0; this.lewat = 0; this.jauh = 0; this.kepakLalu = 0; this.bunyi = null; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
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
      this.g.position.set(s.x, s.y, s.z); this.e.set(-s.pitch * .82, s.yaw, s.roll); this.q.setFromEuler(this.e); this.g.quaternion.copy(this.q);
      // jauh dari kamera: gerakannya cukup dihitung sesekali
      this.lewat += dt; if (jarak > 42 && this.lewat < (jarak > 110 ? .09 : .04)) return; dt = min(.12, this.lewat); this.lewat = 0;
      const mau = this.pilih(s), k = 1 - exp(-dt * (s.mode === 'hinggap' ? 5 : 6.5)); let jm = 0; for (const n in mau) if (this.w[n] === undefined) this.w[n] = 0; for (const n in this.w) { this.w[n] += ((mau[n] || 0) - this.w[n]) * k; if (this.w[n] < .004 && !mau[n]) delete this.w[n]; else jm += this.w[n]; }
      let fr = 0, fw = 0; for (const n in this.w) { const K = G.klip[n]; if (['kepak', 'terbang', 'ngebut', 'naik', 'melayang', 'belokKiri', 'belokKanan'].includes(n)) { fr += this.w[n] * G.JUMLAH[n] / K.d; fw += this.w[n]; } } const lf = this.fase; if (fw > .01) this.fase += fr / fw * dt * TAU; this.kepakan = fw / (jm || 1); this.kepakBaru = Math.floor((this.fase - .4) / TAU) !== Math.floor((lf - .4) / TAU) && this.kepakan > .4;
      const P = this.P; P.fill(0); let aw = 0; if (this.aksi) { const a = this.aksi, K = G.klip[a.k]; a.t += dt; a.u += dt; aw = h(0, a.k === 'jadiPhoenix' ? .06 : a.k === 'lepas' ? .10 : .18, a.u) * (1 - h(K.d - .26, K.d, a.t)); this.aw = aw; if (a.t >= K.d) { this.aksi = null; aw = this.aw = 0; } } if (this.lalu) { this.lalu.t += dt; this.lalu.w *= exp(-dt * 12); if (this.lalu.w < .02) this.lalu = null; }
      const lw = this.lalu ? this.lalu.w * (1 - aw) : 0, sisa = (1 - aw - lw) / (jm || 1); for (const n in this.w) { const K = G.klip[n]; G.isi(n, this.t % K.d, this.fase, this.w[n] * sisa, P); } if (aw) G.isi(this.aksi.k, min(this.aksi.t, G.klip[this.aksi.k].d), this.fase, aw, P); if (lw) G.isi(this.lalu.k, min(this.lalu.t, G.klip[this.lalu.k].d), this.fase, lw, P);
      if (s.lihat) { P[G.NO.kY] += s.lihat[0] * .8; P[G.NO.lY] += s.lihat[0] * .3; P[G.NO.kP] += s.lihat[1] * .7; } G.pose(P, this.H); const Q = this.H.q, T = this.tulang; for (let i = 0; i < NT; i++) T[i].quaternion.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]);
      T[0].position.set(this.H.akar[0], this.H.akar[1], this.H.akar[2]); for (const [n, m] of [['bahuK', 1], ['bahuN', -1]]) { const i = RANGKA.N[n]; T[i].position.set(LOKAL[i][0] + this.H.bahu[0] * m, LOKAL[i][1] + this.H.bahu[1], LOKAL[i][2] + this.H.bahu[2]); }
      this.ekor(s, dt); this.bahan.userData.larut.value = this.larut; this.bahan.userData.pijar.value = this.pijar;
    }
    // ekor dan jambul tertinggal dari gerakan badan, makin ke ujung makin telat, lalu beriak pelan kena angin
    ekor(s, dt) {
      const L = this.lama, dy = Terbang.sudut(s.yaw - L.yaw) / dt, dp = (s.pitch - L.pitch) / dt; L.yaw = s.yaw; L.pitch = s.pitch; let y = max(-3, min(3, dy)) * .13, p = max(-3, min(3, dp)) * .11 + max(-.16, min(.16, -s.vy * .012)) * (s.mode === 'udara' ? 1 : 0); const an = s.mode === 'udara' || s.mode === 'dekat' ? .035 + min(.06, s.laju * .0025) : .010, N = RANGKA.N, T = this.tulang, q = this.q, e = this.e;
      for (let i = 0; i < 4; i++) { const k = 1 - exp(-dt * (9 - i * 1.7)); this.eks[i] += (y - this.eks[i]) * k; this.eky[i] += (p - this.eky[i]) * k; y = this.eks[i]; p = this.eky[i]; const f = this.t * (2.4 + s.laju * .16) - i * 1.05; for (const [n, o] of [['ekorT', 0], ['ekorK', .9], ['ekorN', -.9]]) { if (!i && o) continue; e.set(this.eky[i] * .9 + sin(f + o) * an * (.5 + i * .35), this.eks[i] * 1.1 + cos(f * .7 + o) * an * .5 * i, 0, 'YXZ'); q.setFromEuler(e); T[i ? N[n + i] : N.ekor].quaternion.multiply(q); } }
      e.set(-min(.5, s.laju * .013) + sin(this.t * 7) * min(.05, s.laju * .002), 0, 0); q.setFromEuler(e); T[N.jambul1].quaternion.multiply(q); T[N.jambul2].quaternion.multiply(q);
    }
    titik(n, v, x = 0, y = 0, z = 0) { const b = this.tulang[RANGKA.N[n]]; v.set(x, y, z); return b.localToWorld(v); }
    buang() { this.g.removeFromParent(); this.bahan.dispose(); for (const m of this.lod) m.skeleton.dispose(); }
  }
  return { muat, Burung, UNI, get model() { return model; } };
})();
