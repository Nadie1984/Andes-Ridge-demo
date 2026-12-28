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

  // Zones: the chosen town is painted orange on the map (phones also move closer to it)
  var zones = document.querySelector('.zones');
  if (zones) {
    var zin = zones.querySelector('.z-in'), cities = [].slice.call(zones.querySelectorAll('.z-city'));
    var marks = [].slice.call(document.querySelectorAll('#areas [data-z]')), current = null;
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
    var pick = function (id, zoom) {
      current = id;
      marks.forEach(function (m) {
        var on = m.dataset.z === id;
        if (m.tagName === 'BUTTON') m.setAttribute('aria-pressed', on ? 'true' : 'false'); else m.classList.toggle('on', on);
      });
      var c = id && cities.filter(function (i) { return i.dataset.z === id; })[0];
      if (c && zoom) {
        var S = 1.9, x = parseFloat(c.style.left) + parseFloat(c.style.width) / 2, y = parseFloat(c.style.top) + parseFloat(c.style.height) / 2 - 5;
        zin.style.setProperty('--zx', clamp(52.5 - S * x, 86 - 100 * S, 19) + '%');
        zin.style.setProperty('--zy', clamp(50 - S * y, 100 - 100 * S, 0) + '%');
      }
      zin.classList.toggle('zoom', !!(c && zoom));
    };
    var choose = function (id) {
      // The first tap on the town painted by default only moves closer
      var again = id === current && (zin.classList.contains('zoom') || matchMedia('(min-width:1024px)').matches);
      pick(again ? null : id, true);
    };
    zones.querySelector('.z-btns').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) choose(b.dataset.z); });
    // Tapping a town on the map works too
    zones.querySelector('.z-map').addEventListener('click', function (e) {
      var r = zin.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
      var hit = cities.filter(function (i) {
        var l = parseFloat(i.style.left), t = parseFloat(i.style.top);
        return x >= l && x <= l + parseFloat(i.style.width) && y >= t - 5 && y <= t + parseFloat(i.style.height);
      })[0];
      if (hit) choose(hit.dataset.z);
    });
    // The home town gets painted when the map comes into view
    if ('IntersectionObserver' in window) {
      var zio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        zio.disconnect();
        if (!current) pick('weaverville', false);
      }, { threshold: 0.5 });
      zio.observe(zones.querySelector('.z-map'));
    } else pick('weaverville', false);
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
