/* Bienvenida: forma de pago, panel opcional, cuenta de casas y mensajes de WhatsApp. */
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

  var gan = $('#gan'), house = '<svg viewBox="0 0 24 24"><path d="M12 2.5 1.5 11.6l1.6 1.8L5 11.8V21h5.5v-6h3v6H19v-9.2l1.9 1.6 1.6-1.8z"/></svg>';
  function count() {
    var g = +gan.value;
    $('#ganV').textContent = '$' + g.toLocaleString('en-US');
    all('.ans [data-c]').forEach(function (d) {
      var n = Math.ceil(+d.dataset.c / g);
      $('b', d).textContent = n + (n === 1 ? ' casa' : ' casas');
      $('.row', d).innerHTML = new Array(n + 1).join(house);
    });
  }
  gan.addEventListener('input', count);
  paint(); count();
})();
