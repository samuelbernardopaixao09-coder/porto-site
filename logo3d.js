/* Porto Comunicação — transforma a imagem de um logo em contornos para o letreiro 3D (tudo no aparelho do cliente) */
(function () {
  'use strict';
  function erro(c, m) { var e = new Error(m); e.codigo = c; return e; }
  function carrega(file) {
    return new Promise(function (sim, nao) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); sim(im); };
      im.onerror = function () { URL.revokeObjectURL(u); nao(erro('formato', 'Não consegui abrir essa imagem. Use PNG ou JPG.')); };
      im.src = u;
    });
  }
  /* quanto cada ponto difere do fundo (0..255) e qual é a cor do fundo */
  function fundo(px, w, h) {
    var n = w * h, i, transp = 0;
    for (i = 0; i < n; i++) if (px[i * 4 + 3] < 40) transp++;
    if (transp > n * 0.02) return null;
    var bd = [], x, y;
    for (x = 0; x < w; x += 2) bd.push(x, (h - 1) * w + x);
    for (y = 0; y < h; y += 2) bd.push(y * w, y * w + w - 1);
    var med = [0, 1, 2].map(function (c) { var v = bd.map(function (p) { return px[p * 4 + c]; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1]; });
    var fora = bd.filter(function (p) { return Math.hypot(px[p * 4] - med[0], px[p * 4 + 1] - med[1], px[p * 4 + 2] - med[2]) > 45; }).length / bd.length;
    if (fora > 0.3) throw erro('foto', 'Essa imagem parece uma foto. Use o logo em fundo liso ou PNG transparente.');
    return med;
  }
  function difere(px, n, bg) {
    var D = new Float32Array(n), i, p;
    for (i = 0; i < n; i++) { p = i * 4; D[i] = bg ? Math.min(255, Math.hypot(px[p] - bg[0], px[p + 1] - bg[1], px[p + 2] - bg[2])) : px[p + 3]; }
    return D;
  }
  function borra(f, w, h, sig) {
    var r = Math.max(1, Math.ceil(sig * 2.5)), k = [], t = 0, i, x, y, j;
    for (i = -r; i <= r; i++) { var v = Math.exp(-i * i / (2 * sig * sig)); k.push(v); t += v; }
    var a = new Float32Array(f.length), b = new Float32Array(f.length);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s = 0; for (j = -r; j <= r; j++) s += f[y * w + Math.max(0, Math.min(w - 1, x + j))] * k[j + r]; a[y * w + x] = s / t; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s2 = 0; for (j = -r; j <= r; j++) s2 += a[Math.max(0, Math.min(h - 1, y + j)) * w + x] * k[j + r]; b[y * w + x] = s2 / t; }
    return b;
  }
  /* maior (ou menor) valor em volta de cada ponto */
  function extremo(f, w, h, r, menor) {
    r = Math.max(1, Math.round(r)); var sg = menor ? -1 : 1, a = new Float32Array(f.length), b = new Float32Array(f.length), x, y;
    function linha(src, dst, ini, passo, n) { /* janela deslizante */
      var q = new Int32Array(n), hd = 0, tl = 0;
      for (var i = 0; i < n + r; i++) {
        if (i < n) { var v = src[ini + i * passo] * sg; while (tl > hd && src[ini + q[tl - 1] * passo] * sg <= v) tl--; q[tl++] = i; }
        var c = i - r; if (c >= 0) { while (q[hd] < c - r) hd++; dst[ini + c * passo] = src[ini + q[hd] * passo]; }
      }
    }
    for (y = 0; y < h; y++) linha(f, a, y * w, 1, w);
    for (x = 0; x < w; x++) linha(a, b, x, w, h);
    return b;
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

  var RUIDO = 20; /* diferença mínima para contar como traço */
  function processa(im) {
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k0 = Math.min(1, 1800 / Math.max(iw, ih)), w0 = Math.round(iw * k0), h0 = Math.round(ih * k0), i, x, y;
    if (Math.max(w0, h0) < 60) throw erro('pequena', 'A imagem é muito pequena. Use uma maior.');
    function pinta(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; fn(g); return { c: c, px: g.getImageData(0, 0, w, h).data }; }
    /* 1. acha onde o logo está e corta a sobra */
    var base = pinta(w0, h0, function (g) { g.drawImage(im, 0, 0, w0, h0); }), bg = fundo(base.px, w0, h0), D0 = difere(base.px, w0 * h0, bg);
    var bx0 = w0, by0 = h0, bx1 = -1, by1 = -1, D0b = borra(D0, w0, h0, 0.6);
    for (y = 0; y < h0; y++) for (x = 0; x < w0; x++) if (D0b[y * w0 + x] > RUIDO) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (bx1 < bx0) throw erro('vazio', 'Não encontrei um logo nessa imagem. Use um fundo liso, com bom contraste.');
    var mg = 5; bx0 = Math.max(0, bx0 - mg); by0 = Math.max(0, by0 - mg); bx1 = Math.min(w0, bx1 + mg + 1); by1 = Math.min(h0, by1 + mg + 1);
    var lw = bx1 - bx0, lh = by1 - by0, S = Math.min(6, Math.max(1, (matchMedia('(max-width:700px)').matches ? 1150 : 1500) / Math.max(lw, lh)));
    /* 2. amplia só o logo */
    var w = Math.round(lw * S), h = Math.round(lh * S), n = w * h;
    var px = pinta(w, h, function (g) { g.drawImage(base.c, bx0, by0, lw, lh, 0, 0, w, h); }).px;
    /* 3. compara cada ponto com o traço mais forte perto dele: pega traço fino e claro sem engordar o grosso */
    var D = borra(difere(px, n, bg), w, h, Math.max(0.7, 0.42 * S)), M = extremo(D, w, h, 2.4 * S), f = new Float32Array(n);
    M = borra(M, w, h, S);
    for (i = 0; i < n; i++) f[i] = M[i] < RUIDO ? 0 : D[i] / Math.max(M[i], RUIDO * 1.6);
    var cs = contornos(f, w, h).map(function (p) { return { p: p, a: area(p) }; }).filter(function (c) { return Math.abs(c.a) > 1.6 * S * S; });
    if (cs.length > 700) throw erro('foto', 'Essa imagem tem detalhes demais para um letreiro. Use o logo em fundo liso.');
    cs.sort(function (a, b) { return Math.abs(b.a) - Math.abs(a.a); });
    cs.forEach(function (c) { c.p = simplifica(c.p, 0.32); });
    cs = cs.filter(function (c) { return c.p.length > 2; });
    if (!cs.length) throw erro('vazio', 'Não encontrei um logo nessa imagem. Use um fundo liso, com bom contraste.');
    /* contorno x furo: pela quantidade de contornos em volta */
    cs.forEach(function (c, i) { var pais = []; for (var j = 0; j < i; j++) if (dentro(c.p[0], cs[j].p)) pais.push(cs[j]); c.prof = pais.length; c.pai = pais.length ? pais.reduce(function (a, b) { return b.prof > a.prof ? b : a; }) : null; });
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, per = 0, ar = 0;
    cs.forEach(function (c) { ar += (c.prof % 2 ? -1 : 1) * Math.abs(c.a); c.p.forEach(function (q, i) { var o = c.p[(i + 1) % c.p.length]; per += Math.hypot(o[0] - q[0], o[1] - q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
    var U = Math.max(y1 - y0, (x1 - x0) / 12);
    function norm(p) { return p.map(function (q) { return [(q[0] - x0) / U, (y1 - q[1]) / U]; }); }
    var formas = cs.filter(function (c) { return c.prof % 2 === 0; }).map(function (c) { return { p: norm(c.p), furos: cs.filter(function (d) { return d.pai === c && d.prof % 2 === 1; }).map(function (d) { return norm(d.p); }) }; });

    /* 4. cor: usa o miolo do traço e, no traço fino, tira a mistura com o fundo */
    var miolo = extremo(f, w, h, 1.1 * S, true), grosso = extremo(miolo, w, h, 3 * S), forte = [];
    for (i = 0; i < n; i += 7) if (f[i] > 0.9) forte.push(M[i]);
    forte.sort(function (a, b) { return a - b; }); var ref = forte.length ? forte[Math.floor(forte.length * 0.92)] : 255;
    var tx = document.createElement('canvas'); tx.width = w; tx.height = h; var tg = tx.getContext('2d'), o = tg.createImageData(w, h), d = o.data, bom = new Uint8Array(n), fila = new Int32Array(n), fim = 0, so = [0, 0, 0], q = 0, p, c, a4;
    for (i = 0; i < n; i++) {
      d[i * 4 + 3] = 255; if (f[i] < (grosso[i] > 0.5 ? 0.93 : 0.9)) continue;
      var g = bg && grosso[i] < 0.5 ? Math.max(1, Math.min(1.7, ref / Math.max(D[i], 1))) : 1; a4 = px[i * 4 + 3] / 255; if (!bg && a4 < 0.5) continue;
      for (c = 0; c < 3; c++) { var v = bg ? bg[c] + (px[i * 4 + c] - bg[c]) * g : px[i * 4 + c]; v = Math.max(0, Math.min(255, v)); d[i * 4 + c] = v; so[c] += v; }
      q++; bom[i] = 1; fila[fim++] = i;
    }
    /* traço fino: junta a cor dos vizinhos para o tom ficar uniforme (mantém o degradê do logo) */
    if (bg) {
      var RB = Math.max(2, Math.round(3.5 * S)), peso = new Float32Array(n), can = [0, 1, 2].map(function () { return new Float32Array(n); });
      for (i = 0; i < n; i++) if (bom[i] && grosso[i] < 0.5) { peso[i] = 1; for (c = 0; c < 3; c++) can[c][i] = d[i * 4 + c]; }
      var pb = borra(peso, w, h, RB / 2), cb = can.map(function (v) { return borra(v, w, h, RB / 2); });
      for (i = 0; i < n; i++) if (peso[i] && pb[i] > 0) for (c = 0; c < 3; c++) d[i * 4 + c] = cb[c][i] / pb[i];
    }
    for (var z = 0; z < fim; z++) { p = fila[z]; x = p % w; var vz = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < n - w ? p + w : -1]; for (c = 0; c < 4; c++) { var t = vz[c]; if (t >= 0 && !bom[t]) { bom[t] = 1; d[t * 4] = d[p * 4]; d[t * 4 + 1] = d[p * 4 + 1]; d[t * 4 + 2] = d[p * 4 + 2]; fila[fim++] = t; } } }
    tg.putImageData(o, 0, 0);
    function hex(v) { return '#' + v.map(function (z) { return ('0' + Math.round(Math.max(0, Math.min(255, z))).toString(16)).slice(-2); }).join(''); }
    return { formas: formas, tex: tx, cor: hex(so.map(function (v) { return v / Math.max(1, q); })), fundo: bg ? hex(bg) : '#ffffff',
      traco: 2 * ar / Math.max(per, 1) / U, larg: (x1 - x0) / U, alt: (y1 - y0) / U, pecas: formas.length, pequena: Math.max(lw, lh) < 450,
      /* posição da textura: u = (x + ox) * rx ; v = (y + oy) * ry */
      uv: { rx: U / w, ry: U / h, ox: x0 / U, oy: (h - y1) / U } };
  }
  window.PortoLogo = { ler: function (file) {
    if (!file || !/^image\//.test(file.type)) return Promise.reject(erro('formato', 'Escolha uma imagem, em PNG ou JPG.'));
    if (file.size > 20 * 1024 * 1024) return Promise.reject(erro('grande', 'A imagem passa de 20 MB. Use uma menor.'));
    return carrega(file).then(processa);
  } };
})();
