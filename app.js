(function () {
  'use strict';
  var WA = '5581991854554';
  var API_FOTO = 'https://porto-api.samuelbernardopaixao09.workers.dev/foto-site';
  var API_PEDIDO = 'https://porto-api.samuelbernardopaixao09.workers.dev/pedido-site';
  var SEND_TO = 'AW-17233842364/aKUACKHW5sgdELyh3plA';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function conv() { try { gtag('event', 'conversion', { send_to: SEND_TO }); } catch (e) {} }
  /* cópia do pedido para o servidor. Nunca atrasa nem bloqueia o WhatsApp: se falhar, o pedido segue normal.
     text/plain evita a consulta prévia de CORS e keepalive termina o envio mesmo se a página mudar */
  function copia(o, fotos) {
    try {
      var p = Object.assign({}, o, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), fotos: fotos, pagina: location.pathname });
      fetch(API_PEDIDO, { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(p), keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  var y = $('#ano'); if (y) y.textContent = new Date().getFullYear();

  /* conversões em qualquer link de WhatsApp ou telefone */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a || a.closest('.wz-done')) return;
    var h = a.getAttribute('href') || '';
    if (/wa\.me|whatsapp/.test(h) || /^tel:/.test(h)) conv();
  });

  /* topo, progresso de rolagem, WhatsApp flutuante, menu ativo */
  var bar = $('.scroll-progress span'), top = $('.topbar'), wa = $('#waFloat'), orc = $('#wizard');
  var links = $$('.nav a'), secs = links.map(function (a) { return $(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    var sy = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? sy / h : 0) + ')';
    top.classList.toggle('solid', sy > 40);
    if (wa) wa.classList.toggle('show', sy > innerHeight * 0.5);
    if (wa && orc) { var ro = orc.getBoundingClientRect(); wa.classList.toggle('no-form', innerWidth < 1000 && ro.top < innerHeight * 0.7 && ro.bottom > innerHeight * 0.3); }
    var cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 140) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (wa) setTimeout(function () { wa.classList.add('hint-on'); setTimeout(function () { wa.classList.remove('hint-on'); }, 4000); }, 9000);

  /* menu móvel */
  var burger = $('.burger'), menu = $('#menu-movel');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.hidden; menu.hidden = !open; burger.setAttribute('aria-expanded', String(open));
      top.classList.add('solid');
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); } });
  }

  /* entrada ao rolar + contadores + linha do tempo */
  function count(el) {
    var end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = pre + end + suf; return; }
    var t0 = null, dur = 1400;
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3))); el.textContent = pre + v + suf; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        $$('[data-count]', el).forEach(count);
        if (el.id === 'timeline') el.classList.add('go');
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el, i) {
      var sib = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      var idx = sib.indexOf(el); if (idx > 0) el.style.transitionDelay = Math.min(idx, 5) * 90 + 'ms';
      io.observe(el);
    });
    var tl = $('#timeline'); if (tl) io.observe(tl);
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
    $$('[data-count]').forEach(count);
  }

  /* inclinação suave dos cards (apenas mouse) */
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.tilt').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, yy = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(900px) rotateY(' + (x * 5) + 'deg) rotateX(' + (-yy * 5) + 'deg) translateY(-4px)';
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
  }

  /* ---------- SIMULADOR (3D com reserva em 2D) ---------- */
  var stage = $('#simStage'), sign = $('#simSign'), text = $('#simText'), text2 = $('#simText2'), input = $('#simInput'), input2 = $('#simInput2'), size = $('#simSize');
  var sim = { l1: '', l2: '', estilo: 'caixa', cor: '#ffffff', fachada: 'porcelanato', aceso: false, size: 82, logo: null, logoCor: true, placa: false }, logoArq = null;
  var labels = { caixa: 'Letra caixa', backlight: 'Backlight (iluminação por trás)', neon: 'Neon LED', aco: 'Aço escovado' };
  var walls = { porcelanato: 'Porcelanato', grafite: 'ACM grafite', branco: 'ACM branco', madeira: 'Ripado de madeira', concreto: 'Concreto' };
  var colors = { '#ffffff': 'Branco', '#1ea0e6': 'Azul', '#e63946': 'Vermelho', '#f4b400': 'Amarelo', '#2bb673': 'Verde', '#111111': 'Preto' };
  var api3d = null;
  function fit() {
    if (!sign || !stage || stage.classList.contains('is3d')) return;
    sign.style.setProperty('--fit', 1);
    var avail = sign.parentElement.clientWidth * (sim.size / 100), w = Math.max(text.scrollWidth, text2.scrollWidth);
    var base = Math.min(1, avail / Math.max(w, 1));
    var hcap = (sign.parentElement.clientHeight * 0.62) / ((+getComputedStyle(sign).getPropertyValue('--size') || 82) * (sim.l2 ? 1.5 : 1));
    sign.style.setProperty('--fit', Math.min(base, hcap).toFixed(3));
  }
  function view() { return { l1: sim.l1 || 'Sua Marca', l2: sim.l2, estilo: sim.estilo, cor: sim.cor, fachada: sim.fachada, aceso: sim.aceso, size: sim.size, logo: sim.logo, logoCor: sim.logoCor, placa: sim.placa }; }
  function renderSim() {
    if (!stage) return;
    text.textContent = sim.l1 || 'Sua Marca'; text2.textContent = sim.l2;
    sign.className = 'sim-sign ' + sim.estilo;
    sign.style.setProperty('--c', sim.cor);
    stage.dataset.wall = sim.fachada;
    stage.dataset.mode = sim.aceso ? 'noite' : 'dia';
    var lb = $('#simLight'); lb.setAttribute('aria-pressed', String(sim.aceso)); $('span', lb).textContent = sim.aceso ? 'Apagar letreiro' : 'Acender letreiro';
    if (api3d) api3d.update(view()); else fit();
  }
  function radios(group, key) {
    var g = $(group); if (!g) return;
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', g).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      if (key === 'cor') { sim.logoCor = b.dataset.v === 'logo'; if (!sim.logoCor) sim.cor = b.dataset.v; } else if (key === 'placa') sim.placa = b.dataset.v === '1'; else sim[key] = b.dataset.v;
      renderSim();
    });
  }
  if (stage) {
    radios('#simStyle', 'estilo'); radios('#simColor', 'cor'); radios('#simWall', 'fachada'); radios('#simPlaca', 'placa');
    /* logo do cliente em 3D */
    var lIn = $('#simLogoIn'), lAdd = $('#simLogoAdd'), lOn = $('#simLogoOn'), lMsg = $('#simLogoMsg'), lCor = $('#simCorLogo'), lVez = 0;
    function diz(t, er) { lMsg.textContent = t; lMsg.classList.toggle('erro', !!er); }
    function marca(g, v) { $$('button', $(g)).forEach(function (x) { x.setAttribute('aria-checked', String(x.dataset.v === v)); }); }
    function tiraLogo() {
      lVez++; sim.logo = null; sim.placa = false; logoArq = null; sim.logoCor = true; lOn.hidden = true; lAdd.hidden = false; lCor.hidden = true; $('#simPlaca').hidden = true; $('#simSalvar').hidden = true;
      $('#simNomeLb').textContent = 'Ou digite o nome da empresa'; marca('#simColor', sim.cor); marca('#simPlaca', '0'); diz(''); renderSim();
    }
    function poeLogo(file, comoFoto) {
      if (!file) return; if (!api3d) { diz(window.Porto3D && Porto3D.supported() ? 'O 3D ainda está carregando. Tente de novo em instantes.' : 'Este aparelho não abre o 3D. Envie o logo no orçamento.', true); return; }
      var vez = ++lVez; diz('Criando o 3D…');
      setTimeout(function () {
        (comoFoto ? PortoLogo.abrir(file).then(function (im) { return PortoFoto.marcar(im); }) : PortoLogo.ler(file).catch(function (e) {
          /* foto: abre a tela para marcar o logo */
          if (vez !== lVez || !e || !e.imagem || e.codigo === 'pequena') throw e;
          return PortoFoto.marcar(e.imagem);
        })).then(function (lg) {
          if (vez !== lVez) return;
          if (!lg) { diz(sim.logo ? 'Pronto! Gire o letreiro para ver de lado.' : ''); return; }
          sim.logo = lg; sim.logoCor = true; sim.placa = false; logoArq = file; marca('#simPlaca', '0');
          var im = $('#simLogoImg'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(file); $('#simLogoNome').textContent = file.name;
          lOn.hidden = false; lAdd.hidden = true; lCor.hidden = false; marca('#simColor', 'logo'); $('#simPlaca').hidden = false; $('#simSalvar').hidden = false;
          $('#simNomeLb').textContent = 'Nome da empresa (vai no pedido)'; $('#simLogoAj').textContent = lg.foto ? 'Ajustar a foto' : 'Recortar'; diz(lg.foto ? 'Pronto! Se quiser melhorar, toque em Ajustar a foto.' : lg.pequena ? 'Pronto! A imagem é pequena, então refiz o contorno. Com uma maior ou em PNG grande, fica ainda mais nítido.' : 'Pronto! Gire o letreiro para ver de lado.'); renderSim();
          if (matchMedia('(max-width:900px)').matches) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        }).catch(function (e) { if (vez === lVez) diz(e && e.codigo ? e.message : 'Não consegui criar o 3D dessa imagem.', true); });
      }, 30);
    }
    lIn.addEventListener('change', function () { poeLogo(lIn.files[0]); lIn.value = ''; });
    ['dragover', 'dragleave', 'drop'].forEach(function (ev) { lAdd.addEventListener(ev, function (e) { e.preventDefault(); lAdd.classList.toggle('solta', ev === 'dragover'); if (ev === 'drop') poeLogo(e.dataTransfer.files[0]); }); });
    $('#simLogoRm').addEventListener('click', tiraLogo);
    $('#simLogoAj').addEventListener('click', function () { if (logoArq) poeLogo(logoArq, true); });
    $('#simSalvar').addEventListener('click', function () { api3d.foto().then(function (b) { var l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'meu-letreiro-porto.jpg'; document.body.appendChild(l); l.click(); l.remove(); }); });
    var deb;
    function typed() { sim.l1 = input.value.trim(); sim.l2 = input2.value.trim(); clearTimeout(deb); deb = setTimeout(renderSim, api3d ? 180 : 0); }
    input.addEventListener('input', typed); input2.addEventListener('input', typed);
    size.addEventListener('input', function () { sim.size = +size.value; clearTimeout(deb); deb = setTimeout(renderSim, api3d ? 120 : 0); });
    $('#simLight').addEventListener('click', function () { sim.aceso = !sim.aceso; renderSim(); });
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    renderSim();

    /* carrega o 3D só quando o simulador se aproxima da tela */
    var started = false;
    function start3d() {
      if (started || !window.Porto3D || !Porto3D.supported()) return; started = true;
      stage.classList.add('loading3d');
      Porto3D.mount($('#sim3d'), view()).then(function (api) {
        api3d = api; stage.classList.remove('loading3d'); stage.classList.add('is3d');
        if (!reduce) setTimeout(function () { if (!sim.aceso) { sim.aceso = true; renderSim(); setTimeout(function () { sim.aceso = false; renderSim(); }, 2600); } }, 1400);
      }).catch(function () { stage.classList.remove('loading3d'); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { o.disconnect(); start3d(); } }, { rootMargin: '400px 0px' }).observe(stage);
    } else start3d();
    $('#sim3d').addEventListener('pointerdown', function () { $('#sim3d').classList.add('touched'); });

    $('#simQuote').addEventListener('click', function () {
      var nome = sim.l1 || (sim.logo ? 'logo enviado' : 'sem nome');
      if (sim.logo) api3d.foto().then(function (b) { var l = [new File([b], 'projeto-3d.jpg', { type: 'image/jpeg' })]; if (logoArq) l.push(logoArq); wizard.fotos(l); });
      var desc = 'Simulação: "' + nome + (sim.l2 ? ' / ' + sim.l2 : '') + '" · ' + labels[sim.estilo] + (sim.logo ? ' · ' + (sim.placa ? 'com placa de fundo' : 'só o logo') : '') + ' · ' + (sim.logo && sim.logoCor ? 'cores do logo' : 'letras ' + (colors[sim.cor] || sim.cor).toLowerCase()) + ' · fachada ' + walls[sim.fachada].toLowerCase();
      wizard.prefill({ servico: ['Letreiro / fachada'], detalhes: desc, empresa: sim.l1, iluminacao: sim.estilo === 'aco' ? '' : 'Sim' });
      $('#orcamento').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- PORTFÓLIO ---------- */
  var items = $$('.pf-item'), filters = $('#pfFilters');
  if (filters) filters.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', filters).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
    var f = b.dataset.f;
    items.forEach(function (it) {
      var ok = f === 'todos' || it.dataset.cat === f;
      if (ok) { it.classList.remove('hide'); it.animate && !reduce && it.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); }
      else it.classList.add('hide');
    });
  });
  var lb = $('#lightbox'), lbImg = lb && $('img', lb), lbCap = lb && $('figcaption', lb), lbIdx = 0, lastFocus = null;
  function visible() { return items.filter(function (it) { return !it.classList.contains('hide'); }); }
  function showLb(i) {
    var list = visible(); if (!list.length) return;
    lbIdx = (i + list.length) % list.length;
    var img = $('img', list[lbIdx]);
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    lbCap.textContent = $('figcaption', list[lbIdx]).lastChild.textContent;
  }
  function openLb(item) { lastFocus = document.activeElement; showLb(visible().indexOf(item)); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  if (lb) {
    $$('.pf-open').forEach(function (b) { b.addEventListener('click', function () { openLb(b.closest('.pf-item')); }); });
    $('.lb-close', lb).addEventListener('click', closeLb);
    $('.lb-prev', lb).addEventListener('click', function () { showLb(lbIdx - 1); });
    $('.lb-next', lb).addEventListener('click', function () { showLb(lbIdx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb(); else if (e.key === 'ArrowLeft') showLb(lbIdx - 1); else if (e.key === 'ArrowRight') showLb(lbIdx + 1);
    });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (tx === null) return; var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) showLb(lbIdx + (d < 0 ? 1 : -1)); tx = null; });
  }

  /* ---------- DEPOIMENTOS ---------- */
  var q = $('#quotes');
  if (q) {
    var track = $('.q-track', q), slides = $$('.quote', q), dots = $('.q-dots', q), qi = 0, timer;
    slides.forEach(function (_, i) {
      var d = document.createElement('button'); d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', 'Depoimento ' + (i + 1));
      d.addEventListener('click', function () { go(i); restart(); }); dots.appendChild(d);
    });
    function go(i) { qi = (i + slides.length) % slides.length; track.style.transform = 'translateX(' + (-100 * qi) + '%)'; $$('button', dots).forEach(function (d, k) { d.setAttribute('aria-selected', String(k === qi)); }); }
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { go(qi + 1); }, 6500); }
    q.addEventListener('mouseenter', function () { clearInterval(timer); });
    q.addEventListener('mouseleave', restart);
    var sx = null;
    q.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    q.addEventListener('touchend', function (e) { if (sx === null) return; var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) { go(qi + (d < 0 ? 1 : -1)); restart(); } sx = null; });
    go(0); restart();
  }

  /* ---------- ORÇAMENTO GUIADO ---------- */
  var wizard = (function () {
    var form = $('#wizard'); if (!form) return { prefill: function () {}, fotos: function () {} };
    var panes = $$('.wz-pane', form), stepsLi = $$('.wz-steps li', form), barFill = $('.wz-bar span', form);
    var back = $('#wzBack'), next = $('#wzNext'), send = $('#wzSend'), step = 1, KEY = 'porto_orcamento';
    var data = store(KEY) || {};

    function setChip(group, v) { $$('button', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
    $$('.chips.sel', form).forEach(function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var cur = b.getAttribute('aria-pressed') === 'true';
        setChip(g, cur ? '' : b.dataset.v); data[g.dataset.name] = cur ? '' : b.dataset.v; save();
      });
    });
    $$('.stepper', form).forEach(function (s) {
      var i = $('input', s);
      s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; i.value = Math.max(1, Math.min(999, (+i.value || 1) + +b.dataset.d)); save(); });
    });
    var tel = $('#qTel');
    tel.addEventListener('input', function () {
      var d = tel.value.replace(/\D/g, '').slice(0, 11), o = d;
      if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
      tel.value = o;
    });

    function collect() {
      var f = new FormData(form), o = {};
      o.servico = f.getAll('servico');
      ['unidades', 'cidade', 'largura', 'altura', 'detalhes', 'nome', 'empresa', 'telefone', 'email', 'segmento'].forEach(function (k) { o[k] = (f.get(k) || '').toString().trim(); });
      o.iluminacao = data.iluminacao || ''; o.prazo = data.prazo || '';
      return o;
    }
    function save() { var o = collect(); data = Object.assign(data, o); store(KEY, data); }
    function restore(o) {
      if (!o) return;
      $$('input[name="servico"]', form).forEach(function (c) { c.checked = (o.servico || []).indexOf(c.value) > -1; });
      ['unidades', 'cidade', 'largura', 'altura', 'detalhes', 'nome', 'empresa', 'telefone', 'email', 'segmento'].forEach(function (k) { var el = form.elements[k]; if (el && o[k] != null && o[k] !== '') el.value = o[k]; });
      $$('.chips.sel', form).forEach(function (g) { setChip(g, o[g.dataset.name] || ''); });
    }
    /* fotos: diminui no aparelho, sobe para o servidor da Porto e o link vai na mensagem do WhatsApp */
    var fotos = [], fIn = $('#fotoIn'), fAdd = $('#fotoAdd'), fMsg = $('#fotoMsg'), MAXF = 4;
    function fotosTexto(link) {
      var ok = fotos.filter(function (f) { return f.url; }), ruim = fotos.length - ok.length;
      if (!link) return fotos.length ? ok.length + (ok.length === 1 ? ' foto anexada' : ' fotos anexadas') + (ruim ? ' · ' + ruim + ' não subiu, envie no WhatsApp' : '') : '';
      return ok.map(function (f) { return f.url; }).join('\n') + (ruim ? (ok.length ? '\n' : '') + 'Vou enviar ' + (ruim === 1 ? 'uma foto' : ruim + ' fotos') + ' aqui' : '');
    }
    function reduz(file) {
      return new Promise(function (sim, nao) {
        var u = URL.createObjectURL(file), im = new Image();
        im.onerror = function () { URL.revokeObjectURL(u); nao(new Error('formato')); };
        im.onload = function () {
          var lado = 1600, q = .82;
          (function tenta() {
            var k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
            var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
            cv.toBlob(function (b) {
              if (b && b.size > 650000 && lado > 700) { lado = Math.round(lado * .8); q = Math.max(.6, q - .06); return tenta(); }
              URL.revokeObjectURL(u); if (b) sim(b); else nao(new Error('foto'));
            }, 'image/jpeg', q);
          })();
        };
        im.src = u;
      });
    }
    function estado(f, cl, tx) { f.el.className = 'foto ' + cl; f.st.textContent = tx; f.st.disabled = cl !== 'erro'; }
    function sobe(f) {
      estado(f, 'indo', 'Enviando…'); f.indo = true;
      f.p = (f.blob ? Promise.resolve(f.blob) : reduz(f.file)).then(function (b) {
        f.blob = b; var ct = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ct) ct.abort(); }, 30000);
        return fetch(API_FOTO, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: b, signal: ct ? ct.signal : undefined }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(tm); });
      }).then(function (j) { if (!j.ok) throw new Error(j.erro); f.url = j.url; estado(f, 'ok', '✓ Pronta'); })
        .catch(function (e) { estado(f, 'erro', e && e.message === 'formato' ? 'Não abriu' : 'Tentar de novo'); fMsg.textContent = e && e.message === 'formato' ? 'Não consegui abrir essa imagem. Tente outra ou envie no WhatsApp.' : 'A foto não subiu. Toque em "Tentar de novo" ou envie no WhatsApp.'; })
        .then(function () { f.indo = false; if (step === 4) review(); });
    }
    function poeFotos(lista) {
      [].slice.call(lista).forEach(function (file) {
        if (!/^image\//.test(file.type)) { fMsg.textContent = 'Escolha um arquivo de imagem.'; return; }
        if (fotos.length >= MAXF) { fMsg.textContent = 'São até 4 fotos. As outras você envia no WhatsApp.'; return; }
        var f = { file: file, url: '' }, d = document.createElement('div'), im = document.createElement('img'), st = document.createElement('button'), rm = document.createElement('button');
        im.alt = 'Foto ' + (fotos.length + 1); im.src = URL.createObjectURL(file); st.type = rm.type = 'button'; st.className = 'st'; rm.className = 'rm'; rm.textContent = '✕'; rm.setAttribute('aria-label', 'Tirar esta foto');
        f.el = d; f.st = st; d.appendChild(im); d.appendChild(st); d.appendChild(rm); $('#fotos').insertBefore(d, fAdd);
        st.onclick = function () { if (!f.indo && !f.url) sobe(f); };
        rm.onclick = function () { fotos.splice(fotos.indexOf(f), 1); d.remove(); URL.revokeObjectURL(im.src); fAdd.hidden = false; };
        fotos.push(f); fAdd.hidden = fotos.length >= MAXF; sobe(f);
      });
    }
    fIn.addEventListener('change', function () { poeFotos(fIn.files); fIn.value = ''; });
    ['dragover', 'dragleave', 'drop'].forEach(function (ev) { fAdd.addEventListener(ev, function (e) { e.preventDefault(); fAdd.classList.toggle('solta', ev === 'dragover'); if (ev === 'drop') poeFotos(e.dataTransfer.files); }); });
    restore(data);
    form.addEventListener('input', save); form.addEventListener('change', save);

    function valid(n) {
      var o = collect(), ok = true;
      if (n === 1) ok = o.servico.length > 0;
      if (n === 2) ok = o.cidade.length > 1;
      if (n === 3) ok = o.nome.length > 1 && o.empresa.length > 0 && o.telefone.replace(/\D/g, '').length >= 10;
      var er = $('[data-err="' + n + '"]', form);
      if (er) { er.classList.remove('show'); if (!ok) { void er.offsetWidth; er.classList.add('show'); } }
      return ok;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function rows(o, link) {
      var med = (o.largura || o.altura) ? (o.largura || '?') + ' m × ' + (o.altura || '?') + ' m' : '';
      return [
        ['Serviço', o.servico.join(', ')], ['Unidades', o.unidades], ['Local', o.cidade], ['Medida', med],
        ['Iluminação', o.iluminacao], ['Prazo', o.prazo], ['Detalhes', o.detalhes], ['Fotos', fotosTexto(link)],
        ['Nome', o.nome], ['Empresa', o.empresa], ['WhatsApp', o.telefone], ['E-mail', o.email], ['Segmento', o.segmento]
      ].filter(function (r) { return r[1]; });
    }
    function review() { $('#review').innerHTML = rows(collect()).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join(''); }
    function show(n, dir) {
      step = n;
      panes.forEach(function (p) { var on = +p.dataset.step === n; p.classList.toggle('on', on); p.classList.toggle('back', on && dir < 0); });
      stepsLi.forEach(function (li, i) { li.classList.toggle('on', i + 1 === n); li.classList.toggle('done', i + 1 < n); });
      barFill.style.width = (n * 25) + '%';
      back.hidden = n === 1; next.hidden = n === 4; send.hidden = n !== 4;
      if (n === 4) review();
      var first = $('.wz-pane.on input:not([type=checkbox]), .wz-pane.on select, .wz-pane.on textarea', form);
      if (first && dir !== 0 && matchMedia('(pointer:fine)').matches) first.focus({ preventScroll: true });
    }
    next.addEventListener('click', function () { if (valid(step)) { show(step + 1, 1); scrollToForm(); } });
    back.addEventListener('click', function () { show(step - 1, -1); scrollToForm(); });
    function scrollToForm() { var r = form.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * .5) window.scrollTo({ top: window.scrollY + r.top - 90, behavior: reduce ? 'auto' : 'smooth' }); }
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && step < 4) { e.preventDefault(); next.click(); } });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid(1) || !valid(2) || !valid(3)) return;
      if (fotos.some(function (f) { return f.indo; })) {
        var tx = send.innerHTML; send.disabled = true; send.textContent = 'Enviando a foto…';
        Promise.all(fotos.map(function (f) { return f.p; })).then(function () { send.disabled = false; send.innerHTML = tx; });
        return;
      }
      var o = collect();
      var msg = 'Olá! Vim pelo site e gostaria de um orçamento.\n\n' + rows(o, true).map(function (r) { return '*' + r[0] + ':* ' + r[1]; }).join('\n');
      conv();
      copia(o, fotos.map(function (f) { return f.url; }).filter(Boolean));
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) {} } else window.location.href = url;
      form.innerHTML = '<div class="wz-done"><div class="big">✅</div><h3>Pedido pronto!</h3><p>Abrimos o WhatsApp com tudo preenchido. É só tocar em enviar.<br>Se não abriu, <a href="' + url + '" target="_blank" rel="noopener" style="color:#7ab4f0;font-weight:600">clique aqui</a>.</p></div>';
      store(KEY, {});
    });

    show(1, 0);
    var doSim = [];
    return {
      /* projeto 3D e logo do simulador entram como fotos do pedido (troca os anteriores) */
      fotos: function (l) { doSim.forEach(function (f) { if (fotos.indexOf(f) > -1) $('.rm', f.el).click(); }); var antes = fotos.slice(); poeFotos(l); doSim = fotos.filter(function (f) { return antes.indexOf(f) < 0; }); },
      prefill: function (o) {
        if (o.servico) $$('input[name="servico"]', form).forEach(function (c) { if (o.servico.indexOf(c.value) > -1) c.checked = true; });
        if (o.detalhes) form.elements.detalhes.value = o.detalhes;
        if (o.empresa && !form.elements.empresa.value) form.elements.empresa.value = o.empresa;
        if (o.iluminacao) { var g = $('.chips.sel[data-name="iluminacao"]', form); setChip(g, o.iluminacao); data.iluminacao = o.iluminacao; }
        save(); show(1, 0);
        var card = $('.opt input:checked', form); if (card) card.closest('.opt').animate && card.closest('.opt').animate([{ boxShadow: '0 0 0 0 rgba(30,160,230,.7)' }, { boxShadow: '0 0 0 14px rgba(30,160,230,0)' }], { duration: 900 });
      }
    };
  })();

  /* links "Orçar ..." dos cards de soluções */
  $$('[data-servico]').forEach(function (a) {
    a.addEventListener('click', function () { wizard.prefill({ servico: [a.dataset.servico] }); });
  });
})();

