// Andes Ridge demo — Fase 4: shared demo data, AI chat (simulated), visit booking
// Everything here is SIMULATED for the demo: no data leaves the browser.
(function () {
  'use strict';
  var AR = window.AR = window.AR || {};

  // ---------- helpers ----------
  function lang() { return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  AR.lang = lang;
  function L(en, es) { return lang() === 'es' ? es : en; }
  AR.L = L;
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  AR.money = money;
  function dayISO(offset) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); }
  AR.dayISO = dayISO;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  AR.esc = esc;
  function toast(msg) {
    var t = el('div', 'toast'); t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  AR.toast = toast;
  AR.fmtDay = function (iso, lg) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString(lg === 'es' ? 'es-US' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  // ---------- demo data store (localStorage) ----------
  AR.KEY = 'ar-demo-v1';
  AR.seed = function () {
    var leads = [
      { id: 'L1', name: 'Sarah Mitchell', town: 'Weaverville', service: 'exterior', detail: '2-story, 1,500–2,500 sq ft, wood siding, some peeling', est: [8200, 13900], source: 'chat', status: 'nueva', date: dayISO(0), phone: '(828) 555-0181',
        msg: 'Hi! Our house needs a full exterior repaint before spring. Some peeling on the south side.', sum: 'Quiere pintar todo el exterior antes de primavera. Casa de 2 pisos, revestimiento de madera, algo de pintura soltándose en el lado sur. Le interesa partir en 1 a 3 meses.' },
      { id: 'L2', name: 'Tom & Karen Becker', town: 'Black Mountain', service: 'interior', detail: '4–5 rooms, walls + ceilings', est: [2800, 4700], source: 'form', status: 'visita', date: dayISO(-1), phone: '(828) 555-0122',
        msg: 'Looking to repaint the living room, kitchen and two bedrooms. We just bought the house.', sum: 'Recién compraron la casa. Living, cocina y 2 dormitorios, paredes y cielos. Visita agendada.' },
      { id: 'L3', name: 'Linda Hayes', town: 'Asheville', service: 'cabinets', detail: 'Medium kitchen, stained wood', est: [5200, 7900], source: 'chat', status: 'enviada', date: dayISO(-3), phone: '(828) 555-0164',
        msg: 'Can you paint oak cabinets white? About 28 doors.', sum: 'Quiere pintar de blanco gabinetes de roble, unas 28 puertas. Cotización enviada por $6.400; hacer seguimiento.' },
      { id: 'L4', name: 'Mike Douglas', town: 'Woodfin', service: 'deck', detail: '200–400 sq ft, stain', est: [1500, 2800], source: 'phone', status: 'ganada', date: dayISO(-6), phone: '(828) 555-0139', amount: 2150,
        msg: 'Deck stain, about 300 sq ft. Weathered.', sum: 'Teñido de deck de ~300 pies², madera gastada. Ganado por $2.150.' },
      { id: 'L5', name: 'Emily Carter', town: 'Hendersonville', service: 'interior', detail: '2–3 rooms, walls only', est: [1100, 1900], source: 'google', status: 'ganada', date: dayISO(-9), phone: '(828) 555-0177', amount: 1650,
        msg: 'Two bedrooms and a hallway, light colors.', sum: '2 dormitorios y pasillo, colores claros. Ganado por $1.650. Trabajo en curso.' },
      { id: 'L6', name: 'David Nguyen', town: 'Asheville', service: 'drywall', detail: 'A few small holes', est: [250, 500], source: 'chat', status: 'perdida', date: dayISO(-12), phone: '(828) 555-0110',
        msg: 'Need a few nail holes patched and painted before move-out.', sum: 'Arreglar hoyos chicos antes de entregar el arriendo. Eligió a otro (precio).' },
      { id: 'L7', name: 'Rachel & Ben Ortiz', town: 'Weaverville', service: 'exterior', detail: '1-story, under 1,500 sq ft, fiber cement', est: [4500, 7000], source: 'chat', status: 'visita', date: dayISO(-2), phone: '(828) 555-0193',
        msg: 'Hola, ¿pueden pintar el exterior de una casa de un piso?', sum: 'Escribió en español. Exterior de casa de 1 piso, fibrocemento. Visita agendada.' },
      { id: 'L8', name: 'Greg Sullivan', town: 'Black Mountain', service: 'interior', detail: '6+ rooms, walls, ceilings & trim', est: [4600, 7600], source: 'google', status: 'ganada', date: dayISO(-16), phone: '(828) 555-0105', amount: 6900,
        msg: 'Whole interior repaint, 3 bed / 2 bath.', sum: 'Interior completo, 3 dormitorios y 2 baños. Ganado por $6.900. Terminado.' }
    ];
    var visits = [
      { id: 'V1', lead: 'L2', name: 'Tom & Karen Becker', date: dayISO(0), time: '10:00 AM', address: '41 Laurel Cir, Black Mountain', service: 'interior', reminder: true },
      { id: 'V2', lead: 'L7', name: 'Rachel & Ben Ortiz', date: dayISO(0), time: '3:30 PM', address: '9 Hamburg Mtn Rd, Weaverville', service: 'exterior', reminder: true },
      { id: 'V3', lead: null, name: 'Anne Whitaker', date: dayISO(1), time: '8:00 AM', address: '220 Merrimon Ave, Asheville', service: 'cabinets', reminder: true },
      { id: 'V4', lead: null, name: 'Chris Palmer', date: dayISO(3), time: '1:00 PM', address: '17 Elk Mountain Rd, Woodfin', service: 'deck', reminder: false }
    ];
    var jobs = [
      { id: 'J1', name: 'Emily Carter', town: 'Hendersonville', service: 'interior', status: 'en curso', finished: null },
      { id: 'J2', name: 'Mike Douglas', town: 'Woodfin', service: 'deck', status: 'pedido', finished: dayISO(-1), sent: dayISO(-1), opened: true },
      { id: 'J3', name: 'Greg Sullivan', town: 'Black Mountain', service: 'interior', status: 'recibida', finished: dayISO(-5), sent: dayISO(-5), stars: 5,
        text: 'José and Lucía were wonderful. They protected every piece of furniture, finished a day early and the trim looks perfect. Already recommended them to two neighbors.',
        textEs: 'José y Lucía fueron maravillosos. Protegieron cada mueble, terminaron un día antes y las molduras quedaron perfectas. Ya los recomendé a dos vecinos.', reply: null },
      { id: 'J4', name: 'Patricia Long', town: 'Asheville', service: 'exterior', status: 'recibida', finished: dayISO(-11), sent: dayISO(-11), stars: 4,
        text: 'Great job on the exterior and fair price. Took two days longer than planned because of rain, but they kept us informed the whole time.',
        textEs: 'Muy buen trabajo en el exterior y precio justo. Se demoraron dos días más por la lluvia, pero nos mantuvieron informados todo el tiempo.', reply: null },
      { id: 'J5', name: 'Mark & Jen Ellis', town: 'Weaverville', service: 'cabinets', status: 'recibida', finished: dayISO(-20), sent: dayISO(-20), stars: 5,
        text: 'Our kitchen looks brand new. Smooth finish, no brush marks. Highly recommend Andes Ridge!',
        textEs: 'Nuestra cocina se ve como nueva. Terminación lisa, sin marcas de brocha. ¡Recomiendo mucho a Andes Ridge!',
        reply: 'Thank you so much, Mark and Jen! It was a pleasure working on your kitchen. Enjoy it! — José' }
    ];
    return { v: 1, leads: leads, visits: visits, jobs: jobs, created: Date.now() };
  };
  AR.load = function () {
    try { var d = JSON.parse(localStorage.getItem(AR.KEY)); if (d && d.v === 1) return d; } catch (e) {}
    var s = AR.seed(); AR.save(s); return s;
  };
  AR.save = function (db) { try { localStorage.setItem(AR.KEY, JSON.stringify(db)); } catch (e) {} };
  AR.reset = function () { try { localStorage.removeItem(AR.KEY); } catch (e) {} return AR.load(); };
  AR.addLead = function (lead) { var db = AR.load(); lead.id = 'N' + Date.now(); lead.date = dayISO(0); lead.isNew = true; db.leads.unshift(lead); AR.save(db); return lead; };
  AR.addVisit = function (v) { var db = AR.load(); v.id = 'NV' + Date.now(); v.isNew = true; db.visits.push(v); AR.save(db); return v; };

  // ---------- services & pricing (example prices for the demo) ----------
  AR.SVC = {
    interior: { en: 'Interior painting', es: 'Pintura interior' },
    exterior: { en: 'Exterior painting', es: 'Pintura exterior' },
    cabinets: { en: 'Kitchen cabinets', es: 'Gabinetes de cocina' },
    deck: { en: 'Deck staining & painting', es: 'Decks' },
    drywall: { en: 'Drywall repair', es: 'Reparación de drywall' }
  };
  // Each question: key, prompt, options [en, es, value]
  var Q = {
    interior: [
      ['rooms', ['How many rooms?', '¿Cuántas habitaciones?'], [['1 room', '1 habitación', 1], ['2–3 rooms', '2–3 habitaciones', 2.5], ['4–5 rooms', '4–5 habitaciones', 4.5], ['6+ / whole house', '6+ / casa completa', 7]]],
      ['scope', ['What should we paint?', '¿Qué pintamos?'], [['Walls only', 'Solo paredes', 1], ['Walls + ceilings', 'Paredes + cielos', 1.25], ['Walls, ceilings & trim', 'Paredes, cielos y molduras', 1.45]]],
      ['extra', ['Anything special?', '¿Algo especial?'], [['No, just a refresh', 'No, solo renovar', 1], ['Dark to light colors', 'De color oscuro a claro', 1.15], ['Some wall repairs', 'Algunas reparaciones', 1.1]]]
    ],
    exterior: [
      ['size', ['How big is the house?', '¿De qué tamaño es la casa?'], [['Under 1,500 sq ft', 'Menos de 1.500 pies²', 0], ['1,500–2,500 sq ft', '1.500–2.500 pies²', 1], ['Over 2,500 sq ft', 'Más de 2.500 pies²', 2]]],
      ['stories', ['How many stories?', '¿Cuántos pisos?'], [['1 story', '1 piso', 1], ['2 stories', '2 pisos', 1.12], ['3 stories', '3 pisos', 1.3]]],
      ['siding', ['What kind of siding?', '¿Qué tipo de revestimiento?'], [['Wood', 'Madera', 1.1], ['Fiber cement', 'Fibrocemento', 1], ['Brick', 'Ladrillo', 0.92], ['Not sure', 'No sé', 1]]],
      ['cond', ['How does the paint look now?', '¿Cómo está la pintura ahora?'], [['Pretty good', 'Bastante bien', 1], ['Some peeling', 'Algo soltada', 1.15], ['Lots of peeling or rot', 'Muy soltada o madera dañada', 1.35]]]
    ],
    cabinets: [
      ['size', ['How big is the kitchen?', '¿De qué tamaño es la cocina?'], [['Small (up to 20 doors)', 'Chica (hasta 20 puertas)', 0], ['Medium (20–35 doors)', 'Mediana (20–35 puertas)', 1], ['Large (35+ doors)', 'Grande (35+ puertas)', 2]]],
      ['finish', ['What are they now?', '¿Cómo están ahora?'], [['Stained wood', 'Madera barnizada', 1.15], ['Already painted', 'Ya pintados', 1]]]
    ],
    deck: [
      ['size', ['How big is the deck?', '¿De qué tamaño es el deck?'], [['Under 200 sq ft', 'Menos de 200 pies²', 0], ['200–400 sq ft', '200–400 pies²', 1], ['Over 400 sq ft', 'Más de 400 pies²', 2]]],
      ['type', ['Stain or paint?', '¿Teñido o pintura?'], [['Stain', 'Teñido', 1], ['Paint', 'Pintura', 1.1]]],
      ['cond', ['Current condition?', '¿Cómo está ahora?'], [['Good', 'Bien', 1], ['Gray & weathered', 'Gris y gastado', 1.2]]]
    ],
    drywall: [
      ['scope', ['What needs fixing?', '¿Qué hay que reparar?'], [['A few small holes', 'Algunos hoyos chicos', 0], ['One large area', 'Un área grande', 1], ['Water damage', 'Daño por agua', 2]]]
    ]
  };
  var BASE = {
    exterior: [[4500, 7000], [6500, 10500], [9500, 15500]],
    cabinets: [[3200, 4800], [4500, 6900], [6500, 9800]],
    deck: [[900, 1600], [1500, 2800], [2600, 4600]],
    drywall: [[250, 500], [450, 950], [900, 2200]]
  };
  function estimate(svc, a) {
    var lo, hi, m = 1, k;
    if (svc === 'interior') { lo = 450 * a.rooms; hi = 750 * a.rooms; m = a.scope * a.extra; }
    else {
      var idx = svc === 'drywall' ? a.scope : a.size, b = BASE[svc][idx]; lo = b[0]; hi = b[1];
      for (k in a) if (k !== 'size' && !(svc === 'drywall' && k === 'scope')) m *= a[k];
    }
    var r = hi > 3000 ? 100 : 50;
    return [Math.round(lo * m / r) * r, Math.round(hi * m / r) * r];
  }
  AR.estimate = estimate;

  // ---------- FAQ knowledge (simulated AI answers) ----------
  var FAQ = [
    { k: ['how long', 'take', 'days', 'demora', 'cuanto tiempo', 'dias', 'tarda'],
      en: 'Most interior rooms take 1–2 days. A full exterior usually takes 4–7 days, depending on the weather. Cabinets take about a week, because each coat needs to cure.',
      es: 'La mayoría de las habitaciones toma 1 a 2 días. Un exterior completo suele tomar 4 a 7 días, según el clima. Los gabinetes, alrededor de una semana, porque cada capa necesita secar bien.' },
    { k: ['paint do you use', 'brand', 'sherwin', 'benjamin', 'behr', 'ppg', 'marca', 'que pintura'],
      en: 'We use premium paints from leading brands like Sherwin-Williams, Benjamin Moore, Behr and PPG, chosen for each surface and for our mountain climate. We’ll walk you through the options at your visit.',
      es: 'Usamos pinturas de primera calidad de marcas líderes como Sherwin-Williams, Benjamin Moore, Behr y PPG, elegidas según la superficie y nuestro clima de montaña. En la visita le explicamos las opciones.' },
    { k: ['insur', 'licens', 'seguro', 'licencia'],
      en: 'Yes, we’re fully insured (example) and happy to send you a copy of our certificate before we start.',
      es: 'Sí, tenemos seguro completo (ejemplo) y con gusto le enviamos el certificado antes de empezar.' },
    { k: ['warrant', 'guarantee', 'garantia'],
      en: 'Every job comes with a 2-year workmanship warranty (example). If something isn’t right, we come back and fix it.',
      es: 'Todos los trabajos tienen garantía de 2 años en mano de obra (ejemplo). Si algo no queda bien, volvemos y lo arreglamos.' },
    { k: ['area', 'serve', 'where', 'zona', 'atienden', 'donde', 'weaverville', 'black mountain', 'woodfin', 'hendersonville', 'asheville', 'marshall', 'mars hill'],
      en: 'We’re based in Weaverville and work in Weaverville, Black Mountain, Asheville, Woodfin and Hendersonville. Nearby? Just ask, we often can.',
      es: 'Estamos en Weaverville y trabajamos en Weaverville, Black Mountain, Asheville, Woodfin y Hendersonville. ¿Está cerca? Pregúntenos, muchas veces podemos.' },
    { k: ['be home', 'at home', 'en casa', 'estar en casa'],
      en: 'Not necessarily. Many clients leave us a key or a code. We’ll send you a photo update at the end of each day.',
      es: 'No necesariamente. Muchos clientes nos dejan una llave o un código. Le enviamos fotos del avance al final de cada día.' },
    { k: ['weather', 'winter', 'rain', 'cold', 'snow', 'clima', 'invierno', 'lluvia', 'frio', 'nieve'],
      en: 'Exterior paint needs dry days above about 50°F, so in winter we focus on interiors and plan exteriors for spring. Booking early gets you the best dates.',
      es: 'La pintura exterior necesita días secos sobre unos 10 °C, así que en invierno nos enfocamos en interiores y planificamos los exteriores para primavera. Reservar temprano le asegura las mejores fechas.' },
    { k: ['color', 'colour', 'colores'],
      en: 'We can help you pick colors! At the visit we bring real color samples and can paint test swatches on your wall.',
      es: '¡Le ayudamos a elegir colores! En la visita llevamos muestras reales y podemos pintar pruebas en su pared.' },
    { k: ['lead', 'plomo', '1978'],
      en: 'For homes built before 1978 we follow EPA lead-safe practices (example) to protect your family.',
      es: 'En casas construidas antes de 1978 seguimos las prácticas de seguridad por plomo de la EPA (ejemplo) para proteger a su familia.' },
    { k: ['pay', 'deposit', 'card', 'pago', 'pagar', 'anticipo', 'tarjeta'],
      en: 'We ask for a small deposit to book your dates and the rest when you’re happy with the final walkthrough. We take card, check and Zelle.',
      es: 'Pedimos un pequeño anticipo para reservar las fechas y el resto cuando usted queda conforme en la revisión final. Aceptamos tarjeta, cheque y Zelle.' },
    { k: ['spanish', 'espanol', 'hablan'],
      en: '¡Sí! We speak English and Spanish. You can switch the site to Spanish with the ES button at the top.',
      es: '¡Claro! Hablamos inglés y español. José y Lucía lo atienden en el idioma que prefiera.' },
    { k: ['human', 'person', 'call', 'phone', 'talk', 'llamar', 'telefono', 'hablar con', 'persona', 'whatsapp'],
      en: 'Of course! You can call or WhatsApp José at (828) 555-0147, Mon–Fri 7:30 AM – 5:30 PM.',
      es: '¡Por supuesto! Puede llamar o escribir por WhatsApp a José al (828) 555-0147, de lunes a viernes de 7:30 a 17:30.' }
  ];
  var PRICE_WORDS = ['price', 'cost', 'how much', 'estimate', 'quote', 'precio', 'cuanto', 'cotiz', 'estimado', 'valor', 'presupuesto'];
  var BOOK_WORDS = ['book', 'visit', 'appointment', 'schedule', 'agendar', 'visita', 'cita', 'agenda'];

  // ---------- AI chat widget ----------
  var C = { open: false, built: false, svc: null, qi: 0, a: {}, ans: [], est: null, await: null, name: '', busy: 0, started: false };
  var root, body, input, chipsBox;

  function build() {
    if (C.built) return; C.built = true;
    root = el('div', 'aic');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'false'); root.setAttribute('aria-label', 'Chat');
    root.innerHTML =
      '<div class="aic-hd"><img src="assets/logo/icon-dark.svg" alt="" width="40" height="30"><div><b>Andes Ridge</b><small class="aic-sub"></small></div>' +
      '<button type="button" class="aic-x" aria-label="Close">×</button></div>' +
      '<div class="aic-body" aria-live="polite"></div>' +
      '<div class="aic-chips"></div>' +
      '<form class="aic-in"><input type="text" autocomplete="off" aria-label="Message"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M3 20.5 21 12 3 3.5v6.6L15 12 3 13.9z"/></svg></button></form>' +
      '<p class="aic-ft"></p>';
    document.body.appendChild(root);
    body = root.querySelector('.aic-body'); chipsBox = root.querySelector('.aic-chips'); input = root.querySelector('input');
    root.querySelector('.aic-x').addEventListener('click', close);
    root.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; userSays(v); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && C.open) close(); });
    labels();
  }
  function labels() {
    if (!root) return;
    root.querySelector('.aic-sub').innerHTML = '<i class="aic-dot"></i>' + L('AI assistant · replies instantly', 'Asistente con IA · responde al instante');
    input.placeholder = L('Type your question…', 'Escriba su pregunta…');
    root.querySelector('.aic-ft').textContent = L('Demo: AI replies are simulated. Prices are examples.', 'Demo: respuestas de IA simuladas. Precios de ejemplo.');
  }
  function open() {
    build(); C.open = true; root.classList.add('on'); document.body.classList.add('aic-open');
    if (!C.started) { C.started = true; greet(); }
    setTimeout(function () { if (window.matchMedia('(min-width:720px)').matches) input.focus(); }, 250);
  }
  function close() { C.open = false; root.classList.remove('on'); document.body.classList.remove('aic-open'); }
  AR.openChat = open;

  function scroll() { body.scrollTop = body.scrollHeight; }
  function add(who, html) { var m = el('div', 'msg ' + who, html); body.appendChild(m); scroll(); return m; }
  function userSays(text) { clearChips(); add('me', esc(text)); handle(text); }
  // bot message with typing delay; returns promise
  var queue = Promise.resolve();
  function bot(html, chips, delay) {
    queue = queue.then(function () {
      return new Promise(function (res) {
        var t = add('bot typing', '<span></span><span></span><span></span>');
        setTimeout(function () { t.className = 'msg bot'; t.innerHTML = html; scroll(); if (chips) setChips(chips); res(); }, delay || (500 + Math.min(900, html.length * 6)));
      });
    });
    return queue;
  }
  function clearChips() { chipsBox.innerHTML = ''; }
  function setChips(list) {
    clearChips();
    list.forEach(function (c) {
      var b = el('button', 'chip' + (c.primary ? ' pri' : '')); b.type = 'button'; b.textContent = c.t;
      b.addEventListener('click', function () { clearChips(); add('me', esc(c.t)); c.fn(); });
      chipsBox.appendChild(b);
    });
  }
  function mainChips() {
    return [
      { t: L('Get a price estimate', 'Pedir un estimado de precio'), fn: startEstimate, primary: true },
      { t: L('Book a free visit', 'Agendar visita gratis'), fn: goBook },
      { t: L('Ask a question', 'Hacer una pregunta'), fn: function () { bot(L('Sure! Type your question below. For example: <i>“Do you work in winter?”</i> or <i>“What paint do you use?”</i>', '¡Claro! Escriba su pregunta abajo. Por ejemplo: <i>“¿Trabajan en invierno?”</i> o <i>“¿Qué pintura usan?”</i>')); input.focus(); } }
    ];
  }
  function greet() {
    bot(L('Hi there! 👋 I’m the Andes Ridge assistant.', '¡Hola! 👋 Soy el asistente de Andes Ridge.'), null, 500);
    bot(L('I can give you an <b>instant price estimate</b>, answer your questions, or <b>book a free visit</b>. What would you like to do?', 'Puedo darle un <b>estimado de precio al instante</b>, responder sus preguntas o <b>agendar una visita gratis</b>. ¿Qué le gustaría hacer?'), mainChips());
  }

  function startEstimate() {
    C.svc = null; C.qi = 0; C.a = {}; C.ans = [];
    var chips = Object.keys(AR.SVC).map(function (k) { return { t: AR.SVC[k][lang()], fn: function () { C.svc = k; ask(); } }; });
    bot(L('Great! What would you like us to paint?', '¡Perfecto! ¿Qué le gustaría pintar?'), chips);
  }
  function ask() {
    var qs = Q[C.svc];
    if (C.qi >= qs.length) return askWhen();
    var q = qs[C.qi], i = lang() === 'es' ? 1 : 0;
    bot(q[1][i], q[2].map(function (o) { return { t: o[i], fn: function () { C.a[q[0]] = o[2]; C.ans.push(o[0]); C.qi++; ask(); } }; }));
  }
  function askWhen() {
    var o = [['As soon as possible', 'Lo antes posible'], ['In 1–3 months', 'En 1 a 3 meses'], ['Just planning', 'Solo estoy planificando']];
    bot(L('Last one: when would you like to start?', 'Última pregunta: ¿cuándo le gustaría empezar?'), o.map(function (x) { return { t: x[lang() === 'es' ? 1 : 0], fn: function () { C.when = x[0]; showEstimate(); } }; }));
  }
  function showEstimate() {
    var e = C.est = estimate(C.svc, C.a);
    bot(L('Thanks! Let me calculate that for you…', '¡Gracias! Déjeme calcularlo…'), null, 500);
    var card = '<div class="est"><span class="est-k">' + L('Your instant estimate', 'Su estimado al instante') + '</span>' +
      '<b class="est-v">' + money(e[0]) + ' – ' + money(e[1]) + '</b>' +
      '<span class="est-s">' + AR.SVC[C.svc][lang()] + ' · ' + esc(C.ans.join(' · ')) + '</span>' +
      '<ul><li>' + L('Includes prep, premium paint and daily cleanup', 'Incluye preparación, pintura premium y limpieza diaria') + '</li><li>' + L('Exact price after a free 30-min visit', 'Precio exacto tras una visita gratis de 30 min') + '</li></ul>' +
      '<span class="tag-ex">' + L('Example prices', 'Precios de ejemplo') + '</span></div>';
    bot(card, null, 1400);
    bot(L('Most homes like yours land in the middle of that range. Want to lock in an exact price?', 'La mayoría de las casas como la suya quedan en la mitad de ese rango. ¿Quiere tener el precio exacto?'), [
      { t: L('Book a free visit', 'Agendar visita gratis'), fn: goBook, primary: true },
      { t: L('Text me this estimate', 'Envíenme este estimado'), fn: askName },
      { t: L('I have a question', 'Tengo una pregunta'), fn: function () { bot(L('Of course, type it below 👇', 'Claro, escríbala abajo 👇')); input.focus(); } }
    ]);
  }
  function askName() { C.await = 'name'; bot(L('Happy to! What’s your first name?', '¡Con gusto! ¿Cuál es su nombre?')); input.focus(); }
  function saveLead(contact) {
    var svc = C.svc || 'interior';
    AR.addLead({ name: C.name || 'Website visitor', town: '—', service: svc, detail: C.ans.join(', '), est: C.est || [0, 0], source: 'chat', status: 'nueva', phone: contact,
      msg: '',
      sum: 'Pidió un estimado por el chat (' + AR.SVC[svc].es.toLowerCase() + ': ' + C.ans.join(', ') + '). Rango ' + (C.est ? money(C.est[0]) + '–' + money(C.est[1]) : '') + '. Escribió en ' + (lang() === 'es' ? 'español' : 'inglés') + '.' });
  }
  function goBook() {
    try { sessionStorage.setItem('ar-book', JSON.stringify({ svc: C.svc, est: C.est, name: C.name })); } catch (e) {}
    var here = document.getElementById('visit');
    if (here) { bot(L('Perfect, pick a day and time on the calendar 📅', 'Perfecto, elija día y hora en el calendario 📅'), null, 400).then(function () { setTimeout(function () { if (!window.matchMedia('(min-width:1024px)').matches) close(); here.scrollIntoView({ behavior: 'smooth' }); AR.prefillBooking && AR.prefillBooking(); }, 700); }); }
    else { bot(L('Perfect! Taking you to our calendar 📅', '¡Perfecto! Lo llevo a nuestro calendario 📅'), null, 400).then(function () { setTimeout(function () { location.href = 'quote.html' + (lang() === 'es' ? '?lang=es' : '') + '#visit'; }, 700); }); }
  }

  function handle(text) {
    var t = norm(text);
    if (C.await === 'name') {
      C.name = text.split(' ')[0].replace(/[^\p{L}'-]/gu, '').slice(0, 20) || text.slice(0, 20); C.await = 'contact';
      return bot(L('Nice to meet you, ' + esc(C.name) + '! What’s the best phone number or email to send it to?', '¡Mucho gusto, ' + esc(C.name) + '! ¿A qué teléfono o correo se lo enviamos?'));
    }
    if (C.await === 'contact') {
      C.await = null; saveLead(text.slice(0, 60));
      return bot(L('Done ✅ We sent your estimate. José will also reach out within 24 hours to answer any questions. <span class="tag-ex">Demo: nothing is really sent</span>', '¡Listo! ✅ Le enviamos su estimado. José también lo contactará en menos de 24 horas para resolver sus dudas. <span class="tag-ex">Demo: no se envía nada real</span>'),
        [{ t: L('Book a free visit', 'Agendar visita gratis'), fn: goBook, primary: true }, { t: L('Ask a question', 'Hacer una pregunta'), fn: function () { input.focus(); } }]);
    }
    if (/^(hi|hello|hey|hola|buenas|buenos)/.test(t)) return bot(L('Hello! 😊 How can I help you today?', '¡Hola! 😊 ¿En qué le puedo ayudar hoy?'), mainChips());
    if (/(thank|gracias)/.test(t)) return bot(L('You’re welcome! Anything else I can help with?', '¡De nada! ¿Le ayudo en algo más?'), mainChips());
    if (PRICE_WORDS.some(function (w) { return t.indexOf(w) > -1; })) { bot(L('I can give you a price range right now. It takes about 30 seconds.', 'Le puedo dar un rango de precio ahora mismo. Toma unos 30 segundos.')); return startEstimate(); }
    for (var i = 0; i < FAQ.length; i++) if (FAQ[i].k.some(function (w) { return t.indexOf(w) > -1; })) return bot(FAQ[i][lang()], [{ t: L('Get a price estimate', 'Pedir un estimado'), fn: startEstimate, primary: true }, { t: L('Book a free visit', 'Agendar visita gratis'), fn: goBook }]);
    if (BOOK_WORDS.some(function (w) { return t.indexOf(w) > -1; })) return goBook();
    bot(L('Good question! I’ll pass it to José so he can answer you personally. Meanwhile, I can give you an instant estimate or book a visit.', '¡Buena pregunta! Se la paso a José para que le responda personalmente. Mientras tanto, le puedo dar un estimado o agendar una visita.'), mainChips());
  }

  // open chat from bubble and "#chat" links
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.chat, a[href$="#chat"], [data-open-chat]');
    if (!a) return; e.preventDefault(); open();
  });
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { labels(); if (C.built && !body.querySelector('.msg.me')) { queue.then(function () { body.innerHTML = ''; clearChips(); greet(); }); } }, 0); }); });
  if (location.hash === '#chat' && !document.body.classList.contains('panel-page')) setTimeout(open, 400);

  // ---------- Booking: free visit scheduler (quote.html#visit) ----------
  var bk = document.querySelector('.book');
  if (bk) (function () {
    var SLOTS = ['8:00 AM', '10:00 AM', '1:00 PM', '3:30 PM'], SAT = ['9:00 AM', '11:00 AM'];
    var sel = { day: null, time: null };
    var daysEl = bk.querySelector('.bk-days'), timesEl = bk.querySelector('.bk-times'), form = bk.querySelector('.bk-form'), done = bk.querySelector('.bk-done');
    function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
    function taken(iso, t) {
      var db = AR.load(); if (db.visits.some(function (v) { return v.date === iso && v.time === t; })) return true;
      return hash(iso + t) % 3 === 0;
    }
    function renderDays() {
      daysEl.innerHTML = ''; var lg = lang();
      for (var i = 1, n = 0; n < 12; i++) {
        var d = new Date(); d.setDate(d.getDate() + i); if (d.getDay() === 0) continue; n++;
        var iso = dayISO(i);
        var b = el('button', 'bk-day'); b.type = 'button'; b.dataset.iso = iso;
        b.innerHTML = '<small>' + d.toLocaleDateString(lg === 'es' ? 'es-US' : 'en-US', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b><small>' + d.toLocaleDateString(lg === 'es' ? 'es-US' : 'en-US', { month: 'short' }) + '</small>';
        b.setAttribute('aria-pressed', sel.day === iso ? 'true' : 'false');
        b.addEventListener('click', function () { sel.day = this.dataset.iso; sel.time = null; renderDays(); renderTimes(); });
        daysEl.appendChild(b);
      }
    }
    function renderTimes() {
      timesEl.innerHTML = '';
      if (!sel.day) { timesEl.innerHTML = '<p class="bk-hint">' + L('Pick a day to see open times.', 'Elija un día para ver las horas disponibles.') + '</p>'; form.hidden = true; return; }
      var sat = new Date(sel.day + 'T12:00:00').getDay() === 6;
      (sat ? SAT : SLOTS).forEach(function (t) {
        var b = el('button', 'bk-time'); b.type = 'button'; b.textContent = t; var tk = taken(sel.day, t);
        b.disabled = tk; if (tk) b.title = L('Already booked', 'Ya reservado');
        b.setAttribute('aria-pressed', sel.time === t ? 'true' : 'false');
        b.addEventListener('click', function () { sel.time = t; renderTimes(); form.hidden = false; var n = form.querySelector('[name=name]'); if (window.matchMedia('(min-width:720px)').matches) n.focus(); });
        timesEl.appendChild(b);
      });
      form.hidden = !sel.time;
      bk.querySelector('.bk-sum').innerHTML = sel.time ? '📅 <b>' + AR.fmtDay(sel.day, lang()) + '</b> · ' + sel.time : '';
    }
    AR.prefillBooking = function () {
      var p = null; try { p = JSON.parse(sessionStorage.getItem('ar-book')); } catch (e) {}
      if (!p) return; if (p.svc) form.service.value = p.svc; if (p.name && !form.name.value) form.name.value = p.name;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = true;
      form.querySelectorAll('[required]').forEach(function (i) { var bad = !i.value.trim(); i.classList.toggle('err', bad); if (bad) ok = false; });
      if (!ok) { toast(L('Please add your name, phone and address.', 'Por favor complete nombre, teléfono y dirección.')); return; }
      var name = form.name.value.trim(), first = name.split(' ')[0], svc = form.service.value, addr = form.address.value.trim();
      var p = null; try { p = JSON.parse(sessionStorage.getItem('ar-book')); } catch (x) {}
      var db0 = AR.load(), prevLead = db0.leads.filter(function (l) { return l.isNew && l.status === 'nueva' && l.name.split(' ')[0].toLowerCase() === first.toLowerCase(); })[0];
      if (prevLead) { db0.leads.splice(db0.leads.indexOf(prevLead), 1); AR.save(db0); }
      var lead = AR.addLead({ name: name, town: '—', service: svc, detail: form.notes.value.trim() || (prevLead ? prevLead.detail : ''), est: p && p.est && p.svc === svc ? p.est : (prevLead && prevLead.service === svc ? prevLead.est : null), source: p || prevLead ? 'chat' : 'web', status: 'visita', phone: form.phone.value.trim(),
        msg: form.notes.value.trim(),
        sum: (prevLead ? 'Primero pidió un estimado en el chat y después agendó visita' : 'Agendó visita por la web') + ' para ' + AR.SVC[svc].es.toLowerCase() + '. ' + (form.notes.value.trim() ? 'Nota del cliente: “' + form.notes.value.trim() + '”.' : '') + ' Escribió en ' + (lang() === 'es' ? 'español' : 'inglés') + '.' });
      AR.addVisit({ lead: lead.id, name: name, date: sel.day, time: sel.time, address: addr, service: svc, reminder: form.remind.checked });
      try { sessionStorage.setItem('ar-name', first); sessionStorage.removeItem('ar-book'); } catch (x) {}
      var dayEn = AR.fmtDay(sel.day, 'en'), dayLg = AR.fmtDay(sel.day, lang());
      var prev = new Date(sel.day + 'T12:00:00'); prev.setDate(prev.getDate() - 1);
      done.querySelector('.bk-when').innerHTML = '<b>' + dayLg + '</b> · ' + sel.time;
      done.querySelector('.bk-first').textContent = first;
      done.querySelector('.sms-txt').textContent = 'Andes Ridge Painting: Hi ' + first + '! Your free estimate visit is confirmed for ' + dayEn + ' at ' + sel.time + '. José will come to ' + addr + '. Reply C to confirm or R to reschedule.';
      done.querySelector('.bk-rem').textContent = form.remind.checked ? L('Automatic reminder scheduled for ', 'Recordatorio automático programado para el ') + AR.fmtDay(prev.toISOString().slice(0, 10), lang()) + ' · ' + sel.time : L('No reminder requested.', 'Sin recordatorio.');
      done.dataset.ics = [sel.day, sel.time, addr].join('|');
      bk.querySelector('.bk-steps').hidden = true; done.hidden = false; done.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    done.querySelector('.bk-ics').addEventListener('click', function () {
      var p = done.dataset.ics.split('|'), m = p[1].match(/(\d+):(\d+) (AM|PM)/), h = +m[1] % 12 + (m[3] === 'PM' ? 12 : 0);
      var dt = p[0].replace(/-/g, '') + 'T' + ('0' + h).slice(-2) + m[2] + '00', end = p[0].replace(/-/g, '') + 'T' + ('0' + (h + 1)).slice(-2) + m[2] + '00';
      var ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Andes Ridge demo//EN\r\nBEGIN:VEVENT\r\nUID:' + Date.now() + '@andesridge-demo\r\nDTSTART:' + dt + '\r\nDTEND:' + end + '\r\nSUMMARY:Free painting estimate visit (demo)\r\nLOCATION:' + p[2].replace(/[,;]/g, ' ') + '\r\nEND:VEVENT\r\nEND:VCALENDAR';
      var a = el('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'andes-ridge-visit.ics'; document.body.appendChild(a); a.click(); a.remove();
    });
    done.querySelector('.bk-again').addEventListener('click', function () { sel = { day: null, time: null }; form.reset(); done.hidden = true; bk.querySelector('.bk-steps').hidden = false; renderDays(); renderTimes(); });
    renderDays(); renderTimes(); AR.prefillBooking();
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { renderDays(); renderTimes(); }); });
  })();
})();
