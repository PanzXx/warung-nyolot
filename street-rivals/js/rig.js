// Rangka kendali: pose ditulis sebagai letak pinggul, tekukan badan, serta tujuan tangan dan kaki, lalu dihitung menjadi putaran tulang Ara.
// Ruang petarung: menghadap +Z, kiri = +X, atas = +Y. Sudut derajat [pitch, yaw, roll]: pitch + = membungkuk ke depan, yaw + = menoleh ke kiri, roll + = miring ke kanan.
const Rig = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, M4 = THREE.Matrix4, RAD = Math.PI / 180;
  const INTI = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const JARI = []; for (const s of ['Left', 'Right']) for (const j of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (const n of [1, 2, 3]) JARI.push(s + 'Hand' + j + n);
  // Ukuran acuan semua pose: petarung 1,82 m
  const ACUAN = { kaki: .965, lengan: .574 };
  const _e = new E(), _q = new Q(), _a = new V(), _b = new V(), _c = new V(), _d = new V(), _x = new V(), _m = new M4(), _m2 = new M4();
  const putar = (q, r) => q.setFromEuler(_e.set(r[0] * RAD, r[1] * RAD, r[2] * RAD, 'YXZ'));
  // kerangka dari arah tulang (Y) dan sumbu engsel (X)
  const bingkai = (m, d, h) => { _x.copy(h).addScaledVector(d, -h.dot(d)); if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0).addScaledVector(d, -d.x); _x.normalize(); _d.crossVectors(_x, d); return m.makeBasis(_x, d, _d); };

  class Badan {
    constructor(akar) {
      this.akar = akar; this.B = {}; akar.updateMatrixWorld(true); const P = {}, R = {}; // akar harus di titik nol dan belum diputar; skalanya ikut terhitung
      akar.traverse(o => { if (o.isBone || INTI.includes(o.name) || JARI.includes(o.name)) this.B[o.name] = o; });
      for (const n in this.B) { const b = this.B[n], m = b.matrixWorld, p = new V(), q = new Q(), s = new V(); m.decompose(p, q, s); P[n] = p; R[n] = q; }
      this.P0 = P; this.R0 = R; this.L0 = {}; for (const n in this.B) this.L0[n] = this.B[n].quaternion.clone();
      this.hips0 = this.B.Hips.position.clone(); this.indukHips = this.B.Hips.parent;
      const jarak = (a, b) => P[a].distanceTo(P[b]);
      this.la = jarak('LeftArm', 'LeftForeArm'); this.lb = jarak('LeftForeArm', 'LeftHand'); this.ka = jarak('LeftUpLeg', 'LeftLeg'); this.kb = jarak('LeftLeg', 'LeftFoot');
      this.k = (this.ka + this.kb) / ACUAN.kaki; this.kl = (this.la + this.lb) / ACUAN.lengan; this.mata = P.LeftFoot.y; this.telapak = P.LeftToeBase.z - P.LeftFoot.z;
      this.hipY = P.Hips.y / this.k; // tinggi pinggul berdiri dalam ukuran acuan
      // arah dan engsel waktu diam
      this.diam = {}; for (const s of ['Left', 'Right']) {
        const arah = (a, b) => new V().subVectors(P[b], P[a]).normalize(), d1 = arah(s + 'Arm', s + 'ForeArm'), d2 = arah(s + 'ForeArm', s + 'Hand'), k1 = arah(s + 'UpLeg', s + 'Leg'), k2 = arah(s + 'Leg', s + 'Foot');
        const ha = new V().crossVectors(d1, new V(0, 0, 1)).normalize(), hk = new V().crossVectors(k1, new V(0, 0, -1)).normalize(), f = (d, h) => new Q().setFromRotationMatrix(bingkai(_m, d, h)).invert();
        this.diam[s] = { a1: f(d1, ha), a2: f(d2, ha), k1: f(k1, hk), k2: f(k2, hk) };
      }
      this.D = {}; this.W = {}; this.q = {}; for (const n of INTI) { this.D[n] = new Q(); this.W[n] = new V(); this.q[n] = new Q(); } for (const n of JARI) this.q[n] = new Q();
      this.hp = new V(); this.hq = new Q(); // pinggul di dunia
      this.kepal = null; this.root = new Q(); this.rp = new V(); this.meleset = [0, 0, 0, 0];
    }
    anak(n, induk, D) { this.W[n].subVectors(this.P0[n], this.P0[induk]).applyQuaternion(D).add(this.W[induk]); return this.W[n]; }
    // titik di ruang tertentu menjadi titik dunia
    titik(out, sp, v, lawan) {
      const k = this.k; if (sp === 'r' || sp === 'g') { const d = this.kd || k; return out.set(v[0] * d, v[1] * k, v[2] * d).applyQuaternion(this.root).add(this.rp); }
      if (sp === 'w') return out.set(v[0], v[1], v[2]);
      let R = this, n = sp; if (sp.startsWith('P:')) { R = lawan || this; n = sp.slice(2); } else if (sp === 'c') n = 'Spine2'; else if (sp === 'h') n = 'Hips'; const s = R.k;
      return out.set(v[0] * s, v[1] * s, v[2] * s).applyQuaternion(R.D[n]).add(R.W[n]);
    }
    // Batang badan. akar = { x, z, y, yaw }, p = pose yang sudah dihitung (h, r, s, n)
    batang(akar, p) {
      const { D, W, P0 } = this, k = this.k; this.root.setFromAxisAngle(_a.set(0, 1, 0), akar.yaw); this.rp.set(akar.x, akar.y || 0, akar.z);
      const d0 = this.kd || k; W.Hips.set(p.h[0] * d0, p.h[1] * (p.hk || k), p.h[2] * d0).applyQuaternion(this.root).add(this.rp); D.Hips.copy(this.root).multiply(putar(_q, p.r));
      // tulang belakang: lengkungnya dibagi tidak rata, paling banyak di pinggang dan dada
      const s = p.s, bagi = [.3, .36, .34]; let d = D.Hips; ['Spine', 'Spine1', 'Spine2'].forEach((n, i) => { this.anak(n, i ? ['Spine', 'Spine1'][i - 1] : 'Hips', d); D[n].copy(d).multiply(putar(_q, [s[0] * bagi[i], s[1] * bagi[i], s[2] * bagi[i]])); d = D[n]; });
      this.anak('Neck', 'Spine2', d); const nn = p.n; D.Neck.copy(d).multiply(putar(_q, [nn[0] * .45, nn[1] * .45, nn[2] * .5]));
      if (p.pandang && p.pandang > 0) { // kepala mengarah ke titik di dunia
        this.anak('Head', 'Neck', D.Neck); _a.copy(p.mata).sub(W.Head); const q2 = new Q(), up = new V(0, 1, 0).applyQuaternion(D.Spine2), m = _m.lookAt(_a, _b.set(0, 0, 0), _c.copy(up).lerp(new V(0, 1, 0), .6).normalize()); q2.setFromRotationMatrix(m); q2.multiply(putar(_q, [nn[0] * .4, 0, nn[2] * .6]));
        const sudut = q2.angleTo(D.Spine2), w = p.pandang * Math.min(1, 1.25 / Math.max(.01, sudut)); D.Neck.copy(D.Spine2).slerp(q2, .42 * w); this.anak('Head', 'Neck', D.Neck); D.Head.copy(D.Spine2).slerp(q2, w);
      } else { this.anak('Head', 'Neck', D.Neck); D.Head.copy(D.Neck).multiply(putar(_q, [nn[0] * .55, nn[1] * .55, nn[2] * .5])); }
      for (const sisi of ['Left', 'Right']) { const t = sisi === 'Left' ? 1 : -1, b = t > 0 ? [p.b[0], p.b[1]] : [p.b[2], p.b[3]]; this.anak(sisi + 'Shoulder', 'Spine2', D.Spine2); D[sisi + 'Shoulder'].copy(D.Spine2).multiply(putar(_q, [0, -b[1] * t, b[0] * t])); this.anak(sisi + 'Arm', sisi + 'Shoulder', D[sisi + 'Shoulder']); this.anak(sisi + 'UpLeg', 'Hips', D.Hips); }
    }
    dua(asal, tujuan, a, b, kutub, d1, d2, h) { // tulang rangkap: hasil arah dan engselnya
      _a.subVectors(tujuan, asal); let L = _a.length(); const maks = (a + b) * .9985, sisa = L - maks; L = Math.min(Math.max(L, Math.abs(a - b) * 1.02 + .02), maks); _a.normalize(); const c = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))), s = Math.sqrt(1 - c * c);
      _b.copy(kutub).addScaledVector(_a, -kutub.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 1, 0).addScaledVector(_a, -_a.y); _b.normalize();
      d1.copy(_a).multiplyScalar(c).addScaledVector(_b, s).normalize(); d2.copy(_a).multiplyScalar(L).addScaledVector(d1, -a).normalize(); h.crossVectors(_b, _a).normalize(); h.negate(); // dari arah atas ke arah bawah
      h.crossVectors(d1, _a); if (h.lengthSq() < 1e-7) h.crossVectors(_b, _a); h.normalize(); return Math.max(0, sisa);
    }
    lengan(sisi, tujuan, kutub, puntir, tekuk) {
      const { D, W } = this, I = this.diam[sisi], d1 = new V(), d2 = new V(), h = new V(), A = W[sisi + 'Arm']; this.meleset[sisi === 'Left' ? 0 : 1] = this.dua(A, tujuan, this.la, this.lb, kutub, d1, d2, h); const t = sisi === 'Left' ? 1 : -1;
      D[sisi + 'Arm'].setFromRotationMatrix(bingkai(_m, d1, h)).multiply(I.a1); W[sisi + 'ForeArm'].copy(A).addScaledVector(d1, this.la);
      const f = D[sisi + 'ForeArm'].setFromRotationMatrix(bingkai(_m, d2, h)).multiply(I.a2), pq = new Q().setFromAxisAngle(d2, puntir * t * RAD * .55); f.premultiply(pq); W[sisi + 'Hand'].copy(W[sisi + 'ForeArm']).addScaledVector(d2, this.lb);
      const H = D[sisi + 'Hand'].copy(f).premultiply(pq.setFromAxisAngle(d2, puntir * t * RAD * .45)); if (tekuk) H.premultiply(pq.setFromAxisAngle(h, tekuk * RAD));
    }
    // kaki di lantai: [x, z, yaw, pitch, y]. pitch + = tumit naik, berporos di ujung telapak
    tapak(out, qf, v, akar) {
      const k = this.k, yaw = v[2] * RAD, pit = v[3] * RAD, r = akar || this.root; qf.setFromEuler(_e.set(pit, yaw, 0, 'YXZ')); const poros = pit >= 0 ? this.telapak : -this.telapak * .45;
      _a.set(0, -this.mata, poros).applyQuaternion(qf); _b.set(0, 0, poros).applyAxisAngle(_c.set(0, 1, 0), yaw); const d = this.kd || k; out.set(v[0] * d, v[4] * k, v[1] * d).add(_b).sub(_a); out.applyQuaternion(r).add(this.rp); qf.premultiply(r); return out;
    }
    tungkai(sisi, tujuan, kutub, qf, ujung) {
      const { D, W } = this, I = this.diam[sisi], d1 = new V(), d2 = new V(), h = new V(), A = W[sisi + 'UpLeg']; this.meleset[sisi === 'Left' ? 2 : 3] = this.dua(A, tujuan, this.ka, this.kb, kutub, d1, d2, h);
      D[sisi + 'UpLeg'].setFromRotationMatrix(bingkai(_m, d1, h)).multiply(I.k1); W[sisi + 'Leg'].copy(A).addScaledVector(d1, this.ka); D[sisi + 'Leg'].setFromRotationMatrix(bingkai(_m, d2, h)).multiply(I.k2); W[sisi + 'Foot'].copy(W[sisi + 'Leg']).addScaledVector(d2, this.kb);
      if (qf) { D[sisi + 'Foot'].copy(qf); _e.setFromQuaternion(_q.copy(this.root).invert().multiply(qf), 'YXZ'); D[sisi + 'ToeBase'].copy(this.root).multiply(_q.setFromEuler(_e.set(Math.min(_e.x, 0), _e.y, 0, 'YXZ'))); }
      else { D[sisi + 'Foot'].copy(D[sisi + 'Leg']).multiply(putar(_q, [ujung || 0, 0, 0])); D[sisi + 'ToeBase'].copy(D[sisi + 'Foot']); }
      this.anak(sisi + 'ToeBase', sisi + 'Foot', D[sisi + 'Foot']);
    }
    // putaran dunia menjadi putaran tulang setempat
    tutup(kepal) {
      const { D, R0, q } = this, induk = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', LeftShoulder: 'Spine2', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm', RightShoulder: 'Spine2', RightArm: 'RightShoulder', RightForeArm: 'RightArm', RightHand: 'RightForeArm', LeftUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg', LeftToeBase: 'LeftFoot', RightUpLeg: 'Hips', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg', RightToeBase: 'RightFoot' };
      this.hp.copy(this.W.Hips); this.hq.copy(D.Hips).multiply(R0.Hips);
      for (const n in induk) { const i = induk[n]; _q.copy(D[i]).multiply(R0[i]).invert(); q[n].copy(D[n]).multiply(R0[n]).premultiply(_q); }
      for (const n of JARI) { const w = kepal[n[0] === 'L' ? 0 : 1]; if (this.kepal && this.kepal[n]) q[n].copy(this.L0[n]).slerp(this.kepal[n], w); else q[n].copy(this.L0[n]); }
    }
    // tulis ke tulang yang digambar. hp, hq = pinggul dunia, q = putaran setempat
    tulis(hp, hq, q) {
      const I = this.indukHips; I.updateWorldMatrix(true, false); _m2.copy(I.matrixWorld).invert(); this.B.Hips.position.copy(hp).applyMatrix4(_m2); _q.setFromRotationMatrix(_m2.extractRotation(_m2)); this.B.Hips.quaternion.copy(_q).multiply(hq);
      for (const n in q) if (n !== 'Hips' && this.B[n]) this.B[n].quaternion.copy(q[n]);
    }
  }
  return { Badan, INTI, JARI, putar, ACUAN, RAD };
})();
