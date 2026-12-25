// Semua yang digambar: pulau, tembok berlubang, karakter, kamera, efek.
const View = (() => {
  let T, renderer, scene, cam, sun, isl = [], chars = [], laser, dot, tracer, parts = [], puffs = [], itemMeshes = [], shield = [], holes = [], ramp, xrayMat, puffTex, hemi, scenery, mapId = '';
  let camPos, camLook, lastMode = '', outlineMat, texItem = {}, itemsKey = '', time = 0, shake = 0, fake = null, bullet, fartT = 0, killT = 0, celeT = 0, dead = [null, null], rich = true, slowCb = null, lazy = 0, step = 0;
  const { D, PZ, EYE } = World;
  const INK = '#24140f';

  // ---------- tekstur ----------
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  function makeItemTex() {
    texItem.tag = canvasTex(192, 64, g => { g.fillStyle = '#24140f'; g.beginPath(); g.roundRect(2, 2, 188, 60, 16); g.fill(); g.fillStyle = '#ffc526'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('UMPAN', 96, 47); });
    for (const k in PRANKS) texItem[k] = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 18, 64, 64, 63); r.addColorStop(0, 'rgba(255,190,60,.9)'); r.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const im = Icons.image(k); im.ok.then(() => { g.drawImage(im, 24, 24, 80, 80); if (texItem[k]) texItem[k].needsUpdate = true; }); });
    const glow = g => { const r = g.createRadialGradient(64, 64, 18, 64, 64, 63); r.addColorStop(0, 'rgba(90,255,90,.85)'); r.addColorStop(1, 'rgba(90,255,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); };
    const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
    texItem.cash = canvasTex(128, 128, g => { glow(g); box(g, 24, 38, 80, 52, 9, '#fff'); box(g, 30, 44, 68, 40, 6, '#128a2c'); box(g, 36, 50, 56, 28, 5, '#39c653'); g.fillStyle = '#0b5f1d'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('$', 64, 74); });
    texItem.ammo = canvasTex(128, 128, g => { glow(g); g.translate(64, 64); g.rotate(.7);
      for (const [p, f] of [[6, '#fff'], [0, '#8a5a0c'], [-4, '#f7bd2d']]) { g.fillStyle = f; g.beginPath(); g.moveTo(-11 - p, 38 + p); g.lineTo(-11 - p, -14); g.quadraticCurveTo(-8 - p, -36, 0, -44 - p); g.quadraticCurveTo(8 + p, -36, 11 + p, -14); g.lineTo(11 + p, 38 + p); g.fill(); }
      g.fillStyle = '#c8781b'; g.fillRect(-7, -12, 14, 6); });
  }

  // ---------- alat bantu mesh ----------
  const toon = (color, extra) => new T.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
  // Kulit & baju karakter: tambah cahaya tepi supaya terpisah dari latar
  function toonRim(color) {
    const m = toon(color);
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.0, .93, .75) * smoothstep(.62, .95, 1.0 - abs(dot(normalize(vViewPosition), normal))) * .22;\n#include <opaque_fragment>'); };
    return m;
  }
  function add(parent, geo, mat, x = 0, y = 0, z = 0, line = true) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    if (line) { const o = new T.Mesh(geo, outlineMat); m.add(o); }
    parent.add(m); return m;
  }
  // Box dalam koordinat pulau, supaya shader lubang tahu posisi x,y-nya
  function slab(x0, x1, y0, y1, depth) {
    const g = new T.BoxGeometry(x1 - x0, y1 - y0, depth);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i), v = Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i);
      uv.setXY(i, u / 2.6, v / 2.6);
    }
    return g;
  }
  // low = warna kotor dekat tanah, glow = retakan menyala (Gunung Api)
  function wallMat(brick, holes, low, glow) {
    const m = toon('#ffffff', brick.bump ? { map: brick.map, bumpMap: brick.bump, bumpScale: 5 } : { map: brick.map });
    const L = low.map(v => v.toFixed(3)).join(','); m.customProgramCacheKey = () => 'wall' + L + !!glow;
    m.onBeforeCompile = s => {
      s.uniforms.uHoles = { value: holes };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLoc;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLoc;\nuniform vec3 uHoles[${World.MAX_HOLES}];`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          for (int i = 0; i < ${World.MAX_HOLES}; i++) {
            if (uHoles[i].z <= 0.0) continue;
            vec2 q = vLoc - uHoles[i].xy;
            if (dot(q, q) > uHoles[i].z * uHoles[i].z * 3.6) continue;
            float a = atan(q.y, q.x), s1 = uHoles[i].x * 9.0;
            float r = uHoles[i].z * (1.0 + 0.10 * sin(a * 5.0 + s1) + 0.07 * sin(a * 9.0 + s1 * 2.0)), d = length(q);
            if (d < r) discard;
            if (d < r * 1.22) diffuseColor.rgb = vec3(0.10, 0.05, 0.03);
            else if (d < r * 1.6) diffuseColor.rgb *= 0.72;
          }
          // Kotor & gelap dekat tanah, plus variasi warna besar supaya bata tidak terlihat berulang
          diffuseColor.rgb *= mix(vec3(${L}), vec3(1.0), smoothstep(-.1, .75, vLoc.y));
          diffuseColor.rgb *= .93 + .1 * sin(vLoc.x * .83 + 1.0) * cos(vLoc.y * 1.7 + vLoc.x * .4);
          ${glow ? 'totalEmissiveRadiance += sampledDiffuseColor.rgb * smoothstep(.3, .7, sampledDiffuseColor.r - sampledDiffuseColor.b) * 1.1;' : ''}`);
    };
    return m;
  }

  // ---------- karakter ----------
  function makeChar(skin) {
    const S = skin, root = new T.Group(), body = new T.Group(); root.add(body);
    const m = k => toonRim(S[k]);
    const mSkin = m('skin'), mHair = m('hair'), mTop = m('top'), mBot = m('bottom'), mLeg = m('legs'), mShoe = m('shoe'), mArm = m('arm'), dark = toon('#1d1512');
    const hips = new T.Group(); body.add(hips);
    add(hips, new T.SphereGeometry(.15, 14, 10), mBot).scale.set(1.05, .8, .85);
    const skirt = new T.Group(); hips.add(skirt);
    if (S.skirt) add(skirt, new T.CylinderGeometry(.15, S.long ? .25 : .29, S.long ? .62 : .32, 14), mBot, 0, S.long ? -.24 : -.1, 0);
    const torso = new T.Group(); hips.add(torso);
    add(torso, new T.CapsuleGeometry(.15, .24, 5, 14), mTop, 0, .27, 0).scale.set(1.12, 1, .8);
    add(torso, new T.CylinderGeometry(.055, .06, .12, 8), mSkin, 0, .51, 0, false);
    const head = new T.Group(); head.position.y = .69; torso.add(head);
    add(head, new T.SphereGeometry(.175, 18, 14), S.hat === 'ninja' ? mTop : mSkin).scale.set(.95, 1.08, .98);
    const eyes = [];
    for (const x of [-.062, .062]) {
      const eye = new T.Group(); eye.position.set(x, .01, .152); head.add(eye); eyes.push(eye);
      add(eye, new T.SphereGeometry(.033, 10, 8), toon('#ffffff'), 0, 0, 0, false).scale.set(1, 1.2, .5);
      add(eye, new T.SphereGeometry(.016, 8, 8), dark, 0, 0, .017, false);
      const b = add(head, new T.BoxGeometry(.06, .013, .015), dark, x, .065, .165, false); b.rotation.z = x > 0 ? .2 : -.2;
    }
    const mouth = S.hat === 'ninja' ? null : add(head, new T.BoxGeometry(.06, .013, .015), toon('#a33c33'), 0, -.085, .15, false);
    const shout = add(head, new T.SphereGeometry(.05, 12, 10), toon('#5a1016'), 0, -.09, .135, false); shout.scale.set(1, 1.35, .7); shout.visible = false;
    const grin = add(head, new T.CylinderGeometry(.062, .062, .03, 14, 1, false, Math.PI / 2, Math.PI), toon('#5a1016'), 0, -.06, .14, false); grin.rotation.x = Math.PI / 2; grin.visible = false;
    // Keringat panik, dan benjol yang bertambah tiap mati: benjol, plester, benjol kedua
    const sweat = add(head, new T.SphereGeometry(.028, 8, 8), toon('#6cc4f2'), .165, .085, .09); sweat.scale.set(1, 1.6, 1); sweat.visible = false;
    const pink = toon('#ff8d86'), lumps = [add(head, new T.SphereGeometry(.05, 10, 8), pink, .085, .125, .125), add(head, new T.BoxGeometry(.085, .034, .014), toon('#f6d3a4'), -.085, -.05, .158), add(head, new T.SphereGeometry(.042, 10, 8), pink, -.1, .115, .12)]; lumps[1].rotation.z = .4; lumps.forEach(m => { m.visible = false; });
    const cap = (r, mat, a = 1.55) => add(head, new T.SphereGeometry(r, 18, 10, 0, 7, 0, a), mat, 0, .02, -.012);
    if (S.hat === 'bun') { cap(.193, mHair).rotation.x = -.45; for (const x of [-.13, .13]) add(head, new T.SphereGeometry(.075, 10, 8), mHair, x, .2, -.04); }
    if (S.hat === 'straw') { cap(.19, mHair).rotation.x = -.4; const st = toon('#e8bf5b'); add(head, new T.CylinderGeometry(.3, .32, .025, 18), st, 0, .12, 0); add(head, new T.CylinderGeometry(.13, .17, .14, 16), st, 0, .19, 0); add(head, new T.CylinderGeometry(.172, .176, .04, 16), toon('#a34a28'), 0, .145, 0, false); }
    if (S.hat === 'cap') { cap(.19, mHair).rotation.x = -.4; add(head, new T.CylinderGeometry(.19, .18, .1, 16), mTop, 0, .15, 0); add(head, new T.BoxGeometry(.22, .02, .14), dark, 0, .11, .18); }
    if (S.hat === 'peci') { cap(.186, mHair, 1.4).rotation.x = -.3; add(head, new T.CylinderGeometry(.16, .175, .15, 16), dark, 0, .17, 0); add(head, new T.BoxGeometry(.1, .03, .02), dark, 0, -.045, .165, false); }
    if (S.hat === 'ninja') { add(head, new T.BoxGeometry(.24, .085, .05), mSkin, 0, .02, .128, false); add(head, new T.CylinderGeometry(.18, .18, .05, 16), mShoe, 0, .09, 0, false); add(head, new T.BoxGeometry(.05, .2, .02), mShoe, .05, -.02, -.19).rotation.z = .3; }
    if (S.hat === 'badut') { cap(.19, mSkin, 1.3).rotation.x = -.4; for (const [x, y, z, r] of [[-.19, .06, -.02, .1], [.19, .06, -.02, .1], [-.17, .17, -.06, .085], [.17, .17, -.06, .085]]) add(head, new T.SphereGeometry(r, 10, 8), mHair, x, y, z); add(head, new T.SphereGeometry(.045, 12, 10), toon('#e8182e'), 0, -.03, .185); const h = add(head, new T.ConeGeometry(.085, .2, 14), toon('#2f7de0'), 0, .27, 0); h.rotation.z = -.15; add(h, new T.SphereGeometry(.035, 8, 8), toon('#ffd23c'), 0, .11, 0); }
    if (S.hat === 'pocong') { const h = cap(.2, mHair, 2.1); h.rotation.x = -.6; add(head, new T.CylinderGeometry(.03, .06, .08, 8), mHair, 0, .23, -.02); add(head, new T.SphereGeometry(.07, 8, 6), mHair, 0, .3, -.02).scale.y = .7; }

    // Mahkota untuk yang sedang streak
    const crown = new T.Group(), gold = toon('#ffc526'); crown.position.y = S.hat === 'pocong' || S.hat === 'badut' ? .42 : .3; head.add(crown); crown.visible = false;
    add(crown, new T.CylinderGeometry(.13, .12, .07, 14), gold); for (let i = 0; i < 6; i++) add(crown, new T.ConeGeometry(.035, .1, 6), gold, Math.sin(i * 1.047) * .11, .075, Math.cos(i * 1.047) * .11);
    const limb = (parent, x, y, mat, r, l1, l2, endMat, foot) => {
      const a = new T.Group(); a.position.set(x, y, 0); parent.add(a);
      add(a, new T.CapsuleGeometry(r, l1 - r, 4, 9), mat, 0, -l1 / 2, 0);
      const b = new T.Group(); b.position.y = -l1; a.add(b);
      add(b, new T.CapsuleGeometry(r * .88, l2 - r, 4, 9), foot ? mat : (S.arm === S.skin ? mSkin : mat), 0, -l2 / 2, 0);
      let f = null;
      if (foot) { f = new T.Group(); f.position.y = -l2 + .02; b.add(f); add(f, new T.BoxGeometry(.1, .08, .22), endMat, 0, 0, .045); }
      else add(b, new T.SphereGeometry(.05, 8, 8), endMat, 0, -l2, 0);
      return { a, b, f };
    };
    const aL = limb(torso, -.215, .43, mTop, .055, .25, .24, mSkin), aR = limb(torso, .215, .43, mTop, .055, .25, .24, mSkin);
    const lL = limb(hips, -.09, 0, mLeg, .068, .4, .42, mShoe, true), lR = limb(hips, .09, 0, mLeg, .068, .4, .42, mShoe, true);
    const gun = new T.Group(); gun.position.set(.02, .42, .3); torso.add(gun);
    add(gun, new T.BoxGeometry(.05, .08, .5), toon('#7a4a26')); add(gun, new T.CylinderGeometry(.016, .016, .7, 8), dark, 0, .02, .5).rotation.x = Math.PI / 2;
    add(gun, new T.CylinderGeometry(.03, .03, .2, 10), dark, 0, .08, .05).rotation.x = Math.PI / 2;

    let run = 0, yaw = 0, amp = 0;
    const J = { aL, aR, lL, lR, head };
    const face = k => { // 0 biasa, 1 menjerit, 2 tertawa, 3 panik, 4 sombong
      shout.visible = k === 1 || k === 3; shout.scale.set(k === 3 ? .95 : 1, k === 3 ? .5 : 1.35, .7); grin.visible = k === 2; if (mouth) { mouth.visible = !k || k === 4; mouth.rotation.z = k === 4 ? .38 : 0; mouth.position.x = k === 4 ? .02 : 0; mouth.scale.x = k === 4 ? 1.35 : 1; }
      eyes.forEach((e, i) => { if (k === 4) e.scale.set(1.15, i ? .62 : .42, 1); else e.scale.setScalar(k === 1 ? 1.75 : k === 3 ? 1.45 : 1); }); sweat.visible = k === 3; if (k === 3) sweat.position.y = .1 - time * .9 % .12;
    };
    // Gerakan khusus: menimpa pose dasar
    const arms = (lx, lz, lb, rx, rz, rb) => { J.aL.a.rotation.set(lx, 0, lz); J.aL.b.rotation.set(lb, 0, 0); J.aR.a.rotation.set(rx, 0, rz); J.aR.b.rotation.set(rb, 0, 0); };
    const S5 = Math.sin, C5 = Math.cos;
    const moves = [
      t => { const w = S5(t * 9); hips.position.y += Math.abs(w) * .09 - .06; hips.rotation.z = w * .24; torso.rotation.z = -w * .32; body.rotation.y += S5(t * 4.5) * .7; arms(0, -2.3 - w * .5, -.7, 0, 2.3 - w * .5, -.7); },
      t => { const s = Math.floor(t * 2.6) % 2 ? 1 : -1, k = Math.min(1, (t * 2.6 % 1) * 5); torso.rotation.z = -s * .28 * k; J.head.rotation.set(.45 * k, -s * .7 * k, 0); hips.position.y -= .06 * (1 - k);
        s > 0 ? arms(-1.5, .95 * k, -1.5 * k, 0, 2.15 * k, 0) : arms(0, -2.15 * k, 0, -1.5, -.95 * k, -1.5 * k); },
      t => { root.rotation.y = 1.35; body.rotation.x = -Math.PI / 2; body.position.set(S5(t * 2.6) * .25, .2, .7); body.rotation.z = S5(t * 2.6) * .55; hips.position.y = 0; torso.rotation.x = .35 + Math.abs(S5(t * 13)) * .3;
        J.lL.a.rotation.x = -1.3 + S5(t * 15) * .6; J.lR.a.rotation.x = -1.3 - S5(t * 15) * .6; J.lL.b.rotation.x = J.lR.b.rotation.x = 1.1; arms(-.9, .55, -1.3, -.9, -.55, -1.3); },
      t => { hips.position.y += -.12 + Math.abs(S5(t * 7)) * .05; torso.rotation.x = .3; J.head.rotation.set(.15, S5(t * 7) * .25, 0); const w = S5(t * 16) * .25; arms(-2.0, .42, -2.05 + w, -2.0, -.42, -2.05 - w); },
      t => { root.position.y = Math.min(1.5, t * 1.1) + S5(t * 5) * .08; body.rotation.y = t * 17; arms(0, -1.6, 0, 0, 1.6, 0); J.lL.a.rotation.x = S5(t * 10) * .5; J.lR.a.rotation.x = -S5(t * 10) * .5; },
      t => { const w = S5(t * 11); hips.rotation.z = S5(t * 5.5) * .14; torso.rotation.z = -S5(t * 5.5) * .2; hips.position.y += Math.abs(S5(t * 5.5)) * .05; J.head.rotation.z = S5(t * 5.5) * .2; arms(0, -.75, -1.5, 0, 2.75 + w * .45, -.15); },
    ];
    // Panik sebelum tumbang, tergantung bagian yang lepas
    const panic = {
      arm: (t, x) => { const a = t * 6.5; root.position.set(x + S5(a) * .85, Math.abs(S5(t * 15)) * .09, PZ + .55 + (1 - C5(a)) * .55); body.rotation.y = a + Math.PI / 2; torso.rotation.x = -.18; const w = S5(t * 26); arms(.3 * w, -2.7 + w * .5, -.3, -.3 * w, 2.7 + w * .5, -.3); legs(t * 19, 1); },
      leg: (t, x) => { const h = Math.abs(S5(t * 8)); root.position.set(x + S5(t * 3) * .4, h * .42, PZ + .4 + t * .3); body.rotation.y = t * 7; body.rotation.z = S5(t * 6) * .3; const w = t * 19; arms(w, -1.2, 0, -w, 1.2, 0); },
      head: (t, x) => { root.position.set(x + S5(t * 4) * .75, 0, PZ + .3 + t * .5); body.rotation.y = C5(t * 4) * 1.3; torso.rotation.x = .25; const w = S5(t * 17) * .35; arms(-1.5 + w, .2, -.15, -1.5 - w, -.2, -.15); legs(t * 13, .8); },
    };
    const legs = (r, k) => { J.lL.a.rotation.x = -.25 + S5(r) * k; J.lR.a.rotation.x = -.25 - S5(r) * k; J.lL.b.rotation.x = .5 + Math.max(0, -C5(r)) * k; J.lR.b.rotation.x = .5 + Math.max(0, C5(r)) * k; };
    const blank = () => ({ a: new T.Group(), b: new T.Group(), f: new T.Group() });

    const ch = {
      root, skinId: S.id, crown, big: false, J, hips, torso, face, broken: false, lumps: 0,
      bump(n) { ch.lumps = n; lumps.forEach((m, i) => { m.visible = i < n; }); },
      take(k) { const v = J[k]; J[k] = k === 'head' ? new T.Group() : blank(); return v; },
      pose(dt, o) {
        const c = o.c, moving = Math.abs(o.vx) > .3;
        amp += ((moving ? 1 : 0) - amp) * Math.min(1, dt * 12);
        run += dt * World.mix(12.5, 9, c) * (moving ? 1 : 0);
        const want = moving ? Math.sign(o.vx) * 1.25 : o.face;
        yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 12);
        const breathe = S5(time * 2.4) * .012, hipY = World.mix(.84, .43, c) + Math.abs(S5(run)) * .035 * amp;
        root.position.set(o.x, 0, PZ); root.rotation.y = 0; body.rotation.set(0, yaw, 0); body.position.set(0, 0, 0);
        hips.position.y = hipY; hips.rotation.z = S5(run) * .07 * amp;
        torso.rotation.set(World.mix(.03, .48, c) + amp * .16 + breathe, S5(run) * .18 * amp, 0);
        J.head.rotation.set(-torso.rotation.x * .75, 0, 0); J.head.scale.setScalar(ch.big ? 1.75 : 1); J.head.position.y = ch.big ? .81 : .69;
        const a = Math.acos(World.clamp((hipY - .04) / .84, .2, 1)), sw = S5(run) * .75 * amp;
        J.lL.a.rotation.set(-a + sw, 0, 0); J.lR.a.rotation.set(-a - sw, 0, 0);
        J.lL.b.rotation.x = 2 * a + Math.max(0, -C5(run)) * .9 * amp; J.lR.b.rotation.x = 2 * a + Math.max(0, C5(run)) * .9 * amp;
        if (!S.long) skirt.rotation.x = -Math.max(0, a - .35) * .85; // rok ikut menutup paha waktu jongkok
        gun.visible = !!o.gun;
        if (o.gun) { arms(-1.25, .55, -.35, -.75, -.12, -1.3); }
        else arms(-sw * 1.1 - c * .5, -.16 - c * .25 - breathe * 2, -.3 - amp * .9, sw * 1.1 - c * .5, .16 + c * .25 + breathe * 2, -.3 - amp * .9);
        if (o.move >= 0) moves[o.move](o.moveT);
        if (o.panic) panic[o.panic](o.moveT, o.x);
        for (const l of [J.lL, J.lR]) l.f.rotation.x = -(l.a.rotation.x + l.b.rotation.x) * (1 - amp * .6) * (o.move === 2 || o.panic ? .3 : 1);
      },
    };
    return ch;
  }

  // ---------- mati konyol ----------
  function kill(i, part, p, slow) { // slow = slow-mo penuh: badan langsung terlempar, tanpa adegan panik
    const ch = chars[i], rag = Ragdoll.create(T, isl[i], v => { if (time - (dead[i].snd || 0) > .16) { dead[i].snd = time; v > 5 ? Sfx.bonk() : Sfx.boing(Math.min(1, v / 5)); } }, World.map);
    const d = dead[i] = { part, t: 0, x: p.x, rag, loose: null, fell: false, focus: new T.Vector3(p.x, .8, PZ), flop: 0, slow };
    ch.broken = true; ch.face(1); killT = 0; ch.pose(.001, { x: p.x, c: p.c, vx: 0, face: 0, gun: false, move: -1 });
    const R = (a, b) => a + Math.random() * (b - a), v = new T.Vector3(R(-2, 2), R(6, 8), R(1.2, 2.6)), w = new T.Vector3(R(-14, 14), R(-6, 6), R(-14, 14));
    if (part === 'body' && !slow) { collapse(i, new T.Vector3(R(-1.2, 1.2), World.map.grav < 1 ? 8.5 : 11.5, 1.7), new T.Vector3(-9, R(-4, 4), R(-5, 5))); return; }
    if (part === 'body') { /* utuh, cuma terpental */ } else if (part === 'head') d.loose = looseHead(ch, rag, v.setY(8.5), w);
    else { const k = (part === 'arm' ? 'a' : 'l') + (Math.random() < .5 ? 'L' : 'R'); d.cut = k; d.loose = rag.limb(ch.take(k), part === 'arm' ? .24 : .42, v, w); }
    if (slow) { const g = Math.sqrt(World.map.grav); collapse(i, new T.Vector3(R(-1.6, 1.6), 8.2 * g, 1.9), new T.Vector3(-8, R(-5, 5), R(-6, 6))); }
  }
  const looseHead = (ch, rag, v, w) => { const h = ch.take('head'), V = (x, y, z) => [h, new T.Vector3(x, y, z)]; return rag.rigid(h, [V(0, -.16, 0), V(0, .16, 0), V(-.16, 0, 0), V(.16, 0, 0), V(0, 0, .16), V(0, 0, -.16)], v, w, .07); };
  function collapse(i, v, w) {
    const ch = chars[i], d = dead[i], rag = d.rag, zero = new T.Vector3(); d.fell = true;
    const lims = {}, sock = { aL: [ch.torso, new T.Vector3(-.215, .43, 0)], aR: [ch.torso, new T.Vector3(.215, .43, 0)], lL: [ch.hips, new T.Vector3(-.09, 0, 0)], lR: [ch.hips, new T.Vector3(.09, 0, 0)] };
    for (const k of ['aL', 'aR', 'lL', 'lR']) if (k !== d.cut) lims[k] = rag.limb(ch.take(k), k[0] === 'a' ? .24 : .42, v, zero);
    const hd = d.part === 'head' ? null : looseHead(ch, rag, v, zero);
    const B = rag.rigid(ch.hips, [[ch.hips, new T.Vector3(0, -.02, 0)], [ch.torso, new T.Vector3(0, .53, 0)], sock.aL, sock.aR, sock.lL, sock.lR], v, w, .13);
    ['aL', 'aR', 'lL', 'lR'].forEach((k, n) => { if (lims[k]) rag.join(lims[k][0], B[2 + n]); });
    if (hd) rag.join(hd[0], B[1]);
    d.body = B;
  }
  function updateDead(i, dt) {
    const d = dead[i], ch = chars[i]; d.t += dt;
    if (!d.fell) {
      ch.pose(dt, { x: d.x, c: 0, vx: 0, face: 0, gun: false, move: -1, panic: d.part, moveT: d.t });
      d.focus.lerp(ch.root.position.clone().setY(.8), 1 - Math.exp(-dt * 6));
      if (d.t > 1.3) collapse(i, new T.Vector3((Math.random() - .5) * 3, 3.4, 2.2), new T.Vector3(5, 0, (Math.random() - .5) * 8));
    } else d.focus.lerp(d.body[1].d, 1 - Math.exp(-dt * 13));
    if (d.loose && d.part !== 'head' && (d.flop -= dt) < 0) { d.flop = .3 + Math.random() * .25; d.rag.kick(d.loose, 3.2, (Math.random() - .5) * 7); }
    d.rag.step(dt);
    if (!d.fell && Math.random() < dt * 14) burst(i, ch.root.position.x, 1.3, ch.root.position.z, COTTON, 1, 2.5, .05);
  }

  // ---------- siapkan ----------
  function init(three, canvas) {
    T = three;
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(50, 1, .1, 700);
    camPos = new T.Vector3(0, 3, 8); camLook = new T.Vector3(0, 1.8, 0);
    hemi = new T.HemisphereLight(); scene.add(hemi);
    sun = new T.DirectionalLight(); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 50 });
    scene.add(sun, sun.target);

    ramp = new T.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    xrayMat = new T.MeshBasicMaterial({ color: '#ff2fd0', depthFunc: T.GreaterDepth, depthWrite: false }); xrayMat.visible = false;
    outlineMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
    outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.013;'); };

    makeItemTex();
    holes = [0, 1].map(() => Array.from({ length: World.MAX_HOLES }, () => new T.Vector3()));
    isl = [new T.Group(), new T.Group()]; isl[1].position.z = -D; isl[1].rotation.y = Math.PI; scene.add(...isl);
    puffTex = canvasTex(64, 64, g => { const l = g.createRadialGradient(32, 28, 4, 32, 32, 30); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.6, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
    scenery = Scenery(T, { toon, add, slab, wallMat, canvasTex, renderer, puffTex, shared: [outlineMat] });
    setMap(World.map.id);

    const stripes = canvasTex(256, 256, g => { g.fillStyle = 'rgba(255,240,190,.5)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,130,190,.55)'; g.lineWidth = 45; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 128 - 64, 288); g.lineTo(i * 128 + 256, -32); g.stroke(); } }, true);
    for (const [w, h, z, rep] of [[60, 34, -8, 5], [46, 9, -D + 9, 12]]) {
      const t = stripes.clone(); t.repeat.set(rep, rep * h / w);
      const s = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide }));
      s.position.set(0, h / 2 - 2, z); s.visible = false; scene.add(s); shield.push(s);
    }

    laser = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color: '#ff2020' })); laser.frustumCulled = false; scene.add(laser);
    dot = new T.Mesh(new T.SphereGeometry(.035, 8, 8), new T.MeshBasicMaterial({ color: '#ff3030' })); scene.add(dot);
    tracer = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 6), new T.MeshBasicMaterial({ color: '#ffe36b' })); tracer.visible = false; scene.add(tracer);
    bullet = new T.Group(); add(bullet, new T.CylinderGeometry(.045, .045, .16, 14), toon('#e9a92a')); add(bullet, new T.ConeGeometry(.045, .12, 14), toon('#c8781b'), 0, .14, 0); add(bullet, new T.ConeGeometry(.05, 1.3, 10, 1, true), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: .35, depthWrite: false }), 0, -.75, 0, false).rotation.x = Math.PI; bullet.visible = false; scene.add(bullet);
    resize(); addEventListener('resize', resize);
  }
  function setMap(id) {
    if (id === mapId) return;
    mapId = id; const th = mapById(id).theme, b = scenery.build(mapById(id), holes);
    scene.add(b.g); b.islands.forEach((g, i) => isl[i].add(g));
    hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2]; sun.color.set(th.light[0]); sun.intensity = th.light[1];
  }
  // Matahari sore lebih rendah, jadi bayangannya panjang
  const place = f => { mapById(mapId).theme.low ? sun.position.set(-10, 11, f + 10) : sun.position.set(-7, 15, f + 9); sun.target.position.set(0, 0, f); };
  // Bagus: bayangan lembut, rumput dan debu bergerak. Hemat: tanpa itu. onSlow dipanggil kalau perangkat ternyata tidak kuat
  function setQuality(v, onSlow) {
    slowCb = onSlow || null; lazy = 0; if (v === rich && sun.userData.set) return; rich = v; sun.userData.set = true; scenery.setRich(v); const small = matchMedia('(pointer:coarse)').matches; renderer.shadowMap.type = v ? T.PCFShadowMap : T.PCFSoftShadowMap; sun.shadow.radius = v ? 2.2 : 1; sun.shadow.mapSize.setScalar(small && !v ? 1024 : 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); quality = 1; count = sum = before = 0; settled = false; resize();
  }
  // Perangkat lambat: turunkan resolusi bertahap. Kalau tidak membantu (misalnya fps dibatasi browser), kembalikan.
  let quality = 1, lastFrame = 0, sum = 0, count = 0, before = 0, settled = false;
  function adapt() {
    const now = performance.now(), d = now - lastFrame; lastFrame = now;
    if (settled || d > 120) return;
    sum += d; if (++count < 60) return;
    const avg = sum / count; sum = count = 0; if (avg < 20.5) lazy = 0; else if (rich && slowCb) { if (++lazy > 1) slowCb(); return; }
    if (before && avg > before * .93) { quality = Math.min(1, quality / .82); settled = true; resize(); return; }
    if (avg < 21 || quality < .55) { settled = quality < .55; before = 0; return; }
    before = avg; quality *= .82; resize();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, rich ? 2 : 1.7) * quality); renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  function trash(g) { g.removeFromParent(); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== outlineMat && o.material !== xrayMat) o.material.dispose(); } }); }
  function setSkin(i, id) {
    const old = chars[i], sk = skinById(id);
    if (old && old.skinId === sk.id && !old.broken) return;
    if (old) { const all = [old.root, ...(dead[i] ? dead[i].rag.groups() : [])]; dead[i] = null; all.forEach(trash); }
    const ch = chars[i] = makeChar(sk); isl[i].add(ch.root); if (old) { ch.big = old.big; ch.crown.visible = old.crown.visible; ch.bump(old.lumps); }
    if (i === 1) { const ms = []; ch.root.traverse(o => { if (o.isMesh && o.material !== outlineMat) ms.push(o); }); ms.forEach(o => { const x = new T.Mesh(o.geometry, xrayMat); x.renderOrder = -1; o.add(x); }); }
  }
  // Titik lokal pulau -> dunia
  const world = (i, x, y, z) => i === 0 ? new T.Vector3(x, y, z) : new T.Vector3(-x, y, -D - z);

  function burst(i, x, y, z, colors, n, force, size) {
    const p = world(i, x, y, z);
    for (let k = 0; k < n && parts.length < 90; k++) {
      const m = new T.Mesh(new T.IcosahedronGeometry(size * (.5 + Math.random()), 0), new T.MeshBasicMaterial({ color: colors[k % colors.length] }));
      m.position.copy(p); m.userData = { v: new T.Vector3((Math.random() - .5) * force, Math.random() * force * .8, (Math.random() - .3) * force * (i ? -1 : 1)), t: 1.1 };
      scene.add(m); parts.push(m);
    }
  }
  const COTTON = ['#ffffff', '#fff1f4', '#ffe45c', '#ff7fa8', '#8fe3ff'];
  function puff(i, x, y, z, n, size, color) {
    for (let k = 0; k < n && puffs.length < 40; k++) {
      const m = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color, transparent: true, depthWrite: false })); m.position.copy(world(i, x + (Math.random() - .5) * .3, y + (Math.random() - .5) * .3, z));
      m.userData = { v: new T.Vector3((Math.random() - .5) * 1.6, Math.random() * 1.1, (Math.random() - .5) * 1.4), t: 1, k: size * (.6 + Math.random() * .8), s: .9 + Math.random() * .6 }; scene.add(m); puffs.push(m);
    }
  }
  function shot(shooter, x, y, hit, wall) {
    const h = 1 - shooter, a = world(shooter, 0, EYE - .15, PZ - .6), b = world(h, x, y, hit ? PZ : 0);
    tracer.position.copy(a).add(b).multiplyScalar(.5); tracer.scale.y = a.distanceTo(b); tracer.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    tracer.visible = shooter === 1; tracer.userData.t = .12;
    if (wall) { burst(h, x, y, .3, ['#c79a68', '#8f6644', '#e8cda0'], 14, 4, .07); burst(h, x, y, -.3, ['#c79a68', '#e8cda0'], 10, 3, .08); puff(h, x, y, .5, 5, .8, '#ecd2a6'); puff(h, x, y, -.5, 5, .8, '#ecd2a6'); }
    if (hit) { const p = World.project(x, y); burst(h, p.x, p.y, PZ, COTTON, 26, 5.5, .06); puff(h, p.x, p.y, PZ, 6, .7, '#ffffff'); }
    shake = shooter === 0 ? 1 : .5;
  }

  function syncItems(G, show) {
    const key = show ? G.seed + ':' + G.n + ':' + G.items.map(i => i.taken ? 1 : 0).join('') : '';
    if (key === itemsKey) return;
    itemsKey = key; itemMeshes.forEach(m => { m.parent.remove(m); m.material.dispose(); }); itemMeshes = [];
    if (show) G.items.forEach(it => {
      if (it.taken) return;
      const m = new T.Sprite(new T.SpriteMaterial({ map: texItem[it.k], transparent: true })); m.scale.set(.85, .85, 1); m.position.set(it.x, .85, PZ + .1); isl[G.hider].add(m); itemMeshes.push(m);
    });
  }

  // Penampilan giliran ini: kostum (bisa badut), kepala gede, mahkota
  function look() { for (const i of [0, 1]) { setSkin(i, costume(i)); chars[i].big = Tricks.big(i); chars[i].bump(bumpOf(i)); chars[i].crown.visible = G.streak[i] >= World.STREAK; } }

  const feel = i => ({ panik: 3, sombong: 4 }[lookOf(i)] || 0);
  // Umpan: karakter kembar. Pemiliknya melihat label UMPAN, penembak tidak.
  function syncDecoy(G, mode, dt) {
    const d = G.decoy, on = d && !d.gone && mode !== 'menu' && mode !== 'replay' && G.phase !== 'matchEnd';
    if (fake && (!on || fake.d !== d)) { if (d && d.gone) puff(G.hider, d.x, 1, PZ, 8, .8, '#ffffff'); if (fake.tag) { fake.tag.removeFromParent(); fake.tag.material.dispose(); } trash(fake.ch.root); fake = null; }
    if (!on) return;
    if (!fake) {
      fake = { d, ch: makeChar(skinById(costume(G.hider))) }; isl[G.hider].add(fake.ch.root); fake.ch.bump(chars[G.hider].lumps);
      if (G.hider === 0) { fake.tag = new T.Sprite(new T.SpriteMaterial({ map: texItem.tag, transparent: true })); fake.tag.scale.set(.9, .3, 1); isl[0].add(fake.tag); }
    }
    fake.ch.face(d.out ? 2 : feel(G.hider)); fake.ch.pose(dt, { x: d.x, c: d.out ? 0 : d.c, vx: d.vx, face: 0, gun: false, move: d.out ? 0 : -1, moveT: d.t });
    fake.ch.root.visible = G.hider === 0 || G.phase !== 'count';
    if (fake.tag) { fake.tag.position.set(d.x, 2.15 - d.c * .5, PZ); fake.tag.visible = !d.out; }
  }

  // Replay: 0-1,5 dtk mengikuti peluru, lalu kamera pindah ke depan muka korban
  const FLY = 1.5;
  function replay(r) { setSkin(r.h, chars[r.h].skinId); }
  function smash(h, x, y) { burst(h, x, y, .3, ['#c79a68', '#8f6644', '#e8cda0'], 16, 4, .07); puff(h, x, y, .5, 6, .8, '#ecd2a6'); }
  function replayShot(r, t, pos, look) {
    const a = world(1 - r.h, 0, EYE - .15, PZ - .8), b = world(r.h, r.bx, r.by, PZ), u = t < FLY ? (1 - (1 - t / FLY) ** 2) * .965 : World.mix(.965, 1, Math.min(1, (t - FLY) / 1.25)), dir = b.clone().sub(a).normalize();
    bullet.position.lerpVectors(a, b, u); bullet.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); bullet.visible = !r.hit; bullet.rotateY(t * 30);
    if (t < FLY) { pos.copy(bullet.position).addScaledVector(dir, -1.1); pos.y += .28; pos.x += .12; look.copy(bullet.position).addScaledVector(dir, 6); return 58; }
    const f = dead[r.h] ? dead[r.h].focus : null, ch = chars[r.h], hy = World.mix(1.55, 1.02, r.c) + (ch.big ? .12 : 0), z = Math.min(1, (t - FLY) / 1.2), back = f ? Math.min(1, dead[r.h].t / .16) : 0; // begitu kena, kamera mundur supaya badan yang terlempar terlihat utuh
    pos.copy(world(r.h, r.x + .45, hy + .12 + back * .7, PZ + (ch.big ? 2.7 : 2.1) - z * .55 + back * 4.2)); look.copy(world(r.h, r.x, hy, PZ)); if (f) look.lerp(world(r.h, f.x, f.y, f.z), back);
    return innerWidth > innerHeight ? 34 : 44;
  }

  // Foto karakter untuk kartu hasil. Disalin di langkah yang sama dengan menggambar, sebelum kanvas dikosongkan browser.
  function portrait(i, move, sad) {
    setSkin(i, chars[i].skinId); const ch = chars[i]; ch.root.visible = true; for (let k = 0; k < 8; k++) ch.pose(.1, { x: 0, c: 0, vx: 0, face: 0, gun: false, move, moveT: 1.32 }); ch.face(sad ? 1 : 2);
    const w = innerWidth, h = innerHeight, H = 2.5 * Math.max(1, h / w), d = 5; cam.position.copy(world(i, .5, 1.35, PZ + d)); cam.lookAt(world(i, 0, 1.08, PZ)); cam.fov = 2 * Math.atan(H / 2 / d) * 180 / Math.PI; cam.updateProjectionMatrix();
    const f = i ? -D : 0; place(f); if (fake) { fake.ch.root.visible = false; if (fake.tag) fake.tag.visible = false; } laser.visible = dot.visible = false; chars[1 - i].root.visible = false;
    renderer.render(scene, cam); chars[1 - i].root.visible = true;
    const src = renderer.domElement, s = Math.min(src.width, src.height), c = document.createElement('canvas'); c.width = c.height = 480; c.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 480, 480); return c;
  }

  // mode: menu | hide | watch | scope | kill | cele | replay
  function frame(G, mode, dt, xray) {
    // Gerak lambat sekejap saat kena
    if (mode === 'kill' && (killT < .3 || (dead[G.hider] && dead[G.hider].slow))) dt *= .3; else if (mode === 'replay' && dead[G.hider]) dt *= .45;
    adapt(); time += dt; killT += dt; celeT += dt; shake = Math.max(0, shake - dt * 4);
    const land = innerWidth > innerHeight, star = 1 - G.hider;
    xrayMat.visible = xray && (mode === 'scope' || mode === 'watch');

    for (let i = 0; i < 2; i++) {
      const u = holes[i], hs = G.holes[i];
      for (let k = 0; k < u.length; k++) hs[k] ? u[k].set(hs[k].x, hs[k].y, hs[k].r) : u[k].set(0, 0, 0);
      const p = G.P[i], hiding = mode !== 'menu' && G.hider === i;
      if (!chars[i]) continue;
      if (dead[i]) { updateDead(i, dt); continue; }
      if (mode === 'replay' && G.rep && i === G.rep.h) { // korban diulang di posisi terakhirnya, menjerit saat peluru mendekat
        const r = G.rep, t = World.REPLAY_T - G.t; chars[i].face(t > FLY ? 1 : 3); chars[i].pose(dt, { x: r.x, c: r.c, vx: 0, face: 0, gun: false, move: r.dance ? 0 : -1, moveT: t }); continue;
      }
      const secret = i === 1 && hiding && G.phase === 'count' && !xray; // posisi asli musuh dirahasiakan sampai GO
      const vx = dt > 0 ? (p.x - (p.px ?? p.x)) / dt : 0; p.px = p.x;
      p.vs = World.mix(p.vs || 0, vx, Math.min(1, dt * 14));
      const party = mode === 'cele' && i === star, dance = p.dance > 0;
      chars[i].face(party ? (G.cele === 3 ? 1 : 2) : dance ? 2 : feel(i));
      if (i === 0 && rich && hiding && Math.abs(p.vs) > 1 && World.map.id !== 'es' && (step -= dt) < 0) { step = .13; puff(0, p.x, .1, PZ, 1, .32, World.map.id === 'bulan' ? '#c9cee0' : World.map.id === 'api' ? '#6b5a58' : '#dcb98a'); } // debu langkahku sendiri, langkah lawan sengaja tidak supaya tidak membocorkan posisinya
      chars[i].pose(dt, { x: secret ? 0 : p.x, c: secret ? 0 : p.c, vx: secret ? 0 : p.vs, move: party ? G.cele : dance ? 0 : -1, moveT: party ? celeT : time,
        face: party ? 0 : mode === 'menu' ? Math.sin(time * .6) * .35 : hiding ? 0 : Math.PI, gun: mode !== 'menu' && !hiding && !party });
    }
    syncDecoy(G, mode, dt); if (G.fart > 0 && (fartT -= dt) < 0) { fartT = .11; for (const y of [2, 3.25]) puff(G.hider, G.P[G.hider].x, y, PZ - .2, 1, 1.1, '#8fc63a'); }
    bullet.visible = false;
    if (chars[0]) chars[0].root.visible = mode !== 'scope';
    shield[0].visible = G.phase === 'count' && G.hider === 0 && mode === 'hide';
    shield[1].visible = G.phase === 'count' && G.hider === 1 && mode === 'watch';
    shield.forEach(s => { s.material.map.offset.x = time * .15; });
    syncItems(G, mode !== 'menu' && (G.phase === 'count' ? G.hider === 0 : G.phase === 'aim' || G.phase === 'result') && mode !== 'cele');
    itemMeshes.forEach((m, i) => { m.position.y = .85 + Math.sin(time * 3 + i) * .07; });

    const lz = G.phase === 'aim' && G.hider === 0 && mode === 'hide' && (G.laser || xray);
    laser.material.depthTest = dot.material.depthTest = !xray; dot.scale.setScalar(xray ? 2.2 : 1);
    laser.visible = dot.visible = lz;
    if (lz) {
      const { x, y } = G.aim, solid = (World.inWall(x, y) && !World.inHole(x, y, G.holes[0])) || World.inProp(x, y);
      const a = world(1, 0, EYE - .15, PZ - .8), b = new T.Vector3(x, y, 0), dir = b.clone().sub(a).normalize();
      if (!solid) b.addScaledVector(dir, dir.y < -.0001 ? Math.min(2.2, y / -dir.y) : 2.2);
      laser.geometry.attributes.position.setXYZ(0, a.x, a.y, a.z); laser.geometry.attributes.position.setXYZ(1, b.x, b.y, b.z); laser.geometry.attributes.position.needsUpdate = true;
      dot.position.copy(b);
    }
    if (tracer.visible && (tracer.userData.t -= dt) <= 0) tracer.visible = false;
    parts = parts.filter(m => {
      const u = m.userData; u.t -= dt; u.v.y -= 9 * World.map.grav * dt; m.position.addScaledVector(u.v, dt);
      if (m.position.y < .03) { m.position.y = .03; u.v.multiplyScalar(.5); }
      m.scale.setScalar(Math.max(.01, Math.min(1, u.t * 2)));
      if (u.t > 0) return true; scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false;
    });

    puffs = puffs.filter(m => {
      const u = m.userData; u.t -= dt * u.s; m.position.addScaledVector(u.v, dt); m.scale.setScalar(u.k * (1.5 - u.t * .9)); m.material.opacity = Math.max(0, Math.min(1, u.t * 1.6)) * .9;
      if (u.t > 0) return true; scene.remove(m); m.material.dispose(); return false;
    });

    // kamera
    const P = G.P[0], pos = new T.Vector3(), look = new T.Vector3(); let fov = land ? 46 : 56, ease = 9;
    if (mode === 'menu') {
      if (land) { pos.set(-1.2, 1.7, 6.2); look.set(-1.3, 1.25, 0); fov = 40; } else { pos.set(0, 1.5, 6.4); look.set(0, .35, .9); fov = 44; }
    } else if (mode === 'hide') { pos.set(P.x * .96, 3.05, 8.6); look.set(P.x * .96, 1.75, 0); }
    else if (mode === 'watch') { pos.set(0, 2.5, 6.6); look.set(0, 1.75, 0); }
    else if (mode === 'scope') {
      const px = Math.min(innerWidth * .96, innerHeight * .62), vis = 9.5 * innerHeight / px;
      pos.set(0, EYE, PZ); look.copy(world(1, G.aim.x, G.aim.y, 0)); look.y += shake * .5; fov = 2 * Math.atan(vis / 2 / (D + PZ)) * 180 / Math.PI;
    } else if (mode === 'cele') {
      const up = chars[star].root.position.y; pos.copy(world(star, Math.sin(time * 1.1) * .9, 1.35 + up * .5, land ? 4.6 : 5.4)); look.copy(world(star, 0, (land ? .8 : .7) + up * .8, PZ)); fov = 44;
    } else {
      const f = dead[G.hider] ? dead[G.hider].focus : new T.Vector3(G.P[G.hider].x, .8, PZ), v = f.x, s = G.P[G.hider].x > 0 ? -1 : 1, z = Math.min(1, killT / 2.5);
      pos.copy(world(G.hider, v + s * (2.4 - z * .8), 3.3 + f.y * .35, 7.2 - z * .8)); look.copy(world(G.hider, v, Math.max(.15, f.y * .92 - .45), Math.min(3, f.z))); ease = 10;
    }
    if (mode === 'replay' && G.rep) fov = replayShot(G.rep, World.REPLAY_T - G.t, pos, look);
    const special = m => m === 'replay' || m === 'scope' || m === 'menu' || m === '' || m === 'cele';
    const cut = mode !== lastMode && (special(mode) || special(lastMode) || (mode === 'kill' && G.hider === 1) || lastMode === 'kill');
    const k = mode === 'scope' || mode === 'replay' || cut ? 1 : 1 - Math.exp(-dt * ease);
    camPos.lerp(pos, k); camLook.lerp(look, k); lastMode = mode;
    cam.position.copy(camPos); if (mode !== 'scope') cam.position.y += Math.sin(time * 70) * shake * .06;
    cam.lookAt(camLook);
    if (Math.abs(cam.fov - fov) > .001) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const f = (mode === 'scope' || ((mode === 'kill' || mode === 'replay') && G.hider === 1) || (mode === 'cele' && star === 1)) ? -D : 0;
    place(f);
    scenery.update(time, dt, cam);
    renderer.render(scene, cam);
  }
  // Posisi kepala karakter di layar, untuk balon chat
  function headOnScreen(i, G) {
    const p = G.P[i], v = world(i, p.x, World.mix(1.95, 1.4, p.c), PZ).project(cam);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 };
  }
  return { init, frame, setQuality, probe: () => ({ renderer, scene, cam, chars, rich, quality }), look, replay, smash, portrait, setSkin, setMap, shot, kill, headOnScreen, celebrate() { celeT = 0; }, resetChars: () => chars.forEach((c, i) => { if (c && c.broken) setSkin(i, c.skinId); else if (c) c.face(0); }) };
})();
