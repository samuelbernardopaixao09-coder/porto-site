/* Porto Comunicação — transforma a imagem de um logo em contornos para o letreiro 3D (tudo no aparelho do cliente) */
(function () {
  'use strict';
  var LADO = 720;
  function erro(c, m) { var e = new Error(m); e.codigo = c; return e; }
  function carrega(file) {
    return new Promise(function (sim, nao) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); sim(im); };
      im.onerror = function () { URL.revokeObjectURL(u); nao(erro('formato', 'Não consegui abrir essa imagem. Use PNG ou JPG.')); };
      im.src = u;
    });
  }
  /* campo 0..1: quanto cada ponto pertence ao logo (e não ao fundo) */
  function campo(px, w, h) {
    var n = w * h, f = new Float32Array(n), i, transp = 0;
    for (i = 0; i < n; i++) if (px[i * 4 + 3] < 40) transp++;
    if (transp > n * 0.02) { for (i = 0; i < n; i++) f[i] = px[i * 4 + 3] / 255; return f; }
    var bd = [], x, y;
    for (x = 0; x < w; x += 2) { bd.push(x, (h - 1) * w + x); }
    for (y = 0; y < h; y += 2) { bd.push(y * w, y * w + w - 1); }
    var med = [0, 1, 2].map(function (c) { var v = bd.map(function (p) { return px[p * 4 + c]; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1]; });
    function dist(p) { var r = px[p] - med[0], g = px[p + 1] - med[1], b = px[p + 2] - med[2]; return Math.sqrt(r * r + g * g + b * b); }
    var fora = bd.filter(function (p) { return dist(p * 4) > 45; }).length / bd.length;
    if (fora > 0.3) throw erro('foto', 'Essa imagem parece uma foto. Use o logo em fundo liso ou PNG transparente.');
    /* limiar automático (Otsu) na distância até a cor do fundo */
    var hist = new Float64Array(256), D = new Float32Array(n), tot = 0;
    for (i = 0; i < n; i++) { D[i] = Math.min(255, dist(i * 4)); hist[D[i] | 0]++; tot += D[i] | 0; }
    var sb = 0, wb = 0, best = 0, th = 40;
    for (i = 0; i < 256; i++) { wb += hist[i]; if (!wb) continue; var wf = n - wb; if (!wf) break; sb += i * hist[i]; var d = sb / wb - (tot - sb) / wf, v = wb * wf * d * d; if (v > best) { best = v; th = i; } }
    th = Math.max(22, Math.min(70, th));
    for (i = 0; i < n; i++) f[i] = Math.max(0, Math.min(1, D[i] / (2 * th)));
    return f;
  }
  function suaviza(f, w, h) {
    var o = new Float32Array(f.length), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var s = 0, k = 0; for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) { var X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; var p = (i ? 1 : 2) * (j ? 1 : 2); s += f[Y * w + X] * p; k += p; }
      o[y * w + x] = s / k;
    }
    return o;
  }
  /* contornos por marching squares com posição interpolada (borda lisa, sem degraus) */
  function contornos(f, w, h) {
    var W = w + 2, H = h + 2, g = new Float32Array(W * H), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) g[(y + 1) * W + x + 1] = f[y * w + x];
    var seg = new Map(), IS = 0.5;
    function pt(e) { var a = e >> 1, v = e & 1, ax = a % W, ay = (a / W) | 0, b = v ? a + W : a + 1, t = (IS - g[a]) / (g[b] - g[a]); return v ? [ax - 1, ay - 1 + t] : [ax - 1 + t, ay - 1]; }
    function add(a, b) { var l = seg.get(a); if (l) l.push(b); else seg.set(a, [b]); }
    for (y = 0; y < H - 1; y++) for (x = 0; x < W - 1; x++) {
      var p = y * W + x, a = g[p] > IS, b = g[p + 1] > IS, c = g[p + W + 1] > IS, d = g[p + W] > IS, k = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
      if (k === 0 || k === 15) continue;
      var T = p * 2, L = p * 2 + 1, R = (p + 1) * 2 + 1, B = (p + W) * 2;
      switch (k) { /* sempre com o logo à esquerda */
        case 1: add(B, L); break; case 2: add(R, B); break; case 3: add(R, L); break; case 4: add(T, R); break;
        case 5: add(T, L); add(B, R); break; case 6: add(T, B); break; case 7: add(T, L); break; case 8: add(L, T); break;
        case 9: add(B, T); break; case 10: add(L, B); add(R, T); break; case 11: add(R, T); break; case 12: add(L, R); break;
        case 13: add(B, R); break; case 14: add(L, B); break;
      }
    }
    var out = [];
    while (seg.size) {
      var ini = seg.keys().next().value, cur = ini, poly = [];
      while (true) { var nx = seg.get(cur); if (!nx) break; poly.push(pt(cur)); var nn = nx.pop(); if (!nx.length) seg.delete(cur); cur = nn; if (cur === ini) break; }
      if (poly.length > 5) out.push(poly);
    }
    return out;
  }
  function area(p) { var a = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; }
  function rdp(p, tol) {
    var keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
    while (st.length) {
      var s = st.pop(), a = p[s[0]], b = p[s[1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), m = 0, mi = -1;
      for (var i = s[0] + 1; i < s[1]; i++) { var d = L ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / L : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > m) { m = d; mi = i; } }
      if (m > tol) { keep[mi] = 1; st.push([s[0], mi], [mi, s[1]]); }
    }
    return p.filter(function (_, i) { return keep[i]; });
  }
  function simplifica(p, tol) { var m = p.length >> 1; return rdp(p.slice(0, m + 1), tol).slice(0, -1).concat(rdp(p.slice(m).concat([p[0]]), tol).slice(0, -1)); }
  function dentro(q, p) { var c = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if (((p[i][1] > q[1]) !== (p[j][1] > q[1])) && (q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) c = !c; return c; }

  function processa(im) {
    var k = Math.min(1, LADO / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)), k2 = k;
    var w = Math.round((im.naturalWidth || im.width) * k2), h = Math.round((im.naturalHeight || im.height) * k2);
    if (Math.max(w, h) < 60) throw erro('pequena', 'A imagem é muito pequena. Use uma maior.');
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
    var id = g.getImageData(0, 0, w, h), px = id.data, f0 = campo(px, w, h), f = suaviza(f0, w, h), n = w * h, i;
    var min = Math.max(10, n * 0.00004), cs = contornos(f, w, h).map(function (p) { return { p: p, a: area(p) }; }).filter(function (c) { return Math.abs(c.a) > min; });
    cs.sort(function (a, b) { return Math.abs(b.a) - Math.abs(a.a); });
    if (!cs.length) throw erro('vazio', 'Não encontrei um logo nessa imagem. Use um fundo liso, com bom contraste.');
    if (cs.length > 400) throw erro('foto', 'Essa imagem tem detalhes demais para um letreiro. Use o logo em fundo liso.');
    cs.forEach(function (c) { c.p = simplifica(c.p, 0.45); });
    cs = cs.filter(function (c) { return c.p.length > 2; });
    /* contorno x furo: pela quantidade de contornos em volta */
    cs.forEach(function (c, i) { var pais = []; for (var j = 0; j < i; j++) if (dentro(c.p[0], cs[j].p)) pais.push(cs[j]); c.prof = pais.length; c.pai = pais.length ? pais.reduce(function (a, b) { return b.prof > a.prof ? b : a; }) : null; });
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    cs.forEach(function (c) { c.p.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
    var U = Math.max(y1 - y0, (x1 - x0) / 12);
    function norm(p) { return p.map(function (q) { return [(q[0] - x0) / U, (y1 - q[1]) / U]; }); }
    var formas = cs.filter(function (c) { return c.prof % 2 === 0; }).map(function (c) { return { p: norm(c.p), furos: cs.filter(function (d) { return d.pai === c && d.prof % 2 === 1; }).map(function (d) { return norm(d.p); }), fora: c.prof === 0 }; });
    /* cor média do logo (para o brilho) e textura com a borda sem resto do fundo */
    var s = [0, 0, 0], q = 0; for (i = 0; i < n; i++) if (f0[i] > 0.95) { s[0] += px[i * 4]; s[1] += px[i * 4 + 1]; s[2] += px[i * 4 + 2]; q++; }
    function textura(cheia) {
      var c2 = document.createElement('canvas'); c2.width = w; c2.height = h; var g2 = c2.getContext('2d'), o = g2.createImageData(w, h), d = o.data, bom = new Uint8Array(n), fila = [], fora = null, i, p;
      if (cheia) { /* placa: o miolo claro continua; só o lado de fora é preenchido */
        fora = new Uint8Array(n); var st = []; for (i = 0; i < w; i++) st.push(i, (h - 1) * w + i); for (i = 0; i < h; i++) st.push(i * w, i * w + w - 1);
        while (st.length) { p = st.pop(); if (fora[p] || f0[p] > 0.5) continue; fora[p] = 1; var X = p % w; if (X) st.push(p - 1); if (X < w - 1) st.push(p + 1); if (p >= w) st.push(p - w); if (p < n - w) st.push(p + w); }
      }
      for (i = 0; i < n; i++) { var dentroOk = f0[i] > 0.95 || (cheia && !fora[i] && f0[i] < 0.05); if (dentroOk) { bom[i] = 1; fila.push(i); var al = px[i * 4 + 3] / 255; for (p = 0; p < 3; p++) d[i * 4 + p] = Math.round(px[i * 4 + p] * al + 255 * (1 - al)); } d[i * 4 + 3] = 255; }
      for (var z = 0; z < fila.length; z++) { p = fila[z]; var x = p % w; [[x > 0, p - 1], [x < w - 1, p + 1], [p >= w, p - w], [p < n - w, p + w]].forEach(function (v) { if (v[0] && !bom[v[1]]) { bom[v[1]] = 1; d[v[1] * 4] = d[p * 4]; d[v[1] * 4 + 1] = d[p * 4 + 1]; d[v[1] * 4 + 2] = d[p * 4 + 2]; fila.push(v[1]); } }); }
      g2.putImageData(o, 0, 0); return c2;
    }
    return { formas: formas, tex: { recorte: textura(false), placa: textura(true) }, cor: '#' + s.map(function (v) { return ('0' + Math.round(v / Math.max(1, q)).toString(16)).slice(-2); }).join(''), temFuro: formas.some(function (f) { return f.furos.length; }),
      /* posição da textura: u = (x + ox) * rx ; v = (y + oy) * ry */
      uv: { rx: U / w, ry: U / h, ox: x0 / U, oy: (h - y1) / U }, pecas: formas.length };
  }
  window.PortoLogo = { ler: function (file) {
    if (!file || !/^image\//.test(file.type)) return Promise.reject(erro('formato', 'Escolha uma imagem, em PNG ou JPG.'));
    if (file.size > 20 * 1024 * 1024) return Promise.reject(erro('grande', 'A imagem passa de 20 MB. Use uma menor.'));
    return carrega(file).then(processa);
  } };
})();
