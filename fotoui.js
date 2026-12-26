/* Porto Comunicação — tela para marcar o logo em uma foto */
(function () {
  'use strict';
  var dlg = null;
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  function monta() {
    dlg = el('<dialog class="ft" aria-labelledby="ftT"><div class="ft-c"><div class="ft-h"><h3 id="ftT">Marque o logo na foto</h3><button type="button" class="ft-x" aria-label="Fechar">✕</button></div>' +
      '<p class="ft-p"><b>1.</b> Arraste os 4 cantos até ficarem em volta do logo, com um pouco de fundo.<br><b>2.</b> Se pegar sombra ou reflexo, toque em cima da cor do logo.</p>' +
      '<div class="ft-g"><div class="ft-foto"><div class="ft-a"><img alt="Sua foto" draggable="false"><svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100"><path class="fora" fill-rule="evenodd"/><polygon class="lin"/></svg></div></div>' +
      '<div class="ft-l"><p class="ft-r">Como vai ficar</p><div class="ft-v"><canvas></canvas><span role="status"></span></div>' +
      '<label class="ft-s">Detalhe<input type="range" min="0" max="100" value="50" step="5"><span><i>menos</i><i>mais</i></span></label><button type="button" class="ft-lc" hidden>Limpar cores tocadas</button></div></div>' +
      '<div class="ft-b"><button type="button" class="btn btn-ghost-dark" data-n>Cancelar</button><button type="button" class="btn btn-primary" data-s disabled>Criar o 3D</button></div></div></dialog>');
    document.body.appendChild(dlg);
  }
  window.PortoFoto = { marcar: function (im) {
    return new Promise(function (fim) {
      if (!dlg) monta();
      var $ = function (s) { return dlg.querySelector(s); }, area = $('.ft-a'), img = $('img'), cv = $('canvas'), st = $('.ft-v span'), ok = $('[data-s]'), dt = $('.ft-s input'), lc = $('.ft-lc');
      var c = [[.14, .2], [.86, .2], [.86, .8], [.14, .8]], toques = [], res = null, tm = 0, vez = 0, pontas = [];
      var base = document.createElement('canvas'), k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); base.width = im.naturalWidth * k; base.height = im.naturalHeight * k; base.getContext('2d').drawImage(im, 0, 0, base.width, base.height);
      img.src = base.toDataURL('image/jpeg', .85); area.style.aspectRatio = base.width + '/' + base.height; area.style.setProperty('--r', base.width / base.height); dt.value = 50;
      [].forEach.call(area.querySelectorAll('button'), function (b) { b.remove(); });
      function pinta() {
        var p = c.map(function (q) { return (q[0] * 100).toFixed(2) + ',' + (q[1] * 100).toFixed(2); });
        $('.lin').setAttribute('points', p.join(' ')); $('.fora').setAttribute('d', 'M0,0H100V100H0Z M' + p.join('L') + 'Z');
        pontas.forEach(function (b, i) { b.style.left = c[i][0] * 100 + '%'; b.style.top = c[i][1] * 100 + '%'; });
        [].forEach.call(area.querySelectorAll('.ft-t'), function (b) { b.remove(); });
        toques.forEach(function (t, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'ft-t'; b.style.left = t[0] * 100 + '%'; b.style.top = t[1] * 100 + '%'; b.setAttribute('aria-label', 'Tirar esta cor'); b.onclick = function (e) { e.stopPropagation(); toques.splice(i, 1); pinta(); calc(); }; area.appendChild(b); });
        lc.hidden = !toques.length;
      }
      function convexo() { var s = 0; for (var i = 0; i < 4; i++) { var a = c[i], b = c[(i + 1) % 4], d = c[(i + 2) % 4], z = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]); if (z <= 0.0004) return false; } return true; }
      function calc() {
        clearTimeout(tm); ok.disabled = true; st.textContent = 'Separando o logo…'; var v = ++vez;
        tm = setTimeout(function () { if (v !== vez) return; res = null;
          try { if (!convexo()) throw { codigo: 1, message: 'Os cantos estão cruzados. Arraste para formar um quadro.' }; res = PortoLogo.foto(im, c, +dt.value, toques); mostra(res); st.textContent = ''; ok.disabled = false; }
          catch (e) { cv.width = cv.width; st.textContent = e && e.codigo ? e.message : 'Não consegui ler essa parte. Ajuste os cantos.'; }
        }, 60);
      }
      function mostra(l) {
        var s = Math.min(640 / l.larg, 420 / l.alt), m = 16; cv.width = l.larg * s + 2 * m; cv.height = l.alt * s + 2 * m; var g = cv.getContext('2d'), p = new Path2D();
        l.formas.forEach(function (f) { [f.p].concat(f.furos).forEach(function (q) { q.forEach(function (v, i) { p[i ? 'lineTo' : 'moveTo'](m + v[0] * s, m + (l.alt - v[1]) * s); }); p.closePath(); }); });
        g.clip(p, 'evenodd'); g.drawImage(l.tex, m - l.uv.ox * s, m + l.alt * s - (1 / l.uv.ry - l.uv.oy) * s, s / l.uv.rx, s / l.uv.ry);
      }
      function pos(e) { var b = area.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))]; }
      pontas = c.map(function (_, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ft-k'; b.setAttribute('aria-label', 'Canto ' + ['de cima, esquerda', 'de cima, direita', 'de baixo, direita', 'de baixo, esquerda'][i] + '. Use as setas para mover'); area.appendChild(b);
        b.onpointerdown = function (e) { e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); b.onpointermove = function (e) { c[i] = pos(e); pinta(); }; b.onpointerup = b.onpointercancel = function () { b.onpointermove = b.onpointerup = b.onpointercancel = null; calc(); }; };
        b.onkeydown = function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); c[i] = [Math.max(0, Math.min(1, c[i][0] + d[0] * .01)), Math.max(0, Math.min(1, c[i][1] + d[1] * .01))]; pinta(); calc(); };
        b.onclick = function (e) { e.stopPropagation(); }; return b;
      });
      area.onclick = function (e) { if (toques.length > 3) toques.shift(); toques.push(pos(e)); pinta(); calc(); };
      dt.oninput = calc; lc.onclick = function () { toques = []; pinta(); calc(); };
      function sai(v) { vez++; clearTimeout(tm); dlg.oncancel = null; dlg.close(); document.documentElement.style.overflow = ''; fim(v); }
      ok.onclick = function () { if (res) sai(res); }; $('[data-n]').onclick = $('.ft-x').onclick = function () { sai(null); }; dlg.oncancel = function (e) { e.preventDefault(); sai(null); };
      document.documentElement.style.overflow = 'hidden'; dlg.showModal(); pinta(); calc();
    });
  } };
})();
