// Andes Ridge — Deluxe v2 (Fase 6): scroll film, reveals, sliders, color studio, instant estimate.
// One requestAnimationFrame loop drives every scroll effect, so motion stays smooth and predictable.
(function () {
  var AR = window.AR || {};
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MOBILE = matchMedia('(max-width:760px)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 4); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function lang() { return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  function L(en, es) { return lang() === 'es' ? es : en; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function prog(el, a, b) { var r = el.getBoundingClientRect(), vh = innerHeight; return clamp((vh * a - r.top) / (vh * (a - b))); }
  var onLang = [];
  $$('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { onLang.forEach(function (f) { f(); }); }, 0); }); });

  // ---------- Header & menu ----------
  var top = $('.top'), nav = $('#lnav'), burger = $('.lburger'), ribbon = $('.demo-ribbon');
  function menu(open) {
    nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-lock', open);
  }
  burger.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  // ---------- Hover easing (buttons, links, cards) ----------
  var hov = $$('[data-h]').map(function (el) {
    var o = { el: el, v: 0, tg: 0 };
    el.addEventListener('pointerenter', function () { o.tg = 1; });
    el.addEventListener('pointerleave', function () { o.tg = 0; });
    el.addEventListener('focus', function () { o.tg = 1; });
    el.addEventListener('blur', function () { o.tg = 0; });
    return o;
  });

  // ---------- Reveals & word split ----------
  var rev = $$('[data-r]').map(function (el) { return { el: el, d: +(el.dataset.d || 0), t0: null, done: false }; });
  var splits = $$('[data-split]').map(function (el) {
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; var i = document.createElement('span'); i.textContent = p; w.appendChild(i); frag.appendChild(w);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
    var words = $$('.w>span', el);
    if (!RM) words.forEach(function (w) { w.style.transform = 'translate3d(0,108%,0)'; });
    return { el: el, words: words, lines: null, t0: null, done: RM };
  });
  // A language switch rewrites the text: make sure nothing stays hidden
  onLang.push(function () { splits.forEach(function (s) { s.done = true; }); });
  var counts = $$('[data-count]').map(function (el) { return { el: el, to: +el.dataset.count, from: +(el.dataset.from || 0), dec: +(el.dataset.dec || 0), t0: null, done: false }; });

  // ---------- Film ----------
  var film = $('.film'), stick = $('.film-stick'), cv = $('.film-canvas'), ctx = cv.getContext('2d');
  var load = $('.film-load'), bar = $('.fbar'), hint = $('.scroll-hint'), barLis = $$('.bar-steps li');
  var KEYS = film.dataset.keys.split(',').map(Number), SEG = KEYS.length - 1, HOLD = +(film.dataset.hold || 0.3);
  var phs = $$('.ph').map(function (el) { return { el: el, k: +el.dataset.k, v: el.dataset.k === '0' ? 1 : 0 }; });
  var F = { n: 0, imgs: [], ok: [], loaded: 0, drawn: -1, w: 1280, h: 720 };
  fetch('assets/film/manifest.json').then(function (r) { return r.json(); }).then(function (m) {
    var set = MOBILE ? 'm' : 'd';
    F.n = m.n; F.w = MOBILE ? m.mw : m.w; F.h = MOBILE ? m.mh : m.h;
    F.imgs = new Array(F.n); F.ok = new Array(F.n).fill(false);
    // Load keyframes first, then fill the gaps coarse to fine
    var order = [], seen = {};
    function push(i) { if (i >= 0 && i < F.n && !seen[i]) { seen[i] = 1; order.push(i); } }
    KEYS.forEach(push);
    for (var s = 32; s >= 1; s >>= 1) for (var i = 0; i < F.n; i += s) push(i);
    var q = 0, active = 0;
    (function next() {
      while (active < 8 && q < order.length) {
        (function (i) {
          active++;
          var im = new Image(); im.decoding = 'async';
          im.onload = function () { F.ok[i] = true; F.loaded++; active--; F.drawn = -1; next(); };
          im.onerror = function () { active--; next(); };
          im.src = 'assets/film/' + set + '/f' + String(i + 1).padStart(4, '0') + '.webp';
          F.imgs[i] = im;
        })(order[q++]);
      }
    })();
  }).catch(function () {});
  function near(i) { if (F.ok[i]) return i; for (var d = 1; d < F.n; d++) { if (F.ok[i - d]) return i - d; if (F.ok[i + d]) return i + d; } return -1; }
  function sizeCanvas() { var dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(stick.clientWidth * dpr); cv.height = Math.round(stick.clientHeight * dpr); F.drawn = -1; }
  addEventListener('resize', sizeCanvas); sizeCanvas();
  function drawImg(im, a) { var cw = cv.width, ch = cv.height, s = Math.max(cw / F.w, ch / F.h), dw = F.w * s, dh = F.h * s; ctx.globalAlpha = a; ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh); }
  // Scroll 0..1 → stage position 0..SEG, pausing briefly at each stage
  function filmPos(s) { var u = s * (SEG + HOLD), i = Math.floor(u); if (i >= SEG) return SEG; return i + smooth(clamp((u - i - HOLD) / (1 - HOLD))); }
  function posToFrame(p) { var i = Math.min(SEG - 1, Math.floor(p)), f = p - i; return lerp(KEYS[i], KEYS[i + 1], f); }
  var pos = 0;

  // ---------- Other scroll pieces ----------
  var par = $$('[data-par]').map(function (el) { return { el: el, img: $('img', el) }; });
  var ba = $('.ba-frame'), baRange = $('.ba-range'), baX = 88, baUser = false;
  baRange.addEventListener('input', function () { baUser = true; baX = +baRange.value; });
  var homes = $('.homes'), track = $('.homes-track'), hcur = $('.homes-cur'), hbar = $('.homes-bar');
  var cards = $$('.home-c, .home-cta', track), hImgs = $$('.home-img', track), tx = 0;
  var horiz = !RM && !MOBILE;
  function sizeHomes() { if (!horiz) { homes.style.height = ''; return; } var dist = Math.max(0, track.scrollWidth - innerWidth); homes.style.height = (innerHeight + dist * 0.95) + 'px'; }
  addEventListener('resize', sizeHomes); addEventListener('load', sizeHomes); sizeHomes();
  if (!horiz) track.addEventListener('scroll', function () { var w = track.scrollWidth - track.clientWidth; hbar.style.setProperty('--hp', w ? (track.scrollLeft / w).toFixed(3) : 0); });
  var inBlocks = $$('.in-b'), inImgs = $$('.in-img'), inDots = $$('.inside-dots li'), inS = inImgs.map(function (_, i) { return i === 0 ? 1 : 0; });
  var masks = $$('[data-mask]').map(function (el) { return { el: el, kind: el.dataset.mask, m: 1 }; });
  var steps = $('.psteps'), stepLis = $$('li', steps), word = $('.bf-word');
  var lights = $$('.sec-light, .contact');

  // ---------- Main loop ----------
  var last = performance.now();
  function frame(t) {
    var dt = Math.min(64, t - last); last = t;
    var vh = innerHeight, k = RM ? 1 : 1 - Math.exp(-dt / 90), i;

    // header follows the demo ribbon, then sticks to the top
    var rb = ribbon.getBoundingClientRect().bottom, rt = Math.max(0, rb);
    document.documentElement.style.setProperty('--rt', rt.toFixed(0) + 'px');

    for (i = 0; i < rev.length; i++) {
      var r = rev[i]; if (r.done) continue;
      if (r.t0 === null) { var b = r.el.getBoundingClientRect(); if (b.top < vh * 0.92 && b.bottom > 0) r.t0 = t; else continue; }
      var p = RM ? 1 : clamp((t - r.t0 - r.d) / 1000);
      r.el.style.setProperty('--r', ease(p).toFixed(4));
      if (p >= 1) r.done = true;
    }
    var hk = 1 - Math.exp(-dt / 95);
    hov.forEach(function (h) { if (h.v === h.tg) return; h.v = Math.abs(h.tg - h.v) < 0.002 ? h.tg : lerp(h.v, h.tg, hk); h.el.style.setProperty('--h', h.v.toFixed(4)); });

    splits.forEach(function (s) {
      if (s.done && !s.flush) { s.flush = true; s.words.forEach(function (w) { w.style.transform = ''; }); return; }
      if (s.done) return;
      if (s.t0 === null) {
        var b = s.el.getBoundingClientRect(); if (!(b.top < vh * 0.9 && b.bottom > 0)) return;
        s.t0 = t;
        var tops = []; s.words.forEach(function (w) { var o = Math.round(w.parentNode.offsetTop); if (tops.indexOf(o) < 0) tops.push(o); }); tops.sort(function (a, b) { return a - b; });
        s.lines = s.words.map(function (w) { return tops.indexOf(Math.round(w.parentNode.offsetTop)); });
      }
      var all = true;
      s.words.forEach(function (w, j) {
        var p = clamp((t - s.t0 - s.lines[j] * 110) / 900); if (p < 1) all = false;
        w.style.transform = p >= 1 ? '' : 'translate3d(0,' + ((1 - ease(p)) * 108).toFixed(2) + '%,0)';
      });
      if (all) { s.done = true; s.flush = true; }
    });

    counts.forEach(function (c) {
      if (c.done) return;
      if (c.t0 === null) { var b = c.el.getBoundingClientRect(); if (b.top < vh * 0.88 && b.bottom > 0) c.t0 = t; else return; }
      var p = RM ? 1 : clamp((t - c.t0 - 150) / 1600), v = lerp(c.from, c.to, ease(p));
      c.el.textContent = c.dec ? v.toFixed(c.dec) : Math.round(v);
      if (p >= 1) c.done = true;
    });

    // film
    var fb = film.getBoundingClientRect(), sp = clamp(-fb.top / (fb.height - vh || 1)), tgt = filmPos(sp);
    pos = RM ? tgt : lerp(pos, tgt, 1 - Math.exp(-dt / 80)); if (Math.abs(pos - tgt) < 0.0005) pos = tgt;
    if (F.n && fb.bottom > 0) {
      var fi = posToFrame(pos), key = Math.round(fi * 100);
      if (key !== F.drawn) {
        var i0 = Math.floor(fi), fr = fi - i0, a = near(i0), bb = near(Math.min(F.n - 1, i0 + 1));
        if (a >= 0) { drawImg(F.imgs[a], 1); if (bb >= 0 && bb !== a && fr > 0.02) drawImg(F.imgs[bb], fr); ctx.globalAlpha = 1; F.drawn = key; }
      }
      load.style.setProperty('--lp', (F.loaded / F.n).toFixed(3));
    }
    phs.forEach(function (p) {
      var tg = Math.abs(pos - p.k) <= 0.5 ? 1 : 0;
      p.v = RM ? tg : lerp(p.v, tg, 1 - Math.exp(-dt / 130)); if (Math.abs(p.v - tg) < 0.002) p.v = tg;
      p.el.style.setProperty('--v', p.v.toFixed(3)); p.el.style.visibility = p.v < 0.01 ? 'hidden' : 'visible';
    });
    bar.style.setProperty('--p', (pos / SEG).toFixed(4));
    barLis.forEach(function (li, j) { li.classList.toggle('on', Math.round(pos) === j); });
    hint.style.setProperty('--v', clamp(1 - sp * 30).toFixed(3));

    // header color over light sections
    var onLight = false; lights.forEach(function (s) { var b = s.getBoundingClientRect(); if (b.top <= 50 && b.bottom > 50) onLight = true; });
    top.classList.toggle('on-light', onLight && !nav.classList.contains('open'));
    top.classList.toggle('solid', fb.bottom < 80);
    document.body.classList.toggle('in-film', fb.bottom > vh * 0.5);

    par.forEach(function (p) { var v = prog(p.el, 1, -0.6); p.img.style.setProperty('--py', ((v - 0.5) * -12).toFixed(2)); });

    if (!baUser) { var v = prog(ba, 0.95, 0.15), tg = 88 - 66 * v; baX = RM ? tg : lerp(baX, tg, k); baRange.value = baX; }
    ba.style.setProperty('--x', baX.toFixed(2));

    if (horiz) {
      var hr = homes.getBoundingClientRect(), dist = Math.max(0, track.scrollWidth - innerWidth), hv = clamp(-hr.top / Math.max(1, hr.height - vh));
      tx = lerp(tx, -dist * hv, k); if (Math.abs(tx + dist * hv) < 0.3) tx = -dist * hv;
      track.style.setProperty('--tx', tx.toFixed(1)); hbar.style.setProperty('--hp', hv.toFixed(4));
      if (hr.top < vh * 2) $$('img', track).forEach(function (im) { im.loading = 'eager'; });
      hImgs.forEach(function (h) { var b = h.getBoundingClientRect(), d = (b.left + b.width / 2 - innerWidth / 2) / innerWidth; h.style.setProperty('--ix', clamp(d * -5, -5, 5).toFixed(2)); });
    }
    var best = 0, bd = 1e9; cards.forEach(function (c, j) { var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - innerWidth / 2); if (d < bd) { bd = d; best = j; } });
    hcur.textContent = String(Math.min(best + 1, 7)).padStart(2, '0');

    var act = 0; bd = 1e9;
    inBlocks.forEach(function (b, j) { var r = b.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh * 0.55); if (d < bd) { bd = d; act = j; } });
    inBlocks.forEach(function (b, j) { b.style.setProperty('--a', j === act ? 1 : 0); });
    inImgs.forEach(function (im, j) { var tg = j <= act ? 1 : 0; inS[j] = RM ? tg : lerp(inS[j], tg, 1 - Math.exp(-dt / 160)); if (Math.abs(inS[j] - tg) < 0.002) inS[j] = tg; im.style.setProperty('--s', inS[j].toFixed(4)); });
    inDots.forEach(function (d, j) { d.classList.toggle('on', j === act); });

    masks.forEach(function (m) { var v = m.kind === 'wide' ? prog(m.el, 0.98, 0.3) : prog(m.el, 0.95, 0.35), tg = 1 - ease(v); m.m = RM ? 0 : lerp(m.m, tg, k); m.el.style.setProperty('--m', m.m.toFixed(4)); });

    var sr = steps.getBoundingClientRect(); steps.style.setProperty('--pl', clamp((vh * 0.6 - sr.top) / sr.height).toFixed(4));
    stepLis.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top + 30 < vh * 0.6); });

    word.style.setProperty('--fw', (RM ? 1 : ease(prog(word, 1.05, 0.6))).toFixed(4));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- FAQ ----------
  $$('.qa').forEach(function (q) {
    var b = $('.qa-q', q);
    b.addEventListener('click', function () {
      var open = !q.classList.contains('is-open');
      $$('.qa.is-open').forEach(function (o) { o.classList.remove('is-open'); $('.qa-q', o).setAttribute('aria-expanded', 'false'); });
      if (open) { q.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  // ---------- Color studio ----------
  var colImgs = $$('.col-img'), picks = $$('.col-pick button'), colName = $('.col-name'), ci = 0, kept = null;
  function nameOf(b) { return b.dataset.n.split('|')[lang() === 'es' ? 1 : 0]; }
  function pickColor(n) {
    if (n === ci) return;
    colImgs.forEach(function (im, j) { im.classList.remove('under'); if (j === ci) im.classList.add('under'); });
    colImgs[ci].classList.remove('on'); colImgs[n].classList.add('on'); ci = n;
    picks.forEach(function (b, j) { b.setAttribute('aria-checked', j === n ? 'true' : 'false'); });
    colName.textContent = nameOf(picks[n]);
  }
  picks.forEach(function (b, j) {
    b.addEventListener('click', function () { pickColor(j); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); var n = (ci + d + picks.length) % picks.length; pickColor(n); picks[n].focus(); });
  });
  onLang.push(function () { colName.textContent = nameOf(picks[ci]); showKept(); });
  $('[data-keep-color]').addEventListener('click', function () { kept = { b: picks[ci], c: picks[ci].style.getPropertyValue('--c') }; setService('exterior'); showKept(); });
  function showKept() { var el = $('.qc-color'); if (!kept) { el.hidden = true; return; } el.hidden = false; $('b', el).textContent = nameOf(kept.b); $('i', el).style.setProperty('--c', kept.c); }

  // ---------- Reviews ----------
  var items = $$('.rev-i'), ri = 0, rc = $('.rev-count');
  function showRev(n) { ri = (n + items.length) % items.length; items.forEach(function (it, j) { it.classList.toggle('on', j === ri); it.setAttribute('aria-hidden', j === ri ? 'false' : 'true'); }); rc.textContent = (ri + 1) + ' / ' + items.length; }
  $('.rev-prev').addEventListener('click', function () { showRev(ri - 1); });
  $('.rev-next').addEventListener('click', function () { showRev(ri + 1); });
  var sx = null, stage = $('.rev-stage');
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) showRev(ri + (dx < 0 ? 1 : -1)); sx = null; });
  showRev(0);

  // ---------- Newsletter (demo) ----------
  $('.bf-form').addEventListener('submit', function (e) { e.preventDefault(); if (AR.toast) AR.toast(L('Demo: on a real site you would now be subscribed.', 'Demo: en un sitio real ya quedaría suscrito.')); e.target.reset(); });

  // ---------- Instant estimate (same questions and prices as the chat) ----------
  var SVC_KEYS = ['interior', 'exterior', 'cabinets', 'deck', 'drywall'];
  var LABEL = {
    rooms: ['How many rooms?', '¿Cuántas habitaciones?'], scope: ['What should we paint?', '¿Qué pintamos?'], extra: ['Anything special?', '¿Algo especial?'],
    stories: ['Stories', 'Pisos'], siding: ['Siding', 'Revestimiento'], cond: ['Current condition', 'Estado actual'], finish: ['Current finish', 'Terminación actual'],
    type: ['Stain or paint?', '¿Teñido o pintado?'], dscope: ['Type of damage', 'Tipo de daño'],
    size: { exterior: ['House size', 'Tamaño de la casa'], cabinets: ['Kitchen size', 'Tamaño de la cocina'], deck: ['Deck size', 'Tamaño del deck'] }
  };
  function qLabel(svc, key) { if (svc === 'drywall' && key === 'scope') return LABEL.dscope; if (key === 'size') return LABEL.size[svc]; return LABEL[key]; }
  var E = { svc: 'interior', pick: {}, est: [0, 0] }, svcBox = $('.qc-svc'), qBox = $('.qc-qs');
  var lo = $('.qc-v .lo'), hi = $('.qc-v .hi'), cur = [0, 0];
  function renderSvc() {
    svcBox.innerHTML = '';
    SVC_KEYS.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === E.svc ? 'true' : 'false');
      b.textContent = AR.SVC[k][lang()]; b.addEventListener('click', function () { setService(k); }); svcBox.appendChild(b);
    });
  }
  function renderQs() {
    qBox.innerHTML = '';
    (AR.Q[E.svc] || []).forEach(function (q, qi) {
      var key = q[0], lb = qLabel(E.svc, key), wrap = document.createElement('div'); wrap.className = 'qc-q';
      var p = document.createElement('p'); p.id = 'eq' + qi; p.textContent = lb[lang() === 'es' ? 1 : 0]; wrap.appendChild(p);
      var opts = document.createElement('div'); opts.className = 'opts'; opts.setAttribute('role', 'radiogroup'); opts.setAttribute('aria-labelledby', p.id); wrap.appendChild(opts);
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
    var from = cur.slice(), t0 = null, dur = RM ? 0 : 650;
    function f(ts) {
      if (t0 === null) t0 = ts; var kk = dur ? Math.min(1, (ts - t0) / dur) : 1, e = 1 - Math.pow(1 - kk, 3);
      cur = [lerp(from[0], to[0], e), lerp(from[1], to[1], e)];
      lo.textContent = money(Math.round(cur[0] / 10) * 10); hi.textContent = money(Math.round(cur[1] / 10) * 10);
      if (kk < 1) requestAnimationFrame(f); else { cur = to.slice(); lo.textContent = money(to[0]); hi.textContent = money(to[1]); }
    }
    requestAnimationFrame(f);
  }
  function calc() { E.est = AR.estimate(E.svc, answers()); tween(E.est); $('.qc-s').textContent = AR.SVC[E.svc][lang()] + ' · ' + answerText(lang() === 'es' ? 1 : 0).join(' · '); }
  function setService(k) { E.svc = k; E.pick = {}; renderSvc(); renderQs(); calc(); }
  onLang.push(function () { renderSvc(); renderQs(); calc(); });
  if (AR.Q && AR.estimate) setService('interior');

  var send = $('.qc-send'), ok = $('.qc-ok');
  send.addEventListener('submit', function (e) {
    e.preventDefault(); var good = true;
    $$('[required]', send).forEach(function (inp) { var bad = !inp.value.trim(); inp.classList.toggle('err', bad); inp.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad) good = false; });
    if (!good) { if (AR.toast) AR.toast(L('Please add your name and phone.', 'Por favor complete su nombre y teléfono.')); $('.err', send).focus(); return; }
    var name = send.name.value.trim(), en = answerText(0), es = answerText(1);
    var col = kept ? ' Color elegido en el sitio: ' + kept.b.dataset.n.split('|')[1] + '.' : '';
    if (AR.addLead) AR.addLead({ name: name, town: '—', service: E.svc, detail: en.join(', '), est: E.est, source: 'web', status: 'nueva', phone: send.phone.value.trim(),
      msg: 'Instant estimate from the website' + (kept ? ' · Color: ' + kept.b.dataset.n.split('|')[0] : ''),
      sum: 'Usó la calculadora del sitio (' + AR.SVC[E.svc].es.toLowerCase() + ': ' + es.join(', ') + '). Rango ' + money(E.est[0]) + '–' + money(E.est[1]) + '.' + col + ' Escribió en ' + (lang() === 'es' ? 'español' : 'inglés') + '.' });
    try { sessionStorage.setItem('ar-book', JSON.stringify({ svc: E.svc, est: E.est, name: name.split(' ')[0] })); } catch (x) {}
    var bk = $('.bk-form'); if (bk) { bk.name.value = name; bk.phone.value = send.phone.value.trim(); bk.service.value = E.svc; }
    send.hidden = true; ok.hidden = false; $('.btn', ok).focus();
  });
})();
