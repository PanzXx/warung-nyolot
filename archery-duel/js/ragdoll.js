// Tubuh lemas (Verlet 2D): sendi-sendi karakter dihubungkan tongkat kaku. Dipakai saat HP habis.
// Koordinatnya sama dengan karakter: meter, y ke atas, menurut sudut pandang pemiliknya (musuh ada di kanan).
const Ragdoll = (() => {
  const H = 1 / 120, G = 17, STICKS = [['neck', 'hip'], ['head', 'neck'], ['neck', 'eF'], ['eF', 'hF'], ['neck', 'eB'], ['eB', 'hB'], ['hip', 'kF'], ['kF', 'fF'], ['hip', 'kB'], ['kB', 'fB']], R = { head: .37, neck: .14, hip: .2 };
  // J = sendi dari Actor, v = kecepatan awal badan, at = nama sendi yang kena, hit = tambahan kecepatan di sendi itu, spin = putaran
  function make(J, { v = { x: 0, y: 0 }, at = 'neck', hit = { x: 0, y: 0 }, spin = 0, edge = 9, onHit = () => {} } = {}) {
    const P = {}; for (const k of ['head', 'neck', 'hip', 'eF', 'hF', 'eB', 'hB', 'kF', 'fF', 'kB', 'fB']) { const p = J[k], c = J.hip, x = v.x - (p.y - c.y) * spin + (k === at ? hit.x : 0), y = v.y + (p.x - c.x) * spin + (k === at ? hit.y : 0); P[k] = { x: p.x, y: Math.max(p.y, .05), ox: p.x - x * H, oy: Math.max(p.y, .05) - y * H, r: R[k] || .07 }; }
    const S = STICKS.map(([a, b]) => [P[a], P[b], Math.max(.08, Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y))]), all = Object.values(P), stiff = [P.head, P.hip, 1.05]; let acc = 0, calm = 0;
    function sub() {
      let fast = 0; for (const p of all) {
        let vx = (p.x - p.ox) * .998, vy = (p.y - p.oy) * .998; p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy - G * H * H; fast = Math.max(fast, Math.abs(vx) + Math.abs(vy));
        if (p.y < p.r) { const hard = -vy / H; p.y = p.r; p.oy = p.r + (hard > 1.5 ? vy * .42 : 0); p.ox = p.x - vx * .86; if (hard > 3) onHit(hard, p); }
        if (Math.abs(p.x) > edge) { const hard = Math.abs(vx) / H; p.x = Math.sign(p.x) * edge; p.ox = p.x + vx * .45; if (hard > 3) onHit(hard, p); }
      }
      for (let n = 0; n < 6; n++) { for (const [a, b, len] of S) pull(a, b, len, 1); const d = Math.hypot(P.head.x - P.hip.x, P.head.y - P.hip.y); if (d < stiff[2]) pull(P.head, P.hip, stiff[2], .35); }
      calm = fast < .25 * H ? calm + H : 0;
    }
    function pull(a, b, len, k) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, m = (d - len) / d * .5 * k; a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; }
    return {
      P, step(dt) { acc = Math.min(acc + dt, .08); while (acc >= H) { acc -= H; if (calm < .4) sub(); } },
      kick(x, y) { calm = 0; for (const p of all) { p.ox -= x * H; p.oy -= y * H; } },
      // Sendi untuk digambar, dalam bentuk yang sama dengan hasil Actor.pose()
      joints() { const J = {}; for (const k in P) J[k] = { x: P[k].x, y: P[k].y }; J.head.a = Math.atan2(P.head.y - P.neck.y, P.head.x - P.neck.x) - Math.PI / 2; return J; },
      get calm() { return calm >= .4; },
    };
  }
  return { make };
})();
