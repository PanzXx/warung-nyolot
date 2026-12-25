// Mesin gambar: kamera, karakter, bola, efek. Urutan adegan tiap tendangan ada di shot.js, pemandangan di field.js.
const View = (() => {
  const { W, H, SPOT, mix, clamp } = Rules, INK = '#24140f', INV = -Math.PI;
  let T, renderer, scene, cam, sun, fill, hemi, ramp, outlineMat, paint, puffTex, field, makeChar, chars = [null, null], dead = [null, null], extra = null, balls = {}, ball, parts = [], puffs = [], rings = {}, time = 0, shake = 0, camMode = '', camPos, camLook, camFov = 50, camT = 0, dock = 0, roof = 104, lift = 0, smoke = 0, rich = true, slowCb = null, lazy = 0, themeId = '', momTurn = -1;

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  const toon = (color, o) => new T.MeshToonMaterial({ color, gradientMap: ramp, ...o });
  // Kulit dan baju karakter: tambah cahaya tepi supaya terpisah dari latar
  function toonRim(color, o) {
    const m = toon(color, o);
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.0, .93, .75) * smoothstep(.62, .95, 1.0 - abs(dot(normalize(vViewPosition), normal))) * .22;\n#include <opaque_fragment>'); };
    return m;
  }
  function add(parent, geo, mat, x = 0, y = 0, z = 0, line = true) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (line) m.add(new T.Mesh(geo, outlineMat)); parent.add(m); return m;
  }

  // Lebur semua mesh yang menempel langsung di grup g jadi satu mesh berwarna plus satu garis tepi. Tanpa ini karakter digambar 50 kali per gambar.
  // keep = mesh yang perlu disembunyikan atau digerakkan sendiri
  function fuse(g, keep = []) {
    const fill = [], line = [], gone = g.children.filter(m => m.isMesh && !keep.includes(m)), c = new T.Color();
    const walk = (m, up) => { m.updateMatrix(); const mx = up.clone().multiply(m.matrix), q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(mx); (m.material === outlineMat ? line : fill).push([q, m.material.color]); m.children.forEach(k => walk(k, mx)); };
    gone.forEach(m => { walk(m, new T.Matrix4()); g.remove(m); });
    for (const [list, mat] of [[fill, paint], [line, outlineMat]]) {
      if (!list.length) continue; const n = list.reduce((a, [q]) => a + q.attributes.position.count, 0), G = new T.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
      for (const [q, col] of list) { P.set(q.attributes.position.array, o); N.set(q.attributes.normal.array, o); c.copy(col); for (let i = 0; i < q.attributes.position.array.length; i += 3) c.toArray(C, o + i); o += q.attributes.position.array.length; }
      G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); if (mat === paint) G.setAttribute('color', new T.BufferAttribute(C, 3)); const m = new T.Mesh(G, mat); m.castShadow = m.receiveShadow = mat === paint; g.add(m);
    }
    return g;
  }

  // ---------- bola ----------
  function makeBalls() {
    ball = new T.Group(); scene.add(ball); const spin = k => { const g = new T.Group(); ball.add(g); balls[k] = g; return g; };
    const dots = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#24140f'; const p = (1 + Math.sqrt(5)) / 2; for (const [x, y, z] of [[0, 1, p], [0, 1, -p], [0, -1, p], [0, -1, -p], [1, p, 0], [1, -p, 0], [-1, p, 0], [-1, -p, 0], [p, 0, 1], [p, 0, -1], [-p, 0, 1], [-p, 0, -1]]) { const l = Math.hypot(x, y, z), v = Math.acos(y / l) / Math.PI, u = (Math.atan2(z, x) / 6.283 + 1) % 1, r = 13; for (const d of [-1, 0, 1]) { c.beginPath(); c.ellipse((u + d) * w, v * h, r / Math.max(.25, Math.sin(v * Math.PI)), r, 0, 0, 7); c.fill(); } } });
    add(spin('bola'), new T.SphereGeometry(.17, 20, 14), toon('#ffffff', { map: dots }));
    const mel = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#58b947'; c.fillRect(0, 0, w, h); c.fillStyle = '#23662b'; for (let i = 0; i < 9; i++) { c.beginPath(); const x = i * w / 9 + 8; c.moveTo(x, 0); for (let y = 0; y <= h; y += 6) c.lineTo(x + (y / 6 % 2 ? 7 : 0), y); for (let y = h; y >= 0; y -= 6) c.lineTo(x + 9 + (y / 6 % 2 ? 7 : 0), y); c.fill(); } }); add(spin('semangka'), new T.SphereGeometry(.23, 20, 14), toon('#ffffff', { map: mel })).scale.set(1, 1.18, 1);
    const du = spin('durian'); add(du, new T.SphereGeometry(.18, 14, 10), toon('#8aa632')); const sp = new T.InstancedMesh(new T.ConeGeometry(.035, .1, 5).translate(0, .04, 0), toon('#b9cf4a'), 90), o = new T.Object3D(), up = new T.Vector3(0, 1, 0); for (let i = 0; i < 90; i++) { const y = 1 - (i + .5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); o.position.copy(n).multiplyScalar(.175); o.quaternion.setFromUnitVectors(up, n); o.updateMatrix(); sp.setMatrixAt(i, o.matrix); } sp.castShadow = true; du.add(sp); add(du, new T.CylinderGeometry(.02, .03, .14, 6), toon('#6b4a26'), 0, .24, 0);
    const bl = spin('balon'); add(bl, new T.SphereGeometry(.27, 20, 14), toon('#ff5fa8')).scale.y = 1.12; add(bl, new T.ConeGeometry(.05, .08, 8), toon('#d93a86'), 0, -.33, 0); add(bl, new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff' }), .1, .13, .2, false).scale.z = .4;
    const bo = spin('bom'); add(bo, new T.SphereGeometry(.19, 18, 14), toon('#2b2b38')); add(bo, new T.CylinderGeometry(.06, .07, .07, 10), toon('#55556a'), 0, .19, 0); add(bo, new T.CylinderGeometry(.012, .012, .15, 5), toon('#d8b45c'), .03, .28, 0, false).rotation.z = -.4; const f = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color: '#ffb02e', depthWrite: false })); f.position.set(.06, .36, 0); bo.add(f); bo.userData.fire = f;
    const ay = spin('ayam'); ay.add(balls.hen = field.chicken()); balls.hen.position.y = .02;
  }
  function setBall(kind) { for (const k in Rules.BALLS) balls[k].visible = k === kind; ball.userData.kind = kind; ball.rotation.set(0, 0, 0); ball.scale.setScalar(1); ball.visible = !!kind; }

  // ---------- siapkan ----------
  function init(three, canvas) {
    T = three; renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; // dijadwalkan di frame()
    scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 1, .1, 600); camPos = new T.Vector3(0, 3, 14); camLook = new T.Vector3(0, 1, 0); hemi = new T.HemisphereLight(); scene.add(hemi);
    sun = new T.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); sun.position.set(-8, 17, 13); sun.target.position.set(0, 0, 4); scene.add(sun, sun.target); fill = new T.DirectionalLight('#ffffff', .75); scene.add(fill, fill.target); // cahaya dari arah kamera supaya muka tidak gelap
    ramp = new T.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    outlineMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide }); outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.013;'); };
    puffTex = canvasTex(64, 64, g => { const l = g.createRadialGradient(32, 28, 4, 32, 32, 30); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.6, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
    paint = toonRim('#ffffff', { vertexColors: true }); const kit = { toon, toonRim, add, fuse, canvasTex, outlineMat, paint, puffTex: () => puffTex }; field = Field(T, kit); makeChar = Chars(T, kit); makeBalls(); setBall('bola');
    const ring = (inner, color, op) => { const m = new T.Mesh(new T.RingGeometry(inner, 1, 48), new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 6; m.visible = false; scene.add(m); return m; };
    rings = { aim: ring(.6, '#ffc526', 1), dot: ring(.05, '#dc2038', 1), wide: ring(.93, '#fff6e2', .95), tip: ring(.55, '#ff2fd0', .95), tipw: ring(.94, '#ff2fd0', .7) }; rings.tip.renderOrder = rings.tipw.renderOrder = 7;
    bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), BITS); bits.frustumCulled = false; bits.visible = false; scene.add(bits);
    resize(); addEventListener('resize', resize);
  }
  // Bagus: bayangan lebih lembut dan tajam, kabut tipis, rumput dan debu bergerak. Hemat: tanpa semua itu
  function light() { const th = field.THEMES[themeId]; if (!th) return; sun.position.set(...(rich && th.from || [-8, 17, 13])); scene.fog = rich ? new T.Fog(th.sky[2], 45, 420) : null; }
  function setQuality(v, onSlow) {
    slowCb = onSlow || null; lazy = 0; if (v === rich && sun.userData.set) return; rich = v; sun.userData.set = true; field.setRich(v); const small = matchMedia('(pointer:coarse)').matches; renderer.shadowMap.type = v ? T.PCFShadowMap : T.PCFSoftShadowMap; sun.shadow.radius = v ? 2.6 : 1; sun.shadow.mapSize.setScalar(small && !v ? 1024 : 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    light(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; quality = 1; steps = count = sum = 0; settled = false; resize();
  }
  function setTheme(id) { const th = field.build(scene, id); themeId = id; light(); hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2]; sun.color.set(th.light[0]); sun.intensity = th.light[1]; }
  // Perangkat lambat: turunkan resolusi bertahap. Kalau tidak membantu (misalnya fps dibatasi browser), kembalikan.
  let quality = 1, lastFrame = 0, sum = 0, count = 0, first = 0, steps = 0, settled = false, turnNo = 0;
  function adapt() {
    const now = performance.now(), d = now - lastFrame; lastFrame = now; if (settled || d > 120) return; sum += d; if (++count < 60) return; const avg = sum / count; sum = count = 0;
    if (avg < 18.5) { lazy = 0; return; } if (rich && slowCb) { if (avg > 20.5 && ++lazy > 1) slowCb(); return; } if (!steps) first = avg; // browser menggambar per kelipatan 16,7 ms, jadi satu tingkat saja sering belum terasa: coba tiga tingkat dulu sebelum menyerah
    if (steps === 3) { settled = true; if (avg > first * .93) { quality = 1; resize(); } return; } steps++; quality *= .84; resize();
  }
  function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, rich ? 2 : 1.7) * quality); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; }

  // ---------- karakter ----------
  const trash = g => { g.removeFromParent(); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== outlineMat && o.material !== paint) o.material.dispose(); } }); };
  function setSkin(i, id, force) {
    const old = chars[i], sk = skinById(id); if (old && old.skinId === sk.id && !dead[i] && !force) return old; if (old) { const all = [old.root, ...(dead[i] ? dead[i].rag.groups() : [])]; dead[i] = null; all.forEach(trash); }
    const ch = chars[i] = makeChar(sk); scene.add(ch.root); if (old) { ch.big = old.big; ch.bump(old.lumps); } return ch;
  }
  function revive(i) { if (!dead[i]) return; const p = dead[i].at.clone(); setSkin(i, chars[i].skinId, true); puff(p.x, .5, p.z, 10, 1.1, '#ffffff'); Sfx.pop(); return p; }
  // Badan jadi boneka kain: semua potongan tetap tersambung
  function flop(i, v, w) {
    if (dead[i]) { dead[i].rag.push(new T.Vector3(...v), 2); return; }
    const ch = chars[i], V = (x, y, z) => new T.Vector3(x, y, z), vel = V(...v), zero = V(0, 0, 0); let snd = 0;
    const rag = Ragdoll.create(T, scene, s => { if (time - snd > .16) { snd = time; s > 5 ? Sfx.bonk() : Sfx.boing(Math.min(1, s / 5)); } }), limbs = {}, sock = { aL: [ch.torso, V(-.215, .43, 0)], aR: [ch.torso, V(.215, .43, 0)], lL: [ch.hips, V(-.09, 0, 0)], lR: [ch.hips, V(.09, 0, 0)] };
    ch.face(1); ch.root.updateMatrixWorld(true); for (const k in sock) limbs[k] = rag.limb(ch.take(k), k[0] === 'a' ? .24 : .42, vel, zero);
    const h = ch.take('head'), P = (x, y, z) => [h, V(x, y, z)], hd = rag.rigid(h, [P(0, -.16, 0), P(0, .16, 0), P(-.16, 0, 0), P(.16, 0, 0), P(0, 0, .16), P(0, 0, -.16)], vel, zero, .07 * ch.big);
    const B = rag.rigid(ch.hips, [[ch.hips, V(0, -.02, 0)], [ch.torso, V(0, .53, 0)], sock.aL, sock.aR, sock.lL, sock.lR], vel, V(...w), .13); ['aL', 'aR', 'lL', 'lR'].forEach((k, n) => rag.join(limbs[k][0], B[2 + n])); rag.join(hd[0], B[1]);
    dead[i] = { rag, body: B, at: B[1].d.clone() };
  }
  function pose(i, dt, o) { const d = dead[i]; if (d) { d.rag.step(dt); d.at.lerp(d.body[1].d, 1 - Math.exp(-dt * 13)); return; } const c = chars[i]; if (!c) return; c.face(o.face || 0); c.pose(dt, o); }
  // Emak dan sandalnya
  const mom = () => extra || guest(EMAK), dust = (x, z) => { if (rich) puff(x, .08, z, 1, .42, '#d9b98a', .5); };
  function guest(skin) { if (extra) { trash(extra.root); extra = null; } if (!skin) return null; extra = makeChar(skin); scene.add(extra.root); const s = add(extra.J.aR.b, new T.CapsuleGeometry(.06, .2, 4, 8), toon('#2f7de0'), 0, -.34, .08); s.scale.set(1, 1, .4); s.rotation.x = .5; return extra; }

  // ---------- efek ----------
  const TINT = { pesta: ['#ffc526', '#dc2038', '#2f7de0', '#ffffff', '#4f9e2f', '#ff7fb5'], bulu: ['#ffffff', '#fff6e2', '#ffe9b0'], semangka: ['#e8344a', '#ff6b7a', '#23662b', '#1d1512'], kaca: ['#d8f4ff', '#ffffff', '#9fe0fb'], tanah: ['#b98a55', '#8f6644', '#d9b98a'], api: ['#ffb02e', '#ff5a2a', '#ffe45c', '#2b2b38'], balon: ['#ff5fa8', '#ff9cc8'], durian: ['#b9cf4a', '#fff0a0'] };
  const BITS = 130; let bits; // semua serpihan digambar sekali jalan
  function burst(x, y, z, tint, n, force, size) {
    const colors = TINT[tint]; for (let k = 0; k < n && parts.length < BITS; k++) { const m = new T.Object3D(); m.position.set(x, y, z); m.userData = { c: new T.Color(colors[k % colors.length]), size: size * (.5 + Math.random()), v: new T.Vector3((Math.random() - .5) * force, Math.random() * force * .8, (Math.random() - .5) * force), t: tint === 'pesta' ? 2 : 1.2, g: tint === 'pesta' || tint === 'bulu' ? 3 : 9, thin: tint === 'pesta' || tint === 'bulu' }; parts.push(m); }
  }
  function puff(x, y, z, n, size, color, up = 1.1) { for (let k = 0; k < n && puffs.length < 60; k++) { const m = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color, transparent: true, depthWrite: false })); m.position.set(x + (Math.random() - .5) * .5, y + (Math.random() - .5) * .4, z + (Math.random() - .5) * .3); m.userData = { v: new T.Vector3((Math.random() - .5) * 1.6, Math.random() * up, (Math.random() - .5) * 1.4), t: 1, k: size * (.6 + Math.random() * .8), s: .9 + Math.random() * .6 }; scene.add(m); puffs.push(m); } }
  function effects(dt) {
    parts = parts.filter(m => { const u = m.userData; u.t -= dt; u.v.y -= u.g * dt; if (u.thin) { u.v.multiplyScalar(1 - dt * 1.4); m.rotation.x += dt * 9; m.rotation.y += dt * 6; } m.position.addScaledVector(u.v, dt); if (m.position.y < .03) { m.position.y = .03; u.v.multiplyScalar(.5); } const k = Math.max(.01, Math.min(1, u.t * 2)) * u.size; m.scale.set(k, k, u.thin ? k * .3 : k); return u.t > 0; });
    bits.count = parts.length; bits.visible = !!parts.length; parts.forEach((m, i) => { m.updateMatrix(); bits.setMatrixAt(i, m.matrix); bits.setColorAt(i, m.userData.c); }); if (parts.length) { bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; }
    puffs = puffs.filter(m => { const u = m.userData; u.t -= dt * u.s; m.position.addScaledVector(u.v, dt); m.scale.setScalar(u.k * (1.5 - u.t * .9)); m.material.opacity = Math.max(0, Math.min(1, u.t * 1.6)) * .9; if (u.t > 0) return true; scene.remove(m); m.material.dispose(); return false; });
  }

  // ---------- kamera ----------
  // fit: sudut lihat supaya bidang selebar w dan setinggi h (setengahnya) muat di jarak d, di layar tegak maupun mendatar
  const fit = (w, h, d) => 2 * Math.atan(Math.max(w / d / cam.aspect, h / d)) * 180 / Math.PI;
  const inFront = (i, w = 1.15, h = 1.3) => { const c = chars[i], d = dead[i], p = d ? d.at : c.hips.getWorldPosition(new T.Vector3()), yaw = d ? (i === Shot.kicker() ? Math.PI : 0) : c.yaw || 0, a = yaw + Math.sin(camT * .6) * .45, y = d ? Math.max(.5, p.y) : clamp(p.y + .15, .6, 1.6); return { pos: [p.x + Math.sin(a) * 4.6, y + .55, p.z + Math.cos(a) * 4.6], look: [p.x, y, p.z], fov: fit(d ? w * 1.5 : w, d ? h * 1.35 : h, 4.6), soft: d ? 9 : 14 }; };
  const CAMS = {
    menu: () => { const a = Math.sin(camT * .12) * .35, land = cam.aspect > 1; return { pos: [Math.sin(a) * 7 + (land ? -1.6 : 0), 1.9, SPOT + 1 - 0 + Math.cos(a) * 7], look: [land ? -1.9 : 0, land ? 1.2 : .75, 5], fov: fit(1.75, 1.9, 8), soft: 3 }; },
    kick: () => ({ pos: [0, 3.35, 14.9], look: [0, 1.15, 0], fov: fit(3.75, 4.1, 14.9), soft: 5 }),
    keep: () => ({ pos: [0, 4.5, -11.2], look: [0, cam.aspect < 1 ? 2.2 : 1.35, 0], fov: fit(3.65, 3, 11.6), soft: 5 }),
    mom: () => { const p = extra ? extra.root.position : { x: 0, z: 4.6 }; return { pos: [p.x * .6 + 1, 1.9, p.z + 4.4], look: [p.x, innerWidth > innerHeight ? .85 : 1.45, p.z], fov: fit(1.5, 1.5, 4.6), soft: 12 }; },
    star: () => inFront(Shot.star()), kicker: () => inFront(Shot.kicker()), keeper: () => inFront(1 - Shot.kicker()),
    house: () => ({ pos: [.2, 2.4, -7.6], look: [field.WIN.x, 1.7, field.WIN.z], fov: fit(2.6, 2.4, 7.4), soft: 20 }),
    chase: () => { const p = chars[Shot.kicker()].root.position; return { pos: [p.x * .4, 3.4, p.z + 6.4], look: [p.x * .8, .9, p.z - 1], fov: fit(3, 2.4, 6.6), soft: 6 }; },
    goat: () => ({ pos: [field.goat.position.x * .4, 2.2, 5.6], look: [field.goat.position.x, .8, field.goat.position.z], fov: fit(2.2, 2, 8), soft: 9 }),
    final: () => ({ pos: [Math.sin(camT * .4) * 1.4, 1.7, 13.4], look: [0, .95, 7.6], fov: fit(1.75, 1.7, 5.8), soft: 8 }),
  };
  function camera(mode, dt) {
    const cut = mode !== camMode; if (cut) { camMode = mode; camT = 0; } camT += dt; const c = CAMS[mode](), k = cut ? 1 : 1 - Math.exp(-dt * c.soft); camPos.lerp(new T.Vector3(...c.pos), k); camLook.lerp(new T.Vector3(...c.look), k); camFov = mix(camFov, c.fov, k);
    cam.position.copy(camPos); if (shake > 0) cam.position.add(new T.Vector3((Math.random() - .5) * shake * .35, (Math.random() - .5) * shake * .35, 0)); cam.lookAt(camLook); cam.fov = camFov; fill.position.copy(cam.position); fill.target.position.copy(camLook);
    // Kontrol menutupi dock piksel di bawah layar: naikkan gambar secukupnya supaya bola (atau garis gawang saat jadi kiper) tetap kelihatan, asal mistar tidak masuk ke papan skor
    const w = innerWidth, h = innerHeight; let want = 0; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (dock) { const y = (a, b) => (1 - new T.Vector3(0, a, b).project(cam).y) / 2 * h, low = mode === 'keep' ? y(0, -.3) : y(-.12, SPOT), high = y(H + .3, 0); want = clamp(low - (h - dock - 8), 0, Math.max(0, high - roof)); }
    lift = cut ? want : mix(lift, want, 1 - Math.exp(-dt * 7)); if (lift > 1) { cam.setViewOffset(w, h, 0, lift, w, h); cam.updateProjectionMatrix(); }
  }
  const onScreen = v => { const p = v.project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, ok: p.z < 1 }; };
  function headAt(i) { const c = chars[i]; if (!c) return { ok: false }; const v = new T.Vector3(); if (dead[i]) v.copy(dead[i].at); else c.J.head.getWorldPosition(v); v.y += .3 * c.big; return onScreen(v); }
  // Titik layar -> titik di bidang gawang
  function pick(px, py) { cam.updateMatrixWorld(); const v = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(cam.position), t = -cam.position.z / v.z; return { x: cam.position.x + v.x * t, y: cam.position.y + v.y * t }; }
  function ring(name, p, rx, ry = rx) { const m = rings[name]; m.visible = !!p; if (p) { m.position.set(p.x, p.y, camMode === 'keep' ? -.02 : .02); m.scale.set(rx, ry, 1); m.quaternion.identity(); } }
  const mark = (p, wide) => { ring('tip', p, .17); ring('tipw', p && wide, wide ? wide[0] : 1, wide ? wide[1] : 1); };

  // Foto untuk kartu hasil. Disalin di langkah yang sama dengan menggambar, sebelum kanvas dikosongkan browser.
  function portrait(i, move, sad) {
    const hide = [ball, chars[1 - i] && chars[1 - i].root, extra && extra.root, ...Object.values(rings)].filter(o => o && o.visible); if (dead[i]) setSkin(i, chars[i].skinId, true); if (dead[1 - i]) setSkin(1 - i, chars[1 - i].skinId, true); if (chars[1 - i] && !hide.includes(chars[1 - i].root)) hide.push(chars[1 - i].root); hide.forEach(o => { o.visible = false; });
    const ch = chars[i], big = ch.big; ch.big = Math.min(1.35, big); for (let k = 0; k < 8; k++) ch.pose(.1, { x: 0, z: 3, move, t: 1.32 }); ch.face(sad ? 1 : 2); const h = 2.5 * Math.max(1, innerHeight / innerWidth), d = 5; cam.clearViewOffset(); cam.position.set(.5, 1.35, 3 + d); cam.lookAt(0, 1.08, 3); cam.fov = 2 * Math.atan(h / 2 / d) * 180 / Math.PI; cam.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
    hide.forEach(o => { o.visible = true; }); ch.big = big; const src = renderer.domElement, s = Math.min(src.width, src.height), c = document.createElement('canvas'); c.width = c.height = 480; c.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 480, 480); camMode = ''; return c;
  }

  // ---------- tiap gambar ----------
  function frame(M, dt) {
    adapt(); dt *= Shot.slow(); time += dt; shake = Math.max(0, shake - dt * 4); smoke = Math.max(0, smoke - dt); let mode = 'menu';
    if (Shot.on()) { Shot.step(dt); mode = Shot.cam() === 'role' ? (Shot.kicker() === 0 ? 'kick' : 'keep') : Shot.cam(); }
    else if (M.phase === 'final') {
      mode = 'final'; if (extra) guest(null); ball.visible = false; field.cheer(.7); for (const i of [0, 1]) { if (dead[i]) setSkin(i, chars[i].skinId, true); const won = M.over.w === i; chars[i].yaw = 0; pose(i, dt, { x: (i ? 1 : -1) * .85, z: 7.6, move: won ? M.cele : 3, t: camT, face: won ? 2 : 1 }); }
      if (Math.random() < dt * 9) burst((M.over.w ? 1 : -1) * .85 + (Math.random() - .5) * 2, 3, 7.6, 'pesta', 3, 2, .06);
    } else if (M.on) {
      const k = Shot.kicker(), g = 1 - k; mode = k === 0 ? 'kick' : 'keep'; ball.visible = true; ball.position.set(0, .17, SPOT); ball.rotation.set(0, 0, 0);
      for (const i of [0, 1]) { if (dead[i]) revive(i); const a = M.act[i], play = a && (a.t += dt) < 2.2, kick = i === k; chars[i].yaw = kick ? Math.PI : 0; chars[i].gloves(!kick); pose(i, dt, { x: kick ? -.9 : 0, z: kick ? SPOT + 1 : .35, yaw: chars[i].yaw, act: kick ? 'think' : 'ready', move: play ? a.move : -1, t: play ? a.t : M.t, face: play ? (a.move === 3 ? 1 : 2) : M.mood[i] }); }
      if (extra && (!M.mak || momTurn !== M.n)) guest(null);
      if (M.mak) { momTurn = M.n; const m = M.mak, u = Math.min(1, M.t / 2.1), e = mom(); e.face(0); e.root.visible = true; e.pose(dt, { x: mix(-m.s * 7.5, m.x, u), z: Rules.MAK_Z, yaw: u < 1 ? m.s * Math.PI / 2 : 0, act: u < 1 ? 'walk' : 'phone', t: M.t }); } field.goat.visible = false; field.repair();
      if (smoke > 0 && Math.random() < dt * 34) puff((Math.random() - .5) * 6, Math.random() * 2.2, .5, 1, 2.1, '#8fc63a', .3);
    } else { ball.visible = true; ball.position.set(.55, .17, 5.6); for (const i of [0, 1]) if (chars[i]) { if (dead[i]) setSkin(i, chars[i].skinId, true); chars[i].gloves(i === 1); chars[i].yaw = 0; pose(i, dt, i ? { x: .85, z: 4.6, act: 'ready', t: time } : { x: -.75, z: 5.2, yaw: .2, move: Math.floor(time / 5) % 2 ? 0 : -1, t: time % 5, face: Math.floor(time / 5) % 2 ? 2 : 0 }); } }
    const kind = ball.userData.kind; if (kind === 'bom') { const f = balls.bom.userData.fire; f.scale.setScalar(.14 + Math.random() * .12); if (Math.random() < dt * 12 && ball.visible) puff(ball.position.x, ball.position.y + .35, ball.position.z, 1, .18, '#888888', .5); } if (kind === 'ayam') balls.hen.flap(Shot.on() ? time * 45 : Math.sin(time * 3) > .7 ? time * 30 : 0);
    field.update(time, dt, ball.visible && Shot.on() ? ball.position : null); effects(dt); camera(mode, dt); rings.aim.scale.multiplyScalar(1 + Math.sin(time * 7) * .012);
    // Bayangan cukup dihitung sesekali saat pemain hanya bergoyang di tempat. Saat ada adegan, tiap gambar (atau selang satu di perangkat lambat)
    if (++turnNo % (Shot.on() ? quality < 1 ? 2 : 1 : 3) === 0) renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
  }
  return {
    init, setTheme, setQuality, mom, dust, get rich() { return rich; }, setSkin, setBall, revive, flop, pose, guest, burst, puff, pick, headAt, ring, mark, portrait, frame, resize,
    bump(v) { shake = Math.max(shake, v); }, smoke(s) { smoke = s; }, dock(px, top = 104) { dock = px; roof = top; }, char: i => chars[i], isDead: i => !!dead[i], get ball() { return ball; }, get field() { return field; }, get T() { return T; }, get mode() { return camMode; }, get smoky() { return smoke > 0; },
    probe: () => ({ renderer, scene, cam, dead, parts, puffs, quality }), // hanya untuk pemeriksaan
  };
})();
