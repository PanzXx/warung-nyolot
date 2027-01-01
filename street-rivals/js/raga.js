// Tubuh petarung yang tampak: memuat model, mencampur klip Ara (AnimationMixer) dengan rangka kendali, langkah kaki, sentakan, muka, keringat, dan memar.
const Raga = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, { Badan, INTI, JARI, RAD } = Rig, { G, KUDA, pose } = Gerak;
  const pemuat = new THREE.GLTFLoader().setMeshoptDecoder(THREE.MeshoptDecoder), simpan = new Map(); let klip = null;
  const V_ASET = 1, muatSatu = url => { if (!simpan.has(url)) { const p = new Promise((ok, no) => pemuat.load(url, ok, undefined, no)); p.catch(() => simpan.delete(url)); simpan.set(url, p); } return simpan.get(url); };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, halus = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), dekat = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), lipat = a => Math.atan2(Math.sin(a), Math.cos(a));

  // kulit: hangat di tepi bayangan, makin lama bertarung makin berkeringat dan memar. Tidak ada darah
  const KULIT = { value: 0 };
  function bahan(m, u, o) {
    m = m.clone(); m.envMapIntensity = 1; if (u.cat && /suit/i.test(o.name)) m.color.set(u.cat);
    if (o.name === 'kulit') {
      m.roughness = .78; m.metalness = 0; if (u.warna) m.color.set(u.warna);
      m.onBeforeCompile = s => { s.uniforms.uKeringat = u.keringat; s.uniforms.uMemar = u.memar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAsli;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsli=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAsli;uniform float uKeringat;uniform float uMemar;float acak(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float riak(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(acak(i),acak(i+vec2(1,0)),f.x),mix(acak(i+vec2(0,1)),acak(i+vec2(1,1)),f.x),f.y);}`)
          .replace('#include <map_fragment>', `#include <map_fragment>\nfloat bercak=smoothstep(.56,.82,riak(vMapUv*23.)*.65+riak(vMapUv*61.)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.42,.45),bercak*uMemar*.75);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat basah=riak(vMapUv*160.);roughnessFactor=clamp(roughnessFactor*mix(.92,.56-.16*basah,uKeringat),.2,1.);`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nfloat tepi=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.5,.16,.09)*tepi*.16;reflectedLight.directDiffuse=pow(max(reflectedLight.directDiffuse,vec3(0.)),vec3(.93,.985,1.));`); };
      m.customProgramCacheKey = () => 'kulit3';
    } else if (o.name === 'polos') { m.vertexColors = true; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*.0085;'); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vColor.a;'); }; m.customProgramCacheKey = () => 'polos2'; }
    else if (/Eyes/.test(o.name)) { m.roughness = .18; }
    else if (m.transparent) { if (/brow|lash/i.test(o.name)) { m.depthWrite = false; m.alphaTest = .05; } else { m.transparent = false; m.alphaTest = .34; m.depthWrite = true; m.side = THREE.DoubleSide; m.roughness = .62; } }
    if (!/^(kulit|polos)$|Eye|Teeth|brow|lash|hair|beard|buzz|braid|face paint|clown/i.test(o.name)) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*uTebal;').replace('#include <common>', '#include <common>\nuniform float uTebal;'); s.uniforms.uTebal = { value: u.tebal }; }; m.customProgramCacheKey = () => 'kain'; }
    if (m.normalMap) m.normalScale.setScalar(.8); return m;
  }

  class Tubuh {
    constructor(data, gltf, mutu) {
      this.data = data; this.grup = THREE.salinRangka(gltf.scene); const g = this.grup; this.u = { keringat: { value: 0 }, memar: { value: 0 }, warna: data.kulit, cat: data.cat, tebal: 0 }; g.scale.setScalar(data.tinggi / data.asli); g.updateMatrixWorld(true);
      this.badan = new Badan(g); this.jala = []; this.muka = []; g.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = !/brow|lash|Eye|Teeth/i.test(o.name); o.receiveShadow = true; const nm = o.name; if (o.geometry) { const b = o.geometry; if (!b.boundingBox) b.computeBoundingBox(); this.u.tebal = /vest|jacket|coat|armou?r|harness|collar|strap|chain|belt/i.test(nm) ? .026 : .012; } if (/collar/i.test(nm) && !o.geometry.userData.rapi) { /* kerah bulu ikut dada saja, tidak ikut terangkat bahu */ o.geometry.userData.rapi = 1; const N = o.skeleton.bones.map(b => b.name), d = N.indexOf('Spine2'), w = o.geometry.attributes.skinIndex; if (d >= 0) for (let i = 0; i < w.array.length; i++) if (/Shoulder|Arm|Hand/.test(N[w.array[i]])) w.array[i] = d; w.needsUpdate = true; } o.material = bahan(o.material, this.u, { name: /^kulit/.test(nm) ? 'kulit' : /^polos/.test(nm) ? 'polos' : nm }); this.jala.push(o); if (o.morphTargetDictionary) this.muka.push(o); });
      this.mixer = new THREE.AnimationMixer(g); this.aksi = {}; const ada = new Set(Object.keys(this.badan.B)); for (const c of klip) { const k = new THREE.AnimationClip(c.name, c.duration, c.tracks.filter(t => ada.has(t.name.split('.')[0]))); const a = this.mixer.clipAction(k); a.paused = true; this.aksi[c.name] = a; }
      // kepalan diambil dari klip kuda-kuda Ara
      const kp = {}, kk = klip.find(c => c.name === 'kuda'); for (const t of kk.tracks) { const n = t.name.split('.')[0]; if (JARI.includes(n)) kp[n] = new Q().fromArray(t.values, 0); } this.badan.kepal = kp; this.pinggulKlip = {}; for (const c of klip) { const t = c.tracks.find(t => t.name === 'Hips.position'); this.pinggulKlip[c.name] = t; }
      this.hp = new V(); this.hq = new Q(); this.q = {}; for (const n of [...INTI, ...JARI]) this.q[n] = new Q(); this.op = new V(); this.oq = new Q(); this.o = {}; for (const n of [...INTI, ...JARI]) this.o[n] = new Q(); this.ot = 1; this.oT = .2; this.baru = true;
      this.kaki = [{ x: 0, z: 0, yaw: 0, t: 1, T: .2, ax: 0, az: 0, ay: 0, bx: 0, bz: 0, by: 0 }, { x: 0, z: 0, yaw: 0, t: 1, T: .2, ax: 0, az: 0, ay: 0, bx: 0, bz: 0, by: 0 }]; this.kakiSiap = false; this.pegas = { kx: 0, ky: 0, kz: 0, vx: 0, vy: 0, vz: 0 }; this.nafas = Math.random() * 6; this.ekspresi = { marah: .25, sakit: 0, buka: 0, senyum: 0, kedip: 0 }; this.kedip = 2; this.kuda = KUDA[data.gaya]; this.mata = new V(0, 1.7, 2); this.tkk = new V(); this.kunciGerak = ''; this.masuk = 0; this.larik = 0;
      if (mutu === 0) for (const o of this.jala) o.receiveShadow = true;
    }
    // ---- campuran: simpan selisih pose lama lalu hilangkan perlahan, jadi tidak pernah melompat ----
    sambung(T) { this.perlu = true; this.oT = T; }
    terap(dt) {
      const b = this.badan, H = b.hp, HQ = b.hq; if (this.baru) { this.baru = false; this.perlu = false; this.ot = 1; }
      if (this.perlu) { this.perlu = false; this.ot = 0; this.op.subVectors(this.hp, H); this.oq.copy(HQ).invert().premultiply(this.hq); for (const n in this.o) if (n !== 'Hips') this.o[n].copy(b.q[n]).invert().multiply(this.q[n]); }
      const w = this.ot >= 1 ? 0 : 1 - halus(this.ot); this.ot = Math.min(1, this.ot + dt / this.oT); this.hp.copy(H).addScaledVector(this.op, w); this.hq.copy(HQ); if (w > 0) this.hq.premultiply(_q.identity().slerp(this.oq, w));
      for (const n in this.q) { if (n === 'Hips') continue; this.q[n].copy(b.q[n]); if (w > 0) this.q[n].multiply(_q.identity().slerp(this.o[n], w)); }
    }
    // ---- langkah kaki ----
    langkah(akar, kuda, v, dt, paksa) {
      const s = Math.sin(akar.yaw), c = Math.cos(akar.yaw), k = this.badan.k, laju = Math.hypot(v.x, v.z), K = this.kaki; const mau = i => { const f = i ? kuda.rf : kuda.lf, x = f[1] * k, z = f[2] * k; return [akar.x + x * c + z * s + v.x * .17, akar.z - x * s + z * c + v.z * .17, akar.yaw + f[3] * RAD]; };
      if (!this.kakiSiap || paksa) { this.kakiSiap = true; for (const i of [0, 1]) { const [x, z, y] = mau(i); Object.assign(K[i], { x, z, yaw: y, t: 1 }); } }
      const beda = [0, 1].map(i => { const [x, z, y] = mau(i); return Math.hypot(x - K[i].x, z - K[i].z) + Math.abs(lipat(y - K[i].yaw)) * .16; });
      for (const i of [0, 1]) { const f = K[i]; if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.T); const [x, z, y] = mau(i); f.bx = x; f.bz = z; f.by = y; const u = halus(f.t); f.x = f.ax + (f.bx - f.ax) * u; f.z = f.az + (f.bz - f.az) * u; f.yaw = f.ay + lipat(f.by - f.ay) * u; if (f.t >= 1 && this.bunyiLangkah) this.bunyiLangkah(f.x, f.z, laju); } }
      const i = beda[0] > beda[1] ? 0 : 1, ambang = laju > .3 ? .13 : .085; if (beda[i] > ambang && K[i].t >= 1 && (K[1 - i].t >= 1 || K[1 - i].t > .8 && laju > 2)) { const f = K[i]; f.t = 0; f.T = clamp(.27 - laju * .035, .13, .27); f.ax = f.x; f.az = f.z; f.ay = f.yaw; }
      return [0, 1].map(i => { const f = K[i], dx = f.x - akar.x, dz = f.z - akar.z, angkat = f.t < 1 ? Math.sin(f.t * Math.PI) : 0, d = i ? kuda.rf : kuda.lf; return [d[0] === 'g' ? 'g' : 'g', (dx * c - dz * s) / k, (dx * s + dz * c) / k, lipat(f.yaw - akar.yaw) / RAD, d[4] + angkat * 16, angkat * (.05 + Math.min(.07, laju * .02))]; });
    }
    catatKaki(akar) { // kaki yang menapak diingat letaknya, supaya kuda-kuda berikutnya melangkah dari situ
      const b = this.badan; ['Left', 'Right'].forEach((s, i) => { const p = b.W[s + 'Foot'], f = this.kaki[i]; f.x = p.x; f.z = p.z; f.t = 1; _v.set(0, 0, 1).applyQuaternion(b.D[s + 'Foot']); f.yaw = Math.abs(_v.y) > .9 ? akar.yaw : Math.atan2(_v.x, _v.z); }); this.kakiSiap = true;
    }
    sentak(x, y, z) { const p = this.pegas; p.vx += x; p.vy += y; p.vz += z; }
    // pose kuda-kuda hidup: napas, goyang, langkah
    dasar(I, dt) {
      const K = this.kuda, D = {}; for (const k in K) D[k] = K[k]; this.nafas += dt * (2.1 + I.lelah * 3.4); const n = Math.sin(this.nafas), m = Math.sin(this.nafas * .5 + .7), L = I.lelah; const laju = Math.hypot(I.v.x, I.v.z);
      const ki = this.langkah(I.akar, K, I.v, dt, I.paksaKaki), ayun = Math.max(ki[0][5], ki[1][5]) * .5, s = Math.sin(I.akar.yaw), c = Math.cos(I.akar.yaw), vz = (I.v.x * s + I.v.z * c), vx = (I.v.x * c - I.v.z * s); this.condong = dekat(this.condong || 0, clamp(vz, -2, 3), 9, dt); this.miring = dekat(this.miring || 0, clamp(vx, -2, 2), 9, dt); const tx = (ki[0][1] + ki[1][1]) / 2, tz = (ki[0][2] + ki[1][2]) / 2;
      D.h = [K.h[0] + m * .012 + clamp(tx, -.2, .2) * .5, K.h[1] - .01 + n * .006 - L * .025 - ayun * .22, K.h[2] + m * .008 + clamp(tz, -.25, .25) * .5]; D.r = [K.r[0] + this.condong * 3.5 + L * 3, K.r[1] + m * 2, K.r[2] - this.miring * 2.6]; D.s = [K.s[0] + n * (1.4 + L * 2.4) + L * 7, K.s[1] - m * 2, K.s[2]]; D.n = [K.n[0] - L * 3, K.n[1], K.n[2]];
      D.lh = [K.lh[0], K.lh[1] + m * .008, K.lh[2] + n * .01 - L * .05, K.lh[3] + Math.sin(this.nafas * .83) * .012]; D.rh = [K.rh[0], K.rh[1], K.rh[2] + n * .012 - L * .04, K.rh[3] + Math.sin(this.nafas * .77 + 2) * .01]; D.lf = ki[0]; D.rf = ki[1]; return D;
    }
    // pakai klip Ara untuk seluruh badan
    dariKlip(nama, det, akar, geser) {
      const b = this.badan; for (const k in this.aksi) { const a = this.aksi[k]; if (k === nama) { a.enabled = true; a.setEffectiveWeight(1); if (!a.isRunning()) { a.play(); a.paused = true; } a.time = det; } else if (a.enabled) { a.stop(); a.enabled = false; } }
      this.mixer.update(0); const B = b.B; for (const n of INTI) if (n !== 'Hips') b.q[n].copy(B[n].quaternion); for (const n of JARI) b.q[n].copy(b.L0[n]).slerp(b.kepal[n], .45);
      _q.setFromAxisAngle(_v.set(0, 1, 0), akar.yaw); const P = B.Hips.position, s = this.grup.scale.x * (b.ka + b.kb) / .965 / this.grup.scale.x; b.hp.set(P.x * s + (geser ? geser[0] : 0), P.y * s, P.z * s + (geser ? geser[2] : 0)).applyQuaternion(_q); b.hp.x += akar.x; b.hp.z += akar.z; b.hq.copy(_q).multiply(B.Hips.quaternion);
    }
    lama(nama) { return this.aksi[nama].getClip().duration; }
    // ---- hitung satu badan dari perintah I: { akar, v, lelah, gerak, t, mata, pandang, paksaKaki } ----
    siap(I, dt) {
      const P = this.P = pose(I.gerak, I.t, this.D0 = I.dasar || this.dasar(I, dt)); this.badan.kd = I.kd || 0; if (I.kA) { const k = this.badan.k; P.hk = k + (I.kA - k) * clamp((P.h[1] - 1) / .3, 0, 1); } if (I.gerak && I.gerak.sakit && I.akarKaki !== false) { /* kaki tetap dari langkah */ }
      P.mata = this.mata; if (I.mata) this.mata.lerp(I.mata, 1 - Math.exp(-14 * dt)); P.pandang = P.pd[0] * (I.pandang ?? 1); const g = this.pegas, kk = 170, rd = 17; for (const a of ['x', 'y', 'z']) { g['v' + a] += (-g['k' + a] * kk - g['v' + a] * rd) * dt; g['k' + a] += g['v' + a] * dt; }
      if (I.gerak && I.gerak.lihat) P.pandang *= I.gerak.lihat; if (I.goyang) { const q = I.goyang; for (const a of ['h', 's', 'n']) if (q[a]) P[a] = P[a].map((v, i) => v + q[a][i]); } P.s = [P.s[0] + g.kx, P.s[1] + g.ky, P.s[2] + g.kz]; P.n = [P.n[0] + g.kx * 1.5, P.n[1] + g.ky * 1.4, P.n[2] + g.kz * 1.3]; this.I = I; this.badan.batang(I.akar, P);
    }
    kakiKe(lawan, sasaran) {
      const b = this.badan, P = this.P; ['Left', 'Right'].forEach((s, i) => { const K = P.kunci[i ? 'rf' : 'lf'], t = P.t; let j = 0; while (j < K.length - 1 && K[j + 1][0] <= t) j++; const A = K[j], B = K[j + 1]; let bq = null, w = 1, ujung = 0; const lut = (X, out, q) => { if (X[1] === 'g') { b.tapak(out, q, X.slice(2)); return 1; } b.titik(out, X[1], X.slice(2, 5), lawan); return 0; };
        if (!B || t <= A[0]) { w = lut(A, _t, _q1); ujung = A[1] === 'g' ? 0 : A[5] || 0; } else if (A[1] === B[1] && A[1] === 'g') { const o = Gerak.nilai(K, t, 5, 2, []); b.tapak(_t, _q1, o); w = 1; } else if (A[1] === B[1]) { const o = Gerak.nilai(K, t, 4, 2, []); b.titik(_t, A[1], o, lawan); ujung = o[3]; w = 0; } else { const u = halus((t - A[0]) / (B[0] - A[0])), wa = lut(A, _t, _q1), wb = lut(B, _t2, _q2); _t.lerp(_t2, u); if (wb) _q1.copy(_q2); w = wa * (1 - u) + wb * u; ujung = wa ? (B[5] || 0) * u : (A[5] || 0) * (1 - u); }
        if (sasaran && sasaran.kaki === i) { const d = _t.distanceTo(sasaran.p); if (d < .7) _t.lerp(sasaran.p, sasaran.w); }
        const kt = P[i ? 'rk' : 'lk']; _k.set(kt[0], kt[1], kt[2]).applyQuaternion(b.D.Hips); if (w > .5) { _v.set(0, 0, 1).applyQuaternion(_q1); _v.y = 0; if (_v.lengthSq() > .05) _k.addScaledVector(_v.normalize(), .8 * w); }
        _q2.copy(_q1); b.tungkai(s, _t, _k, w >= .999 ? _q2 : null, ujung); if (w > .01 && w < .999) { b.D[s + 'Foot'].slerp(_q1, w); b.D[s + 'ToeBase'].copy(b.D[s + 'Foot']); b.anak(s + 'ToeBase', s + 'Foot', b.D[s + 'Foot']); } });
    }
    tanganKe(lawan, sasaran) {
      const b = this.badan, P = this.P, t = P.t; ['Left', 'Right'].forEach((s, i) => { const K = P.kunci[i ? 'rh' : 'lh']; let j = 0; while (j < K.length - 1 && K[j + 1][0] <= t) j++; const A = K[j], B = K[j + 1]; if (!B || t <= A[0]) b.titik(_t, A[1], A.slice(2, 5), lawan); else if (A[1] === B[1]) b.titik(_t, A[1], Gerak.nilai(K, t, 3, 2, []), lawan); else { const u = halus((t - A[0]) / (B[0] - A[0])); b.titik(_t, A[1], A.slice(2, 5), lawan); b.titik(_t2, B[1], B.slice(2, 5), lawan); _t.lerp(_t2, u); }
        if (sasaran && sasaran.tangan === i) { const d = _t.distanceTo(sasaran.p); if (d < .62) _t.lerp(sasaran.p, sasaran.w); }
        const e = P[i ? 'rp' : 'lp']; _k.set(e[0], e[1], e[2]).applyQuaternion(b.D.Spine2); b.lengan(s, _t, _k, P[i ? 'rt' : 'lt'][0], P[i ? 'rw' : 'lw'][0]); });
    }
    selesai(dt) { this.badan.tutup(this.P.f); this.terap(dt); }
    bacaKaki() { const b = this.badan; this.grup.updateMatrixWorld(true); for (const n of ['LeftFoot', 'RightFoot', 'Head']) { b.W[n].setFromMatrixPosition(b.B[n].matrixWorld); b.D[n].setFromRotationMatrix(_m.extractRotation(b.B[n].matrixWorld)).multiply(_q.copy(b.R0[n]).invert()); } }
    gambar() { this.badan.tulis(this.hp, this.hq, this.q); }
    letak(n, out) { return out.setFromMatrixPosition(this.badan.B[n].matrixWorld); }
    wajah(dt, E) { const e = this.ekspresi; for (const k of ['marah', 'sakit', 'buka', 'senyum']) e[k] = dekat(e[k], E[k] || 0, k === 'sakit' ? 22 : 10, dt); this.kedip -= dt; if (this.kedip < 0) this.kedip = 1.6 + Math.random() * 3; e.kedip = E.pejam ? 1 : this.kedip < .13 ? 1 : 0; for (const o of this.muka) { const d = o.morphTargetDictionary, w = o.morphTargetInfluences; for (const k in d) w[d[k]] = k in e ? e[k] : 0; } }
    buang() { for (const o of this.jala) { o.material.dispose(); if (o.skeleton) o.skeleton.dispose(); } this.mixer.stopAllAction(); if (this.grup.parent) this.grup.parent.remove(this.grup); }
  }
  const _m = new THREE.Matrix4(), _v = new V(), _k = new V(), _t = new V(), _t2 = new V(), _q = new Q(), _q1 = new Q(), _q2 = new Q();
  async function muatKlip() { // klip Ara yang dipadatkan: lari, jalan, bangun, kepalan
    const r = await fetch(`aset/gerak.bin?v=${V_ASET}`); if (!r.ok) throw new Error('gerak ' + r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D = new Int16Array(b, 4 + n); let o = 0;
    return H.map(({ n, L, F, T }) => { const t = Float32Array.from({ length: F }, (_, i) => L * i / (F - 1)), P = new Float32Array(F * 3), R = T.map(() => new Float32Array(F * 4)); for (let f = 0; f < F; f++) { for (let c = 0; c < 3; c++) P[f * 3 + c] = D[o++] / 8192; for (const r of R) for (let c = 0; c < 4; c++) r[f * 4 + c] = D[o++] / 32767; } return new THREE.AnimationClip(n, L, [new THREE.VectorKeyframeTrack('Hips.position', t, P), ...T.map((b, i) => new THREE.QuaternionKeyframeTrack(b + '.quaternion', t, R[i]))]); });
  }
  async function muat(data, mutu) { if (!klip) klip = await muatKlip(); return new Tubuh(data, await muatSatu(`aset/${data.id}.glb?v=${V_ASET}`), mutu); }
  const lupa = simpanId => { for (const k of [...simpan.keys()]) { const id = (k.match(/aset\/(\w+)\.glb/) || [])[1]; if (id && !simpanId.includes(id)) { simpan.get(k).then(g => g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const n of ['map', 'normalMap', 'roughnessMap']) if (o.material[n]) o.material[n].dispose(); } })).catch(() => {}); simpan.delete(k); } } };
  return { muat, muatSatu, lupa, Tubuh, clamp, halus, dekat, lipat };
})();
