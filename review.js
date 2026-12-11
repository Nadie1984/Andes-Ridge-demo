// Andes Ridge demo — customer review page (reached from the automatic review request)
(function () {
  'use strict';
  var L = AR.L, q = new URLSearchParams(location.search);
  var name = (q.get('n') || 'Mike').replace(/[^\p{L} '&-]/gu, '').slice(0, 30);
  var svc = AR.SVC[q.get('s')] ? q.get('s') : 'deck', town = (q.get('t') || 'Woodfin').replace(/[^\p{L} -]/gu, '').slice(0, 30), jobId = q.get('j');
  var rating = 0, picked = [];
  var TAGS = [
    ['On time', 'Puntuales', 'showed up on time every day'],
    ['Clean & tidy', 'Limpios y ordenados', 'left everything clean at the end of each day'],
    ['Great communication', 'Buena comunicación', 'kept us informed the whole time'],
    ['Fair price', 'Precio justo', 'the price was fair and exactly as quoted'],
    ['Beautiful finish', 'Terminación impecable', 'the finish looks beautiful'],
    ['Friendly crew', 'Equipo amable', 'the crew was friendly and respectful']
  ];
  var $ = function (s) { return document.querySelector(s); };
  function job() { return AR.SVC[svc][AR.lang()] + ' · ' + town; }
  function show(n) { document.querySelectorAll('.rv-step').forEach(function (s) { s.hidden = s.dataset.step != n; }); window.scrollTo(0, 0); }
  function paint() {
    $('.rv-name').textContent = name.split(' ')[0];
    $('.rv-job').textContent = job();
    if (rating) {
      $('.rv-stars-sm').textContent = '★★★★★'.slice(0, rating) + '☆☆☆☆☆'.slice(0, 5 - rating);
      $('.rv-h2').textContent = rating >= 4 ? L('Wonderful, thank you!', '¡Qué bueno, gracias!') : L('Thanks for your honesty.', 'Gracias por su sinceridad.');
      $('.rv-sorry').hidden = rating > 3;
    }
    var box = $('.rv-tags'); box.innerHTML = '';
    TAGS.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t[AR.lang() === 'es' ? 1 : 0];
      b.setAttribute('aria-pressed', picked.indexOf(i) > -1 ? 'true' : 'false');
      b.addEventListener('click', function () { var k = picked.indexOf(i); if (k > -1) picked.splice(k, 1); else picked.push(i); paint(); });
      box.appendChild(b);
    });
    $('#rv-text').placeholder = L('Tell other homeowners about your experience…', 'Cuéntele a otros dueños de casa cómo le fue…');
  }
  document.querySelectorAll('.stars button').forEach(function (b) {
    b.addEventListener('mouseenter', function () { hl(+b.dataset.v); });
    b.addEventListener('mouseleave', function () { hl(rating); });
    b.addEventListener('click', function () { rating = +b.dataset.v; hl(rating); b.setAttribute('aria-checked', 'true'); setTimeout(function () { paint(); show(2); }, 350); });
  });
  function hl(n) { document.querySelectorAll('.stars button').forEach(function (b) { b.classList.toggle('on', +b.dataset.v <= n); }); }

  // "AI" drafts the review in the customer's language, from the chosen tags
  $('.rv-ai').addEventListener('click', function () {
    var ta = $('#rv-text'), btn = this, es = AR.lang() === 'es';
    var bits = (picked.length ? picked : [4, 1]).map(function (i) { return TAGS[i][2]; });
    var s = AR.SVC[svc].en.toLowerCase();
    var txt;
    if (es) {
      var esBits = (picked.length ? picked : [4, 1]).map(function (i) { return TAGS[i][1].toLowerCase(); });
      txt = rating >= 4
        ? 'Contratamos a Andes Ridge para ' + AR.SVC[svc].es.toLowerCase() + ' en ' + town + ' y quedamos muy contentos. Destaco: ' + esBits.join(', ') + '. ¡Los recomiendo!'
        : 'Contratamos a Andes Ridge para ' + AR.SVC[svc].es.toLowerCase() + ' en ' + town + '. Lo bueno: ' + esBits.join(', ') + '. Hubo algunos detalles por mejorar.';
    } else {
      txt = rating >= 4
        ? 'We hired Andes Ridge for ' + s + ' in ' + town + ' and couldn’t be happier. The team ' + bits.join(', and ') + '. Highly recommend!'
        : 'We hired Andes Ridge for ' + s + ' in ' + town + '. On the plus side, the team ' + bits.join(' and ') + '. A few things could have gone smoother.';
    }
    btn.disabled = true; ta.value = ''; var i = 0;
    var iv = setInterval(function () { ta.value = txt.slice(0, i += 3); if (i >= txt.length) { ta.value = txt; clearInterval(iv); btn.disabled = false; ta.focus(); } }, 18);
  });

  function finish(where) {
    var text = $('#rv-text').value.trim();
    var db = AR.load(), j = db.jobs.filter(function (x) { return x.id === jobId; })[0];
    if (!j) { j = { id: 'NJ' + Date.now(), name: name, town: town, service: svc, finished: AR.dayISO(-1), sent: AR.dayISO(-1) }; db.jobs.unshift(j); }
    j.status = 'recibida'; j.stars = rating; j.text = text || '(sin texto)'; j.textEs = AR.lang() === 'es' ? null : null; j.private = where === 'private'; j.isNew = true; j.lang = AR.lang();
    AR.save(db);
    $('.rv-done-txt').textContent = where === 'google'
      ? L('On a real site, Google opens now with your review already copied, so you just paste and post.', 'En un sitio real, ahora se abre Google con su reseña ya copiada: solo la pega y publica.')
      : L('Your message went straight to José. He reads every one.', 'Su mensaje le llegó directo a José. Él lee cada uno.');
    show(3);
  }
  $('.rv-google').addEventListener('click', function () { finish('google'); });
  $('.rv-private').addEventListener('click', function () { finish('private'); });
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(paint, 0); }); });
  paint();
})();
