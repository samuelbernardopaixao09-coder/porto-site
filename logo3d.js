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
  /* ---------- FOTO: endireita pelos 4 cantos, tira luz desigual e sombra, e deixa o fundo liso ---------- */
  function resolve(A, b) { var n = b.length, i, j, k; for (i = 0; i < n; i++) { var m = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; var t = A[i]; A[i] = A[m]; A[m] = t; t = b[i]; b[i] = b[m]; b[m] = t; if (Math.abs(A[i][i]) < 1e-12) A[i][i] = 1e-12; for (j = i + 1; j < n; j++) { var f = A[j][i] / A[i][i]; for (k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } } for (i = n - 1; i >= 0; i--) { for (j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; } return b; }
  /* cantos: [sup.esq, sup.dir, inf.dir, inf.esq] de 0 a 1 ; detalhe: 0 (menos) a 100 (mais) */
  function limpaFoto(im, cantos, detalhe, toques) {
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min(1, 2600 / Math.max(iw, ih)), sw = Math.round(iw * k), sh = Math.round(ih * k), i, j, c, x, y, p;
    var sc = document.createElement('canvas'); sc.width = sw; sc.height = sh; var sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(im, 0, 0, sw, sh); var sp = sg.getImageData(0, 0, sw, sh).data;
    var Q = cantos.map(function (q) { return [q[0] * (sw - 1), q[1] * (sh - 1)]; }), L = function (a, b) { return Math.hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]); };
    var w = Math.max(L(0, 1), L(3, 2)), h = Math.max(L(0, 3), L(1, 2)); if (w < 40 || h < 20) throw erro('pequena', 'O recorte ficou muito pequeno. Marque uma área maior.');
    var e = Math.min(1, 1300 / Math.max(w, h)); w = Math.round(w * e); h = Math.round(h * e); var n = w * h;
    var A = [], b = [], U = [[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]];
    for (i = 0; i < 4; i++) { var u = U[i][0], v = U[i][1], X = Q[i][0], Y = Q[i][1]; A.push([u, v, 1, 0, 0, 0, -u * X, -v * X]); b.push(X); A.push([0, 0, 0, u, v, 1, -u * Y, -v * Y]); b.push(Y); }
    var H = resolve(A, b), C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var z = H[6] * x + H[7] * y + 1, fx = Math.max(0, Math.min(sw - 1.001, (H[0] * x + H[1] * y + H[2]) / z)), fy = Math.max(0, Math.min(sh - 1.001, (H[3] * x + H[4] * y + H[5]) / z)), x0 = fx | 0, y0 = fy | 0, a1 = fx - x0, b1 = fy - y0, o = (y0 * sw + x0) * 4;
      for (c = 0; c < 3; c++) C[c][y * w + x] = (sp[o + c] * (1 - a1) + sp[o + 4 + c] * a1) * (1 - b1) + (sp[o + sw * 4 + c] * (1 - a1) + sp[o + sw * 4 + 4 + c] * a1) * b1;
    }
    C = C.map(function (v) { return borra(v, w, h, 0.8); });
    /* superfície do fundo: começa pela borda do recorte e vai incluindo o que combina com ela */
    function base(x, y) { var X = 2 * x / w - 1, Y = 2 * y / h - 1; return [1, X, Y, X * X, X * Y, Y * Y]; }
    var passo = Math.max(1, Math.round(Math.sqrt(n / 14000))), am = []; for (y = 0; y < h; y += passo) for (x = 0; x < w; x += passo) am.push([y * w + x, base(x, y), Math.min(x, w - 1 - x) < w * 0.05 || Math.min(y, h - 1 - y) < h * 0.07]);
    var co = null;
    function valor(cf, B) { var s = 0; for (var q = 0; q < 6; q++) s += cf[q] * B[q]; return s; }
    function ajusta(sel) { return [0, 1, 2].map(function (c) { var M = [], t = [0, 0, 0, 0, 0, 0]; for (var q = 0; q < 6; q++) M.push([0, 0, 0, 0, 0, 0]); sel.forEach(function (a) { for (var q = 0; q < 6; q++) { t[q] += a[1][q] * C[c][a[0]]; for (var z = 0; z < 6; z++) M[q][z] += a[1][q] * a[1][z]; } }); for (q = 0; q < 6; q++) M[q][q] += (q ? 0.02 : 1e-6) * sel.length; return resolve(M, t); }); }
    function res(a) { var s = 0; for (var c = 0; c < 3; c++) { var d = C[c][a[0]] - valor(co[c], a[1]); s += d * d; } return Math.sqrt(s); }
    var sel = am.filter(function (a) { return a[2]; }), med = [0, 1, 2].map(function (c) { var v = sel.map(function (a) { return C[c][a[0]]; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1]; });
    co = med.map(function (m) { return [m, 0, 0, 0, 0, 0]; });
    var lim = 70, sig = 10;
    for (i = 0; i < 6; i++) { var bons = (i < 2 ? sel : am).filter(function (a) { return res(a) < lim; }); if (bons.length < 40) break; co = ajusta(bons); var rs = bons.map(res).sort(function (a, b) { return a - b; }); sig = Math.max(3, rs[rs.length >> 1] * 1.2); lim = Math.max(16, Math.min(55, sig * 3.2)); }
    /* cores que a pessoa tocou no logo (média em volta do toque) */
    var tq = (toques || []).map(function (t) { var X = Math.round(t[0] * (sw - 1)), Y = Math.round(t[1] * (sh - 1)), R = Math.max(1, Math.round(Math.max(sw, sh) / 700)), s = [0, 0, 0], q = 0;
      var V = Math.max(2, Math.round(Math.max(sw, sh) * 0.008)), mel = 1e9, bx = X, by = Y;
      for (var yy = -V; yy <= V; yy++) for (var xx = -V; xx <= V; xx++) { var a0 = X + xx, b0 = Y + yy; if (a0 < 1 || b0 < 1 || a0 > sw - 2 || b0 > sh - 2) continue; var o0 = (b0 * sw + a0) * 4, vr = 0; for (var cc = 0; cc < 3; cc++) vr += Math.abs(sp[o0 + cc] - sp[o0 + 4 + cc]) + Math.abs(sp[o0 + cc] - sp[o0 - 4 + cc]) + Math.abs(sp[o0 + cc] - sp[o0 + sw * 4 + cc]) + Math.abs(sp[o0 + cc] - sp[o0 - sw * 4 + cc]); vr += 14 * Math.hypot(xx, yy) / V; if (vr < mel) { mel = vr; bx = a0; by = b0; } }
      X = bx; Y = by; for (var j = -R; j <= R; j++) for (var i = -R; i <= R; i++) { var a = X + i, b = Y + j; if (a < 0 || b < 0 || a >= sw || b >= sh) continue; for (var c = 0; c < 3; c++) s[c] += sp[(b * sw + a) * 4 + c]; q++; } return s.map(function (v) { return v / q; }); });
    var D = new Float32Array(n), m2 = [0, 0, 0], perto = tq.length ? new Float32Array(n) : null;
    for (c = 0; c < 3; c++) { m2[c] = Math.max(0, Math.min(255, co[c][0])); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { p = y * w + x; var B = base(x, y), s2 = 0; if (perto) { var mn = 1e9; for (j = 0; j < tq.length; j++) mn = Math.min(mn, Math.hypot(C[0][p] - tq[j][0], C[1][p] - tq[j][1], C[2][p] - tq[j][2])); perto[p] = mn; } for (c = 0; c < 3; c++) { var d = C[c][p] - valor(co[c], B); C[c][p] = d; s2 += d * d; } D[p] = Math.sqrt(s2); if (perto) D[p] = 255 * D[p] / Math.max(1, D[p] + 2.2 * perto[p]) * Math.min(1, D[p] / 14) * Math.max(0, Math.min(1, (125 - perto[p]) / 45)); }
    /* sombra: se há parte clara e parte bem escura, e a escura é só o fundo mais apagado, ela é sombra */
    if (!perto) {
      var cl = 0, es = 0, luz = m2[0] * 0.3 + m2[1] * 0.59 + m2[2] * 0.11, nu = function (p) { return C[0][p] * 0.3 + C[1][p] * 0.59 + C[2][p] * 0.11; }, corE = [0, 0, 0];
      for (i = 0; i < n; i += 3) if (D[i] > 40) { if (nu(i) > 0) cl++; else { es++; for (c = 0; c < 3; c++) corE[c] += m2[c] + C[c][i]; } }
      if (es && cl > (cl + es) * 0.2) {
        var me = corE.map(function (v) { return v / es; }), le = me[0] * 0.3 + me[1] * 0.59 + me[2] * 0.11, kf = le / Math.max(1, luz), tom = Math.hypot(me[0] - m2[0] * kf, me[1] - m2[1] * kf, me[2] - m2[2] * kf);
        if (le < 75 && tom < 28) for (i = 0; i < n; i++) if (nu(i) < 0) D[i] = 0;
      }
    }
    /* corte automático entre fundo e logo, ajustado pelo controle de detalhe */
    var hi = new Float64Array(256), tot = 0; for (i = 0; i < n; i++) { var q = Math.min(255, D[i] | 0); hi[q]++; tot += q; }
    var sb = 0, wb = 0, best = 0, ot = 40; for (i = 0; i < 256; i++) { wb += hi[i]; if (!wb) continue; if (wb >= n) break; sb += i * hi[i]; var df = sb / wb - (tot - sb) / (n - wb), va = wb * (n - wb) * df * df; if (va > best) { best = va; ot = i; } }
    var dt = (detalhe == null ? 50 : detalhe) / 100, th = perto ? 175 - 95 * dt : Math.max(sig * 1.6, 12, ot * (1.45 - 0.9 * dt)), Dm = borra(D, w, h, Math.max(0.8, Math.max(w, h) / 900));
    /* junta as partes, tira grãos e o que encosta na borda do recorte (sobra da foto) */
    var on = new Uint8Array(n), rot = new Int32Array(n), pil = new Int32Array(n), na = 0, guarda = [0], areas = [];
    for (i = 0; i < n; i++) on[i] = Dm[i] > th ? 1 : 0;
    for (i = 0; i < n; i++) if (on[i] && !rot[i]) {
      na++; var tp = 0, ar = 0, bor = false, soma = 0; pil[tp++] = i; rot[i] = na;
      while (tp) { p = pil[--tp]; ar++; soma += Dm[p]; x = p % w; y = (p / w) | 0; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) bor = true; var vz = [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y ? p - w : -1, y < h - 1 ? p + w : -1]; for (j = 0; j < 4; j++) if (vz[j] >= 0 && on[vz[j]] && !rot[vz[j]]) { rot[vz[j]] = na; pil[tp++] = vz[j]; } }
      areas.push([na, ar, bor, soma / ar]); guarda.push(0);
    }
    var maior = areas.reduce(function (a, b) { return b[2] ? a : Math.max(a, b[1]); }, 0), minA = Math.max(n * 0.00012, maior * 0.004 * (1.6 - 1.2 * dt), 12), dentro = 0;
    areas.sort(function (a, b) { return b[1] - a[1]; }).forEach(function (a) { if (!a[2] && a[1] >= minA && dentro < 260) { guarda[a[0]] = 1; dentro++; } });
    if (!dentro) throw erro('vazio', 'Não consegui separar o logo do fundo. Marque os cantos mais perto do logo, com um pouco de fundo em volta.');
    var out = document.createElement('canvas'); out.width = w; out.height = h; var og = out.getContext('2d'), od = og.createImageData(w, h), O = od.data, alfa = new Float32Array(n);
    for (i = 0; i < n; i++) alfa[i] = rot[i] && guarda[rot[i]] ? 1 : 0;
    alfa = borra(alfa, w, h, Math.max(0.9, Math.max(w, h) / 800));
    for (i = 0; i < n; i++) { for (c = 0; c < 3; c++) O[i * 4 + c] = Math.max(0, Math.min(255, m2[c] + C[c][i])); O[i * 4 + 3] = Math.round(255 * alfa[i]); }
    og.putImageData(od, 0, 0); out.corFundo = m2; return out;
  }
  function daFoto(im, cantos, detalhe, toques) { var c = limpaFoto(im, cantos, detalhe, toques), l = processa(c); l.fundo = '#' + c.corFundo.map(function (z) { return ('0' + Math.round(z).toString(16)).slice(-2); }).join(''); l.foto = true; return l; }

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
    /* cor de cada parte, para a lateral combinar */
    cs.filter(function (c) { return c.prof % 2 === 0; }).forEach(function (c, i) { var m = [0, 0, 0], pas = Math.max(1, Math.floor(c.p.length / 60)), t = 0; for (var j = 0; j < c.p.length; j += pas) { var a = (Math.max(0, Math.min(h - 1, Math.round(c.p[j][1]))) * w + Math.max(0, Math.min(w - 1, Math.round(c.p[j][0])))) * 4; for (var z = 0; z < 3; z++) m[z] += d[a + z]; t++; } formas[i].cor = m.map(function (v) { return v / t / 255; }); });
    function hex(v) { return '#' + v.map(function (z) { return ('0' + Math.round(Math.max(0, Math.min(255, z))).toString(16)).slice(-2); }).join(''); }
    return { formas: formas, tex: tx, cor: hex(so.map(function (v) { return v / Math.max(1, q); })), fundo: bg ? hex(bg) : '#ffffff',
      traco: 2 * ar / Math.max(per, 1) / U, larg: (x1 - x0) / U, alt: (y1 - y0) / U, pecas: formas.length, pequena: Math.max(lw, lh) < 450,
      /* posição da textura: u = (x + ox) * rx ; v = (y + oy) * ry */
      uv: { rx: U / w, ry: U / h, ox: x0 / U, oy: (h - y1) / U } };
  }
  window.PortoLogo = { abrir: carrega, foto: daFoto, ler: function (file) {
    if (!file || !/^image\//.test(file.type)) return Promise.reject(erro('formato', 'Escolha uma imagem, em PNG ou JPG.'));
    if (file.size > 20 * 1024 * 1024) return Promise.reject(erro('grande', 'A imagem passa de 20 MB. Use uma menor.'));
    return carrega(file).then(function (im) { try { return processa(im); } catch (e) { e.imagem = im; throw e; } });
  } };
})();
