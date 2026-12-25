// Lapangan kampung: tanah, gawang bambu, rumah, penonton, kambing, ayam. Hanya pemandangan, tidak ikut menghitung hasil.
const Field = (T, kit) => {
  const { toon, add, fuse, canvasTex, outlineMat } = kit, { W, H, SPOT } = Rules, S5 = Math.sin, flat = (color, o) => new T.MeshBasicMaterial({ color, ...o });
  const THEMES = {
    siang: { sky: ['#1f86ee', '#7cc8fb', '#e2f6ff'], hemi: ['#eaf6ff', '#a98c55', 1.75], light: ['#fff3da', 2.5], sun: ['#fffbe0', 60, 120], hill: ['#6fa57a', '#8fbd8d'], grass: '#8cc152' },
    sore: { sky: ['#4a6fc4', '#ff9f6b', '#ffe1a0'], hemi: ['#ffe2c4', '#a5774a', 1.7], light: ['#ffb870', 2.9], from: [-14, 9.5, 11], sun: ['#fff0b8', 70, 34], hill: ['#8a6a86', '#b98478'], grass: '#a9b84c' },
    malam: { sky: ['#0a1233', '#27306b', '#5a4a86'], hemi: ['#c9d2ff', '#6a6a94', 2.4], light: ['#dfe6ff', 2], sun: ['#f5f3d8', 60, 105], hill: ['#1c2350', '#2c3066'], grass: '#63a35c', lamps: true },
  };
  const mats = {}, M = (c, o) => mats[c] || (mats[c] = toon(c, o)), r = Rules.rng(7), rr = (a, b) => a + r() * (b - a);
  const at = (g, x, z, ry = 0, s = 1) => { const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
  // Gabungkan semua mesh diam yang bahannya sama supaya HP tidak menggambar ratusan benda satu per satu
  // shade = ikut menjatuhkan bayangan. Hanya gawang yang perlu, yang lain terlalu jauh dari lapangan
  function bake(g, shade = false) {
    g.updateMatrixWorld(true); const by = new Map(), out = new T.Group();
    g.traverse(m => { if (!m.isMesh) return; const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(q); });
    for (const [mat, list] of by) {
      const n = list.reduce((a, q) => a + q.attributes.position.count, 0), G = new T.BufferGeometry();
      for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(a, s)); }
      const m = new T.Mesh(G, mat); m.receiveShadow = mat !== outlineMat && !mat.isMeshBasicMaterial; m.castShadow = shade && m.receiveShadow; out.add(m);
    }
    return out;
  }
  const box = (g, w, h, d, c, x, y, z, line) => add(g, new T.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c, x, y, z, line), cyl = (g, a, b, h, c, x, y, z, line, n = 10) => add(g, new T.CylinderGeometry(a, b, h, n), M(c), x, y, z, line);

  function palm(g, x, z, s, lean) {
    const o = at(g, x, z, rr(0, 6), s); let px = 0; for (let i = 0; i < 6; i++) { px = lean * i * i * .05; cyl(o, .15 - i * .012, .18 - i * .012, 1.1, i % 2 ? '#9a6b3f' : '#8a5c34', px, .5 + i, 0, false, 8).rotation.z = -lean * i * .1; }
    for (let i = 0; i < 8; i++) { const a = i * .785 + .2, l = new T.Group(); l.position.set(px + lean * .3, 6, 0); l.rotation.y = a; o.add(l); const m = add(l, new T.ConeGeometry(.42, 2.6, 5), M(i % 2 ? '#3f8f3a' : '#54a544'), 1.15, -.15, 0, false); m.scale.z = .25; m.rotation.z = -1.95; }
    for (let i = 0; i < 3; i++) add(o, new T.SphereGeometry(.2, 8, 7), M('#7a4a26'), px + S5(i * 2) * .3, 5.7, Math.cos(i * 2) * .3, false);
  }
  function house(g, x, z, ry, wall, roof, w = 6) {
    const o = at(g, x, z, ry); box(o, w, 3, 4, wall, 0, 1.5, 0); box(o, w + .1, .5, 4.1, '#b9a58c', 0, .25, 0, false);
    const sh = new T.Shape(); sh.moveTo(-w / 2 - .6, 0); sh.lineTo(0, 2); sh.lineTo(w / 2 + .6, 0); const e = new T.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false }); e.translate(0, 3, -2.5); add(o, e, M(roof));
    for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const q = box(o, .05, .05, 5.02, '#7c3a22', s * (w / 2 + .6) * (1 - i / 6), 3.03 + i / 3, 0, false); q.rotation.z = 0; }
    box(o, 1, 2, .1, '#6a4630', -w / 2 + 1.3, 1, 2.02); add(o, new T.SphereGeometry(.06, 8, 6), M('#ffc526'), -w / 2 + 1.65, 1, 2.1, false);
    return o;
  }
  const WIN = new T.Vector3(1.6, 2.05, -14.9); let glass = null, crack = null;
  function window3(g, x, y, z, c) { box(g, 1.7, 1.35, .12, '#fff6e2', x, y, z); const m = add(g, new T.PlaneGeometry(1.45, 1.1), flat(c), x, y, z + .08, false); m.castShadow = false; box(g, .06, 1.1, .05, '#fff6e2', x, y, z + .1, false); return m; }

  function ground(th) {
    const g = new T.Group(), tx = canvasTex(256, 256, (c, w) => { c.fillStyle = th.grass; c.fillRect(0, 0, w, w); const q = Rules.rng(3); for (let i = 0; i < 260; i++) { c.fillStyle = q() < .5 ? 'rgba(255,255,190,.13)' : 'rgba(20,70,20,.13)'; c.beginPath(); c.ellipse(q() * w, q() * w, 3 + q() * 13, 2 + q() * 5, 0, 0, 7); c.fill(); } }, true); tx.repeat.set(26, 26);
    const P = 1024, U = P / 26, dx = canvasTex(P, P, c => {
      const q = Rules.rng(5), X = x => (x + 13) * U, Z = z => (z + 6) * U, dirt = (x, z, rx, rz, al) => { for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${i % 3 ? '196,146,88' : '176,124,70'},${al})`; c.beginPath(); c.ellipse(X(x + (q() - .5) * rx), Z(z + (q() - .5) * rz), (rx * .22 + q() * rx * .2) * U, (rz * .2 + q() * rz * .2) * U, q() * 3, 0, 7); c.fill(); } };
      dirt(0, .5, 6, 2, .16); dirt(0, SPOT + .7, 2.6, 2.6, .2); dirt(0, 5, 3, 7, .06); c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = .11 * U; c.lineJoin = 'round';
      c.strokeRect(X(-7), Z(0), 14 * U, 11 * U); c.strokeRect(X(-4.4), Z(0), 8.8 * U, 4 * U); c.beginPath(); c.moveTo(X(-13), Z(0)); c.lineTo(X(13), Z(0)); c.stroke(); c.beginPath(); c.arc(X(0), Z(SPOT), 3.6 * U, .8, Math.PI - .8); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(0), Z(SPOT), .16 * U, 0, 7); c.fill();
      for (let i = 0; i < 2600; i++) { c.fillStyle = 'rgba(150,120,60,.16)'; c.fillRect(q() * P, q() * P, 3, 3); }
    });
    // Tanah dan garis putih dicampur langsung di bahan rumput. Kalau jadi lapisan sendiri, hampir seluruh layar digambar dua kali
    const mat = toon('#ffffff', { map: tx }); mat.userData.extra = dx;
    mat.onBeforeCompile = s => { s.uniforms.dirt = { value: dx }; s.uniforms.uT = wind; s.uniforms.uS = shade; s.fragmentShader = 'uniform sampler2D dirt; uniform float uT, uS;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 spot = (vMapUv / 26. * 300. - 150. + vec2(13., 20.)) / 26.; vec4 soil = texture2D(dirt, spot); soil.a *= step(abs(spot.x - .5), .5) * step(abs(spot.y - .5), .5);
      diffuseColor.rgb = pow(mix(pow(diffuseColor.rgb, vec3(.4545)), pow(soil.rgb, vec3(.4545)), soil.a), vec3(2.2));
      vec2 cl = vMapUv / 26. * 300. - 150.; diffuseColor.rgb *= 1. - uS * .2 * smoothstep(.15, .75, sin(cl.x * .16 + uT * .16) * sin(cl.y * .13 - uT * .07 + 1.) + .25 * sin(cl.x * .41 + cl.y * .33 + uT * .2));`); };
    const a = new T.Mesh(new T.CircleGeometry(150, 40), mat); a.rotation.x = -Math.PI / 2; a.receiveShadow = true; a.renderOrder = 1; g.add(a); return g;
  }

  // ---------- hiasan mode Bagus ----------
  // Rumput yang bergoyang, debu melayang (malam: kunang-kunang), bayangan awan, dan pendar matahari. Rumput dan debu masing-masing digambar sekali jalan, geraknya dihitung kartu grafis
  const wind = { value: 0 }, shade = { value: 1 }, near = { value: new T.Vector3(0, 9, 0) }, tall = { value: 700 }; let fine = null, rich = true;
  function grass(th) {
    const V = [], blades = 5; for (let k = 0; k < blades; k++) { const a = k * 1.7 + .4, c = Math.cos(a), s = S5(a), x = c * .05, z = s * .05; V.push(x - s * .026, 0, z + c * .026, x + s * .026, 0, z - c * .026, x + c * .07, .75 + k % 3 * .12, z + s * .07); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const mat = toon('#ffffff', { side: T.DoubleSide }); mat.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: wind, uN: near }); s.vertexShader = 'uniform float uT; uniform vec3 uN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 at = (instanceMatrix * vec4(0., 0., 0., 1.)).xz; float sway = sin(uT * 1.6 + at.x * .55 + at.y * .4) * .5 + sin(uT * 3.7 + at.x * 1.9 - at.y) * .18 + .22; vec2 gap = at - uN.xz; float shove = smoothstep(1.1, .1, length(gap)) * step(uN.y, .9);
      transformed.xz += (vec2(sway, sway * .35) * .55 + normalize(gap + .001) * shove * 1.4) * position.y * position.y; transformed.y *= 1. - shove * .55;`).replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(.8, 1.22, position.y);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; // kedua sisi helai seterang tanahnya
    const q = Rules.rng(11), list = []; while (list.length < 3600) { const x = q() * 30 - 15, z = q() * 27 - 7, inside = Math.abs(x) < 4.5 && z > -.3 && z < 11.2; if (Math.abs(x) < 3.5 && z > -1 && z < 1.7 || Math.hypot(x, z - SPOT - .5) < 1.7 || inside && q() < .55) continue; list.push([x, z, inside ? .05 + q() * .05 : .1 + q() * .15, q()]); }
    const m = new T.InstancedMesh(G, mat, list.length), o = new T.Object3D(), c = new T.Color(), a = new T.Color(th.grass), b = new T.Color(th.grass).lerp(new T.Color('#3f7a35'), .55), y = new T.Color(th.grass).lerp(new T.Color('#f3e58a'), .4);
    list.forEach(([x, z, h, v], i) => { o.position.set(x, 0, z); o.rotation.y = v * 6.3; o.scale.set(.8 + v * .5, h, .8 + v * .5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(a).lerp(v < .5 ? b : y, Math.abs(v - .5) * 1.7)); }); m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  function motes(id) {
    const n = 110, q = Rules.rng(17), P = [], S = []; for (let i = 0; i < n; i++) { P.push(q() * 22 - 11, q() * 4.2 + .1, q() * 24 - 6); S.push(q()); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('k', new T.Float32BufferAttribute(S, 1)); const bug = id === 'malam';
    const m = new T.Points(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: wind, uH: tall, c: { value: new T.Color({ siang: '#fff6d0', sore: '#ffd58a', malam: '#d2ff7a' }[id]) } },
      vertexShader: `attribute float k; uniform float uT, uH; varying float a; void main() { vec3 p = position; p.x = mod(p.x + uT * (${bug ? '.12' : '.35'} + k * .3) + 11., 22.) - 11.; p.y += sin(uT * (.5 + k) + k * 40.) * .3; p.z += cos(uT * .4 + k * 30.) * .4; vec4 v = modelViewMatrix * vec4(p, 1.); a = ${bug ? 'pow(max(0., sin(uT * (1.4 + k) + k * 50.)), 3.)' : '.35 + .3 * sin(uT * (1. + k) + k * 50.)'}; gl_Position = projectionMatrix * v; gl_PointSize = min(${bug ? '26.' : '16.'}, uH * (.018 + k * .03) / -v.z * ${bug ? '1.8' : '1.'}); }`,
      fragmentShader: `uniform vec3 c; varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(c, a * smoothstep(.5, .05, d)); }` })); m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  function setRich(v) { rich = v; shade.value = v ? 1 : 0; if (fine) fine.visible = v; }

  // ---------- jaring ----------
  let back, base, bulge = { x: 0, y: 1, a: 0, t: 9 };
  function goal(g) {
    const o = new T.Group(); g.add(o); const bam = (x1, y1, z1, x2, y2, z2, rad) => { const a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2), l = a.distanceTo(b), m = new T.Group(); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.add(m); add(m, new T.CylinderGeometry(rad, rad, l, 10), M('#e2bd57')); for (let i = 1; i < l / .55; i++) add(m, new T.CylinderGeometry(rad * 1.18, rad * 1.18, .05, 10), M('#a87f2d'), 0, -l / 2 + i * .55, 0, false); };
    for (const s of [-1, 1]) { bam(s * W, 0, 0, s * W, H + .25, 0, .085); bam(s * W, H, 0, s * W, 0, -1.8, .045); } bam(-W - .3, H, 0, W + .3, H, 0, .085); bam(-W, .04, -1.8, W, .04, -1.8, .045);
    return o;
  }
  function net() {
    const t = canvasTex(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(0, 0, 64, 64); }, true), mat = u => { const q = t.clone(); q.repeat.set(...u); return new T.MeshBasicMaterial({ map: q, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: .8 }); }, g = new T.Group();
    // Jaring belakang miring dari mistar ke tanah, bisa menggembung
    const geo = new T.PlaneGeometry(2 * W, 1, 26, 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + .5; p.setXYZ(i, p.getX(i), v * H, -1.8 * (1 - v)); } back = new T.Mesh(geo, mat([22, 11])); base = p.array.slice(); g.add(back);
    for (const s of [-1, 1]) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([s * W, 0, 0, s * W, H, 0, s * W, 0, -1.8], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0], 2)); g.add(new T.Mesh(q, mat([7, 9]))); }
    return g;
  }

  // ---------- penonton ----------
  const FANS = 26; let fans = [], fi = [], mood = 0;
  function crowd(g) {
    const m4 = new T.Object3D(), cols = ['#e5484d', '#ffc526', '#2f7de0', '#4f9e2f', '#ff7fb5', '#fffaf0', '#8c5bd6', '#f08a2c'], skins = ['#f2bd94', '#c98a5e', '#e0a377', '#a86f48'];
    // Di belakang gawang, di belakang penendang, dan di kedua pinggir, supaya selalu ada yang kelihatan dari kamera mana pun
    fans = Array.from({ length: FANS }, (_, i) => { const p = i < 7 ? [[-7.1, -6, -4.9, -3.9, -2.9, -1.9, 3.7][i], -12.2 + rr(-.3, .3), 0] : i < 16 ? [(i - 11.5) * 1.35 + rr(-.2, .2), 17 + (i % 2) * .8, Math.PI] : [(i % 2 ? 1 : -1) * rr(8, 9), 1.4 + (i - 16 >> 1) * 2.6 + rr(-.4, .4), i % 2 ? -Math.PI / 2 : Math.PI / 2]; return { x: p[0], z: p[1], ry: p[2], s: rr(.92, 1.16), ph: rr(0, 6), sp: rr(7, 11) }; });
    const eyes = new T.BufferGeometry(); { const a = new T.SphereGeometry(.035, 6, 5), n = a.toNonIndexed(), P = n.attributes.position.array, o = new Float32Array(P.length * 2), N = new Float32Array(P.length * 2); for (const [k, x] of [[0, -.07], [1, .07]]) for (let i = 0; i < P.length; i += 3) { o[k * P.length + i] = P[i] + x; o[k * P.length + i + 1] = P[i + 1]; o[k * P.length + i + 2] = P[i + 2] + .165; } eyes.setAttribute('position', new T.BufferAttribute(o, 3)); eyes.setAttribute('normal', new T.BufferAttribute(N.fill(.57), 3)); }
    const parts = [[new T.CapsuleGeometry(.2, .55, 4, 10), cols, 0, .62], [new T.SphereGeometry(.19, 12, 10), skins, 0, 1.27], [new T.SphereGeometry(.2, 12, 8, 0, 7, 0, 1.35), ['#1c1512', '#2b1a17', '#5b3a22', '#e8bf5b'], 0, 1.31], [eyes, ['#1d1512'], 0, 1.29], [new T.CapsuleGeometry(.06, .42, 3, 7), cols, -.27, .85, 1], [new T.CapsuleGeometry(.06, .42, 3, 7), cols, .27, .85, -1]];
    fi = parts.map(([geo, c, x, y, arm], k) => { const list = [new T.InstancedMesh(geo, k === 3 ? flat('#ffffff') : toon('#ffffff'), FANS)]; if (k < 3) list.push(new T.InstancedMesh(geo, outlineMat, FANS)); list[0].castShadow = k < 2; list.forEach(m => { m.frustumCulled = false; g.add(m); }); fans.forEach((f, i) => list[0].setColorAt(i, new T.Color(c[(i * 7 + (k > 3 ? 0 : k * 3)) % c.length]))); return { list, x, y, arm }; });
    crowd.m = m4;
  }
  function moveCrowd(time) {
    const o = crowd.m;
    fans.forEach((f, i) => { const j = Math.abs(S5(time * f.sp + f.ph)) * (.05 + mood * .5), c = Math.cos(f.ry), s = Math.sin(f.ry);
      for (const p of fi) { const lift = p.arm ? .15 + mood : 0; o.position.set(f.x + (p.x * c) * f.s, (p.y + (p.arm ? lift * .38 : 0)) * f.s + j, f.z - (p.x * s) * f.s); o.rotation.set(0, f.ry, p.arm ? p.arm * (-.35 - lift * 2.1 + S5(time * 12 + f.ph) * .25 * mood) : 0, 'YXZ'); o.scale.setScalar(f.s); o.updateMatrix(); p.list.forEach(m => m.setMatrixAt(i, o.matrix)); } });
    fi.forEach(p => p.list.forEach(m => { m.instanceMatrix.needsUpdate = true; }));
  }

  // ---------- hewan ----------
  function goat() {
    const o = new T.Group(), b = new T.Group(); o.add(b); const w = M('#f6f1e4'), k = M('#4a382c'); add(b, new T.CapsuleGeometry(.3, .6, 5, 12), w, 0, .78, 0).rotation.x = Math.PI / 2; add(b, new T.SphereGeometry(.22, 10, 8), k, 0, .82, -.3, false);
    const h = new T.Group(); h.position.set(0, 1.12, .62); b.add(h); add(h, new T.SphereGeometry(.2, 12, 10), w).scale.set(.85, .95, 1.25); for (const s of [-1, 1]) { const c = add(h, new T.ConeGeometry(.055, .34, 7), k, s * .1, .25, -.08); c.rotation.x = -.6; add(h, new T.SphereGeometry(.05, 8, 7), M('#ffffff'), s * .12, .06, .14, false); add(h, new T.SphereGeometry(.024, 6, 6), M('#1d1512'), s * .14, .06, .18, false); const e = add(h, new T.ConeGeometry(.06, .24, 6), w, s * .24, .04, -.04); e.rotation.z = -s * 1.8; } add(h, new T.ConeGeometry(.07, .24, 7), k, 0, -.24, .14).rotation.x = Math.PI;
    const L = []; for (const [x, z] of [[-.17, .32], [.17, .32], [-.17, -.32], [.17, -.32]]) { const l = new T.Group(); l.position.set(x, .62, z); b.add(l); add(l, new T.CylinderGeometry(.06, .05, .6, 7), w, 0, -.3, 0); add(l, new T.CylinderGeometry(.06, .065, .1, 7), k, 0, -.57, 0, false); L.push(l); } [b, h, ...L].forEach(q => fuse(q));
    o.run = (t, amp, head) => { L.forEach((l, i) => { l.rotation.x = S5(t * 22 + (i % 3 ? Math.PI : 0)) * .8 * amp; }); b.position.y = Math.abs(S5(t * 11)) * .1 * amp; h.rotation.x = head; }; return o;
  }
  function chicken() {
    const o = new T.Group(), w = M('#fffaf0'), y = M('#ff9d2e'), rd = M('#e5282f'); add(o, new T.SphereGeometry(.17, 12, 10), w, 0, 0, 0).scale.set(.9, .95, 1.15); add(o, new T.SphereGeometry(.1, 10, 8), w, 0, .19, .13); add(o, new T.ConeGeometry(.035, .1, 6), y, 0, .18, .25, false).rotation.x = Math.PI / 2; add(o, new T.SphereGeometry(.045, 7, 6), rd, 0, .3, .12, false).scale.set(.5, 1, 1.3); add(o, new T.ConeGeometry(.1, .2, 7), w, 0, .1, -.2).rotation.x = -1; for (const s of [-1, 1]) add(o, new T.SphereGeometry(.018, 6, 5), M('#1d1512'), s * .06, .21, .2, false);
    o.wings = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .14, .05, 0); o.add(g); add(g, new T.SphereGeometry(.12, 8, 7), w, s * .07, 0, 0).scale.set(.9, .3, 1); return fuse(g); }); fuse(o); o.flap = t => o.wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * S5(t) * .9; }); return o;
  }

  let root = null, hens = [], clothes = [], clouds = [], glow = null, goatM = null, current = '';
  function build(scene, id) {
    if (id === current) return THEMES[id]; if (root) { root.removeFromParent(); root.traverse(m => { if (m.isMesh && m.material !== outlineMat && m.material !== kit.paint && !Object.values(mats).includes(m.material)) { for (const t of [m.material.map, m.material.userData.extra]) if (t) t.dispose(); m.material.dispose(); } if (m.geometry) m.geometry.dispose(); }); }
    current = id; const th = THEMES[id]; root = new T.Group(); scene.add(root);
    const sky = new T.Mesh(new T.SphereGeometry(260, 24, 16), flat('#ffffff', { side: T.BackSide, depthWrite: false, map: canvasTex(8, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, th.sky[0]); g.addColorStop(.36, th.sky[1]); g.addColorStop(.5, th.sky[2]); g.addColorStop(1, th.sky[2]); c.fillStyle = g; c.fillRect(0, 0, 8, 256); }) })); sky.material.fog = false; sky.renderOrder = 2; /* paling akhir, supaya yang tertutup tidak ikut digambar */ root.add(sky);
    for (const s of [-1, 1]) { const m = new T.Mesh(new T.CircleGeometry(12, 28), flat(th.sun[0])); m.material.fog = false; m.position.set(s * th.sun[1], th.sun[2], s * -200); m.lookAt(0, 0, 0); if (s > 0 || id !== 'malam') root.add(m); }
    const far = new T.Group(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .2, m = new T.Mesh(new T.ConeGeometry(34 + (i * 37 % 20), 26 + (i * 53 % 26), 6), flat(th.hill[i % 2])); m.position.set(Math.sin(a) * 175, 6, Math.cos(a) * 175); far.add(m); } root.add(bake(far));
    clouds = []; if (id !== 'malam') for (let i = 0; i < 10; i++) { const a = i * .628, m = new T.Sprite(new T.SpriteMaterial({ map: kit.puffTex(), color: id === 'sore' ? '#ffd2b0' : '#ffffff', transparent: true, depthWrite: false, opacity: .9 })); m.scale.set(46 + i % 3 * 16, 14 + i % 4 * 3, 1); m.position.set(Math.sin(a) * 190, 52 + i % 4 * 12, Math.cos(a) * 190); root.add(m); clouds.push(m); }
    root.add(ground(th)); const g = new T.Group();
    root.add(bake(goal(new T.Group()), true));
    // Sisi belakang gawang: rumah yang kacanya jadi korban
    const A = house(g, 0, -17, 0, '#7fc4d8', '#c4573a', 7); const wx = WIN.x; glass = null; house(g, -10.5, -16, .35, '#f2d08a', '#a8452e'); house(g, 11, -17, -.3, '#e9a6a0', '#b5512f');
    for (const [x, z, s, l] of [[-6, -20, 1.2, 1], [6.2, -21, 1.35, -1], [-15, -10, 1, 1], [16, -9, 1.15, -1], [-13, 21, 1.2, 1], [13, 23, 1.1, -1], [3, 30, 1.4, 1]]) palm(g, x, z, s, l);
    house(g, -9, 27, 2.8, '#cfe0a0', '#b5512f'); house(g, 7, 28, 3.3, '#f4c9a1', '#a8452e', 7);
    for (const [z, a, b] of [[-14, -13, 13], [20, -14, 14]]) { for (let x = a; x <= b; x += .55) { const h = 1 + S5(x * 9) * .08; cyl(g, .055, .055, h, x % 1.1 < .5 ? '#d8b45c' : '#c9a24a', x, h / 2, z, false, 6); } box(g, b - a, .07, .06, '#a87f2d', 0, .72, z + .07, false); box(g, b - a, .07, .06, '#a87f2d', 0, .32, z + .07, false); }
    // Umbul-umbul merah putih
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-.2, 0, 0, .2, 0, 0, 0, -.48, 0, .2, 0, 0, -.2, 0, 0, 0, -.48, 0], 3)); tri.computeVertexNormals(); tri.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2));
    for (const [z, y] of [[-13.2, 5.6], [15.8, 6.2]]) { for (const s of [-1, 1]) cyl(g, .07, .09, y + .4, '#d8b45c', s * 10, y / 2, z, true, 8); for (let i = 1; i < 34; i++) { const x = -10 + i * 20 / 34, h = y - 1.1 * (1 - (x / 10) ** 2); add(g, tri, M(i % 2 ? '#e5282f' : '#fffaf0'), x, h, z, false); } }
    for (const s of [-1, 1]) cyl(g, .08, .1, 4.6, '#d8b45c', s * 4.6, 2.3, 18.6, true, 8);
    // Warung kecil di pinggir
    const wr = at(g, 14, 6, -Math.PI / 2); box(wr, 3.4, 1.1, 1.2, '#2f7de0', 0, .55, 0); box(wr, 3.6, .1, 1.5, '#fff6e2', 0, 1.14, .05); for (const s of [-1, 1]) cyl(wr, .05, .05, 2.6, '#a87f2d', s * 1.7, 1.3, .7, false, 6); for (let i = 0; i < 7; i++) { const q = box(wr, .53, .07, 2.4, i % 2 ? '#fffaf0' : '#dc2038', -1.6 + i * .53, 2.65, .3, false); q.rotation.x = .18; }
    root.add(bake(g)); root.add(net());
    glass = window3(root, WIN.x, WIN.y, WIN.z, th.lamps ? '#ffd86b' : '#bfeaff'); window3(root, WIN.x - 1.9 + .1, WIN.y, WIN.z, th.lamps ? '#ffd86b' : '#bfeaff').visible = true;
    crack = new T.Mesh(new T.CircleGeometry(.5, 9), flat('#1d1512')); crack.position.set(WIN.x, WIN.y, WIN.z + .13); crack.visible = false; { const p = crack.geometry.attributes.position; for (let i = 1; i < p.count; i++) if (i % 2) p.setXY(i, p.getX(i) * .45, p.getY(i) * .45); } root.add(crack);
    const ban = new T.Mesh(new T.PlaneGeometry(9.2, 1.5), flat('#ffffff', { side: T.FrontSide, map: canvasTex(1024, 168, (c, w, h) => { c.fillStyle = '#dc2038'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6e2'; c.fillRect(12, 12, w - 24, h - 24); c.fillStyle = '#24140f'; c.font = '92px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.fillText('PIALA ANTAR GANG', w / 2, 116, w - 80); }) })); ban.position.set(0, 3.7, 18.5); ban.rotation.y = Math.PI; root.add(ban);
    clothes = ['#ff7fb5', '#fffaf0', '#ffc526', '#8c5bd6', '#2f7de0', '#e5282f'].map((c, i) => { const m = new T.Mesh(new T.PlaneGeometry(i % 2 ? .7 : .9, i % 2 ? 1 : .8).translate(0, -.45, 0), toon(c, { side: T.DoubleSide })); m.position.set(5.6 + i * 1.05, 2.35, -12.6); root.add(m); return m; }); const rope = new T.Group(); box(rope, 7, .025, .025, '#24140f', 8.2, 2.36, -12.6, false); for (const x of [4.8, 11.6]) cyl(rope, .05, .05, 2.4, '#a87f2d', x, 1.2, -12.6, false, 6); root.add(bake(rope));
    fine = new T.Group(); fine.add(grass(th), motes(id)); for (const s of [-1, 1]) if (s > 0 || id !== 'malam') { const m = new T.Sprite(new T.SpriteMaterial({ map: kit.puffTex(), color: th.light[0], transparent: true, depthWrite: false, fog: false, opacity: id === 'sore' ? .85 : .5, blending: T.AdditiveBlending })); m.position.set(s * th.sun[1], th.sun[2], s * -200).multiplyScalar(.96); m.scale.setScalar(id === 'sore' ? 130 : 80); fine.add(m); } root.add(fine); fine.visible = rich;
    crowd(root); goatM = goat(); goatM.visible = false; root.add(goatM);
    hens = [[-5.4, 3], [5.6, 6.4], [-6, 9.4]].map(([x, z], i) => { const m = chicken(); m.userData = { x, z, a: i * 2, s: 0, t: i }; m.position.set(x, .2, z); root.add(m); return m; });
    if (th.lamps) { const L = new T.Group(); for (const [x, z] of [[-7.2, -2.5], [7.2, -2.5], [-7.4, 13], [7.4, 13]]) { cyl(L, .06, .08, 5, '#6a6f86', x, 2.5, z, true, 8); add(L, new T.SphereGeometry(.28, 12, 10), flat('#fff3b0'), x, 5.1, z, false); const s = new T.Sprite(new T.SpriteMaterial({ map: kit.puffTex(), color: '#ffe58a', transparent: true, depthWrite: false, opacity: .38, blending: T.AdditiveBlending })); s.position.set(x, 5.1, z); s.scale.setScalar(4.5); root.add(s); } root.add(bake(L)); }
    return th;
  }
  function update(time, dt, scare) { // scare = posisi yang bikin ayam kabur
    if (!root) return; wind.value = time; tall.value = innerHeight; if (scare) near.value.copy(scare); else near.value.set(0, 9, 0); mood = Math.max(0, mood - dt * .3); moveCrowd(time); clouds.forEach((c, i) => { c.position.x += dt * (.6 + i % 3 * .3); if (c.position.x > 200) c.position.x = -200; });
    clothes.forEach((m, i) => { m.rotation.x = S5(time * 2 + i * .8) * .22; });
    for (const h of hens) { const u = h.userData; u.t -= dt; const near = scare && Math.hypot(scare.x - u.x, scare.z - u.z) < 2.6; if (near) { u.a = Math.atan2(u.x - scare.x, u.z - scare.z); u.s = 5; u.t = .8; } else if (u.t < 0) { u.t = 1 + Math.random() * 2.5; u.s = Math.random() < .5 ? 0 : .7; u.a += (Math.random() - .5) * 3; } if (Math.abs(u.x) > 7.4 || Math.abs(u.x) < 3.9) u.a = Math.atan2(Math.sign(u.x) * 5.6 - u.x, 0) + .2; if (u.z < .6) u.a = 0; if (u.z > 12) u.a = Math.PI; u.x += Math.sin(u.a) * u.s * dt; u.z += Math.cos(u.a) * u.s * dt; h.position.set(u.x, .2 + (u.s > 1 ? Math.abs(S5(time * 18)) * .25 : 0), u.z); h.rotation.y = u.a; h.rotation.x = u.s ? 0 : Math.max(0, S5(time * 5 + u.x)) * .7; h.flap(u.s > 1 ? time * 40 : 0); }
    bulge.t += dt; const p = back.geometry.attributes.position, k = bulge.a * Math.exp(-bulge.t * 2.6) * Math.cos(bulge.t * 9); for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], d = (x - bulge.x) ** 2 + (y - bulge.y) ** 2, e = Math.min(1, y * 2.5) * Math.min(1, (H - y) * 2.5); p.setZ(i, base[i * 3 + 2] - k * Math.exp(-d / .7) * e + S5(time * 1.6 + x * 1.3 + y) * .025 * e); } p.needsUpdate = true;
  }
  return { THEMES, build, update, setRich, WIN, chicken, cheer(v) { mood = Math.max(mood, v); }, hit(x, y, a) { bulge = { x, y, a, t: 0 }; }, smash() { glass.visible = false; crack.visible = true; }, repair() { if (glass) { glass.visible = true; crack.visible = false; } }, get goat() { return goatM; } };
};
