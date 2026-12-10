/* Porto Comunicação — totem 3D com montagem animada (Three.js r128) */
(function () {
  'use strict';
  var BASE = window.PORTO3D_BASE || 'https://cdn.jsdelivr.net/npm/';
  var LIBS = [
    'three@0.128.0/build/three.min.js',
    'three@0.128.0/examples/js/controls/OrbitControls.js',
    'three@0.128.0/examples/js/environments/RoomEnvironment.js'
  ];
  function loadScript(src) {
    if (document.querySelector('script[src="' + src + '"]')) {
      return new Promise(function (ok) { (function wait() { if (src.indexOf('three.min') > -1 ? window.THREE : (src.indexOf('Orbit') > -1 ? (window.THREE && THREE.OrbitControls) : (window.THREE && THREE.RoomEnvironment))) ok(); else setTimeout(wait, 60); })(); });
    }
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = function () { fail(new Error(src)); }; document.head.appendChild(s); });
  }
  function loadAll() { return LIBS.reduce(function (p, l) { return p.then(function () { return loadScript(BASE + l); }); }, Promise.resolve()); }
  function webgl() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } }

  /* medidas do projeto (metros) */
  var M = {
    H: 2.5, baseW: 0.75, baseD: 0.12, baseX: -0.15,          /* coluna em ACM RAL 9006 */
    boxW: 0.75, boxH: 1.75, boxD: 0.08, boxY0: 0.6,           /* caixas em ACM Pantone 412C */
    frW: 0.676, prof: 0.1, frD: 0.1,                          /* estrutura interna 100x100 */
    postW: 0.095, postBelow: 0.14, postUp: 0.45,              /* base 95x95 sob o piso */
    plateW: 0.9, plateD: 0.3, floorT: 0.12
  };
  var STEPS = [
    { t: 'Base sob o piso', d: 'Chapa de 900 × 300 mm fixada no contrapiso, com dois perfis de alumínio 95 × 95 mm. O piso acabado esconde toda a fixação.' },
    { t: 'Estrutura interna', d: 'Quadro em perfil de alumínio 100 × 100 mm (676 × 2500 mm) com travessas, encaixado nos perfis da base — sem parafusos aparentes.' },
    { t: 'Revestimento', d: 'Fechamentos frontal, laterais, superior e traseiro em ACM 4 mm na cor Cinza RAL 9006.' },
    { t: 'Pontos de fixação', d: 'Parafusos fixados na estrutura interna (espaçamento 125 / 500 / 500 / 500 / 125 mm) para receber as caixas.' },
    { t: 'Caixas de ACM', d: 'Caixas em ACM 4 mm Pantone 412C (750 × 1750 × 80 mm) na frente e atrás, encaixadas por furos tipo "pêra" sob pressão — firmes e removíveis para manutenção.' },
    { t: 'Banners', d: 'Comunicação impressa em alta resolução aplicada na frente e no verso das caixas. Como a caixa é removível, a arte pode ser trocada sempre que precisar.' }
  ];

  /* artes de exemplo para os banners (600 × 1400 px = 750 × 1750 mm) */
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrap(g, txt, x, y, maxW, lh, maxLines) {
    var words = String(txt).split(/\s+/), line = '', lines = [];
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); lines = lines.slice(0, maxLines || 3);
    lines.forEach(function (l, i) { g.fillText(l, x, y + i * lh); }); return lines.length;
  }
  function sz(g, txt, base, weight, fam, maxW) { g.font = weight + ' ' + base + 'px ' + fam; var w = Math.max.apply(null, String(txt).split(/\s+/).map(function (x) { return g.measureText(x).width; })); var s = Math.floor(Math.min(base, base * maxW / Math.max(w, 1))); g.font = weight + ' ' + s + 'px ' + fam; return s; }
  function fit(g, txt, maxW, size, weight, fam) { var s = size; do { g.font = weight + ' ' + s + 'px ' + fam; s -= 4; } while (g.measureText(txt).width > maxW && s > 30); }
  function arrow(g, x, y, s, dir) {
    g.save(); g.translate(x, y); g.rotate({ right: 0, up: -Math.PI / 2, left: Math.PI, down: Math.PI / 2 }[dir] || 0);
    g.lineWidth = s * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s / 2, 0); g.lineTo(s / 2, 0); g.moveTo(s / 8, -s * 0.38); g.lineTo(s / 2, 0); g.lineTo(s / 8, s * 0.38); g.stroke(); g.restore();
  }
  function drawBanner(c, o) {
    var g = c.getContext('2d'), W = c.width, H = c.height, F = 'Montserrat, "Arial Black", Arial, sans-serif', kind = o.kind || 'sinalizacao', title = (o.title || '').trim();
    g.clearRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (kind === 'arte' && o.img) {
      var im = o.img, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      g.fillStyle = '#1f1d1c'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); return;
    }
    if (kind === 'institucional') {
      var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0b2a5c'); gr.addColorStop(1, '#0e5ca3'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(0, H * 0.58); g.lineTo(W, H * 0.38); g.lineTo(W, H * 0.62); g.lineTo(0, H * 0.82); g.fill();
      g.fillStyle = '#1ea0e6'; g.fillRect(60, 120, 90, 10);
      g.fillStyle = '#fff'; var T1 = title || 'Sua marca aqui', s1 = sz(g, T1, 92, '800', F, 480); var n = wrap(g, T1, 60, 250, 480, s1 * 1.08, 4); n = n * s1 / 92;
      g.font = '500 34px ' + F; g.fillStyle = 'rgba(255,255,255,.82)'; wrap(g, 'Comunicação visual que orienta, informa e valoriza o seu espaço.', 60, 290 + n * 100, 470, 46, 4);
      g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, 60, H - 330, W - 120, 200, 26); g.fill();
      g.fillStyle = '#fff'; g.font = '700 34px ' + F; g.fillText('Atendimento', 100, H - 255); g.font = '500 30px ' + F; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText('Seg a sex · 8h às 18h', 100, H - 205); g.fillText('Térreo · Bloco A', 100, H - 165);
      return;
    }
    if (kind === 'evento') {
      g.fillStyle = '#f4b400'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f1d1c'; g.beginPath(); g.arc(W * 0.95, H * 0.12, 260, 0, 7); g.fill();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(W * 0.1, H * 0.9, 220, 0, 7); g.fill();
      g.fillStyle = '#1f1d1c'; g.font = '700 36px ' + F; g.fillText('EVENTO', 60, 420);
      var T2 = (title || 'Feira 2026').toUpperCase(), s2 = sz(g, T2, 104, '800', F, 490); var n2 = wrap(g, T2, 60, 530, 490, s2 * 1.04, 4) * s2 / 104;
      g.fillStyle = '#1f1d1c'; g.fillRect(60, 560 + n2 * 108, 120, 12);
      g.font = '600 40px ' + F; g.fillText('12 a 14 de março', 60, 660 + n2 * 108); g.font = '500 36px ' + F; g.fillText('Pavilhão B · 9h às 19h', 60, 712 + n2 * 108);
      g.fillStyle = '#1f1d1c'; rr(g, 60, H - 300, 300, 90, 45); g.fill(); g.fillStyle = '#f4b400'; g.font = '700 34px ' + F; g.fillText('Entrada →', 100, H - 242);
      return;
    }
    /* sinalização (padrão) */
    g.fillStyle = '#1f1d1c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1ea0e6'; g.fillRect(0, 0, W, 18);
    g.fillStyle = '#fff'; var T3 = title || 'Bem-vindo', s3 = sz(g, T3, 76, '800', F, 490); var n3 = wrap(g, T3, 56, 170, 490, s3 * 1.08, 2) * s3 / 76;
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 30px ' + F; g.fillText('Welcome · Bienvenido', 58, 170 + n3 * 82 - 20);
    var rows = [['Recepção', 'right'], ['Auditório', 'up'], ['Salas 101 – 120', 'left'], ['Sanitários', 'right'], ['Elevadores', 'up'], ['Saída', 'left']];
    var y0 = 330 + (n3 - 1) * 60;
    rows.forEach(function (r, i) {
      var y = y0 + i * 150;
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(56, y + 120, W - 112, 2);
      g.fillStyle = i === 0 ? '#1ea0e6' : '#fff'; rr(g, 56, y + 22, 82, 82, 18); g.fill();
      g.strokeStyle = i === 0 ? '#fff' : '#1f1d1c'; arrow(g, 97, y + 63, 46, r[1]);
      g.fillStyle = '#fff'; g.font = '700 44px ' + F; g.fillText(r[0], 168, y + 78);
    });
    g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '600 26px ' + F; g.fillText('Sinalização Porto Comunicação', 56, H - 60);
  }

  function create(container, ui) {
    var mobile = matchMedia('(max-width:700px)').matches;
    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene(); scene.background = new THREE.Color('#e9eef3'); scene.fog = new THREE.Fog('#e9eef3', 8, 18);
    var env = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    var camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 2.2; controls.maxDistance = 9;
    controls.maxPolarAngle = 1.62; controls.target.set(-0.05, 1.2, 0);
    camera.position.set(3.2, 2.1, 4.6);

    scene.add(new THREE.HemisphereLight('#ffffff', '#8a8f96', 0.55));
    var sun = new THREE.DirectionalLight('#ffffff', 1.25); sun.position.set(3, 6, 4); sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    var sc = sun.shadow.camera; sc.left = -2; sc.right = 2; sc.top = 3.2; sc.bottom = -1; sc.near = 1; sc.far = 15; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
    scene.add(sun);

    /* materiais */
    var matRAL = new THREE.MeshStandardMaterial({ color: '#a7aaae', metalness: 0.55, roughness: 0.38, transparent: true });
    var mat412 = new THREE.MeshStandardMaterial({ color: '#1f1d1c', metalness: 0.1, roughness: 0.55, envMapIntensity: 0.35, transparent: true });
    var matAlu = new THREE.MeshStandardMaterial({ color: '#cfd3d8', metalness: 0.85, roughness: 0.28 });
    var matSteel = new THREE.MeshStandardMaterial({ color: '#7d8186', metalness: 0.7, roughness: 0.45 });
    var matScrew = new THREE.MeshStandardMaterial({ color: '#e6e8eb', metalness: 0.9, roughness: 0.2 });

    function box(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }

    /* piso (com corte para ver a base) */
    var floorMat = new THREE.MeshStandardMaterial({ color: '#d4d8dd', roughness: 0.9, transparent: true, opacity: 1 });
    var floor = new THREE.Mesh(new THREE.BoxGeometry(6, M.floorT, 6), floorMat); floor.position.y = -M.floorT / 2; floor.receiveShadow = true; scene.add(floor);
    var sub = new THREE.Mesh(new THREE.BoxGeometry(6, 0.05, 6), new THREE.MeshStandardMaterial({ color: '#8c8f93', roughness: 1 })); sub.position.y = -M.floorT - 0.025; sub.receiveShadow = true; scene.add(sub);

    var parts = [[], [], [], [], [], []];
    function add(step, obj, from) { obj.userData.to = obj.position.clone(); obj.userData.from = from; scene.add(obj); parts[step].push(obj); return obj; }
    var bx = M.baseX, yC = -M.floorT;  /* topo do contrapiso */
    var postX = M.frW / 2 - M.prof / 2;

    /* 1) base */
    add(0, box(M.plateW, 0.008, M.plateD, matSteel, bx, yC + 0.004, 0), { y: -0.6 });
    [-1, 1].forEach(function (s) {
      add(0, box(M.postW, M.postBelow + M.postUp, M.postW, matAlu, bx + s * postX, yC + (M.postBelow + M.postUp) / 2 + 0.008, 0), { y: -0.9 });
      [-1, 1].forEach(function (t) { add(0, box(0.025, 0.02, 0.025, matScrew, bx + s * 0.4, yC + 0.018, t * 0.11), { y: -0.6 }); });
    });

    /* 2) estrutura em perfil 100x100 */
    var fr = new THREE.Group(); fr.position.set(bx, 0, 0);
    [-1, 1].forEach(function (s) { var v = box(M.prof, M.H, M.frD, matAlu, s * postX, M.H / 2, 0); fr.add(v); });
    [[2.45], [1.80], [1.15], [0.50]].forEach(function (a) { fr.add(box(M.frW - 2 * M.prof, M.prof, M.frD, matAlu, 0, a[0], 0)); });
    add(1, fr, { y: 3.2 });

    /* 3) revestimento ACM RAL 9006 */
    var clad = box(M.baseW, M.H, M.baseD, matRAL, bx, M.H / 2, 0);
    add(2, clad, { x: bx - 1.4, op: 0 });

    /* 4) parafusos de fixação */
    var screwYs = [M.boxY0 + M.boxH - 0.125, M.boxY0 + M.boxH - 0.625, M.boxY0 + M.boxH - 1.125, M.boxY0 + 0.125 + 0.5 - 0.5];
    screwYs = [2.225, 1.725, 1.225, 0.725];
    var screwXs = [-M.boxW / 2 + 0.05, bx + M.baseW / 2 - 0.05];
    [-1, 1].forEach(function (side) {
      screwYs.forEach(function (y) { screwXs.forEach(function (x) {
        var g = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 12), matScrew); g.rotation.x = Math.PI / 2;
        g.position.set(x, y, side * (M.baseD / 2 + 0.015)); g.castShadow = true;
        add(3, g, { z: side * 0.35, op: 0 });
      }); });
    });

    /* 5) caixas Pantone 412C (frente e verso) */
    var boxes = [];
    [-1, 1].forEach(function (side) {
      var b = box(M.boxW, M.boxH, M.boxD, mat412, 0, M.boxY0 + M.boxH / 2, side * (M.baseD / 2 + M.boxD / 2));
      boxes.push(add(4, b, { z: side * 1.1, y: M.boxY0 + M.boxH / 2 + 0.035, op: 0 }));
    });

    /* 6) banners impressos nas caixas */
    var bannerCanvas = document.createElement('canvas'); bannerCanvas.width = 600; bannerCanvas.height = 1400;
    var bannerTex = new THREE.CanvasTexture(bannerCanvas); bannerTex.encoding = THREE.sRGBEncoding; bannerTex.anisotropy = 8;
    var matBanner = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.42, metalness: 0, transparent: true, envMapIntensity: 0.5 });
    var banners = [];
    [-1, 1].forEach(function (side) {
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(M.boxW - 0.02, M.boxH - 0.02), matBanner);
      pl.position.set(0, M.boxY0 + M.boxH / 2, side * (M.baseD / 2 + M.boxD + 0.0015)); if (side < 0) pl.rotation.y = Math.PI;
      pl.receiveShadow = true; banners.push(add(5, pl, { z: side * 0.7, op: 0 }));
    });

    /* cotas */
    var dims = new THREE.Group(); scene.add(dims);
    var lineMat = new THREE.LineBasicMaterial({ color: '#0e5ca3' });
    function label(txt) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 80; var g = c.getContext('2d');
      g.fillStyle = 'rgba(14,92,163,.95)'; var w = 230; g.beginPath(); g.moveTo(25, 10); g.arcTo(25 + w, 10, 25 + w, 70, 30); g.arcTo(25 + w, 70, 25, 70, 30); g.arcTo(25, 70, 25, 10, 30); g.arcTo(25, 10, 25 + w, 10, 30); g.fill();
      g.fillStyle = '#fff'; g.font = '700 38px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 140, 41);
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(0.42, 0.13, 1); s.renderOrder = 10; return s;
    }
    function dim(a, b, txt, off) {
      var g = new THREE.BufferGeometry().setFromPoints([a, b]); var l = new THREE.Line(g, lineMat); dims.add(l);
      [a, b].forEach(function (p) { var tk = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: '#0e5ca3' })); tk.position.copy(p); dims.add(tk); });
      var s = label(txt); s.position.copy(a).add(b).multiplyScalar(0.5).add(off || new THREE.Vector3()); dims.add(s);
    }
    var zf = M.baseD / 2 + M.boxD + 0.06, V = THREE.Vector3;
    dim(new V(M.boxW / 2 + 0.12, 0, zf), new V(M.boxW / 2 + 0.12, M.H, zf), '2500 mm', new V(0.22, 0, 0));
    dim(new V(-M.boxW / 2, M.H + 0.1, zf), new V(M.boxW / 2, M.H + 0.1, zf), '750 mm', new V(0, 0.1, 0));
    dim(new V(-M.boxW / 2 - 0.1, M.boxY0, zf), new V(-M.boxW / 2 - 0.1, M.boxY0 + M.boxH, zf), '1750 mm', new V(-0.24, 0, 0));
    dim(new V(-M.boxW / 2 - 0.1, 0, zf), new V(-M.boxW / 2 - 0.1, M.boxY0, zf), '600 mm', new V(-0.24, 0, 0));
    dim(new V(M.boxW / 2 + 0.05, M.H + 0.04, 0.06 + M.boxD), new V(M.boxW / 2 + 0.05, M.H + 0.04, -0.06 - M.boxD), '280 mm', new V(0.34, 0.22, 0));
    dims.visible = false;

    /* estado da animação */
    var shown = 6, anim = null, xray = false;
    function setPart(o, k) {
      var f = o.userData.from, to = o.userData.to, e = 1 - Math.pow(1 - k, 3);
      o.position.set(f.x != null ? f.x + (to.x - f.x) * e : to.x, f.y != null ? f.y + (to.y - f.y) * e : to.y, f.z != null ? f.z + (to.z - f.z) * e : to.z);
      if (f.y != null && f.z != null && o.userData.to) { /* caixas: primeiro entram, depois descem no encaixe tipo pêra */
        var kz = Math.min(1, k / 0.75), ky = Math.max(0, (k - 0.75) / 0.25), ez = 1 - Math.pow(1 - kz, 3);
        o.position.set(to.x, f.y + (to.y - f.y) * ky, f.z + (to.z - f.z) * ez);
      }
      o.visible = k > 0;
      o.traverse(function (m) { if (m.material && m.material.transparent && f.op != null) { m.userData.op = Math.min(1, f.op + (1 - f.op) * Math.min(1, k * 2.2)); } });
    }
    function opacityPass() {
      var cladOp = xray ? 0.16 : 1;
      matRAL.opacity = (clad.userData.op != null ? clad.userData.op : 1) * cladOp; matRAL.depthWrite = matRAL.opacity > 0.95;
      var bo = boxes[0].userData.op != null ? boxes[0].userData.op : 1; mat412.opacity = bo * (xray ? 0.22 : 1); mat412.depthWrite = mat412.opacity > 0.95;
      var bn = banners[0].userData.op != null ? banners[0].userData.op : 1; matBanner.opacity = bn * (xray ? 0.22 : 1); matBanner.depthWrite = matBanner.opacity > 0.95;
      floorMat.opacity = (shown <= 1 || xray) ? 0.28 : 1; floorMat.depthWrite = floorMat.opacity > 0.95;
    }
    function applyStatic() {
      parts.forEach(function (list, i) { list.forEach(function (o) { setPart(o, i < shown ? 1 : 0); }); });
      opacityPass();
    }
    function goStep(n, animate) {
      n = Math.max(0, Math.min(6, n));
      if (animate && n > shown - 1 && n >= 1) { shown = n; parts.forEach(function (list, i) { list.forEach(function (o) { setPart(o, i < n - 1 ? 1 : 0); }); }); anim = { step: n - 1, t0: performance.now(), dur: n - 1 === 4 ? 1700 : 1200 }; }
      else { shown = n; anim = null; applyStatic(); }
      if (ui && ui.onStep) ui.onStep(shown);
    }
    var auto = null;
    function playAll() {
      clearTimeout(auto); shown = 0; applyStatic(); if (ui && ui.onStep) ui.onStep(0);
      var i = 0;
      (function next() { i++; if (i > 6) { if (ui && ui.onEnd) ui.onEnd(); return; } goStep(i, true); auto = setTimeout(next, (i === 5 ? 1700 : 1200) + 450); })();
    }

    function resize() { var w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 50 : 36; camera.updateProjectionMatrix(); }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(container); else window.addEventListener('resize', resize);
    var visible = true, idle = true, t0 = performance.now(), camGoal = null;
    controls.addEventListener('start', function () { idle = false; camGoal = null; container.classList.add('touched'); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) loop(); }, { threshold: 0.01 }).observe(container);
    var raf;
    function loop() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function frame(t) {
        if (!visible) return;
        if (anim) {
          var k = Math.min(1, (t - anim.t0) / anim.dur);
          parts[anim.step].forEach(function (o, j) { var kk = Math.max(0, Math.min(1, (k * 1.25) - j * (0.25 / Math.max(1, parts[anim.step].length)))); setPart(o, kk); });
          opacityPass(); if (k >= 1) { parts[anim.step].forEach(function (o) { setPart(o, 1); }); opacityPass(); anim = null; }
        }
        if (idle) { var e = (t - t0) / 1000, r = 5.9; camera.position.set(Math.sin(e * 0.18 + 0.6) * r, 1.55 + Math.sin(e * 0.12) * 0.25, Math.cos(e * 0.18 + 0.6) * r); }
        if (camGoal) { camera.position.lerp(camGoal, 0.08); if (camera.position.distanceTo(camGoal) < 0.01) camGoal = null; }
        controls.update(); renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      });
    }
    drawBanner(bannerCanvas, { kind: 'sinalizacao' }); bannerTex.needsUpdate = true;
    resize(); applyStatic(); loop();
    return {
      play: playAll, step: function (n) { clearTimeout(auto); goStep(n, true); },
      xray: function (on) { xray = on; opacityPass(); },
      dims: function (on) { dims.visible = on; },
      banner: function (o, look) { drawBanner(bannerCanvas, o || {}); bannerTex.needsUpdate = true; if (look) { idle = false; camGoal = new THREE.Vector3(Math.sin(0.32) * 4.9, 1.45, Math.cos(0.32) * 4.9); } },
      steps: STEPS
    };
  }

  window.PortoTotem = {
    steps: STEPS,
    mount: function (el, ui) { if (!webgl()) return Promise.reject(new Error('sem WebGL')); return loadAll().then(function () { return create(el, ui); }); }
  };
})();
