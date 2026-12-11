// Andes Ridge demo — Panel del pintor (solo español). Datos de ejemplo, todo simulado.
(function () {
  'use strict';
  var db = AR.load(), esc = AR.esc, money = AR.money, toast = AR.toast;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var SVC = function (k) { return (AR.SVC[k] || AR.SVC.interior).es; };
  var SRC = { chat: 'Chat con IA', form: 'Formulario', web: 'Sitio web', phone: 'Llamada / WhatsApp', google: 'Google' };
  var ST = { nueva: ['Nuevo', 'st-new'], visita: ['Visita agendada', 'st-visit'], enviada: ['Cotización enviada', 'st-sent'], ganada: ['Ganado', 'st-won'], perdida: ['Perdido', 'st-lost'] };
  function save() { AR.save(db); badges(); }
  function first(n) { return String(n).split(/[ &]/)[0]; }
  function rel(iso) {
    var d = Math.round((new Date(AR.dayISO(0)) - new Date(iso)) / 864e5);
    return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días';
  }
  function dayName(iso) {
    var d = Math.round((new Date(iso) - new Date(AR.dayISO(0))) / 864e5);
    var s = AR.fmtDay(iso, 'es'); s = s.charAt(0).toUpperCase() + s.slice(1).replace(' De ', ' de ');
    return d === 0 ? 'Hoy · ' + s : d === 1 ? 'Mañana · ' + s : s;
  }
  function range(e) { return e && e[0] ? money(e[0]) + ' – ' + money(e[1]) : 'Por cotizar'; }
  function stars(n) { return '<span class="pn-stars" aria-label="' + n + ' de 5 estrellas">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(0, 5 - n) + '</i></span>'; }
  function modal(html) { $('.pn-modal-body').innerHTML = html; $('.pn-modal').hidden = false; document.body.classList.add('aic-open'); }
  function closeModal() { $('.pn-modal').hidden = true; document.body.classList.remove('aic-open'); }
  $('.pn-modal-x').addEventListener('click', closeModal);
  $('.pn-modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  function sms(title, en, es) {
    return '<div class="sms"><span class="sms-h">' + title + '</span><p class="sms-txt">' + esc(en) + '</p>' + (es ? '<p class="sms-tr"><b>En español:</b> ' + esc(es) + '</p>' : '') + '</div>';
  }

  // ---------- tabs ----------
  var tabs = document.querySelectorAll('.pn-tabs button');
  function go(t) {
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === t ? 'true' : 'false'); });
    document.querySelectorAll('.pn-sec').forEach(function (s) { s.hidden = s.id !== 't-' + t; });
    R[t](); window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + t); } catch (e) {}
  }
  tabs.forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.tab); }); });
  document.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); } });
  function badges() {
    var n = db.leads.filter(function (l) { return l.status === 'nueva'; }).length;
    var r = db.jobs.filter(function (j) { return j.status === 'recibida' && !j.reply; }).length;
    $('[data-badge=clientes]').textContent = n || ''; $('[data-badge=resenas]').textContent = r || '';
  }

  var R = {};

  // ================= HOY =================
  R.hoy = function () {
    var h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    var nuevos = db.leads.filter(function (l) { return l.status === 'nueva'; });
    var hoyV = db.visits.filter(function (v) { return v.date === AR.dayISO(0); }).sort(function (a, b) { return tm(a.time) - tm(b.time); });
    var porCerrar = db.leads.filter(function (l) { return l.status === 'enviada'; });
    var sinResp = db.jobs.filter(function (j) { return j.status === 'recibida' && !j.reply; });
    var big = nuevos.slice().sort(function (a, b) { return (b.est ? b.est[1] : 0) - (a.est ? a.est[1] : 0); })[0];

    var resumen = 'Hoy tiene <b>' + hoyV.length + (hoyV.length === 1 ? ' visita' : ' visitas') + '</b>' + (hoyV[0] ? ', la primera a las ' + hoyV[0].time + ' con ' + esc(hoyV[0].name) : '') + '. ' +
      (nuevos.length === 1 ? 'Llegó <b>1 cliente nuevo</b>' : 'Llegaron <b>' + nuevos.length + ' clientes nuevos</b>') + (big ? '; le conviene llamar primero a <b>' + esc(big.name) + '</b> (' + SVC(big.service).toLowerCase() + ', ' + range(big.est) + ')' : '') + '. ' +
      (porCerrar.length ? 'Hay ' + porCerrar.length + ' cotización esperando respuesta: ya le mandé un recordatorio a ' + esc(first(porCerrar[0].name)) + '. ' : '') +
      (sinResp.length ? 'Y tiene ' + sinResp.length + (sinResp.length === 1 ? ' reseña' : ' reseñas') + ' sin responder.' : '');

    var todo = [];
    nuevos.forEach(function (l) {
      todo.push('<li class="pn-todo"><span class="pn-ic new">🆕</span><div><b>' + esc(l.name) + '</b> quiere ' + SVC(l.service).toLowerCase() + (l.town && l.town !== '—' ? ' en ' + esc(l.town) : '') + '<small>' + SRC[l.source] + ' · ' + rel(l.date) + ' · ' + range(l.est) + '</small></div>' +
        '<div class="pn-acts"><a href="#" class="pbtn call" data-call="' + esc(l.name) + '">📞 Llamar</a><a href="#" class="pbtn ghost" data-go="clientes">Ver</a></div></li>');
    });
    porCerrar.forEach(function (l) {
      todo.push('<li class="pn-todo"><span class="pn-ic sent">⏳</span><div><b>' + esc(l.name) + '</b> no ha respondido la cotización<small>Seguimiento automático enviado ayer · ' + range(l.est) + '</small></div><div class="pn-acts"><a href="#" class="pbtn call" data-call="' + esc(l.name) + '">📞 Llamar</a></div></li>');
    });
    sinResp.forEach(function (j) {
      todo.push('<li class="pn-todo"><span class="pn-ic rev"><b style="color:#E8A33A;font-size:1.3rem">★</b></span><div><b>' + esc(j.name) + '</b> le dejó ' + j.stars + ' estrellas<small>Sin responder · la IA ya le preparó una respuesta</small></div><div class="pn-acts"><a href="#" class="pbtn ghost" data-go="resenas">Responder</a></div></li>');
    });

    $('#t-hoy').innerHTML =
      '<div class="pn-hello"><h1>' + saludo + ', José</h1><p>' + dayName(AR.dayISO(0)).replace('Hoy · ', '') + '</p></div>' +
      '<div class="pn-ai"><span class="pn-ai-k">✨ Resumen del día, hecho por la IA</span><p>' + resumen + '</p></div>' +
      '<div class="pn-kpis">' +
        kpi(nuevos.length, 'Clientes nuevos', 'clientes') + kpi(hoyV.length, 'Visitas hoy', 'agenda') +
        kpi(porCerrar.length, 'Cotizaciones por cerrar', 'clientes') + kpi(sinResp.length, 'Reseñas por responder', 'resenas') +
      '</div>' +
      '<h2 class="pn-h2">Lo que necesita su atención</h2>' +
      (todo.length ? '<ul class="pn-list">' + todo.join('') + '</ul>' : '<p class="pn-empty">¡Todo al día! 🎉</p>') +
      '<h2 class="pn-h2">Visitas de hoy</h2>' +
      (hoyV.length ? '<ul class="pn-list">' + hoyV.map(visitItem).join('') + '</ul>' : '<p class="pn-empty">No tiene visitas hoy.</p>') +
      '<div class="pn-duo">' +
        '<div class="pn-card"><h3>📲 Así le llegan los avisos a su WhatsApp</h3>' +
          '<div class="wa-chat"><p class="wa-msg">🎨 <b>Cliente nuevo</b>: ' + esc(big ? big.name : 'Sarah Mitchell') + (big && big.town !== '—' ? ', ' + esc(big.town) : '') + '<br>' + esc(SVC(big ? big.service : 'exterior')) + ' · ' + range(big ? big.est : [8200, 13900]) + '<br>Toque para llamar 👉 (828) 555-0181<span>10:42</span></p>' +
          '<p class="wa-msg">📅 <b>Visita agendada</b>: Tom & Karen Becker, ' + (hoyV[0] ? hoyV[0].time : '10:00 AM') + ', 41 Laurel Cir, Black Mountain. Ya le mandé recordatorio al cliente.<span>10:43</span></p></div>' +
          '<p class="pn-note">Usted no tiene que abrir nada: le avisamos al instante, en español.</p></div>' +
        '<div class="pn-card pn-calls"><h3>☎️ Llamadas que la IA contestó por usted</h3><b class="pn-big">6</b><p>esta semana, mientras usted estaba pintando. 4 terminaron en visita agendada.</p><p class="pn-note">Las empresas de servicios para el hogar no contestan cerca de 1 de cada 4 llamadas. Cada una puede ser un trabajo de miles de dólares.</p><span class="tag-ex">Ejemplo</span></div>' +
      '</div>';
  };
  function kpi(n, l, go) { return '<a href="#" class="pn-kpi" data-go="' + go + '"><b>' + n + '</b><span>' + l + '</span></a>'; }
  function tm(t) { var m = t.match(/(\d+):(\d+) (AM|PM)/); return (+m[1] % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2]; }
  function visitItem(v) {
    var l = db.leads.filter(function (x) { return x.id === v.lead; })[0];
    return '<li class="pn-todo pn-visit"><span class="pn-time">' + v.time.replace(' ', '<small>') + '</small></span><div><b>' + esc(v.name) + (v.isNew ? ' <em class="pn-new">nuevo</em>' : '') + '</b> · ' + SVC(v.service) + '<small>📍 ' + esc(v.address) + (l && l.est ? ' · ' + range(l.est) : '') + '</small>' +
      '<small class="' + (v.reminder ? 'ok' : '') + '">' + (v.reminder ? '✓ Recordatorio enviado al cliente' : 'Sin recordatorio') + '</small></div>' +
      '<div class="pn-acts"><a href="#" class="pbtn ghost" data-map="1">🗺️ Cómo llegar</a><a href="#" class="pbtn" data-onway="' + esc(v.name) + '">🚐 Voy en camino</a></div></li>';
  }

  // ================= CLIENTES =================
  var filt = 'todos';
  R.clientes = function () {
    var list = db.leads.filter(function (l) { return filt === 'todos' || l.status === filt; });
    var f = [['todos', 'Todos'], ['nueva', 'Nuevos'], ['visita', 'Visita'], ['enviada', 'Enviada'], ['ganada', 'Ganados'], ['perdida', 'Perdidos']];
    $('#t-clientes').innerHTML = '<h1 class="pn-h1">Clientes y cotizaciones</h1>' +
      '<p class="pn-sub">Todo lo que llega del chat, del sitio, del teléfono y de Google, en un solo lugar. Toque un cliente para ver el detalle.</p>' +
      '<div class="pn-filters">' + f.map(function (x) { var n = x[0] === 'todos' ? db.leads.length : db.leads.filter(function (l) { return l.status === x[0]; }).length; return '<button type="button" class="chip" data-f="' + x[0] + '" aria-pressed="' + (filt === x[0]) + '">' + x[1] + ' <small>' + n + '</small></button>'; }).join('') + '</div>' +
      '<ul class="pn-leads">' + (list.length ? list.map(leadItem).join('') : '<li class="pn-empty">No hay clientes en este estado.</li>') + '</ul>';
    document.querySelectorAll('[data-f]').forEach(function (b) { b.addEventListener('click', function () { filt = b.dataset.f; R.clientes(); }); });
  };
  function leadItem(l) {
    var st = ST[l.status];
    return '<li class="pn-lead"><details><summary><div class="pn-lead-top"><b>' + esc(l.name) + (l.isNew ? ' <em class="pn-new">nuevo</em>' : '') + '</b><span class="st ' + st[1] + '">' + st[0] + '</span></div>' +
      '<div class="pn-lead-mid">' + SVC(l.service) + (l.town && l.town !== '—' ? ' · ' + esc(l.town) : '') + '</div>' +
      '<div class="pn-lead-bot"><span class="src">' + SRC[l.source] + '</span><span>' + rel(l.date) + '</span><b>' + (l.amount ? money(l.amount) : range(l.est)) + '</b></div></summary>' +
      '<div class="pn-lead-body">' +
        '<div class="pn-ai sm"><span class="pn-ai-k">✨ Resumen de la IA</span><p>' + esc(l.sum || '') + '</p></div>' +
        (l.msg ? '<p class="pn-orig"><span>Lo que escribió el cliente' + (/[áéíóñ¿]/.test(l.msg) ? '' : ' (en inglés)') + ':</span> “' + esc(l.msg) + '”</p>' : '') +
        (l.detail ? '<p class="pn-det"><b>Detalle:</b> ' + esc(l.detail) + '</p>' : '') +
        '<div class="pn-acts wrap"><a href="#" class="pbtn call" data-call="' + esc(l.name) + '">📞 Llamar</a><a href="#" class="pbtn wa" data-reply="' + l.id + '">💬 Responder</a>' +
        (l.status === 'nueva' || l.status === 'visita' ? '<a href="#" class="pbtn" data-voice="' + l.id + '">🎙️ Dictar cotización</a>' : '') +
        (l.status !== 'ganada' && l.status !== 'perdida' ? '<a href="#" class="pbtn ghost" data-won="' + l.id + '">✓ Ganado</a><a href="#" class="pbtn ghost" data-lost="' + l.id + '">Perdido</a>' : '') +
        '</div></div></details></li>';
  }
  function lead(id) { return db.leads.filter(function (l) { return l.id === id; })[0]; }

  // Reply in Spanish -> sent in English (simulated translation with suggested replies)
  var REPLIES = [
    ['Hola {n}, gracias por escribirnos. ¿Le acomoda que vaya a ver la casa mañana en la tarde?', 'Hi {n}, thanks for reaching out! Would tomorrow afternoon work for me to come by and see the house?'],
    ['Hola {n}, le envío la cotización por escrito hoy en la tarde.', 'Hi {n}, I’ll send you the written quote this afternoon.'],
    ['Hola {n}, ¿me podría mandar unas fotos de las paredes? Así le cotizo más rápido.', 'Hi {n}, could you send me a few photos of the walls? That way I can quote you faster.'],
    ['Hola {n}, ¿pudo revisar la cotización? Si tiene preguntas, con gusto lo llamo.', 'Hi {n}, did you get a chance to look at the quote? Happy to call you if you have any questions.']
  ];
  function replyModal(id) {
    var l = lead(id), n = first(l.name), sel = 0;
    function draw() {
      modal('<h2>Responder a ' + esc(l.name) + '</h2><p class="pn-sub">Usted escribe en español. El cliente lo recibe en inglés, bien escrito.</p>' +
        '<div class="pn-filters">' + REPLIES.map(function (r, i) { return '<button type="button" class="chip" data-r="' + i + '" aria-pressed="' + (i === sel) + '">' + ['Proponer visita', 'Enviaré cotización', 'Pedir fotos', 'Seguimiento'][i] + '</button>'; }).join('') + '</div>' +
        '<label class="pn-lbl">Su mensaje (español)<textarea rows="3" class="pn-ta">' + esc(REPLIES[sel][0].replace('{n}', n)) + '</textarea></label>' +
        '<div class="pn-arrow">↓ ✨ la IA lo traduce</div>' +
        '<div class="sms"><span class="sms-h">Lo que recibe el cliente (inglés)</span><p class="sms-txt">' + esc(REPLIES[sel][1].replace('{n}', n)) + '</p></div>' +
        '<p class="pn-note pn-free" hidden>En la versión real la IA traduce cualquier texto que usted escriba o dicte. En este demo se traducen las respuestas sugeridas.</p>' +
        '<div class="pn-acts wrap"><button type="button" class="pbtn wa big pn-send">Enviar por WhatsApp</button><button type="button" class="pbtn ghost big pn-send">Enviar por mensaje de texto</button></div>');
      document.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { sel = +b.dataset.r; draw(); }); });
      $('.pn-ta').addEventListener('input', function () { $('.pn-free').hidden = false; });
      document.querySelectorAll('.pn-send').forEach(function (b) { b.addEventListener('click', function () { closeModal(); toast('Demo: mensaje enviado a ' + l.name + ' en inglés ✓'); }); });
    }
    draw();
  }

  // Dictate a quote by voice in Spanish -> English quote
  function voiceModal(id) {
    var l = lead(id), e = l.est || [2000, 3000], price = Math.round((e[0] + e[1]) / 2 / 50) * 50;
    var dict = {
      exterior: ['Exterior completo, dos pisos. Raspar y lijar el lado sur, cambiar dos tablas podridas, sellar, y dos manos de pintura premium. Seis días de trabajo.', [['Pressure wash & surface prep (scrape and sand south side)', .18], ['Replace 2 rotted siding boards', .08], ['Caulk & prime bare wood', .12], ['Two coats premium exterior paint, body & trim', .62]]],
      interior: ['Cuatro piezas, paredes y cielos. Tapar hoyos, lijar, una mano de sellador donde haga falta y dos manos de pintura. Tres días.', [['Furniture & floor protection, patch and sand', .15], ['Spot-prime repairs', .1], ['Ceilings, two coats flat white', .25], ['Walls, two coats premium paint (eggshell)', .5]]],
      cabinets: ['Veintiocho puertas y marcos. Desarmar, desengrasar, lijar, sellador, y dos manos de esmalte. Una semana.', [['Remove doors & hardware, label and degrease', .15], ['Sand & bonding primer', .25], ['Two coats premium cabinet enamel (sprayed)', .5], ['Reinstall doors & hardware', .1]]],
      deck: ['Deck de trescientos pies. Lavar, lijar y dos manos de tinte. Dos días.', [['Clean & brighten wood', .25], ['Sand rough boards', .2], ['Two coats semi-transparent stain', .55]]],
      drywall: ['Tapar tres hoyos, lijar y pintar la pared completa para que no se note.', [['Patch & tape drywall', .45], ['Sand & prime', .2], ['Paint full wall to blend', .35]]]
    }[l.service] || ['', []];
    modal('<h2>🎙️ Dictar cotización</h2><p class="pn-sub">Hable en español, como le explicaría a un ayudante. La IA arma la cotización en inglés, con su logo.</p>' +
      '<div class="pn-rec"><button type="button" class="pn-mic" aria-label="Grabar">🎙️</button><span class="pn-rec-t">Toque para grabar</span></div>' +
      '<div class="pn-voice" hidden></div>');
    $('.pn-mic').addEventListener('click', function () {
      var b = this; if (b.classList.contains('on')) return; b.classList.add('on'); $('.pn-rec-t').textContent = 'Escuchando…';
      setTimeout(function () {
        b.classList.remove('on'); $('.pn-rec-t').textContent = 'Listo ✓';
        var v = $('.pn-voice'); v.hidden = false;
        v.innerHTML = '<p class="pn-orig"><span>Lo que usted dijo:</span> “' + dict[0] + ' Total ' + price.toLocaleString('es-US') + ' dólares.”</p>' +
          '<div class="pn-arrow">↓ ✨ la IA arma la cotización en inglés</div>' + quoteDoc(l, dict[1], price) +
          '<div class="pn-acts wrap"><button type="button" class="pbtn wa big" data-sendq="' + l.id + '">Enviar al cliente</button></div>';
        $('[data-sendq]').addEventListener('click', function () { l.status = 'enviada'; l.est = [price, price]; save(); closeModal(); R.clientes(); toast('Demo: cotización enviada a ' + l.name + ' ✓ Si no responde en 3 días, le mandamos un recordatorio automático.'); });
      }, 2600);
    });
  }
  function quoteDoc(l, items, price) {
    return '<div class="qdoc"><div class="qdoc-hd"><img src="assets/logo/icon.svg" alt="" width="40"><div><b>Andes Ridge Painting Co.</b><small>Weaverville, NC · (828) 555-0147</small></div><span>ESTIMATE<br><small>#AR-' + (1040 + db.leads.indexOf(l)) + '</small></span></div>' +
      '<p class="qdoc-to"><small>Prepared for</small><b>' + esc(l.name) + '</b> · ' + AR.SVC[l.service].en + '</p>' +
      '<table>' + items.map(function (i) { return '<tr><td>' + i[0] + '</td><td>' + money(Math.round(price * i[1] / 10) * 10) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td>Total</td><td>' + money(price) + '</td></tr></table>' +
      '<p class="qdoc-fine">Premium paint included · 2-year workmanship warranty · Valid 30 days</p><span class="tag-ex">Ejemplo</span></div>';
  }

  // ================= AGENDA =================
  R.agenda = function () {
    var by = {};
    db.visits.filter(function (v) { return v.date >= AR.dayISO(0); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : tm(a.time) - tm(b.time); })
      .forEach(function (v) { (by[v.date] = by[v.date] || []).push(v); });
    var days = Object.keys(by);
    $('#t-agenda').innerHTML = '<h1 class="pn-h1">Agenda de visitas</h1>' +
      '<p class="pn-sub">Los clientes agendan solos desde el sitio, en los horarios que usted deja libres. A cada uno le llega confirmación y un recordatorio el día antes.</p>' +
      '<div class="pn-card pn-rules"><h3>⚙️ Sus horarios para visitas</h3><ul><li><b>Lunes a viernes:</b> 8:00, 10:00, 13:00 y 15:30</li><li><b>Sábado:</b> 9:00 y 11:00</li><li><b>Domingo:</b> cerrado</li></ul><p class="pn-note">Se sincroniza con su Google Calendar o el calendario de su celular.</p></div>' +
      (days.length ? days.map(function (d) { return '<h2 class="pn-h2">' + dayName(d) + '</h2><ul class="pn-list">' + by[d].map(visitItem).join('') + '</ul>'; }).join('') : '<p class="pn-empty">No hay visitas agendadas.</p>');
  };

  // ================= RESEÑAS =================
  R.resenas = function () {
    var rec = db.jobs.filter(function (j) { return j.status === 'recibida'; });
    var sum = 4.9 * 120, cnt = 120; rec.forEach(function (j) { if (j.isNew) { sum += j.stars; cnt++; } });
    var cur = db.jobs.filter(function (j) { return j.status === 'en curso'; });
    var ped = db.jobs.filter(function (j) { return j.status === 'pedido'; });
    $('#t-resenas').innerHTML = '<h1 class="pn-h1">Reseñas</h1>' +
      '<div class="pn-rhead"><div><b class="pn-big">' + (sum / cnt).toFixed(1).replace('.', ',') + '</b>' + stars(5) + '<small>' + cnt + ' reseñas en Google <span class="tag-ex">Ejemplo</span></small></div>' +
      '<div class="pn-card pn-auto"><h3>🤖 Pedido automático de reseñas</h3><ul>' +
        '<li><span class="tg on"></span><span>Pedir reseña <b>2 horas</b> después de marcar el trabajo como terminado</span></li>' +
        '<li><span class="tg on"></span><span>Recordatorio si no responde, a los <b>3 días</b></span></li>' +
        '<li><span class="tg on"></span><span>Máximo <b>2 mensajes</b> por cliente, para no molestar</span></li>' +
        '<li><span class="tg on"></span><span>Avisarme por WhatsApp si llega una reseña de 3 estrellas o menos</span></li></ul></div></div>' +
      '<h2 class="pn-h2">Trabajos en curso</h2>' +
      (cur.length ? '<ul class="pn-list">' + cur.map(function (j) { return '<li class="pn-todo"><span class="pn-ic">🖌️</span><div><b>' + esc(j.name) + '</b> · ' + SVC(j.service) + '<small>' + esc(j.town) + '</small></div><div class="pn-acts"><a href="#" class="pbtn" data-finish="' + j.id + '">✓ Marcar terminado</a></div></li>'; }).join('') + '</ul>' : '<p class="pn-empty">No hay trabajos en curso.</p>') +
      (ped.length ? '<h2 class="pn-h2">Pedidos enviados</h2><ul class="pn-list">' + ped.map(function (j) {
        return '<li class="pn-todo"><span class="pn-ic sent">📨</span><div><b>' + esc(j.name) + '</b> · ' + SVC(j.service) + '<div class="pn-steps"><span class="ok">Terminado</span><span class="ok">Pedido enviado ' + rel(j.sent) + '</span><span class="' + (j.opened ? 'ok' : '') + '">' + (j.opened ? 'Lo abrió' : 'Sin abrir') + '</span><span>Recordatorio en ' + Math.max(1, 3 - Math.round((new Date(AR.dayISO(0)) - new Date(j.sent)) / 864e5)) + ' días</span></div></div>' +
          '<div class="pn-acts"><a class="pbtn ghost" target="_blank" rel="noopener" href="' + revLink(j) + '">Ver como cliente ↗</a></div></li>';
      }).join('') + '</ul>' : '') +
      '<h2 class="pn-h2">Reseñas recibidas</h2><ul class="pn-revs">' + rec.map(revItem).join('') + '</ul>';
  };
  function revLink(j) { return 'review.html?n=' + encodeURIComponent(j.name) + '&s=' + j.service + '&t=' + encodeURIComponent(j.town) + '&j=' + j.id; }
  function revItem(j) {
    var tr = j.textEs ? '<details class="pn-tr"><summary>Ver traducción al español</summary><p>' + esc(j.textEs) + '</p></details>' : (j.lang === 'en' ? '<p class="pn-note">Traducción automática disponible en la versión real.</p>' : '');
    return '<li class="pn-rev"><div class="pn-rev-hd"><b>' + esc(j.name) + (j.isNew ? ' <em class="pn-new">nueva</em>' : '') + '</b>' + stars(j.stars) + '</div><small>' + SVC(j.service) + ' · ' + esc(j.town) + (j.private ? ' · 🔒 enviada solo a usted' : ' · Google') + '</small>' +
      '<p class="pn-rtxt">“' + esc(j.text) + '”</p>' + tr +
      (j.reply ? '<div class="pn-reply"><span>Su respuesta</span><p>' + esc(j.reply) + '</p></div>' : '<div class="pn-acts"><a href="#" class="pbtn" data-suggest="' + j.id + '">✨ Sugerir respuesta</a></div>') + '</li>';
  }
  function suggest(j) {
    var n = first(j.name), en, es;
    if (j.stars >= 5) { en = 'Thank you so much, ' + n + '! It was a pleasure working on your home. We really appreciate you recommending us. — José'; es = '¡Muchas gracias, ' + n + '! Fue un gusto trabajar en su casa. Le agradecemos mucho que nos recomiende. — José'; }
    else if (j.stars === 4) { en = 'Thank you, ' + n + '! We’re glad you’re happy with the result, and thanks for your patience with the rain delays. We appreciate your trust. — José'; es = '¡Gracias, ' + n + '! Nos alegra que le haya gustado el resultado, y gracias por su paciencia con los atrasos por la lluvia. Valoramos su confianza. — José'; }
    else { en = 'Thank you for your honest feedback, ' + n + '. We’re sorry it wasn’t perfect. I’d like to call you personally to make it right. — José'; es = 'Gracias por su comentario sincero, ' + n + '. Sentimos que no haya sido perfecto. Me gustaría llamarlo personalmente para arreglarlo. — José'; }
    modal('<h2>✨ Respuesta sugerida</h2><p class="pn-sub">La IA la escribe en inglés para su cliente. Abajo ve lo que dice en español.</p>' +
      sms('Se publicará en Google (inglés)', en, es) +
      '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-pub>Publicar respuesta</button><button type="button" class="pbtn ghost big" data-close>Cancelar</button></div>');
    $('[data-pub]').addEventListener('click', function () { j.reply = en; save(); closeModal(); R.resenas(); toast('Demo: respuesta publicada ✓'); });
    $('[data-close]').addEventListener('click', closeModal);
  }
  function finishJob(j) {
    j.status = 'pedido'; j.finished = AR.dayISO(0); j.sent = AR.dayISO(0); j.opened = false; save();
    var n = first(j.name), link = revLink(j);
    modal('<h2>✓ Trabajo terminado</h2><p class="pn-sub">Listo, José. Usted no tiene que hacer nada más: el sistema le pide la reseña a ' + esc(n) + ' en 2 horas.</p>' +
      '<ol class="pn-flow"><li class="ok">Trabajo marcado como terminado</li><li class="ok">Mensaje programado para hoy, 2 horas después</li><li>Si no responde: recordatorio en 3 días</li><li>Cuando deje la reseña, le avisamos por WhatsApp</li></ol>' +
      sms('Mensaje que recibirá ' + esc(n) + ' (inglés)', 'Hi ' + n + ', this is José from Andes Ridge Painting. Thank you for letting us paint your home! Would you take 1 minute to tell us how we did? andesridgepainting.com/review', 'Hola ' + n + ', soy José de Andes Ridge Painting. ¡Gracias por dejarnos pintar su casa! ¿Nos regala 1 minuto para contarnos cómo lo hicimos?') +
      '<div class="pn-acts wrap"><a class="pbtn big" target="_blank" rel="noopener" href="' + link + '">Ver lo que ve el cliente ↗</a><button type="button" class="pbtn ghost big" data-close>Cerrar</button></div>');
    $('[data-close]').addEventListener('click', function () { closeModal(); R.resenas(); });
  }

  // ================= INFORME =================
  R.informe = function () {
    var mes = new Date().toLocaleDateString('es-US', { month: 'long' });
    var nuevos = db.leads.filter(function (l) { return l.isNew; }).length;
    var won = db.leads.filter(function (l) { return l.status === 'ganada'; });
    var wonAmt = won.reduce(function (s, l) { return s + (l.amount || (l.est ? l.est[0] : 0)); }, 0);
    var revNew = db.jobs.filter(function (j) { return j.isNew; }).length;
    var contactos = 18 + nuevos;
    var weeks = [6, 9, 7, 11, 10, 13, 12, 9 + nuevos];
    var srcCount = { chat: 7, google: 5, web: 3, phone: 3 };
    db.leads.forEach(function (l) { if (l.isNew) srcCount[l.source === 'form' ? 'web' : l.source] = (srcCount[l.source === 'form' ? 'web' : l.source] || 0) + 1; });
    $('#t-informe').innerHTML = '<h1 class="pn-h1">Informe de ' + mes + '</h1>' +
      '<p class="pn-sub">Sus resultados del mes, en 10 segundos. También le llega por WhatsApp el día 1 de cada mes.</p>' +
      '<div class="pn-report"><span class="tag-ex">Ejemplo</span>' +
        rep(contactos, 'contactos nuevos', '+38% que el mes pasado') + rep(won.length + 1, 'trabajos cerrados', 'de ' + (db.leads.filter(function (l) { return l.status !== 'nueva'; }).length + 3) + ' cotizaciones') +
        rep(money(wonAmt + 3200), 'en trabajos ganados', 'desde el sitio y el chat') + rep(5 + revNew, 'reseñas nuevas', 'promedio 4,8 ★') +
        rep(23, 'llamadas atendidas por la IA', 'cuando usted no podía contestar') + rep('11 h', 'de trabajo ahorradas', 'en mensajes, agenda y seguimiento') +
      '</div>' +
      '<div class="pn-duo">' +
        '<figure class="pn-card pn-chart"><figcaption><h3>Contactos por semana</h3><p class="pn-note">Últimas 8 semanas</p></figcaption>' + bars(weeks.map(function (v, i) { return [i === 7 ? 'Esta' : 'S' + (i + 1), v]; }), 'contactos') + tbl(weeks.map(function (v, i) { return ['Semana ' + (i + 1), v]; })) + '</figure>' +
        '<figure class="pn-card pn-chart"><figcaption><h3>De dónde llegan sus clientes</h3><p class="pn-note">Este mes</p></figcaption>' + hbars([['Chat con IA', srcCount.chat], ['Google', srcCount.google], ['Sitio web', srcCount.web], ['Llamada / WhatsApp', srcCount.phone]]) + '</figure>' +
      '</div>' +
      '<div class="pn-ai"><span class="pn-ai-k">✨ Consejo de la IA para el próximo mes</span><p>El chat trajo más clientes que cualquier otro canal. En enero baja el trabajo exterior: le propongo enviar un mensaje a sus 14 clientes antiguos ofreciendo pintura interior o gabinetes con fecha en febrero.</p></div>' +
      '<div class="pn-acts wrap"><a href="#" class="pbtn wa big" data-sendrep>📲 Enviarme este informe por WhatsApp</a></div>';
    wireTips();
  };
  function rep(n, l, s) { return '<div class="pn-rep"><b>' + n + '</b><span>' + l + '</span><small>' + s + '</small></div>'; }
  function bars(data, unit) {
    var W = 320, H = 170, pad = 22, max = Math.max.apply(null, data.map(function (d) { return d[1]; })) * 1.15, bw = (W - 10) / data.length;
    var g = '<line x1="0" y1="' + (H - pad) + '" x2="' + W + '" y2="' + (H - pad) + '" class="ax"/>';
    data.forEach(function (d, i) {
      var h = (H - pad - 14) * d[1] / max, x = 5 + i * bw + 5, y = H - pad - h, w = bw - 10, last = i === data.length - 1;
      g += '<g class="bar' + (last ? ' cur' : '') + '" data-tip="' + d[0] + ': ' + d[1] + ' ' + unit + '"><rect class="hit" x="' + (x - 4) + '" y="0" width="' + (w + 8) + '" height="' + (H - pad) + '"/>' +
        '<path d="M' + x + ',' + (H - pad) + 'V' + (y + 4) + 'q0,-4 4,-4h' + (w - 8) + 'q4,0 4,4V' + (H - pad) + 'z"/>' +
        (last ? '<text x="' + (x + w / 2) + '" y="' + (y - 5) + '" class="lbl">' + d[1] + '</text>' : '') +
        '<text x="' + (x + w / 2) + '" y="' + (H - 6) + '" class="tick">' + d[0] + '</text></g>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Contactos por semana">' + g + '</svg>';
  }
  function hbars(data) {
    var max = Math.max.apply(null, data.map(function (d) { return d[1]; }));
    return '<ul class="hb">' + data.map(function (d) { return '<li data-tip="' + d[0] + ': ' + d[1] + ' clientes"><span>' + d[0] + '</span><i><b style="width:' + (d[1] / max * 100) + '%"></b></i><em>' + d[1] + '</em></li>'; }).join('') + '</ul>';
  }
  function tbl(rows) { return '<details class="pn-tbl"><summary>Ver como tabla</summary><table>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table></details>'; }
  function wireTips() {
    var tip = $('.pn-tip');
    document.querySelectorAll('[data-tip]').forEach(function (n) {
      n.addEventListener('pointerenter', function (e) { tip.textContent = n.dataset.tip; tip.hidden = false; n.classList.add('hov'); });
      n.addEventListener('pointermove', function (e) { tip.style.left = e.clientX + 'px'; tip.style.top = (e.clientY - 12) + 'px'; });
      n.addEventListener('pointerleave', function () { tip.hidden = true; n.classList.remove('hov'); });
    });
  }

  // ---------- global actions ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-call],[data-reply],[data-voice],[data-won],[data-lost],[data-map],[data-onway],[data-finish],[data-suggest],[data-sendrep]');
    if (!t) return; e.preventDefault();
    var d = t.dataset;
    if (d.call) toast('Demo: aquí se llamaría a ' + d.call + ' con un toque.');
    else if (d.reply) replyModal(d.reply);
    else if (d.voice) voiceModal(d.voice);
    else if (d.won || d.lost) { var l = lead(d.won || d.lost); l.status = d.won ? 'ganada' : 'perdida'; if (d.won) l.amount = l.est ? Math.round((l.est[0] + l.est[1]) / 2 / 50) * 50 : 0; save(); R.clientes(); toast(d.won ? '¡Felicitaciones! Trabajo ganado 🎉' : 'Marcado como perdido. La IA le preguntará al cliente por qué, para aprender.'); }
    else if (d.map) toast('Demo: aquí se abre Google Maps con la dirección.');
    else if (d.onway) { var n = first(d.onway); modal('<h2>🚐 Voy en camino</h2>' + sms('Mensaje automático al cliente (inglés)', 'Hi ' + n + ', this is José from Andes Ridge Painting. I’m on my way and should arrive in about 20 minutes. See you soon!', 'Hola ' + n + ', soy José de Andes Ridge Painting. Voy en camino y llego en unos 20 minutos. ¡Nos vemos!') + '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-close>Enviar</button></div>'); $('[data-close]').addEventListener('click', function () { closeModal(); toast('Demo: aviso enviado ✓'); }); }
    else if (d.finish) finishJob(db.jobs.filter(function (j) { return j.id === d.finish; })[0]);
    else if (d.suggest) suggest(db.jobs.filter(function (j) { return j.id === d.suggest; })[0]);
    else if (d.sendrep) toast('Demo: informe enviado a su WhatsApp ✓');
  });
  $('.pn-reset').addEventListener('click', function () { db = AR.reset(); badges(); go('hoy'); toast('Datos del demo reiniciados.'); });
  window.addEventListener('storage', function () { db = AR.load(); badges(); });
  window.addEventListener('focus', function () { if (!$('.pn-modal').hidden) return; db = AR.load(); badges(); var c = document.querySelector('.pn-tabs [aria-pressed=true]'); if (c) R[c.dataset.tab](); });

  badges();
  var start = (location.hash || '#hoy').slice(1); go(R[start] ? start : 'hoy');
})();
