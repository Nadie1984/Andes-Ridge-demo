/* Bienvenida: forma de pago, panel opcional, reloj del día y mensajes de WhatsApp. */
(function () {
  var WA = 'https://wa.me/19802759399?text=', PANEL = 79.90;
  var P = {
    esencial: { n: 'Esencial', was: 1489.50, one: 989.50, first: 395.50, rest: 297, mo: 68.90 },
    deluxe: { n: 'Deluxe', was: 3486.50, one: 2489.50, first: 995.50, rest: 747, mo: 98.90 }
  };
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function usd(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function split(n) { var s = usd(n).split('.'); return s[0] + '<small>.' + s[1] + '</small>'; }
  function wa(a, t) { a.href = WA + encodeURIComponent(t); }

  function paint() {
    var three = $('input[name=pay]:checked').value === '3', plus = $('input[name=pan]:checked').value === '1';
    all('.plan').forEach(function (c) {
      var p = P[c.dataset.plan]; if (!p) return;
      $('.big', c).innerHTML = split(three ? p.first : p.one);
      $('.then', c).textContent = three ? 'para partir, y 2 pagos más de ' + usd(p.rest) : 'una sola vez';
      $('.was', c).innerHTML = 'Fundador: total ' + usd(p.one) + ' <s><span class="vh">precio normal </span>' + usd(p.was) + '</s>';
      $('.mo', c).textContent = 'Más ' + usd(p.mo + (plus ? PANEL : 0)) + ' al mes' + (plus ? ', con panel cuando esté listo' : ' desde que se publica');
      all('[data-plan=' + c.dataset.plan + '] [data-wa],[data-wa=' + c.dataset.plan + ']').forEach(function (a) { wa(a, 'Hola Pedro, vi la demo y me interesa el sitio ' + p.n + (plus ? ' con el panel del pintor' : '') + ', con precio fundador, en ' + (three ? '3 pagos' : 'un solo pago') + '. ¿Podemos hablar?'); });
    });
  }
  all('[data-wa=hola]').forEach(function (a) { wa(a, 'Hola Pedro, vi la demo de sitios web para pintores y quiero saber más.'); });
  all('[data-wa=panel]').forEach(function (a) { wa(a, 'Hola Pedro, me interesa el panel del pintor. ¿Me avisa cuando esté listo?'); });
  all('input[name=pay],input[name=pan]').forEach(function (i) { i.addEventListener('change', paint); });

  // El día del pintor: el reloj avanza de 6 am a 10 pm y se detiene en cada momento
  var box = $('.clock'), items = all('.clock li'), dots = all('.ev'), raf = 0;
  var stops = items.map(function (l) { return +l.dataset.h; }), START = 6, END = 22, MOVE = 850;
  var phone = matchMedia('(max-width:639px)');  // en celular: una tarjeta a la vez, con más tiempo para leer
  function hhmm(h) {
    var m = Math.round(h * 12) * 5, H = Math.floor(m / 60);
    return (H % 12 || 12) + ':' + ('0' + m % 60).slice(-2) + (H < 12 ? ' am' : ' pm');
  }
  function show(h) {
    var min = 0, last = -1;
    items.forEach(function (l, i) {
      var on = h >= stops[i] - 0.001;
      if (on) { min += +l.dataset.m; last = i; }
      l.classList.toggle('on', on); dots[i].classList.toggle('on', on);
    });
    items.forEach(function (l, i) { l.classList.toggle('now', i === last && (h < END || phone.matches)); });
    $('.run').style.strokeDashoffset = 100 - (h - START) / (END - START) * 100;
    $('#hand').setAttribute('transform', 'rotate(' + (h - 12) * 15 + ' 160 160)');
    $('#hour').textContent = last >= 0 && Math.abs(h - stops[last]) < 0.01 ? $('time', items[last]).textContent : hhmm(h);
    $('#mood').textContent = h < 8 ? 'Empieza el día' : h < 17.5 ? 'Usted pinta' : 'Usted descansa';
    box.classList.toggle('night', h >= 19);
    all('.savedN').forEach(function (n) { n.textContent = (min >= 60 ? Math.floor(min / 60) + ' h ' : '') + min % 60 + ' min'; });
  }
  function play() {
    cancelAnimationFrame(raf);
    var way = [START].concat(stops, END), t0 = 0, HOLD = phone.matches ? 1900 : 950;
    raf = requestAnimationFrame(function tick(t) {
      t0 = t0 || t;
      var e = t - t0, i = Math.floor(e / (MOVE + HOLD));
      if (i >= way.length - 1) { show(END); return; }
      var k = Math.min(1, (e - i * (MOVE + HOLD)) / MOVE); k = k * k * (3 - 2 * k);
      show(way[i] + (way[i + 1] - way[i]) * k);
      raf = requestAnimationFrame(tick);
    });
  }
  $('#again').addEventListener('click', play);
  show(END);
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var io = new IntersectionObserver(function (x) { if (x[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.35 });
    io.observe(box);
  }
  paint();
})();
