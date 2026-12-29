// Andes Ridge — Essential, style 3: buttons, titles, reveals, page curtain and the brush cursor
(function () {
  var root = document.documentElement, anim = root.classList.contains('anim');
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // ----- Buttons: words that roll + a circle with an arrow (or the button's own icon)
  var ARROW = '<svg class="b-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  function dress(btn) {
    var label = btn.querySelector('.b-l');
    if (!label) {
      var ico = btn.querySelector('svg'), t = document.createElement('span'), i = document.createElement('span');
      label = document.createElement('span'); label.className = 'b-l';
      if (ico) ico.remove();
      while (btn.firstChild) label.appendChild(btn.firstChild);
      t.className = 'b-t'; t.appendChild(label); t.insertAdjacentHTML('beforeend', '<span class="b-d" aria-hidden="true"></span>');
      i.className = 'b-i'; i.setAttribute('aria-hidden', 'true');
      if (ico) i.appendChild(ico); else i.innerHTML = ARROW;
      btn.appendChild(t); btn.appendChild(i); btn.classList.add('b');
    }
    var text = label.textContent.trim();
    btn.querySelector('.b-d').textContent = text;
    btn.classList.toggle('b-long', text.length > 27);
  }
  var buttons = document.body.classList.contains('rvp') ? [] : all('.btn');

  // ----- Titles: the last words in tomato
  var titles = all('main h1, main h2').filter(function (h) { return !h.querySelector('span') && h.textContent.trim() && !h.closest('.rvp-card,.bk-done,.aic'); });
  function tint(h) {
    if (h.querySelector('em,.hl')) return;
    var w = h.textContent.trim().split(/\s+/), n = Math.ceil(w.length / 3);
    if (w.length < 2) return;
    h.textContent = w.slice(0, -n).join(' ') + ' ';
    var s = document.createElement('span'); s.className = 'hl'; s.textContent = w.slice(-n).join(' ');
    h.appendChild(s);
  }
  function refresh() { buttons.forEach(dress); titles.forEach(tint); }
  refresh();
  // app.js writes the plain texts again when the language changes
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['lang'] });

  // ----- Letter by letter
  function light(h, wait) {
    h.classList.remove('t-wait');
    var before = h.innerHTML, letters = [];
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 1) return walk(c);
        if (c.nodeType !== 3) return;
        var f = document.createDocumentFragment();
        c.textContent.split('').forEach(function (l) {
          if (!l.trim()) return f.appendChild(document.createTextNode(l));
          var s = document.createElement('span'); s.className = 'ch'; s.textContent = l; letters.push(s); f.appendChild(s);
        });
        n.replaceChild(f, c);
      });
    })(h);
    var step = Math.min(38, 950 / letters.length);
    letters.forEach(function (s, i) { s.style.animationDelay = wait + i * step + 'ms'; });
    h.classList.add('rdy');
    // Back to plain text at the end, unless the language changed meanwhile
    setTimeout(function () { if (h.querySelector('.ch')) h.innerHTML = before; }, wait + step * letters.length + 700);
  }

  // ----- Steps: the line fills while you scroll
  var steps = document.querySelector('.how .steps'), lis = steps ? all('li', steps) : [];
  function fill() {
    var r = steps.getBoundingClientRect(), vh = innerHeight, wide = innerWidth >= 1024;
    var p = wide ? (vh * .85 - r.top) / (vh * .5) : (vh * .62 - r.top) / r.height;
    p = clamp(p, 0, 1) * (lis.length - 1);
    lis.forEach(function (li, i) { li.style.setProperty('--p', clamp(p - i, 0, 1)); li.classList.toggle('lit', p >= i - .02 && (i > 0 || p > 0)); });
  }

  if (!anim || !('IntersectionObserver' in window)) {
    root.classList.remove('anim'); lis.forEach(function (li) { li.classList.add('lit'); });
  } else {
    if (steps) { addEventListener('scroll', fill, { passive: true }); addEventListener('resize', fill); fill(); }
    var first = root.classList.contains('pt-in') ? 1050 : 250;
    var tops = all('.hero h1, .phead h1');
    tops.forEach(function (h) { light(h, first); });
    all('.hero .lead, .hero .ctas, .hero small, .phead .lead, .phead p:not(.lead), .phead .ctas').forEach(function (e, i) {
      e.classList.add('rise'); e.style.setProperty('--d', (first + 350 + i * 110) / 1000 + 's');
      requestAnimationFrame(function () { requestAnimationFrame(function () { e.classList.add('in'); }); });
      setTimeout(function () { e.classList.add('end'); }, first + 1800 + i * 110);
    });

    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting && x.boundingClientRect.top > 0) return;
        var e = x.target; io.unobserve(e);
        if (e.classList.contains('t-wait')) return light(e, 60);
        e.classList.add('in');
        setTimeout(function () { e.classList.add('end'); }, 2100);
      });
    }, { rootMargin: '0px 0px -9% 0px', threshold: 0 });
    var add = function (sel, cls) {
      all(sel).forEach(function (e) {
        if (e.classList.contains('in') || e.closest('[hidden]')) return;
        var k = [].indexOf.call(e.parentNode.children, e);
        e.classList.add(cls); if (cls !== 't-wait') e.style.setProperty('--d', (k % 4) * .08 + 's');
        io.observe(e);
      });
    };
    titles.forEach(function (h) { if (tops.indexOf(h) < 0 && !h.closest('.book,.qform')) { h.classList.add('t-wait'); io.observe(h); } });
    add('.sec-head .lead, .z-head .lead, .trust>p, .trust li, .svc h3, .svc p, .extras, .ba-cap, .steps h3, .steps p, .why-grid h3, .why-grid p, .brands .lead, .logo-slot, .about-grid p, .about-grid .link, .rating, .rev, .z-btns, .cta p, .cta .ctas, .cta-band .ctas, .svc-txt .lead, .svc-txt .inc-h, .checks li, .svc-txt .btn, .path, .bar, .promise p, .faq summary, .ftr .cols>div', 'rise');
    add('.svc img, .ba, .about-img, .svc-img, .z-map', 'wipe');
    add('.why-grid>div, .faq details, .svc-row:not(:last-child)', 'draw');
    add('.ftr-word', 'word');
    // Keyboard users never land on something still hidden
    document.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) for (var n = e.target; n && n !== document.body; n = n.parentElement) if (n.matches('.rise,.wipe')) n.classList.add('in', 'end'); });
  }

  // ----- Page curtain on the way out
  function page(a) {
    if (!a || a.target || a.hasAttribute('download') || a.classList.contains('demo-call')) return null;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname || /(deluxe|welcome|panel|review\.)/.test(u.pathname) || !/(\.html|\/)$/.test(u.pathname)) return null;
    return u;
  }
  if (anim) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var u = page(e.target.closest('a[href]')); if (!u) return;
      e.preventDefault();
      try { sessionStorage.setItem('ar-pt', '1'); } catch (x) {}
      root.classList.remove('pt-in'); root.classList.add('pt-out');
      setTimeout(function () { location.href = u.href; }, 720);
    });
    // Back button: the browser may show this page as it was left, with the curtain down
    addEventListener('pageshow', function (e) { if (e.persisted) root.classList.remove('pt-out', 'pt-in'); });
    setTimeout(function () { root.classList.remove('pt-in'); }, 1900);
  }

  // ----- The brush: it follows the mouse, leans with the movement and drips when it goes fast
  if (!anim || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var brush = document.createElement('div'); brush.className = 'brush'; brush.setAttribute('aria-hidden', 'true');
  brush.innerHTML = '<svg viewBox="0 0 58 92" stroke="#1B1A16" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
    '<path fill="#F2C66A" d="M11 34V12q3-5 6-3 3-8 7-3 4-6 8-1 4-4 7 2 5-2 8 5v22z"/>' +
    '<path fill="#F0702A" d="M11 24V12q3-5 6-3 3-8 7-3 4-6 8-1 4-4 7 2 5-2 8 5v13q-3 4-6 0-2-3-5 1-2 3-5-1-3-3-6 1-3 4-6 0-2-3-4-1-3 2-5-2z"/>' +
    '<g class="drip"><path fill="#F0702A" stroke="none" d="M36.5 22h5v8q0 3-2.500 3t-2.500-3z"/></g>' +
    '<path fill="#F5EFE4" d="M9 34h40v11H9z"/><path stroke-width="1.800" d="M16 39.500h26"/>' +
    '<path fill="#17332A" d="M9 45h40q0 9-10 12-4 2-4.500 7l1.500 18q0 8-7 8t-7-8l1.500-18Q23 59 19 57 9 54 9 45z"/>' +
    '<circle cx="29" cy="82" r="2" fill="#F5EFE4" stroke="none"/></svg>';
  var cv = document.createElement('canvas'); cv.className = 'drops'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv); document.body.appendChild(brush);
  var g = cv.getContext('2d'), dpr = 1, W = 0, H = 0;
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  size(); addEventListener('resize', size);

  var COL = ['#F0702A', '#E0532F', '#F5822E'], drops = [], x = 0, y = 0, lx = 0, ly = 0, lt = 0, lean = 0, aim = 0, owed = 0, running = false, prev = 0;
  function place() { brush.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + (-34 + lean) + 'deg)'; }
  function spill(vx, vy, speed) {
    owed += Math.min(1.6, (speed - .9) * .55);
    while (owed >= 1 && drops.length < 90) {
      owed--;
      var k = Math.random();
      drops.push({ x: x + (Math.random() - .5) * 22, y: y + Math.random() * 10, vx: vx * 130 * Math.random() + (Math.random() - .5) * 90, vy: vy * 90 * Math.random() - 40 * Math.random(), r: 1.6 + k * k * 5.4, age: 0, life: .7 + Math.random() * .5, c: COL[Math.random() * 3 | 0] });
    }
  }
  function draw(t) {
    var dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t;
    aim *= Math.pow(.02, dt); lean += (aim - lean) * Math.min(1, dt * 13); place();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    drops = drops.filter(function (d) { return (d.age += dt) < d.life && d.y < H + 20; });
    drops.forEach(function (d) {
      d.vy += 1150 * dt; d.vx *= 1 - 1.6 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      var left = 1 - d.age / d.life, r = d.r * (.55 + .45 * left), sp = Math.hypot(d.vx, d.vy), long = 1 + Math.min(1.5, sp / 520);
      g.save(); g.globalAlpha = Math.min(1, left * 3); g.fillStyle = d.c; g.translate(d.x, d.y); g.rotate(Math.atan2(d.vy, d.vx));
      // a drop: round in front, thin tail behind
      g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-r * long, r * .55, -r * 2 * long, 0); g.quadraticCurveTo(-r * long, -r * .55, 0, -r); g.fill(); g.restore();
    });
    if (drops.length || Math.abs(lean) > .1 || Math.abs(aim) > .1) requestAnimationFrame(draw); else { running = false; g.clearRect(0, 0, W, H); }
  }
  function wake() { if (!running) { running = true; prev = performance.now(); requestAnimationFrame(draw); } }
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') { root.classList.remove('brush-on'); brush.classList.remove('show'); return; }
    x = e.clientX; y = e.clientY;
    if (!brush.classList.contains('show')) { root.classList.add('brush-on'); brush.classList.add('show'); lx = x; ly = y; lt = e.timeStamp; }
    var dt = e.timeStamp - lt;
    if (dt > 0) {
      var vx = (x - lx) / Math.max(dt, 4), vy = (y - ly) / Math.max(dt, 4), sp = Math.hypot(vx, vy);
      aim = clamp(vx * 16, -38, 38); if (sp > .9 && dt < 120) spill(clamp(vx, -4, 4), clamp(vy, -4, 4), sp);
      lx = x; ly = y; lt = e.timeStamp;
    }
    place(); wake();
    var t = e.target;
    root.classList.toggle('typing', !!t.closest && !!t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select'));
    brush.classList.toggle('over', !!t.closest && !!t.closest('a,button,summary,label,[type=range]'));
  }, { passive: true });
  addEventListener('pointerdown', function () { brush.classList.add('press'); });
  addEventListener('pointerup', function () { brush.classList.remove('press'); });
  root.addEventListener('mouseleave', function () { brush.classList.remove('show'); });
})();
