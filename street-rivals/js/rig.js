// Rangka kendali: pose ditulis sebagai letak pinggul, tekukan badan, serta tujuan tangan dan kaki, lalu dihitung menjadi putaran tulang Ara.
// Ruang petarung: menghadap +Z, kiri = +X, atas = +Y. Sudut derajat [pitch, yaw, roll]: pitch + = membungkuk ke depan, yaw + = menoleh ke kiri, roll + = miring ke kanan.
const Rig = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, M4 = THREE.Matrix4, RAD = Math.PI / 180;
  const INTI = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const JARI = []; for (const s of ['Left', 'Right']) for (const j of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (const n of [1, 2, 3]) JARI.push(s + 'Hand' + j + n);
  const INDUK = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck' }; for (const s of ['Left', 'Right']) Object.assign(INDUK, { [s + 'Shoulder']: 'Spine2', [s + 'Arm']: s + 'Shoulder', [s + 'ForeArm']: s + 'Arm', [s + 'Hand']: s + 'ForeArm', [s + 'UpLeg']: 'Hips', [s + 'Leg']: s + 'UpLeg', [s + 'Foot']: s + 'Leg', [s + 'ToeBase']: s + 'Foot' });
  // Tulang pembantu puntiran (Ara tidak punya). Tanpa ini seluruh puntiran lengan menumpuk di bahu: kulit dan kausnya terperas dan kelihatan ketarik.
  // [pembantu 0, pembantu 1, tulang ujung, pangkal?, mulai, selesai]. pangkal = puntiran nol di sendi lalu penuh di ujung (lengan atas, paha); kalau tidak, puntiran tangan disebar di lengan bawah
  const PILIN = {}; for (const s of ['Left', 'Right']) { PILIN[s + 'Arm'] = [s + 'ArmPilin0', s + 'ArmPilin1', s + 'ForeArm', 1, .14, .92]; PILIN[s + 'UpLeg'] = [s + 'UpLegPilin0', s + 'UpLegPilin1', s + 'Leg', 1, .06, .86]; PILIN[s + 'ForeArm'] = [s + 'ForeArmPilin0', s + 'ForeArmPilin1', s + 'Hand', 0, .14, .94]; }
  // Ukuran acuan semua pose: petarung 1,82 m
  const ACUAN = { kaki: .965, lengan: .574 };
  const _e = new E(), _q = new Q(), _q2 = new Q(), _q3 = new Q(), _a = new V(), _b = new V(), _c = new V(), _d = new V(), _x = new V(), _m = new M4(), _m2 = new M4(), d1 = new V(), d2 = new V(), hs = new V(), _u = new V(), _w = new V(), _n = new V(), _f = new V(), _t = new V(), _k = new V(), _ta = new V(), _tb = new V(), _tq = new Q(), _tq2 = new Q(), SATU = new Q(), ATAS = new V(0, 1, 0);
  const jepit = (x, a, b) => x < a ? a : x > b ? b : x, halus = u => u * u * (3 - 2 * u), lipat = a => Math.atan2(Math.sin(a), Math.cos(a));
  const putar = (q, r) => q.setFromEuler(_e.set(r[0] * RAD, r[1] * RAD, r[2] * RAD, 'YXZ'));
  // kerangka dari arah tulang (Y) dan sumbu engsel (X)
  const bingkai = (m, d, h) => { _x.copy(h).addScaledVector(d, -h.dot(d)); if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0).addScaledVector(d, -d.x); _x.normalize(); _d.crossVectors(_x, d); return m.makeBasis(_x, d, _d); };

  // dipanggil sekali untuk tiap model yang dimuat: tambah tulang pembantu, bagi bobot kulitnya menurut letak di sepanjang tulang, dan ukur lebar dada
  function pasangPilin(akar) {
    if (akar.userData.pilin) return akar.userData.pilin; const B = {}; akar.traverse(o => { if (o.isBone) B[o.name] = o; }); const ukur = { x: [], zd: [], zb: [] };
    for (const n in PILIN) for (const i of [0, 1]) { const b = new THREE.Bone(); b.name = PILIN[n][i]; B[n].add(b); B[b.name] = b; }
    const p = new V(), sudah = new Map(); akar.traverse(o => {
      if (!o.isSkinnedMesh) return; const S = o.skeleton, N = S.bones.map(b => b.name), T = {}, g = o.geometry, kulit = /^(kulit|polos)/.test(o.name) || /singlet|shirt|vest|jacket|coat|suit|tank|hoodie|top/i.test(o.name), d = N.indexOf('Spine2'), bd = S.boneInverses[d];
      for (const n in PILIN) { const i = N.indexOf(n); if (i < 0) continue; const K = PILIN[n], ada = N.indexOf(K[0]); T[i] = { inv: S.boneInverses[i], L: B[K[2]].position.y, K, a: ada < 0 ? S.bones.length : ada, b: ada < 0 ? S.bones.length + 1 : ada + 1 }; if (ada < 0) for (const j of [0, 1]) { S.bones.push(B[K[j]]); S.boneInverses.push(S.boneInverses[i].clone()); } } S.init();
      if (sudah.has(g)) return; sudah.set(g, 1); const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = P.count, I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), C = new Map();
      for (let v = 0; v < n; v++) {
        C.clear(); p.fromBufferAttribute(P, v); const tambah = (i, w) => { if (w > 0) C.set(i, (C.get(i) || 0) + w); };
        for (let j = 0; j < 4; j++) { const i = si.getComponent(v, j), w = sw.getComponent(v, j); if (w <= 0) continue; const t = T[i]; if (!t) { tambah(i, w); continue; }
          let u = jepit((_a.copy(p).applyMatrix4(t.inv).y / t.L - t.K[4]) / (t.K[5] - t.K[4]), 0, 1); u = u * u * (3 - 2 * u); const A = t.K[3] ? [t.a, t.b, i] : [i, t.a, t.b]; if (u < .5) { tambah(A[0], w * (1 - 2 * u)); tambah(A[1], w * 2 * u); } else { tambah(A[1], w * (2 - 2 * u)); tambah(A[2], w * (2 * u - 1)); } }
        const L = [...C].sort((a, b) => b[1] - a[1]).slice(0, 4), jml = L.reduce((s, a) => s + a[1], 0) || 1; let sisa = 255; L.forEach((a, j) => { const w = Math.round(a[1] / jml * 255); I[v * 4 + j] = a[0]; W[v * 4 + j] = w; sisa -= w; }); W[v * 4] += sisa;
        if (kulit && d >= 0 && L[0] && (L[0][0] === d || N[L[0][0]] === 'Spine1') && L[0][1] > .6) { _a.copy(p).applyMatrix4(bd); if (_a.y > -.14 && _a.y < .16) { ukur.x.push(Math.abs(_a.x)); (_a.z > 0 ? ukur.zd : ukur.zb).push(Math.abs(_a.z)); } }
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    });
    const s9 = (a, c) => a.length > 30 ? a.sort((x, y) => x - y)[Math.floor(a.length * .93)] : c; return akar.userData.pilin = { x: s9(ukur.x, .17), zd: s9(ukur.zd, .13), zb: s9(ukur.zb, .12) };
  }

  // sumbu tiap tulang yang boleh dipegang: ujungnya. Yang tidak ada di sini memakai sumbu tegak
  const BATANG = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'RightShoulder', 'RightArm', 'LeftUpLeg', 'RightUpLeg'];
  const SUMBU = { LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'LeftHandMiddle1', RightArm: 'RightForeArm', RightForeArm: 'RightHand', RightHand: 'RightHandMiddle1', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase' };

  class Badan {
    constructor(akar) {
      this.akar = akar; this.B = {}; akar.updateMatrixWorld(true); const P = {}, R = {}; // akar harus di titik nol dan belum diputar; skalanya ikut terhitung
      akar.traverse(o => { if (o.isBone || INTI.includes(o.name) || JARI.includes(o.name)) this.B[o.name] = o; });
      for (const n in this.B) { const b = this.B[n], m = b.matrixWorld, p = new V(), q = new Q(), s = new V(); m.decompose(p, q, s); P[n] = p; R[n] = q; }
      this.P0 = P; this.R0 = R; this.L0 = {}; this.L0i = {}; for (const n in this.B) { this.L0[n] = this.B[n].quaternion.clone(); this.L0i[n] = this.L0[n].clone().invert(); }
      this.hips0 = this.B.Hips.position.clone(); this.indukHips = this.B.Hips.parent;
      const jarak = (a, b) => P[a].distanceTo(P[b]);
      this.la = jarak('LeftArm', 'LeftForeArm'); this.lb = jarak('LeftForeArm', 'LeftHand'); this.ka = jarak('LeftUpLeg', 'LeftLeg'); this.kb = jarak('LeftLeg', 'LeftFoot');
      this.k = (this.ka + this.kb) / ACUAN.kaki; this.kl = (this.la + this.lb) / ACUAN.lengan; this.mata = P.LeftFoot.y; this.telapak = P.LeftToeBase.z - P.LeftFoot.z;
      this.hipY = P.Hips.y / this.k; // tinggi pinggul berdiri dalam ukuran acuan
      const u = akar.userData.pilin || {}, sk = akar.scale ? akar.scale.x : 1; this.dada = { x: (u.x || .17) * sk, zd: (u.zd || .13) * sk, zb: (u.zb || .12) * sk };
      // arah dan engsel waktu diam, serta arah telapak tangan
      this.diam = {}; this.diamI = {}; this.tlp = {}; for (const s of ['Left', 'Right']) {
        const arah = (a, b) => new V().subVectors(P[b], P[a]).normalize(), e1 = arah(s + 'Arm', s + 'ForeArm'), e2 = arah(s + 'ForeArm', s + 'Hand'), k1 = arah(s + 'UpLeg', s + 'Leg'), k2 = arah(s + 'Leg', s + 'Foot');
        const ha = new V().crossVectors(e1, new V(0, 0, 1)).normalize(), hk = new V().crossVectors(k1, new V(0, 0, -1)).normalize(), f = (d, h) => new Q().setFromRotationMatrix(bingkai(_m, d, h)).invert();
        const q = this.diam[s] = { a1: f(e1, ha), a2: f(e2, ha), k1: f(k1, hk), k2: f(k2, hk) }; this.diamI[s] = [q.a1.clone().invert(), q.a2.clone().invert(), q.k1.clone().invert()];
        const J = P[s + 'HandMiddle1'] ? s + 'Hand' : null; if (J) { const jr = arah(J, J + 'Middle1'), bk = arah(J + 'Pinky1', J + 'Index1'), tp = new V().crossVectors(jr, bk).multiplyScalar(s === 'Left' ? 1 : -1).normalize(); this.tlp[s] = { q: new Q().setFromRotationMatrix(bingkai(_m, jr, tp)).invert(), p: P[J].distanceTo(P[J + 'Middle1']) }; }
      }
      this.sumbu = {}; for (const n of INTI) { const u = SUMBU[n]; this.sumbu[n] = u && P[u] ? new V().subVectors(P[u], P[n]).normalize() : new V(0, 1, 0); }
      this.D = {}; this.W = {}; this.q = {}; for (const n of INTI) { this.D[n] = new Q(); this.W[n] = new V(); this.q[n] = new Q(); } for (const n of JARI) this.q[n] = new Q();
      this.hp = new V(); this.hq = new Q(); // pinggul di dunia
      this.koreksi = new V(); this.kepal = null; this.root = new Q(); this.rp = new V(); this.meleset = [0, 0, 0, 0]; this.bahu = [0, 0, 0, 0]; this.pil = {}; this.dt = 1 / 60; this.ingat = { siku: [null, null], lutut: [null, null], tangan: [null, null], bahu: [null, null], lengan: [null, null], kepala: [null, null], tapak: [null, null], pt: [0, 0], sisi: [0, 0], mundur: [0, 0] }; this.catat = { mustahil: [0, 0], bahu: [0, 0, 0, 0], siku: [0, 0], gelang: [0, 0], puntir: [0, 0] };
    }
    anak(n, induk, D) { this.W[n].subVectors(this.P0[n], this.P0[induk]).applyQuaternion(D).add(this.W[induk]); return this.W[n]; }
    // titik di ruang tertentu menjadi titik dunia. hadap (kalau diberi) = arah keluar permukaan lawan di titik pegangan
    titik(out, sp, v, lawan, hadap) {
      const k = this.k; if (sp === 'r' || sp === 'g') { const d = this.kd || k; return out.set(v[0] * d, v[1] * k, v[2] * d).applyQuaternion(this.root).add(this.rp); }
      if (sp === 'w') return out.set(v[0], v[1], v[2]);
      let R = this, n = sp; if (sp.startsWith('P:')) { R = lawan || this; n = sp.slice(2); } else if (sp.startsWith('S:')) n = sp.slice(2); /* S: = tulang sendiri */ else if (sp === 'c') n = 'Spine2'; else if (sp === 'h') n = 'Hips'; else if (sp === 'k') n = 'Head'; const s = R.k;
      out.set(v[0] * s, v[1] * s, v[2] * s); if (hadap) { const a = R.sumbu[n]; hadap.copy(out).addScaledVector(a, -out.dot(a)); if (hadap.lengthSq() < 1e-6) hadap.set(0, 0, 1); hadap.normalize().applyQuaternion(R.D[n]); }
      return out.applyQuaternion(R.D[n]).add(R.W[n]);
    }
    // Batang badan. akar = { x, z, y, yaw }, p = pose yang sudah dihitung (h, r, s, n)
    batang(akar, p) {
      const { D, W } = this, k = this.k; this.root.setFromAxisAngle(ATAS, akar.yaw); this.rp.set(akar.x, akar.y || 0, akar.z);
      const d0 = this.kd || k; W.Hips.set(p.h[0] * d0, p.h[1] * (p.hk || k), p.h[2] * d0).applyQuaternion(this.root).add(this.rp); D.Hips.copy(this.root).multiply(putar(_q, p.r));
      // tulang belakang: satu lengkungan yang dibagi tiga ruas, paling banyak di tengah
      const s = putar(_q3, p.s); let d = D.Hips, i = 0; for (const n of ['Spine', 'Spine1', 'Spine2']) { this.anak(n, INDUK[n], d); D[n].copy(d).multiply(_q.copy(SATU).slerp(s, [.3, .36, .34][i++])); d = D[n]; }
      this.anak('Neck', 'Spine2', d); const nn = p.n;
      if (p.pandang && p.pandang > 0) { // kepala mengarah ke titik di dunia
        D.Neck.copy(d).multiply(putar(_q, [nn[0] * .45, nn[1] * .45, nn[2] * .5])); this.anak('Head', 'Neck', D.Neck); _a.copy(p.mata).sub(W.Head); _u.set(0, 1, 0).applyQuaternion(D.Spine2); _m.lookAt(_a, _b.set(0, 0, 0), _c.copy(_u).lerp(ATAS, .6).normalize()); _q2.setFromRotationMatrix(_m).multiply(putar(_q, [nn[0] * .4, 0, nn[2] * .6]));
        const sudut = _q2.angleTo(D.Spine2), w = p.pandang * Math.min(1, 1.2 / Math.max(.01, sudut)) * (1 - halus(jepit((sudut - 1.75) / 1.1, 0, 1))); /* yang persis di belakang tidak ditengok: kepala tidak pernah berbalik sisi mendadak */ D.Neck.copy(D.Spine2).slerp(_q2, .42 * w); this.anak('Head', 'Neck', D.Neck); D.Head.copy(D.Spine2).slerp(_q2, w);
      } else { const nq = putar(_q3, nn); D.Neck.copy(d).multiply(_q.copy(SATU).slerp(nq, .45)); this.anak('Head', 'Neck', D.Neck); D.Head.copy(d).multiply(nq); }
      { const g = this.ingat.kepala; _q2.copy(d).invert(); _q3.copy(_q2).multiply(D.Head); _q2.multiply(D.Neck); if (g[0]) { const a = g[0].angleTo(_q2), c = g[1].angleTo(_q3), m = 19 * this.dt; if (c > m) _q3.copy(_q.copy(g[1]).slerp(_q3, m / c)); if (a > m) _q2.copy(_q.copy(g[0]).slerp(_q2, m / a)); if (a > m || c > m) { D.Neck.copy(d).multiply(_q2); D.Head.copy(d).multiply(_q3); this.anak('Head', 'Neck', D.Neck); } g[0].copy(_q2); g[1].copy(_q3); } else { g[0] = _q2.clone(); g[1] = _q3.clone(); } }
      for (let i = 0; i < 4; i++) this.bahu[i] = p.b[i]; for (const sisi of ['Left', 'Right']) { this.anak(sisi + 'Shoulder', 'Spine2', D.Spine2); D[sisi + 'Shoulder'].copy(D.Spine2); this.anak(sisi + 'Arm', sisi + 'Shoulder', D[sisi + 'Shoulder']); this.anak(sisi + 'UpLeg', 'Hips', D.Hips); }
    }
    geserBatang(x, y, z) { for (const n of BATANG) { const w = this.W[n]; w.x += x; w.y += y; w.z += z; } }
    // tulang rangkap: arah kedua ruas dan engselnya. Jangkauannya lunak: mulai m0 makin lambat, tidak pernah lewat m1, jadi siku dan lutut tidak pernah terkunci lurus. Hasil = jarak yang tidak tercapai
    dua(asal, tujuan, a, b, kutub, d1, d2, h, m0 = .96, m1 = .994) {
      _a.subVectors(tujuan, asal); const L0 = _a.length(), P = a + b, x = L0 / P; let L = x <= m0 ? L0 : (m0 + (m1 - m0) * (1 - Math.exp(-(x - m0) / (m1 - m0)))) * P; L = Math.max(L, Math.sqrt(a * a + b * b - 2 * a * b * .848)); /* paling jauh menekuk 148 derajat */ _a.normalize(); const c = jepit((a * a + L * L - b * b) / (2 * a * L), -1, 1), s = Math.sqrt(1 - c * c);
      _b.copy(kutub).addScaledVector(_a, -kutub.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 1, 0).addScaledVector(_a, -_a.y); _b.normalize();
      d1.copy(_a).multiplyScalar(c).addScaledVector(_b, s).normalize(); d2.copy(_a).multiplyScalar(L).addScaledVector(d1, -a).normalize();
      h.crossVectors(d1, _a); if (h.lengthSq() < 1e-7) h.crossVectors(_b, _a); h.normalize(); return Math.max(0, L0 - L);
    }
    // seberapa dalam titik p masuk ke badan sendiri (meter); out = arah keluarnya di dunia
    dalam(p, m, out) {
      const { D, W } = this, u = this.dada, k = this.k; _q2.copy(D.Spine2).invert(); _c.copy(p).sub(W.Spine2).applyQuaternion(_q2); const y = _c.y / k; let best = 0;
      if (y > -.4 && y < .4) { const f = y > .16 ? 1 - Math.min(1, (y - .16) / .2) * .5 : y < -.1 ? .92 : 1, rx = u.x * f + m, rz = (_c.z > 0 ? u.zd : u.zb) * f + m, r = Math.hypot(_c.x / rx, _c.z / rz); if (r < 1) { const n = Math.hypot(_c.x, _c.z) || 1, l = n / Math.max(.05, r) - n, ujung = Math.min(1, (y + .4) / .1, (.4 - y) / .06); best = l * ujung; out.set(_c.x / n || 0, 0, _c.z / n || 1).normalize().applyQuaternion(D.Spine2); } }
      _w.set(0, .085 * k, .02 * k).applyQuaternion(D.Head).add(W.Head); _w.subVectors(p, _w); const r2 = .1 * k + m, l2 = _w.length(); if (r2 - l2 > best) { best = r2 - l2; out.copy(_w).normalize(); } return best;
    }
    // Lengan. tulang selangka ikut: naik waktu lengan terangkat, maju waktu menjangkau atau menyilang, mundur waktu lengan ke belakang. pegang = { n, w }: telapak menghadap permukaan
    lengan(sisi, tujuan, kutub, puntir, tekuk, pegang) {
      const { D, W } = this, I = this.diam[sisi], kiri = sisi === 'Left', t = kiri ? 1 : -1, i = kiri ? 0 : 1, nS = sisi + 'Shoulder', nA = sisi + 'Arm', nF = sisi + 'ForeArm', nH = sisi + 'Hand', A = W[nA], P = this.la + this.lb, b = this.bahu, g = pegang && pegang.w > .01 && this.tlp[sisi];
      _t.copy(tujuan); _k.copy(kutub).normalize(); const mn = this.ingat.mundur; if (mn[i] > .001) { /* letak yang mustahil dicapai bahu manusia: tangannya ditarik ke depan dada */ _t.lerp(_a.set(.3 * t, -.06, .32).multiplyScalar(this.k).applyQuaternion(D.Spine2).add(W.Spine2), halus(mn[i])); } if (!g) { const l = this.dalam(_t, .035 * this.k, _n); if (l > 0) _t.addScaledVector(_n, l); }
      D[nS].copy(D.Spine2); this.anak(nA, nS, D[nS]); this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs);
      if (g) { // pergelangan mundur dari titik sentuh sepanjang telapak
        _f.copy(d2).addScaledVector(pegang.n, -d2.dot(pegang.n)); if (_f.lengthSq() < .04) _f.copy(ATAS).addScaledVector(pegang.n, -pegang.n.y); _f.normalize(); _t.addScaledVector(_f, -g.p * .78 * pegang.w).addScaledVector(pegang.n, .022 * this.k * pegang.w); this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs); }
      _q2.copy(D.Spine2).invert(); _u.copy(d1).applyQuaternion(_q2); _w.subVectors(_t, A).applyQuaternion(_q2); const x = _w.length() / P; _w.normalize(); const naik = Math.acos(jepit(-_u.y, -1, 1)) / RAD, jauh = jepit((x - .86) / .2, 0, 1);
      let up = jepit(Math.max(0, naik - 30) * .3 + b[i * 2] * .45 + jauh * 10 * _w.y, -8, 42), mj = jepit((_u.z > 0 ? 19 : 15) * _u.z + 15 * Math.max(0, -_u.x * t) + b[i * 2 + 1] * .45 + jauh * 10 * _w.z, -20, 34); { const l = this.ingat.bahu[i], m = 380 * this.dt; if (l) { up = jepit(up, l[0] - m, l[0] + m); mj = jepit(mj, l[1] - m, l[1] + m); } this.ingat.bahu[i] = [up, mj]; } this.catat.bahu[i * 2] = up; this.catat.bahu[i * 2 + 1] = mj;
      D[nS].multiply(putar(_q, [0, -mj * t, up * t])); this.anak(nA, nS, D[nS]); this.meleset[i] = this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs);
      for (let j = 0; j < 2; j++) { _f.copy(A).addScaledVector(d1, this.la); const l = this.dalam(_f, .03 * this.k, _n); if (l < .004) break; _k.addScaledVector(_n, l * 14).normalize(); this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs); } // siku tidak menembus rusuk
      // batas sendi bahu: kalau lengan atas terpuntir lebih dari kemampuan manusia, sikunya yang dipindah. Lalu siku bergerak menyambung, tidak pernah melompat ke sisi lain
      _q2.copy(D.Spine2).invert(); _w.set(t * .6, -1, -.25); this.susul('siku', i, _a.subVectors(_t, A), D.Spine2, _q2, _w, 19); this.meleset[i] = this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs); let lb = 0;
      for (let j = 0; j < 5; j++) { D[nA].setFromRotationMatrix(bingkai(_m, d1, hs)).multiply(I.a1); const p = this.puntiran(nA, nS), s0 = this.ingat.sisi[i]; let s = Math.sign(p) || 1, u = Math.abs(p); if (s0 && s !== s0 && u > 1.3 && 6.283 - u < 3.7) { s = s0; u = 6.283 - u; } this.ingat.sisi[i] = s; lb = u - 1.92; if (lb < .02 || j === 4) break; _a.subVectors(_t, A).normalize(); _k.addScaledVector(_a, -_k.dot(_a)).normalize().applyAxisAngle(_a, -s * Math.min(lb, .5)); this.dua(A, _t, this.la, this.lb, _k, d1, d2, hs); }
      if (this.ingat.siku[i]) this.ingat.siku[i].copy(_k).applyQuaternion(_q2.copy(D.Spine2).invert()); mn[i] = jepit(mn[i] + (lb > .45 ? 8 : -3) * this.dt, 0, 1); this.catat.mustahil[i] = mn[i];
      D[nA].setFromRotationMatrix(bingkai(_m, d1, hs)).multiply(I.a1); const f = D[nF].setFromRotationMatrix(bingkai(_m, d2, hs)).multiply(I.a2);
      // lengan atas dan lengan bawah berputar paling cepat 1700 derajat per detik terhadap badannya: tangan boleh tertinggal sesaat, tidak boleh berpindah mendadak
      { const g = this.ingat.lengan, l = g[i], m = 30 * this.dt; _q2.copy(D.Spine2).invert().multiply(D[nA]); _q3.copy(D[nA]).invert().multiply(f); if (l) { const a = l[0].angleTo(_q2), c = l[1].angleTo(_q3); if (a > m || c > m) { if (a > m) _q2.copy(_q.copy(l[0]).slerp(_q2, m / a)); if (c > m) _q3.copy(_q.copy(l[1]).slerp(_q3, m / c)); D[nA].copy(D.Spine2).multiply(_q2); f.copy(D[nA]).multiply(_q3); d1.set(0, 1, 0).applyQuaternion(_q.copy(D[nA]).multiply(this.diamI[sisi][0])); d2.set(0, 1, 0).applyQuaternion(_q.copy(f).multiply(this.diamI[sisi][1])); hs.set(1, 0, 0).applyQuaternion(_q); } l[0].copy(_q2); l[1].copy(_q3); } else g[i] = [_q2.clone(), _q3.clone()]; }
      W[nF].copy(A).addScaledVector(d1, this.la); W[nH].copy(W[nF]).addScaledVector(d2, this.lb);
      const H = D[nH].copy(f); if (puntir) H.premultiply(_q.setFromAxisAngle(d2, puntir * t * RAD)); if (tekuk) H.premultiply(_q.setFromAxisAngle(hs, tekuk * RAD)); this.catat.siku[i] = d1.angleTo(d2) / RAD; this.catat.puntir[i] = puntir; this.catat.gelang[i] = Math.abs(tekuk || 0);
      if (g) { // putar telapak ke permukaan, dalam batas pergelangan manusia
        _f.copy(d2).addScaledVector(pegang.n, -d2.dot(pegang.n)); if (_f.lengthSq() < .04) _f.copy(ATAS).addScaledVector(pegang.n, -pegang.n.y); _f.normalize(); _u.copy(pegang.n).negate(); _q2.setFromRotationMatrix(bingkai(_m, _f, _u)).multiply(g.q); // tujuan di dunia
        _q3.copy(_q2).multiply(_q.copy(f).invert()); if (_q3.w < 0) _q3.set(-_q3.x, -_q3.y, -_q3.z, -_q3.w); const pr = _q3.x * d2.x + _q3.y * d2.y + _q3.z * d2.z; let pt = lipat(2 * Math.atan2(pr, _q3.w)); _q.setFromAxisAngle(d2, -pt); _q3.multiply(_q); let gl = 2 * Math.acos(jepit(Math.abs(_q3.w), 0, 1)); if (Math.abs(pt) > 1.75) pt = this.ingat.pt[i] < 0 ? -1.75 : 1.75; this.ingat.pt[i] = pt; if (gl > 1.05) { _q3.copy(_q2.copy(SATU).slerp(_q3, 1.05 / gl)); gl = 1.05; } _q3.multiply(_q.setFromAxisAngle(d2, pt)).multiply(f); H.slerp(_q3, pegang.w); this.catat.gelang[i] = gl / RAD; this.catat.puntir[i] = pt / RAD * t; } else this.ingat.pt[i] *= .9;
      // tangan berputar paling cepat 1300 derajat per detik terhadap lengan bawah
      _q.copy(f).invert().multiply(H); let r = this.ingat.tangan[i]; if (r) { const s = r.angleTo(_q), m = 22 * this.dt; if (s > m) _q.copy(_q2.copy(r).slerp(_q, m / s)); H.copy(f).multiply(_q); } else r = this.ingat.tangan[i] = new Q(); r.copy(_q);
    }
    // puntiran lengan atas terhadap bahu (radian), sama dengan yang disebar ke tulang pembantu
    puntiran(n, induk) { _q.copy(this.D[induk]).multiply(this.R0[induk]).invert(); _q2.copy(this.D[n]).multiply(this.R0[n]).premultiply(_q).premultiply(this.L0i[n]); return lipat(2 * Math.atan2(_q2.y, _q2.w)); }
    // kutub sendi (siku, lutut) mengejar yang diminta, paling cepat m radian per detik. sumbu = arah pangkal ke ujung, alami = arah yang dilewati kalau harus berbalik
    susul(jenis, i, sumbu, D, Di, alami, m) {
      sumbu.normalize(); _k.addScaledVector(sumbu, -_k.dot(sumbu)); if (_k.lengthSq() < 1e-6) return; _k.normalize(); let L = this.ingat[jenis][i]; if (L) { _c.copy(L).applyQuaternion(D); _c.addScaledVector(sumbu, -_c.dot(sumbu)); if (_c.lengthSq() > .002) { _c.normalize(); const c = jepit(_c.dot(_k), -1, 1), x = Math.acos(c), b = m * this.dt; if (x > b) { _d.crossVectors(_c, _k); let tanda = Math.sign(_d.dot(sumbu)) || 1; if (x > 1.9) { _d.crossVectors(sumbu, _c); _b.copy(alami).applyQuaternion(D); tanda = Math.sign(_d.dot(_b)) || tanda; } _k.copy(_c).applyAxisAngle(sumbu, tanda * b); } } } else L = this.ingat[jenis][i] = new V(); L.copy(_k).applyQuaternion(Di);
    }
    lupa() { const g = this.ingat; for (const k of ['siku', 'lutut', 'tangan', 'bahu', 'lengan', 'kepala', 'tapak']) g[k][0] = g[k][1] = null; for (const k of ['pt', 'sisi', 'mundur']) g[k][0] = g[k][1] = 0; }
    // kaki di lantai: [x, z, yaw, pitch, y]. pitch + = tumit naik, berporos di ujung telapak
    tapak(out, qf, v, akar) {
      const k = this.k, yaw = v[2] * RAD, pit = v[3] * RAD, r = akar || this.root; qf.setFromEuler(_e.set(pit, yaw, 0, 'YXZ')); const poros = pit >= 0 ? this.telapak : -this.telapak * .45;
      _a.set(0, -this.mata, poros).applyQuaternion(qf); _b.set(0, 0, poros).applyAxisAngle(ATAS, yaw); const d = this.kd || k; out.set(v[0] * d, v[4] * k, v[1] * d).add(_b).sub(_a); out.applyQuaternion(r).add(this.rp); qf.premultiply(r); return out;
    }
    // sama, tetapi bola kakinya sudah di dunia
    tapakDunia(out, qf, x, z, yaw, pitch, y) { const pit = pitch * RAD; qf.setFromEuler(_e.set(pit, yaw, 0, 'YXZ')); const poros = pit >= 0 ? this.telapak : -this.telapak * .45, g = poros - this.telapak; _a.set(0, -this.mata, poros).applyQuaternion(qf); return out.set(x + Math.sin(yaw) * g, y + this.rp.y, z + Math.cos(yaw) * g).sub(_a); }
    tungkai(sisi, tujuan, kutub, qf, ujung, w) {
      const { D, W } = this, I = this.diam[sisi], A = W[sisi + 'UpLeg'], i = sisi === 'Left' ? 0 : 1; _k.copy(kutub); _q2.copy(D.Hips).invert(); _w.set(0, 0, 1); this.susul('lutut', i, _t.subVectors(tujuan, A), D.Hips, _q2, _w, 17); const wt = w ?? (qf ? 1 : 0); /* kaki yang mengayun meluruskan lututnya bertahap, kaki yang menapak boleh hampir lurus */ this.meleset[i + 2] = this.dua(A, tujuan, this.ka, this.kb, _k, d1, d2, hs, .9 + .072 * wt, .997);
      D[sisi + 'UpLeg'].setFromRotationMatrix(bingkai(_m, d1, hs)).multiply(I.k1); W[sisi + 'Leg'].copy(A).addScaledVector(d1, this.ka); D[sisi + 'Leg'].setFromRotationMatrix(bingkai(_m, d2, hs)).multiply(I.k2); W[sisi + 'Foot'].copy(W[sisi + 'Leg']).addScaledVector(d2, this.kb);
      const F = D[sisi + 'Foot'], J = D[sisi + 'ToeBase']; if (wt < .999) { F.copy(D[sisi + 'Leg']).multiply(putar(_q, [ujung || 0, 0, 0])); if (wt > .01) F.slerp(qf, wt); } else F.copy(qf);
      J.copy(F); if (wt > .01) { _e.setFromQuaternion(_q.copy(this.root).invert().multiply(qf), 'YXZ'); _q2.copy(this.root).multiply(_q.setFromEuler(_e.set(Math.min(_e.x, 0), _e.y, 0, 'YXZ'))); J.slerp(_q2, wt); }
      // telapak dan jari yang lepas dari lantai berputar paling cepat 1100 derajat per detik terhadap tulang di atasnya
      { const g = this.ingat.tapak, l = g[i], n = D[sisi + 'Leg'], m = 19 * this.dt; _q.copy(n).invert().multiply(F); _q2.copy(F).invert().multiply(J); if (l) { if (wt < .999) { const a = l[0].angleTo(_q), c = l[1].angleTo(_q2); if (a > m) _q.copy(_q3.copy(l[0]).slerp(_q, m / a)); if (c > m) _q2.copy(_q3.copy(l[1]).slerp(_q2, m / c)); F.copy(n).multiply(_q); J.copy(F).multiply(_q2); } l[0].copy(_q); l[1].copy(_q2); } else g[i] = [_q.clone(), _q2.clone()]; }
      this.anak(sisi + 'ToeBase', sisi + 'Foot', D[sisi + 'Foot']);
    }
    // letak telapak dari putaran setempat (untuk rekaman)
    majuKaki(s, hp, hq, q) { const { R0, P0, D, W } = this; let p = 'Hips'; _tq.copy(R0.Hips).invert().premultiply(hq); _ta.copy(hp); _tq2.copy(hq); for (const n of [s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase']) { _ta.add(_tb.subVectors(P0[n], P0[p]).applyQuaternion(_tq)); _tq2.multiply(q[n]); _tq.copy(R0[n]).invert().premultiply(_tq2); W[n].copy(_ta); D[n].copy(_tq); p = n; } }
    // kaki selama pose dicampur: pinggul dan paha memakai campurannya, telapak dibawa ke p. Jadi kaki yang menapak tidak meluncur waktu gerakan berganti
    tapakCampur(s, hp, hq, q, p, qf) {
      const { R0, P0 } = this, I = this.diam[s], U = s + 'UpLeg', L = s + 'Leg', F = s + 'Foot'; _tq.copy(R0.Hips).invert().premultiply(hq); _ta.subVectors(P0[U], P0.Hips).applyQuaternion(_tq).add(hp); _tq2.copy(R0[U]).invert().premultiply(_tq.copy(hq).multiply(q[U]));
      _k.crossVectors(_t.subVectors(p, _ta).normalize(), _tb.set(1, 0, 0).applyQuaternion(_tq.copy(_tq2).multiply(this.diamI[s][2]))); this.dua(_ta, p, this.ka, this.kb, _k, d1, d2, hs, .972, .997); p.copy(_ta).addScaledVector(d1, this.ka).addScaledVector(d2, this.kb);
      _tq.setFromRotationMatrix(bingkai(_m, d1, hs)).multiply(I.k1).multiply(R0[U]); q[U].copy(hq).invert().multiply(_tq); _tq2.setFromRotationMatrix(bingkai(_m, d2, hs)).multiply(I.k2).multiply(R0[L]); q[L].copy(_tq).invert().multiply(_tq2); q[F].copy(_tq2).invert().multiply(_tq.copy(qf).multiply(R0[F]));
    }
    // putaran dunia menjadi putaran tulang setempat
    tutup(kepal) {
      const { D, R0, q } = this; this.hp.copy(this.W.Hips); this.hq.copy(D.Hips).multiply(R0.Hips);
      for (const n in INDUK) { const i = INDUK[n]; _q.copy(D[i]).multiply(R0[i]).invert(); q[n].copy(D[n]).multiply(R0[n]).premultiply(_q); }
      for (const n of JARI) { const w = kepal[n[0] === 'L' ? 0 : 1]; if (this.kepal && this.kepal[n]) q[n].copy(this.L0[n]).slerp(this.kepal[n], w); else q[n].copy(this.L0[n]); }
    }
    // tulis ke tulang yang digambar. hp, hq = pinggul dunia, q = putaran setempat
    tulis(hp, hq, q) {
      const I = this.indukHips; I.updateWorldMatrix(true, false); _m2.copy(I.matrixWorld).invert(); this.B.Hips.position.copy(hp).applyMatrix4(_m2); _q.setFromRotationMatrix(_m2.extractRotation(_m2)); this.B.Hips.quaternion.copy(_q).multiply(hq);
      for (const n in q) if (n !== 'Hips' && this.B[n]) this.B[n].quaternion.copy(q[n]); this.pilin();
    }
    // sebar puntiran ke tulang pembantu, dari pose mana pun (rangka kendali maupun rekaman)
    pilin() {
      const B = this.B; for (const n in PILIN) { const K = PILIN[n]; if (!B[K[0]]) return; const u = K[3] ? n : K[2]; if (K[3]) _q.copy(this.L0i[u]).multiply(B[u].quaternion); else _q.copy(B[u].quaternion).multiply(this.L0i[u]);
        let t = 2 * Math.atan2(_q.y, _q.w), l = this.pil[n]; t = lipat(t); if (l !== undefined) { const d = lipat(t - l); t = Math.abs(l + d) < 3.5 ? l + d : t; } this.pil[n] = t; const a = K[3] ? -t : t / 2, b = K[3] ? -t / 2 : t; B[K[0]].quaternion.set(0, Math.sin(a / 2), 0, Math.cos(a / 2)); B[K[1]].quaternion.set(0, Math.sin(b / 2), 0, Math.cos(b / 2)); }
    }
  }
  return { Badan, BATANG, INTI, JARI, INDUK, PILIN, pasangPilin, putar, ACUAN, RAD, jepit, lipat };
})();
