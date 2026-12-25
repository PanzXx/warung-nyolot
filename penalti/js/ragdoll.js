// Ragdoll Verlet sederhana: tiap potongan badan = beberapa titik yang dihubungkan tongkat kaku.
// onHit(kecepatan) dipanggil saat potongan membentur tanah. Jaring di belakang gawang menahan badan.
const Ragdoll = (() => {
  const H = 1 / 60;
  function create(T, holder, onHit) {
    const GRAV = 15, GRIP = .8, { W, H: TOP } = Rules;
    const pts = [], sticks = [], pieces = [], tmp = new T.Vector3();
    let acc = 0;
    const V = (x, y, z) => new T.Vector3(x, y, z);
    function point(obj, local, vel) {
      obj.updateWorldMatrix(true, false);
      const p = holder.worldToLocal(obj.localToWorld(local.clone()));
      const o = { p, q: p.clone().addScaledVector(vel, -H), r: .06, was: p.clone(), d: p.clone() }; // d = posisi yang digambar
      pts.push(o); return o;
    }
    const stick = (a, b, len) => sticks.push({ a, b, len: len ?? a.p.distanceTo(b.p) });
    // Arah: 0 = dasar, 1 = atas, 2 = kiri, 3 = kanan
    function basis(P) {
      const up = P[1].d.clone().sub(P[0].d).normalize(), f = P[3].d.clone().sub(P[2].d).cross(up).normalize();
      return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(f), up, f));
    }
    function rigid(group, defs, vel, spin, radius) {
      const P = defs.map(([o, l]) => point(o, l, vel)); P.forEach(o => { o.r = radius; });
      P.forEach(o => { o.q.addScaledVector(spin.clone().cross(tmp.copy(o.p).sub(P[0].p)), -H); });
      for (let i = 0; i < P.length; i++) for (let k = i + 1; k < P.length; k++) stick(P[i], P[k]);
      holder.attach(group);
      const inv = basis(P).invert();
      pieces.push({ group, P, oq: inv.clone().multiply(group.quaternion), op: group.position.clone().sub(P[0].p).applyQuaternion(inv) });
      return P;
    }
    function limb(L, len, vel, spin) {
      const P = [point(L.a, V(0, 0, 0), vel), point(L.b, V(0, 0, 0), vel), point(L.b, V(0, -len, 0), vel)];
      P.forEach(o => { o.q.addScaledVector(spin.clone().cross(tmp.copy(o.p).sub(P[1].p)), -H); });
      stick(P[0], P[1]); stick(P[1], P[2]);
      holder.attach(L.a); holder.attach(L.b);
      pieces.push({ group: L.a, P, bone: 0 }, { group: L.b, P, bone: 1 });
      return P;
    }
    function sub() {
      for (const o of pts) {
        o.was.copy(o.p);
        const vx = (o.p.x - o.q.x) * .996, vy = (o.p.y - o.q.y) * .996, vz = (o.p.z - o.q.z) * .996;
        o.q.copy(o.p); o.p.x += vx; o.p.y += vy - GRAV * H * H; o.p.z += vz;
        const g = o.r;
        if (o.p.y < g) {
          o.p.y = g; const v = -vy / H;
          o.q.y = g - (v > 1.2 ? -vy * .5 : 0); o.q.x = o.p.x - vx * GRIP; o.q.z = o.p.z - vz * GRIP;
          if (v > 2.5) onHit(v);
        }
        if (o.p.z < -1.55 && o.q.z > -2.4 && Math.abs(o.p.x) < W && o.p.y < TOP) { o.p.z = -1.55; o.q.z = o.p.z + vz * .35; }
        if (o.p.z < 0 && Math.abs(o.p.x) > W - .1 && Math.abs(o.q.x) <= W - .1 && o.p.y < TOP) { o.p.x = Math.sign(o.p.x) * (W - .1); o.q.x = o.p.x + vx * .3; }
      }
      for (let k = 0; k < 7; k++) for (const s of sticks) {
        tmp.copy(s.b.p).sub(s.a.p); const d = tmp.length();
        if (d < 1e-6) continue;
        tmp.multiplyScalar((d - s.len) / d * .5); s.a.p.add(tmp); s.b.p.sub(tmp);
      }
    }
    const down = V(0, -1, 0);
    function step(dt) {
      acc = Math.min(acc + dt, .1); while (acc >= H) { acc -= H; sub(); }
      for (const o of pts) o.d.lerpVectors(o.was, o.p, acc / H); // di antara dua langkah, supaya slow-mo tetap mulus
      for (const m of pieces) {
        if (m.bone !== undefined) {
          const a = m.P[m.bone].d, b = m.P[m.bone + 1].d;
          m.group.position.copy(a);
          m.group.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(down.clone().applyQuaternion(m.group.quaternion), b.clone().sub(a).normalize())).normalize();
        } else {
          const q = basis(m.P); m.group.quaternion.copy(q).multiply(m.oq); m.group.position.copy(m.op).applyQuaternion(q).add(m.P[0].d);
        }
      }
    }
    return {
      rigid, limb, step, join: (a, b) => stick(a, b, 0),
      // Ditabrak sesuatu: semua titik dapat tambahan kecepatan
      push(v, spin = 0) { const c = pts[0].p.clone(); for (const o of pts) { o.q.addScaledVector(v, -H); if (spin) { o.q.x += (o.p.y - c.y) * spin * H; o.q.y -= (o.p.x - c.x) * spin * H; } } },
      groups: () => pieces.map(m => m.group),
    };
  }
  return { create };
})();
