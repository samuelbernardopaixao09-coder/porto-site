/* Porto Comunicação — letreiro 3D interativo (Three.js r128 + opentype.js) */
(function () {
  'use strict';
  var BASE = window.PORTO3D_BASE || 'https://cdn.jsdelivr.net/npm/';
  var LIBS = [
    'three@0.128.0/build/three.min.js',
    'three@0.128.0/examples/js/controls/OrbitControls.js',
    'three@0.128.0/examples/js/shaders/CopyShader.js',
    'three@0.128.0/examples/js/shaders/LuminosityHighPassShader.js',
    'three@0.128.0/examples/js/shaders/GammaCorrectionShader.js',
    'three@0.128.0/examples/js/postprocessing/EffectComposer.js',
    'three@0.128.0/examples/js/postprocessing/RenderPass.js',
    'three@0.128.0/examples/js/postprocessing/ShaderPass.js',
    'three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js',
    'three@0.128.0/examples/js/environments/RoomEnvironment.js',
    'opentype.js@1.3.4/dist/opentype.min.js'
  ];
  var FONT = BASE + '@fontsource/montserrat@5.0.18/files/montserrat-latin-800-normal.woff';

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = ok; s.onerror = function () { fail(new Error('falhou ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadAll() {
    return LIBS.reduce(function (p, l) { return p.then(function () { return loadScript(BASE + l); }); }, Promise.resolve())
      .then(function () { return new Promise(function (ok, fail) { opentype.load(FONT, function (err, f) { err ? fail(err) : ok(f); }); }); });
  }
  function webgl() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }

  /* ---------- texturas da fachada ---------- */
  function wallTexture(kind) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    var g = c.getContext('2d'), i, j, x, y;
    function noise(a) { for (i = 0; i < 9000; i++) { g.fillStyle = 'rgba(' + (Math.random() < .5 ? '0,0,0' : '255,255,255') + ',' + (Math.random() * a) + ')'; g.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2); } }
    if (kind === 'porcelanato') {
      var tw = 1024 / 4, th = 512 / 4;
      for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) {
        var l = 34 + Math.random() * 10; g.fillStyle = 'hsl(30,4%,' + l + '%)'; g.fillRect(i * tw, j * th, tw, th);
        var gr = g.createLinearGradient(i * tw, j * th, (i + 1) * tw, (j + 1) * th); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = gr; g.fillRect(i * tw, j * th, tw, th);
      }
      noise(.06); g.strokeStyle = 'rgba(15,15,15,.75)'; g.lineWidth = 3;
      for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * th); g.lineTo(1024, i * th); g.stroke(); }
    } else if (kind === 'grafite' || kind === 'branco') {
      g.fillStyle = kind === 'grafite' ? '#3a3f47' : '#e9ecef'; g.fillRect(0, 0, 1024, 512);
      var sh = g.createLinearGradient(0, 0, 0, 512); sh.addColorStop(0, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = sh; g.fillRect(0, 0, 1024, 512);
      g.strokeStyle = kind === 'grafite' ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.18)'; g.lineWidth = 4;
      for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke(); }
      for (i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, i * 256); g.lineTo(1024, i * 256); g.stroke(); }
    } else if (kind === 'madeira') {
      for (x = 0; x < 1024; x += 32) {
        var h = 22 + Math.random() * 6, s = 38 + Math.random() * 10, lv = 28 + Math.random() * 10;
        g.fillStyle = 'hsl(' + h + ',' + s + '%,' + lv + '%)'; g.fillRect(x, 0, 26, 512);
        for (y = 0; y < 40; y++) { g.strokeStyle = 'rgba(0,0,0,' + Math.random() * .12 + ')'; g.beginPath(); var xx = x + Math.random() * 26; g.moveTo(xx, 0); g.bezierCurveTo(xx + 3, 170, xx - 3, 340, xx + 2, 512); g.stroke(); }
        g.fillStyle = '#1b120b'; g.fillRect(x + 26, 0, 6, 512);
      }
    } else {
      g.fillStyle = '#8d9094'; g.fillRect(0, 0, 1024, 512); noise(.12);
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
      for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke(); }
      g.beginPath(); g.moveTo(0, 256); g.lineTo(1024, 256); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.3)'; for (j = 0; j < 3; j++) for (i = 0; i < 5; i++) { g.beginPath(); g.arc(i * 256 + 30, j * 256 + 30, 5, 0, 7); g.fill(); }
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    return t;
  }

  /* ---------- texto → formas 3D ---------- */
  function lineShapes(font, text) {
    /* forma por glifo, separando contorno e furo por contenção (independe do sentido do traço da fonte) */
    var out = [];
    font.getPaths(text, 0, 0, 1, { kerning: true }).forEach(function (gp) {
      var paths = [], cur = null;
      gp.commands.forEach(function (c) {
        if (c.type === 'M') { cur = new THREE.Path(); cur.moveTo(c.x, -c.y); paths.push(cur); }
        else if (!cur) return;
        else if (c.type === 'L') cur.lineTo(c.x, -c.y);
        else if (c.type === 'Q') cur.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
        else if (c.type === 'C') cur.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
      });
      var info = paths.map(function (pth) {
        var pts = pth.getPoints(6); if (pts.length < 3) return null;
        var a = 0; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x - pts[i].x) * (pts[j].y + pts[i].y);
        return { p: pth, pts: pts, area: Math.abs(a / 2) };
      }).filter(function (x) { return x && x.area > 1e-6; }).sort(function (x, y) { return y.area - x.area; });
      function inside(pt, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y; if (((yi > pt.y) !== (yj > pt.y)) && (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi)) c = !c; } return c; }
      function probe(pts) { var m = pts[0]; for (var i = 1; i < pts.length; i++) if (pts[i].x < m.x) m = pts[i]; return { x: m.x + 1e-4, y: m.y }; }
      info.forEach(function (c, i) {
        var pr = probe(c.pts), parents = [];
        for (var k = 0; k < i; k++) if (info[k].area > c.area && inside(pr, info[k].pts)) parents.push(info[k]);
        c.depth = parents.length; c.parent = parents.length ? parents[parents.length - 1] : null;
      });
      info.forEach(function (c) {
        if (c.depth % 2 === 0) { var s = new THREE.Shape(); s.curves = c.p.curves; s.currentPoint = c.p.currentPoint; c.shape = s; out.push(s); }
      });
      info.forEach(function (c) { if (c.depth % 2 === 1 && c.parent && c.parent.shape) c.parent.shape.holes.push(c.p); });
    });
    return out;
  }

  /* logo enviado pelo cliente → as mesmas formas do letreiro */
  function logoShapes(logo) {
    var V = function (p) { return p.map(function (q) { return new THREE.Vector2(q[0], q[1]); }); };
    return logo.formas.map(function (f) { var sh = new THREE.Shape(V(f.p)); sh.holes = f.furos.map(function (q) { return new THREE.Path(V(q)); }); return sh; });
  }

  function create(container, onError) {
    var W = 16, H = 8, D = 0.7;
    var renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    var mobile = matchMedia('(max-width:700px)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var dayBg = new THREE.Color('#a9cbe9'), nightBg = new THREE.Color('#05080f');
    scene.background = dayBg.clone();
    scene.fog = new THREE.Fog(scene.background, 30, 60);
    var pmrem = new THREE.PMREMGenerator(renderer);
    var env = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minDistance = 3; controls.maxDistance = 17;
    controls.minAzimuthAngle = -1.25; controls.maxAzimuthAngle = 1.25;
    controls.minPolarAngle = 0.95; controls.maxPolarAngle = 1.95;
    controls.rotateSpeed = 0.7;
    controls.target.set(0, 0.2, 0);

    /* luzes */
    var hemi = new THREE.HemisphereLight('#dfefff', '#5b5348', 0.75); scene.add(hemi);
    var sun = new THREE.DirectionalLight('#fff4e5', 1.6);
    sun.position.set(-7, 9, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    var sc = sun.shadow.camera; sc.left = -10; sc.right = 10; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 40; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
    scene.add(sun);
    var wash = new THREE.PointLight('#ffffff', 0, 9, 2); wash.position.set(0, 0.2, 1.6); scene.add(wash);

    /* prédio */
    var wallMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
    var wall = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wallMat, wallMat, wallMat, wallMat, wallMat, wallMat]);
    wall.position.set(0, 0, -D / 2); wall.receiveShadow = true; scene.add(wall);
    var trimMat = new THREE.MeshStandardMaterial({ color: '#d9dbde', roughness: 0.6 });
    var cornice = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.35, D + 0.3), trimMat); cornice.position.set(0, H / 2 + 0.17, -D / 2 + 0.05); cornice.castShadow = true; scene.add(cornice);
    var glassMat = new THREE.MeshStandardMaterial({ color: '#2d4256', roughness: 0.12, metalness: 0.6, envMap: env, emissive: '#000000' });
    var glass = new THREE.Mesh(new THREE.BoxGeometry(W, 2.2, D * 0.6), glassMat); glass.position.set(0, -H / 2 - 1.1, -D * 0.45); scene.add(glass);
    var mullMat = new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.5 });
    for (var m = -W / 2; m <= W / 2 + 0.01; m += W / 8) { var mm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08), mullMat); mm.position.set(m, -H / 2 - 1.1, -D * 0.12); scene.add(mm); }
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({ color: '#6b6e73', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -H / 2 - 2.2; ground.receiveShadow = true; scene.add(ground);

    /* letreiro */
    var signGroup = new THREE.Group(); signGroup.position.z = 0.09; scene.add(signGroup);
    var faceMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.0 });
    var sideMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.0 });
    var logoMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.0 }), logoTex = null, logoTexDe = null, ladoMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0, vertexColors: true }), placaMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
    var haloMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    var spacerMat = new THREE.MeshStandardMaterial({ color: '#888', metalness: .6, roughness: .4 });
    var halo = null;

    /* pós-processamento (brilho) */
    var composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    var bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0, 0.55, 0.62);
    composer.addPass(bloom);
    composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));

    var state = { l1: 'Sua Marca', l2: '', estilo: 'caixa', cor: '#ffffff', fachada: 'porcelanato', aceso: false, size: 82, logo: null, logoCor: true, placa: false };
    var larg = 11, alt = 2, mix = 0, mixTarget = 0; /* 0 = dia/apagado, 1 = noite/aceso */
    var fontRef;

    function disposeGroup() {
      while (signGroup.children.length) { var o = signGroup.children.pop(); if (o.geometry) o.geometry.dispose(); }
      halo = null;
    }
    function build() {
      disposeGroup();
      var lines = [state.logo ? { logo: state.logo } : (state.l1 || 'Sua Marca')];
      if (state.l2) lines.push(state.l2);
      var depth = { caixa: 0.16, backlight: 0.12, neon: 0.05, aco: 0.1 }[state.estilo];
      var standoff = state.estilo === 'backlight' ? 0.16 : 0.03;
      /* logo: espessura e distância da parede proporcionais à grossura do traço */
      var tr = state.logo ? Math.max(0.006, state.logo.traco) : 0, chapa = state.logo && state.placa ? 0.05 : 0;
      if (tr) { depth = Math.max(0.035, Math.min(depth, tr * 1.6)); standoff = chapa ? standoff : Math.max(0.025, Math.min(standoff, state.estilo === 'backlight' ? Math.max(0.05, tr * 2) : 0.03)); }
      var allGeo = [], haloGeo = [], y = 0, widths = [];
      lines.forEach(function (txt, i) {
        var scale = i === 0 ? 1 : 0.58, ehLogo = !!txt.logo, shapes = ehLogo ? logoShapes(txt.logo) : lineShapes(fontRef, txt);
        if (!shapes.length) return;
        var g = new THREE.ExtrudeGeometry(shapes, { depth: depth, curveSegments: mobile ? 6 : 9, bevelEnabled: state.estilo !== 'neon', bevelThickness: ehLogo ? Math.min(0.012, tr * 0.12) : 0.012, bevelSize: ehLogo ? Math.min(0.006, tr * 0.08) : 0.008, bevelOffset: ehLogo ? -Math.min(0.006, tr * 0.08) : 0, bevelSegments: 2 });
        if (ehLogo) {
          /* lateral de cada parte na cor dela, um pouco mais escura */
          var nv = g.attributes.position.count, vc = new Float32Array(nv * 3), nf = -1;
          g.groups.forEach(function (gr) { if (gr.materialIndex === 0) nf++; var cf = new THREE.Color().fromArray(txt.logo.formas[Math.min(nf, txt.logo.formas.length - 1)].cor).convertSRGBToLinear().multiplyScalar(0.6); for (var vi = gr.start; vi < gr.start + gr.count; vi++) { vc[vi * 3] = cf.r; vc[vi * 3 + 1] = cf.g; vc[vi * 3 + 2] = cf.b; } });
          g.setAttribute('color', new THREE.BufferAttribute(vc, 3));
        }
        g.computeBoundingBox();
        var bb = g.boundingBox, w = bb.max.x - bb.min.x, dx = -bb.min.x - w / 2;
        g.translate(dx, 0, 0); g.scale(scale, scale, 1);
        g.ehLogo = ehLogo; y -= ehLogo ? bb.max.y : i === 0 ? 0.74 : 0.6;
        g.translate(0, y, 0);
        allGeo.push(g); widths.push(w * scale);
        haloGeo.push({ txt: txt, dx: dx, y: y, s: scale, shapes: ehLogo ? shapes : null });
        y -= 0.2;
      });
      allGeo.forEach(function (g) {
        var mesh = new THREE.Mesh(g, [g.ehLogo ? logoMat : faceMat, g.ehLogo && usaImagem() ? ladoMat : sideMat]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.position.z = standoff + (g.ehLogo && chapa ? chapa : 0); signGroup.add(mesh);
      });
      if (chapa && allGeo.length && allGeo[0].ehLogo) {
        /* placa de fundo na cor do fundo da imagem */
        allGeo[0].computeBoundingBox(); var pb = allGeo[0].boundingBox, fg = Math.max(0.16, (pb.max.x - pb.min.x) * 0.045);
        var pg = new THREE.BoxGeometry(pb.max.x - pb.min.x + 2 * fg, pb.max.y - pb.min.y + 2 * fg, chapa); pg.translate((pb.min.x + pb.max.x) / 2, (pb.min.y + pb.max.y) / 2, standoff + chapa / 2);
        placaMat.color.set(state.logo.fundo).convertSRGBToLinear().multiplyScalar(0.85);
        var pm = new THREE.Mesh(pg, placaMat); pm.castShadow = true; pm.receiveShadow = true; signGroup.add(pm); pg.computeBoundingBox(); haloGeo[0].placa = pg.boundingBox;
      }
      if (state.estilo === 'backlight' && allGeo.length) {
        /* halo difuso desenhado na parede (não uma cópia nítida das letras) */
        var ub = new THREE.Box3(); allGeo.forEach(function (g) { g.computeBoundingBox(); ub.union(g.boundingBox); }); if (haloGeo[0] && haloGeo[0].placa) ub.union(haloGeo[0].placa);
        var m = 0.55, x0 = ub.min.x - m, x1 = ub.max.x + m, y0 = ub.min.y - m, y1 = ub.max.y + m;
        /* desfoque por reamostragem: desenha as letras em baixa resolução e amplia (funciona em qualquer navegador) */
        function layer(res) {
          var c = document.createElement('canvas'); c.width = Math.max(4, Math.ceil((x1 - x0) * res)); c.height = Math.max(4, Math.ceil((y1 - y0) * res));
          var g2 = c.getContext('2d'); g2.fillStyle = '#fff';
          haloGeo.forEach(function (L) {
            if (L.placa) { var b2 = L.placa, m2 = 0.12; g2.fillRect((b2.min.x - m2 - x0) * res, (y1 - b2.max.y - m2) * res, (b2.max.x - b2.min.x + 2 * m2) * res, (b2.max.y - b2.min.y + 2 * m2) * res); return; }
            if (L.shapes) {
              var pl = new Path2D();
              g2.lineWidth = Math.min(0.05, state.logo.traco) * res; g2.strokeStyle = '#fff'; g2.lineJoin = 'round';
              L.shapes.forEach(function (sh) { [sh].concat(sh.holes).forEach(function (cc) { cc.getPoints(1).forEach(function (q, qi) { var qx = ((q.x + L.dx) * L.s - x0) * res, qy = (y1 - (q.y * L.s + L.y)) * res; if (qi) pl.lineTo(qx, qy); else pl.moveTo(qx, qy); }); pl.closePath(); }); });
              g2.fill(pl, 'evenodd'); g2.stroke(pl); return;
            }
            var pth = new Path2D(), cmds = fontRef.getPath(L.txt, 0, 0, 1, { kerning: true }).commands;
            var X = function (x) { return ((x + L.dx) * L.s - x0) * res; }, Y = function (yy) { return (y1 - (-yy * L.s + L.y)) * res; };
            cmds.forEach(function (c) {
              if (c.type === 'M') pth.moveTo(X(c.x), Y(c.y)); else if (c.type === 'L') pth.lineTo(X(c.x), Y(c.y));
              else if (c.type === 'Q') pth.quadraticCurveTo(X(c.x1), Y(c.y1), X(c.x), Y(c.y));
              else if (c.type === 'C') pth.bezierCurveTo(X(c.x1), Y(c.y1), X(c.x2), Y(c.y2), X(c.x), Y(c.y)); else if (c.type === 'Z') pth.closePath();
            });
            g2.fill(pth, 'nonzero');
          });
          return c;
        }
        var k = Math.min(64, 1024 / (x1 - x0)), cw = Math.ceil((x1 - x0) * k), ch = Math.ceil((y1 - y0) * k);
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        var cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        [[2.5, 1], [5, 1], [9, 0.7]].forEach(function (L) { cx.globalAlpha = L[1]; cx.drawImage(layer(L[0]), 0, 0, cw, ch); });
        var tex = new THREE.CanvasTexture(cv);
        var hm = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), haloMat);
        hm.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.075);
        if (haloMat.map) haloMat.map.dispose(); haloMat.map = tex; haloMat.needsUpdate = true;
        signGroup.add(hm); halo = hm;
      }
      /* espaçadores visíveis de lado (como na instalação real) */
      if (state.estilo !== 'neon') {
        allGeo.forEach(function (g) {
          if (g.ehLogo) return;
          g.computeBoundingBox(); var b = g.boundingBox, n = Math.max(2, Math.round((b.max.x - b.min.x) / 0.9));
          for (var k = 0; k < n; k++) {
            var cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, standoff + 0.09, 6), spacerMat);
            cyl.rotation.x = Math.PI / 2; cyl.position.set(b.min.x + (k + .5) * (b.max.x - b.min.x) / n, (b.min.y + b.max.y) / 2, (standoff - 0.09) / 2); signGroup.add(cyl);
          }
        });
      }
      /* encaixa na fachada */
      signGroup.scale.set(1, 1, 1); signGroup.position.y = 0; signGroup.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(signGroup), sz = box.getSize(new THREE.Vector3());
      var target = (W * 0.86) * (state.size / 100), s = Math.min(target / Math.max(sz.x, 0.01), (H * 0.62) / Math.max(sz.y, 0.01));
      signGroup.scale.set(s, s, s); if (halo) halo.position.z = -0.07 / s; signGroup.updateMatrixWorld(true); /* luz sempre na frente da parede */
      box.setFromObject(signGroup);
      signGroup.position.y += -(box.min.y + box.max.y) / 2 + 0.4;
      larg = box.max.x - box.min.x; alt = box.max.y - box.min.y; enquadra();
      materials();
    }
    function materials() {
      var c = new THREE.Color(state.cor), dark = c.getHSL({}).l < 0.15;
      var white = new THREE.Color('#c4c8ce');
      faceMat.envMap = sideMat.envMap = null; faceMat.metalness = sideMat.metalness = 0; faceMat.roughness = 0.35; sideMat.roughness = 0.45;
      if (state.estilo === 'caixa') { faceMat.color.copy(c); sideMat.color.copy(dark ? c : white); }
      else if (state.estilo === 'backlight') { faceMat.color.copy(c); sideMat.color.copy(c); faceMat.metalness = sideMat.metalness = 0.4; faceMat.envMap = sideMat.envMap = env; }
      else if (state.estilo === 'neon') { faceMat.color.copy(c); sideMat.color.copy(c); }
      else { faceMat.color.set('#d9dde2'); sideMat.color.set('#c3c8cf'); faceMat.metalness = sideMat.metalness = 1; faceMat.roughness = 0.22; sideMat.roughness = 0.3; faceMat.envMap = sideMat.envMap = env; }
      /* frente do logo: com as cores da imagem ou com a cor escolhida */
      logoMat.color.copy(faceMat.color); logoMat.metalness = faceMat.metalness; logoMat.roughness = faceMat.roughness; logoMat.envMap = faceMat.envMap; logoMat.map = logoMat.emissiveMap = null;
      if (usaImagem()) {
        var cvT = state.logo.tex, uv = state.logo.uv;
        if (logoTexDe !== cvT) { if (logoTex) logoTex.dispose(); logoTex = new THREE.CanvasTexture(cvT); logoTex.encoding = THREE.sRGBEncoding; logoTex.anisotropy = 8; logoTexDe = cvT; }
        logoTex.repeat.set(uv.rx, uv.ry); logoTex.offset.set(uv.ox * uv.rx, uv.oy * uv.ry); logoTex.needsUpdate = true;
        logoMat.map = logoMat.emissiveMap = logoTex; logoMat.color.setScalar(0.92); logoMat.metalness = 0; logoMat.envMap = null;
        ladoMat.needsUpdate = true;
      }
      logoMat.needsUpdate = faceMat.needsUpdate = sideMat.needsUpdate = true;
      var tex = wallTexture(state.fachada); tex.repeat.set(state.fachada === 'madeira' ? 3 : 2, state.fachada === 'madeira' ? 1.5 : 2);
      if (wallMat.map) wallMat.map.dispose(); wallMat.map = tex; wallMat.color.set('#ffffff'); wallMat.needsUpdate = true;
      lights();
    }
    function usaImagem() { return !!(state.logo && state.logoCor && state.estilo !== 'aco'); }
    function glowColor() { var c = new THREE.Color(usaImagem() ? state.logo.cor : state.cor); return c.getHSL({}).l < 0.15 ? new THREE.Color('#ffffff') : c; }
    function lights() {
      var k = mix, gc = glowColor();
      scene.background.copy(dayBg).lerp(nightBg, k); scene.fog.color.copy(scene.background);
      hemi.intensity = 0.75 - 0.68 * k; sun.intensity = 1.6 * (1 - k) + 0.02;
      var faceGlow = 0, sideGlow = 0, haloOp = 0, washI = 0;
      if (state.estilo === 'caixa') { faceGlow = 1.5; sideGlow = 0.05; washI = 1.1; }
      else if (state.estilo === 'backlight') { haloOp = 1; washI = 0; }
      else if (state.estilo === 'neon') { faceGlow = 2.4; sideGlow = 1.6; washI = 1.4; }
      else { washI = 0.6; }
      faceMat.emissive.copy(state.estilo === 'caixa' ? gc : gc); faceMat.emissiveIntensity = faceGlow * k;
      logoMat.emissive.copy(usaImagem() ? new THREE.Color('#ffffff') : gc); logoMat.emissiveIntensity = (usaImagem() ? faceGlow * 0.8 : faceGlow) * k; logoMat.envMapIntensity = 1 - 0.92 * k;
      sideMat.emissive.copy(gc); sideMat.emissiveIntensity = sideGlow * k;
      haloMat.color.copy(gc).multiplyScalar(2.6 * (state.logo ? Math.min(1, 0.22 + state.logo.traco * 5) : 1)); haloMat.opacity = haloOp * k; haloMat.blending = THREE.AdditiveBlending;
      if (halo) { halo.visible = haloOp > 0; }
      wash.color.copy(gc); wash.intensity = washI * k;
      faceMat.envMapIntensity = sideMat.envMapIntensity = 1 - 0.92 * k;
      glassMat.emissive.set('#ffcf8a'); glassMat.emissiveIntensity = 0.06 * k;
      bloom.strength = (state.estilo === 'aco' ? 0.15 : 1.15) * k * (state.logo ? Math.min(1, 0.35 + state.logo.traco * 5) : 1);
      if (state.estilo === 'aco' && k > 0) { wash.position.set(0, 2.6, 2.2); } else { wash.position.set(0, 0.2, 1.6); }
    }

    /* câmera inicial e movimento automático */
    var sph = new THREE.Spherical(11, 1.5, -0.3), idle = true, t0 = performance.now();
    /* afasta a câmera o bastante para o letreiro inteiro caber na tela */
    function enquadra() { if (!sph) return; var meio = Math.tan(camera.fov * Math.PI / 360) * camera.aspect; sph.radius = Math.max(11, Math.min(16.5, (larg / 2 + 0.7) / meio + larg * 0.16, 99)); sph.radius = Math.max(sph.radius, Math.min(16.5, (alt / 2 + 1.1) / Math.tan(camera.fov * Math.PI / 360))); if (idle) placeCam(); }
    function placeCam() { var v = new THREE.Vector3().setFromSpherical(sph).add(controls.target); camera.position.copy(v); camera.lookAt(controls.target); }
    placeCam(); controls.update();
    controls.addEventListener('start', function () { idle = false; container.classList.add('touched'); });

    function resize() {
      var w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
      camera.aspect = w / h; camera.fov = w / h < 1 ? 52 : 38; camera.updateProjectionMatrix(); enquadra();
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(container); else window.addEventListener('resize', resize);

    var visible = true, raf;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) loop(); }, { threshold: 0.01 }).observe(container);
    function loop() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function frame(t) {
        if (!visible) return;
        if (Math.abs(mix - mixTarget) > 0.001) { mix += (mixTarget - mix) * 0.08; lights(); }
        if (idle) { var e = (t - t0) / 1000; sph.theta = Math.sin(e * 0.32) * 0.6; sph.phi = 1.52 + Math.sin(e * 0.21) * 0.12; placeCam(); }
        controls.update();
        if (mix > 0.01) composer.render(); else renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      });
    }

    return {
      start: function (font) { fontRef = font; resize(); build(); loop(); },
      update: function (s) {
        var rebuild = s.l1 !== state.l1 || s.l2 !== state.l2 || s.estilo !== state.estilo || s.size !== state.size || s.logo !== state.logo || s.placa !== state.placa || (state.logo && s.logoCor !== state.logoCor);
        var mat = s.cor !== state.cor || s.fachada !== state.fachada || s.logoCor !== state.logoCor;
        Object.assign(state, s); mixTarget = state.aceso ? 1 : 0;
        if (rebuild) build(); else if (mat) materials(); else lights();
      },
      /* foto do projeto, de frente e um pouco de lado */
      foto: function () {
        var pos = camera.position.clone(), alvo = new THREE.Spherical(sph.radius, 1.5, -0.35); camera.position.copy(new THREE.Vector3().setFromSpherical(alvo).add(controls.target)); camera.lookAt(controls.target);
        if (mix > 0.01) composer.render(); else renderer.render(scene, camera);
        var o = renderer.domElement, cv = document.createElement('canvas'); cv.width = o.width; cv.height = o.height; cv.getContext('2d').drawImage(o, 0, 0);
        camera.position.copy(pos); camera.lookAt(controls.target);
        return new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', 0.9); });
      },
      reset: function () { idle = true; t0 = performance.now(); container.classList.remove('touched'); }
    };
  }

  window.Porto3D = {
    supported: webgl,
    mount: function (container, initial) {
      if (!webgl()) return Promise.reject(new Error('sem WebGL'));
      return loadAll().then(function (font) {
        var api = create(container); api.start(font); if (initial) api.update(initial); return api;
      });
    }
  };
})();
