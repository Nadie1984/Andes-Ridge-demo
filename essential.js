// Andes Ridge — Essential version only: phone menu + before/after hint
(function () {
  var burger = document.querySelector('.burger'), nav = document.querySelector('.nav');
  function es() { return document.documentElement.lang === 'es'; }
  if (burger && nav) {
    nav.id = nav.id || 'menu';
    burger.setAttribute('aria-controls', nav.id);
    var isOpen = function () { return nav.classList.contains('open'); };
    var menu = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? (es() ? 'Cerrar menú' : 'Close menu') : (es() ? 'Abrir menú' : 'Open menu'));
    };
    menu(false);
    burger.addEventListener('click', function () { menu(!isOpen()); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    document.addEventListener('click', function (e) { if (isOpen() && !e.target.closest('.hdr')) menu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { menu(false); burger.focus(); } });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { menu(isOpen()); }); });
  }

  // Once reading starts, the chat button shrinks to its icon so it never covers text
  var root = document.documentElement;
  var onScroll = function () { root.classList.toggle('scrolled', window.scrollY > 220); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var chat = document.querySelector('.chat');
  if (chat) {
    var label = function () { var t = chat.querySelector('span'); if (t) chat.setAttribute('aria-label', t.textContent); };
    label();
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', label); });
  }

  // Cover: start painting the house once both photos are ready
  var pic = document.querySelector('.hero-pic');
  if (pic) {
    var go = function () { pic.classList.add('go'); };
    Promise.all([].map.call(pic.querySelectorAll('img'), function (i) { return i.decode().catch(function () {}); })).then(go);
    setTimeout(go, 4000);
  }

  // Zones: the chosen town is painted orange and the map moves closer to it.
  // Mouse: on hover, over the town or its button. Touch and keyboard: on tap or Enter.
  var zones = document.querySelector('.zones');
  if (zones) {
    var S = 1.9, zmap = zones.querySelector('.z-map'), zin = zones.querySelector('.z-in');
    var marks = [].slice.call(document.querySelectorAll('#areas [data-z]')), boxes = {}, current = null, near = null;
    [].forEach.call(zones.querySelectorAll('.z-city'), function (i) {
      var s = i.style;
      boxes[i.dataset.z] = { l: parseFloat(s.left), t: parseFloat(s.top), w: parseFloat(s.width), h: parseFloat(s.height) };
    });
    var wide = matchMedia('(min-width:1024px)');
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
    // Where the picture goes for each town, in % of its own size. In place: the town grows
    // where it is, so it stays under the mouse. Otherwise it moves to the middle of the frame.
    var shift = function (b, inPlace) {
      var x = b.l + b.w / 2, y = b.t + b.h / 2;
      if (inPlace) return { x: x * (1 - S), y: (y < 20 ? 4 : y) * (1 - S) };
      return { x: clamp(52.5 - S * x, 86 - 100 * S, 19), y: clamp(50 - S * (y - 5), 100 - 100 * S, 0) };
    };
    var pick = function (id) {
      current = id;
      marks.forEach(function (m) {
        var on = m.dataset.z === id;
        if (m.tagName === 'BUTTON') m.setAttribute('aria-pressed', on ? 'true' : 'false'); else m.classList.toggle('on', on);
      });
    };
    var zoom = function (id, inPlace) {
      near = id ? { id: id, at: shift(boxes[id], inPlace) } : null;
      if (near) { zin.style.setProperty('--zx', near.at.x + '%'); zin.style.setProperty('--zy', near.at.y + '%'); }
      zin.classList.toggle('zoom', !!near);
    };
    var inside = function (b, x, y) { return x >= b.l && x <= b.l + b.w && y >= b.t - 5 && y <= b.t + b.h; };
    // Town under a point of the screen. The town already close is checked first, at its big size.
    var townAt = function (e) {
      var r = zmap.getBoundingClientRect(), x = (e.clientX - r.left - zin.offsetLeft) / zin.offsetWidth * 100, y = (e.clientY - r.top) / zin.offsetHeight * 100;
      if (near && inside(boxes[near.id], (x - near.at.x) / S, (y - near.at.y) / S)) return near.id;
      return Object.keys(boxes).filter(function (k) { return inside(boxes[k], x, y); })[0] || null;
    };

    // A short wait, so crossing the map quickly does not shake it
    var wait, target = null;
    var hover = function (id) {
      if (id === target) return;
      target = id; clearTimeout(wait);
      wait = setTimeout(function () { if (id) pick(id); zoom(id, true); }, id ? 90 : 160);
    };
    zones.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var b = e.target.closest('.z-btns button');
      if (b) hover(b.dataset.z);
      else if (e.target.closest('.z-map')) hover(townAt(e));
    });
    zones.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover(null); });

    var pointer = '';
    zones.addEventListener('pointerdown', function (e) { pointer = e.pointerType; });
    zones.addEventListener('click', function (e) {
      var b = e.target.closest('.z-btns button'), id = b ? b.dataset.z : e.target.closest('.z-map') ? townAt(e) : null;
      if (!id) return;
      clearTimeout(wait);
      if (e.detail && pointer === 'mouse') { target = id; pick(id); zoom(id, true); return; }
      // Tap or Enter again on the same town: back to the whole map
      var again = near && near.id === id;
      target = null; pick(again ? null : id); zoom(again ? null : id, wide.matches);
    });

    // The home town gets painted when the map comes into view
    if ('IntersectionObserver' in window) {
      var zio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        zio.disconnect();
        if (!current) pick('weaverville');
      }, { threshold: 0.5 });
      zio.observe(zmap);
    } else pick('weaverville');
  }

  // The first slider moves once by itself, to show that it can be dragged
  var ba = document.querySelector('.ba'), r = ba && ba.querySelector('input');
  if (!r || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var stopped = false;
  ['pointerdown', 'keydown', 'input'].forEach(function (ev) { r.addEventListener(ev, function () { stopped = true; }); });
  var io = new IntersectionObserver(function (en) {
    if (!en[0].isIntersecting) return;
    io.disconnect();
    var t0 = null;
    requestAnimationFrame(function step(t) {
      if (stopped) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1800);
      var v = 50 + 24 * Math.sin(p * Math.PI * 2) * (1 - p);
      ba.style.setProperty('--pos', (p < 1 ? v : 50) + '%');
      if (p < 1) requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  io.observe(ba);
})();
