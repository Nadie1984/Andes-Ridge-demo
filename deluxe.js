// Andes Ridge demo — Deluxe version (Fase 6): motion, color studio, before/after, instant estimate
(function () {
  var AR = window.AR || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lang() { return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  function L(en, es) { return lang() === 'es' ? es : en; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function toast(m) { if (AR.toast) AR.toast(m); }
  var onLang = [];
  $$('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { onLang.forEach(function (f) { f(); }); }, 0); }); });
  if (!reduce) document.documentElement.classList.add('js-motion');

  // ---------- Header: solid after the hero, mobile menu ----------
  var hdr = $('.dhdr'), nav = $('#dnav'), burger = $('.dburger');
  function onScroll() { hdr.classList.toggle('solid', window.scrollY > 40 || nav.classList.contains('open')); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function menu(open) {
    nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('dnav-lock', open); onScroll();
  }
  burger.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  // ---------- Reveal on scroll ----------
  $$('.dsvc .dh2, .dstudio-copy, .dhouse, .dwork-head, .dproc-list li, .dabout-copy, .drev-top, .dfaq-list, .dcta h2').forEach(function (e) { e.classList.add('rv'); });
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.18 }) : null;
  $$('.rv, .dintro, .dareas').forEach(function (e) { if (io) io.observe(e); else e.classList.add('in'); });

  // ---------- Services ----------
  var tabs = $$('.dsvc-list [role=tab]'), imgs = $$('.dsvc-img img'), txts = $$('.dsvc-txt p'), panel = $('#p-svc');
  var SVC_KEYS = ['interior', 'exterior', 'cabinets', 'deck', 'drywall'];
  function pickSvc(i, focus) {
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
    imgs.forEach(function (m, j) { m.classList.toggle('on', j === i); });
    txts.forEach(function (p, j) { p.classList.toggle('on', j === i); });
    panel.setAttribute('aria-labelledby', tabs[i].id);
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pickSvc(i); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = tabs.length;
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); pickSvc((i + 1) % n, true); }
      if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); pickSvc((i - 1 + n) % n, true); }
    });
  });
  pickSvc(0);
  $('.dsvc-txt .dlink').addEventListener('click', function () {
    var i = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
    setService(SVC_KEYS[i]);
  });

  // ---------- Color studio ----------
  var house = $('.dhouse'), parts = ['body', 'trim', 'door'];
  var SW = ['#2F4A66', '#1E3A5F', '#7F917C', '#3E5E4A', '#A55A3A', '#C0623B', '#CFCBC1', '#E9E2D3', '#F3EFE6', '#FFFFFF', '#3C3F42', '#C08A3E'];
  var colors = { body: '#2F4A66', trim: '#F3EFE6', door: '#B5552F' }, palName = 'Blue Ridge Classic', part = 'body', custom = false;
  var swBox = $('.dswatches');
  SW.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.dataset.c = c; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', c);
    b.addEventListener('click', function () { colors[part] = c; custom = true; paint(); });
    swBox.appendChild(b);
  });
  function paint() {
    parts.forEach(function (p) { house.style.setProperty('--c-' + p, colors[p]); });
    $$('button', swBox).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.c.toLowerCase() === colors[part].toLowerCase() ? 'true' : 'false'); });
    if (custom) $$('.dpal button').forEach(function (b) { b.setAttribute('aria-checked', 'false'); });
    $('.dstudio-name').textContent = custom ? L('Custom', 'Personalizada') : palName;
  }
  $$('.dpal button').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.dataset.p.split(','); colors = { body: p[0], trim: p[1], door: p[2] }; palName = b.querySelector('span').textContent; custom = false;
      $$('.dpal button').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      paint();
    });
  });
  $$('.dpart-tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      part = b.dataset.part; $$('.dpart-tabs button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); paint();
    });
  });
  var keptColors = null;
  $('[data-keep-colors]').addEventListener('click', function () {
    keptColors = { name: custom ? 'Custom' : palName, c: [colors.body, colors.trim, colors.door] };
    setService('exterior'); showColors();
  });
  function showColors() {
    var el = $('.dest-colors'); if (!keptColors) { el.hidden = true; return; }
    el.hidden = false; el.querySelector('b').textContent = keptColors.name === 'Custom' ? L('Custom', 'Personalizada') : keptColors.name;
    el.querySelector('.sw').style.background = 'linear-gradient(90deg,' + keptColors.c[0] + ' 0 50%,' + keptColors.c[1] + ' 0 75%,' + keptColors.c[2] + ' 0)';
  }
  onLang.push(paint); onLang.push(showColors);
  paint();

  // ---------- Before / after ----------
  var ba = $('.dba'), range = $('input', ba), cap = $('.dba-cap'), thumbs = $$('.dthumbs button');
  function setPos(v) { ba.style.setProperty('--pos', v + '%'); }
  range.addEventListener('input', function () { setPos(range.value); });
  function caption() {
    var t = thumbs.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0], i = lang() === 'es' ? 1 : 0;
    cap.querySelector('b').textContent = t.dataset.t.split('|')[i]; cap.querySelector('span').textContent = t.dataset.d.split('|')[i];
  }
  thumbs.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      thumbs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var k = b.dataset.k, t = b.dataset.t.split('|')[0];
      ba.classList.add('swap');
      setTimeout(function () {
        var a = $('.after', ba), bf = $('.before', ba);
        a.src = 'assets/img/ba-' + k + '-after.jpg'; bf.src = 'assets/img/ba-' + k + '-before.jpg';
        a.alt = 'After: ' + t; bf.alt = 'Before: ' + t;
        range.value = 50; setPos(50);
        var done = 0; [a, bf].forEach(function (im) { if (im.complete) { if (++done === 2) ba.classList.remove('swap'); } else im.onload = function () { if (++done === 2) ba.classList.remove('swap'); }; });
        sweep();
      }, reduce ? 0 : 280);
      caption();
    });
  });
  onLang.push(caption); caption();
  // A short glide of the line shows it can be dragged (once per project, not for reduced motion)
  function sweep() {
    if (reduce) return;
    var keys = [[0, 50], [700, 18], [1500, 82], [2200, 50]], t0 = null;
    function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
    function step(ts) {
      if (t0 === null) t0 = ts; var t = ts - t0, i = 1;
      while (i < keys.length && t > keys[i][0]) i++;
      if (i >= keys.length) { setPos(50); range.value = 50; return; }
      var a = keys[i - 1], b = keys[i], f = ease((t - a[0]) / (b[0] - a[0]));
      setPos(a[1] + (b[1] - a[1]) * f); rafId = requestAnimationFrame(step);
    }
    cancelAnimationFrame(rafId); rafId = requestAnimationFrame(step);
  }
  var rafId = 0;
  range.addEventListener('pointerdown', function () { cancelAnimationFrame(rafId); });
  range.addEventListener('keydown', function () { cancelAnimationFrame(rafId); });
  if (io) { var bio = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { sweep(); bio.disconnect(); } }, { threshold: .6 }); bio.observe(ba); }

  // ---------- Process: the line fills as you read ----------
  var plist = $('.dproc-list'), steps = $$('li', plist);
  // ---------- About: soft parallax ----------
  var aimg = $('.dabout-img img');
  var ticking = false;
  function onFrame() {
    ticking = false;
    var vh = window.innerHeight, r = plist.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (vh * .62 - r.top) / r.height));
    plist.style.setProperty('--p', p.toFixed(3));
    steps.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top < vh * .62); });
    if (!reduce) { var ar = aimg.parentNode.getBoundingClientRect(); if (ar.bottom > 0 && ar.top < vh) aimg.style.setProperty('--py', (-((ar.top + ar.height / 2 - vh / 2) / vh) * 7 - 8).toFixed(2) + '%'); }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }, { passive: true });
  onFrame();

  // ---------- Reviews ----------
  var items = $$('.drev-item'), ri = 0, count = $('.drev-count');
  function showRev(n) {
    ri = (n + items.length) % items.length;
    items.forEach(function (it, j) { it.classList.toggle('on', j === ri); it.setAttribute('aria-hidden', j === ri ? 'false' : 'true'); });
    count.textContent = (ri + 1) + ' / ' + items.length;
  }
  $('.drev-prev').addEventListener('click', function () { showRev(ri - 1); });
  $('.drev-next').addEventListener('click', function () { showRev(ri + 1); });
  var sx = null, stage = $('.drev-stage');
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) showRev(ri + (dx < 0 ? 1 : -1)); sx = null; });
  showRev(0);

  // ---------- Instant estimate ----------
  var LABEL = {
    rooms: ['How many rooms?', '¿Cuántas habitaciones?'], scope: ['What should we paint?', '¿Qué pintamos?'], extra: ['Anything special?', '¿Algo especial?'],
    stories: ['Stories', 'Pisos'], siding: ['Siding', 'Revestimiento'], cond: ['Current condition', 'Estado actual'], finish: ['Current finish', 'Terminación actual'],
    type: ['Stain or paint?', '¿Teñido o pintado?'],
    size: { exterior: ['House size', 'Tamaño de la casa'], cabinets: ['Kitchen size', 'Tamaño de la cocina'], deck: ['Deck size', 'Tamaño del deck'] },
    dscope: ['Type of damage', 'Tipo de daño']
  };
  function qLabel(svc, key) {
    if (svc === 'drywall' && key === 'scope') return LABEL.dscope;
    if (key === 'size') return LABEL.size[svc]; return LABEL[key];
  }
  var E = { svc: 'interior', pick: {} }, svcBox = $('.dest-svc'), qBox = $('.dest-qs');
  var lo = $('.dest-v .lo'), hi = $('.dest-v .hi'), cur = [0, 0];
  // Floating price on phones: visible while the questions are on screen and the result card is not
  var pill = $('.dest-pill'), pillVal = $('b', pill), qsOn = false, outOn = false;
  function pillState() { pill.classList.toggle('on', qsOn && !outOn); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { qsOn = e[0].isIntersecting; pillState(); }).observe($('.dest-form'));
    new IntersectionObserver(function (e) { outOn = e[0].isIntersecting; pillState(); }, { threshold: .25 }).observe($('.dest-out'));
  }
  function renderSvc() {
    svcBox.innerHTML = '';
    SVC_KEYS.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === E.svc ? 'true' : 'false');
      b.textContent = AR.SVC ? AR.SVC[k][lang()] : k; b.addEventListener('click', function () { setService(k, true); });
      svcBox.appendChild(b);
    });
  }
  function renderQs() {
    qBox.innerHTML = '';
    (AR.Q[E.svc] || []).forEach(function (q, qi) {
      var key = q[0], wrap = document.createElement('div'); wrap.className = 'dest-q';
      var lb = qLabel(E.svc, key); wrap.innerHTML = '<p id="dq' + qi + '">' + lb[lang() === 'es' ? 1 : 0] + '</p><div class="opts" role="radiogroup" aria-labelledby="dq' + qi + '"></div>';
      var opts = wrap.querySelector('.opts');
      if (E.pick[key] == null) E.pick[key] = 0;
      q[2].forEach(function (o, oi) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', E.pick[key] === oi ? 'true' : 'false');
        b.textContent = o[lang() === 'es' ? 1 : 0];
        b.addEventListener('click', function () { E.pick[key] = oi; $$('button', opts).forEach(function (x, xi) { x.setAttribute('aria-checked', xi === oi ? 'true' : 'false'); }); calc(); });
        opts.appendChild(b);
      });
      qBox.appendChild(wrap);
    });
  }
  function answers() { var a = {}; (AR.Q[E.svc] || []).forEach(function (q) { a[q[0]] = q[2][E.pick[q[0]]][2]; }); return a; }
  function answerText(i) { return (AR.Q[E.svc] || []).map(function (q) { return q[2][E.pick[q[0]]][i]; }); }
  function tween(to) {
    var from = cur.slice(), t0 = null, dur = reduce ? 0 : 650;
    function f(ts) {
      if (t0 === null) t0 = ts; var k = dur ? Math.min(1, (ts - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      cur = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      lo.textContent = money(Math.round(cur[0] / 10) * 10); hi.textContent = money(Math.round(cur[1] / 10) * 10);
      if (k < 1) requestAnimationFrame(f); else { cur = to.slice(); lo.textContent = money(to[0]); hi.textContent = money(to[1]); }
      pillVal.textContent = lo.textContent + '–' + hi.textContent;
    }
    requestAnimationFrame(f);
  }
  function calc() {
    var r = AR.estimate(E.svc, answers()); tween(r); E.est = r;
    $('.dest-s').textContent = AR.SVC[E.svc][lang()] + ' · ' + answerText(lang() === 'es' ? 1 : 0).join(' · ');
  }
  function setService(k, keepPicks) { E.svc = k; if (!keepPicks) E.pick = {}; else E.pick = {}; renderSvc(); renderQs(); calc(); }
  onLang.push(function () { renderSvc(); renderQs(); calc(); });
  if (AR.Q && AR.estimate) setService('interior');

  var send = $('.dest-send'), ok = $('.dest-ok');
  send.addEventListener('submit', function (e) {
    e.preventDefault(); var good = true;
    $$('[required]', send).forEach(function (i) { var bad = !i.value.trim(); i.classList.toggle('err', bad); i.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad) good = false; });
    if (!good) { toast(L('Please add your name and phone.', 'Por favor complete su nombre y teléfono.')); $('.err', send).focus(); return; }
    var name = send.name.value.trim(), en = answerText(0), es = answerText(1);
    var col = keptColors ? ' Colores elegidos en el sitio: ' + (keptColors.name === 'Custom' ? 'combinación personalizada' : keptColors.name) + ' (' + keptColors.c.join(', ') + ').' : '';
    if (AR.addLead) AR.addLead({ name: name, town: '—', service: E.svc, detail: en.join(', '), est: E.est, source: 'web', status: 'nueva', phone: send.phone.value.trim(),
      msg: 'Instant estimate from the website' + (keptColors ? ' · Colors: ' + keptColors.name : ''),
      sum: 'Usó la calculadora del sitio (' + AR.SVC[E.svc].es.toLowerCase() + ': ' + es.join(', ') + '). Rango ' + money(E.est[0]) + '–' + money(E.est[1]) + '.' + col + ' Escribió en ' + (lang() === 'es' ? 'español' : 'inglés') + '.' });
    try { sessionStorage.setItem('ar-book', JSON.stringify({ svc: E.svc, est: E.est, name: name.split(' ')[0] })); } catch (x) {}
    send.hidden = true; ok.hidden = false;
    var bkForm = $('.bk-form'); if (bkForm) { bkForm.name.value = name; bkForm.phone.value = send.phone.value.trim(); bkForm.service.value = E.svc; }
    ok.querySelector('.dbtn').focus();
  });
})();
