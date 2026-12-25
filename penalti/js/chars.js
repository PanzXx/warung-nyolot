// Karakter 3D: badan, topi, dan semua gerakannya. Bentuk badan dan selebrasinya sama dengan Tembus Tembok.
const Chars = (T, kit) => {
  const { toon, toonRim, add, fuse } = kit, S5 = Math.sin, C5 = Math.cos, { clamp, mix } = Rules;
  function makeChar(skin) {
    const S = skin, root = new T.Group(), body = new T.Group(); root.add(body);
    const m = k => toonRim(S[k]);
    const mSkin = m('skin'), mHair = m('hair'), mTop = m('top'), mBot = m('bottom'), mLeg = m('legs'), mShoe = m('shoe'), mArm = m('arm'), dark = toon('#1d1512'), glove = toon('#ffc526'), gloves = [];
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
    const grin = add(head, new T.CylinderGeometry(.062, .062, .03, 14, 1, false, -Math.PI / 2, Math.PI), toon('#5a1016'), 0, -.05, .158, false); grin.rotation.x = Math.PI / 2; grin.visible = false;
    // Keringat panik, dan benjol yang bertambah tiap kena sial: benjol, plester, benjol kedua
    const sweat = add(head, new T.SphereGeometry(.028, 8, 8), toon('#6cc4f2'), .165, .085, .09); sweat.scale.set(1, 1.6, 1); sweat.visible = false;
    const pink = toon('#ff8d86'), lumps = [add(head, new T.SphereGeometry(.05, 10, 8), pink, .085, .125, .125), add(head, new T.BoxGeometry(.085, .034, .014), toon('#f6d3a4'), -.085, -.05, .158), add(head, new T.SphereGeometry(.042, 10, 8), pink, -.1, .115, .12)]; lumps[1].rotation.z = .4; lumps.forEach(m => { m.visible = false; });
    const cap = (r, mat, a = 1.55) => add(head, new T.SphereGeometry(r, 18, 10, 0, 7, 0, a), mat, 0, .02, -.012);
    if (S.hat === 'bun') { cap(.193, mHair).rotation.x = -.45; for (const x of [-.13, .13]) add(head, new T.SphereGeometry(.075, 10, 8), mHair, x, .2, -.04); }
    if (S.hat === 'rol') { cap(.192, mHair).rotation.x = -.45; const c = ['#7fd4ff', '#ffc526', '#b8f07a'].map(k => toon(k)); for (const [x, y, z, n] of [[-.1, .2, .06, 0], [0, .225, .06, 1], [.1, .2, .06, 2], [-.07, .235, -.05, 1], [.07, .235, -.05, 0], [-.19, .1, -.02, 2], [.19, .1, -.02, 1]]) { const r = add(head, new T.CylinderGeometry(.042, .042, .1, 10), c[n], x, y, z); r.rotation.z = Math.abs(x) > .15 ? 0 : Math.PI / 2; } }
    if (S.hat === 'straw') { cap(.19, mHair).rotation.x = -.4; const st = toon('#e8bf5b'); add(head, new T.CylinderGeometry(.3, .32, .025, 18), st, 0, .12, 0); add(head, new T.CylinderGeometry(.13, .17, .14, 16), st, 0, .19, 0); add(head, new T.CylinderGeometry(.172, .176, .04, 16), toon('#a34a28'), 0, .145, 0, false); }
    if (S.hat === 'cap') { cap(.19, mHair).rotation.x = -.4; add(head, new T.CylinderGeometry(.19, .18, .1, 16), mTop, 0, .15, 0); add(head, new T.BoxGeometry(.22, .02, .14), dark, 0, .11, .18); }
    if (S.hat === 'peci') { cap(.186, mHair, 1.4).rotation.x = -.3; add(head, new T.CylinderGeometry(.16, .175, .15, 16), dark, 0, .17, 0); add(head, new T.BoxGeometry(.1, .03, .02), dark, 0, -.045, .165, false); }
    if (S.hat === 'ninja') { add(head, new T.BoxGeometry(.24, .085, .05), mSkin, 0, .02, .128, false); add(head, new T.CylinderGeometry(.18, .18, .05, 16), mShoe, 0, .09, 0, false); add(head, new T.BoxGeometry(.05, .2, .02), mShoe, .05, -.02, -.19).rotation.z = .3; }
    if (S.hat === 'badut') { cap(.19, mSkin, 1.3).rotation.x = -.4; for (const [x, y, z, r] of [[-.19, .06, -.02, .1], [.19, .06, -.02, .1], [-.17, .17, -.06, .085], [.17, .17, -.06, .085]]) add(head, new T.SphereGeometry(r, 10, 8), mHair, x, y, z); add(head, new T.SphereGeometry(.045, 12, 10), toon('#e8182e'), 0, -.03, .185); const h = add(head, new T.ConeGeometry(.085, .2, 14), toon('#2f7de0'), 0, .27, 0); h.rotation.z = -.15; add(h, new T.SphereGeometry(.035, 8, 8), toon('#ffd23c'), 0, .11, 0); }
    if (S.hat === 'pocong') { const h = cap(.2, mHair, 2.1); h.rotation.x = -.6; add(head, new T.CylinderGeometry(.03, .06, .08, 8), mHair, 0, .23, -.02); add(head, new T.SphereGeometry(.07, 8, 6), mHair, 0, .3, -.02).scale.y = .7; }

    const limb = (parent, x, y, mat, r, l1, l2, endMat, foot) => {
      const a = new T.Group(); a.position.set(x, y, 0); parent.add(a);
      add(a, new T.CapsuleGeometry(r, l1 - r, 4, 9), mat, 0, -l1 / 2, 0);
      const b = new T.Group(); b.position.y = -l1; a.add(b);
      add(b, new T.CapsuleGeometry(r * .88, l2 - r, 4, 9), foot ? mat : (S.arm === S.skin ? mSkin : mat), 0, -l2 / 2, 0);
      let f = null;
      if (foot) { f = new T.Group(); f.position.y = -l2 + .02; b.add(f); add(f, new T.BoxGeometry(.1, .08, .22), endMat, 0, 0, .045); }
      else { add(b, new T.SphereGeometry(.05, 8, 8), endMat, 0, -l2, 0); const gl = add(b, new T.SphereGeometry(.105, 10, 8), glove, 0, -l2 - .03, 0); gl.scale.set(1, 1.15, .7); gloves.push(gl); }
      return { a, b, f };
    };
    const aL = limb(torso, -.215, .43, mTop, .055, .25, .24, mSkin), aR = limb(torso, .215, .43, mTop, .055, .25, .24, mSkin);
    const lL = limb(hips, -.09, 0, mLeg, .068, .4, .42, mShoe, true), lR = limb(hips, .09, 0, mLeg, .068, .4, .42, mShoe, true);

    const live = [mouth, shout, grin, sweat, ...lumps].filter(Boolean); [hips, skirt, torso, ...eyes].forEach(g => fuse(g)); fuse(head, live); for (const l of [aL, aR, lL, lR]) { fuse(l.a); fuse(l.b, gloves); if (l.f) fuse(l.f); } [...live, ...eyes.flatMap(e => e.children)].forEach(m => { m.castShadow = false; });
    const J = { aL, aR, lL, lR, head }; let time = Math.random() * 9;
    const face = k => { // 0 biasa, 1 menjerit, 2 tertawa, 3 panik, 4 sombong
      shout.visible = k === 1 || k === 3; shout.scale.set(k === 3 ? .95 : 1, k === 3 ? .5 : 1.35, .7); grin.visible = k === 2; if (mouth) { mouth.visible = !k || k === 4; mouth.rotation.z = k === 4 ? .38 : 0; mouth.position.x = k === 4 ? .02 : 0; mouth.scale.x = k === 4 ? 1.35 : 1; }
      eyes.forEach((e, i) => { if (k === 4) e.scale.set(1.15, i ? .62 : .42, 1); else e.scale.setScalar(k === 1 ? 1.75 : k === 3 ? 1.45 : 1); }); sweat.visible = k === 3; if (k === 3) sweat.position.y = .1 - time * .9 % .12;
    };
    const arms = (lx, lz, lb, rx, rz, rb) => { J.aL.a.rotation.set(lx, 0, lz); J.aL.b.rotation.set(lb, 0, 0); J.aR.a.rotation.set(rx, 0, rz); J.aR.b.rotation.set(rb, 0, 0); };
    const legs = (r, k, base = -.25) => { J.lL.a.rotation.x = base + S5(r) * k; J.lR.a.rotation.x = base - S5(r) * k; J.lL.b.rotation.x = .5 + Math.max(0, -C5(r)) * k; J.lR.b.rotation.x = .5 + Math.max(0, C5(r)) * k; };
    const squat = h => { hips.position.y = h; const a = Math.acos(clamp((h - .04) / .84, .2, 1)); J.lL.a.rotation.x = J.lR.a.rotation.x = -a; J.lL.b.rotation.x = J.lR.b.rotation.x = 2 * a; };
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

    // t = detik sejak gerakan mulai, o = pilihan tambahan
    const acts = {
      idle() {},
      // Kiper siaga: goyang kiri kanan, sesekali balik badan dan joget pantat
      ready(t) {
        const c = t % 7, w = S5(t * 3.4);
        if (c > 5.2) { body.rotation.y += Math.PI * Math.min(1, (c - 5.2) * 6, (7 - c) * 6); squat(.62); torso.rotation.x = .55; hips.rotation.z = S5(t * 17) * .3; arms(-.4, -.5, -1, -.4, .5, -1); return; }
        root.position.x += w * .3; squat(.66 + Math.abs(S5(t * 6.8)) * .06); torso.rotation.x = .4; J.head.rotation.x = -.3; hips.rotation.z = w * .08; arms(-.7, -1.05 - w * .2, -.7, -.7, 1.05 - w * .2, -.7);
      },
      // Penendang mikir: pemanasan pinggang dan garuk kepala
      think(t) { const c = t % 6; if (c < 3) { hips.rotation.z = S5(t * 5) * .16; torso.rotation.z = -S5(t * 5) * .22; arms(0, -.75, -1.7, 0, .75, -1.7); } else { J.head.rotation.z = .25; torso.rotation.x = .1; arms(0, -.2, -.3, -2.5, -.35, -2 + S5(t * 14) * .2); } },
      run(t, o) {
        const r = t * 17, w = S5(r); hips.position.y += Math.abs(S5(r)) * .05; legs(r, .95);
        if (o.style === 0) { torso.rotation.x = -.15; const z = S5(t * 26); arms(.3 * z, -2.7 + z * .5, -.3, -.3 * z, 2.7 + z * .5, -.3); }
        else if (o.style === 1) { torso.rotation.x = .75; J.head.rotation.x = -.6; arms(1.25, -.2, 0, 1.25, .2, 0); }
        else if (o.style === 2) { root.position.y = Math.abs(S5(t * 7)) * .5; arms(0, -1.7, 0, 0, 1.7, 0); J.lL.a.rotation.x = S5(t * 7) * 1.2; J.lR.a.rotation.x = -S5(t * 7) * 1.2; J.lL.b.rotation.x = J.lR.b.rotation.x = .1; body.rotation.z = S5(t * 7) * .15; }
        else { torso.rotation.x = .35; torso.rotation.y = w * .4; hips.rotation.z = w * .22; arms(-w, -.5, -1.4, w, .5, -1.4); }
      },
      kick(t) { const u = clamp(t / .3, 0, 1), s = u < .4 ? mix(0, 1.25, u / .4) : mix(1.25, -1.75, (u - .4) / .6); J.lR.a.rotation.x = s; J.lR.b.rotation.x = u < .55 ? 1.2 : .1; J.lL.a.rotation.x = -.1; torso.rotation.x = -.2 * u; torso.rotation.y = .4 * u; arms(-.5, -1.3, -.3, .9, 1.1, -.3); },
      after(t) { const k = Math.max(0, 1 - t * 2.2); J.lR.a.rotation.x = -1.75 * k; torso.rotation.x = .1; arms(-2.5, .3, -1.9, -2.5, -.3, -1.9); },
      flee(t) { const z = S5(t * 26); hips.position.y += Math.abs(S5(t * 19)) * .06; legs(t * 19, 1.05); torso.rotation.x = -.1; arms(.3 * z, -2.7 + z * .5, -.3, -.3 * z, 2.7 + z * .5, -.3); },
      // Emak: jalan santai bawa sandal, lalu berdiri main HP di tengah lapangan
      walk(t) { hips.position.y += Math.abs(S5(t * 7)) * .035; legs(t * 7, .5, -.1); torso.rotation.x = .06; torso.rotation.z = S5(t * 7) * .06; arms(S5(t * 7) * .6, -.25, -.4, -S5(t * 7) * .5, .25, -.4); },
      phone(t) { torso.rotation.x = .1; hips.rotation.z = S5(t * 1.6) * .09; J.head.rotation.set(.42 + S5(t * 5) * .04, S5(t * .9) * .18, 0); arms(-.95, .28, -1.75 + S5(t * 11) * .06, .1 + S5(t * 3) * .1, .2, -.35); },
      chase(t) { hips.position.y += Math.abs(S5(t * 17)) * .06; legs(t * 17, .95); torso.rotation.x = .3; arms(-.6 * S5(t * 17), -.4, -1.2, -2.6 + S5(t * 13) * .5, .15, -.3); },
      // Loncat ke titik (dx, dy) dalam ruang karakter; u 0..1. stuck = sepatu kena lem
      dive(t, o) {
        const e = o.u * o.u * (3 - 2 * o.u), ax = Math.abs(o.dx), sg = Math.sign(o.dx) || 1;
        if (ax < .6 && o.dy < 1.45) { squat(mix(.84, clamp(o.dy * .42 + .2, .3, .7), e)); torso.rotation.x = .35 * e; torso.rotation.z = -o.dx * .4 * e; arms(-1.35 * e, .1, -.1, -1.35 * e, -.1, -.1); return; }
        let th = clamp(ax / 1.9, 0, 1.42); if (o.dy < 1.75) th = Math.max(th, Math.min(1.45, Math.acos(clamp(o.dy / 1.85, .1, 1)))); if (o.stuck) th *= .62;
        const px = o.stuck ? 0 : o.dx - sg * 1.75 * S5(th), py = o.stuck ? 0 : Math.max(0, o.dy - 1.75 * C5(th));
        root.position.x += px * e; root.position.y = py * e + (o.land || 0) * -py; body.rotation.z = -sg * th * e; arms(0, -.2 - 2.75 * e, 0, 0, .2 + 2.75 * e, 0);
        J.lL.a.rotation.x = S5(o.u * 9) * .5; J.lR.a.rotation.x = -S5(o.u * 9) * .5; J.head.rotation.z = -sg * .2 * e;
      },
    };
    const blank = () => ({ a: new T.Group(), b: new T.Group(), f: new T.Group() });
    const ch = {
      root, body, hips, torso, J, face, skinId: S.id, voice: S.voice, rag: null, big: 1, lumps: 0,
      bump(n) { ch.lumps = n; lumps.forEach((m, i) => { m.visible = i < n; }); },
      take(k) { const v = J[k]; J[k] = k === 'head' ? new T.Group() : blank(); return v; },
      gloves(on) { gloves.forEach(g => { g.visible = on; }); },
      // o = {x, y, z, yaw, act, t, move, ...}
      pose(dt, o) {
        time += dt; const br = S5(time * 2.4) * .012;
        root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.set(0, 0, 0); body.rotation.set(0, o.yaw || 0, 0); body.position.set(0, 0, 0); hips.rotation.set(0, 0, 0); hips.position.y = .84;
        torso.rotation.set(.03 + br, 0, 0); J.head.rotation.set(0, 0, 0); J.head.scale.setScalar(ch.big); J.head.position.y = .69 + (ch.big - 1) * .16; for (const l of [J.lL, J.lR]) { l.a.rotation.set(0, 0, 0); l.b.rotation.set(0, 0, 0); }
        arms(0, -.18 - br * 2, -.3, 0, .18 + br * 2, -.3);
        if (o.move >= 0) { const y = body.rotation.y; body.rotation.y = 0; moves[o.move](o.t); if (o.move === 2) root.rotation.y += y; else body.rotation.y += y; if (o.y) root.position.y += o.y; } else (acts[o.act] || acts.idle)(o.t || 0, o);
        if (!S.long) skirt.rotation.x = Math.min(0, (J.lL.a.rotation.x + J.lR.a.rotation.x) / 2 + .35) * .85;
        const free = o.move === 2 || o.act === 'dive' ? .3 : o.act === 'run' || o.act === 'flee' || o.act === 'chase' ? .4 : 1; for (const l of [J.lL, J.lR]) l.f.rotation.x = -(l.a.rotation.x + l.b.rotation.x) * free;
      },
    };
    ch.gloves(false); return ch;
  }
  return makeChar;
};
