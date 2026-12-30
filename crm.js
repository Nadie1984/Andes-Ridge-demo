// Andes Ridge demo — Fase 5: CRM del pintor (en español).
// Funciona de verdad en el navegador: crear, editar y borrar clientes, cotizaciones,
// visitas, trabajos, facturas y pagos. Los datos se guardan en este aparato (localStorage).
// Los envíos (WhatsApp, texto, correo) y la IA son simulados. Empresa y datos de ejemplo.
(function () {
  'use strict';
  var esc = AR.esc, money = AR.money;
  function toast(m) { AR.toast(m); var t = document.querySelectorAll('.toast'); t = t[t.length - 1]; if (t) { t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); } }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var CRMV = 4;

  // ================= utilidades =================
  function today() { return AR.dayISO(0); }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function diff(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
  function fd(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('es-US', { day: 'numeric', month: 'short' }).replace('.', '') : '—'; }
  function fdl(iso) { return cap(new Date(iso + 'T12:00:00').toLocaleDateString('es-US', { weekday: 'long', day: 'numeric', month: 'long' })); }
  function fdw(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('es-US', { weekday: 'short' }).replace('.', ''); }
  function rel(iso) { var d = diff(iso, today()); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : d === -1 ? 'mañana' : d > 0 ? 'hace ' + d + ' días' : 'en ' + (-d) + ' días'; }
  function dayName(iso) { var d = diff(today(), iso); return (d === 0 ? 'Hoy · ' : d === 1 ? 'Mañana · ' : '') + fdl(iso); }
  function first(n) { return String(n || '').split(/[ &]/)[0]; }
  function num(v) { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function tm(t) { var m = String(t).match(/(\d+):(\d+) ?(AM|PM)/); return m ? (+m[1] % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2] : 0; }
  function byId(a, id) { for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function sum(a, f) { return a.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
  function normPhone(p) { return String(p || '').replace(/\D/g, '').slice(-10); }
  function isDemoPhone(p) { var d = normPhone(p); return !d || d.slice(3, 6) === '555'; }
  function stars(n) { return '<span class="pn-stars" aria-label="' + n + ' de 5 estrellas">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(0, 5 - n) + '</i></span>'; }
  var SLOTS = []; (function () { for (var h = 7; h <= 18; h++) [0, 30].forEach(function (m) { SLOTS.push((h % 12 || 12) + ':' + (m ? '30' : '00') + ' ' + (h < 12 ? 'AM' : 'PM')); }); })();
  var TOWNS = ['Asheville', 'Weaverville', 'Black Mountain', 'Woodfin', 'Hendersonville', 'Fletcher', 'Candler', 'Swannanoa', 'Mars Hill'];
  var SRC = { chat: 'Chat con IA', form: 'Formulario', web: 'Sitio web', phone: 'Llamada / WhatsApp', google: 'Google', ref: 'Recomendación' };
  var SVCK = ['interior', 'exterior', 'cabinets', 'deck', 'drywall'];
  function SVC(k) { return (AR.SVC[k] || AR.SVC.interior).es; }
  function SVCen(k) { return (AR.SVC[k] || AR.SVC.interior).en; }
  var UNIT = { global: ['global', 'lump sum'], pieza: ['pieza', 'room'], ft2: ['pie²', 'sq ft'], ft: ['pie lineal', 'lin ft'], u: ['unidad', 'each'], h: ['hora', 'hour'] };
  var TERMS = { t1: ['Pintura premium incluida', 'Premium paint included'], t2: ['Muebles y pisos protegidos', 'Furniture and floors fully protected'], t3: ['Limpieza diaria al terminar cada jornada', 'Daily clean-up'], t4: ['Garantía de mano de obra de 2 años', '2-year workmanship warranty'], t5: ['Colores a elección del cliente', 'Colors of your choice'] };
  var METHODS = ['Efectivo', 'Cheque', 'Zelle', 'Tarjeta (link de pago)', 'Venmo', 'Transferencia'];
  var BRANDS = ['Sherwin-Williams', 'Benjamin Moore', 'Behr', 'PPG', 'Otra'];

  // ================= datos =================
  var CATALOG = [
    ['prep', 'Proteger muebles y pisos, preparar', 'Furniture & floor protection, prep', 'global', 150],
    ['wash', 'Lavado a presión', 'Pressure washing', 'global', 350],
    ['scrape', 'Raspar y lijar pintura suelta', 'Scrape & sand loose paint', 'h', 55],
    ['caulk', 'Sellar grietas y masillar', 'Caulk & patch', 'global', 300],
    ['walls', 'Paredes de una pieza, 2 manos', 'Room walls, 2 coats', 'pieza', 450],
    ['ceil', 'Cielo de una pieza, 2 manos', 'Ceiling, 2 coats', 'pieza', 180],
    ['trim', 'Puertas y molduras', 'Doors & trim', 'u', 120],
    ['ext', 'Exterior: cuerpo de la casa, 2 manos', 'Exterior body, 2 coats', 'ft2', 2.2],
    ['exttrim', 'Exterior: molduras y aleros', 'Exterior trim & fascia', 'ft', 3],
    ['board', 'Cambiar tabla podrida', 'Replace rotted board', 'u', 95],
    ['cab', 'Puertas y cajones de gabinete', 'Cabinet doors & drawer fronts', 'u', 195],
    ['dclean', 'Deck: limpiar y lijar', 'Deck clean & sand', 'ft2', 1.75],
    ['dstain', 'Deck: tinte o pintura, 2 manos', 'Deck stain or paint, 2 coats', 'ft2', 2.75],
    ['patch', 'Reparación de drywall', 'Drywall patch & repair', 'u', 85],
    ['mat', 'Pintura premium y materiales', 'Premium paint & materials', 'global', 600]
  ];
  var TPL = {
    interior: [['prep', 1], ['walls', 4], ['ceil', 4], ['trim', 6], ['mat', 1, 400]],
    exterior: [['wash', 1], ['scrape', 12], ['caulk', 1], ['ext', 2000], ['exttrim', 400], ['board', 2], ['mat', 1, 1800]],
    cabinets: [['prep', 1, 340], ['cab', 28], ['mat', 1]],
    deck: [['prep', 1, 160], ['dclean', 300], ['dstain', 300], ['board', 2], ['mat', 1, 450]],
    drywall: [['patch', 3], ['mat', 1, 125]]
  };
  function defaults() {
    return {
      owner: 'José', company: 'Andes Ridge Painting Co.', phone: '(828) 555-0147', email: 'hello@andesridgepainting.com', town: 'Weaverville, NC',
      deposit: 30, valid: 30, due: 7, nextQ: 1051, nextI: 2041,
      hours: { week: '8:00 AM, 10:00 AM, 1:00 PM y 3:30 PM', sat: '9:00 AM y 11:00 AM', sun: 'Cerrado' },
      auto: { follow: true, remind: true, review: true, pay: true, onway: true },
      catalog: CATALOG.map(function (c) { return { id: c[0], es: c[1], en: c[2], unit: c[3], price: c[4] }; })
    };
  }
  function items(list, cat) {
    return list.map(function (t) { var c = byId(cat, t[0]); return { es: c.es, en: c.en, unit: c.unit, qty: t[1], price: t[2] != null ? t[2] : c.price }; });
  }
  function qTotal(q) { return Math.round(sum(q.items, function (i) { return num(i.qty) * num(i.price); })); }
  function iTotal(i) { return Math.round(sum(i.items, function (x) { return num(x.amount); })); }
  function iPaid(i) { return Math.round(sum(i.payments || [], function (p) { return num(p.amt); })); }

  // Semilla del CRM: parte de los datos de ejemplo de Fase 4 y los enriquece.
  function crmSeed(old) {
    var base = AR.seed(), s = defaults(), cat = s.catalog, D = AR.dayISO;
    var db = { v: 1, crm: CRMV, created: Date.now(), settings: s, leads: base.leads, visits: base.visits, jobs: base.jobs, clients: [], quotes: [], invoices: [] };
    db.leads.push(
      { id: 'L9', name: 'Paul & Maria Romero', town: 'Weaverville', service: 'exterior', detail: '2-story, 1,500–2,500 sq ft, wood siding', source: 'ref', status: 'ganada', date: D(-14), phone: '(828) 555-0158', amount: 8400, msg: 'Hola José, nos recomendó la familia Ortiz. Queremos pintar la casa por fuera.', sum: 'Recomendados por clientes. Exterior de 2 pisos. Ganado por $8.400; parte en unos días.' },
      { id: 'L10', name: 'Steve Kim', town: 'Asheville', service: 'interior', detail: '5 rooms, walls + some ceilings', source: 'google', status: 'enviada', date: D(-8), phone: '(828) 555-0131', msg: 'Need 5 rooms painted, moving in next month.', sum: 'Se cambia el próximo mes. 5 piezas y 3 cielos. Cotización enviada hace 6 días, la abrió 2 veces.' },
      { id: 'L11', name: 'Anne Whitaker', town: 'Asheville', service: 'cabinets', detail: 'Large kitchen, painted cabinets', source: 'chat', status: 'visita', date: D(-2), phone: '(828) 555-0186', msg: 'We want to change our cabinet color to a deep green.', sum: 'Quiere cambiar sus gabinetes a verde oscuro. Visita agendada mañana.' },
      { id: 'L12', name: 'Chris Palmer', town: 'Woodfin', service: 'deck', detail: 'Over 400 sq ft, weathered', source: 'web', status: 'visita', date: D(-1), phone: '(828) 555-0119', msg: 'Big deck, gray and weathered. Stain or paint?', sum: 'Deck grande, gris y gastado; no sabe si teñir o pintar. Visita agendada.' },
      { id: 'L13', name: 'Patricia Long', town: 'Asheville', service: 'exterior', detail: '2-story, fiber cement', source: 'google', status: 'ganada', date: D(-30), phone: '(828) 555-0102', amount: 9800, sum: 'Exterior completo. Ganado por $9.800. Terminado; falta pagar el saldo.' },
      { id: 'L14', name: 'Mark & Jen Ellis', town: 'Weaverville', service: 'cabinets', detail: 'Medium kitchen', source: 'chat', status: 'ganada', date: D(-38), phone: '(828) 555-0144', amount: 5600, sum: 'Gabinetes de cocina. Ganado por $5.600. Terminado y pagado.' }
    );
    byId(db.visits, 'V3').lead = 'L11'; byId(db.visits, 'V4').lead = 'L12';
    var info = {
      'Sarah Mitchell': { address: '58 Reems Creek Rd, Weaverville', email: 'sarah.m@example.com' },
      'Tom & Karen Becker': { address: '41 Laurel Cir, Black Mountain', email: 'beckers@example.com' },
      'Linda Hayes': { address: '12 Kimberly Ave, Asheville', email: 'linda.hayes@example.com', colors: [{ area: 'Living', brand: 'Sherwin-Williams', color: 'Agreeable Gray', code: 'SW 7029' }] },
      'Mike Douglas': { address: '305 Old Marshall Hwy, Woodfin', colors: [{ area: 'Deck', brand: 'Behr', color: 'Cedar Naturaltone', code: 'ST-533' }] },
      'Emily Carter': { address: '77 Church St, Hendersonville', email: 'emily.c@example.com', colors: [{ area: 'Dormitorios', brand: 'Benjamin Moore', color: 'Pale Oak', code: 'OC-20' }, { area: 'Pasillo', brand: 'Benjamin Moore', color: 'White Dove', code: 'OC-17' }] },
      'Greg Sullivan': { address: '19 Montreat Rd, Black Mountain', email: 'gsullivan@example.com', colors: [{ area: 'Paredes', brand: 'Sherwin-Williams', color: 'Alabaster', code: 'SW 7008' }, { area: 'Molduras', brand: 'Sherwin-Williams', color: 'Extra White', code: 'SW 7006' }] },
      'Rachel & Ben Ortiz': { address: '9 Hamburg Mtn Rd, Weaverville', lang: 'es' },
      'Anne Whitaker': { address: '220 Merrimon Ave, Asheville' },
      'Chris Palmer': { address: '17 Elk Mountain Rd, Woodfin' },
      'Paul & Maria Romero': { address: '33 Monticello Rd, Weaverville', lang: 'es', colors: [{ area: 'Cuerpo', brand: 'Sherwin-Williams', color: 'Naval', code: 'SW 6244' }, { area: 'Molduras', brand: 'Sherwin-Williams', color: 'Pure White', code: 'SW 7005' }] },
      'Steve Kim': { address: '88 Edgewood Rd, Asheville', email: 'stevek@example.com' },
      'Patricia Long': { address: '140 Kenilworth Rd, Asheville', email: 'plong@example.com', colors: [{ area: 'Cuerpo', brand: 'Benjamin Moore', color: 'Hale Navy', code: 'HC-154' }] },
      'Mark & Jen Ellis': { address: '6 Garrison Branch Rd, Weaverville', colors: [{ area: 'Gabinetes', brand: 'Sherwin-Williams', color: 'Urbane Bronze', code: 'SW 7048' }] }
    };
    // historial de los últimos 3 meses (para el informe y la lista de clientes antiguos)
    var names = ['Laura Bennett', 'James Foster', 'Olivia Reed', 'Daniel Brooks', 'Megan Price', 'Kevin Walsh', 'Hannah Cole', 'Ryan Porter', 'Sophia Grant', 'Brian Lowe', 'Amy Chen', 'Carlos & Ana Ruiz', 'Nicole Ward', 'Jason Hale', 'Rebecca Stone', 'Victor Morales', 'Julie Banks', 'Eric Dunn', 'Karen Mills', 'Tyler Ross', 'Grace Kelly-Ford', 'Luis Herrera'];
    var srcs = ['google', 'chat', 'google', 'ref', 'web', 'chat', 'phone', 'google', 'chat', 'ref', 'web'];
    var amts = { interior: [1400, 5200], exterior: [5200, 12500], cabinets: [3600, 7800], deck: [900, 3400], drywall: [250, 900] };
    var r = 7; function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var hInv = 1990, hQ = 1000;
    names.forEach(function (n, i) {
      var off = -92 + i * 3 + Math.floor(rnd() * 3), svc = SVCK[Math.floor(rnd() * 5)], a = amts[svc];
      var amt = Math.round((a[0] + rnd() * (a[1] - a[0])) / 50) * 50, won = rnd() < 0.62, id = 'H' + i;
      var es = /Ruiz|Morales|Herrera/.test(n);
      db.leads.push({ id: id, name: n, town: TOWNS[i % 5], service: svc, source: srcs[i % srcs.length], status: won ? 'ganada' : 'perdida', date: D(off), phone: '(828) 555-0' + (200 + i), amount: won ? amt : null, est: [amt, amt], hist: true,
        sum: won ? SVC(svc) + '. Trabajo terminado y pagado.' : SVC(svc) + '. No siguió (' + ['precio', 'eligió a otro', 'lo dejó para más adelante'][i % 3] + ').' });
      info[n] = { address: (100 + i * 7) + ' ' + ['Hillside St', 'Beaverdam Rd', 'Lakeshore Dr', 'Patton Ave', 'Main St'][i % 5] + ', ' + TOWNS[i % 5], lang: es ? 'es' : 'en' };
      if (won) {
        var fin = Math.min(off + 9, -3);
        db.jobs.push({ id: 'HJ' + i, lead: id, name: n, town: TOWNS[i % 5], service: svc, status: 'terminado', start: D(off + 5), end: D(fin), finished: D(fin), total: amt, hist: true });
        db.invoices.push({ id: 'HI' + i, num: hInv++, job: 'HJ' + i, date: D(fin), due: D(fin + 7), kind: 'total', sent: D(fin), items: [{ es: SVC(svc), en: SVCen(svc), amount: amt }], payments: [{ d: D(Math.min(fin + 2, 0)), amt: amt, method: METHODS[i % 4] }] });
      }
      hQ++;
    });
    // cotizaciones
    function Q(id, lead, svc, list, st, date, extra) {
      var q = { id: id, num: s.nextQ++, lead: lead, service: svc, date: date, items: items(list, cat), deposit: s.deposit, terms: ['t1', 't2', 't4'], note: '', status: st, sent: st !== 'borrador' ? date : null, follow: [] };
      for (var k in extra) q[k] = extra[k];
      db.quotes.push(q); var l = byId(db.leads, lead); if (l) l.quote = id; return q;
    }
    Q('Q1', 'L14', 'cabinets', [['prep', 1, 320], ['cab', 24], ['mat', 1]], 'aceptada', D(-36), { decided: D(-34) });
    Q('Q2', 'L13', 'exterior', [['wash', 1], ['scrape', 16], ['caulk', 1, 450], ['ext', 2200], ['exttrim', 450], ['mat', 1, 1930]], 'aceptada', D(-28), { decided: D(-26) });
    Q('Q3', 'L8', 'interior', [['prep', 1, 260], ['walls', 8], ['ceil', 8], ['trim', 10], ['mat', 1, 400]], 'aceptada', D(-15), { decided: D(-14) });
    Q('Q4', 'L6', 'drywall', [['patch', 3], ['mat', 1, 125]], 'rechazada', D(-11), { decided: D(-9), reason: 'Precio' });
    Q('Q5', 'L5', 'interior', [['prep', 1], ['walls', 3], ['mat', 1, 150]], 'aceptada', D(-8), { decided: D(-7) });
    Q('Q6', 'L4', 'deck', [['prep', 1, 160], ['dclean', 300], ['dstain', 300], ['board', 2], ['mat', 1, 450]], 'aceptada', D(-5), { decided: D(-5) });
    Q('Q7', 'L9', 'exterior', [['wash', 1], ['scrape', 10], ['caulk', 1], ['ext', 1800], ['exttrim', 380], ['board', 4], ['mat', 1, 1720]], 'aceptada', D(-11), { decided: D(-9), terms: ['t1', 't2', 't4', 't5'] });
    Q('Q8', 'L10', 'interior', [['prep', 1], ['walls', 5], ['ceil', 3], ['mat', 1, 300]], 'enviada', D(-6), { follow: [D(-3)], views: 2 });
    Q('Q9', 'L3', 'cabinets', [['prep', 1, 340], ['cab', 28], ['mat', 1]], 'enviada', D(-3), { views: 1 });
    // trabajos (los de Fase 4 + nuevos)
    function upd(id, o) { var j = byId(db.jobs, id); for (var k in o) j[k] = o[k]; }
    upd('J1', { lead: 'L5', quote: 'Q5', start: D(-1), end: D(1), total: 1650, crew: 'José y Lucía' });
    upd('J2', { lead: 'L4', quote: 'Q6', start: D(-3), end: D(-1), total: 2150, crew: 'José y Marco' });
    upd('J3', { lead: 'L8', quote: 'Q3', start: D(-9), end: D(-5), total: 6900, crew: 'José y Lucía' });
    upd('J4', { lead: 'L13', quote: 'Q2', start: D(-18), end: D(-11), total: 9800, crew: 'José, Lucía y Marco' });
    upd('J5', { lead: 'L14', quote: 'Q1', start: D(-27), end: D(-20), total: 5600, crew: 'José y Marco' });
    db.jobs.push({ id: 'J6', lead: 'L9', quote: 'Q7', name: 'Paul & Maria Romero', town: 'Weaverville', service: 'exterior', status: 'por empezar', start: D(4), end: D(9), total: 8400, crew: 'José, Lucía y Marco' });
    // facturas y pagos
    function I(id, job, kind, amt, date, dueIn, pays) {
      var j = byId(db.jobs, job), lbl = { anticipo: ['Anticipo', 'Deposit'], saldo: ['Saldo final', 'Final balance'], total: ['Trabajo completo', 'Full project'] }[kind];
      db.invoices.push({ id: id, num: s.nextI++, job: job, date: date, due: addDays(date, dueIn), kind: kind, sent: date, items: [{ es: lbl[0] + ' · ' + SVC(j.service), en: lbl[1] + ' · ' + SVCen(j.service), amount: amt }], payments: pays || [] });
    }
    I('I1', 'J5', 'anticipo', 1680, D(-34), 7, [{ d: D(-33), amt: 1680, method: 'Zelle' }]);
    I('I2', 'J5', 'saldo', 3920, D(-20), 7, [{ d: D(-19), amt: 3920, method: 'Cheque' }]);
    I('I3', 'J4', 'anticipo', 2940, D(-26), 7, [{ d: D(-25), amt: 2940, method: 'Tarjeta (link de pago)' }]);
    I('I4', 'J4', 'saldo', 6860, D(-11), 7, [{ d: D(-9), amt: 3920, method: 'Cheque' }]);
    I('I5', 'J3', 'anticipo', 2070, D(-14), 7, [{ d: D(-13), amt: 2070, method: 'Zelle' }]);
    I('I6', 'J3', 'saldo', 4830, D(-5), 7, [{ d: D(-4), amt: 4830, method: 'Tarjeta (link de pago)' }]);
    I('I7', 'J1', 'anticipo', 495, D(-7), 7, [{ d: D(-6), amt: 495, method: 'Efectivo' }]);
    I('I8', 'J2', 'anticipo', 645, D(-5), 7, [{ d: D(-5), amt: 645, method: 'Zelle' }]);
    I('I9', 'J2', 'saldo', 1505, D(-1), 7, []);
    I('I10', 'J6', 'anticipo', 2520, D(-9), 12, []);
    // clientes (se crean desde proyectos, visitas y trabajos)
    sync(db);
    db.clients.forEach(function (c) {
      var x = info[c.name] || {}; c.address = c.address || x.address || ''; c.email = x.email || ''; if (x.lang) c.lang = x.lang;
      c.colors = x.colors || [];
    });
    var notes = {
      'Linda Hayes': [[-3, 'Le gustó la muestra de blanco "Alabaster". Pregunta si podemos partir después de Navidad.']],
      'Greg Sullivan': [[-5, 'Muy contento. Dijo que nos va a recomendar a dos vecinos.'], [-12, 'Tiene perro: dejar el portón cerrado.']],
      'Paul & Maria Romero': [[-9, 'Pagan el anticipo cuando vuelvan de viaje. Prefieren WhatsApp en español.']],
      'Patricia Long': [[-4, 'Quedó de pagar el resto la próxima semana.']],
      'Emily Carter': [[-1, 'Empezamos ayer. Llave escondida en la maceta azul.']]
    };
    seedBuys(db);
    db.clients.forEach(function (c) { (notes[c.name] || []).forEach(function (n) { c.notes.unshift({ id: uid('n'), d: D(n[0]), t: n[1] }); }); });
    // lo que llegó desde el sitio antes de la actualización
    if (old) {
      (old.leads || []).forEach(function (l) { if (l.isNew) db.leads.unshift(l); });
      (old.visits || []).forEach(function (v) { if (v.isNew) db.visits.push(v); });
      (old.jobs || []).forEach(function (j) { var k = byId(db.jobs, j.id); if (k && j.status === 'recibida' && j.isNew) { k.status = 'recibida'; k.stars = j.stars; k.text = j.text; k.isNew = true; k.private = j.private; } else if (!k && /^NJ/.test(j.id)) db.jobs.unshift(j); });
      sync(db);
    }
    return db;
  }

  function seedBuys(db) {
    var buys = {
      'Greg Sullivan': [['J3', -9, '3842', 'Emerald Interior Acrylic Latex · Matte', 'Alabaster SW 7008', { base: 'Extra White', rows: [['W1', '', '12', '1', ''], ['Y3', '', '3', '', '1'], ['N1', '', '2', '1', '']] }, 10, 879.5], ['J3', -8, '3842', 'Emerald Urethane Trim Enamel · Satin', 'Extra White SW 7006', { base: 'Extra White', rows: [] }, 4, 349.8]],
      'Patricia Long': [['J4', -18, '7710', 'Duration Exterior Acrylic Latex · Satin', 'Hale Navy HC-154 (igualado)', { base: 'Deep', rows: [['B1', '1', '8', '1', ''], ['L1', '2', '12', '', '1'], ['R2', '', '4', '1', '']] }, 14, 1189.3], ['J4', -16, '7710', 'Loxon Exterior Primer', 'Blanco', { base: 'Extra White', rows: [] }, 5, 284.75]],
      'Emily Carter': [['J1', -1, '5126', 'SuperPaint Interior · Eggshell', 'Pale Oak OC-20 (igualado)', { base: 'Extra White', rows: [['Y3', '', '6', '', '1'], ['N1', '', '3', '1', ''], ['B1', '', '', '1', '1']] }, 3, 209.85]]
    };
    db.clients.forEach(function (c) { if (buys[c.name] && !(c.purchases || []).length) c.purchases = buys[c.name].map(function (b) { return { id: uid('P'), job: b[0], d: AR.dayISO(b[1]), store: 'Sherwin-Williams #' + b[2], product: b[3], color: b[4], formula: b[5], qty: b[6], price: b[7] }; }); });
  }
  // Conecta lo que llega desde el sitio (chat, formulario, agenda, reseña) con fichas de clientes.
  function findClient(db, name, phone) {
    var p = normPhone(phone), n = String(name || '').trim().toLowerCase();
    return db.clients.filter(function (c) { return (p && p.length >= 7 && normPhone(c.phone) === p) || (n && c.name.toLowerCase() === n); })[0];
  }
  function ensureClient(db, o) {
    var c = findClient(db, o.name, o.phone);
    if (!c) {
      c = { id: uid('C'), name: o.name || 'Cliente sin nombre', phone: o.phone || '', email: o.email || '', address: o.address || '', town: o.town && o.town !== '—' ? o.town : '', lang: o.lang || 'en', source: o.source || 'web', created: o.date || today(), notes: [], colors: [] };
      db.clients.push(c);
    } else {
      if (!c.phone && o.phone) c.phone = o.phone; if (!c.address && o.address) c.address = o.address; if (!c.town && o.town && o.town !== '—') c.town = o.town;
    }
    return c;
  }
  function sync(db) {
    db.clients = db.clients || []; db.clients.forEach(function (c) { if (!c.purchases) c.purchases = []; }); db.quotes = db.quotes || []; db.invoices = db.invoices || [];
    db.leads.forEach(function (l) {
      if (!l.client || !byId(db.clients, l.client)) {
        var c = ensureClient(db, { name: l.name, phone: l.phone, town: l.town, source: l.source, date: l.date, lang: /[áéíóñ¿]/i.test(l.msg || '') ? 'es' : 'en' });
        l.client = c.id;
      }
    });
    db.visits.forEach(function (v) {
      if (!v.lead) { var lv = db.leads.filter(function (l) { return l.name === v.name; })[0]; if (lv) v.lead = lv.id; }
      if (!v.client || !byId(db.clients, v.client)) { var l = byId(db.leads, v.lead); v.client = l ? l.client : ensureClient(db, { name: v.name, address: v.address }).id; }
      var c = byId(db.clients, v.client); if (c && !c.address && v.address) c.address = v.address;
      v.type = v.type || 'visita';
    });
    db.jobs.forEach(function (j) {
      if (!j.lead) { var lj = db.leads.filter(function (l) { return l.name === j.name && l.status === 'ganada'; })[0]; if (lj) j.lead = lj.id; }
      if (!j.client || !byId(db.clients, j.client)) { var l = byId(db.leads, j.lead); j.client = l ? l.client : ensureClient(db, { name: j.name, town: j.town }).id; }
    });
    db.quotes.forEach(function (q) { if (!q.client) { var l = byId(db.leads, q.lead); if (l) q.client = l.client; } });
    db.invoices.forEach(function (i) { if (!i.client) { var j = byId(db.jobs, i.job); if (j) i.client = j.client; } });
    return db;
  }
  function loadDB() {
    var d = AR.load();
    if (d.crm === 2 || d.crm === 3) { sync(d); d.clients.forEach(function (c) { c.purchases = c.purchases.filter(function (x) { return typeof x.formula !== 'string' || x.img; }); }); seedBuys(d); d.crm = CRMV; AR.save(d); }
    else if (d.crm !== CRMV) { d = crmSeed(d); AR.save(d); }
    else { var n = JSON.stringify(d); sync(d); if (JSON.stringify(d) !== n) AR.save(d); }
    return d;
  }
  var db = loadDB(), S = db.settings;
  function save() { AR.save(db); badges(); }
  function C(id) { return byId(db.clients, id); }
  function lead(id) { return byId(db.leads, id); }
  function log(cid, t) { var c = C(cid); if (c) c.notes.unshift({ id: uid('n'), d: today(), t: t, sys: true }); }

  // ================= estado de clientes =================
  var ST = { nueva: ['Nuevo', 'st-new'], visita: ['Visita agendada', 'st-visit'], enviada: ['Cotización enviada', 'st-sent'], ganada: ['Trabajo ganado', 'st-won'], perdida: ['Perdido', 'st-lost'], terminado: ['Trabajo terminado', 'st-done'], curso: ['Trabajo en curso', 'st-won'], sin: ['Sin proyecto', 'st-lost'] };
  function cLeads(cid) { return db.leads.filter(function (l) { return l.client === cid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function cJobs(cid) { return db.jobs.filter(function (j) { return j.client === cid; }); }
  function cQuotes(cid) { return db.quotes.filter(function (q) { return q.client === cid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function cInv(cid) { return db.invoices.filter(function (i) { return i.client === cid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function stage(cid) {
    var l = cLeads(cid)[0];
    if (!l) { var j0 = cJobs(cid)[0]; return j0 ? (isDone(j0) ? 'terminado' : 'curso') : 'sin'; }
    if (l.status === 'ganada') { var j = cJobs(cid).filter(function (x) { return x.lead === l.id; })[0]; return j && isDone(j) ? 'terminado' : j && j.status === 'en curso' ? 'curso' : 'ganada'; }
    return l.status;
  }
  function isDone(j) { return ['pedido', 'recibida', 'terminado'].indexOf(j.status) > -1; }
  function jInvoiced(j) { return sum(db.invoices.filter(function (i) { return i.job === j.id; }), iTotal); }
  function jPaid(j) { return sum(db.invoices.filter(function (i) { return i.job === j.id; }), iPaid); }
  function iStatus(i) { var p = iPaid(i), t = iTotal(i); return p >= t ? 'pagada' : i.due < today() ? 'vencida' : p > 0 ? 'parcial' : 'pendiente'; }
  var IST = { pagada: ['Pagada', 'st-won'], vencida: ['Vencida', 'st-new st-due'], parcial: ['Pago parcial', 'st-sent'], pendiente: ['Por cobrar', 'st-visit'] };
  var QST = { borrador: ['Borrador', 'st-lost'], enviada: ['Enviada', 'st-sent'], aceptada: ['Aceptada', 'st-won'], rechazada: ['Rechazada', 'st-lost'] };
  function chip(a) { return '<span class="st ' + a[1] + '">' + a[0] + '</span>'; }
  function phoneBtns(c, small) {
    return '<a href="' + (isDemoPhone(c.phone) ? '#' : 'tel:' + normPhone(c.phone)) + '" class="pbtn call' + (small ? '' : ' big') + '" data-act="call" data-id="' + c.id + '">📞 Llamar</a>' +
      '<a href="' + (isDemoPhone(c.phone) ? '#' : 'https://wa.me/1' + normPhone(c.phone)) + '" target="_blank" rel="noopener" class="pbtn wa' + (small ? '' : ' big') + '" data-act="wa" data-id="' + c.id + '">💬 WhatsApp</a>';
  }

  // ================= modal, confirmación, formularios =================
  var onClose = null, lastFocus = null;
  function modal(html, cls, after) {
    var b = $('.pn-modal-box'), wasOpen = !$('.pn-modal').hidden;
    if (!wasOpen) lastFocus = document.activeElement;
    b.className = 'pn-modal-box' + (cls ? ' ' + cls : ''); $('.pn-modal-body').innerHTML = html; $('.pn-modal').hidden = false; document.body.classList.add('aic-open'); b.scrollTop = 0; onClose = after || null;
    var h = $('.pn-modal-body h2'); if (h) { h.id = 'pn-mt'; b.setAttribute('aria-labelledby', 'pn-mt'); }
    var f = $('.pn-modal-body input:not([type=hidden]):not([type=file]),.pn-modal-body textarea');
    if (f && window.innerWidth > 720 && !f.dataset.nofocus) f.focus(); else { b.setAttribute('tabindex', '-1'); b.focus({ preventScroll: true }); }
  }
  function closeModal() {
    $('.pn-modal').hidden = true; document.body.classList.remove('aic-open'); var f = onClose; onClose = null; if (f) { f(); return; }
    if (lastFocus && document.body.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  // mantener el foco dentro de la ventana mientras está abierta
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || $('.pn-modal').hidden) return;
    var els = $$('.pn-modal-box a[href],.pn-modal-box button:not([disabled]),.pn-modal-box input:not([type=hidden]),.pn-modal-box select,.pn-modal-box textarea,.pn-modal-box summary').filter(function (x) { return x.offsetParent !== null; });
    if (!els.length) return; var a = els[0], z = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === $('.pn-modal-box'))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  $('.pn-modal-x').addEventListener('click', closeModal);
  $('.pn-modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('.pn-modal').hidden) closeModal(); });
  function ask(title, text, ok, cb, danger) {
    modal('<h2>' + title + '</h2><p class="pn-sub">' + text + '</p><div class="pn-acts wrap"><button type="button" class="pbtn big' + (danger ? ' danger' : '') + '" data-yes>' + ok + '</button><button type="button" class="pbtn ghost big" data-no>Cancelar</button></div>');
    $('.pn-modal-body [data-yes]').addEventListener('click', function () { closeModal(); cb(); });
    $('.pn-modal-body [data-no]').addEventListener('click', closeModal);
  }
  function fld(label, input, cls) { return '<label class="fm-f' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + input + '</label>'; }
  function inp(name, val, type, extra) { return '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '" autocomplete="off"' + (type === 'email' || type === 'tel' ? ' spellcheck="false"' : '') + (type === 'number' ? ' inputmode="decimal"' : '') + (extra || '') + '>'; }
  function sel(name, opts, val, extra) { return '<select name="' + name + '"' + (extra || '') + '>' + opts.map(function (o) { o = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function svcOpts() { return SVCK.map(function (k) { return [k, SVC(k)]; }); }
  function clientOpts(withNew) { var o = db.clients.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (c) { return [c.id, c.name + (c.town ? ' · ' + c.town : '')]; }); if (withNew) o.unshift(['', '— Elegir cliente —']); return o; }
  function formVals(f) { var o = {}; $$('input,select,textarea', f).forEach(function (e) { if (!e.name) return; o[e.name] = e.type === 'checkbox' ? e.checked : e.value.trim(); }); return o; }
  function sendChooser(c, label, cb) {
    var opts = [['wa', '💬 WhatsApp', 'wa'], ['sms', '📱 Mensaje de texto', 'call'], ['mail', '✉️ Correo', 'ghost']];
    return '<p class="pn-lbl" style="margin-top:14px">Enviar a ' + esc(first(c.name)) + ' por:</p><div class="pn-acts wrap">' + opts.map(function (o) { return '<button type="button" class="pbtn big ' + o[2] + '" data-send="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  var CH = { wa: 'WhatsApp', sms: 'mensaje de texto', mail: 'correo' };
  function wireSend(cb) { $$('.pn-modal-body [data-send]').forEach(function (b) { b.addEventListener('click', function () { cb(b.dataset.send); }); }); }
  function sms(title, en, es) { return '<div class="sms"><span class="sms-h">' + title + '</span><p class="sms-txt">' + esc(en) + '</p>' + (es ? '<p class="sms-tr"><b>En español:</b> ' + esc(es) + '</p>' : '') + '</div>'; }

  // ================= navegación =================
  var cur = 'hoy', curArg = null;
  var R = {};
  function go(t, arg, keepScroll) {
    if (!R[t]) t = 'hoy';
    cur = t; curArg = arg || null;
    var navT = t === 'ficha' ? 'clientes' : t;
    $$('.pn-tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === navT || (navT !== 'hoy' && b.dataset.tab === 'mas' && ['resenas', 'informe', 'ajustes'].indexOf(navT) > -1) ? 'true' : 'false'); });
    $$('.pn-sec').forEach(function (s) { s.hidden = s.id !== 't-' + (t === 'ficha' ? 'ficha' : t); });
    R[t](arg);
    if (!keepScroll) window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + t + (arg ? '/' + arg : '')); } catch (e) {}
  }
  function refresh() { R[cur](curArg); }
  $$('.pn-tabs [data-tab]').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.tab); }); });
  function badges() {
    var n = db.leads.filter(function (l) { return l.status === 'nueva'; }).length;
    var r = db.jobs.filter(function (j) { return j.status === 'recibida' && !j.reply; }).length;
    var v = db.invoices.filter(function (i) { return iStatus(i) === 'vencida'; }).length;
    var set = function (k, x) { $$('[data-badge=' + k + ']').forEach(function (e) { e.textContent = x || ''; }); };
    set('clientes', n); set('resenas', r); set('cobros', v); set('mas', r);
  }

  // ================= HOY =================
  R.hoy = function () {
    var h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches', T = today();
    var nuevos = db.leads.filter(function (l) { return l.status === 'nueva'; });
    var hoyItems = dayItems(T);
    var hoyV = hoyItems.filter(function (x) { return x.k === 'v'; });
    var esperando = db.quotes.filter(function (q) { return q.status === 'enviada'; });
    var porCobrar = db.invoices.filter(function (i) { return iStatus(i) !== 'pagada'; });
    var vencidas = porCobrar.filter(function (i) { return iStatus(i) === 'vencida'; });
    var deuda = sum(porCobrar, function (i) { return iTotal(i) - iPaid(i); });
    var sinResp = db.jobs.filter(function (j) { return j.status === 'recibida' && !j.reply; });
    var big = nuevos.slice().sort(function (a, b) { return (b.est ? b.est[1] : 0) - (a.est ? a.est[1] : 0); })[0];
    var trabajosHoy = hoyItems.filter(function (x) { return x.k === 'j'; });
    var pd = plataData();
    var res = [];
    res.push('Hoy tiene <b>' + hoyV.length + (hoyV.length === 1 ? ' visita' : ' visitas') + '</b>' + (hoyV[0] ? ', la primera a las ' + hoyV[0].o.time + ' con ' + esc(hoyV[0].o.name) : '') + (trabajosHoy.length ? ' y ' + trabajosHoy.length + (trabajosHoy.length === 1 ? ' trabajo en curso' : ' trabajos en curso') : '') + '.');
    if (nuevos.length) res.push('Llegaron <b>' + nuevos.length + (nuevos.length === 1 ? ' cliente nuevo' : ' clientes nuevos') + '</b>' + (big ? '; le conviene llamar primero a <b>' + esc(big.name) + '</b> (' + SVC(big.service).toLowerCase() + (big.est && big.est[0] ? ', ' + money(big.est[0]) + ' – ' + money(big.est[1]) : '') + ')' : '') + '.');
    if (esperando.length) res.push('Hay ' + esperando.length + (esperando.length === 1 ? ' cotización esperando respuesta' : ' cotizaciones esperando respuesta') + ' por ' + money(sum(esperando, qTotal)) + (S.auto.follow ? '; el seguimiento automático ya está andando' : '') + '.');
    if (deuda) res.push('Le deben <b>' + money(deuda) + '</b>' + (vencidas.length ? ', y ' + vencidas.length + (vencidas.length === 1 ? ' factura está vencida' : ' facturas están vencidas') : '') + '.');
    if (sinResp.length) res.push('Tiene ' + sinResp.length + (sinResp.length === 1 ? ' reseña' : ' reseñas') + ' sin responder.');

    var todo = [];
    nuevos.forEach(function (l) {
      var c = C(l.client);
      todo.push(li('🆕', 'new', '<b>' + esc(l.name) + '</b> quiere ' + SVC(l.service).toLowerCase() + (l.town && l.town !== '—' ? ' en ' + esc(l.town) : ''), (SRC[l.source] || 'Sitio web') + ' · ' + rel(l.date) + (l.est && l.est[0] ? ' · ' + money(l.est[0]) + ' – ' + money(l.est[1]) : ''),
        phoneBtns(c, 1).split('</a>')[0] + '</a><a href="#" class="pbtn ghost" data-act="ficha" data-id="' + c.id + '">Ver ficha</a>'));
    });
    esperando.filter(function (q) { return diff(q.sent, T) >= 2; }).forEach(function (q) {
      var c = C(q.client); if (!c) return;
      todo.push(li('⏳', 'sent', '<b>' + esc(c.name) + '</b> no ha respondido la cotización #' + q.num, 'Enviada ' + rel(q.sent) + ' · ' + money(qTotal(q)) + (q.views ? ' · la abrió ' + q.views + (q.views === 1 ? ' vez' : ' veces') : ''),
        '<a href="#" class="pbtn" data-act="follow" data-id="' + q.id + '">Enviar recordatorio</a><a href="#" class="pbtn ghost" data-act="quote" data-id="' + q.id + '">Ver</a>'));
    });
    vencidas.forEach(function (i) {
      var c = C(i.client); if (!c) return;
      todo.push(li('💵', 'due', '<b>' + esc(c.name) + '</b> le debe ' + money(iTotal(i) - iPaid(i)), 'Factura #' + i.num + ' vencida ' + rel(i.due), '<a href="#" class="pbtn" data-act="payremind" data-id="' + i.id + '">Recordar cobro</a><a href="#" class="pbtn ghost" data-act="inv" data-id="' + i.id + '">Ver</a>'));
    });
    db.jobs.filter(function (j) { return j.status === 'por empezar' && j.start && diff(T, j.start) <= 0; }).forEach(function (j) {
      todo.push(li('🖌️', '', '<b>' + esc(j.name) + '</b>: hoy parte el trabajo', SVC(j.service) + ' · ' + money(j.total), '<a href="#" class="pbtn" data-act="jstart" data-id="' + j.id + '">Empezar</a><a href="#" class="pbtn ghost" data-act="job" data-id="' + j.id + '">Ver</a>'));
    });
    sinResp.forEach(function (j) {
      todo.push(li('<b style="color:#E8A33A;font-size:1.3rem">★</b>', 'rev', '<b>' + esc(j.name) + '</b> le dejó ' + j.stars + ' estrellas', 'Sin responder · la IA ya le preparó una respuesta', '<a href="#" class="pbtn ghost" data-act="suggest" data-id="' + j.id + '">Responder</a>'));
    });

    $('#t-hoy').innerHTML =
      '<div class="pn-hello"><h1>' + saludo + ', ' + esc(S.owner) + '</h1><p>' + fdl(T) + '</p></div>' +
      plataHTML(pd) +
      '<div class="pn-ai"><span class="pn-ai-k">✨ Resumen del día, hecho por la IA</span><p>' + res.join(' ') + '</p></div>' +
      '<div class="pn-kpis">' +
        kpi(nuevos.length, 'Clientes nuevos', 'clientes') + kpi(hoyV.length, 'Visitas hoy', 'agenda') +
        kpi(esperando.length, 'Cotizaciones esperando', 'trabajos') + kpi(money(deuda), 'Por cobrar', 'cobros', vencidas.length ? 'warn' : '') +
      '</div>' +
      '<h2 class="pn-h2">Lo que necesita su atención</h2>' +
      (todo.length ? '<ul class="pn-list">' + todo.join('') + '</ul>' : '<p class="pn-empty">¡Todo al día! 🎉</p>') +
      '<h2 class="pn-h2">Su día</h2>' +
      (hoyItems.length ? '<ul class="pn-list">' + hoyItems.map(agItem).join('') + '</ul>' : '<p class="pn-empty">No tiene nada agendado hoy.</p>') +
      '<div class="pn-duo">' +
        '<div class="pn-card"><h3>📲 Así le llegan los avisos a su WhatsApp</h3>' +
          '<div class="wa-chat"><p class="wa-msg">🎨 <b>Cliente nuevo</b>: ' + esc(big ? big.name : 'Sarah Mitchell') + (big && big.town && big.town !== '—' ? ', ' + esc(big.town) : '') + '<br>' + esc(SVC(big ? big.service : 'exterior')) + '<br>Toque para llamar 👉 ' + esc(big ? big.phone || '' : '(828) 555-0181') + '<span>10:42</span></p>' +
          '<p class="wa-msg">💵 <b>Pago recibido</b>: Greg Sullivan pagó $4,830 con tarjeta. Factura #2046 al día ✓<span>11:05</span></p></div>' +
          '<p class="pn-note">Usted no tiene que abrir nada: le avisamos al instante, en español.</p><span class="tag-ex">Ejemplo</span></div>' +
        '<div class="pn-card pn-calls"><h3>☎️ Llamadas que la IA contestó por usted</h3><b class="pn-big">6</b><p>esta semana, mientras usted estaba pintando. 4 terminaron en visita agendada.</p><p class="pn-note">Las empresas de servicios para el hogar no contestan cerca de 1 de cada 4 llamadas. Cada una puede ser un trabajo de miles de dólares.</p><span class="tag-ex">Ejemplo</span></div>' +
      '</div>';
    plataAnimate(pd);
  };

  // ================= LA PLATA DEL MES (gráfico en vivo) =================
  var plPrev = null;
  function monthWeeks() {
    var T = today(), y = +T.slice(0, 4), m = +T.slice(5, 7), last = new Date(y, m, 0).getDate();
    var start = T.slice(0, 8) + '01', end = T.slice(0, 8) + (last < 10 ? '0' : '') + last, w = [], d = start;
    while (d <= end) { var dow = new Date(d + 'T12:00:00').getDay(), e = addDays(d, (7 - dow) % 7); if (e > end) e = end; w.push({ from: d, to: e }); d = addDays(e, 1); }
    if (w.length > 1 && diff(w[0].from, w[0].to) < 2) { w[1].from = w[0].from; w.shift(); }
    if (w.length > 1 && diff(w[w.length - 1].from, w[w.length - 1].to) < 2) { w[w.length - 2].to = w[w.length - 1].to; w.pop(); }
    return { start: start, end: end, weeks: w };
  }
  function plataData() {
    var M = monthWeeks(), T = today();
    var wk = M.weeks.map(function (w) { return { from: w.from, to: w.to, paid: 0, owed: 0, late: 0, pays: [], invs: [], now: T >= w.from && T <= w.to }; });
    function find(d) { for (var k = 0; k < wk.length; k++) if (d >= wk[k].from && d <= wk[k].to) return wk[k]; return null; }
    db.invoices.forEach(function (i) {
      (i.payments || []).forEach(function (p) { var w = find(p.d); if (w) { w.paid += num(p.amt); w.pays.push({ i: i, p: p }); } });
      var bal = iTotal(i) - iPaid(i); if (bal <= 0) return;
      var w = find(i.due < T ? T : i.due); if (!w) return; // lo vencido se cobra esta semana
      w.owed += bal; if (i.due < T) w.late += bal; w.invs.push(i);
    });
    function tot(k) { return Math.round(sum(wk, function (w) { return w[k]; })); }
    return { M: M, wk: wk, paid: tot('paid'), owed: tot('owed'), late: tot('late'), goal: S.goal || 20000 };
  }
  function plRange(w) { return w.from === w.to ? fd(w.from) : +w.from.slice(8) + '–' + fd(w.to); }
  function plataHTML(d) {
    var max = Math.max.apply(null, d.wk.map(function (w) { return w.paid + w.owed; }).concat([1]));
    var pP = Math.min(1, d.paid / d.goal), pO = Math.min(1, (d.paid + d.owed) / d.goal), falta = Math.max(0, d.goal - d.paid);
    var mes = new Date(d.M.start + 'T12:00:00').toLocaleDateString('es-US', { month: 'long' });
    var hora = new Date().toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' });
    var bars = d.wk.map(function (w, k) {
      var t = w.paid + w.owed;
      return '<button type="button" class="pl-col' + (w.now ? ' now' : '') + '" data-act="plweek" data-id="' + k + '" aria-label="Semana del ' + fd(w.from) + ' al ' + fd(w.to) + ': cobrado ' + money(w.paid) + ', por cobrar ' + money(w.owed) + '">' +
        '<span class="pl-val">' + (t ? money(t) : '—') + '</span>' +
        '<span class="pl-stack"><i class="pl-o" data-s="' + (t / max) + '"></i><i class="pl-p" data-s="' + (w.paid / max) + '"></i></span>' +
        '<span class="pl-lbl">' + plRange(w) + (w.now ? '<em>esta semana</em>' : '') + '</span></button>';
    }).join('');
    return '<section class="pn-card pl" aria-labelledby="pl-h">' +
      '<div class="pl-top"><div><h2 id="pl-h" class="pl-h"><span class="emo" aria-hidden="true">💰 </span>La plata de ' + mes + '</h2><span class="pl-live"><i aria-hidden="true"></i>En vivo · actualizado ' + hora + '</span></div>' +
        '<button type="button" class="pbtn ghost pl-sim" data-act="plsim">▶ Simular un pago</button></div>' +
      '<div class="pl-big"><b class="pl-num" data-n="' + d.paid + '">' + money(d.paid) + '</b><span>cobrado de su meta de <b>' + money(d.goal) + '</b></span></div>' +
      '<div class="pl-track" role="img" aria-label="Avance hacia la meta: ' + Math.round(pP * 100) + '% cobrado"><i class="pl-to" data-s="' + pO + '" data-x="1"></i><i class="pl-tp" data-s="' + pP + '" data-x="1"></i></div>' +
      '<div class="pl-legend"><span><i class="dp" aria-hidden="true"></i>Cobrado <b>' + money(d.paid) + '</b></span><span><i class="do" aria-hidden="true"></i>Por cobrar <b>' + money(d.owed) + '</b>' + (d.late ? ' <small>(' + money(d.late) + ' vencido)</small>' : '') + '</span>' +
        '<span class="pl-falta">' + (falta ? 'Le faltan <b>' + money(falta) + '</b> para la meta' : '🎉 <b>¡Meta cumplida!</b>') + '</span></div>' +
      '<div class="pl-chart">' + bars + '</div>' +
      '<p class="pn-note pl-foot">Toque una semana para ver quién pagó y a quién cobrarle. La meta se cambia en Ajustes. <span class="tag-ex">Ejemplo</span></p>' +
    '</section>';
  }
  function plataAnimate(d) {
    var root = $('#t-hoy .pl'); if (!root) return;
    var red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var els = $$('[data-s]', root), prev = plPrev, to = els.map(function (el) { return +el.dataset.s; });
    function tf(el, v) { return el.dataset.x ? 'scaleX(' + v + ')' : 'scaleY(' + v + ')'; }
    plPrev = { s: to, paid: d.paid };
    if (red) { els.forEach(function (el, k) { el.style.transform = tf(el, to[k]); }); return; }
    els.forEach(function (el, k) { el.style.transition = 'none'; el.style.transform = tf(el, prev && prev.s.length === to.length ? prev.s[k] : 0); });
    void root.offsetWidth;
    requestAnimationFrame(function () { els.forEach(function (el, k) { el.style.transition = ''; el.style.transform = tf(el, to[k]); }); });
    var n = $('.pl-num', root), a = prev ? prev.paid : 0, b = d.paid;
    if (a !== b) {
      var t0 = null;
      (function step(t) { if (!t0) t0 = t; var x = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - x, 3); n.textContent = money(Math.round(a + (b - a) * e)); if (x < 1) requestAnimationFrame(step); })(performance.now());
      if (prev && b > a) { n.classList.add('bump'); setTimeout(function () { n.classList.remove('bump'); }, 1200); }
    }
  }
  function plWeek(k) {
    var w = plataData().wk[+k]; if (!w) return;
    function nm(i) { var c = C(i.client); return c ? esc(c.name) : 'Cliente'; }
    modal('<h2>Semana del ' + fd(w.from) + ' al ' + fd(w.to) + '</h2>' +
      '<div class="pn-fstats"><div><b>' + money(w.paid) + '</b><span>cobrado</span></div><div class="' + (w.owed ? 'warn' : '') + '"><b>' + money(w.owed) + '</b><span>por cobrar</span></div></div>' +
      '<h3 class="pn-h3">Pagos recibidos</h3>' + (w.pays.length ? '<ul class="pn-rows">' + w.pays.map(function (x) { return '<li><a href="#" class="pn-row" data-act="inv" data-id="' + x.i.id + '"><span><b>' + nm(x.i) + '</b><small>Factura #' + x.i.num + ' · ' + fd(x.p.d) + ' · ' + esc(x.p.method) + '</small></span><b>' + money(x.p.amt) + '</b></a></li>'; }).join('') + '</ul>' : '<p class="pn-empty">Ningún pago esta semana todavía.</p>') +
      '<h3 class="pn-h3">Por cobrar</h3>' + (w.invs.length ? '<ul class="pn-rows">' + w.invs.map(function (i) { var late = i.due < today(); return '<li><a href="#" class="pn-row" data-act="inv" data-id="' + i.id + '"><span><b>' + nm(i) + '</b><small>Factura #' + i.num + ' · ' + (late ? 'vencida ' + rel(i.due) : 'vence ' + fd(i.due)) + '</small></span><b' + (late ? ' class="pl-late"' : '') + '>' + money(iTotal(i) - iPaid(i)) + '</b></a></li>'; }).join('') + '</ul>' : '<p class="pn-empty">Nada pendiente. 🎉</p>'));
  }
  function plSim() {
    var T = today(), open = db.invoices.filter(function (i) { return iTotal(i) - iPaid(i) > 0; });
    open.sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    var i = open[0]; if (!i) { toast('No hay facturas por cobrar. ¡Todo pagado! 🎉'); return; }
    var bal = iTotal(i) - iPaid(i), c = C(i.client);
    i.payments = i.payments || []; i.payments.push({ d: T, amt: bal, method: 'Zelle' });
    if (c) log(c.id, 'Pago recibido por Zelle: ' + money(bal));
    save(); refresh(); toast('💵 ¡' + (c ? first(c.name) : 'Un cliente') + ' pagó ' + money(bal) + '! Mire cómo sube el gráfico.');
  }
  function kpi(n, l, go, cls) { return '<a href="#" class="pn-kpi ' + (cls || '') + '" data-act="go" data-id="' + go + '"><b>' + n + '</b><span>' + l + '</span></a>'; }
  function li(ic, cls, main, smallTxt, acts) { return '<li class="pn-todo"><span class="pn-ic ' + cls + '">' + ic + '</span><div>' + main + '<small>' + smallTxt + '</small></div><div class="pn-acts">' + acts + '</div></li>'; }

  // ================= CLIENTES =================
  var cFilt = 'todos', cQuery = '';
  R.clientes = function () {
    var F = [['todos', 'Todos'], ['nueva', 'Nuevos'], ['visita', 'Visita'], ['enviada', 'Cotizados'], ['activos', 'Con trabajo'], ['terminado', 'Antiguos'], ['perdida', 'Perdidos']];
    function match(c) {
      var s = stage(c.id);
      if (cFilt === 'activos' && !(s === 'ganada' || s === 'curso')) return false;
      if (cFilt !== 'todos' && cFilt !== 'activos' && s !== cFilt) return false;
      if (cQuery) { var q = cQuery.toLowerCase(); return (c.name + ' ' + c.phone + ' ' + c.town + ' ' + c.address + ' ' + c.email).toLowerCase().indexOf(q) > -1; }
      return true;
    }
    var all = db.clients.slice().sort(function (a, b) { return lastAct(b) < lastAct(a) ? -1 : 1; });
    var list = all.filter(match);
    $('#t-clientes').innerHTML = '<div class="pn-head"><div><h1 class="pn-h1">Clientes</h1><p class="pn-sub">' + db.clients.length + ' clientes. Todo lo que llega del chat, el sitio, el teléfono y Google queda aquí solo.</p></div><button type="button" class="pbtn big" data-act="newclient">＋ Nuevo cliente</button></div>' +
      '<div class="pn-search"><input type="search" autocomplete="off" spellcheck="false" placeholder="Buscar por nombre, teléfono o pueblo…" value="' + esc(cQuery) + '" aria-label="Buscar cliente"></div>' +
      '<div class="pn-filters">' + F.map(function (x) {
        var n = all.filter(function (c) { var s = stage(c.id); return x[0] === 'todos' || (x[0] === 'activos' ? s === 'ganada' || s === 'curso' : s === x[0]); }).length;
        return '<button type="button" class="chip" data-f="' + x[0] + '" aria-pressed="' + (cFilt === x[0]) + '">' + x[1] + ' <small>' + n + '</small></button>';
      }).join('') + '</div>' +
      '<ul class="pn-clist">' + (list.length ? list.map(cItem).join('') : '<li class="pn-empty">No hay clientes que coincidan.</li>') + '</ul>';
    $$('#t-clientes [data-f]').forEach(function (b) { b.addEventListener('click', function () { cFilt = b.dataset.f; R.clientes(); }); });
    var s = $('#t-clientes input[type=search]');
    s.addEventListener('input', function () { cQuery = s.value; var pos = s.selectionStart; R.clientes(); var n = $('#t-clientes input[type=search]'); n.focus(); n.setSelectionRange(pos, pos); });
  };
  function lastAct(c) { var l = cLeads(c.id)[0]; return l ? l.date : c.created || ''; }
  function cItem(c) {
    var s = stage(c.id), l = cLeads(c.id)[0], isNew = l && l.isNew && l.status === 'nueva';
    var owed = sum(cInv(c.id), function (i) { return iTotal(i) - iPaid(i); });
    return '<li><a href="#" class="pn-citem" data-act="ficha" data-id="' + c.id + '"><span class="pn-av">' + esc(initials(c.name)) + '</span><span class="pn-cmain"><b>' + esc(c.name) + (isNew ? ' <em class="pn-new">nuevo</em>' : '') + '</b><small>' + (l ? SVC(l.service) : 'Cliente') + (c.town ? ' · ' + esc(c.town) : '') + (c.lang === 'es' ? ' · 🇲🇽 Español' : '') + '</small></span>' +
      '<span class="pn-cside">' + chip(ST[s]) + (owed > 0 ? '<small class="owed">Debe ' + money(owed) + '</small>' : '<small>' + (l ? rel(l.date) : '') + '</small>') + '</span></a></li>';
  }
  function initials(n) { return String(n).split(/\s|&/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }

  // ---------- ficha del cliente ----------
  R.ficha = function (id) {
    var c = C(id); if (!c) { go('clientes'); return; }
    var leads = cLeads(id), quotes = cQuotes(id), jobs = cJobs(id), inv = cInv(id);
    var visits = db.visits.filter(function (v) { return v.client === id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var won = sum(jobs, function (j) { return j.total || 0; }), paid = sum(inv, iPaid), owed = sum(inv, function (i) { return iTotal(i) - iPaid(i); });
    leads.forEach(function (l) { if (l.isNew && l.status === 'nueva') { l.seen = true; } });
    $('#t-ficha').innerHTML =
      '<a href="#" class="pn-back" data-act="go" data-id="clientes">‹ Clientes</a>' +
      '<div class="pn-fhead"><span class="pn-av lg">' + esc(initials(c.name)) + '</span><div><h1 class="pn-h1">' + esc(c.name) + '</h1><p class="pn-sub">' + chip(ST[stage(id)]) + ' ' + (c.town ? esc(c.town) + ' · ' : '') + (c.lang === 'es' ? 'Habla español' : 'Habla inglés') + ' · Cliente desde ' + fd(c.created) + ' · ' + (SRC[c.source] || 'Sitio web') + '</p></div></div>' +
      '<div class="pn-acts wrap pn-fbtns">' + phoneBtns(c) + '<a href="#" class="pbtn ghost big" data-act="reply" data-id="' + c.id + '">✍️ Mensaje traducido</a>' + (c.address ? '<a class="pbtn ghost big" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.address) + '">🗺️ Mapa</a>' : '') + '</div>' +
      '<div class="pn-fstats"><div><b>' + money(won) + '</b><span>en trabajos</span></div><div><b>' + money(paid) + '</b><span>pagado</span></div><div class="' + (owed > 0 ? 'warn' : '') + '"><b>' + money(owed) + '</b><span>por cobrar</span></div></div>' +
      '<div class="pn-fgrid"><div>' +
      // proyectos
      '<h2 class="pn-h2">Proyectos <button type="button" class="pn-mini" data-act="newlead" data-id="' + c.id + '">＋ Agregar</button></h2>' +
      (leads.length ? '<ul class="pn-list">' + leads.map(function (l) { return projItem(l, c); }).join('') + '</ul>' : '<p class="pn-empty">Sin proyectos todavía.</p>') +
      // cotizaciones / trabajos / facturas
      '<h2 class="pn-h2">Cotizaciones <button type="button" class="pn-mini" data-act="newquote" data-id="' + c.id + '">＋ Nueva</button></h2>' +
      (quotes.length ? '<ul class="pn-rows">' + quotes.map(qRow).join('') + '</ul>' : '<p class="pn-empty">Sin cotizaciones.</p>') +
      (jobs.length ? '<h2 class="pn-h2">Trabajos</h2><ul class="pn-rows">' + jobs.map(jRow).join('') + '</ul>' : '') +
      buysSection(c) +
      '<h2 class="pn-h2">Facturas y pagos <button type="button" class="pn-mini" data-act="newinv" data-id="' + c.id + '">＋ Nueva</button></h2>' +
      (inv.length ? '<ul class="pn-rows">' + inv.map(iRow).join('') + '</ul>' : '<p class="pn-empty">Sin facturas.</p>') +
      '<h2 class="pn-h2">Visitas <button type="button" class="pn-mini" data-act="newvisit" data-id="' + c.id + '">＋ Agendar</button></h2>' +
      (visits.length ? '<ul class="pn-rows">' + visits.map(function (v) { return '<li><a href="#" data-act="visit" data-id="' + v.id + '"><span><b>' + fd(v.date) + ' · ' + v.time + '</b><small>' + (v.type === 'visita' ? 'Visita para cotizar' : 'Trabajo') + (v.done ? ' · hecha ✓' : '') + '</small></span><span>›</span></a></li>'; }).join('') + '</ul>' : '<p class="pn-empty">Sin visitas.</p>') +
      '</div><div>' +
      // datos
      '<div class="pn-card pn-data"><h3>Datos <button type="button" class="pn-mini" data-act="editclient" data-id="' + c.id + '">Editar</button></h3><dl>' +
        '<dt>Teléfono</dt><dd>' + esc(c.phone || '—') + '</dd><dt>Correo</dt><dd>' + esc(c.email || '—') + '</dd><dt>Dirección</dt><dd>' + esc(c.address || '—') + '</dd><dt>Idioma</dt><dd>' + (c.lang === 'es' ? 'Español' : 'Inglés') + '</dd></dl></div>' +
      // colores
      '<div class="pn-card"><h3>🎨 Colores usados <button type="button" class="pn-mini" data-act="addcolor" data-id="' + c.id + '">＋ Agregar</button></h3>' +
        (c.colors.length ? '<ul class="pn-colors">' + c.colors.map(function (k, i) { return '<li><span><b>' + esc(k.area) + '</b>' + esc(k.brand) + ' · ' + esc(k.color) + (k.code ? ' <small>(' + esc(k.code) + ')</small>' : '') + '</span><button type="button" class="pn-x" data-act="delcolor" data-id="' + c.id + '" data-i="' + i + '" aria-label="Borrar color">×</button></li>'; }).join('') + '</ul>' : '<p class="pn-note">Anote aquí los colores. Cuando el cliente vuelva en 3 años, los tiene a mano.</p>') + '</div>' +
      // notas
      '<div class="pn-card"><h3>📝 Notas e historial</h3><form class="pn-noteform" data-id="' + c.id + '"><textarea name="t" rows="2" placeholder="Ej.: tiene perro, prefiere que lo llamen en la tarde…" data-nofocus="1"></textarea><button type="submit" class="pbtn">Guardar nota</button></form>' +
        '<ul class="pn-notes">' + c.notes.map(function (n) { return '<li class="' + (n.sys ? 'sys' : '') + '"><small>' + fd(n.d) + '</small><p>' + esc(n.t) + '</p>' + (n.sys ? '' : '<button type="button" class="pn-x" data-act="delnote" data-id="' + c.id + '" data-n="' + n.id + '" aria-label="Borrar nota">×</button>') + '</li>'; }).join('') + '</ul></div>' +
      '<p><button type="button" class="pn-link danger" data-act="delclient" data-id="' + c.id + '">Borrar cliente</button></p>' +
      '</div></div>';
    $('.pn-noteform').addEventListener('submit', function (e) {
      e.preventDefault(); var t = this.t.value.trim(); if (!t) return;
      c.notes.unshift({ id: uid('n'), d: today(), t: t }); save(); R.ficha(id); toast('Nota guardada ✓');
    });
    if (leads.some(function (l) { return l.seen && l.isNew; })) { leads.forEach(function (l) { if (l.seen) { delete l.isNew; delete l.seen; } }); AR.save(db); }
  };
  function projItem(l, c) {
    var st = ST[l.status], q = l.quote ? byId(db.quotes, l.quote) : null;
    var acts = '';
    if (l.status === 'nueva' || l.status === 'visita') acts += '<a href="#" class="pbtn" data-act="newquote" data-id="' + c.id + '" data-lead="' + l.id + '">📝 Cotizar</a>';
    if (l.status === 'nueva') acts += '<a href="#" class="pbtn ghost" data-act="newvisit" data-id="' + c.id + '" data-lead="' + l.id + '">📅 Agendar visita</a>';
    if (q) acts += '<a href="#" class="pbtn ghost" data-act="quote" data-id="' + q.id + '">Ver cotización #' + q.num + '</a>';
    if (l.status !== 'ganada' && l.status !== 'perdida') acts += '<a href="#" class="pbtn ghost" data-act="lost" data-id="' + l.id + '">Perdido</a>';
    return '<li class="pn-proj"><div class="pn-lead-top"><b>' + SVC(l.service) + '</b>' + chip(st) + '</div><small class="pn-meta">' + (SRC[l.source] || 'Sitio web') + ' · ' + fd(l.date) + (l.amount ? ' · ' + money(l.amount) : l.est && l.est[0] ? ' · estimado ' + money(l.est[0]) + (l.est[1] !== l.est[0] ? ' – ' + money(l.est[1]) : '') : '') + '</small>' +
      (l.sum ? '<div class="pn-ai sm"><span class="pn-ai-k">✨ Resumen de la IA</span><p>' + esc(l.sum) + '</p></div>' : '') +
      (l.msg ? '<p class="pn-orig"><span>Lo que escribió el cliente:</span> “' + esc(l.msg) + '”</p>' : '') +
      (l.detail ? '<p class="pn-det"><b>Detalle:</b> ' + esc(l.detail) + '</p>' : '') +
      (acts ? '<div class="pn-acts wrap">' + acts + '</div>' : '') + '</li>';
  }
  function qRow(q) { return '<li><a href="#" data-act="quote" data-id="' + q.id + '"><span><b>#' + q.num + ' · ' + SVC(q.service) + '</b><small>' + fd(q.date) + ' · ' + money(qTotal(q)) + '</small></span>' + chip(QST[q.status]) + '</a></li>'; }
  function jRow(j) { var p = j.total ? Math.min(100, Math.round(jPaid(j) / j.total * 100)) : 0; return '<li><a href="#" data-act="job" data-id="' + j.id + '"><span><b>' + SVC(j.service) + ' · ' + money(j.total || 0) + '</b><small>' + (j.start ? fd(j.start) + ' → ' + fd(j.end) : 'Sin fechas') + ' · cobrado ' + p + '%</small></span>' + chip(JST[jState(j)]) + '</a></li>'; }
  function iRow(i) { var s = iStatus(i); return '<li><a href="#" data-act="inv" data-id="' + i.id + '"><span><b>#' + i.num + ' · ' + money(iTotal(i)) + '</b><small>' + esc(i.items[0] ? i.items[0].es : '') + (s !== 'pagada' ? ' · vence ' + fd(i.due) : '') + '</small></span>' + chip(IST[s]) + '</a></li>'; }

  function clientForm(c, cb) {
    var isNew = !c; c = c || { name: '', phone: '', email: '', address: '', town: 'Asheville', lang: 'en', source: 'phone' };
    modal('<h2>' + (isNew ? 'Nuevo cliente' : 'Editar datos') + '</h2><form class="fm">' +
      fld('Nombre *', inp('name', c.name, 'text', ' required autocomplete="off"')) +
      '<div class="fm-2">' + fld('Teléfono', inp('phone', c.phone, 'tel')) + fld('Correo', inp('email', c.email, 'email')) + '</div>' +
      fld('Dirección', inp('address', c.address)) +
      '<div class="fm-2">' + fld('Pueblo', sel('town', TOWNS.concat(c.town && TOWNS.indexOf(c.town) < 0 ? [c.town] : []), c.town)) + fld('Idioma del cliente', sel('lang', [['en', 'Inglés'], ['es', 'Español']], c.lang)) + '</div>' +
      (isNew ? '<div class="fm-2">' + fld('¿Qué necesita?', sel('service', [['', 'Todavía no sé']].concat(svcOpts()), '')) + fld('¿Cómo nos conoció?', sel('source', Object.keys(SRC).map(function (k) { return [k, SRC[k]]; }), 'phone')) + '</div>' + fld('Nota', '<textarea name="note" rows="2" placeholder="Opcional"></textarea>') : '') +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar</button><button type="button" class="pbtn ghost big" data-no>Cancelar</button></div></form>');
    $('.pn-modal-body .fm [data-no]').addEventListener('click', closeModal);
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this); if (!v.name) return;
      if (isNew) {
        var dup = findClient(db, v.name, v.phone);
        if (dup) { closeModal(); toast('Ese cliente ya existe. Le abrí su ficha.'); go('ficha', dup.id); return; }
        c = { id: uid('C'), created: today(), notes: [], colors: [], source: v.source };
        db.clients.push(c);
        if (v.service) db.leads.unshift({ id: uid('L'), client: c.id, name: v.name, town: v.town, service: v.service, source: v.source, status: 'nueva', date: today(), phone: v.phone, sum: v.note || '' });
        if (v.note) c.notes.unshift({ id: uid('n'), d: today(), t: v.note });
      }
      ['name', 'phone', 'email', 'address', 'town', 'lang'].forEach(function (k) { c[k] = v[k]; });
      db.leads.concat(db.visits, db.jobs).forEach(function (x) { if (x.client === c.id) x.name = c.name; });
      save(); closeModal(); toast(isNew ? 'Cliente guardado ✓' : 'Datos actualizados ✓');
      if (cb) cb(c); else go('ficha', c.id);
    });
  }
  function leadForm(cid) {
    var c = C(cid);
    modal('<h2>Nuevo proyecto</h2><p class="pn-sub">Para ' + esc(c.name) + '</p><form class="fm">' +
      '<div class="fm-2">' + fld('Servicio', sel('service', svcOpts(), 'interior')) + fld('¿Cómo llegó?', sel('source', Object.keys(SRC).map(function (k) { return [k, SRC[k]]; }), 'phone')) + '</div>' +
      fld('Detalle', '<textarea name="detail" rows="3" placeholder="Ej.: 3 piezas, paredes y cielos, quiere partir en enero"></textarea>') +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar</button></div></form>');
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this);
      db.leads.unshift({ id: uid('L'), client: cid, name: c.name, town: c.town, service: v.service, source: v.source, status: 'nueva', date: today(), phone: c.phone, detail: v.detail });
      save(); closeModal(); R.ficha(cid); toast('Proyecto agregado ✓');
    });
  }
  function colorForm(cid) {
    var c = C(cid);
    modal('<h2>🎨 Agregar color</h2><form class="fm">' + '<div class="fm-2">' + fld('¿Dónde?', inp('area', '', 'text', ' placeholder="Ej.: Living, Molduras" required')) + fld('Marca', sel('brand', BRANDS, 'Sherwin-Williams')) + '</div>' +
      '<div class="fm-2">' + fld('Nombre del color', inp('color', '', 'text', ' placeholder="Ej.: Agreeable Gray" required')) + fld('Código', inp('code', '', 'text', ' placeholder="Ej.: SW 7029"')) + '</div>' +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar color</button></div></form>');
    $('.pn-modal-body .fm').addEventListener('submit', function (e) { e.preventDefault(); var v = formVals(this); c.colors.push({ area: v.area, brand: v.brand, color: v.color, code: v.code }); save(); closeModal(); R.ficha(cid); toast('Color guardado ✓'); });
  }

  // Mensaje en español -> el cliente lo recibe en inglés (traducción simulada con respuestas sugeridas)
  var REPLIES = [
    ['Proponer visita', 'Hola {n}, gracias por escribirnos. ¿Le acomoda que vaya a ver la casa mañana en la tarde?', 'Hi {n}, thanks for reaching out! Would tomorrow afternoon work for me to come by and see the house?'],
    ['Enviaré cotización', 'Hola {n}, le envío la cotización por escrito hoy en la tarde.', 'Hi {n}, I’ll send you the written quote this afternoon.'],
    ['Pedir fotos', 'Hola {n}, ¿me podría mandar unas fotos de las paredes? Así le cotizo más rápido.', 'Hi {n}, could you send me a few photos of the walls? That way I can quote you faster.'],
    ['Seguimiento', 'Hola {n}, ¿pudo revisar la cotización? Si tiene preguntas, con gusto lo llamo.', 'Hi {n}, did you get a chance to look at the quote? Happy to call you if you have any questions.'],
    ['Confirmar fecha', 'Hola {n}, le confirmo que empezamos el trabajo el lunes a las 8 de la mañana.', 'Hi {n}, just confirming we’ll start the job on Monday at 8 AM.']
  ];
  function replyModal(cid) {
    var c = C(cid), n = first(c.name), sel0 = 0, es = c.lang === 'es';
    function draw() {
      var r = REPLIES[sel0];
      modal('<h2>Mensaje para ' + esc(c.name) + '</h2><p class="pn-sub">' + (es ? 'Este cliente habla español: le llega tal cual.' : 'Usted escribe en español. El cliente lo recibe en inglés, bien escrito.') + '</p>' +
        '<div class="pn-filters">' + REPLIES.map(function (x, i) { return '<button type="button" class="chip" data-r="' + i + '" aria-pressed="' + (i === sel0) + '">' + x[0] + '</button>'; }).join('') + '</div>' +
        '<label class="pn-lbl">Su mensaje (español)<textarea rows="3" class="pn-ta" data-nofocus="1">' + esc(r[1].replace('{n}', n)) + '</textarea></label>' +
        (es ? '' : '<div class="pn-arrow">↓ ✨ la IA lo traduce</div><div class="sms"><span class="sms-h">Lo que recibe el cliente (inglés)</span><p class="sms-txt">' + esc(r[2].replace('{n}', n)) + '</p></div>' +
        '<p class="pn-note pn-free" hidden>En la versión real la IA traduce cualquier texto que usted escriba o dicte. En este demo se traducen las respuestas sugeridas.</p>') +
        sendChooser(c));
      $$('.pn-modal-body [data-r]').forEach(function (b) { b.addEventListener('click', function () { sel0 = +b.dataset.r; draw(); }); });
      var ta = $('.pn-ta'); ta.addEventListener('input', function () { var f = $('.pn-free'); if (f) f.hidden = false; });
      wireSend(function (ch) { log(cid, 'Mensaje enviado por ' + CH[ch] + ': “' + ta.value.trim() + '”'); save(); closeModal(); toast('Demo: mensaje enviado a ' + c.name + (es ? '' : ' en inglés') + ' ✓'); if (cur === 'ficha') R.ficha(cid); });
    }
    draw();
  }

  // ================= TRABAJOS (cotizaciones + trabajos) =================
  var tSeg = 'cot';
  var JST = { 'por empezar': ['Por empezar', 'st-visit'], 'en curso': ['En curso', 'st-won'], terminado: ['Terminado', 'st-done'] };
  function jState(j) { return isDone(j) ? 'terminado' : j.status; }
  R.trabajos = function () {
    var segs = [['cot', 'Cotizaciones'], ['act', 'Trabajos activos'], ['fin', 'Terminados']];
    var html = '<div class="pn-head"><div><h1 class="pn-h1">Cotizaciones y trabajos</h1><p class="pn-sub">De la cotización al trabajo terminado, en orden.</p></div><button type="button" class="pbtn big" data-act="newquote">＋ Nueva cotización</button></div>' +
      '<div class="pn-seg" role="tablist">' + segs.map(function (s) { return '<button type="button" role="tab" data-seg="' + s[0] + '" aria-selected="' + (tSeg === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>';
    if (tSeg === 'cot') {
      var groups = [['borrador', 'Borradores'], ['enviada', 'Esperando respuesta'], ['aceptada', 'Aceptadas'], ['rechazada', 'Rechazadas']];
      var esp = db.quotes.filter(function (q) { return q.status === 'enviada'; }), acc = db.quotes.filter(function (q) { return q.status === 'aceptada'; }), dec = db.quotes.filter(function (q) { return q.status === 'aceptada' || q.status === 'rechazada'; });
      html += '<div class="pn-fstats"><div><b>' + money(sum(esp, qTotal)) + '</b><span>esperando respuesta</span></div><div><b>' + (dec.length ? Math.round(acc.length / dec.length * 100) : 0) + '%</b><span>de cotizaciones cerradas</span></div><div><b>' + money(acc.length ? sum(acc, qTotal) / acc.length : 0) + '</b><span>trabajo promedio</span></div></div>';
      groups.forEach(function (g) {
        var l = db.quotes.filter(function (q) { return q.status === g[0]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        if (!l.length && g[0] !== 'enviada') return;
        html += '<h2 class="pn-h2">' + g[1] + ' <small>' + l.length + '</small></h2>' + (l.length ? '<ul class="pn-rows big">' + l.map(function (q) {
          var c = C(q.client) || { name: '—' }, extra = q.status === 'enviada' ? ' · enviada ' + rel(q.sent) + (q.views ? ' · la abrió ' + q.views + 'x' : ' · sin abrir') : q.status === 'borrador' ? ' · sin enviar' : '';
          return '<li><a href="#" data-act="quote" data-id="' + q.id + '"><span><b>' + esc(c.name) + '</b><small>#' + q.num + ' · ' + SVC(q.service) + extra + '</small></span><span class="pn-amt">' + money(qTotal(q)) + '</span></a></li>';
        }).join('') + '</ul>' : '<p class="pn-empty">Nada esperando respuesta.</p>');
      });
    } else {
      var list = db.jobs.filter(function (j) { return tSeg === 'act' ? !isDone(j) : isDone(j); }).sort(function (a, b) { return (a.start || '9') < (b.start || '9') ? (tSeg === 'act' ? -1 : 1) : (tSeg === 'act' ? 1 : -1); });
      if (tSeg === 'fin') list = list.slice(0, 40);
      html += list.length ? '<ul class="pn-jobs">' + list.map(jobCard).join('') + '</ul>' : '<p class="pn-empty">' + (tSeg === 'act' ? 'No hay trabajos activos. Cuando un cliente acepte una cotización, aparece aquí.' : 'Todavía no hay trabajos terminados.') + '</p>';
    }
    $('#t-trabajos').innerHTML = html;
    $$('#t-trabajos [data-seg]').forEach(function (b) { b.addEventListener('click', function () { tSeg = b.dataset.seg; R.trabajos(); }); });
  };
  function jobCard(j) {
    var paid = jPaid(j), tot = j.total || 0, p = tot ? Math.min(100, Math.round(paid / tot * 100)) : 0, st = jState(j);
    var acts = st === 'por empezar' ? '<a href="#" class="pbtn" data-act="jstart" data-id="' + j.id + '">▶ Empezar</a>' : st === 'en curso' ? '<a href="#" class="pbtn" data-act="finish" data-id="' + j.id + '">✓ Marcar terminado</a>' : '';
    if (tot - jInvoiced(j) > 0) acts += '<a href="#" class="pbtn ghost" data-act="newinv" data-id="' + j.client + '" data-job="' + j.id + '">Facturar ' + money(tot - jInvoiced(j)) + '</a>';
    return '<li class="pn-job"><a href="#" class="pn-job-main" data-act="job" data-id="' + j.id + '"><div class="pn-lead-top"><b>' + esc(j.name) + '</b>' + chip(JST[st]) + '</div><small class="pn-meta">' + SVC(j.service) + ' · ' + (j.start ? fd(j.start) + ' → ' + fd(j.end) : 'sin fechas') + (j.crew ? ' · ' + esc(j.crew) : '') + '</small>' +
      '<div class="pn-prog" title="Cobrado"><i style="width:' + p + '%"></i></div><small class="pn-meta">Cobrado ' + money(paid) + ' de ' + money(tot) + '</small></a>' + (acts ? '<div class="pn-acts wrap">' + acts + '</div>' : '') + '</li>';
  }

  // ---------- editor de cotización ----------
  function quoteEditor(q, opts) {
    opts = opts || {};
    var isNew = !q;
    if (isNew) {
      var l0 = opts.lead ? lead(opts.lead) : null, svc = l0 ? l0.service : 'interior';
      q = { id: uid('Q'), num: null, client: opts.client || '', lead: opts.lead || null, service: svc, date: today(), items: items(TPL[svc], S.catalog), deposit: S.deposit, terms: ['t1', 't2', 't4'], note: '', status: 'borrador', follow: [] };
    }
    var w = JSON.parse(JSON.stringify(q));
    function draw() {
      var tot = qTotal(w);
      modal('<h2>' + (isNew ? 'Nueva cotización' : 'Editar cotización #' + w.num) + '</h2>' +
        '<form class="fm qe">' +
        '<div class="fm-2">' + fld('Cliente', sel('client', clientOpts(true), w.client) + '<button type="button" class="pn-mini" data-newc>＋ Cliente nuevo</button>') + fld('Servicio', sel('service', svcOpts(), w.service)) + '</div>' +
        '<div class="qe-tools"><button type="button" class="pbtn ghost" data-tpl>↺ Partidas sugeridas</button><button type="button" class="pbtn" data-dict>🎙️ Dictar en español</button></div>' +
        '<div class="qe-items">' + w.items.map(function (it, i) {
          return '<div class="qe-row" data-i="' + i + '"><input class="qe-name" value="' + esc(it.es) + '" aria-label="Partida"><div class="qe-nums"><label><span>Cant.</span><input class="qe-qty" inputmode="decimal" value="' + it.qty + '"></label><small>' + (UNIT[it.unit] || UNIT.global)[0] + ' ×</small><label><span>Precio</span><input class="qe-price" inputmode="decimal" value="' + it.price + '"></label><b class="qe-sub">' + money(num(it.qty) * num(it.price)) + '</b><button type="button" class="pn-x" data-del="' + i + '" aria-label="Quitar partida">×</button></div></div>';
        }).join('') + '</div>' +
        '<div class="qe-add"><select class="qe-cat" aria-label="Agregar partida"><option value="">＋ Agregar partida de su lista…</option>' + S.catalog.map(function (c) { return '<option value="' + c.id + '">' + esc(c.es) + ' (' + money(c.price) + '/' + UNIT[c.unit][0] + ')</option>'; }).join('') + '<option value="_free">✏️ Partida libre</option></select></div>' +
        '<div class="qe-tot"><span>Total</span><b>' + money(tot) + '</b></div>' +
        '<div class="fm-2">' + fld('Anticipo para agendar', sel('deposit', [[0, 'Sin anticipo'], [20, '20%'], [25, '25%'], [30, '30%'], [40, '40%'], [50, '50%']], w.deposit)) + fld('Válida por', sel('valid', [[15, '15 días'], [30, '30 días'], [45, '45 días']], S.valid)) + '</div>' +
        '<fieldset class="qe-terms"><legend>Incluye (se traduce solo)</legend>' + Object.keys(TERMS).map(function (k) { return '<label><input type="checkbox" value="' + k + '"' + (w.terms.indexOf(k) > -1 ? ' checked' : '') + '> ' + TERMS[k][0] + '</label>'; }).join('') + '</fieldset>' +
        fld('Nota para el cliente', '<textarea name="note" rows="2" placeholder="Opcional. Ej.: Podemos partir la segunda semana de enero.">' + esc(w.note) + '</textarea>') +
        '<div class="pn-acts wrap qe-actions"><button type="button" class="pbtn big" data-go="send">Ver y enviar</button><button type="button" class="pbtn ghost big" data-go="save">Guardar borrador</button></div>' +
        '</form>', 'wide');
      var f = $('.qe');
      function pull() {
        var v = formVals(f); w.client = v.client; w.deposit = +v.deposit; w.note = v.note; w.valid = +v.valid;
        if (v.service !== w.service) w.service = v.service;
        w.terms = $$('.qe-terms input:checked').map(function (x) { return x.value; });
        $$('.qe-row', f).forEach(function (r) { var it = w.items[+r.dataset.i]; var nm = $('.qe-name', r).value.trim(); if (nm !== it.es) { it.es = nm; it.en = it.custom || !it.en ? nm : it.en; it.custom = true; } it.qty = num($('.qe-qty', r).value); it.price = num($('.qe-price', r).value); });
      }
      f.addEventListener('input', function (e) {
        if (e.target.matches('.qe-qty,.qe-price')) { pull(); var r = e.target.closest('.qe-row'), it = w.items[+r.dataset.i]; $('.qe-sub', r).textContent = money(num(it.qty) * num(it.price)); $('.qe-tot b').textContent = money(qTotal(w)); }
      });
      f.querySelector('[name=service]').addEventListener('change', function () { pull(); });
      $$('.pn-modal-body [data-del]', f).forEach(function (b) { b.addEventListener('click', function () { pull(); w.items.splice(+b.dataset.del, 1); draw(); }); });
      $('.qe-cat').addEventListener('change', function () {
        pull(); var v = this.value; if (!v) return;
        if (v === '_free') w.items.push({ es: '', en: '', unit: 'global', qty: 1, price: 0, custom: true });
        else { var c = byId(S.catalog, v); w.items.push({ es: c.es, en: c.en, unit: c.unit, qty: 1, price: c.price }); }
        draw(); var rows = $$('.qe-row'); var last = rows[rows.length - 1]; if (last) { last.scrollIntoView({ block: 'center' }); (v === '_free' ? $('.qe-name', last) : $('.qe-qty', last)).focus(); }
      });
      $('.pn-modal-body [data-tpl]').addEventListener('click', function () { pull(); w.items = items(TPL[w.service], S.catalog); draw(); toast('Partidas sugeridas para ' + SVC(w.service).toLowerCase() + '. Ajuste las cantidades.'); });
      $('.pn-modal-body [data-dict]').addEventListener('click', function () { pull(); dictate(w, draw); });
      $('.pn-modal-body [data-newc]').addEventListener('click', function () { pull(); clientForm(null, function (c) { w.client = c.id; draw(); }); });
      $$('.pn-modal-body [data-go]', f).forEach(function (b) {
        b.addEventListener('click', function () {
          pull();
          if (!w.client) { toast('Elija el cliente primero.'); f.querySelector('[name=client]').focus(); return; }
          if (!w.items.length) { toast('Agregue al menos una partida.'); return; }
          commit();
          if (b.dataset.go === 'save') { closeModal(); toast('Borrador guardado ✓'); refresh(); }
          else quoteView(q.id, true);
        });
      });
      f.addEventListener('submit', function (e) { e.preventDefault(); });
    }
    function commit() {
      if (isNew) { q.num = S.nextQ++; db.quotes.push(q); isNew = false; }
      var keep = { id: q.id, num: q.num, status: q.status, sent: q.sent, follow: q.follow, views: q.views };
      for (var k in w) q[k] = w[k]; for (var k2 in keep) q[k2] = keep[k2];
      q.valid = w.valid || S.valid;
      if (!q.lead || (lead(q.lead) && lead(q.lead).client !== q.client)) {
        var open = cLeads(q.client).filter(function (l) { return (l.status === 'nueva' || l.status === 'visita') && !l.quote; })[0];
        if (open) q.lead = open.id;
        else { var c = C(q.client); var nl = { id: uid('L'), client: c.id, name: c.name, town: c.town, service: q.service, source: c.source || 'phone', status: 'visita', date: today(), phone: c.phone }; db.leads.unshift(nl); q.lead = nl.id; }
      }
      var l = lead(q.lead); if (l) { l.quote = q.id; l.service = q.service; }
      save();
    }
    draw();
  }
  function dictate(w, back) {
    var said = {
      exterior: 'Exterior de dos pisos. Lavar, raspar y lijar unas doce horas, sellar, cambiar dos tablas podridas, y dos manos de pintura premium al cuerpo y a las molduras.',
      interior: 'Cuatro piezas, paredes y cielos, más seis puertas con sus molduras. Proteger todo y dos manos de pintura.',
      cabinets: 'Veintiocho puertas y cajones. Desarmar, desengrasar, lijar, sellador y dos manos de esmalte.',
      deck: 'Deck de trescientos pies. Lavar, lijar, cambiar dos tablas y dos manos de tinte.',
      drywall: 'Tapar tres hoyos, lijar y pintar la pared completa para que no se note.'
    }[w.service];
    modal('<h2>🎙️ Dictar cotización</h2><p class="pn-sub">Hable en español, como le explicaría a un ayudante. La IA arma las partidas y la cotización sale en inglés.</p>' +
      '<div class="pn-rec"><button type="button" class="pn-mic" aria-label="Grabar">🎙️</button><span class="pn-rec-t">Toque para grabar</span></div><div class="pn-voice" hidden></div>', 'wide');
    $('.pn-mic').addEventListener('click', function () {
      var b = this; if (b.classList.contains('on')) return; b.classList.add('on'); $('.pn-rec-t').textContent = 'Escuchando…';
      setTimeout(function () {
        b.classList.remove('on'); $('.pn-rec-t').textContent = 'Listo ✓';
        var v = $('.pn-voice'); v.hidden = false;
        v.innerHTML = '<p class="pn-orig"><span>Lo que usted dijo:</span> “' + said + '”</p><div class="pn-arrow">↓ ✨ la IA arma las partidas</div><ul class="pn-flow">' + TPL[w.service].map(function (t) { var c = byId(S.catalog, t[0]); return '<li class="ok">' + esc(c.es) + ' · ' + t[1] + ' ' + UNIT[c.unit][0] + '</li>'; }).join('') + '</ul>' +
          '<p class="pn-note">Demo: el dictado está simulado. En la versión real se usa el micrófono del celular.</p><div class="pn-acts wrap"><button type="button" class="pbtn big" data-use>Usar estas partidas</button></div>';
        $('.pn-modal-body [data-use]').addEventListener('click', function () { w.items = items(TPL[w.service], S.catalog); back(); });
      }, 2400);
    });
  }

  // ---------- documento de cotización / factura ----------
  function docHead(title, numTxt) {
    return '<div class="qdoc-hd"><img src="assets/logo/icon.svg" alt="" width="40"><div><b>' + esc(S.company) + '</b><small>' + esc(S.town) + ' · ' + esc(S.phone) + '</small><small>' + esc(S.email) + '</small></div><span>' + title + '<br><small>' + numTxt + '</small></span></div>';
  }
  function quoteDoc(q, lg) {
    var c = C(q.client) || { name: '—' }, en = lg !== 'es', tot = qTotal(q), dep = Math.round(tot * (q.deposit || 0) / 100);
    var f = function (iso) { return new Date(iso + 'T12:00:00').toLocaleDateString(en ? 'en-US' : 'es-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
    return '<div class="qdoc">' + docHead(en ? 'ESTIMATE' : 'COTIZACIÓN', '#' + q.num) +
      '<div class="qdoc-meta"><p class="qdoc-to"><small>' + (en ? 'Prepared for' : 'Para') + '</small><b>' + esc(c.name) + '</b>' + esc(c.address || c.town || '') + '</p><p class="qdoc-to"><small>' + (en ? 'Date' : 'Fecha') + '</small>' + f(q.date) + '<small>' + (en ? 'Valid until' : 'Válida hasta') + '</small>' + f(addDays(q.date, q.valid || S.valid)) + '</p></div>' +
      '<p class="qdoc-svc">' + (en ? SVCen(q.service) : SVC(q.service)) + '</p>' +
      '<table><thead><tr><th>' + (en ? 'Description' : 'Descripción') + '</th><th>' + (en ? 'Qty' : 'Cant.') + '</th><th>' + (en ? 'Amount' : 'Monto') + '</th></tr></thead>' + q.items.map(function (i) { return '<tr><td>' + esc(en ? i.en || i.es : i.es) + '</td><td class="qty">' + i.qty + ' ' + (UNIT[i.unit] || UNIT.global)[en ? 1 : 0] + '</td><td>' + money(num(i.qty) * num(i.price)) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td colspan="2">Total</td><td>' + money(tot) + '</td></tr>' + (dep ? '<tr class="dep"><td colspan="2">' + (en ? 'Deposit to schedule (' + q.deposit + '%)' : 'Anticipo para agendar (' + q.deposit + '%)') + '</td><td>' + money(dep) + '</td></tr>' : '') + '</table>' +
      (q.terms && q.terms.length ? '<ul class="qdoc-terms">' + q.terms.map(function (t) { return '<li>✓ ' + TERMS[t][en ? 1 : 0] + '</li>'; }).join('') + '</ul>' : '') +
      (q.note ? '<p class="qdoc-note"><b>' + (en ? 'Notes' : 'Notas') + ':</b> ' + esc(q.note) + '</p>' : '') +
      '<p class="qdoc-fine">' + (en ? 'Licensed & insured · Thank you for considering ' + esc(S.company) + '!' : 'Con licencia y seguro · ¡Gracias por considerar a ' + esc(S.company) + '!') + '</p><span class="tag-ex">Ejemplo</span></div>';
  }
  function invDoc(i, lg) {
    var c = C(i.client) || { name: '—' }, en = lg !== 'es', paid = iPaid(i), tot = iTotal(i);
    var f = function (iso) { return new Date(iso + 'T12:00:00').toLocaleDateString(en ? 'en-US' : 'es-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
    return '<div class="qdoc">' + docHead(en ? 'INVOICE' : 'FACTURA', '#' + i.num) +
      '<div class="qdoc-meta"><p class="qdoc-to"><small>' + (en ? 'Bill to' : 'Para') + '</small><b>' + esc(c.name) + '</b>' + esc(c.address || c.town || '') + '</p><p class="qdoc-to"><small>' + (en ? 'Date' : 'Fecha') + '</small>' + f(i.date) + '<small>' + (en ? 'Due' : 'Vence') + '</small>' + f(i.due) + '</p></div>' +
      '<table><thead><tr><th>' + (en ? 'Description' : 'Descripción') + '</th><th></th><th>' + (en ? 'Amount' : 'Monto') + '</th></tr></thead>' + i.items.map(function (x) { return '<tr><td>' + esc(en ? x.en || x.es : x.es) + '</td><td></td><td>' + money(x.amount) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td colspan="2">Total</td><td>' + money(tot) + '</td></tr>' + (paid ? '<tr class="dep"><td colspan="2">' + (en ? 'Paid' : 'Pagado') + '</td><td>−' + money(paid) + '</td></tr><tr class="tot"><td colspan="2">' + (en ? 'Balance due' : 'Saldo') + '</td><td>' + money(tot - paid) + '</td></tr>' : '') + '</table>' +
      '<p class="qdoc-fine">' + (en ? 'Pay by card at the secure link in your text message, or by Zelle, check or cash. Thank you!' : 'Puede pagar con tarjeta en el link seguro del mensaje, o con Zelle, cheque o efectivo. ¡Gracias!') + '</p><span class="tag-ex">Ejemplo</span></div>';
  }
  function printDoc(html) { var p = $('#print-area'); p.innerHTML = html; setTimeout(function () { window.print(); }, 50); }

  // ---------- ver cotización ----------
  function quoteView(id, sending) {
    var q = byId(db.quotes, id); if (!q) return;
    var c = C(q.client), lg = 'en', T = today();
    function draw() {
      var tot = qTotal(q), steps = '';
      if (q.status === 'enviada') {
        var auto = S.auto.follow ? [3, 7] : [];
        steps = '<ol class="pn-flow"><li class="ok">Enviada ' + fd(q.sent) + '</li>' + (q.views ? '<li class="ok">El cliente la abrió ' + q.views + (q.views === 1 ? ' vez' : ' veces') + '</li>' : '<li>Todavía no la abre</li>') +
          (q.follow || []).map(function (d) { return '<li class="ok">Recordatorio enviado ' + fd(d) + '</li>'; }).join('') +
          auto.filter(function (d) { var day = addDays(q.sent, d); return day > T && (q.follow || []).indexOf(day) < 0; }).map(function (d) { return '<li>Recordatorio automático el ' + fd(addDays(q.sent, d)) + '</li>'; }).join('') + '</ol>';
      }
      var acts = '';
      if (q.status === 'borrador') acts = '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-q="edit">✏️ Editar</button><button type="button" class="pbtn ghost big" data-q="print">🖨️ Imprimir / PDF</button></div>' + sendChooser(c);
      else if (q.status === 'enviada') acts = '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-q="accept">✓ El cliente aceptó</button><button type="button" class="pbtn ghost big" data-q="reject">No aceptó</button></div><div class="pn-acts wrap" style="margin-top:8px"><button type="button" class="pbtn ghost" data-q="follow">⏰ Recordar ahora</button><button type="button" class="pbtn ghost" data-q="edit">✏️ Editar y reenviar</button><button type="button" class="pbtn ghost" data-q="print">🖨️ Imprimir / PDF</button></div>';
      else acts = '<div class="pn-acts wrap"><button type="button" class="pbtn ghost big" data-q="print">🖨️ Imprimir / PDF</button><button type="button" class="pbtn ghost big" data-q="dup">Duplicar</button>' + (q.status === 'aceptada' ? '<button type="button" class="pbtn ghost big" data-q="job">Ver trabajo</button>' : '') + '</div>';
      modal('<h2>Cotización #' + q.num + '</h2><p class="pn-sub">' + chip(QST[q.status]) + ' ' + esc(c.name) + ' · ' + SVC(q.service) + ' · ' + money(tot) + (q.reason ? ' · Motivo: ' + esc(q.reason) : '') + '</p>' + steps +
        '<div class="pn-seg sm"><button type="button" data-lg="en" aria-selected="' + (lg === 'en') + '">Lo que ve el cliente (inglés)</button><button type="button" data-lg="es" aria-selected="' + (lg === 'es') + '">En español</button></div>' +
        quoteDoc(q, lg) + acts +
        '<p class="pn-fine-links"><a href="#" data-q="client">Ver ficha de ' + esc(first(c.name)) + '</a> · <a href="#" data-q="del" class="danger">Borrar cotización</a></p>', 'wide');
      $$('.pn-modal-body [data-lg]').forEach(function (b) { b.addEventListener('click', function () { lg = b.dataset.lg; draw(); }); });
      wireSend(function (ch) {
        q.status = 'enviada'; q.sent = T; q.date = T; q.follow = []; q.views = 0;
        var l = lead(q.lead); if (l) { l.status = 'enviada'; l.est = [tot, tot]; delete l.isNew; }
        log(q.client, 'Cotización #' + q.num + ' por ' + money(tot) + ' enviada por ' + CH[ch] + (c.lang === 'es' ? '' : ' (en inglés)'));
        save(); draw(); refresh(); toast('Demo: cotización enviada a ' + c.name + ' ✓' + (S.auto.follow ? ' Si no responde en 3 días, le mandamos un recordatorio solo.' : ''));
      });
      $$('.pn-modal-body [data-q]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.preventDefault(); var a = b.dataset.q;
          if (a === 'edit') { if (q.status === 'enviada') q.status = 'borrador'; quoteEditor(q); }
          else if (a === 'print') printDoc(quoteDoc(q, lg));
          else if (a === 'follow') followUp(q, draw);
          else if (a === 'accept') acceptQuote(q);
          else if (a === 'reject') rejectQuote(q);
          else if (a === 'dup') { var n = JSON.parse(JSON.stringify(q)); n.id = uid('Q'); n.num = S.nextQ++; n.status = 'borrador'; n.date = T; n.sent = null; n.follow = []; n.views = 0; n.lead = null; delete n.reason; delete n.decided; db.quotes.push(n); save(); quoteEditor(n); toast('Copia creada. Cambie lo que necesite.'); }
          else if (a === 'job') { var j = db.jobs.filter(function (x) { return x.quote === q.id; })[0]; if (j) jobView(j.id); }
          else if (a === 'client') { closeModal(); go('ficha', q.client); }
          else if (a === 'del') ask('¿Borrar la cotización #' + q.num + '?', 'Se borra para siempre de este aparato.', 'Sí, borrar', function () { db.quotes.splice(db.quotes.indexOf(q), 1); var l = lead(q.lead); if (l && l.quote === q.id) { delete l.quote; if (l.status === 'enviada') l.status = 'visita'; } save(); refresh(); toast('Cotización borrada.'); }, true);
        });
      });
    }
    draw();
    if (sending) { var sc = $('.pn-modal-box [data-send]'); if (sc) sc.closest('.pn-acts').previousElementSibling.scrollIntoView({ block: 'center' }); }
  }
  function followUp(q, back) {
    var c = C(q.client), n = first(c.name), es = c.lang === 'es';
    modal('<h2>⏰ Recordatorio a ' + esc(c.name) + '</h2>' + sms('Mensaje que recibe ' + esc(n) + (es ? '' : ' (inglés)'),
      es ? 'Hola ' + n + ', soy ' + S.owner + ' de Andes Ridge. ¿Pudo revisar la cotización #' + q.num + '? Si tiene preguntas o quiere ajustar algo, con gusto lo llamo.' : 'Hi ' + n + ', this is ' + S.owner + ' from Andes Ridge Painting. Did you get a chance to look at estimate #' + q.num + '? Happy to answer any questions or adjust anything.',
      es ? null : 'Hola ' + n + ', soy ' + S.owner + ' de Andes Ridge. ¿Pudo revisar la cotización #' + q.num + '? Con gusto respondo preguntas o ajusto lo que necesite.') + sendChooser(c), '', back);
    wireSend(function (ch) { q.follow = q.follow || []; q.follow.push(today()); log(q.client, 'Recordatorio de cotización #' + q.num + ' enviado por ' + CH[ch]); save(); closeModal(); refresh(); toast('Demo: recordatorio enviado ✓'); });
  }
  function acceptQuote(q) {
    var tot = qTotal(q), l = lead(q.lead), c = C(q.client);
    q.status = 'aceptada'; q.decided = today();
    if (l) { l.status = 'ganada'; l.amount = tot; }
    var j = db.jobs.filter(function (x) { return x.quote === q.id; })[0];
    if (!j) { j = { id: uid('J'), client: q.client, lead: q.lead, quote: q.id, name: c.name, town: c.town, service: q.service, status: 'por empezar', start: null, end: null, total: tot, crew: '' }; db.jobs.push(j); }
    log(q.client, '¡Aceptó la cotización #' + q.num + ' por ' + money(tot) + '!');
    save(); refresh();
    var dep = Math.round(tot * (q.deposit || 0) / 100);
    modal('<h2>🎉 ¡Trabajo ganado!</h2><p class="pn-sub">' + esc(c.name) + ' aceptó ' + money(tot) + '. ¿Qué hacemos ahora?</p><div class="pn-acts col">' +
      (dep ? '<button type="button" class="pbtn big" data-n="dep">💵 Cobrar anticipo de ' + money(dep) + ' (' + q.deposit + '%)</button>' : '') +
      '<button type="button" class="pbtn ghost big" data-n="dates">📅 Poner fechas al trabajo</button><button type="button" class="pbtn ghost big" data-n="ok">Listo por ahora</button></div>');
    $$('.pn-modal-body [data-n]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.dataset.n;
        if (a === 'dep') { var i = makeInv(j, 'anticipo', dep); invView(i.id); }
        else if (a === 'dates') jobForm(j);
        else { closeModal(); tSeg = 'act'; go('trabajos'); }
      });
    });
  }
  function rejectQuote(q) {
    modal('<h2>No aceptó</h2><p class="pn-sub">¿Sabe por qué? Sirve para mejorar las próximas cotizaciones.</p><form class="fm">' + fld('Motivo', sel('reason', ['Precio', 'Eligió a otro', 'Lo dejó para más adelante', 'No respondió', 'Otro'], 'Precio')) +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar</button></div></form>');
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this); q.status = 'rechazada'; q.decided = today(); q.reason = v.reason;
      var l = lead(q.lead); if (l) l.status = 'perdida';
      log(q.client, 'Cotización #' + q.num + ' no aceptada (' + v.reason + ')'); save(); closeModal(); refresh(); toast('Guardado. ' + (v.reason === 'Lo dejó para más adelante' ? 'Le recordaremos contactarlo en unos meses.' : 'A la próxima será.'));
    });
  }

  // ---------- trabajo ----------
  function jobView(id) {
    var j = byId(db.jobs, id); if (!j) return;
    var c = C(j.client), q = j.quote ? byId(db.quotes, j.quote) : null, invs = db.invoices.filter(function (i) { return i.job === j.id; });
    var paid = jPaid(j), invd = jInvoiced(j), st = jState(j);
    modal('<h2>' + esc(j.name) + '</h2><p class="pn-sub">' + chip(JST[st]) + ' ' + SVC(j.service) + (c.address ? ' · ' + esc(c.address) : '') + '</p>' +
      '<div class="pn-fstats"><div><b>' + money(j.total || 0) + '</b><span>valor del trabajo</span></div><div><b>' + money(paid) + '</b><span>cobrado</span></div><div class="' + ((j.total || 0) - paid > 0 ? 'warn' : '') + '"><b>' + money((j.total || 0) - paid) + '</b><span>falta cobrar</span></div></div>' +
      '<dl class="pn-dl"><dt>Fechas</dt><dd>' + (j.start ? fdl(j.start) + ' → ' + fdl(j.end) : 'Sin fechas todavía') + '</dd><dt>Equipo</dt><dd>' + esc(j.crew || '—') + '</dd>' + (j.finished ? '<dt>Terminado</dt><dd>' + fdl(j.finished) + '</dd>' : '') + (j.note ? '<dt>Notas</dt><dd>' + esc(j.note) + '</dd>' : '') + '</dl>' +
      (invs.length ? '<h3 class="pn-h3">Facturas</h3><ul class="pn-rows">' + invs.map(iRow).join('') + '</ul>' : '') +
      '<div class="pn-acts wrap" style="margin-top:14px">' +
        (st === 'por empezar' ? '<button type="button" class="pbtn big" data-j="start">▶ Empezar hoy</button>' : st === 'en curso' ? '<button type="button" class="pbtn big" data-j="finish">✓ Marcar terminado</button>' : '') +
        ((j.total || 0) - invd > 0 ? '<button type="button" class="pbtn ghost big" data-j="inv">💵 Facturar ' + money((j.total || 0) - invd) + '</button>' : '') +
        '<button type="button" class="pbtn ghost big" data-j="edit">✏️ Fechas y equipo</button><button type="button" class="pbtn ghost big" data-j="buy">🧾 Subir recibo de pintura</button>' + (q ? '<button type="button" class="pbtn ghost big" data-j="quote">Ver cotización</button>' : '') + '</div>' +
      '<p class="pn-fine-links"><a href="#" data-j="client">Ver ficha del cliente</a> · <a href="#" data-j="del" class="danger">Borrar trabajo</a></p>');
    $$('.pn-modal-body [data-j]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault(); var a = b.dataset.j;
        if (a === 'start') { startJob(j); jobView(j.id); }
        else if (a === 'finish') finishJob(j);
        else if (a === 'inv') invForm(j.client, j.id);
        else if (a === 'edit') jobForm(j);
        else if (a === 'quote') quoteView(q.id);
        else if (a === 'buy') receipt(j.client, j.id);
        else if (a === 'client') { closeModal(); go('ficha', j.client); }
        else if (a === 'del') ask('¿Borrar este trabajo?', 'Las facturas del trabajo se mantienen.', 'Sí, borrar', function () { db.jobs.splice(db.jobs.indexOf(j), 1); save(); refresh(); toast('Trabajo borrado.'); }, true);
      });
    });
  }
  function startJob(j) {
    j.status = 'en curso'; if (!j.start || j.start > today()) { var len = j.start && j.end ? diff(j.start, j.end) : 2; j.start = today(); j.end = addDays(today(), Math.max(0, len)); }
    log(j.client, 'Trabajo empezado (' + SVC(j.service).toLowerCase() + ')'); save(); refresh(); toast('Trabajo en curso 🖌️');
  }
  function jobForm(j) {
    modal('<h2>Fechas y equipo</h2><p class="pn-sub">' + esc(j.name) + ' · ' + SVC(j.service) + '</p><form class="fm">' +
      '<div class="fm-2">' + fld('Empieza', inp('start', j.start || addDays(today(), 3), 'date')) + fld('Termina', inp('end', j.end || addDays(today(), 5), 'date')) + '</div>' +
      fld('Equipo', inp('crew', j.crew || S.owner, 'text', ' placeholder="Ej.: José y Lucía"')) + fld('Valor del trabajo (US$)', inp('total', j.total || 0, 'number', ' min="0" step="10"')) +
      fld('Notas', '<textarea name="note" rows="2">' + esc(j.note || '') + '</textarea>') +
      '<label class="fm-check"><input type="checkbox" name="notify" checked> Avisarle las fechas al cliente</label>' +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar</button></div></form>');
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this);
      if (v.end < v.start) { toast('La fecha de término no puede ser antes del inicio.'); return; }
      j.start = v.start; j.end = v.end; j.crew = v.crew; j.total = num(v.total); j.note = v.note;
      if (v.notify) log(j.client, 'Fechas del trabajo enviadas al cliente: ' + fd(v.start) + ' → ' + fd(v.end));
      save(); closeModal(); refresh(); toast('Fechas guardadas ✓' + (v.notify ? ' Le avisamos al cliente.' : ''));
    });
  }
  function finishJob(j) {
    j.status = 'pedido'; j.finished = today(); j.end = today(); j.sent = today(); j.opened = false;
    log(j.client, 'Trabajo terminado. Pedido de reseña programado.'); save(); refresh();
    var n = first(j.name), owe = (j.total || 0) - jInvoiced(j);
    modal('<h2>✓ Trabajo terminado</h2><p class="pn-sub">¡Buen trabajo, ' + esc(S.owner) + '! El sistema se encarga del resto:</p>' +
      '<ol class="pn-flow"><li class="ok">Trabajo marcado como terminado</li>' + (S.auto.review ? '<li class="ok">Pedido de reseña programado para hoy, 2 horas después</li><li>Si no responde: recordatorio en 3 días</li>' : '<li>Pedido de reseña automático: apagado en Ajustes</li>') + '<li>Cuando deje la reseña, le avisamos por WhatsApp</li></ol>' +
      sms('Mensaje que recibirá ' + esc(n) + ' (inglés)', 'Hi ' + n + ', this is ' + S.owner + ' from Andes Ridge Painting. Thank you for letting us paint your home! Would you take 1 minute to tell us how we did? andesridgepainting.com/review', 'Hola ' + n + ', soy ' + S.owner + ' de Andes Ridge Painting. ¡Gracias por dejarnos pintar su casa! ¿Nos regala 1 minuto para contarnos cómo lo hicimos?') +
      '<div class="pn-acts col"><button type="button" class="pbtn big ghost" data-buy>🧾 Guardar recibos de pintura de este trabajo</button>' + (owe > 0 ? '<button type="button" class="pbtn big" data-inv>💵 Facturar el saldo: ' + money(owe) + '</button>' : '') + '<a class="pbtn ghost big" target="_blank" rel="noopener" href="' + revLink(j) + '">Ver lo que ve el cliente ↗</a><button type="button" class="pbtn ghost big" data-close>Cerrar</button></div>');
    $('.pn-modal-body [data-buy]').addEventListener('click', function () { receipt(j.client, j.id); });
    var bi = $('.pn-modal-body [data-inv]'); if (bi) bi.addEventListener('click', function () { var i = makeInv(j, 'saldo', owe); invView(i.id); });
    $('.pn-modal-body [data-close]').addEventListener('click', closeModal);
  }
  // ---------- recibos de compra de pintura (historial por cliente) ----------
  function buysSection(c) {
    var b = (c.purchases || []).slice().sort(function (x, y) { return x.d < y.d ? 1 : -1; });
    return '<h2 class="pn-h2">🧾 Compras de pintura <button type="button" class="pn-mini" data-act="buy" data-id="' + c.id + '">＋ Subir recibo</button></h2>' +
      (b.length ? '<ul class="pn-rows pn-buys">' + b.map(function (p) {
        var j = byId(db.jobs, p.job);
        return '<li><a href="#" data-act="buyview" data-id="' + c.id + '" data-p="' + p.id + '">' + (p.img ? '<img src="' + p.img + '" alt="" width="48" height="48" class="pn-rthumb">' : '<span class="pn-rthumb">🧾</span>') +
          '<span class="pn-bmain"><b>' + esc(p.product) + '</b><small>🎨 ' + esc(p.color) + (p.qty ? ' · ' + p.qty + ' gal' : '') + '</small><small>' + fd(p.d) + ' · ' + esc(p.store) + (j ? ' · ' + SVC(j.service) : '') + '</small></span><span class="pn-amt">' + money2(p.price) + '</span></a></li>';
      }).join('') + '<li class="pn-btot"><span>Total en pintura y materiales</span><b>' + money2(sum(b, function (p) { return num(p.price); })) + '</b></li></ul>'
      : '<p class="pn-empty">Saque una foto al recibo de la tienda y queda guardado: color, fórmula y precio. Así, si el cliente pide un retoque en 3 años, tiene la fórmula exacta.</p>');
  }
  var CCE = { B1: 'Black', R2: 'Maroon', Y3: 'Deep Gold', W1: 'White', L1: 'Blue', N1: 'Raw Umber', R3: 'Magenta', G2: 'New Green', R4: 'New Red', Y1: 'Yellow Oxide', Y4: 'Medium Yellow', O1: 'Orange' };
  function fObj(f) { if (f && typeof f === 'object') return { base: f.base || '', rows: f.rows || [] }; return { base: '', rows: [], text: f || '' }; }
  function fmlTable(f) {
    f = fObj(f);
    if (f.text) return '<p class="pn-note">' + esc(f.text) + '</p>';
    return '<div class="pn-fmlbox">' + (f.base ? '<p class="pn-fbase">Base: <b>' + esc(f.base) + '</b></p>' : '') +
      (f.rows.length ? '<table class="pn-fml"><thead><tr><th>CCE*Color Cast</th><th>OZ</th><th>32</th><th>64</th><th>128</th></tr></thead><tbody>' + f.rows.map(function (r) { return '<tr><td>' + esc(r[0]) + ' ' + esc(CCE[r[0]] || '') + '</td>' + [1, 2, 3, 4].map(function (k) { return '<td>' + esc(r[k] && r[k] !== '0' ? r[k] : '-') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p class="pn-note">Sin colorante.</p>') + '</div>';
  }
  function money2(n) { n = num(n); return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function shrink(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () { var k = Math.min(1, 640 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', 0.6)); };
      im.onerror = function () { cb(null); };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  // Lectura simulada del recibo: propone datos creíbles según el trabajo y los colores del cliente.
  function readReceipt(c, jid) {
    var j = byId(db.jobs, jid) || cJobs(c.id)[0], svc = j ? j.service : 'interior';
    var P = { exterior: ['Duration Exterior Acrylic Latex · Satin', 5, 92.99], interior: ['Emerald Interior Acrylic Latex · Matte', 5, 87.99], cabinets: ['Emerald Urethane Trim Enamel · Satin', 3, 89.99], deck: ['SuperDeck Semi-Transparent Stain', 5, 64.99], drywall: ['ProMar 200 Zero VOC · Eggshell', 2, 54.99] }[svc];
    var col = (c.colors || [])[0], color = col ? col.color + (col.code ? ' ' + col.code : '') : ({ exterior: 'Naval SW 6244', interior: 'Agreeable Gray SW 7029', cabinets: 'Urbane Bronze SW 7048', deck: 'Cedar', drywall: 'Pure White SW 7005' }[svc]);
    var F = [{ base: 'Extra White', rows: [['B1', '', '2', '1', '1'], ['R2', '', '', '1', ''], ['Y3', '', '6', '', '1']] }, { base: 'Deep', rows: [['B1', '1', '12', '1', ''], ['L1', '', '20', '1', '1'], ['N1', '', '6', '', '1']] }, { base: 'Ultradeep', rows: [['B1', '2', '4', '', '1'], ['R3', '', '18', '1', ''], ['Y3', '', '9', '1', '1']] }];
    var store = (c.purchases || [])[0] ? c.purchases[0].store : 'Sherwin-Williams #3842';
    return { d: today(), store: store, job: j ? j.id : '', product: P[0], color: color, formula: F[(c.name.length + svc.length) % 3], qty: P[1], price: Math.round(P[1] * P[2] * 1.07 * 100) / 100 };
  }
  function receipt(cid, jid) {
    var c = C(cid);
    modal('<h2>🧾 Recibo de pintura</h2><p class="pn-sub">' + esc(c.name) + '. Saque una foto al recibo o súbalo, y la IA ordena los datos por usted.</p>' +
      '<div class="pn-acts col"><label class="pbtn big">📷 Tomar foto o subir recibo<input type="file" accept="image/*" capture="environment" data-file hidden></label><button type="button" class="pbtn ghost big" data-manual>✏️ Llenar a mano</button></div>' +
      '<p class="pn-note">En el celular se abre la cámara directo. En el computador, elija la foto o el escaneo del recibo.</p>', 'wide');
    $('.pn-modal-body [data-manual]').addEventListener('click', function () { buyForm(cid, { job: jid || '', d: today(), store: ((c.purchases || [])[0] || {}).store || '' }); });
    $('.pn-modal-body [data-file]').addEventListener('change', function () {
      var f = this.files[0]; if (!f) return;
      shrink(f, function (img) {
        modal('<h2>🧾 Leyendo el recibo…</h2>' + (img ? '<img src="' + img + '" alt="Recibo" class="pn-rimg">' : '') + '<p class="pn-scan"><span></span>✨ La IA está leyendo fecha, tienda, producto, color, fórmula y precio…</p>', 'wide');
        setTimeout(function () { var x = readReceipt(c, jid); x.img = img; x.ai = true; buyForm(cid, x); }, 1800);
      });
    });
  }
  function buyForm(cid, p, existing) {
    var c = C(cid), js = cJobs(cid);
    modal('<h2>' + (existing ? 'Editar compra' : '🧾 Datos del recibo') + '</h2>' + (p.ai ? '<p class="pn-ok">✨ Leído por la IA. Revise que esté todo bien antes de guardar.</p>' : '') +
      (p.img ? '<img src="' + p.img + '" alt="Recibo" class="pn-rimg sm">' : '') +
      '<form class="fm">' +
      '<div class="fm-2">' + fld('Fecha', inp('d', p.d, 'date')) + fld('Tienda y número', inp('store', p.store, 'text', ' placeholder="Ej.: Sherwin-Williams #3842"')) + '</div>' +
      fld('Trabajo', sel('job', [['', 'Sin trabajo asignado']].concat(js.map(function (j) { return [j.id, SVC(j.service) + (j.start ? ' · ' + fd(j.start) : '') + ' · ' + money(j.total || 0)]; })), p.job)) +
      fld('Tipo de pintura', inp('product', p.product, 'text', ' placeholder="Ej.: Emerald Interior · Matte" required')) +
      '<div class="fm-2">' + fld('Color', inp('color', p.color, 'text', ' placeholder="Ej.: Agreeable Gray SW 7029"')) + fld('Galones', inp('qty', p.qty, 'number', ' min="0" step="0.25"')) + '</div>' +
      '<fieldset class="pn-fmled"><legend>Fórmula (como en la etiqueta del galón)</legend>' + fld('Base', inp('fbase', fObj(p.formula).base, 'text', ' list="pn-bases" placeholder="Ej.: Extra White"') + '<datalist id="pn-bases"><option>Extra White</option><option>Deep</option><option>Ultradeep</option><option>Light</option><option>Medium</option></datalist>') +
        '<table class="pn-fml edit"><thead><tr><th>CCE*Color Cast</th><th>OZ</th><th>32</th><th>64</th><th>128</th><th></th></tr></thead><tbody></tbody></table><button type="button" class="pn-mini" data-addrow>＋ Agregar colorante</button></fieldset>' +
      fld('Precio total (US$)', inp('price', p.price, 'number', ' min="0" step="0.01" required')) +
      '<label class="fm-check"><input type="checkbox" name="addcolor"' + (existing ? '' : ' checked') + '> Agregar también este color a “Colores usados”</label>' +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar compra</button></div></form>', 'wide');
    var tb = $('.pn-modal-body .pn-fml tbody');
    function addRow(r) {
      r = r || ['', '', '', '', ''];
      var tr = document.createElement('tr');
      tr.innerHTML = '<td><select aria-label="Colorante"><option value="">—</option>' + Object.keys(CCE).map(function (k) { return '<option value="' + k + '"' + (k === r[0] ? ' selected' : '') + '>' + k + ' ' + CCE[k] + '</option>'; }).join('') + '</select></td>' +
        [1, 2, 3, 4].map(function (i) { return '<td><input inputmode="numeric" aria-label="' + ['OZ', '32', '64', '128'][i - 1] + '" value="' + esc(r[i] === '-' ? '' : r[i] || '') + '" placeholder="-"></td>'; }).join('') + '<td><button type="button" class="pn-x" aria-label="Quitar colorante">×</button></td>';
      tr.querySelector('.pn-x').addEventListener('click', function () { tb.removeChild(tr); });
      tb.appendChild(tr);
    }
    var f0 = fObj(p.formula); (f0.rows.length ? f0.rows : [null]).forEach(addRow);
    $('.pn-modal-body [data-addrow]').addEventListener('click', function () { addRow(); });
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this);
      v.formula = { base: v.fbase, rows: $$('tr', tb).map(function (tr) { return $$('select,input', tr).map(function (el) { return el.value.trim(); }); }).filter(function (x) { return x[0] && (x[1] || x[2] || x[3] || x[4]); }) };
      var rec = existing || { id: uid('P') };
      rec.d = v.d; rec.store = v.store; rec.job = v.job; rec.product = v.product; rec.color = v.color; rec.qty = num(v.qty); rec.formula = v.formula; rec.price = num(v.price); if (p.img) rec.img = p.img;
      c.purchases = c.purchases || []; if (!existing) c.purchases.push(rec);
      var m = v.color.match(/^(.*?)\s+((?:SW|HC|OC|AF|CSP)[\s-]?\d+[\w-]*)/i), cname = (m ? m[1] : v.color).toLowerCase();
      if (v.addcolor && v.color && !c.colors.some(function (k) { return k.color.toLowerCase() === cname || (k.color + ' ' + k.code).toLowerCase() === v.color.toLowerCase(); })) { c.colors.push({ area: v.job && byId(db.jobs, v.job) ? SVC(byId(db.jobs, v.job).service) : 'General', brand: /sherwin/i.test(v.store) ? 'Sherwin-Williams' : /benjamin/i.test(v.store) ? 'Benjamin Moore' : /behr|home depot/i.test(v.store) ? 'Behr' : /ppg/i.test(v.store) ? 'PPG' : 'Otra', color: m ? m[1] : v.color, code: m ? m[2] : '' }); }
      if (!existing) log(cid, 'Compra guardada: ' + v.product + ' (' + v.color + '), ' + money2(rec.price));
      if (!trySave() && rec.img) { delete rec.img; trySave(); toast('El aparato está sin espacio: se guardaron los datos, pero no la foto.'); }
      closeModal(); if (cur === 'ficha') R.ficha(cid); else go('ficha', cid); if (rec.img || !p.img) toast('Compra guardada en el historial de ' + first(c.name) + ' ✓');
    });
  }
  function trySave() { try { localStorage.setItem(AR.KEY, JSON.stringify(db)); badges(); return true; } catch (e) { return false; } }
  function buyView(cid, pid) {
    var c = C(cid), p = byId(c.purchases || [], pid); if (!p) return; var j = byId(db.jobs, p.job);
    modal('<h2>🧾 ' + esc(p.product) + '</h2><p class="pn-sub">' + esc(c.name) + (j ? ' · ' + SVC(j.service) : '') + '</p>' + (p.img ? '<img src="' + p.img + '" alt="Recibo" class="pn-rimg">' : '') +
      '<dl class="pn-dl"><dt>Fecha</dt><dd>' + fdl(p.d) + '</dd><dt>Tienda</dt><dd>' + esc(p.store || '—') + '</dd><dt>Trabajo</dt><dd>' + (j ? SVC(j.service) + ' · ' + money(j.total || 0) : '—') + '</dd><dt>Pintura</dt><dd>' + esc(p.product) + '</dd><dt>Color</dt><dd>' + esc(p.color || '—') + '</dd><dt>Cantidad</dt><dd>' + (p.qty ? p.qty + ' galones' : '—') + '</dd><dt>Precio</dt><dd><b>' + money2(p.price) + '</b></dd></dl><h3 class="pn-h3">Fórmula</h3>' + fmlTable(p.formula) + '' +
      '<div class="pn-acts wrap" style="margin-top:14px"><button type="button" class="pbtn ghost big" data-e>✏️ Editar</button><button type="button" class="pbtn ghost big danger" data-x>Borrar</button></div>', 'wide');
    $('.pn-modal-body [data-e]').addEventListener('click', function () { buyForm(cid, p, p); });
    $('.pn-modal-body [data-x]').addEventListener('click', function () { ask('¿Borrar esta compra?', esc(p.product) + ', ' + money2(p.price) + '.', 'Sí, borrar', function () { c.purchases.splice(c.purchases.indexOf(p), 1); save(); R.ficha(cid); toast('Compra borrada.'); }, true); });
  }
  function revLink(j) { return 'review.html?n=' + encodeURIComponent(j.name) + '&s=' + j.service + '&t=' + encodeURIComponent(j.town || '') + '&j=' + j.id; }

  // ================= AGENDA =================
  var agMonth = 0, agDay = null;
  function weekStart(off) { var d = new Date(today() + 'T12:00:00'), wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd + off * 7); return d.toISOString().slice(0, 10); }
  function dayItems(day) {
    var out = db.visits.filter(function (v) { return v.date === day; }).map(function (v) { return { k: 'v', t: tm(v.time), o: v }; });
    db.jobs.forEach(function (j) { if (!isDone(j) && j.start && j.start <= day && (j.end || j.start) >= day && new Date(day + 'T12:00:00').getDay() !== 0) out.push({ k: 'j', t: 7 * 60 + 30, o: j }); });
    return out.sort(function (a, b) { return a.t - b.t; });
  }
  function agItem(x) {
    if (x.k === 'j') {
      var j = x.o, c = C(j.client) || {}, dn = diff(j.start, agDay || today()) + 1, tot = diff(j.start, j.end) + 1;
      return '<li class="pn-todo pn-visit job"><span class="pn-time">Día<small>' + dn + ' de ' + tot + '</small></span><div><b>🖌️ ' + esc(j.name) + '</b> · ' + SVC(j.service) + '<small>📍 ' + esc(c.address || j.town || '') + (j.crew ? ' · ' + esc(j.crew) : '') + '</small></div>' +
        '<div class="pn-acts"><a href="#" class="pbtn ghost" data-act="job" data-id="' + j.id + '">Ver trabajo</a>' + (j.status === 'por empezar' ? '<a href="#" class="pbtn" data-act="jstart" data-id="' + j.id + '">▶ Empezar</a>' : '') + '</div></li>';
    }
    var v = x.o, c2 = C(v.client) || {}, l = lead(v.lead);
    return '<li class="pn-todo pn-visit' + (v.done ? ' done' : '') + '"><span class="pn-time">' + v.time.replace(' ', '<small>') + '</small></span><div><b>' + esc(v.name) + (v.isNew ? ' <em class="pn-new">nuevo</em>' : '') + '</b> · Visita para cotizar ' + SVC(v.service).toLowerCase() +
      '<small>📍 ' + esc(v.address || c2.address || '') + (l && l.est && l.est[0] ? ' · estimado ' + money(l.est[0]) + ' – ' + money(l.est[1]) : '') + '</small>' +
      '<small class="' + (v.done ? 'ok' : v.reminder ? 'ok' : '') + '">' + (v.done ? '✓ Visita hecha' : v.reminder ? '✓ Recordatorio enviado al cliente' : 'Sin recordatorio') + '</small></div>' +
      '<div class="pn-acts">' + (v.done ? '<a href="#" class="pbtn" data-act="newquote" data-id="' + v.client + '" data-lead="' + (v.lead || '') + '">📝 Cotizar</a>' : '<a class="pbtn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.address || c2.address || '') + '">🗺️ Cómo llegar</a><a href="#" class="pbtn" data-act="onway" data-id="' + v.id + '">🚐 Voy en camino</a>') + '<a href="#" class="pbtn ghost" data-act="visit" data-id="' + v.id + '">' + (v.done ? 'Ver' : '⋯') + '</a></div></li>';
  }
  function monthStart(off) { var d = new Date(today() + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + off); return d.toISOString().slice(0, 10); }
  function monthOf(iso) { var t = new Date(today() + 'T12:00:00'), d = new Date(iso + 'T12:00:00'); return (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(); }
  R.agenda = function () {
    var ms = monthStart(agMonth), md = new Date(ms + 'T12:00:00'), y = md.getFullYear(), mo = md.getMonth();
    agDay = agDay || today(); if (monthOf(agDay) !== agMonth) agDay = agMonth === 0 ? today() : ms;
    var nDays = new Date(y, mo + 1, 0).getDate(), lead0 = (md.getDay() + 6) % 7, cells = [], nv = 0, nj = 0, i;
    for (i = 0; i < lead0; i++) cells.push('<span class="cal-x" aria-hidden="true"></span>');
    for (i = 1; i <= nDays; i++) {
      var d = ms.slice(0, 8) + (i < 10 ? '0' : '') + i, its0 = dayItems(d), v = its0.filter(function (x) { return x.k === 'v'; }).length, jb = its0.length - v;
      nv += v; if (jb) nj++;
      var lab = fdl(d) + (v ? ', ' + v + (v > 1 ? ' visitas' : ' visita') : '') + (jb ? ', día de trabajo' : '');
      cells.push('<button type="button" data-day="' + d + '" aria-pressed="' + (d === agDay) + '" aria-label="' + lab + '" class="' + (d === today() ? 'today ' : '') + (d < today() ? 'past ' : '') + (jb ? 'has-j' : '') + '"><b>' + i + '</b><i>' + (v ? '<em></em>'.repeat(Math.min(v, 3)) : '') + '</i></button>');
    }
    while (cells.length % 7) cells.push('<span class="cal-x" aria-hidden="true"></span>');
    var wk = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'], mName = cap(md.toLocaleDateString('es-US', { month: 'long' }));
    var its = dayItems(agDay);
    var up = db.visits.filter(function (v) { return v.date > agDay && !v.done; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : tm(a.time) - tm(b.time); }).slice(0, 5);
    $('#t-agenda').innerHTML = '<div class="pn-head"><div><h1 class="pn-h1">Agenda</h1><p class="pn-sub">Visitas para cotizar y días de trabajo. Los clientes también agendan solos desde el sitio.</p></div><button type="button" class="pbtn big" data-act="newvisit">＋ Agendar visita</button></div>' +
      '<div class="pn-agwrap"><section class="pn-cal" aria-label="Calendario de ' + mName + '">' +
        '<div class="cal-top"><button type="button" class="cal-nav" data-m="-1" aria-label="Mes anterior">−</button><div class="cal-ttl"><b>' + mName + '</b><small>' + y + '</small></div><button type="button" class="cal-nav add" data-m="1" aria-label="Mes siguiente">+</button></div>' +
        '<div class="cal-sum"><span><em class="dot"></em>' + nv + (nv === 1 ? ' visita' : ' visitas') + '</span><span><em class="bar"></em>' + nj + (nj === 1 ? ' día' : ' días') + ' de trabajo</span>' + (agMonth !== 0 ? '<button type="button" class="pn-link" data-m="0">Volver a hoy</button>' : '') + '</div>' +
        '<div class="cal-grid"><div class="cal-wk" aria-hidden="true">' + wk.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="cal-days">' + cells.join('') + '</div></div>' +
      '</section><div class="pn-agday">' +
      '<h2 class="pn-h2">' + dayName(agDay) + '</h2>' + (its.length ? '<ul class="pn-list">' + its.map(agItem).join('') + '</ul>' : '<p class="pn-empty">Día libre. <a href="#" data-act="newvisit" data-day="' + agDay + '">Agendar algo</a></p>') +
      (up.length ? '<h2 class="pn-h2">Próximas visitas</h2><ul class="pn-rows">' + up.map(function (v) { return '<li><a href="#" data-act="visit" data-id="' + v.id + '"><span><b>' + esc(v.name) + '</b><small>' + dayName(v.date) + ' · ' + v.time + '</small></span><span>›</span></a></li>'; }).join('') + '</ul>' : '') +
      '</div></div>' +
      '<div class="pn-card pn-rules" style="margin-top:22px"><h3>⚙️ Sus horarios para visitas</h3><ul><li><b>Lunes a viernes:</b> ' + esc(S.hours.week) + '</li><li><b>Sábado:</b> ' + esc(S.hours.sat) + '</li><li><b>Domingo:</b> ' + esc(S.hours.sun) + '</li></ul><p class="pn-note">Se cambian en Ajustes. En la versión real se sincroniza con Google Calendar o el calendario del celular.</p></div>';
    $$('#t-agenda [data-day]').forEach(function (b) { if (b.tagName === 'BUTTON') b.addEventListener('click', function () { agDay = b.dataset.day; R.agenda(); var h = $('#t-agenda .pn-agday'); if (h && innerWidth < 900) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
    $$('#t-agenda [data-m]').forEach(function (b) { b.addEventListener('click', function () { var m = +b.dataset.m; agMonth = m === 0 ? 0 : agMonth + m; agDay = agMonth === 0 ? today() : monthStart(agMonth); R.agenda(); }); });
  };
  function visitForm(v, o) {
    o = o || {}; var isNew = !v;
    var c0 = o.client ? C(o.client) : null;
    v = v || { client: o.client || '', lead: o.lead || null, date: o.day || addDays(today(), 1), time: '10:00 AM', address: c0 ? c0.address : '', service: o.lead && lead(o.lead) ? lead(o.lead).service : 'interior', reminder: true, note: '' };
    modal('<h2>' + (isNew ? 'Agendar visita' : 'Visita') + '</h2><form class="fm">' +
      fld('Cliente', sel('client', clientOpts(true), v.client) + '<button type="button" class="pn-mini" data-newc>＋ Cliente nuevo</button>') +
      '<div class="fm-2">' + fld('Día', inp('date', v.date, 'date')) + fld('Hora', sel('time', SLOTS, v.time)) + '</div>' +
      fld('Dirección', inp('address', v.address)) + fld('Servicio', sel('service', svcOpts(), v.service)) + fld('Notas', '<textarea name="note" rows="2">' + esc(v.note || '') + '</textarea>') +
      '<label class="fm-check"><input type="checkbox" name="reminder"' + (v.reminder ? ' checked' : '') + '> Mandar confirmación y recordatorio al cliente el día antes</label>' +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Guardar</button>' + (!isNew && !v.done ? '<button type="button" class="pbtn ghost big" data-done>✓ Visita hecha</button>' : '') + '</div>' +
      (!isNew ? '<p class="pn-fine-links"><a href="#" data-del class="danger">Borrar visita</a></p>' : '') + '</form>');
    var f = $('.pn-modal-body .fm');
    f.client.addEventListener('change', function () { var c = C(this.value); if (c && !f.address.value) f.address.value = c.address || ''; });
    $('.pn-modal-body [data-newc]').addEventListener('click', function () { var keep = formVals(f); clientForm(null, function (c) { keep.client = c.id; keep.address = keep.address || c.address; for (var k in keep) v[k] = keep[k]; visitForm(isNew ? null : v, isNew ? { client: c.id, day: keep.date } : null); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var x = formVals(f); if (!x.client) { toast('Elija el cliente.'); return; }
      var busy = db.visits.filter(function (y) { return y !== v && y.date === x.date && y.time === x.time; })[0];
      if (busy) { toast('Ojo: ya tiene a ' + busy.name + ' a esa hora. Elija otra.'); return; }
      var c = C(x.client);
      if (isNew) { v.id = uid('V'); v.type = 'visita'; db.visits.push(v); }
      v.client = x.client; v.name = c.name; v.date = x.date; v.time = x.time; v.address = x.address; v.service = x.service; v.note = x.note; v.reminder = x.reminder;
      if (!c.address && x.address) c.address = x.address;
      if (isNew) {
        var l = v.lead ? lead(v.lead) : cLeads(c.id).filter(function (y) { return y.status === 'nueva'; })[0];
        if (!l) { l = { id: uid('L'), client: c.id, name: c.name, town: c.town, service: x.service, source: c.source || 'phone', status: 'visita', date: today(), phone: c.phone }; db.leads.unshift(l); }
        if (l.status === 'nueva') l.status = 'visita';
        v.lead = l.id; delete l.isNew;
        log(c.id, 'Visita agendada: ' + fd(x.date) + ', ' + x.time + (x.reminder ? '. Confirmación enviada.' : ''));
      }
      save(); closeModal(); agDay = x.date; agMonth = monthOf(x.date); refresh(); toast(isNew ? 'Visita agendada ✓' + (x.reminder ? ' Le mandamos la confirmación al cliente.' : '') : 'Visita actualizada ✓');
    });
    var dn = $('.pn-modal-body [data-done]'); if (dn) dn.addEventListener('click', function () {
      v.done = true; save(); closeModal(); refresh();
      ask('✓ Visita hecha', '¿Armamos la cotización ahora, con todo fresco?', '📝 Cotizar ahora', function () { quoteEditor(null, { client: v.client, lead: v.lead }); });
    });
    var dl = $('.pn-modal-body [data-del]'); if (dl) dl.addEventListener('click', function (e) { e.preventDefault(); ask('¿Borrar la visita?', esc(v.name) + ', ' + fd(v.date) + ' a las ' + v.time + '.', 'Sí, borrar', function () { db.visits.splice(db.visits.indexOf(v), 1); save(); refresh(); toast('Visita borrada.'); }, true); });
  }

  // ================= COBROS =================
  var iFilt = 'abiertas';
  R.cobros = function () {
    var T = today(), m30 = addDays(T, -30);
    var open = db.invoices.filter(function (i) { return iStatus(i) !== 'pagada'; });
    var venc = open.filter(function (i) { return iStatus(i) === 'vencida'; });
    var cobrado = sum(db.invoices, function (i) { return sum((i.payments || []).filter(function (p) { return p.d >= m30; }), function (p) { return num(p.amt); }); });
    var list = db.invoices.filter(function (i) { var s = iStatus(i); return iFilt === 'todas' || (iFilt === 'abiertas' ? s !== 'pagada' : s === iFilt); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (iFilt === 'abiertas') list.sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    if (iFilt === 'pagada' || iFilt === 'todas') list = list.slice(0, 40);
    var F = [['abiertas', 'Por cobrar'], ['vencida', 'Vencidas'], ['pagada', 'Pagadas'], ['todas', 'Todas']];
    $('#t-cobros').innerHTML = '<div class="pn-head"><div><h1 class="pn-h1">Cobros</h1><p class="pn-sub">Facturas, anticipos y pagos. Que no se le quede ningún dólar sin cobrar.</p></div><button type="button" class="pbtn big" data-act="newinv">＋ Nueva factura</button></div>' +
      '<div class="pn-fstats"><div><b>' + money(sum(open, function (i) { return iTotal(i) - iPaid(i); })) + '</b><span>por cobrar</span></div><div class="' + (venc.length ? 'warn' : '') + '"><b>' + money(sum(venc, function (i) { return iTotal(i) - iPaid(i); })) + '</b><span>vencido</span></div><div class="ok"><b>' + money(cobrado) + '</b><span>cobrado en 30 días</span></div></div>' +
      '<div class="pn-filters">' + F.map(function (x) { var n = db.invoices.filter(function (i) { var s = iStatus(i); return x[0] === 'todas' || (x[0] === 'abiertas' ? s !== 'pagada' : s === x[0]); }).length; return '<button type="button" class="chip" data-f="' + x[0] + '" aria-pressed="' + (iFilt === x[0]) + '">' + x[1] + ' <small>' + n + '</small></button>'; }).join('') + '</div>' +
      (list.length ? '<ul class="pn-rows big">' + list.map(function (i) {
        var c = C(i.client) || { name: '—' }, s = iStatus(i), bal = iTotal(i) - iPaid(i);
        return '<li><a href="#" data-act="inv" data-id="' + i.id + '"><span><b>' + esc(c.name) + '</b><small>#' + i.num + ' · ' + esc(i.items[0] ? i.items[0].es : '') + ' · ' + (s === 'pagada' ? 'pagada' : s === 'vencida' ? 'venció ' + rel(i.due) : 'vence ' + fd(i.due)) + '</small></span><span class="pn-amt">' + money(s === 'pagada' ? iTotal(i) : bal) + chip(IST[s]) + '</span></a></li>';
      }).join('') + '</ul>' : '<p class="pn-empty">' + (iFilt === 'abiertas' ? '¡No le deben nada! 🎉' : 'No hay facturas aquí.') + '</p>') +
      '<div class="pn-card" style="margin-top:22px"><h3>💳 Cobro con tarjeta</h3><p class="pn-note" style="margin:0">Cada factura lleva un link para pagar con tarjeta desde el celular. En la versión real se conecta con Square o Stripe: no tienen mensualidad, cobran cerca de 2,9% + 30 centavos por pago con tarjeta. Zelle, cheque y efectivo no tienen costo.</p></div>';
    $$('#t-cobros [data-f]').forEach(function (b) { b.addEventListener('click', function () { iFilt = b.dataset.f; R.cobros(); }); });
  };
  function makeInv(j, kind, amt, desc, dueDays) {
    var lbl = { anticipo: ['Anticipo', 'Deposit'], saldo: ['Saldo final', 'Final balance'], total: ['Trabajo completo', 'Full project'], otro: ['Cobro', 'Charge'] }[kind] || ['Cobro', 'Charge'];
    var i = { id: uid('I'), num: S.nextI++, client: j ? j.client : null, job: j ? j.id : null, date: today(), due: addDays(today(), dueDays || S.due), kind: kind, sent: null,
      items: [{ es: desc || lbl[0] + (j ? ' · ' + SVC(j.service) : ''), en: desc && kind === 'otro' ? desc : lbl[1] + (j ? ' · ' + SVCen(j.service) : ''), amount: Math.round(amt) }], payments: [] };
    db.invoices.push(i); save(); return i;
  }
  function invForm(cid, jid) {
    var w = { client: cid || '', job: jid || '', kind: 'saldo' };
    function jobsOf(c) { return db.jobs.filter(function (j) { return j.client === c; }); }
    function suggest() { var j = byId(db.jobs, w.job); if (!j) return ''; var rest = (j.total || 0) - jInvoiced(j); if (w.kind === 'anticipo') { var q = byId(db.quotes, j.quote); return Math.round((j.total || 0) * ((q && q.deposit) || S.deposit) / 100); } return w.kind === 'total' ? j.total : Math.max(0, rest); }
    function draw() {
      var js = w.client ? jobsOf(w.client) : [];
      if (w.job && !byId(js, w.job)) w.job = ''; if (!w.job && js.length) w.job = js.filter(function (j) { return (j.total || 0) - jInvoiced(j) > 0; }).concat(js)[0].id;
      if (!js.length) w.kind = 'otro';
      modal('<h2>Nueva factura</h2><form class="fm">' + fld('Cliente', sel('client', clientOpts(true), w.client)) +
        (js.length ? fld('Trabajo', sel('job', js.map(function (j) { return [j.id, SVC(j.service) + ' · ' + money(j.total || 0) + ' (facturado ' + money(jInvoiced(j)) + ')']; }), w.job)) : '') +
        '<div class="fm-2">' + fld('Tipo', sel('kind', (js.length ? [['anticipo', 'Anticipo'], ['saldo', 'Saldo'], ['total', 'Trabajo completo']] : []).concat([['otro', 'Otro cobro']]), w.kind)) + fld('Monto (US$)', inp('amt', w.amt != null ? w.amt : suggest(), 'number', ' min="1" step="1" required')) + '</div>' +
        (w.kind === 'otro' ? fld('Descripción', inp('desc', w.desc || '', 'text', ' placeholder="Ej.: Pintura extra en el garaje" required')) : '') +
        fld('Vence en', sel('due', [[0, 'Al recibirla'], [7, '7 días'], [15, '15 días'], [30, '30 días']], S.due)) +
        '<div class="pn-acts wrap"><button type="submit" class="pbtn big">Crear factura</button></div></form>');
      var f = $('.pn-modal-body .fm');
      f.client.addEventListener('change', function () { w.client = this.value; w.job = ''; w.amt = null; draw(); });
      if (f.job) f.job.addEventListener('change', function () { w.job = this.value; w.amt = null; draw(); });
      f.kind.addEventListener('change', function () { w.kind = this.value; w.amt = null; w.desc = f.desc ? f.desc.value : ''; draw(); });
      f.amt.addEventListener('input', function () { w.amt = this.value; });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = formVals(f); if (!v.client) { toast('Elija el cliente.'); return; }
        var j = byId(db.jobs, v.job), amt = num(v.amt); if (amt <= 0) { toast('Ponga un monto.'); return; }
        var i = makeInv(j && v.kind !== 'otro' ? j : j || null, v.kind, amt, v.kind === 'otro' ? v.desc : null, +v.due);
        if (!j) i.client = v.client; save(); invView(i.id); refresh();
      });
    }
    draw();
  }
  function invView(id) {
    var i = byId(db.invoices, id); if (!i) return;
    var c = C(i.client) || { name: '—', lang: 'en' }, lg = 'en';
    function draw() {
      var s = iStatus(i), bal = iTotal(i) - iPaid(i);
      modal('<h2>Factura #' + i.num + '</h2><p class="pn-sub">' + chip(IST[s]) + ' ' + esc(c.name) + ' · ' + (s === 'pagada' ? 'pagada completa' : 'saldo ' + money(bal) + ' · vence ' + fd(i.due)) + '</p>' +
        ((i.payments || []).length ? '<h3 class="pn-h3">Pagos recibidos</h3><ul class="pn-rows">' + i.payments.map(function (p, k) { return '<li><div class="pn-row"><span><b>' + money(p.amt) + '</b><small>' + fd(p.d) + ' · ' + esc(p.method) + '</small></span><button type="button" class="pn-x" data-delpay="' + k + '" aria-label="Borrar pago">×</button></div></li>'; }).join('') + '</ul>' : '') +
        (s !== 'pagada' ? '<div class="pn-acts wrap" style="margin:12px 0"><button type="button" class="pbtn big wa" data-i="pay">💵 Registrar pago</button><button type="button" class="pbtn big" data-i="link">💳 Enviar link de pago</button>' + (i.sent ? '<button type="button" class="pbtn ghost big" data-i="remind">⏰ Recordar cobro</button>' : '') + '</div>' : '<p class="pn-paid">✓ Pagada. ¡Bien!</p>') +
        '<div class="pn-seg sm"><button type="button" data-lg="en" aria-selected="' + (lg === 'en') + '">Lo que ve el cliente (inglés)</button><button type="button" data-lg="es" aria-selected="' + (lg === 'es') + '">En español</button></div>' + invDoc(i, lg) +
        '<div class="pn-acts wrap"><button type="button" class="pbtn ghost big" data-i="print">🖨️ Imprimir / PDF</button></div>' +
        '<p class="pn-fine-links">' + (i.client ? '<a href="#" data-i="client">Ver ficha del cliente</a> · ' : '') + '<a href="#" data-i="del" class="danger">Borrar factura</a></p>', 'wide');
      $$('.pn-modal-body [data-lg]').forEach(function (b) { b.addEventListener('click', function () { lg = b.dataset.lg; draw(); }); });
      $$('.pn-modal-body [data-delpay]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.dataset.delpay; ask('¿Borrar este pago?', money(i.payments[k].amt) + ' del ' + fd(i.payments[k].d) + '.', 'Sí, borrar', function () { i.payments.splice(k, 1); save(); refresh(); invView(i.id); }, true); }); });
      $$('.pn-modal-body [data-i]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.preventDefault(); var a = b.dataset.i;
          if (a === 'pay') payForm(i, draw);
          else if (a === 'link') payLink(i, draw);
          else if (a === 'remind') payRemind(i, draw);
          else if (a === 'print') printDoc(invDoc(i, lg));
          else if (a === 'client') { closeModal(); go('ficha', i.client); }
          else if (a === 'del') ask('¿Borrar la factura #' + i.num + '?', 'Se borran también sus pagos registrados.', 'Sí, borrar', function () { db.invoices.splice(db.invoices.indexOf(i), 1); save(); refresh(); toast('Factura borrada.'); }, true);
        });
      });
    }
    draw();
  }
  function payForm(i, back) {
    var bal = iTotal(i) - iPaid(i);
    modal('<h2>💵 Registrar pago</h2><p class="pn-sub">Factura #' + i.num + ' · saldo ' + money(bal) + '</p><form class="fm">' +
      '<div class="fm-2">' + fld('Monto (US$)', inp('amt', bal, 'number', ' min="1" step="0.01" required')) + fld('Fecha', inp('d', today(), 'date')) + '</div>' + fld('¿Cómo pagó?', sel('method', METHODS, 'Zelle')) +
      '<label class="fm-check"><input type="checkbox" name="thanks" checked> Mandarle el recibo y las gracias al cliente</label>' +
      '<div class="pn-acts wrap"><button type="submit" class="pbtn big wa">Guardar pago</button></div></form>', '', back);
    $('.pn-modal-body .fm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = formVals(this), amt = num(v.amt); if (amt <= 0) return;
      i.payments = i.payments || []; i.payments.push({ d: v.d, amt: amt, method: v.method });
      log(i.client, 'Pago recibido: ' + money(amt) + ' (' + v.method + '), factura #' + i.num + (v.thanks ? '. Recibo enviado.' : ''));
      save(); refresh(); closeModal(); toast(iStatus(i) === 'pagada' ? '¡Factura pagada completa! 🎉' : 'Pago guardado ✓ Falta ' + money(iTotal(i) - iPaid(i)) + '.');
    });
  }
  function payLink(i, back) {
    var c = C(i.client) || { name: 'cliente' }, n = first(c.name), bal = iTotal(i) - iPaid(i), es = c.lang === 'es';
    modal('<h2>💳 Link de pago</h2>' + sms('Mensaje que recibe ' + esc(n) + (es ? '' : ' (inglés)'),
      es ? 'Hola ' + n + ', aquí está su factura #' + i.num + ' por ' + money(bal) + '. Puede pagar con tarjeta aquí: pay.andesridgepainting.com/i/' + i.num + ' ¡Gracias!' : 'Hi ' + n + ', here is your invoice #' + i.num + ' for ' + money(bal) + '. You can pay securely by card here: pay.andesridgepainting.com/i/' + i.num + ' Thank you!',
      es ? null : 'Hola ' + n + ', aquí está su factura #' + i.num + ' por ' + money(bal) + '. Puede pagar con tarjeta en este link seguro. ¡Gracias!') +
      '<p class="pn-note">Demo: el link es simulado. Para probar, después de enviarlo puede simular que el cliente pagó.</p>' + sendChooser(c), '', back);
    wireSend(function (ch) {
      i.sent = i.sent || today(); log(i.client, 'Factura #' + i.num + ' enviada con link de pago por ' + CH[ch]); save(); refresh();
      modal('<h2>✓ Link enviado</h2><p class="pn-sub">Cuando ' + esc(n) + ' pague, le avisamos por WhatsApp y la factura se marca sola.</p><div class="pn-acts col"><button type="button" class="pbtn big wa" data-sim>Simular que el cliente pagó con tarjeta</button><button type="button" class="pbtn ghost big" data-close>Cerrar</button></div>', '', back);
      $('.pn-modal-body [data-sim]').addEventListener('click', function () { i.payments.push({ d: today(), amt: bal, method: 'Tarjeta (link de pago)' }); log(i.client, 'Pago con tarjeta recibido: ' + money(bal)); save(); refresh(); closeModal(); toast('💵 ¡' + n + ' pagó ' + money(bal) + ' con tarjeta!'); });
      $('.pn-modal-body [data-close]').addEventListener('click', closeModal);
    });
  }
  function payRemind(i, back) {
    var c = C(i.client) || { name: 'cliente' }, n = first(c.name), bal = iTotal(i) - iPaid(i), es = c.lang === 'es';
    modal('<h2>⏰ Recordar cobro</h2>' + sms('Mensaje amable que recibe ' + esc(n) + (es ? '' : ' (inglés)'),
      es ? 'Hola ' + n + ', le recuerdo con cariño la factura #' + i.num + ' por ' + money(bal) + '. Puede pagar aquí: pay.andesridgepainting.com/i/' + i.num + ' ¡Muchas gracias!' : 'Hi ' + n + ', just a friendly reminder about invoice #' + i.num + ' for ' + money(bal) + '. You can pay here: pay.andesridgepainting.com/i/' + i.num + ' Thanks so much!',
      es ? null : 'Hola ' + n + ', un recordatorio amable de la factura #' + i.num + ' por ' + money(bal) + '. Puede pagar en este link. ¡Muchas gracias!') + sendChooser(c), '', back);
    wireSend(function (ch) { log(i.client, 'Recordatorio de cobro (factura #' + i.num + ') enviado por ' + CH[ch]); save(); closeModal(); toast('Demo: recordatorio enviado ✓'); });
  }

  // ================= RESEÑAS =================
  R.resenas = function () {
    var rec = db.jobs.filter(function (j) { return j.status === 'recibida'; }).sort(function (a, b) { return (a.finished || '') < (b.finished || '') ? 1 : -1; });
    var s0 = 4.9 * 120, cnt = 120; rec.forEach(function (j) { if (j.isNew) { s0 += j.stars; cnt++; } });
    var curJ = db.jobs.filter(function (j) { return j.status === 'en curso'; });
    var ped = db.jobs.filter(function (j) { return j.status === 'pedido'; });
    var A = S.auto;
    $('#t-resenas').innerHTML = '<h1 class="pn-h1">Reseñas</h1><p class="pn-sub">Más estrellas en Google = más llamadas. El sistema las pide solo cuando usted marca un trabajo como terminado.</p>' +
      '<div class="pn-rhead"><div><b class="pn-big">' + (s0 / cnt).toFixed(1).replace('.', ',') + '</b>' + stars(5) + '<small>' + cnt + ' reseñas en Google <span class="tag-ex">Ejemplo</span></small></div>' +
      '<div class="pn-card pn-auto"><h3>🤖 Pedido automático de reseñas</h3><ul>' +
        '<li><button type="button" class="tg' + (A.review ? ' on' : '') + '" data-tg="review" aria-label="Pedir reseña automáticamente" aria-pressed="' + A.review + '"></button><span>Pedir reseña <b>2 horas</b> después de marcar el trabajo como terminado</span></li>' +
        '<li><span class="tg on"></span><span>Recordatorio si no responde, a los <b>3 días</b>. Máximo <b>2 mensajes</b> por cliente.</span></li>' +
        '<li><span class="tg on"></span><span>Avisarme por WhatsApp si llega una reseña de 3 estrellas o menos</span></li></ul></div></div>' +
      '<h2 class="pn-h2">Trabajos en curso</h2>' +
      (curJ.length ? '<ul class="pn-list">' + curJ.map(function (j) { return '<li class="pn-todo"><span class="pn-ic">🖌️</span><div><b>' + esc(j.name) + '</b> · ' + SVC(j.service) + '<small>' + esc(j.town || '') + '</small></div><div class="pn-acts"><a href="#" class="pbtn" data-act="finish" data-id="' + j.id + '">✓ Marcar terminado</a></div></li>'; }).join('') + '</ul>' : '<p class="pn-empty">No hay trabajos en curso.</p>') +
      (ped.length ? '<h2 class="pn-h2">Pedidos enviados</h2><ul class="pn-list">' + ped.map(function (j) {
        var d = diff(j.sent, today());
        return '<li class="pn-todo"><span class="pn-ic sent">📨</span><div><b>' + esc(j.name) + '</b> · ' + SVC(j.service) + '<div class="pn-steps"><span class="ok">Terminado</span><span class="ok">Pedido enviado ' + rel(j.sent) + '</span><span class="' + (j.opened ? 'ok' : '') + '">' + (j.opened ? 'Lo abrió' : 'Sin abrir') + '</span><span>' + (d >= 3 ? 'Recordatorio enviado' : 'Recordatorio en ' + (3 - d) + (3 - d === 1 ? ' día' : ' días')) + '</span></div></div>' +
          '<div class="pn-acts"><a class="pbtn ghost" target="_blank" rel="noopener" href="' + revLink(j) + '">Ver como cliente ↗</a></div></li>';
      }).join('') + '</ul>' : '') +
      '<h2 class="pn-h2">Reseñas recibidas</h2><ul class="pn-revs">' + rec.map(revItem).join('') + '</ul>';
    $$('#t-resenas [data-tg]').forEach(function (b) { b.addEventListener('click', function () { S.auto[b.dataset.tg] = !S.auto[b.dataset.tg]; save(); R.resenas(); toast(S.auto[b.dataset.tg] ? 'Pedido automático activado' : 'Pedido automático apagado'); }); });
  };
  function revItem(j) {
    var tr = j.textEs ? '<details class="pn-tr"><summary>Ver traducción al español</summary><p>' + esc(j.textEs) + '</p></details>' : (j.lang === 'en' ? '<p class="pn-note">Traducción automática disponible en la versión real.</p>' : '');
    return '<li class="pn-rev"><div class="pn-rev-hd"><b>' + esc(j.name) + (j.isNew ? ' <em class="pn-new">nueva</em>' : '') + '</b>' + stars(j.stars) + '</div><small>' + SVC(j.service) + ' · ' + esc(j.town || '') + (j.private ? ' · 🔒 enviada solo a usted' : ' · Google') + '</small>' +
      '<p class="pn-rtxt">“' + esc(j.text) + '”</p>' + tr +
      (j.reply ? '<div class="pn-reply"><span>Su respuesta</span><p>' + esc(j.reply) + '</p></div>' : '<div class="pn-acts"><a href="#" class="pbtn" data-act="suggest" data-id="' + j.id + '">✨ Sugerir respuesta</a></div>') + '</li>';
  }
  function suggest(j) {
    var n = first(j.name), en, es, o = S.owner;
    if (j.stars >= 5) { en = 'Thank you so much, ' + n + '! It was a pleasure working on your home. We really appreciate you recommending us. — ' + o; es = '¡Muchas gracias, ' + n + '! Fue un gusto trabajar en su casa. Le agradecemos mucho que nos recomiende. — ' + o; }
    else if (j.stars === 4) { en = 'Thank you, ' + n + '! We’re glad you’re happy with the result, and thanks for your patience. We appreciate your trust. — ' + o; es = '¡Gracias, ' + n + '! Nos alegra que le haya gustado el resultado, y gracias por su paciencia. Valoramos su confianza. — ' + o; }
    else { en = 'Thank you for your honest feedback, ' + n + '. We’re sorry it wasn’t perfect. I’d like to call you personally to make it right. — ' + o; es = 'Gracias por su comentario sincero, ' + n + '. Sentimos que no haya sido perfecto. Me gustaría llamarlo personalmente para arreglarlo. — ' + o; }
    modal('<h2>✨ Respuesta sugerida</h2><p class="pn-sub">La IA la escribe en inglés para su cliente. Abajo ve lo que dice en español.</p>' + sms('Se publicará en Google (inglés)', en, es) +
      '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-pub>Publicar respuesta</button><button type="button" class="pbtn ghost big" data-close>Cancelar</button></div>');
    $('.pn-modal-body [data-pub]').addEventListener('click', function () { j.reply = en; save(); closeModal(); refresh(); toast('Demo: respuesta publicada ✓'); });
    $('.pn-modal-body [data-close]').addEventListener('click', closeModal);
  }

  // ================= INFORME =================
  R.informe = function () {
    var T = today(), a = addDays(T, -29), b = addDays(T, -59);
    function inR(d, from, to) { return d && d >= from && d <= to; }
    function stats(from, to) {
      var leads = db.leads.filter(function (l) { return inR(l.date, from, to); });
      var won = db.leads.filter(function (l) { var q = l.quote && byId(db.quotes, l.quote); var d = q && q.decided || l.date; return l.status === 'ganada' && inR(d, from, to); });
      var sent = db.quotes.filter(function (q) { return q.status !== 'borrador' && inR(q.sent || q.date, from, to); });
      var paid = sum(db.invoices, function (i) { return sum((i.payments || []).filter(function (p) { return inR(p.d, from, to); }), function (p) { return num(p.amt); }); });
      var revs = db.jobs.filter(function (j) { return j.status === 'recibida' && inR(j.finished, from, to); }).length;
      return { leads: leads.length, won: won.length, wonAmt: sum(won, function (l) { return l.amount || 0; }), sent: sent.length, paid: paid, revs: revs, srcs: leads };
    }
    var s = stats(a, T), p = stats(b, addDays(a, -1));
    function vs(x, y, money_) { if (!y) return x ? 'nuevo este mes' : 'igual que el mes pasado'; var d = Math.round((x - y) / y * 100); return (d > 0 ? '+' : '') + d + '% vs. mes anterior'; }
    var weeks = []; for (var w = 7; w >= 0; w--) { var to = addDays(T, -w * 7), fr = addDays(to, -6); weeks.push([w === 0 ? 'Esta' : fd(fr), db.leads.filter(function (l) { return inR(l.date, fr, to); }).length]); }
    var src = {}; s.srcs.forEach(function (l) { var k = SRC[l.source === 'form' ? 'web' : l.source] || 'Sitio web'; src[k] = (src[k] || 0) + 1; });
    var srcA = Object.keys(src).map(function (k) { return [k, src[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var months = []; for (var m = 2; m >= 0; m--) { var to2 = addDays(T, -m * 30), fr2 = addDays(to2, -29); months.push([m === 0 ? 'Últimos 30 días' : 'Hace ' + (m * 30) + '–' + (m * 30 + 29) + ' días', stats(fr2, to2).paid]); }
    var old = db.clients.filter(function (c) { return stage(c.id) === 'terminado' && cLeads(c.id).every(function (l) { return diff(l.date, T) > 30; }); });
    var close = s.sent ? Math.round(s.won / s.sent * 100) : 0;
    $('#t-informe').innerHTML = '<h1 class="pn-h1">Informe del mes</h1>' +
      '<p class="pn-sub">Últimos 30 días, calculado con sus datos reales del panel. También le llega por WhatsApp el día 1 de cada mes.</p>' +
      '<div class="pn-report">' +
        rep(s.leads, 'contactos nuevos', vs(s.leads, p.leads)) + rep(s.sent, 'cotizaciones enviadas', close + '% se cerró') + rep(s.won, 'trabajos ganados', money(s.wonAmt) + ' en total') +
        rep(money(s.paid), 'cobrado', vs(s.paid, p.paid)) + rep(s.revs, 'reseñas nuevas', 'en Google') + rep('11 h', 'de trabajo ahorradas', 'estimado: mensajes, agenda y seguimiento', 1) +
      '</div>' +
      '<div class="pn-duo">' +
        '<figure class="pn-card pn-chart"><figcaption><h3>Contactos por semana</h3><p class="pn-note">Últimas 8 semanas</p></figcaption>' + bars(weeks, 'contactos') + tbl(weeks) + '</figure>' +
        '<figure class="pn-card pn-chart"><figcaption><h3>De dónde llegan sus clientes</h3><p class="pn-note">Últimos 30 días</p></figcaption>' + (srcA.length ? hbars(srcA) : '<p class="pn-note">Sin contactos todavía.</p>') + '</figure>' +
      '</div>' +
      '<figure class="pn-card pn-chart" style="margin-top:14px"><figcaption><h3>Plata cobrada</h3><p class="pn-note">Por períodos de 30 días</p></figcaption>' + hbars(months, money) + '</figure>' +
      '<div class="pn-ai" style="margin-top:16px"><span class="pn-ai-k">✨ Consejo de la IA para el próximo mes</span><p>' + (srcA[0] ? 'Su mejor canal fue <b>' + srcA[0][0] + '</b>. ' : '') + 'En invierno baja el trabajo exterior: le propongo escribirle a sus <b>' + old.length + ' clientes antiguos</b> ofreciendo pintura interior o gabinetes con fecha en febrero.</p></div>' +
      '<div class="pn-acts wrap"><a href="#" class="pbtn big" data-act="reactivate">📣 Escribirle a mis ' + old.length + ' clientes antiguos</a><a href="#" class="pbtn wa big" data-act="sendrep">📲 Enviarme este informe por WhatsApp</a></div>';
    wireTips();
  };
  function rep(n, l, s, ex) { return '<div class="pn-rep"><b>' + n + '</b><span>' + l + '</span><small>' + s + '</small>' + (ex ? '<span class="tag-ex">Ejemplo</span>' : '') + '</div>'; }
  function bars(data, unit) {
    var W = 320, H = 170, pad = 22, max = Math.max.apply(null, data.map(function (d) { return d[1]; }).concat([1])) * 1.15, bw = (W - 10) / data.length;
    var g = '<line x1="0" y1="' + (H - pad) + '" x2="' + W + '" y2="' + (H - pad) + '" class="ax"/>';
    data.forEach(function (d, i) {
      var h = Math.max(2, (H - pad - 14) * d[1] / max), x = 5 + i * bw + 5, y = H - pad - h, w = bw - 10, last = i === data.length - 1;
      g += '<g class="bar' + (last ? ' cur' : '') + '" data-tip="' + d[0] + ': ' + d[1] + ' ' + unit + '"><rect class="hit" x="' + (x - 4) + '" y="0" width="' + (w + 8) + '" height="' + (H - pad) + '"/>' +
        '<path d="M' + x + ',' + (H - pad) + 'V' + (y + 4) + 'q0,-4 4,-4h' + (w - 8) + 'q4,0 4,4V' + (H - pad) + 'z"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y - 5) + '" class="lbl">' + d[1] + '</text>' +
        '<text x="' + (x + w / 2) + '" y="' + (H - 6) + '" class="tick">' + d[0] + '</text></g>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Contactos por semana">' + g + '</svg>';
  }
  function hbars(data, fmt) {
    var max = Math.max.apply(null, data.map(function (d) { return d[1]; }).concat([1]));
    return '<ul class="hb' + (fmt ? ' money' : '') + '">' + data.map(function (d) { var v = fmt ? fmt(d[1]) : d[1]; return '<li data-tip="' + d[0] + ': ' + v + '"><span>' + d[0] + '</span><i><b style="width:' + (d[1] / max * 100) + '%"></b></i><em>' + v + '</em></li>'; }).join('') + '</ul>';
  }
  function tbl(rows) { return '<details class="pn-tbl"><summary>Ver como tabla</summary><table>' + rows.map(function (r) { return '<tr><td>Semana ' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table></details>'; }
  function wireTips() {
    var tip = $('.pn-tip');
    $$('#t-informe [data-tip]').forEach(function (n) {
      n.addEventListener('pointerenter', function () { tip.textContent = n.dataset.tip; tip.hidden = false; n.classList.add('hov'); });
      n.addEventListener('pointermove', function (e) { tip.style.left = e.clientX + 'px'; tip.style.top = (e.clientY - 12) + 'px'; });
      n.addEventListener('pointerleave', function () { tip.hidden = true; n.classList.remove('hov'); });
    });
  }
  function reactivate() {
    var old = db.clients.filter(function (c) { return stage(c.id) === 'terminado' && cLeads(c.id).every(function (l) { return diff(l.date, today()) > 30; }); });
    modal('<h2>📣 Clientes antiguos</h2><p class="pn-sub">Un mensaje personal a cada uno (no masivo): en inglés o español según el cliente. Ya confiaron en usted una vez.</p>' +
      sms('Ejemplo de mensaje (inglés)', 'Hi Laura, this is ' + S.owner + ' from Andes Ridge. Hope you’re still enjoying your home! We have a few openings in February for interior painting or cabinets. Want me to come by for a free quote?', 'Hola Laura, soy ' + S.owner + ' de Andes Ridge. ¡Espero que siga disfrutando su casa! Tenemos algunos cupos en febrero para pintura interior o gabinetes. ¿Quiere que pase a cotizarle gratis?') +
      '<p class="pn-lbl">Se enviará a ' + old.length + ' clientes:</p><p class="pn-note">' + old.map(function (c) { return esc(c.name); }).join(', ') + '</p>' +
      '<div class="pn-acts wrap"><button type="button" class="pbtn big wa" data-go>Enviar por WhatsApp / texto</button></div>');
    $('.pn-modal-body [data-go]').addEventListener('click', function () { old.forEach(function (c) { log(c.id, 'Mensaje de reactivación enviado (cupos de febrero)'); }); save(); closeModal(); toast('Demo: ' + old.length + ' mensajes enviados ✓ Las respuestas le llegan como clientes nuevos.'); });
  }

  // ================= MÁS + AJUSTES =================
  R.mas = function () {
    var r = db.jobs.filter(function (j) { return j.status === 'recibida' && !j.reply; }).length;
    $('#t-mas').innerHTML = '<h1 class="pn-h1">Más</h1><div class="pn-tiles">' +
      tile('resenas', '⭐', 'Reseñas', r ? r + ' sin responder' : 'Pedir y responder') + tile('informe', '📈', 'Informe del mes', 'Sus números en 10 segundos') + tile('ajustes', '⚙️', 'Ajustes', 'Precios, horarios, mensajes') +
      '<a class="pn-tile" href="index.html" target="_blank" rel="noopener"><span>🌐</span><b>Ver mi sitio</b><small>Lo que ven sus clientes</small></a></div>';
  };
  function tile(t, ic, l, s) { return '<a href="#" class="pn-tile" data-act="go" data-id="' + t + '"><span>' + ic + '</span><b>' + l + '</b><small>' + s + '</small></a>'; }
  R.ajustes = function () {
    var A = S.auto;
    function tg(k, l) { return '<li><button type="button" class="tg' + (A[k] ? ' on' : '') + '" data-tg="' + k + '" aria-pressed="' + A[k] + '" aria-label="' + esc(l) + '"></button><span>' + l + '</span></li>'; }
    $('#t-ajustes').innerHTML = '<a href="#" class="pn-back m-only" data-act="go" data-id="mas">‹ Más</a><h1 class="pn-h1">Ajustes</h1><p class="pn-sub">Lo dejamos configurado por usted en la instalación. Aquí puede cambiar lo básico.</p>' +
      '<div class="pn-card"><h3>🏢 Su empresa</h3><form class="fm" id="f-co">' + '<div class="fm-2">' + fld('Su nombre', inp('owner', S.owner)) + fld('Empresa', inp('company', S.company)) + '</div><div class="fm-2">' + fld('Teléfono', inp('phone', S.phone, 'tel')) + fld('Correo', inp('email', S.email, 'email')) + '</div>' +
        '<div class="fm-2">' + fld('Anticipo por defecto', sel('deposit', [[0, 'Sin anticipo'], [20, '20%'], [25, '25%'], [30, '30%'], [40, '40%'], [50, '50%']], S.deposit)) + fld('Plazo de pago de facturas', sel('due', [[0, 'Al recibirla'], [7, '7 días'], [15, '15 días'], [30, '30 días']], S.due)) + '</div>' +
        fld('Meta de cobro mensual (US$)', inp('goal', S.goal || 20000, 'number')) +
        '<div class="pn-acts"><button type="submit" class="pbtn">Guardar</button></div></form></div>' +
      '<div class="pn-card"><h3>💲 Su lista de precios</h3><p class="pn-note" style="margin:0 0 10px">Con estos precios se arman las cotizaciones. El nombre en inglés es el que ve el cliente. <span class="tag-ex">Precios de ejemplo</span></p><div class="pn-cat">' +
        S.catalog.map(function (c, i) { return '<div class="pn-catrow" data-i="' + i + '"><input value="' + esc(c.es) + '" data-k="es" aria-label="Nombre en español"><input value="' + esc(c.en) + '" data-k="en" aria-label="Nombre en inglés" class="en"><select data-k="unit" aria-label="Unidad">' + Object.keys(UNIT).map(function (u) { return '<option value="' + u + '"' + (u === c.unit ? ' selected' : '') + '>' + UNIT[u][0] + '</option>'; }).join('') + '</select><label class="pr">$<input value="' + c.price + '" data-k="price" inputmode="decimal" aria-label="Precio"></label><button type="button" class="pn-x" data-delcat="' + i + '" aria-label="Borrar partida">×</button></div>'; }).join('') +
        '</div><div class="pn-acts" style="margin-top:10px"><button type="button" class="pbtn ghost" data-addcat>＋ Agregar partida</button></div></div>' +
      '<div class="pn-card"><h3>📅 Horarios para visitas</h3><form class="fm" id="f-hr">' + fld('Lunes a viernes', inp('week', S.hours.week)) + '<div class="fm-2">' + fld('Sábado', inp('sat', S.hours.sat)) + fld('Domingo', inp('sun', S.hours.sun)) + '</div><div class="pn-acts"><button type="submit" class="pbtn">Guardar</button></div></form></div>' +
      '<div class="pn-card pn-auto"><h3>🤖 Mensajes automáticos</h3><ul>' + tg('follow', 'Seguimiento de cotizaciones a los 3 y 7 días si el cliente no responde') + tg('remind', 'Recordatorio de visita al cliente el día antes') + tg('onway', 'Aviso “voy en camino” con un toque') + tg('review', 'Pedir reseña al terminar un trabajo') + tg('pay', 'Recordatorio amable de facturas vencidas') + '</ul></div>' +
      '<div class="pn-card"><h3>💾 Respaldo de datos</h3><p class="pn-note" style="margin:0 0 10px">En este demo los datos se guardan en este aparato. Puede descargar una copia y cargarla en otro computador o celular.</p><div class="pn-acts wrap"><button type="button" class="pbtn ghost" data-act="backup">⬇️ Descargar respaldo</button><label class="pbtn ghost">⬆️ Cargar respaldo<input type="file" accept="application/json,.json" data-restore hidden></label><button type="button" class="pbtn ghost" data-act="csv">📄 Clientes a Excel (CSV)</button></div></div>' +
      '<div class="pn-card"><h3>↺ Reiniciar demo</h3><p class="pn-note" style="margin:0 0 10px">Vuelve a los clientes de ejemplo. Útil antes de mostrarle el demo a un pintor.</p><button type="button" class="pbtn ghost danger" data-act="reset">Reiniciar datos del demo</button></div>';
    $('#f-co').addEventListener('submit', function (e) { e.preventDefault(); var v = formVals(this); ['owner', 'company', 'phone', 'email'].forEach(function (k) { S[k] = v[k]; }); S.deposit = +v.deposit; S.due = +v.due; S.goal = Math.round(num(v.goal)) || 20000; save(); toast('Datos guardados ✓'); });
    $('#f-hr').addEventListener('submit', function (e) { e.preventDefault(); var v = formVals(this); S.hours = { week: v.week, sat: v.sat, sun: v.sun }; save(); toast('Horarios guardados ✓'); });
    $$('#t-ajustes [data-tg]').forEach(function (b) { b.addEventListener('click', function () { A[b.dataset.tg] = !A[b.dataset.tg]; save(); b.classList.toggle('on', A[b.dataset.tg]); b.setAttribute('aria-pressed', A[b.dataset.tg]); toast(A[b.dataset.tg] ? 'Activado ✓' : 'Apagado'); }); });
    $$('.pn-catrow').forEach(function (r) {
      r.addEventListener('change', function (e) { var c = S.catalog[+r.dataset.i], k = e.target.dataset.k; if (!k) return; c[k] = k === 'price' ? num(e.target.value) : e.target.value.trim(); save(); toast('Precio guardado ✓'); });
    });
    $$('[data-delcat]').forEach(function (b) { b.addEventListener('click', function () { var c = S.catalog[+b.dataset.delcat]; ask('¿Borrar “' + esc(c.es) + '”?', 'Las cotizaciones ya hechas no cambian.', 'Sí, borrar', function () { S.catalog.splice(S.catalog.indexOf(c), 1); save(); R.ajustes(); }, true); }); });
    $('[data-addcat]').addEventListener('click', function () { S.catalog.push({ id: uid('c'), es: 'Partida nueva', en: 'New item', unit: 'global', price: 100 }); save(); R.ajustes(); var rows = $$('.pn-catrow'); var r = rows[rows.length - 1]; r.scrollIntoView({ block: 'center' }); r.querySelector('input').select(); });
    $('[data-restore]').addEventListener('change', function () {
      var file = this.files[0]; if (!file) return; var rd = new FileReader();
      rd.onload = function () { try { var d = JSON.parse(rd.result); if (!d || !d.clients || !d.leads) throw 0; ask('¿Cargar este respaldo?', 'Reemplaza todos los datos de este aparato por los del archivo (' + d.clients.length + ' clientes).', 'Sí, cargar', function () { db = sync(d); S = db.settings; save(); go('hoy'); toast('Respaldo cargado ✓'); }); } catch (e) { toast('Ese archivo no es un respaldo del panel.'); } };
      rd.readAsText(file);
    });
  };
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function csv() {
    var rows = [['Nombre', 'Teléfono', 'Correo', 'Dirección', 'Pueblo', 'Idioma', 'Etapa', 'Total trabajos', 'Pagado', 'Por cobrar', 'Cliente desde']];
    db.clients.forEach(function (c) { var inv = cInv(c.id); rows.push([c.name, c.phone, c.email, c.address, c.town, c.lang === 'es' ? 'Español' : 'Inglés', ST[stage(c.id)][0], sum(cJobs(c.id), function (j) { return j.total || 0; }), sum(inv, iPaid), sum(inv, function (i) { return iTotal(i) - iPaid(i); }), c.created]); });
    download('clientes-andes-ridge.csv', '﻿' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'text/csv');
  }

  // ================= botón ＋ =================
  function quick() {
    modal('<h2>¿Qué quiere hacer?</h2><div class="pn-tiles q">' +
      '<a href="#" class="pn-tile" data-act="newclient"><span>👤</span><b>Nuevo cliente</b></a><a href="#" class="pn-tile" data-act="newquote"><span>📝</span><b>Nueva cotización</b></a>' +
      '<a href="#" class="pn-tile" data-act="newvisit"><span>📅</span><b>Agendar visita</b></a><a href="#" class="pn-tile" data-act="newinv"><span>💵</span><b>Cobrar / factura</b></a></div>');
  }

  // ================= acciones globales =================
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var a = t.dataset.act, id = t.dataset.id;
    if ((a === 'call' || a === 'wa') && !t.getAttribute('href').match(/^#/)) { var cc = C(id); if (cc) { log(cc.id, a === 'call' ? 'Llamada' : 'WhatsApp abierto'); AR.save(db); } return; }
    e.preventDefault();
    var inModal = !!t.closest('.pn-modal');
    if (inModal && ['newclient', 'newquote', 'newvisit', 'newinv', 'go', 'ficha'].indexOf(a) > -1) closeModal();
    switch (a) {
      case 'go': if (id === 'trabajos' && t.closest('.pn-kpis')) tSeg = 'cot'; go(id); break;
      case 'ficha': go('ficha', id); break;
      case 'call': toast('Demo: aquí se llama a ' + (C(id) || {}).name + ' con un toque.'); break;
      case 'wa': toast('Demo: aquí se abre WhatsApp con ' + (C(id) || {}).name + '.'); break;
      case 'reply': replyModal(id); break;
      case 'newclient': clientForm(null); break;
      case 'editclient': clientForm(C(id)); break;
      case 'delclient': var c = C(id); ask('¿Borrar a ' + esc(c.name) + '?', 'Se borran su ficha, proyectos, cotizaciones, visitas, trabajos y facturas. No se puede deshacer.', 'Sí, borrar todo', function () {
          ['leads', 'quotes', 'visits', 'jobs', 'invoices'].forEach(function (k) { db[k] = db[k].filter(function (x) { return x.client !== id; }); });
          db.clients.splice(db.clients.indexOf(c), 1); save(); go('clientes'); toast('Cliente borrado.'); }, true); break;
      case 'newlead': leadForm(id); break;
      case 'lost': var l = lead(id); ask('¿Marcar como perdido?', SVC(l.service) + ' de ' + esc(l.name) + '.', 'Sí, perdido', function () { l.status = 'perdida'; var q = l.quote && byId(db.quotes, l.quote); if (q && q.status === 'enviada') { q.status = 'rechazada'; q.decided = today(); } save(); refresh(); toast('Marcado como perdido.'); }); break;
      case 'addcolor': colorForm(id); break;
      case 'buy': receipt(id, t.dataset.job || ''); break;
      case 'buyview': buyView(id, t.dataset.p); break;
      case 'delcolor': var cl = C(id), ci = +t.dataset.i, ck = cl.colors[ci]; ask('¿Borrar este color?', esc(ck.area + ': ' + ck.color), 'Sí, borrar', function () { cl.colors.splice(ci, 1); save(); R.ficha(id); toast('Color borrado.'); }, true); break;
      case 'delnote': var cn = C(id), nid = t.dataset.n; ask('¿Borrar esta nota?', 'No se puede deshacer.', 'Sí, borrar', function () { cn.notes = cn.notes.filter(function (n) { return n.id !== nid; }); save(); R.ficha(id); toast('Nota borrada.'); }, true); break;
      case 'newquote': quoteEditor(null, { client: id || '', lead: t.dataset.lead || null }); break;
      case 'quote': quoteView(id); break;
      case 'follow': followUp(byId(db.quotes, id)); break;
      case 'job': jobView(id); break;
      case 'jstart': startJob(byId(db.jobs, id)); break;
      case 'finish': finishJob(byId(db.jobs, id)); break;
      case 'newvisit': visitForm(null, { client: id || '', lead: t.dataset.lead || null, day: t.dataset.day }); break;
      case 'visit': visitForm(byId(db.visits, id)); break;
      case 'onway': var v = byId(db.visits, id), n = first(v.name), ce = C(v.client) || {}, es = ce.lang === 'es';
        modal('<h2>🚐 Voy en camino</h2>' + sms('Mensaje automático al cliente' + (es ? '' : ' (inglés)'), es ? 'Hola ' + n + ', soy ' + S.owner + ' de Andes Ridge. Voy en camino y llego en unos 20 minutos. ¡Nos vemos!' : 'Hi ' + n + ', this is ' + S.owner + ' from Andes Ridge Painting. I’m on my way and should arrive in about 20 minutes. See you soon!', es ? null : 'Hola ' + n + ', soy ' + S.owner + ' de Andes Ridge Painting. Voy en camino y llego en unos 20 minutos. ¡Nos vemos!') + '<div class="pn-acts wrap"><button type="button" class="pbtn big" data-ok>Enviar</button></div>');
        $('.pn-modal-body [data-ok]').addEventListener('click', function () { log(v.client, 'Aviso “voy en camino” enviado'); save(); closeModal(); toast('Demo: aviso enviado ✓'); }); break;
      case 'newinv': invForm(id || '', t.dataset.job || ''); break;
      case 'inv': invView(id); break;
      case 'plweek': plWeek(id); break;
      case 'plsim': plSim(); break;
      case 'payremind': payRemind(byId(db.invoices, id)); break;
      case 'suggest': suggest(byId(db.jobs, id)); break;
      case 'sendrep': toast('Demo: informe enviado a su WhatsApp ✓'); break;
      case 'reactivate': reactivate(); break;
      case 'backup': download('respaldo-panel-andes-ridge-' + today() + '.json', JSON.stringify(db), 'application/json'); toast('Respaldo descargado ✓'); break;
      case 'csv': csv(); toast('Lista de clientes descargada ✓'); break;
      case 'reset': ask('¿Reiniciar el demo?', 'Se borra todo lo que creó y vuelven los clientes de ejemplo.', 'Sí, reiniciar', function () { AR.reset(); db = loadDB(); S = db.settings; agMonth = 0; agDay = null; tSeg = 'cot'; cFilt = 'todos'; cQuery = ''; badges(); go('hoy'); toast('Datos del demo reiniciados.'); }, true); break;
      case 'quick': quick(); break;
    }
  });

  // cuando el demo del sitio agrega un cliente en otra pestaña, se ve al volver
  function reloadFromStorage() { if (!$('.pn-modal').hidden) return; db = loadDB(); S = db.settings; badges(); refresh(); }
  window.addEventListener('storage', function (e) { if (e.key === AR.KEY) reloadFromStorage(); });
  window.addEventListener('focus', reloadFromStorage);

  badges();
  var h = (location.hash || '#hoy').slice(1).split('/');
  go(R[h[0]] ? h[0] : 'hoy', h[1]);
})();
