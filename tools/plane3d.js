/* plane3d.js — maquettes 3D procédurales (three.js r128). Unités : mètres.
   Repère : x du nez (0) vers la queue, y vers le haut, z vers la gauche du pilote (bâbord).
   P3D.build(spec) → THREE.Group (géométrie à l'échelle réelle, nez en x=0). */
var P3D = (function () {
  'use strict';
  function mono(xs, ys) { /* interpolation cubique monotone (Fritsch-Carlson) */
    var n = xs.length, d = [], m = [], i;
    if (n === 1) return function () { return ys[0]; };
    for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / ((xs[i + 1] - xs[i]) || 1e-9));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0; while (x > xs[k + 1]) k++;
      var h = xs[k + 1] - xs[k], u = (x - xs[k]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[k] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * ys[k + 1] + (u3 - u2) * h * m[k + 1];
    };
  }
  var KEYS = ['w', 'yt', 'yb', 'yc', 'nu', 'nl'];
  /* stations : [x, demi-largeur w, haut yt, bas yb, hauteur de la largeur max yc, exposant haut nu, exposant bas nl]
     exposant 2 = ellipse ; > 2 = carré ; < 2 = losange / arête vive (chine) */
  function prof(st) {
    var xs = st.map(function (r) { return r[0]; }), f = {};
    KEYS.forEach(function (k, j) { f[k] = mono(xs, st.map(function (r) { return r[j + 1]; })); });
    f.x0 = xs[0]; f.x1 = xs[xs.length - 1];
    return f;
  }
  function ring(f, x, N) { /* N points, du bas (θ=-π/2) au haut, côté droit puis gauche */
    var w = Math.max(0, f.w(x)), yt = f.yt(x), yb = f.yb(x), yc = f.yc(x), nu = Math.max(.6, f.nu(x)), nl = Math.max(.6, f.nl(x)), out = [];
    yc = Math.min(yt, Math.max(yb, yc));
    for (var k = 0; k < N; k++) {
      var th = k / N * Math.PI * 2 - Math.PI / 2, c = Math.cos(th), s = Math.sin(th), up = s >= 0, n = up ? nu : nl;
      var cz = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), sy = Math.pow(Math.abs(s), 2 / n);
      out.push([x, up ? yc + (yt - yc) * sy : yc - (yc - yb) * sy, w * cz]);
    }
    return out;
  }
  function geo(pos, idx) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* corps fuselé : options {N, n (nb de sections), shear:[x0,x1,ky,kz] (face d'entrée inclinée), z (décalage latéral), y, capEnd} */
  function loft(st, o) {
    o = o || {};
    var f = prof(st), N = o.N || 56, M = o.n || 120, pos = [], idx = [], dz = o.z || 0, dy = o.y || 0, i, k;
    for (i = 0; i <= M; i++) {
      var u = i / M, x = f.x0 + (f.x1 - f.x0) * (o.lin ? u : (1 - Math.cos(u * Math.PI)) / 2 * .35 + u * .65);
      var r = ring(f, x, N);
      r.forEach(function (p) {
        var px = p[0];
        if (o.shear) { var sh = o.shear, b = Math.max(0, 1 - (px - f.x0) / ((sh[1] - sh[0]) || 1)); px += b * (sh[2] * (p[1] - f.yc(f.x0)) + sh[3] * Math.abs(p[2])); }
        pos.push(px, p[1] + dy, p[2] + dz);
      });
      if (i) for (k = 0; k < N; k++) {
        var a = (i - 1) * N + k, b2 = (i - 1) * N + (k + 1) % N, c = i * N + k, d = i * N + (k + 1) % N;
        idx.push(a, b2, c, b2, d, c);
      }
    }
    if (o.capEnd) { /* fermeture arrière */
      var base = M * N, cx = 0, cy = 0, cz = 0;
      for (k = 0; k < N; k++) { cx += pos[(base + k) * 3]; cy += pos[(base + k) * 3 + 1]; cz += pos[(base + k) * 3 + 2]; }
      pos.push(cx / N, cy / N, cz / N); var ci = pos.length / 3 - 1;
      for (k = 0; k < N; k++) idx.push(base + k, base + (k + 1) % N, ci);
    }
    var g = geo(pos, idx); g.userData = { f: f, front: ring(f, f.x0 + .02, N).map(function (p) { return [p[0], p[1] + dy, p[2] + dz]; }) };
    return g;
  }
  /* profil d'aile symétrique NACA 00xx, bord de fuite fermé */
  function foil(M) {
    var pts = [];
    for (var i = 0; i <= M; i++) {
      var x = (1 - Math.cos(i / M * Math.PI)) / 2;
      pts.push([x, 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x * x * x - .1036 * x * x * x * x)]);
    }
    return pts;
  }
  var FOIL = foil(18);
  /* surface portante : secs = [[s, xBA, xBF, o], …] (s = envergure le long de S, o = décalage le long de T),
     t = épaisseur relative, fr = {O:[x,y,z], S:[…], T:[…]} */
  function surf(secs, t, fr) {
    var pos = [], idx = [], P = FOIL.length, R = 2 * P - 2, i, j;
    var O = fr.O, S = fr.S, T = fr.T;
    secs.forEach(function (sc, si) {
      var s = sc[0], le = sc[1], te = sc[2], off = sc[3] || 0, ch = te - le, tt = sc[4] != null ? sc[4] : t;
      for (j = 0; j < R; j++) {
        var up = j < P, q = up ? FOIL[j] : FOIL[R - j], th = (up ? 1 : -1) * q[1] / .12 * tt * ch * .5 * (.12 / .12) * 2;
        var x = le + q[0] * ch, n = off + th * .5;
        pos.push(O[0] + x + S[0] * s + T[0] * n, O[1] + S[1] * s + T[1] * n, O[2] + S[2] * s + T[2] * n);
      }
      if (si) for (j = 0; j < R; j++) {
        var a = (si - 1) * R + j, b = (si - 1) * R + (j + 1) % R, c = si * R + j, d = si * R + (j + 1) % R;
        idx.push(a, c, b, b, c, d);
      }
    });
    [0, secs.length - 1].forEach(function (si, e) { /* fermeture des extrémités */
      var base = si * R, cx = 0, cy = 0, cz = 0;
      for (j = 0; j < R; j++) { cx += pos[(base + j) * 3]; cy += pos[(base + j) * 3 + 1]; cz += pos[(base + j) * 3 + 2]; }
      pos.push(cx / R, cy / R, cz / R); var ci = pos.length / 3 - 1;
      for (j = 0; j < R; j++) e ? idx.push(base + j, base + (j + 1) % R, ci) : idx.push(base + (j + 1) % R, base + j, ci);
    });
    return geo(pos, idx);
  }
  function mirrorZ(g) {
    var m = g.clone(); m.scale(1, 1, -1);
    var ix = m.index.array; for (var i = 0; i < ix.length; i += 3) { var t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
    m.index.needsUpdate = true; m.computeVertexNormals(); return m;
  }
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  function build(sp) {
    var TH = THREE, g = new TH.Group();
    var M = {
      skin: new TH.MeshStandardMaterial({ color: lin(sp.color || 0x8a929a), metalness: .25, roughness: .55, envMapIntensity: .6, side: TH.DoubleSide }),
      skin2: new TH.MeshStandardMaterial({ color: lin(sp.color2 || sp.color || 0x8a929a), metalness: .25, roughness: .55, envMapIntensity: .6, side: TH.DoubleSide }),
      dark: new TH.MeshStandardMaterial({ color: lin(0x23272b), metalness: .75, roughness: .35 }),
      hot: new TH.MeshStandardMaterial({ color: lin(0x3a3530), metalness: .8, roughness: .45, side: TH.DoubleSide }),
      inner: new TH.MeshStandardMaterial({ color: 0x050607, roughness: .95, side: TH.DoubleSide }),
      steel: new TH.MeshStandardMaterial({ color: lin(0xb9bfc5), metalness: .9, roughness: .25 }),
      white: new TH.MeshStandardMaterial({ color: lin(0xe6e8ea), metalness: .1, roughness: .5 }),
      tyre: new TH.MeshStandardMaterial({ color: 0x111214, roughness: .85 }),
      glass: new TH.MeshStandardMaterial({ color: lin(sp.glass || 0x2c3036), metalness: .9, roughness: .08, envMapIntensity: 1.4, transparent: true, opacity: .93 })
    };
    function add(gm, mt, mirror) {
      var me = new TH.Mesh(gm, M[mt] || M.skin); me.castShadow = me.receiveShadow = true; g.add(me);
      if (mirror) { var m2 = new TH.Mesh(mirrorZ(gm), M[mt] || M.skin); m2.castShadow = m2.receiveShadow = true; g.add(m2); }
      return me;
    }
    /* fuselage */
    var fus = loft(sp.fus, { N: 64, n: 150, capEnd: true }), F = fus.userData.f; add(fus, 'skin');
    /* corps secondaires : nacelles, entrées d'air, carénages (symétriques si z ≠ 0) */
    (sp.bodies || []).forEach(function (b) {
      var gm = loft(b.st, { N: b.N || 40, n: b.n || 70, z: b.z || 0, y: b.y || 0, shear: b.shear, capEnd: b.cap });
      add(gm, b.mat || 'skin', !!b.z && b.mirror !== false);
      if (b.open) { /* bouche d'entrée d'air sombre */
        var fr = gm.userData.front, cx = 0, cy = 0, cz = 0;
        fr.forEach(function (p) { cx += p[0]; cy += p[1]; cz += p[2]; }); cx /= fr.length; cy /= fr.length; cz /= fr.length;
        var pos = [cx + .25, cy, cz], idx = [];
        fr.forEach(function (p) { pos.push(p[0] + .05 + (b.shear ? 0 : 0), cy + (p[1] - cy) * .9, cz + (p[2] - cz) * .9); });
        var Nn = fr.length; for (var k = 0; k < Nn; k++) idx.push(0, 1 + k, 1 + (k + 1) % Nn);
        if (b.shear) { /* suivre l'inclinaison de la face */
          for (var q = 1; q <= Nn; q++) { var sh = b.shear; pos[q * 3] = fr[q - 1][0] + .06 + (sh[2] * (fr[q - 1][1] - cy) + sh[3] * Math.abs(fr[q - 1][2] - 0)) * .0 + 0; }
        }
        add(geo(pos, idx), 'inner', !!b.z && b.mirror !== false);
      }
    });
    /* surfaces portantes */
    var H = { O: [0, 0, 0], S: [0, 0, 1], T: [0, 1, 0] };
    (sp.wings || []).forEach(function (w) { add(surf(w.secs, w.t || .05, { O: [0, w.y || 0, 0], S: [0, 0, 1], T: [0, 1, 0] }), w.mat || 'skin', w.mirror !== false); });
    var finTop = -1e9;
    (sp.fins || []).forEach(function (fn) { /* dérives : cant en degrés (vers l'extérieur), base en (y, z) */
      var c = (fn.cant || 0) * Math.PI / 180;
      var fr = { O: [0, fn.y, fn.z || 0], S: [0, Math.cos(c), Math.sin(c)], T: [0, -Math.sin(c), Math.cos(c)] };
      add(surf(fn.secs, fn.t || .045, fr), 'skin', !!fn.z && fn.mirror !== false);
      var sMax = Math.max.apply(null, fn.secs.map(function (r) { return r[0]; }));
      finTop = Math.max(finTop, fn.y + sMax * Math.cos(c));
    });
    /* verrière */
    if (sp.canopy) {
      var cp = sp.canopy, cg = loft(cp.st, { N: 48, n: 60 }); add(cg, 'glass');
      (cp.frames || []).forEach(function (fx) { /* arceaux */
        var r = ring(cg.userData.f, fx, 48), pos = [], idx = [];
        r.forEach(function (p) { pos.push(p[0] - .03, p[1] * 1.003, p[2] * 1.03, p[0] + .03, p[1] * 1.003, p[2] * 1.03); });
        for (var k = 0; k < 48; k++) { var a = k * 2, b = ((k + 1) % 48) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        add(geo(pos, idx), 'skin2');
      });
    }
    /* tuyères */
    (sp.nozzles || []).forEach(function (nz) {
      var L = nz.len || 1.2;
      if (nz.flat) { /* tuyère 2D (F-22) */
        var bx = new TH.BoxGeometry(L, nz.h, nz.w); bx.translate(nz.x + L / 2, nz.y, nz.z || 0);
        var p = bx.attributes.position; for (var i = 0; i < p.count; i++) if (p.getX(i) > nz.x + L / 2) p.setY(i, nz.y + (p.getY(i) - nz.y) * .55);
        bx.computeVertexNormals(); add(bx, 'dark', !!nz.z);
        var fc = new TH.PlaneGeometry(nz.w * .9, nz.h * .45); fc.rotateY(Math.PI / 2); fc.translate(nz.x + L + .01, nz.y, nz.z || 0); add(fc, 'inner', !!nz.z);
      } else {
        var cy = new TH.CylinderGeometry(nz.r * (nz.exit || .92), nz.r, L, 32, 1, true); cy.rotateZ(-Math.PI / 2); cy.translate(nz.x + L / 2, nz.y, nz.z || 0); add(cy, 'hot', !!nz.z);
        var cap = new TH.CircleGeometry(nz.r * (nz.exit || .92) * .96, 32); cap.rotateY(Math.PI / 2); cap.translate(nz.x + L * .55, nz.y, nz.z || 0); add(cap, 'inner', !!nz.z);
        var lip = new TH.TorusGeometry(nz.r * (nz.exit || .92), nz.r * .05, 8, 32); lip.rotateY(Math.PI / 2); lip.translate(nz.x + L, nz.y, nz.z || 0); add(lip, 'dark', !!nz.z);
      }
    });
    /* missiles / nacelles de bout d'aile, perche, IRST */
    (sp.stores || []).forEach(function (s) {
      var L = s.len, r = s.r, cy = new TH.CylinderGeometry(r, r, L, 14); cy.rotateZ(Math.PI / 2); cy.translate(s.x + L / 2, s.y, s.z); add(cy, s.mat || 'white', s.mirror !== false);
      var cn = new TH.ConeGeometry(r, r * (s.nose || 4), 14); cn.rotateZ(Math.PI / 2); cn.translate(s.x - r * (s.nose || 4) / 2, s.y, s.z); add(cn, s.mat || 'white', s.mirror !== false);
      if (s.fins) [0, 1, 2, 3].forEach(function (k) { var fb = new TH.BoxGeometry(.32, .02, r * 3.2); fb.rotateX(k * Math.PI / 4 + Math.PI / 4); fb.translate(s.x + L - .25, s.y, s.z); add(fb, s.mat || 'white', s.mirror !== false); });
    });
    if (sp.probe) { var pb = sp.probe, pr = new TH.CylinderGeometry(.045, .055, pb.len, 10); pr.rotateZ(Math.PI / 2); pr.translate(pb.x + pb.len / 2, pb.y, pb.z); add(pr, 'steel');
      var bk = new TH.SphereGeometry(.08, 10, 8); bk.translate(pb.x, pb.y, pb.z); add(bk, 'steel'); }
    (sp.balls || []).forEach(function (b) { var sg = new TH.SphereGeometry(b.r, 20, 12); sg.translate(b.x, b.y, b.z || 0); add(sg, 'glass'); });
    /* train d'atterrissage */
    var gr = sp.gear, ground = finTop - sp.H;
    function yb(x, z) { return F.yb(x) + .1 + Math.abs(z) * 0; }
    function leg(x, z, R, W, top) {
      var t = top != null ? top : yb(x, z), len = t - (ground + R * 1.6);
      var st = new TH.CylinderGeometry(.06, .07, len, 10); st.translate(x, t - len / 2, z); add(st, 'steel');
      var wh = new TH.CylinderGeometry(R, R, W, 22); wh.rotateX(Math.PI / 2); wh.translate(x, ground + R, z); add(wh, 'tyre');
      var hb = new TH.CylinderGeometry(R * .55, R * .55, W + .02, 16); hb.rotateX(Math.PI / 2); hb.translate(x, ground + R, z); add(hb, 'steel');
      var dr = new TH.BoxGeometry(Math.min(.9, len * .5), len * .6, .025); dr.translate(x - .15, t - len * .32, z + (z === 0 ? .32 : (z > 0 ? 1 : -1) * (W / 2 + .1))); add(dr, 'skin');
      var br = new TH.CylinderGeometry(.035, .035, len * .8, 8); br.rotateZ(.5); br.translate(x + .25, t - len * .45, z); add(br, 'steel');
    }
    if (gr) {
      leg(gr.xn, 0, gr.rn || .3, gr.wn || .2, gr.yn);
      [1, -1].forEach(function (sd) { leg(gr.xm, sd * gr.track / 2, gr.rm || .42, gr.wm || .3, gr.ym); });
    }
    g.userData = { finTop: finTop, ground: ground, L: sp.L };
    return g;
  }
  return { build: build, loft: loft, surf: surf, mono: mono };
})();
