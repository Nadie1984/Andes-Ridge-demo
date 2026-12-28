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

  // ---------- Buttons: arrow circle + flood overlay ----------
  var ARW = '<svg viewBox="0 0 1024 1024" aria-hidden="true"><path d="M779.2 473.2 322.4 16.4c-21.4-21.4-56.1-21.4-77.5 0s-21.4 56.1 0 77.5L662.9 512 244.8 930.1c-21.4 21.4-21.4 56.1 0 77.5 10.7 10.7 24.8 16.1 38.8 16.1s28.1-5.4 38.8-16.1L779.2 550.8c21.4-21.4 21.4-56.1 0-77.6z"/></svg>';
  $$('.lux .btn').forEach(function (b) {
    var a = document.createElement('span'); a.className = 'btn-ar'; a.innerHTML = ARW;
    var o = document.createElement('span'); o.className = 'btn-ov';
    b.appendChild(a); b.appendChild(o);
    function size() { var w = b.offsetWidth; if (w) b.style.setProperty('--grow', Math.ceil((w * 2.1) / 42)); }
    b.addEventListener('pointerenter', size); b.addEventListener('focus', size);
  });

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
    if (RM) el.classList.add('is-in');
    return { el: el, words: words, done: RM };
  });
  // Text that comes into focus (opacity + blur), like the line reveal
  var rises = $$('[data-rise]').map(function (el) { if (RM) el.classList.add('is-in'); return { el: el, d: +(el.dataset.d || 0), done: RM }; });
  var EZ = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
  var LINE_K = [{ transform: 'translateY(90%)', opacity: 0, filter: 'blur(0.4rem)' }, { opacity: 0.5, filter: 'blur(0.4rem)', offset: 0.2 }, { transform: 'none', opacity: 1, filter: 'blur(0)' }];
  var FOCUS_K = [{ opacity: 0, filter: 'blur(0.4rem)' }, { opacity: 1, filter: 'blur(0)' }];
  // A language switch rewrites the text: make sure nothing stays hidden
  onLang.push(function () { splits.forEach(function (s) { s.done = true; s.el.classList.add('is-in'); }); rises.forEach(function (r) { r.done = true; r.el.classList.add('is-in'); }); });
  var counts = $$('[data-count]').map(function (el) { return { el: el, to: +el.dataset.count, from: +(el.dataset.from || 0), dec: +(el.dataset.dec || 0), t0: null, done: false }; });

  // ---------- Film ----------
  var film = $('.film'), stick = $('.film-stick'), cv = $('.film-canvas'), ctx = cv.getContext('2d');
  var load = $('.film-load'), bar = $('.fbar'), hint = $('.scroll-hint'), barLis = $$('.bar-steps li');
  var KEYS = film.dataset.keys.split(',').map(Number), SEG = KEYS.length - 1, HOLD = +(film.dataset.hold || 0.3);
  var phs = $$('.ph').map(function (el) { return { el: el, k: +el.dataset.k, v: el.dataset.k === '0' ? 1 : 0 }; });
  var F = { n: 0, imgs: [], ok: [], loaded: 0, drawn: -1, w: 1280, h: 720 };
  var TOUR_N = (film.dataset.tourImgs || '').split(',').filter(Boolean);
  var TOUR = TOUR_N.map(function () { var im = new Image(); im.decoding = 'async'; im.onload = function () { F.drawn = -1; }; return im; });
  // Sharp AVIF frames (4K source) where the browser supports AVIF; the older WebP set otherwise
  var AVIF = new Promise(function (res) { var t = new Image(); t.onload = function () { res(t.width > 0); }; t.onerror = function () { res(false); }; t.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A='; });
  var FDIR = 'assets/film/', FEXT = '.webp';
  AVIF.then(function (ok) { return fetch('assets/film/' + (ok ? 'hd/' : '') + 'manifest.json'); }).then(function (r) { return r.json(); }).then(function (m) {
    var set = MOBILE ? 'm' : 'd';
    if (m.dir) FDIR = m.dir; if (m.ext) FEXT = m.ext;
    F.n = m.n; F.w = MOBILE ? m.mw : m.w; F.h = MOBILE ? m.mh : m.h;
    if (m.keys && m.keys.length === KEYS.length) m.keys.forEach(function (k, j) { KEYS[j] = k; });
    TOUR.forEach(function (im, j) { im.src = FDIR + 'colors/' + TOUR_N[j] + (MOBILE ? '-m' : '-d') + FEXT; });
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
          im.src = FDIR + set + '/f' + String(i + 1).padStart(4, '0') + FEXT;
          F.imgs[i] = im;
        })(order[q++]);
      }
    })();
  }).catch(function () {});

  var colLis = $$('.ph-cols li');
  function near(i) { if (F.ok[i]) return i; for (var d = 1; d < F.n; d++) { if (F.ok[i - d]) return i - d; if (F.ok[i + d]) return i + d; } return -1; }
  function sizeCanvas() { var dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(stick.clientWidth * dpr); cv.height = Math.round(stick.clientHeight * dpr); F.drawn = -1; }
  addEventListener('resize', sizeCanvas); sizeCanvas();
  function drawImg(im, a) { var cw = cv.width, ch = cv.height, s = Math.max(cw / F.w, ch / F.h), dw = F.w * s, dh = F.h * s; ctx.globalAlpha = a; ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh); }
  // Paint the next color on like a roller pass: a soft vertical edge sweeping left to right
  function wipeImg(im, w) {
    if (!im || !im.complete || !im.naturalWidth || w <= 0) return;
    var cw = cv.width, ch = cv.height, feather = cw * 0.14, x = -feather + (cw + feather * 2) * w, n = 10, j;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, Math.max(0, x - feather), ch); ctx.clip(); drawImg(im, 1); ctx.restore();
    for (j = 0; j < n; j++) {
      var x0 = x - feather + feather * 2 * j / n, x1 = x - feather + feather * 2 * (j + 1) / n;
      if (x1 <= 0 || x0 >= cw) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, x1 - x0 + 1, ch); ctx.clip(); drawImg(im, 1 - (j + 0.5) / n); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // Scroll 0..1 → stage position 0..SEG, pausing briefly at each stage
  // The "In color" stage gets a longer stop where the house tries on four colors
  var TOUR_K = +(film.dataset.tour || -1), TOUR_LEN = +(film.dataset.tourLen || 0), tour = 0;
  var HOLDS = KEYS.map(function (_, i) { return HOLD + (i === TOUR_K ? TOUR_LEN : 0); }), MOVE = 1 - HOLD;
  var TOTAL = HOLDS.reduce(function (a, b) { return a + b; }, 0) + SEG * MOVE;
  // Scroll 0..1 → [stage position 0..SEG (pausing at each stage), color tour 0..1]
  function filmPos(s) {
    var u = s * TOTAL, i, after;
    for (i = 0; i <= SEG; i++) {
      after = TOUR_K >= 0 && i > TOUR_K ? 1 : 0;
      if (u <= HOLDS[i]) return [i, i === TOUR_K ? clamp((u - HOLD * 0.5) / TOUR_LEN) : after];
      u -= HOLDS[i];
      if (i === SEG) break;
      if (u <= MOVE) return [i + smooth(u / MOVE), TOUR_K >= 0 && i >= TOUR_K ? 1 : 0];
      u -= MOVE;
    }
    return [SEG, 1];
  }
  function posToFrame(p) { var i = Math.min(SEG - 1, Math.floor(p)), f = p - i; return lerp(KEYS[i], KEYS[i + 1], f); }
  var pos = 0;

  // ---------- Other scroll pieces ----------
  var par = $$('[data-par]').map(function (el) { return { el: el, img: $('img', el) }; });
  var ba = $('.ba-frame'), baRange = $('.ba-range'), baX = 88, baUser = false;
  baRange.addEventListener('input', function () { baUser = true; baX = +baRange.value; });
  // Before/after project tabs
  var baTabs = $$('.ba-tabs [data-ba]'), baA = $('.ba-after'), baB = $('.ba-before img');
  baTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      if (t.getAttribute('aria-selected') === 'true') return;
      baTabs.forEach(function (o) { o.setAttribute('aria-selected', o === t ? 'true' : 'false'); });
      var row = t.parentNode; if (row.scrollWidth > row.clientWidth + 2) { var d = t.getBoundingClientRect().left - row.getBoundingClientRect().left - 40; row.scrollTo({ left: row.scrollLeft + d, behavior: RM ? 'auto' : 'smooth' }); }
      var k = t.dataset.ba, es = document.documentElement.lang === 'es', j = es ? 1 : 0;
      ba.classList.add('swap');
      setTimeout(function () {
        baA.src = 'assets/img/photos/' + k + '-after.webp'; baA.alt = t.dataset.aa.split('|')[j] + (es ? ' (ejemplo)' : ' (example)');
        baB.src = 'assets/img/photos/' + k + '-before.webp'; baB.alt = t.dataset.ab.split('|')[j] + (es ? ' (ejemplo)' : ' (example)');
        baUser = true; baX = 50; baRange.value = 50;
        var done = 0; function on() { if (++done >= 2) ba.classList.toggle('swap', false); }
        [baA, baB].forEach(function (im) { if (im.complete) on(); else { im.onload = on; im.onerror = on; } });
      }, 220);
    });
  });
  var homes = $('.homes'), track = $('.homes-track'), hcur = $('.homes-cur'), hbar = $('.homes-bar');
  var cards = $$('.home-c, .home-cta', track), hImgs = $$('.home-img', track), tx = 0;
  var horiz = !RM && !MOBILE;
  function sizeHomes() { if (!horiz) { homes.style.height = ''; return; } var dist = Math.max(0, track.scrollWidth - innerWidth); homes.style.height = (innerHeight + dist * 0.95) + 'px'; }
  addEventListener('resize', sizeHomes); addEventListener('load', sizeHomes); sizeHomes();
  if (!horiz) track.addEventListener('scroll', function () { var w = track.scrollWidth - track.clientWidth; hbar.style.setProperty('--hp', w ? (track.scrollLeft / w).toFixed(3) : 0); });
  var inStick = $('.inside-stick'), inFrame = $('.inside-frame');
  // Phone only: depth carousel for the "Inside" photos
  (function () {
    var mq = matchMedia('(max-width:760px)'), cards = $$('.inside-frame .in-img, .inside-frame .in-img-m'), order = cards.map(function (_, i) { return i; }), timer = null, VIS = 4;
    function lay() { order.forEach(function (ci, d) { var c = cards[ci]; c.style.setProperty('--d', Math.min(d, VIS)); c.classList.toggle('is-hid', d >= VIS); }); }
    function step() {
      var front = cards[order[0]]; front.classList.add('is-out');
      order.push(order.shift()); order.forEach(function (ci, d) { if (d < order.length - 1) cards[ci].style.setProperty('--d', Math.min(d, VIS)); cards[ci].classList.toggle('is-hid', d >= VIS && d < order.length - 1); });
      setTimeout(function () { front.classList.add('is-jump'); front.classList.toggle('is-out', false); front.style.setProperty('--d', VIS); front.classList.add('is-hid'); void front.offsetWidth; front.classList.toggle('is-jump', false); }, 900);
    }
    cards.forEach(function (c) { c.addEventListener('click', function () { if (!mq.matches || c !== cards[order[0]]) return; step(); if (timer) { clearInterval(timer); timer = null; start(); } }); });
    function start() { if (timer || RM) return; timer = setInterval(function () { if (!document.hidden) step(); }, 3200); }
    function stop() { clearInterval(timer); timer = null; cards.forEach(function (c) { c.style.removeProperty('--d'); c.classList.toggle('is-hid', false); }); }
    function sync() { if (mq.matches) { cards.forEach(function (c) { c.loading = 'eager'; }); lay(); start(); } else stop(); }
    if (mq.addEventListener) mq.addEventListener('change', sync); sync();
  })();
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
      if (s.done) return;
      var b = s.el.getBoundingClientRect(); if (!(b.top < vh * 0.9 && b.bottom > 0)) return;
      s.done = true;
      var tops = []; s.words.forEach(function (w) { var o = Math.round(w.parentNode.offsetTop); if (tops.indexOf(o) < 0) tops.push(o); }); tops.sort(function (a, b) { return a - b; });
      s.words.forEach(function (w) { var ln = tops.indexOf(Math.round(w.parentNode.offsetTop)); w.animate(LINE_K, { duration: 750, delay: ln * 60, easing: EZ, fill: 'backwards' }); });
      s.el.classList.add('is-in');
    });
    rises.forEach(function (r) {
      if (r.done) return;
      var b = r.el.getBoundingClientRect(); if (!(b.top < vh * 0.9 && b.bottom > 0)) return;
      r.done = true; r.el.animate(FOCUS_K, { duration: 700, delay: r.d, easing: EZ, fill: 'backwards' }); r.el.classList.add('is-in');
    });

    counts.forEach(function (c) {
      if (c.done) return;
      if (c.t0 === null) { var b = c.el.getBoundingClientRect(); if (b.top < vh * 0.88 && b.bottom > 0) c.t0 = t; else return; }
      var p = RM ? 1 : clamp((t - c.t0 - 150) / 1600), v = lerp(c.from, c.to, ease(p));
      c.el.textContent = c.dec ? v.toFixed(c.dec) : Math.round(v);
      if (p >= 1) c.done = true;
    });

    // film
    var fb = film.getBoundingClientRect(), sp = clamp(-fb.top / (fb.height - vh || 1)), fp = filmPos(sp), tgt = fp[0], k2 = 1 - Math.exp(-dt / 80);
    pos = RM ? tgt : lerp(pos, tgt, k2); if (Math.abs(pos - tgt) < 0.0005) pos = tgt;
    tour = RM ? fp[1] : lerp(tour, fp[1], k2); if (Math.abs(tour - fp[1]) < 0.0005) tour = fp[1];
    if (F.n && fb.bottom > 0) {
      var fi = posToFrame(pos), NT = TOUR.length, inTour = NT && Math.abs(pos - TOUR_K) < 0.002 && tour > 0 && tour < 1;
      var tj = 0, tw = 0;
      if (inTour) { var tu = tour * NT; tj = Math.min(NT - 1, Math.floor(tu)); tw = smooth(clamp((tu - tj - 0.4) / 0.6)); }
      else if (NT && Math.abs(pos - TOUR_K) < 0.002 && tour >= 1) { tj = NT - 1; tw = 1; inTour = true; }
      var key = Math.round(fi * 100) + (inTour ? '|' + tj + '|' + Math.round(tw * 300) : '');
      if (key !== F.drawn) {
        var i0 = Math.floor(fi), fr = fi - i0, a = near(i0), bb = near(Math.min(F.n - 1, i0 + 1));
        if (a >= 0) {
          if (inTour) {
            // film frame (cream) → slate → harbor blue → sage → cream, one roller pass each
            var base = tj === 0 ? F.imgs[a] : TOUR[tj - 1];
            if (!(base && base.complete && base.naturalWidth)) base = F.imgs[a];
            drawImg(base, 1); wipeImg(TOUR[tj], tw);
          } else { drawImg(F.imgs[a], 1); if (bb >= 0 && bb !== a && fr > 0.02) drawImg(F.imgs[bb], fr); }
          ctx.globalAlpha = 1; F.drawn = key;
        }
      }
      var ci = inTour ? (tw > 0.5 ? tj + 1 : tj) % NT : 0;
      colLis.forEach(function (li, j) { li.classList.toggle('on', j === ci); });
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
    var fTop = inFrame.getBoundingClientRect().top + 2;
    inBlocks.forEach(function (b, j) { var h = $('h3', b); if (h && h.getBoundingClientRect().top <= fTop) act = j; });

    inBlocks.forEach(function (b, j) { b.style.setProperty('--a', j === act ? 1 : 0); });
    inImgs.forEach(function (im, j) { var tg = j <= act ? 1 : 0; inS[j] = RM ? tg : lerp(inS[j], tg, 1 - Math.exp(-dt / 160)); if (Math.abs(inS[j] - tg) < 0.002) inS[j] = tg; im.style.setProperty('--s', inS[j].toFixed(4)); });
    inDots.forEach(function (d, j) { d.classList.toggle('on', j === act); });

    masks.forEach(function (m) { var v = m.kind === 'wide' ? prog(m.el, 0.98, 0.3) : prog(m.el, 0.95, 0.35), tg = 1 - ease(v); m.m = RM ? 0 : lerp(m.m, tg, k); m.el.style.setProperty('--m', m.m.toFixed(4)); });

    var sr = steps.getBoundingClientRect(), pl = clamp((vh * 0.6 - sr.top) / sr.height); steps.style.setProperty('--pl', pl.toFixed(4)); steps.style.setProperty('--po', clamp(pl * 10).toFixed(3));
    stepLis.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top + 46 < vh * 0.6); });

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
  var colPending = -1;
  function nameOf(b) { return b.dataset.n.split('|')[lang() === 'es' ? 1 : 0]; }
  function pickColor(n) {
    if (n === ci) return;
    var im = colImgs[n];
    if (im.loading === 'lazy') im.loading = 'eager';
    if (im.dataset.src && !im.getAttribute('src')) { im.src = im.dataset.src; }
    if (!im.complete) { picks.forEach(function (b, j) { b.setAttribute('aria-checked', j === n ? 'true' : 'false'); }); colPending = n; im.onload = im.onerror = function () { im.onload = im.onerror = null; if (colPending === n) pickColor(n); }; return; }
    colPending = -1;
    colImgs.forEach(function (im, j) { im.classList.remove('under'); if (j === ci) im.classList.add('under'); });
    if (colImgs[ci]) colImgs[ci].classList.remove('on'); colImgs[n].classList.add('on'); ci = n;
    picks.forEach(function (b, j) { b.setAttribute('aria-checked', j === n ? 'true' : 'false'); });
    if (colName) colName.textContent = nameOf(picks[n]);
  }
  picks.forEach(function (b, j) {
    b.addEventListener('click', function () { pickColor(j); });
    b.addEventListener('pointerenter', function () { var im = colImgs[j]; if (im && im.dataset.src && !im.getAttribute('src')) im.src = im.dataset.src; });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); var vis = picks.filter(function (x) { return x.offsetParent; }), at = vis.indexOf(b), nb = vis[(at + d + vis.length) % vis.length], n = picks.indexOf(nb); pickColor(n); nb.focus(); });
  });
  onLang.push(function () { if (colName) colName.textContent = nameOf(picks[ci]); showKept(); });
  var keepBtn = $('[data-keep-color]'); if (keepBtn) keepBtn.addEventListener('click', function () { kept = { b: picks[ci], c: picks[ci].style.getPropertyValue('--c') }; setService('exterior'); showKept(); });
  function showKept() { var el = $('.qc-color'); if (!kept) { el.hidden = true; return; } el.hidden = false; $('b', el).textContent = nameOf(kept.b); $('i', el).style.setProperty('--c', kept.c); }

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
  // Native dropdowns: familiar on every phone, one tap to open, readable at any size
  function field(id, label, options, sel, onChange) {
    var wrap = document.createElement('div'); wrap.className = 'qc-q';
    var lb = document.createElement('label'); lb.htmlFor = id; lb.textContent = label; wrap.appendChild(lb);
    var box = document.createElement('div'); box.className = 'qc-sel';
    var s = document.createElement('select'); s.id = id;
    options.forEach(function (o, i) { var op = document.createElement('option'); op.value = i; op.textContent = o; if (i === sel) op.selected = true; s.appendChild(op); });
    s.addEventListener('change', function () { onChange(+s.value); });
    box.appendChild(s); wrap.appendChild(box); return wrap;
  }
  function renderSvc() {
    svcBox.innerHTML = '';
    svcBox.appendChild(field('eq-svc', L('What do you need painted?', '¿Qué necesita pintar?'), SVC_KEYS.map(function (k) { return AR.SVC[k][lang()]; }), SVC_KEYS.indexOf(E.svc), function (i) { setService(SVC_KEYS[i]); var f = document.getElementById('eq-svc'); if (f) f.focus(); }));
  }
  function renderQs() {
    qBox.innerHTML = '';
    (AR.Q[E.svc] || []).forEach(function (q, qi) {
      var key = q[0], lb = qLabel(E.svc, key);
      if (E.pick[key] == null) E.pick[key] = 0;
      qBox.appendChild(field('eq' + qi, lb[lang() === 'es' ? 1 : 0], q[2].map(function (o) { return o[lang() === 'es' ? 1 : 0]; }), E.pick[key], function (i) { E.pick[key] = i; calc(); }));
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
