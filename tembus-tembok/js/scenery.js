// Membangun pemandangan sebuah map dari MAPS[..].theme: tekstur, pulau, langit, air/lava/tanah bulan, hiasan, cuaca.
const Scenery = (T, kit) => {
  const { toon, add, slab, renderer } = kit, SEA_Y = -1.1, D = World.D;
  let texs = [], q = World.rng(1);
  const rr = (a, b) => a + q() * (b - a);
  const tex = (w, h, draw, repeat) => { const t = kit.canvasTex(w, h, draw, repeat); texs.push(t); return t; };
  const flat = (color, extra) => new T.MeshBasicMaterial({ color, ...extra });
  const ys = World.landY;
  const wind = { value: 0 }, gust = { value: 1 }; let rich = true; // mode Bagus: rumput bergoyang, rumput pendek, dan debu melayang

  // ---------- tekstur ----------
  function brickTex(p) {
    const S = 1024, bumpC = document.createElement('canvas'); bumpC.width = bumpC.height = S;
    const b = bumpC.getContext('2d'); b.fillStyle = '#303030'; b.fillRect(0, 0, S, S);
    const map = tex(S, S, g => {
      g.fillStyle = p.mortar; g.fillRect(0, 0, S, S);
      const bh = S / p.rows, bw = S / p.per;
      for (let r = 0; r < p.rows; r++) {
        const off = r % 2 ? bw / 2 : 0;
        for (let i = -1; i < p.per; i++) {
          const x = i * bw + off, y = r * bh, id = r * 5 + ((i + p.per) % p.per) * 3, col = p.cols[id % p.cols.length], w = bw - 14, h = bh - 14, sh = 150 + (id * 37) % 90;
          const spots = Array.from({ length: p.rivets ? 0 : 16 }, () => [rr(8, w - 20), rr(8, h - 14), rr(3, 13), rr(2, 7)]);
          for (const xx of (i === -1 ? [x, x + S] : [x])) {
            g.save(); g.translate(xx + 7, y + 7); g.beginPath(); g.roundRect(0, 0, w, h, 15); g.clip();
            const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, p.hi); l.addColorStop(.16, col); l.addColorStop(.75, col); l.addColorStop(1, p.lo);
            g.fillStyle = l; g.fillRect(0, 0, w, h);
            spots.forEach(([a, c, d, e], k) => { g.fillStyle = k % 2 ? 'rgba(20,14,14,.2)' : 'rgba(255,250,235,.2)'; g.beginPath(); g.ellipse(a, c, d, e, .3, 0, 7); g.fill(); });
            if (p.rivets) for (const [a, c] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) { g.fillStyle = p.lo; g.beginPath(); g.arc(a, c + 2, 11, 0, 7); g.fill(); g.fillStyle = p.hi; g.beginPath(); g.arc(a, c - 1, 8, 0, 7); g.fill(); }
            g.restore();
            b.fillStyle = `rgb(${sh},${sh},${sh})`; b.beginPath(); b.roundRect(xx + 9, y + 9, w - 4, h - 4, 14); b.fill();
            spots.forEach(([a, c, d, e], k) => { b.fillStyle = k % 2 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.25)'; b.beginPath(); b.ellipse(xx + 7 + a, y + 7 + c, d, e, .3, 0, 7); b.fill(); });
          }
        }
      }
      for (const [c, st, lw] of [[g, p.crack, p.glow ? 7 : 4], [b, 'rgba(0,0,0,.8)', 5]]) {
        const s = World.rng(5), n = (a, z) => a + s() * (z - a); c.strokeStyle = st; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round';
        for (let i = 0; i < (p.rivets ? 12 : 40); i++) { let x = n(40, S - 90), y = n(40, S - 60); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += n(-18, 28), y += n(-10, 17)); c.stroke(); }
      }
      if (p.moss) for (const [mx, my, n] of [[220, 385, 60], [780, 870, 70], [660, 130, 34], [90, 900, 26]])
        for (let i = 0; i < n; i++) { g.fillStyle = p.moss[i % 4]; g.beginPath(); g.ellipse(mx + rr(-140, 140), my + rr(-18, 18) + (i % 5 ? 0 : rr(10, 46)), rr(9, 24), rr(5, 12), rr(-.5, .5), 0, 7); g.fill(); }
    }, true);
    const bump = new T.CanvasTexture(bumpC); bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.anisotropy = 4; texs.push(bump);
    return { map, bump };
  }
  const groundTex = p => tex(512, 512, (g, w, h) => {
    g.fillStyle = p.base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { g.strokeStyle = p.strokes[i % 3]; g.lineWidth = rr(2, 6); g.lineCap = 'round'; const x = rr(30, w - 100), y = rr(10, h - 20), l = rr(20, 70); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + rr(-9, 9), x + l, y + rr(-4, 4)); g.stroke(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = p.pebble; g.strokeStyle = 'rgba(30,20,20,.4)'; g.lineWidth = 2; g.beginPath(); g.ellipse(rr(20, w - 20), rr(20, h - 20), rr(3, 8), rr(2, 5), 0, 0, 7); g.fill(); g.stroke(); }
  }, true);

  // ---------- benda pelindung ----------
  const PROPS = {
    barrel(g, o) { const r = o.w / 2; add(g, new T.CylinderGeometry(r, r, o.h, 18), toon('#6f5442'), 0, o.h / 2, 0); for (const y of [.06, .5, .94]) add(g, new T.CylinderGeometry(r + .03, r + .03, .07, 18), toon('#8d3b2c'), 0, y, 0, false); },
    crate(g, o) { add(g, new T.BoxGeometry(o.w, o.h, .7), toon('#8a5a30'), 0, o.h / 2, 0); for (const y of [.08, o.h - .08]) add(g, new T.BoxGeometry(o.w + .06, .13, .77), toon('#b98247'), 0, y, 0, false); },
    iceblock(g, o) { add(g, new T.BoxGeometry(o.w, o.h, .7), toon('#9ed8f0'), 0, o.h / 2, 0); add(g, new T.BoxGeometry(o.w + .06, .12, .77), toon('#ffffff'), 0, o.h, 0, false); },
    mound(g, o) { add(g, new T.SphereGeometry(.5, 16, 12), toon('#f7fbff'), 0, .12, 0).scale.set(o.w * 1.15, (o.h - .1) * 2, 1); },
    snowman(g) {
      const w = toon('#fbfdff'), k = toon('#20222c'); add(g, new T.SphereGeometry(.42, 16, 12), w, 0, .36, 0); add(g, new T.SphereGeometry(.31, 16, 12), w, 0, .9, 0); add(g, new T.SphereGeometry(.22, 16, 12), w, 0, 1.27, 0);
      for (const s of [1, -1]) { for (const x of [-.08, .08]) add(g, new T.SphereGeometry(.028, 8, 6), k, x, 1.32, s * .2, false); add(g, new T.ConeGeometry(.035, .2, 8), toon('#ff8a2a'), 0, 1.26, s * .28, false).rotation.x = s * Math.PI / 2; for (const y of [.8, .95]) add(g, new T.SphereGeometry(.032, 8, 6), k, 0, y, s * .3, false); }
      add(g, new T.CylinderGeometry(.24, .24, .08, 14), toon('#d83a3a'), 0, 1.08, 0); add(g, new T.CylinderGeometry(.15, .17, .2, 14), k, 0, 1.55, 0); add(g, new T.CylinderGeometry(.25, .25, .03, 14), k, 0, 1.45, 0);
    },
    pumpkin(g, o) {
      const k = o.w / .85, or = toon('#f0801f'); g.scale.setScalar(k);
      for (let i = 0; i < 5; i++) { const m = add(g, new T.SphereGeometry(.32, 12, 10), or, Math.cos(i * 1.257) * .14, .33, Math.sin(i * 1.257) * .14); m.scale.set(.85, 1.02, .85); }
      add(g, new T.CylinderGeometry(.04, .06, .18, 6), toon('#4d6b33'), .02, .72, 0).rotation.z = .25;
      const gl = flat('#ffe45c'); for (const s of [1, -1]) { for (const x of [-.13, .13]) { const e = add(g, new T.CircleGeometry(.075, 3), gl, x, .42, s * .435, false); e.rotation.set(0, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI / 2 : Math.PI / 2); } const m = add(g, new T.CircleGeometry(.17, 14, Math.PI, Math.PI), gl, 0, .29, s * .44, false); if (s < 0) m.rotation.y = Math.PI; }
    },
    coffin(g, o) {
      const s = new T.Shape(), w = o.w / 2; s.moveTo(-w * .6, 0); s.lineTo(w * .6, 0); s.lineTo(w, o.h * .68); s.lineTo(w * .6, o.h); s.lineTo(-w * .6, o.h); s.lineTo(-w, o.h * .68);
      add(g, new T.ExtrudeGeometry(s, { depth: .45, bevelEnabled: false }), toon('#6b4226'), 0, 0, -.22);
      for (const z of [.25, -.25]) { add(g, new T.BoxGeometry(.07, .62, .03), toon('#d9b75a'), 0, .85, z, false); add(g, new T.BoxGeometry(.32, .07, .03), toon('#d9b75a'), 0, .98, z, false); }
    },
    canister(g, o) { const r = o.w / 2; add(g, new T.CylinderGeometry(r, r, o.h - .16, 18), toon('#e4e7ec'), 0, o.h / 2, 0); for (const y of [.1, o.h - .1]) add(g, new T.CylinderGeometry(r + .03, r + .03, .12, 18), toon('#f0903a'), 0, y, 0); add(g, new T.BoxGeometry(.2, .2, r * 2 + .05), flat('#5fe0ff'), 0, o.h * .55, 0, false); },
    pod(g, o) { add(g, new T.BoxGeometry(o.w, o.h, .75), toon('#aab1bf'), 0, o.h / 2, 0); add(g, new T.BoxGeometry(o.w + .05, .14, .8), toon('#f0903a'), 0, o.h * .5, 0, false); for (const x of [-.25, .25]) add(g, new T.BoxGeometry(.1, .1, .8), flat('#5fe0ff'), x, o.h * .8, 0, false); },
  };

  // ---------- hiasan pulau: hanya di luar jalur main & jalur tembak ----------
  const place = (g, x, z, s = 1, ry = 0) => { const o = new T.Group(); o.position.set(x, ys(x, z) - .06, z); o.scale.setScalar(s); o.rotation.y = ry; g.add(o); return o; };
  function deadTree(g, x, z, s, color) {
    const o = place(g, x, z, s, x), m = toon(color); let y = 0, lean = 0;
    for (let i = 0; i < 4; i++) { add(o, new T.CylinderGeometry(.2 - i * .04, .25 - i * .04, 1.1, 7), m, lean, y + .5, 0).rotation.z = i % 2 ? .14 : -.12; y += 1; lean += i % 2 ? -.09 : .09; }
    for (const [h, a, l, r] of [[1.9, .9, 1.3, 0], [2.6, -1, 1.5, .8], [3.3, .7, 1.2, 2.2], [3.7, -.5, 1.1, 4]]) { const b = new T.Group(); b.position.set(0, h, 0); b.rotation.set(0, r, a); o.add(b); add(b, new T.CylinderGeometry(.04, .1, l, 6), m, 0, l / 2, 0); add(b, new T.CylinderGeometry(.02, .05, l * .5, 5), m, .15, l * .9, 0).rotation.z = -.7; }
  }
  const penguin = (g, x, z, s = 1, ry = 0) => {
    const o = place(g, x, z, s, ry), k = toon('#23283a'), w = toon('#ffffff'), y = toon('#ffa42a');
    add(o, new T.CapsuleGeometry(.2, .28, 5, 12), k, 0, .4, 0); add(o, new T.SphereGeometry(.17, 12, 10), w, 0, .36, .085, false).scale.y = 1.35; add(o, new T.SphereGeometry(.16, 12, 10), k, 0, .76, 0);
    for (const e of [-.06, .06]) { add(o, new T.SphereGeometry(.035, 8, 6), w, e, .79, .13, false); add(o, new T.SphereGeometry(.018, 6, 6), k, e, .79, .16, false); add(o, new T.BoxGeometry(.1, .05, .18), y, e * 1.5, .05, .08); const f = add(o, new T.SphereGeometry(.1, 8, 6), k, e * 3.6, .45, 0); f.scale.set(.3, 1.6, .7); f.rotation.z = e * 6; }
    add(o, new T.ConeGeometry(.045, .14, 8), y, 0, .73, .2, false).rotation.x = Math.PI / 2; o.userData.waddle = rr(0, 6); return o;
  };
  const DECO = {
    pantai(g) {
      const wood = toon('#b98247'), leaf = [toon('#5f9438'), toon('#7bb045')], fr = [toon('#4f9a35'), toon('#68b13f')];
      for (const [x, z, k] of [[-12.2, 4.6, 1], [12.4, 4.2, 1.2], [11.6, -4, .8], [-9.4, 7.2, 1.1], [7.8, 7.8, .9]]) for (let i = 0; i < 4; i++) add(g, new T.IcosahedronGeometry(rr(.35, .6) * k, 1), leaf[i % 2], x + rr(-.6, .6) * k, ys(x, z) + .25 * k, z + rr(-.45, .45) * k);
      for (const [x, z] of [[-11.6, -2.6], [11.2, -2.4], [12.2, .8]]) { const t = new T.Group(); t.position.set(x, .3, z); g.add(t); for (const r of [[.8, 0, .8], [-.8, .6, .8], [0, .9, -.9]]) add(t, new T.BoxGeometry(.14, 1.7, .14), wood).rotation.set(...r); }
      for (const [x, z, s, ry] of [[-11.6, 1.5, 1, 0], [12.6, 1.8, 1.15, 2.6]]) {
        const p = place(g, x, z, s, ry);
        for (let i = 0; i < 6; i++) add(p, new T.CylinderGeometry(.15, .2, .8, 8), wood, i * i * .035, .4 + i * .72, 0).rotation.z = -i * .06;
        for (let i = 0; i < 7; i++) { const l = new T.Group(); l.position.set(.95, 4.5, 0); l.rotation.y = i * .9; p.add(l); const m = add(l, new T.SphereGeometry(1, 8, 6), fr[i % 2], 1, -.2, 0); m.scale.set(1.15, .1, .3); m.rotation.z = -.35; }
        for (let i = 0; i < 3; i++) add(p, new T.SphereGeometry(.13, 8, 6), toon('#6b4426'), .95 + Math.cos(i * 2.1) * .18, 4.3, Math.sin(i * 2.1) * .18);
      }
    },
    es(g) {
      const gr = toon('#2f7a62'), sn = toon('#ffffff'), tr = toon('#6b4a34');
      for (const [x, z, s] of [[-11.8, 1.2, 1.15], [12.3, 1.6, 1.3], [-12.2, -2.8, .9], [11.5, -3.2, .85], [-10.2, 6.6, 1], [10.8, 6.2, 1.1]]) { const p = place(g, x, z, s); add(p, new T.CylinderGeometry(.14, .18, .8, 8), tr, 0, .4, 0); [[1.15, 1.3, 1.1], [.9, 1.15, 1.85], [.6, 1, 2.55]].forEach(([r, h, y]) => { add(p, new T.ConeGeometry(r, h, 9), gr, 0, y, 0); add(p, new T.ConeGeometry(r * .62, h * .55, 9), sn, 0, y + h * .245, 0, false); }); }
      const ig = place(g, 13, 4.6, 1); add(ig, new T.SphereGeometry(1.3, 18, 10, 0, 7, 0, 1.6), toon('#dff0fa'), 0, 0, 0);
      for (const [x, z, s, r] of [[10.7, .4, 1, -.8], [11.3, -.7, .8, -1.2], [-10.8, -.8, 1.05, .9], [-10.9, 3.4, .85, 2.4]]) penguin(g, x, z, s, r);
    },
    api(g) {
      const ob = toon('#352a33'), gl = flat('#ff7a24'), hot = flat('#ffd860');
      for (const [x, z, s] of [[-11.9, 2, 1.2], [12.4, 1.6, 1.35], [11.4, -3.2, .8], [-11.4, -3.4, .9], [-9.6, 7, 1], [9.6, 7.2, 1.1]]) for (let i = 0; i < 4; i++) { const m = add(g, new T.ConeGeometry(rr(.3, .6) * s, rr(1.3, 3.4) * s, 5), ob, x + rr(-.7, .7) * s, ys(x, z) + .7 * s, z + rr(-.6, .6) * s); m.rotation.set(rr(-.25, .25), rr(0, 6), rr(-.25, .25)); }
      deadTree(g, -10.9, .2, .75, '#2b2024'); deadTree(g, 10.9, .3, .8, '#2b2024');
      for (const [x, z, r] of [[-10.6, 4.4, .9], [10.8, 4.8, 1.1], [-12.3, -.8, .7], [12.5, -1.4, .7]]) { const p = place(g, x, z); p.position.y += .1; const a = add(p, new T.CircleGeometry(r, 18), gl, 0, 0, 0, false), b = add(p, new T.CircleGeometry(r * .62, 18), hot, 0, .015, 0, false); a.rotation.x = b.rotation.x = -Math.PI / 2; a.castShadow = b.castShadow = false; for (let i = 0; i < 9; i++) add(p, new T.DodecahedronGeometry(.17, 0), ob, Math.cos(i * .7) * r, .02, Math.sin(i * .7) * r); }
    },
    kuburan(g) {
      const st = toon('#74807d'), ir = toon('#2a2f3a'), lamp = flat('#ffd75e');
      deadTree(g, -11.7, 1.6, 1.25, '#3a2c2c'); deadTree(g, 12.2, 1.4, 1.35, '#3a2c2c'); deadTree(g, 11.4, -3.4, .8, '#3a2c2c');
      for (const [x, z, t] of [[-10.7, 4.6, .1], [-12.4, -2.2, -.15], [10.7, 4.4, -.12], [12.6, -1.2, .16], [-9, 7, .1], [9.2, 7.2, -.08], [-10.9, -3, .2]]) { const p = place(g, x, z, 1, t * 3); p.rotation.z = t; add(p, new T.BoxGeometry(.75, .9, .2), st, 0, .45, 0); const c = add(p, new T.CylinderGeometry(.375, .375, .2, 18, 1, false, -Math.PI / 2, Math.PI), st, 0, .9, 0); c.rotation.x = Math.PI / 2; c.rotation.y = Math.PI; }
      for (const x of [-11, 11]) { const p = place(g, x, -1.2); add(p, new T.CylinderGeometry(.05, .07, 2.2, 8), ir, 0, 1.1, 0); add(p, new T.BoxGeometry(.3, .4, .3), lamp, 0, 2.35, 0, false); add(p, new T.ConeGeometry(.3, .25, 4), ir, 0, 2.68, 0).rotation.y = Math.PI / 4; }
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) add(g, new T.ConeGeometry(.05, 1.2, 5), ir, s * (10.4 + i * .42), ys(s * (10.4 + i * .42), 6.4) + .55, 6.4);
    },
    bulan(g) {
      const w = toon('#e9ecf2'), or = toon('#f0903a'), gy = toon('#7b8296'), gd = toon('#e3b64a'), rim = toon('#a8acba');
      const l = place(g, 12.2, 2.4, 1.1, -.5); add(l, new T.CylinderGeometry(.8, 1, 1, 8), gd, 0, 1.3, 0); add(l, new T.SphereGeometry(.75, 14, 10), w, 0, 2.2, 0); add(l, new T.CircleGeometry(.24, 14), flat('#5fe0ff'), 0, 2.3, .74, false);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, m = add(l, new T.CylinderGeometry(.05, .05, 1.7, 6), gy, Math.cos(a) * 1.15, .75, Math.sin(a) * 1.15); m.rotation.set(Math.sin(a) * -.5, 0, Math.cos(a) * .5); add(l, new T.CylinderGeometry(.24, .26, .08, 10), gy, Math.cos(a) * 1.5, .06, Math.sin(a) * 1.5); }
      const f = place(g, -11, -1.4); add(f, new T.CylinderGeometry(.035, .035, 3, 6), w, 0, 1.5, 0); add(f, new T.BoxGeometry(1.3, .4, .03), flat('#e0242e'), .67, 2.75, 0); add(f, new T.BoxGeometry(1.3, .4, .03), flat('#ffffff'), .67, 2.35, 0);
      const d = place(g, -12, 3.2, 1.2, .9); add(d, new T.CylinderGeometry(.08, .16, 1.5, 8), gy, 0, .75, 0); const dish = add(d, new T.SphereGeometry(.9, 16, 8, 0, 7, 0, 1), toon('#dfe3ea', { side: T.DoubleSide }), 0, 1.3, 0); dish.rotation.x = -2.2; add(d, new T.SphereGeometry(.1, 8, 6), or, 0, 1.9, .65);
      for (const [x, z, r] of [[-3.5, 4.6, .9], [4.4, 5.4, 1.25], [10.6, -3.6, .9], [-10.4, 6, 1], [0.6, 8, .8]]) { const m = add(g, new T.TorusGeometry(r, .16, 8, 22), rim, x, ys(x, z) + .02, z, false); m.rotation.x = Math.PI / 2; m.scale.z = .75; const c = add(g, new T.CircleGeometry(r, 20), toon('#74788a'), x, ys(x, z) + .02, z, false); c.rotation.x = -Math.PI / 2; c.castShadow = false; }
    },
  };

  // Bahan rumput yang bergoyang di kartu grafis; mode Hemat membuatnya diam
  function lawn(o) {
    const m = toon('#ffffff', o); m.onBeforeCompile = s => { s.uniforms.uT = wind; s.uniforms.uG = gust; s.vertexShader = 'uniform float uT, uG;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 at = (instanceMatrix * vec4(0., 0., 0., 1.)).xz; float sway = sin(uT * 1.7 + at.x * .6 + at.y * .5) * .5 + sin(uT * 3.9 + at.x * 2. - at.y) * .2 + .2; transformed.xz += vec2(sway, sway * .4) * uG * .9 * position.y * position.y;`); }; return m;
  }
  function island(map, tx, holes) {
    const th = map.theme, g = new T.Group(), [capC, capT] = th.cap;
    const wm = kit.wallMat(tx.brick, holes, th.wall.low, th.wall.glow), stone = toon(capC, capT ? { map: tx.brick.map, bumpMap: tx.brick.bump, bumpScale: 4 } : {});
    for (const [a, b, c, d] of map.solids) { const w = new T.Mesh(slab(a, b, c, d, .42), wm); w.castShadow = w.receiveShadow = true; g.add(w); }
    for (const [a, b, y] of map.caps) add(g, slab(a - .16, b + .16, y, y + .2, .74), stone);
    for (const [a, b] of map.foots) add(g, slab(a - .12, b + .12, 0, .16, .7), stone);
    for (const o of map.props) { const p = new T.Group(); p.position.set(o.x, 0, Math.abs(o.x) > 8 ? .1 : 0); g.add(p); PROPS[o.kind](p, o); }
    // Tulisan nisan ikut berlubang karena memakai material tembok yang sama
    for (const [x, text] of map.signs || []) {
      const t = tex(256, 256, c => { c.fillStyle = '#26302f'; c.textAlign = 'center'; c.font = '900 92px Georgia, serif'; c.fillText('RIP', 128, 104); let s = 54; do { c.font = `900 ${s -= 2}px Arial, sans-serif`; } while (c.measureText(text).width > 236); c.fillText(text, 128, 176); });
      const m = kit.wallMat({ map: t }, holes, [1, 1, 1]); m.transparent = true;
      for (const s of [1, -1]) { const p = new T.PlaneGeometry(.9, .9); if (s < 0) p.rotateY(Math.PI); p.translate(x, .78, s * .222); g.add(new T.Mesh(p, m)); }
    }

    const G = th.ground, pg = new T.PlaneGeometry(38, 26, 84, 60); pg.rotateX(-Math.PI / 2);
    const p = pg.attributes.position, tint = new Float32Array(p.count * 3), C = new T.Color(), wet = new T.Color(G.wet), edge = new T.Color(G.edge), dry = new T.Color('#ffffff');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = ys(x, z), e = Math.hypot(x / 15.5, (z - 1) / 9.5); p.setY(i, y);
      C.copy(dry).lerp(edge, T.MathUtils.smoothstep(e, .56, .74) * (.55 + .45 * Math.sin(x * 1.3) * Math.cos(z * 1.7)) * (y > -.6 ? 1 : 0)).lerp(wet, T.MathUtils.smoothstep(-y, .55, .95)); C.toArray(tint, i * 3);
    }
    pg.setAttribute('color', new T.BufferAttribute(tint, 3)); pg.computeVertexNormals();
    const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 3.4);
    const land = new T.Mesh(pg, toon('#ffffff', { map: tx.ground, vertexColors: true })); land.receiveShadow = true; g.add(land);

    if (th.grass) {
      const tufts = [], M = new T.Object3D(), blade = new T.ConeGeometry(.045, .42, 4); blade.translate(0, .2, 0);
      while (tufts.length < 110) { const x = rr(-14, 14), z = rr(-7.4, 9), e = Math.hypot(x / 15.5, (z - 1) / 9.5); if (e > .86 || e < .55 || (z > -5 && z < 4.5 && Math.abs(x) < 10.4) || (z < 0 && Math.abs(x) < 8.2)) continue; tufts.push([x, ys(x, z), z]); }
      const im = new T.InstancedMesh(blade, lawn(), tufts.length * 5);
      tufts.forEach(([x, y, z], i) => { for (let k = 0; k < 5; k++) { M.position.set(x + rr(-.13, .13), y - .03, z + rr(-.13, .13)); M.rotation.set(rr(-.45, .45), rr(0, 6), rr(-.45, .45)); M.scale.setScalar(rr(.6, 1.25)); M.updateMatrix(); im.setMatrixAt(i * 5 + k, M.matrix); im.setColorAt(i * 5 + k, C.set(th.grass[k % 3])); } });
      im.receiveShadow = true; g.add(im);
      // Rumput pendek di sekitar tembok, hanya mode Bagus. Tingginya di bawah betis dan tidak tumbuh di jalur pemain, jadi tidak menyembunyikan siapa pun
      const short = [], s = World.rng(77), low = new T.InstancedMesh(blade, lawn(), 900); while (short.length < 900) { const x = s() * 27 - 13.5, z = s() * 13 - 6, e = Math.hypot(x / 15.5, (z - 1) / 9.5); if (e > .84 || z > -.5 && z < 1.7) continue; short.push([x, z]); }
      short.forEach(([x, z], i) => { M.position.set(x, ys(x, z) - .01, z); M.rotation.set(s() * .8 - .4, s() * 6, s() * .8 - .4); M.scale.set(.7, .14 + s() * .24, .7); M.updateMatrix(); low.setMatrixAt(i, M.matrix); low.setColorAt(i, C.set(th.grass[i % 3])); }); low.receiveShadow = true; low.userData.fine = true; low.visible = rich; g.add(low);
    }
    const rock = toon(th.rock);
    for (let n = 0; n < 13;) { const x = rr(-15, 15), z = rr(-8, 10), e = Math.hypot(x / 15.5, (z - 1) / 9.5); if (e < .83 || e > .98) continue; n++; const m = add(g, new T.DodecahedronGeometry(rr(.25, .7), 0), rock, x, ys(x, z) + .08, z); m.rotation.set(rr(0, 3), rr(0, 3), 0); m.scale.y = .7; }
    DECO[th.deco](g);
    g.traverse(o => { if (o.isMesh) o.renderOrder = -2; });
    return g;
  }

  // ---------- permukaan di antara dua pulau ----------
  const HEAD = `varying vec3 w; uniform float t; uniform vec3 deep, mid, shal, haze, skyc, glint, sd; uniform float foamK;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float edge(vec2 p){ return length(vec2(p.x / 15.5, (p.y - 1.) / 9.5)) - .9; } // 0 = garis pantai
    void wave(inout vec2 g, vec2 p, vec2 d, float k, float s, float a){ g += d * a * cos(dot(d, p) * k + t * s); }
    void main(){ vec2 p = w.xz; vec3 V = cameraPosition - w, col; float dist = length(V); V /= dist;
      float px = max(length(dFdx(p)), length(dFdy(p))), fine = 1. - smoothstep(.12, 1.1, px), big = 1. - smoothstep(.8, 6., px);
      float e = min(edge(p), edge(vec2(-p.x, -${D.toFixed(1)} - p.y)));`;
  const TAIL = `col = mix(col, haze, smoothstep(120., 560., dist) * .85); gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
    }`;
  const SURFACE = {
    // Ombak dari turunan gelombang sinus + noise; kedalaman & buih dari bentuk pulau yang sama
    sea: `vec2 g = vec2(0.);
      wave(g, p, vec2(.25, .97), .55, 1.1, .10 * big); wave(g, p, vec2(-.6, .8), .9, 1.5, .08 * big); wave(g, p, vec2(.85, .5), 1.7, 2.1, .06 * fine); wave(g, p, vec2(-.95, .3), 2.9, 2.7, .05 * fine);
      vec2 q = p * .9 + vec2(t * .25, -t * .18); float n0 = noise(q), n1 = noise(q * 2.3 - t * .3);
      g += (vec2(noise(q + vec2(.35, 0.)), noise(q + vec2(0., .35))) - n0) * .9 * fine;
      vec3 N = normalize(vec3(-g.x, 1., -g.y)); float dep = smoothstep(0., 1.05, e);
      col = mix(shal, mid, smoothstep(0., .4, dep)); col = mix(col, deep, smoothstep(.35, 1., dep));
      float ridge = 1. - abs(n0 + n1 * .5 - .75) * 2.; col += shal * .6 * smoothstep(.82, .97, ridge) * fine * (1. - dep * .72);
      col = mix(col, skyc, clamp(pow(1. - max(dot(N, V), 0.), 4.) * .62, 0., .55));
      float band = N.x * .55 + N.z * .85; col *= 1. + .22 * (smoothstep(.02, .05, band) - smoothstep(.0, .03, -band)) * big;
      vec3 H = normalize(V + normalize(sd + vec3(0., .04, 0.)));
      col += glint * smoothstep(.55, .75, pow(max(dot(N, H), 0.), 90.)) * .85 * fine;
      col += glint * step(.93, noise(p * 3.1 + t * .7)) * step(.62, noise(p * .35 - t * .12)) * .55 * fine;
      float fn = noise(p * 2.6 + t * .35), wob = noise(p * .8 + 7.) * 2.6;
      float foam = 1. - smoothstep(.015, .03, e - .035 * sin(t * 1.1 + wob * 2.) - fn * .035);
      foam = max(foam, smoothstep(.86, .95, sin(e * 46. + t * 1.5 + wob) - fn * .3 + .12) * (1. - smoothstep(.12, .5, e)));
      foam = max(foam, smoothstep(.72, .78, noise(p * vec2(.22, .75) + vec2(t * .1, t * .35)) * .7 + fn * .3) * .75 * fine);
      col = mix(col, vec3(.97, 1., 1.), foam * .92 * foamK);`,
    // Kerak gelap yang retak, lava terang mengalir di celahnya
    lava: `vec2 q = p * .16 + vec2(t * .012, -t * .02); q += (vec2(noise(q * 2.1 + 3.), noise(q * 2.1 + 9.)) - .5) * .9;
      float r1 = abs(noise(q * 1.6) - .5) * 2., r2 = abs(noise(q * 4.3 + 5.) - .5) * 2., pulse = .85 + .15 * sin(t * 1.3 + p.x * .2 + p.y * .13);
      float hot = max(1. - smoothstep(.0, .30, r1), (1. - smoothstep(.0, .22, r2)) * .75 * big) * pulse; hot = max(hot, (1. - smoothstep(.0, .16, e - noise(p * .9 + t * .2) * .06)) * .95);
      vec3 crust = deep * (.75 + .6 * noise(p * 1.7) * fine + .3 * noise(p * .5));
      col = mix(crust, mid, smoothstep(.12, .55, hot)); col = mix(col, shal, smoothstep(.6, .95, hot));
      col += mid * .12;`,
    // Dataran berkawah
    moon: `vec2 g = vec2(0.); float s = 13.;
      for (int k = 0; k < 2; k++) { vec2 c = p / s + float(k) * 17.3, i = floor(c);
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 o = i + vec2(a, b), v = c - o - .25 - .5 * vec2(hash(o), hash(o + 7.7)); float R = .1 + .27 * hash(o + 3.1), d = length(v) / R;
          float sl = d < 1. ? smoothstep(.15, .95, d) : -.75 * (1. - smoothstep(1., 1.55, d)); g += v / max(length(v), 1e-4) * sl * smoothstep(1.5, .2, px / (s * R)); }
        s = 4.2; }
      float shade = dot(g, normalize(vec2(-.62, .79)));
      col = mix(deep, mid, .55 + .45 * noise(p * .12)); col *= 1. + (noise(p * 2.4) - .5) * .16 * fine; col *= 1. - clamp(shade, -.8, .9) * .52; col = mix(col, shal, clamp(-shade, 0., 1.) * .4); col *= mix(.6, 1., smoothstep(-.02, .14, e));`,
  };
  const surface = th => {
    const W = th.water, c = h => ({ value: new T.Color(h) });
    return new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, deep: c(W.deep), mid: c(W.mid), shal: c(W.shal), haze: c(W.haze), skyc: c(W.skyc), glint: c(th.sky.sun), sd: { value: new T.Vector3(...th.sky.dir).normalize() }, foamK: { value: W.foam } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: HEAD + SURFACE[W.kind] + TAIL,
    });
  };
  const skyMat = S => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    uniforms: { a: { value: new T.Color(S.a) }, b: { value: new T.Color(S.b) }, c: { value: new T.Color(S.c) }, sun: { value: new T.Color(S.sun) }, amt: { value: S.amt }, stars: { value: S.stars }, sd: { value: new T.Vector3(...S.dir).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, c, sun, sd; uniform float amt, stars;
      float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main(){ vec3 n = normalize(d); float y = max(n.y, 0.);
        vec3 k = mix(c, b, smoothstep(0., .17, y)); k = mix(k, a, smoothstep(.12, .62, y));
        float s = max(dot(n, sd), 0.); k += sun * (pow(s, 9.) * .22 + pow(s, 60.) * .25) * amt;
        vec3 g = n * 130., i = floor(g); float h = h3(i); k += stars * step(.985, h) * smoothstep(.36, .05, length(fract(g) - .5)) * (.4 + .6 * h3(i + 9.)) * smoothstep(.0, .12, y);
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` });

  // ---------- hiasan jauh ----------
  function clouds(B, cols, list) {
    const cloud = seed => tex(512, 256, g => {
      const s = World.rng(seed), n = 9, c = Array.from({ length: n }, (_, i) => [70 + i * 46 + s() * 18, 176 - Math.sin((i + .5) / n * Math.PI) * 72 - s() * 14, 34 + Math.sin((i + .5) / n * Math.PI) * 40]);
      [[10, cols[0]], [0, cols[1]], [-10, cols[2]]].forEach(([dy, f]) => { g.fillStyle = f; for (const [x, y, r] of c) { g.beginPath(); g.arc(x - dy * .4, y + dy, r * (dy < 0 ? .84 : 1), 0, 7); g.fill(); } });
      g.globalCompositeOperation = 'destination-out'; const l = g.createLinearGradient(0, 165, 0, 215); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = l; g.fillRect(0, 165, 512, 91);
    }), tx = [cloud(3), cloud(8), cloud(21)];
    list.forEach(([x, y, k], i) => { const m = new T.Mesh(new T.PlaneGeometry(k, k / 2), flat('#ffffff', { map: tx[i % 3], transparent: true, depthWrite: false, opacity: .95 })); m.position.set(x, y, -480 + i * 6); m.renderOrder = -7 + i * .1; B.g.add(m); B.drift.push([m, .9 + i * .15, 460]); });
  }
  const SKYLINE = [[-190, 95, 130], [120, 135, 170], [10, 62, 90], [260, 80, 120], [-330, 150, 190], [-70, 175, 150], [380, 160, 170]];
  const cones = (B, list, seg = 7) => { for (const [x, k, h, col, z = -430] of list) { const m = new T.Mesh(new T.ConeGeometry(k, h, seg), flat(col)); m.position.set(x, h / 2 - 3, z); m.rotation.y = x; B.g.add(m); } };
  function birds(B, color, n, speed, size) {
    const wing = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, -.18, 0, 0, .18, 1.2, .1, 0]), 3)), m = flat(color, { side: T.DoubleSide });
    for (let i = 0; i < n; i++) { const g = new T.Group(), a = new T.Mesh(wing, m), b = new T.Mesh(wing, m); b.rotation.y = Math.PI; g.add(a, b); g.scale.setScalar(size); g.userData = { a, b, k: i * 1.7, r: 9 + i * 4, y: 9 + i * 1.6, s: speed }; B.g.add(g); B.birds.push(g); }
  }
  const disc = (B, size, x, y, draw) => { const m = new T.Mesh(new T.PlaneGeometry(size, size), flat('#ffffff', { map: tex(512, 512, draw), transparent: true, depthWrite: false })); m.position.set(x, y, -500); m.renderOrder = -8; B.g.add(m); return m; };
  const BACK = {
    pantai(B) {
      clouds(B, ['#e59a94', '#ffd9c2', '#fff4e6'], SKYLINE); cones(B, [[-210, 60, 34, '#c79ab4'], [-150, 42, 22, '#b487a8'], [235, 75, 40, '#c79ab4'], [170, 40, 18, '#ac80a4']]); birds(B, '#ffffff', 6, 6, 1);
      const boat = new T.Group(); boat.position.set(-46, SEA_Y, -120); boat.scale.setScalar(2.2); B.g.add(boat); add(boat, new T.CylinderGeometry(1, .6, 1, 4), toon('#a5532f'), 0, .4, 0).scale.set(2.2, 1, .8); add(boat, new T.CylinderGeometry(.06, .06, 4, 6), toon('#6a4630'), 0, 2.6, 0);
      const s = new T.Shape(); s.moveTo(.15, 0); s.lineTo(2, .2); s.lineTo(.15, 3.2); add(boat, new T.ShapeGeometry(s), toon('#fff3d6', { side: T.DoubleSide }), 0, 1.2, 0, false); add(boat, new T.ShapeGeometry(s), toon('#dc4b38', { side: T.DoubleSide }), 0, 1.2, 0, false).scale.set(-.75, .85, 1); B.drift.push([boat, .7, 110]);
    },
    es(B) {
      clouds(B, ['#c3d3ea', '#f1eef6', '#ffffff'], SKYLINE); cones(B, [[-230, 95, 62, '#c6d9ec'], [-120, 70, 40, '#d6e4f2'], [60, 80, 46, '#cbdcee'], [190, 110, 74, '#bdd3e9'], [320, 90, 50, '#d3e2f1']], 5);
      const ice = toon('#dff3fc'), side = toon('#8fd0ea'); B.float = [];
      for (const [x, z, s] of [[-34, -86, 5], [40, -100, 7], [-70, -140, 11], [78, -150, 10], [14, -170, 6]]) { const b = new T.Group(); b.position.set(x, SEA_Y, z); B.g.add(b); for (let i = 0; i < 3; i++) { const m = add(b, new T.DodecahedronGeometry(s * rr(.6, 1), 0), i ? ice : side, rr(-.7, .7) * s, s * .15, rr(-.4, .4) * s); m.scale.y = rr(.9, 1.5); m.rotation.y = rr(0, 3); } B.float.push([b, rr(0, 6), .12]); }
      for (let i = 0; i < 15; i++) { const s = i % 2 ? -1 : 1, b = new T.Group(); b.position.set(s * rr(3, 27), SEA_Y, rr(-49, -12)); B.g.add(b); const r = rr(.9, 2.6); add(b, new T.CylinderGeometry(r, r * .92, .32, 7), side, 0, .04, 0); add(b, new T.CylinderGeometry(r * .98, r, .1, 7), toon('#ffffff'), 0, .24, 0, false); b.rotation.y = rr(0, 3); if (i % 5 === 0) { const p = penguin(b, 0, 0, .9, rr(-1, 1)); p.position.set(0, .28, 0); } B.float.push([b, rr(0, 6), .06]); }
    },
    api(B) {
      clouds(B, ['#2a1218', '#4a1e22', '#7a3128'], SKYLINE.map(([x, y, k]) => [x, y + 8, k * 1.15]));
      const v = new T.Mesh(new T.CylinderGeometry(17, 150, 112, 24, 1, true), flat('#ffffff', { map: tex(1024, 512, (g, w, h) => {
        const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5a2320'); l.addColorStop(.5, '#3a1a20'); l.addColorStop(1, '#702a22'); g.fillStyle = l; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,8,14,${rr(.15, .4)})`; const x = rr(0, w); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rr(10, 40), h); g.lineTo(x - rr(10, 40), h); g.fill(); }
        for (let i = 0; i < 16; i++) for (const [lw, c] of [[17, '#ff4a10'], [7, '#ffc24a']]) { const s = World.rng(40 + i), n = (a, b) => a + s() * (b - a); let x = i / 16 * w + n(0, 40), y = 0; const end = n(.35, 1) * h; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); while (y < end) g.lineTo(x += n(-16, 16), y += n(24, 50)); g.stroke(); }
      }) })); v.position.set(74, 50, -430); B.g.add(v);
      const lip = new T.Mesh(new T.CylinderGeometry(17, 17, 4, 24), flat('#ffb03a')); lip.position.set(74, 105, -430); B.g.add(lip);
      B.smoke = Array.from({ length: 9 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: kit.puffTex, color: i % 3 ? '#4a2226' : '#8a3a26', transparent: true, depthWrite: false })); m.renderOrder = -6; B.g.add(m); return m; });
      cones(B, [[-170, 70, 44, '#4a1b20'], [-260, 90, 60, '#5b2222'], [250, 80, 40, '#4a1b20']], 5); const ob = toon('#33262d');
      for (const [x, z, s] of [[-26, -78, 3.5], [30, -84, 4.5], [-50, -110, 7], [58, -120, 8], [-20, -30, 1.3], [21, -27, 1.5]]) for (let i = 0; i < 3; i++) { const m = add(B.g, new T.ConeGeometry(s * rr(.35, .6), s * rr(1.4, 2.8), 5), ob, x + rr(-.8, .8) * s, SEA_Y + s * .7, z + rr(-.5, .5) * s); m.rotation.set(rr(-.2, .2), rr(0, 5), rr(-.2, .2)); }
    },
    kuburan(B) {
      disc(B, 105, -46, 92, g => { const r = g.createRadialGradient(256, 256, 120, 256, 256, 256); r.addColorStop(0, 'rgba(220,235,255,.55)'); r.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512); g.fillStyle = '#f3f1dc'; g.beginPath(); g.arc(256, 256, 148, 0, 7); g.fill(); g.fillStyle = '#d5d3bd'; for (const [x, y, s] of [[200, 210, 30], [300, 190, 18], [290, 300, 38], [210, 320, 20], [340, 260, 14], [240, 262, 12]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } });
      clouds(B, ['#18204a', '#2a3768', '#46568c'], SKYLINE.map(([x, y, k]) => [x, y - 6, k])); cones(B, [[-200, 90, 34, '#31506a'], [-90, 70, 22, '#3a5c70'], [210, 100, 38, '#31506a']]); birds(B, '#0d1024', 9, 15, .75);
      const c = new T.Group(), k = flat('#1b2748'), win = flat('#ffd75e'); c.position.set(66, -2, -380); B.g.add(c); const bx = (x, w, h) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 8), k); m.position.set(x, h / 2, 0); c.add(m); }, tw = (x, r, h) => { bx(x, r * 1.6, h); const m = new T.Mesh(new T.ConeGeometry(r * 1.15, r * 2.4, 6), k); m.position.set(x, h + r * 1.2, 0); c.add(m); const l = new T.Mesh(new T.PlaneGeometry(r * .35, r * .8), win); l.position.set(x, h - r, 4.2); c.add(l); };
      bx(0, 60, 22); tw(-28, 6, 40); tw(28, 6, 36); tw(-9, 7, 56); tw(11, 5, 44); const hill = new T.Mesh(new T.ConeGeometry(95, 16, 12), k); hill.position.y = 0; c.add(hill);
      B.fog = Array.from({ length: 16 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: kit.puffTex, color: '#a8d0c0', transparent: true, depthWrite: false, opacity: .2 })); m.position.set(rr(-30, 30), rr(-.9, .1), rr(-52, -10)); m.scale.set(rr(12, 22), rr(1.8, 3.4), 1); B.g.add(m); B.drift.push([m, rr(.4, 1.1), 32]); return m; });
    },
    bulan(B) {
      B.earth = disc(B, 118, -50, 88, g => {
        const gl = g.createRadialGradient(256, 256, 170, 256, 256, 250); gl.addColorStop(0, 'rgba(110,180,255,.7)'); gl.addColorStop(1, 'rgba(110,180,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, 512, 512); g.save(); g.beginPath(); g.arc(256, 256, 186, 0, 7); g.clip(); g.fillStyle = '#2277d8'; g.fillRect(0, 0, 512, 512);
        for (const [f, s, n, a, b] of [['#4fa84a', 4, 9, 34, 74], ['#7cc05a', 9, 7, 16, 40], ['rgba(255,255,255,.85)', 14, 15, 20, 60]]) { const R = World.rng(s); g.fillStyle = f; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(80 + R() * 352, 80 + R() * 352, a + R() * (b - a), (a + R() * (b - a)) * (s === 14 ? .22 : .7), R() * 1.2, 0, 7); g.fill(); } }
        const sh = g.createRadialGradient(190, 190, 90, 256, 256, 200); sh.addColorStop(0, 'rgba(0,0,20,0)'); sh.addColorStop(1, 'rgba(0,0,20,.72)'); g.fillStyle = sh; g.fillRect(0, 0, 512, 512); g.restore();
      });
      cones(B, [[-240, 120, 34, '#4d5163'], [-110, 90, 20, '#5b5f71'], [50, 120, 26, '#535768'], [200, 130, 40, '#474b5c'], [340, 110, 28, '#5b5f71']], 9);
      const u = new T.Group(); u.position.set(20, 15, -88); B.g.add(u); add(u, new T.SphereGeometry(3, 20, 10), toon('#aab1c4'), 0, 0, 0).scale.y = .28; add(u, new T.SphereGeometry(1.3, 16, 10), toon('#7af0c8'), 0, .6, 0); for (let i = 0; i < 8; i++) add(u, new T.SphereGeometry(.2, 8, 6), flat(i % 2 ? '#ff5fa8' : '#ffe45c'), Math.cos(i * .785) * 2.6, -.2, Math.sin(i * .785) * 2.6, false); B.ufo = u; B.drift.push([u, 2.2, 60]);
      const rk = toon('#777b8c'); for (let i = 0; i < 16; i++) { const s = i % 2 ? -1 : 1, m = add(B.g, new T.DodecahedronGeometry(rr(.4, 1.5), 0), rk, s * rr(7, 30), SEA_Y + .2, rr(-48, -11)); m.rotation.set(rr(0, 3), rr(0, 3), 0); m.scale.y = .65; }
    },
  };
  function weather(W) {
    const pos = new Float32Array(W.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = q();
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { t: { value: 0 }, h: { value: 800 }, col: { value: new T.Color(W.color) }, size: { value: W.size }, fall: { value: W.fall }, sway: { value: W.sway }, blink: { value: W.blink } },
      vertexShader: `uniform float t, h, size, fall, sway, blink; varying float a;
        void main(){ vec3 r = position; float y = fract(r.y - t * fall * (.7 + r.x * .6)), s = r.x * 40.;
          vec3 p = vec3((r.x - .5) * 46. + sin(t * .6 + s) * sway, y * 14. - 1., 12. - r.z * 84. + cos(t * .5 + s) * sway);
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(size * h * .5 * projectionMatrix[1][1] / max(-v.z, .1), 1.5, 22.);
          a = smoothstep(0., .08, y) * smoothstep(1., .9, y) * smoothstep(1.2, 3., -v.z) * mix(1., .35 + .65 * sin(t * 3. + s * 7.), blink); }`,
      fragmentShader: `uniform vec3 col; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(col, smoothstep(.5, .28, d) * clamp(a, 0., 1.) * .92);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; return m;
  }

  // ---------- bangun & bongkar ----------
  let now = null;
  function build(map, holes) {
    if (now) dispose();
    q = World.rng(31); const th = map.theme, B = now = { g: new T.Group(), drift: [], birds: [], float: [] };
    const tx = { brick: brickTex(th.wall), ground: groundTex(th.ground) };
    B.islands = holes.map(h => { q = World.rng(31); return island(map, tx, h); });
    B.sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), skyMat(th.sky)); B.sky.renderOrder = -10; B.g.add(B.sky);
    B.sea = new T.Mesh(new T.PlaneGeometry(1200, 1200), surface(th)); B.sea.rotation.x = -Math.PI / 2; B.sea.position.set(0, SEA_Y, -300); B.g.add(B.sea);
    q = World.rng(12); BACK[th.deco](B);
    if (th.weather || th.dust) { B.air = weather(th.weather || th.dust); B.air.userData.fine = !th.weather; B.air.visible = rich || !!th.weather; B.g.add(B.air); }
    B.wad = []; [B.g, ...B.islands].forEach(r => r.traverse(o => { if (o.userData.waddle !== undefined) B.wad.push(o); }));
    return B;
  }
  function update(time, dt, cam) {
    const B = now; wind.value = time; B.sea.material.uniforms.t.value = time; B.sky.position.copy(cam.position);
    B.drift.forEach(([m, v, lim]) => { m.position.x += v * dt; if (m.position.x > lim) m.position.x = -lim; });
    B.birds.forEach(g => { const u = g.userData, a = time * .22 + u.k; g.position.set(Math.cos(a) * u.r - 3, u.y + Math.sin(time * .7 + u.k), -34 + Math.sin(a) * u.r); g.rotation.y = -a; const f = Math.sin(time * u.s + u.k * 3) * .5; u.a.rotation.z = f; u.b.rotation.z = -f; });
    B.float.forEach(([o, k, a]) => { o.position.y = SEA_Y + Math.sin(time * .9 + k) * a; o.rotation.z = Math.sin(time * .7 + k) * .03; });
    B.wad.forEach(o => { o.rotation.z = Math.sin(time * 5 + o.userData.waddle) * .12; });
    if (B.smoke) B.smoke.forEach((m, i) => { const k = (time * .05 + i / 9) % 1; m.position.set(74 + k * 70 + Math.sin(i * 3) * 8, 108 + k * 85, -425); m.scale.setScalar(26 + k * 75); m.material.opacity = Math.min(1, k * 6) * (1 - k) * .85; });
    if (B.ufo) { B.ufo.rotation.y = time * 1.4; B.ufo.position.y = 15 + Math.sin(time * 1.1) * 1.3; }
    if (B.air) { B.air.material.uniforms.t.value = time; B.air.material.uniforms.h.value = renderer.domElement.height; }
  }
  function dispose() {
    [now.g, ...now.islands].forEach(r => { r.removeFromParent(); r.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && !kit.shared.includes(o.material)) o.material.dispose(); }); });
    texs.forEach(t => t.dispose()); texs = []; now = null;
  }
  function setRich(v) { rich = v; gust.value = v ? 1 : 0; if (now) [now.g, ...now.islands].forEach(r => r.traverse(o => { if (o.userData.fine) o.visible = v; })); }
  return { build, update, setRich };
};