/* ---------- TOTEM 3D ---------- */
(function () {
  var stage = document.getElementById('totemStage'); if (!stage || !window.PortoTotem) return;
  if (!document.getElementById('totBanner')) {
    var sp = stage.closest('section') ? stage.closest('section').querySelector('.tspecs') : document.querySelector('.tspecs');
    if (sp) sp.insertAdjacentHTML('beforebegin', '<div class="tbanner"><p class="tb-h">Banner das caixas</p><div class="tb-chips" role="radiogroup" aria-label="Modelo do banner" id="totBanner"><button type="button" role="radio" aria-checked="true" data-v="sinalizacao">Sinalização</button><button type="button" role="radio" aria-checked="false" data-v="institucional">Institucional</button><button type="button" role="radio" aria-checked="false" data-v="evento">Evento</button><label class="tb-up" role="radio" aria-checked="false" data-v="arte"><input type="file" accept="image/*" id="totArte" hidden>Sua arte</label></div><input class="inp tb-title" id="totTitle" type="text" maxlength="40" placeholder="Título do banner (ex.: Bem-vindo, Feira 2026)"><p class="tb-note" id="totNote">A arte enviada aparece só aqui na sua tela — não é enviada para ninguém.</p></div>');
    var th = document.querySelector('#totem h2'); if (th) th.textContent = 'Veja o totem por dentro, a montagem e o banner aplicado';
  }
  var list = document.getElementById('totSteps'), api = null, started = false;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  PortoTotem.steps.forEach(function (s, i) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button"><span class="n">' + (i + 1) + '</span><span><strong></strong><p></p></span></button>';
    li.querySelector('strong').textContent = s.t; li.querySelector('p').textContent = s.d;
    li.querySelector('button').addEventListener('click', function () { if (api) api.step(i + 1); });
    list.appendChild(li);
  });
  function mark(n) { [].forEach.call(list.children, function (li, i) { li.classList.toggle('done', i < n - 1); li.classList.toggle('on', i === n - 1); }); }
  mark(6);
  function start() {
    if (started) return; started = true; stage.classList.add('loading3d');
    PortoTotem.mount(document.getElementById('totem3d'), { onStep: mark, onEnd: function () { playBtn.querySelector('span').textContent = 'Ver montagem de novo'; } }).then(function (a) {
      api = a; stage.classList.remove('loading3d'); stage.classList.add('ready'); if (typeof pushBanner === 'function') pushBanner();
    }).catch(function () { stage.classList.remove('loading3d'); stage.innerHTML = '<img src="img/porto-totem-identificacao.webp" alt="Totem de identificação" style="width:100%;height:100%;object-fit:cover">'; });
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: '400px 0px' }).observe(stage); else start();
  var playBtn = document.getElementById('totPlay');
  playBtn.addEventListener('click', function () { if (api) { document.getElementById('totem3d').classList.add('touched'); api.play(); } });
  function toggle(id, fn) { var b = document.getElementById(id); b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); if (api) api[fn](on); }); }
  toggle('totXray', 'xray'); toggle('totDims', 'dims');
  /* banner das caixas */
  var bWrap = document.querySelector('.tbanner'), bGroup = document.getElementById('totBanner'), bTitle = document.getElementById('totTitle'), bFile = document.getElementById('totArte');
  var banner = { kind: 'sinalizacao', title: '', img: null }, bt;
  function pushBanner(look) { if (api) { api.banner(banner, look); if (bWrap) bWrap.classList.toggle('arte', banner.kind === 'arte'); } }
  function pick(v) { [].forEach.call(bGroup.children, function (x) { x.setAttribute('aria-checked', String(x.dataset.v === v)); }); banner.kind = v; pushBanner(true); }
  bGroup.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.dataset.v); });
  bFile.addEventListener('change', function () {
    var f = bFile.files && bFile.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { banner.img = im; pick('arte'); }; im.src = r.result; }; r.readAsDataURL(f);
  });
  bTitle.addEventListener('input', function () { banner.title = bTitle.value; clearTimeout(bt); bt = setTimeout(function () { pushBanner(true); }, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(pushBanner, 600); });
  document.getElementById('totQuote').addEventListener('click', function () {
    var f = document.getElementById('wizard'); if (!f) return;
    var c = f.querySelector('input[name="servico"][value="Totem"]'); if (c) c.checked = true;
    var d = f.elements.detalhes; if (d && !d.value) d.value = 'Totem 2,50 m: base em ACM Cinza RAL 9006 com estrutura interna em alumínio e caixas em ACM Pantone 412C (750 × 1750 mm) frente e verso.';
    try { f.dispatchEvent(new Event('input')); } catch (e) {}
  });
})();
