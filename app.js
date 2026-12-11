// Andes Ridge demo — language switch + before/after sliders
(function () {
  var nodes = document.querySelectorAll('[data-es]');
  nodes.forEach(function (n) { n.dataset.en = n.innerHTML; });

  function setLang(lang) {
    nodes.forEach(function (n) { n.innerHTML = lang === 'es' ? n.dataset.es : n.dataset.en; });
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
    });
    try { localStorage.setItem('ar-lang', lang); } catch (e) {}
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang); });
  });
  var q = new URLSearchParams(location.search).get('lang');
  var saved = null; try { saved = localStorage.getItem('ar-lang'); } catch (e) {}
  if (q === 'es' || (!q && saved === 'es')) setLang('es');

  document.querySelectorAll('.ba').forEach(function (ba) {
    var r = ba.querySelector('input');
    var set = function () { ba.style.setProperty('--pos', r.value + '%'); };
    r.addEventListener('input', set); set();
  });
})();

// ===== Inner pages (Fase 3 v3)
(function () {
  function lang() { return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  // Demo: call / WhatsApp buttons show a notice instead of calling
  document.querySelectorAll('.demo-call').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      toast(lang() === 'es' ? 'Demo: en un sitio real esto llamaría o abriría WhatsApp al (828) 555-0147.' : 'Demo: on a real site this would call or open WhatsApp at (828) 555-0147.');
    });
  });
  // Gallery filters
  var fb = document.querySelectorAll('.fbtn');
  fb.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.f, shown = 0;
      fb.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.gcard').forEach(function (c) {
        var on = f === 'all' || c.dataset.cat === f; c.hidden = !on; if (on) shown++;
      });
      var em = document.querySelector('.empty'); if (em) em.hidden = shown > 0;
    });
  });
  // Reviews: original English with "see translation" in Spanish
  function resetReviews() {
    document.querySelectorAll('.rev').forEach(function (r) {
      var p = r.querySelector('.rtxt'), b = r.querySelector('.trbtn'); if (!p || !b) return;
      p.textContent = '“' + p.dataset.orig + '”'; p.dataset.state = 'orig'; b.textContent = 'Ver traducción';
    });
  }
  document.querySelectorAll('.trbtn').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.parentNode.querySelector('.rtxt'), tr = p.dataset.state !== 'tr';
      p.textContent = '“' + (tr ? p.dataset.tr : p.dataset.orig) + '”'; p.dataset.state = tr ? 'tr' : 'orig';
      b.textContent = tr ? 'Ver original' : 'Ver traducción';
    });
  });
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', resetReviews); });
  resetReviews();
  // Quote form (demo): validate, remember first name, go to thank-you page
  var form = document.querySelector('form.qform:not(.bk-form)');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault(); var ok = true;
    form.querySelectorAll('[required]').forEach(function (i) { var bad = !i.value.trim(); i.classList.toggle('err', bad); if (bad) ok = false; });
    if (!ok) { toast(lang() === 'es' ? 'Por favor complete su nombre y teléfono.' : 'Please add your name and phone.'); return; }
    try { sessionStorage.setItem('ar-name', form.name.value.trim().split(' ')[0]); } catch (x) {}
    if (window.AR && AR.addLead) { var sv = ['interior','exterior','cabinets','deck','drywall','interior'][form.service.selectedIndex] || 'interior';
      AR.addLead({ name: form.name.value.trim(), town: (form.zip.value.trim() || '—'), service: sv, detail: form.size.value.trim(), est: null, source: 'web', status: 'nueva', phone: form.phone.value.trim(),
        msg: form.msg.value.trim() || 'Quote request form', sum: 'Llenó el formulario de cotización (' + AR.SVC[sv].es.toLowerCase() + (form.size.value.trim() ? ', ' + form.size.value.trim() : '') + ').' + (form.msg.value.trim() ? ' Mensaje: “' + form.msg.value.trim() + '”.' : '') }); }
    location.href = 'thanks.html';
  });
  var tn = document.querySelector('.tname');
  if (tn) { var n = null; try { n = sessionStorage.getItem('ar-name'); } catch (x) {} if (n) tn.textContent = ', ' + n; }
})();
