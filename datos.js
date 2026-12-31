/* Datos del cliente: preguntas en dos idiomas, borrador en el teléfono y subida de fotos y videos por partes. */
(function () {
  'use strict';
  var API = window.DATOS_API || 'https://pedrosalinas.cl/recibir-datos/recibir.php';
  var WA = 'https://wa.me/19802759399', KEY = 'datos-sitio-v1', MB = 1048576;
  var EXT = 'jpg jpeg png webp gif heic heif avif tif tiff svg pdf ai eps psd zip mp4 mov m4v webm avi 3gp mkv'.split(' ');
  var MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp', 'application/pdf': 'pdf' };

  /* ---------- textos: [español, inglés] ---------- */
  var T = {
    next: ['Siguiente', 'Next'], back: ['Atrás', 'Back'], send: ['Enviar mis datos', 'Send my information'],
    of: ['Paso {a} de {b}', 'Step {a} of {b}'], other: ['Otro', 'Other'], unit: ['Medida', 'Unit'], perF: ['Por pie² (ft²)', 'Per ft²'], perM: ['Por metro² (m²)', 'Per m²'], eg: ['Ej.: ', 'E.g. '],
    photos: ['Elegir fotos', 'Choose photos'], videos: ['Elegir videos', 'Choose videos'], file: ['Elegir archivo', 'Choose file'],
    before: ['Antes', 'Before'], after: ['Después', 'After'], house: ['Trabajo {n}', 'Job {n}'], addHouse: ['Agregar otro trabajo', 'Add another job'],
    wait: ['En espera', 'Waiting'], ok: ['Listo', 'Done'], failed: ['No subió', 'Failed'], remove: ['Quitar {n}', 'Remove {n}'],
    uploading: ['Subiendo archivos: {a} de {b} listos. No cierre esta página.', 'Uploading files: {a} of {b} done. Keep this page open.'],
    someFailed: ['Archivos que no subieron: {n}.', 'Files that did not upload: {n}.'], retry: ['Intentar de nuevo', 'Try again'],
    without: ['Enviar sin esos archivos', 'Send without those files'],
    need: ['Falta este dato para continuar.', 'We need this to continue.'], badMail: ['Revise el correo. Ejemplo: nombre@gmail.com', 'Check the email. Example: name@gmail.com'],
    badTel: ['Escriba el teléfono con código de área.', 'Enter the phone number with area code.'],
    offline: ['Ahora mismo no podemos recibir sus archivos. Puede seguir contestando: sus respuestas quedan guardadas en este aparato.', 'We can\'t receive your files right now. You can keep answering: your answers are saved on this device.'],
    lost: ['Al cerrar la página quedaron archivos sin subir: {n}. Elíjalos de nuevo.', 'Files left to upload when the page closed: {n}. Please choose them again.'],
    type: ['Este tipo de archivo no se puede subir: {n}', 'This type of file can\'t be uploaded: {n}'],
    big: ['Pesa más de 500 MB: {n}. Mándelo por WhatsApp o recórtelo.', 'Larger than 500 MB: {n}. Trim it or send it on WhatsApp.'],
    empty: ['No se pudo leer: {n}. Elíjalo de nuevo.', 'Could not read: {n}. Please choose it again.'],
    full: ['Llegó al máximo de archivos. Si falta algo, mándelo por WhatsApp.', 'You reached the file limit. If anything is missing, send it on WhatsApp.'],
    revT: ['Revise y envíe', 'Review and send'], revL: ['Si algo quedó en blanco, no importa. Lo vemos juntos.', 'It\'s fine if something is blank. We\'ll go over it together.'],
    edit: ['Cambiar', 'Edit'], blank: ['Todavía en blanco', 'Still blank'], nAns: ['{n} respuestas', '{n} answers'], nFiles: ['{n} archivos', '{n} files'],
    addCol: ['Agregar otro color', 'Add another color'], colN: ['Color {n}', 'Color {n}'], hue: ['Tono e intensidad', 'Hue and intensity'], light: ['Luminosidad', 'Lightness'], hex: ['Código del color', 'Color code'],
    more: ['¿Algo más que debamos saber?', 'Anything else we should know?'],
    moreEx: ['Quiero que el sitio esté listo antes de la primavera.', 'I\'d like the website ready before spring.'],
    agree: ['Las fotos, videos y reseñas son de mi trabajo, y Pedro Salinas puede usarlos para hacer mi sitio web.', 'The photos, videos and reviews are from my own work, and Pedro Salinas can use them to build my website.'],
    needAgree: ['Marque esta casilla para poder enviar.', 'Check this box so you can send.'],
    priv: ['Sus datos llegan solo a Pedro y se usan para armar su sitio.', 'Your information goes only to Pedro and is used to build your website.'],
    sending: ['Enviando…', 'Sending…'], sendErr: ['No se pudo enviar. Sus respuestas siguen guardadas aquí. Revise su internet e intente de nuevo.', 'It could not be sent. Your answers are still saved here. Check your internet and try again.'],
    byWa: ['Avisar por WhatsApp', 'Message us on WhatsApp'], waMsg: ['Hola Pedro, estoy llenando los datos de mi sitio y necesito ayuda.', 'Hi Pedro, I\'m filling out the information for my website and need help.'],
    doneT: ['Listo. Ya tenemos sus datos.', 'Done. We have your information.'],
    doneP: ['Pedro los revisa y le escribe para mostrarle los primeros avances. Si se acuerda de algo más, mándelo por WhatsApp.', 'Pedro will review everything and contact you to show you the first version. If you remember something else, send it on WhatsApp.'],
    doneMsg: ['Hola Pedro, ya envié los datos para mi sitio.', 'Hi Pedro, I just sent the information for my website.'], lang: ['Idioma', 'Language'], steps: ['Pasos', 'Steps']
  };
  var SERV = [['int', 'Pintura interior', 'Interior painting'], ['ext', 'Pintura exterior', 'Exterior painting'], ['cab', 'Gabinetes de cocina', 'Kitchen cabinets'], ['deck', 'Decks y terrazas', 'Decks'], ['fence', 'Cercos', 'Fences'], ['dry', 'Reparación de drywall', 'Drywall repair'], ['wash', 'Lavado a presión', 'Pressure washing'], ['com', 'Locales y oficinas', 'Shops and offices']];
  var YN = [['si', 'Sí', 'Yes'], ['no', 'No', 'No'], ['nose', 'No sé', 'Not sure']];

  var STEPS = [
    { t: ['Su empresa', 'Your business'], l: ['Solo el nombre de la empresa, su nombre y el teléfono son obligatorios.', 'Only the business name, your name and the phone number are required.'], q: [
      { id: 'empresa', e: ['Pinturas López', 'Lopez Painting'], k: 'text', req: 1, ac: 'organization', q: ['Nombre de la empresa', 'Business name'], h: ['Tal como quiere que aparezca en el sitio.', 'The way you want it to appear on the website.'] },
      { id: 'nombre', e: ['José López', 'Jose Lopez'], k: 'text', req: 1, ac: 'name', q: ['Su nombre', 'Your name'] },
      { id: 'tel', e: ['(828) 555-0123', '(828) 555-0123'], k: 'text', type: 'tel', req: 1, ac: 'tel', q: ['Teléfono para clientes', 'Phone number for customers'] },
      { id: 'wa', k: 'one', q: ['¿Usa WhatsApp en ese número?', 'Do you use WhatsApp on that number?'], o: [['si', 'Sí', 'Yes'], ['otro', 'En otro número', 'On another number'], ['no', 'No uso', 'I don\'t use it']] },
      { id: 'wanum', e: ['(828) 555-0145', '(828) 555-0145'], k: 'text', type: 'tel', q: ['Número de WhatsApp', 'WhatsApp number'], if: ['wa', 'otro'] },
      { id: 'correo', e: ['pinturaslopez@gmail.com', 'lopezpainting@gmail.com'], k: 'text', type: 'email', ac: 'email', q: ['Correo', 'Email'], h: ['Ahí le llegan los pedidos de cotización.', 'Quote requests will go here.'] }] },
    { t: ['Su trabajo', 'Your work'], l: ['Toque todo lo que corresponda.', 'Tap everything that applies.'], q: [
      { id: 'serv', k: 'many', q: ['¿Qué servicios ofrece?', 'What services do you offer?'], o: SERV, eo: ['papel tapiz', 'wallpaper'] },
      { id: 'zonas', k: 'many', eo: ['Marshall, Canton', 'Marshall, Canton'], q: ['¿Dónde trabaja?', 'Where do you work?'], o: ['Asheville', 'Weaverville', 'Black Mountain', 'Hendersonville', 'Woodfin', 'Arden', 'Fletcher', 'Candler', 'Mars Hill', 'Waynesville'].map(function (z) { return [z, z, z]; }) },
      { id: 'precios', k: 'money', q: ['Precio aproximado de cada servicio', 'Approximate price for each service'], h: ['Elija la medida que usa y escriba desde cuánto cobra. No lo publicamos sin preguntarle.', 'Choose the unit you use and enter your starting price. We won\'t publish it without asking you.'] },
      { id: 'horario', e: ['Lunes a sábado, de 8 a 6', 'Monday to Saturday, 8 to 6'], k: 'text', q: ['Días y horario', 'Days and hours'] }] },
    { t: ['Su historia', 'Your story'], l: ['Escriba como habla. También puede dictar con el micrófono del teclado. Nosotros lo redactamos.', 'Write the way you talk. You can also dictate with your keyboard\'s microphone. We\'ll polish it.'], q: [
      { id: 'desde', e: ['2012', '2012'], k: 'text', im: 'numeric', q: ['¿Desde qué año pinta?', 'What year did you start painting?'] },
      { id: 'historia', e: ['Empecé ayudando a mi tío los fines de semana. En 2012 compré mi primera escalera y formé mi propia empresa.', 'I started helping my uncle on weekends. In 2012 I bought my first ladder and started my own company.'], k: 'area', q: ['¿Cómo empezó?', 'How did you get started?'] },
      { id: 'mejor', e: ['Que llego a la hora, cubro bien los muebles y dejo todo limpio al terminar.', 'That I show up on time, cover the furniture well and leave everything clean when I finish.'], k: 'area', q: ['¿Qué es lo que más le agradecen sus clientes?', 'What do customers thank you for the most?'], h: ['Puntualidad, limpieza, terminaciones finas, buen trato.', 'Being on time, clean work, fine finishes, good communication.'] },
      { id: 'equipo', e: ['Mi hermano y 2 ayudantes', 'My brother and 2 helpers'], k: 'text', q: ['¿Quiénes trabajan con usted?', 'Who works with you?'] },
      { id: 'seguro', k: 'one', q: ['¿Tiene seguro de responsabilidad civil?', 'Do you have liability insurance?'], h: ['Solo lo mencionamos si lo tiene.', 'We only mention it if you have it.'], o: YN },
      { id: 'lic', e: ['Certificado EPA Lead-Safe', 'EPA Lead-Safe certified'], k: 'text', q: ['Licencias o certificados', 'Licenses or certificates'], h: ['Si no tiene, déjelo en blanco.', 'Leave it blank if you don\'t have any.'] }] },
    { t: ['Logo y estilo', 'Logo and style'], l: ['Para que el sitio se vea como su empresa.', 'So the website looks like your business.'], q: [
      { id: 'logo', k: 'one', q: ['¿Tiene logo?', 'Do you have a logo?'], o: [['si', 'Sí', 'Yes'], ['mejorar', 'Sí, pero quiero mejorarlo', 'Yes, but I want to improve it'], ['no', 'No tengo', 'No']] },
      { id: 'flogo', k: 'files', slot: 'logo', acc: 'image/*,.pdf,.ai,.eps,.svg,.zip', btn: 'file', q: ['Suba su logo', 'Upload your logo'], h: ['Si solo lo tiene en una tarjeta o en la camioneta, sáquele una foto.', 'If it\'s only on a card or your truck, take a photo of it.'], ifnot: ['logo', 'no'] },
      { id: 'color', k: 'wheel', q: ['Colores de su empresa', 'Your business colors'], h: ['Elija hasta 3. Toque el círculo para escoger el color y mueva el anillo de afuera para aclararlo u oscurecerlo.', 'Choose up to 3. Tap the circle to pick a color and move the outer ring to make it lighter or darker.'] },
      { id: 'gusta', e: ['www.ejemplo.com. Me gusta porque se ven grandes las fotos.', 'www.example.com. I like it because the photos are big.'], k: 'area', q: ['¿Algún sitio web que le guste?', 'Any website you like?'], h: ['Pegue el enlace y cuéntenos qué le gusta.', 'Paste the link and tell us what you like about it.'] }] },
    { t: ['Fotos y videos', 'Photos and videos'], l: ['Esto es lo que más vende. Mande las que tenga, aunque sean del celular.', 'This is what sells the most. Send what you have, even phone photos.'], q: [
      { id: 'casas', k: 'pairs', q: ['Antes y después', 'Before and after'], h: ['Ideal: el mismo lugar, desde el mismo ángulo.', 'Best: the same spot from the same angle.'] },
      { id: 'fotos', k: 'files', slot: 'trabajos', acc: 'image/*', btn: 'photos', q: ['Trabajos terminados', 'Finished jobs'], h: ['Mejor con luz de día y el lugar ordenado.', 'Daylight and a tidy space work best.'] },
      { id: 'gente', k: 'files', slot: 'equipo', acc: 'image/*', btn: 'photos', q: ['Usted y su equipo', 'You and your team'], h: ['La gente contrata a quien le ve la cara. También sirve la camioneta.', 'People hire someone whose face they can see. Your truck works too.'] },
      { id: 'vids', k: 'files', slot: 'videos', acc: 'video/*', btn: 'videos', q: ['Videos', 'Videos'], h: ['Cortos, de menos de un minuto. Súbalos con Wi-Fi para no gastar sus datos.', 'Short ones, under a minute. Use Wi-Fi to save your data.'] }] },
    { t: ['Reseñas e internet', 'Reviews and online'], l: ['Nunca nos mande contraseñas por aquí.', 'Never send us passwords here.'], q: [
      { id: 'google', k: 'one', q: ['¿Aparece su empresa en Google Maps?', 'Is your business on Google Maps?'], o: YN },
      { id: 'redes', e: ['Facebook: Pinturas López\nInstagram: @pinturaslopez', 'Facebook: Lopez Painting\nInstagram: @lopezpainting'], k: 'area', q: ['Sus páginas en internet', 'Your pages online'], h: ['Google, Facebook, Instagram o el sitio que tenga hoy. Pegue los enlaces o escriba los nombres.', 'Google, Facebook, Instagram or your current website. Paste the links or type the names.'] },
      { id: 'resenas', e: ['“Pintaron la sala en dos días y quedó impecable.” Ana M., Weaverville', '“They painted our living room in two days and it looks perfect.” Ana M., Weaverville'], k: 'area', q: ['Reseñas de clientes', 'Customer reviews'], h: ['Pegue algunas reales, con el nombre del cliente.', 'Paste a few real ones, with the customer\'s name.'] },
      { id: 'fres', k: 'files', slot: 'resenas', acc: 'image/*', btn: 'photos', q: ['O suba capturas de pantalla', 'Or upload screenshots'], h: ['De Google, Facebook, WhatsApp o mensajes.', 'From Google, Facebook, WhatsApp or text messages.'] },
      { id: 'dominio', e: ['pinturaslopez.com', 'lopezpainting.com'], k: 'text', q: ['¿Qué dirección quiere para su sitio?', 'What web address would you like?'], h: ['Revisamos si está libre.', 'We\'ll check if it\'s available.'] }] },
    { t: ['Enviar', 'Send'], review: 1 }
  ];
  var LAST = STEPS.length - 1;

  /* ---------- estado y borrador ---------- */
  var S = { lang: null, step: -1, seen: 0, a: {}, houses: 1, files: [], sid: null, agree: false }, blobs = {}, notice = '', down = false, chunk = 4 * MB, done = false;
  try { var old = JSON.parse(localStorage.getItem(KEY)); if (old && old.a) Object.assign(S, old); } catch (e) {}
  var lost = S.files.filter(function (f) { return f.st !== 'ok'; });
  S.files = S.files.filter(function (f) { return f.st === 'ok'; });
  var pl = new URLSearchParams(location.search).get('lang'); if (pl === 'es' || pl === 'en') S.lang = pl;
  function save() { if (done) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function L(p) { return p[S.lang === 'en' ? 1 : 0]; }
  function t(k, v) { var s = L(T[k]); if (v && v.n === 1) s = s.replace(/^(\{n\} \w+)s$/, '$1'); for (var i in v || {}) s = s.replace('{' + i + '}', v[i]); return s; }

  /* ---------- utilidades ---------- */
  function el(tag, at, kids) {
    var svg = /^(svg|path|rect)$/.test(tag), e = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    for (var k in at || {}) { var v = at[k]; if (v == null || v === false) continue; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
    [].concat(kids == null ? [] : kids).forEach(function (c) { if (c != null && c !== false) e.append(c); });
    return e;
  }
  var app = document.getElementById('app'), $ = function (s) { return app.querySelector(s); };
  function show(q) { var a = S.a; return !(q.if && a[q.if[0]] !== q.if[1]) && !(q.ifnot && a[q.ifnot[0]] === q.ifnot[1]); }
  function count(slot) { return S.files.filter(function (f) { return f.slot === slot; }).length; }
  function rollerH() { return el('svg', { class: 'roll', viewBox: '0 0 30 28', 'aria-hidden': 'true' }, [el('rect', { x: 1, y: 0, width: 13, height: 28, fill: 'currentColor' }), el('path', { d: 'M14 6h8v9h8', fill: 'none', stroke: 'currentColor', 'stroke-width': 3 })]); }
  function rollerV(cls) { return el('svg', { class: cls, viewBox: '0 0 400 54', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [el('rect', { x: 0, y: 0, width: 384, height: 32, fill: 'currentColor' }), el('path', { d: 'M384 16h12v31H200v7', fill: 'none', stroke: 'currentColor', 'stroke-width': 6, 'vector-effect': 'non-scaling-stroke' })]); }
  function icon() { return el('svg', { width: 22, height: 22, viewBox: '0 0 22 22', 'aria-hidden': 'true' }, el('path', { d: 'M11 15V3M6 8l5-5 5 5M3 14v5h16v-5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 })); }
  function logo() { return el('img', { class: 'logo', src: 'assets/img/datos/logo-salinas.webp', alt: 'Salinas Graphic Design', width: 467, height: 268 }); }
  function waLink(k, cls) { return el('a', { class: cls, target: '_blank', rel: 'noopener', href: WA + '?text=' + encodeURIComponent(t(k)) }, t('byWa')); }

  /* ---------- servidor ---------- */
  function api(a, p, body) {
    var u = new URLSearchParams(Object.assign({ a: a }, S.sid && a !== 'new' && a !== 'ping' ? S.sid : {}, p || {}));
    var c = new AbortController(), tm = setTimeout(function () { c.abort(); }, a === 'ping' ? 12000 : 180000);
    return fetch(API + '?' + u, { method: a === 'ping' ? 'GET' : 'POST', body: body, signal: c.signal, credentials: 'omit' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'servidor' }; }).then(function (j) { if (!j.ok) { var e = new Error(j.error); e.code = j.error; if (j.error === 'sesion' && S.sid) expired(); throw e; } return j; });
    }).finally(function () { clearTimeout(tm); });
  }
  function expired() { // el servidor ya no tiene este borrador: se parte de nuevo con lo que siga en memoria
    S.sid = null; lost = lost.concat(S.files.filter(function (f) { return !blobs[f.id]; }));
    S.files = S.files.filter(function (f) { return blobs[f.id]; }); S.files.forEach(function (f) { if (f.st === 'ok') f.st = 'no'; }); save(); paintFiles();
  }
  function ping() { return api('ping').then(function (j) { chunk = j.chunk; down = false; }, function () { down = true; }).then(flags); }
  var opening = null;
  function session() {
    if (S.sid) return Promise.resolve();
    return opening || (opening = api('new').then(function (j) { S.sid = { id: j.id, key: j.key }; save(); }).finally(function () { opening = null; }));
  }

  /* ---------- archivos ---------- */
  var active = 0;
  function add(list, slot) {
    var msgs = [];
    [].forEach.call(list, function (file) {
      var name = file.name || 'archivo', ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1];
      if (!ext && MIME[file.type]) { ext = MIME[file.type]; name += '.' + ext; }
      if (!ext || EXT.indexOf(ext.toLowerCase()) < 0) return msgs.push(t('type', { n: name }));
      if (file.size > 500 * MB) return msgs.push(t('big', { n: name }));
      if (!file.size) return msgs.push(t('empty', { n: name }));
      if (S.files.some(function (f) { return f.slot === slot && f.name === name && f.size === file.size; })) return;
      if (S.files.length >= 140) { if (msgs.indexOf(t('full')) < 0) msgs.push(t('full')); return; }
      var r = crypto.getRandomValues(new Uint8Array(6)), id = [].map.call(r, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      blobs[id] = { file: file, url: /^image\//.test(file.type) ? URL.createObjectURL(file) : null };
      S.files.push({ id: id, slot: slot, name: name, size: file.size, st: 'wait', p: 0 });
    });
    notice = msgs.join(' '); save(); paintFiles(); pump();
  }
  function pump() {
    while (active < 2) {
      var f = S.files.find(function (x) { return x.st === 'wait'; }); if (!f) break;
      active++; f.st = 'up'; send1(f);
    }
    flags();
  }
  function send1(f) {
    var off = 0, tries = 0, b = blobs[f.id].file;
    function step() {
      if (S.files.indexOf(f) < 0) return Promise.resolve();
      return api('chunk', { f: f.id, slot: f.slot, name: f.name, size: f.size, off: off }, new Blob([b.slice(off, off + chunk)])).then(function (j) {
        tries = 0; off = j.off; f.p = Math.round(off / f.size * 100);
        if (j.done) { f.st = 'ok'; return; }
        paintFiles(); return step();
      }).catch(function (e) {
        if (['tipo', 'grande', 'lleno', 'espacio', 'sesion', 'clave', 'enviado', 'limite'].indexOf(e.code) >= 0 || ++tries > 5) { f.st = 'no'; f.why = e.code; return; }
        return new Promise(function (r) { setTimeout(r, 1000 * Math.pow(2, tries)); }).then(step);
      });
    }
    session().then(step).catch(function () { f.st = 'no'; }).then(function () {
      active--; if (S.files.indexOf(f) < 0) api('del', { f: f.id }).catch(function () {});
      if (f.st === 'no') ping();
      save(); paintFiles(); pump();
      if (sendWhenReady && !busy().length) { if (S.files.some(function (x) { return x.st === 'no'; })) sendWhenReady = false; else finish(); flags(); }
    });
  }
  function busy() { return S.files.filter(function (f) { return f.st === 'wait' || f.st === 'up'; }); }
  function retry() { S.files.forEach(function (f) { if (f.st === 'no') { f.st = 'wait'; f.p = 0; } }); ping().then(function () { pump(); paintFiles(); }); }
  function drop(f) {
    S.files.splice(S.files.indexOf(f), 1); if (blobs[f.id] && blobs[f.id].url) URL.revokeObjectURL(blobs[f.id].url); delete blobs[f.id];
    if (f.st !== 'up' && S.sid) api('del', { f: f.id }).catch(function () {});
    save(); paintFiles(); flags();
  }
  function paintFiles() {
    [].forEach.call(app.querySelectorAll('.files'), function (box) {
      var mine = S.files.filter(function (f) { return f.slot === box.dataset.slot; }), keep = {};
      mine.forEach(function (f) {
        var c = box.querySelector('[data-id="' + f.id + '"]'); keep[f.id] = 1;
        if (!c) {
          var u = blobs[f.id] && blobs[f.id].url, img = u && el('img', { src: u, alt: f.name, onerror: function () { this.replaceWith(el('span', { class: 'n' }, f.name)); } });
          c = el('li', { class: 'f', 'data-id': f.id }, [img || el('span', { class: 'n' }, f.name), el('span', { class: 's' }), el('button', { type: 'button', 'aria-label': t('remove', { n: f.name }), onclick: function () { drop(f); } })]); box.append(c);
        }
        c.className = 'f ' + f.st; c.querySelector('.s').textContent = f.st === 'ok' ? t('ok') : f.st === 'no' ? t('failed') : f.st === 'up' ? f.p + '%' : t('wait');
      });
      [].slice.call(box.children).forEach(function (c) { if (!keep[c.dataset.id]) c.remove(); });
    });
    flags();
  }
  function picker(slot, acc, label) {
    var inp = el('input', { type: 'file', multiple: true, accept: acc, onchange: function () { add(this.files, slot); this.value = ''; } });
    var d = el('div', { class: 'drop' }, [el('label', { class: 'pick' }, [icon(), label, inp]), el('ul', { class: 'files', 'data-slot': slot })]);
    ['dragover', 'dragleave', 'drop'].forEach(function (n) { d.addEventListener(n, function (e) { e.preventDefault(); d.classList.toggle('over', n === 'dragover'); if (n === 'drop') add(e.dataTransfer.files, slot); }); });
    return d;
  }

  /* ---------- círculo cromático: cada color es [tono 0-360, saturación 0-100, luminosidad 0-100] ---------- */
  var cur = 0;
  if (!Array.isArray(S.a.color) || !S.a.color.every(Array.isArray)) delete S.a.color;
  function hex(c) {
    var l = c[2] / 100, a = c[1] / 100 * Math.min(l, 1 - l);
    return '#' + [0, 8, 4].map(function (n) { var k = (n + c[0] / 30) % 12; return ('0' + Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function hsl(h) {
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var r = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }), M = Math.max.apply(0, r), m = Math.min.apply(0, r), d = M - m, l = (M + m) / 2;
    var t0 = !d ? 0 : M === r[0] ? ((r[1] - r[2]) / d + 6) % 6 : M === r[1] ? (r[2] - r[0]) / d + 2 : (r[0] - r[1]) / d + 4;
    return [t0 * 60, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100];
  }
  function wheel(id) {
    var list = S.a[id] || [], lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    cur = lim(cur, 0, Math.max(0, list.length - 1));
    var dots = el('div', { class: 'dots' }), knob = el('div', { class: 'knob', tabindex: 0, role: 'slider', 'aria-label': t('light'), 'aria-valuemin': 0, 'aria-valuemax': 100 });
    var disk = el('div', { class: 'disk', tabindex: 0, role: 'slider', 'aria-label': t('hue'), 'aria-valuemin': 0, 'aria-valuemax': 360 }, dots), ring = el('div', { class: 'ring' });
    var sw = el('span', { class: 'sw' }), code = el('input', { 'aria-label': t('hex'), maxlength: 7, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: t('eg') + 'D0CF80' }), picks = el('div', { class: 'picks' });
    function use(c) { list[cur] = c; set(id, list); draw(); }
    function now() { return (list[cur] || [0, 0, 50]).slice(); }
    function draw(typing) {
      var c = list[cur], n = c || [0, 0, 50], h = c ? hex(c) : '', a = Math.acos(1 - n[2] / 50);
      ring.style.background = 'linear-gradient(#000,hsl(' + n[0] + ' ' + n[1] + '% 50%),#fff)';
      knob.style.left = 50 + 47.75 * Math.sin(a) + '%'; knob.style.top = 50 - 47.75 * Math.cos(a) + '%'; knob.hidden = !c;
      dots.replaceChildren.apply(dots, list.map(function (x, i) {
        var r = x[1] / 2, g = x[0] * Math.PI / 180;
        return el('i', { class: i === cur ? 'on' : null, style: 'left:' + (50 + r * Math.sin(g)) + '%;top:' + (50 - r * Math.cos(g)) + '%' });
      }));
      disk.setAttribute('aria-valuenow', Math.round(n[0])); disk.setAttribute('aria-valuetext', h || t('blank'));
      knob.setAttribute('aria-valuenow', Math.round(n[2])); knob.setAttribute('aria-valuetext', Math.round(n[2]) + '%, ' + h);
      sw.style.background = h || 'transparent'; if (!typing) code.value = h.slice(1);
      picks.replaceChildren.apply(picks, list.map(function (x, i) {
        return el('div', { class: 'pk' + (i === cur ? ' on' : '') }, [
          el('button', { type: 'button', class: 'c', style: 'background:' + hex(x), 'aria-pressed': String(i === cur), 'aria-label': t('colN', { n: String(i + 1) }) + ': ' + hex(x), onclick: function () { cur = i; draw(); picks.children[i].firstChild.focus(); } }),
          el('button', { type: 'button', class: 'x', 'aria-label': t('remove', { n: hex(x) }), onclick: function () { list.splice(i, 1); if (cur > i || cur >= list.length) cur = Math.max(0, cur - 1); set(id, list); draw(); (picks.querySelector('button') || disk).focus(); } })]);
      }).concat(list.length && list.length < 3 ? el('button', { type: 'button', class: 'link', onclick: function () { var n = now(); cur = list.length; use([(n[0] + 120) % 360, n[1], n[2]]); picks.children[cur].firstChild.focus(); } }, t('addCol')) : []));
    }
    function drag(node, fn) {
      var on = false, act = function (e) { var r = disk.parentNode.getBoundingClientRect(); fn(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width / 2); };
      node.addEventListener('pointerdown', function (e) { if (e.button) return; on = true; node.setPointerCapture(e.pointerId); act(e); });
      node.addEventListener('pointermove', function (e) { if (on) act(e); });
      ['pointerup', 'pointercancel'].forEach(function (n) { node.addEventListener(n, function () { on = false; }); });
    }
    function lightAt(x, y) { var c = now(); c[2] = Math.round((1 + y / Math.hypot(x, y)) * 50); use(c); }
    drag(disk, function (x, y, R) { var c = now(); c[0] = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; c[1] = Math.min(100, Math.hypot(x, y) / (R * .82) * 100); use(c); });
    drag(ring, lightAt); drag(knob, lightAt);
    disk.addEventListener('keydown', function (e) {
      var k = { ArrowRight: [5, 0], ArrowLeft: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (!k) return;
      e.preventDefault(); var c = now(); c[0] = (c[0] + k[0] + 360) % 360; c[1] = lim(c[1] + k[1], 0, 100); use(c);
    });
    knob.addEventListener('keydown', function (e) {
      var k = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }[e.key]; if (!k) return;
      e.preventDefault(); var c = now(); c[2] = lim(c[2] + k, 0, 100); use(c);
    });
    code.addEventListener('input', function () { var v = code.value.replace(/[^0-9a-f]/gi, ''); if (v.length === 6) { list[cur] = hsl(v); set(id, list); draw(true); } });
    code.addEventListener('blur', function () { var v = code.value.replace(/[^0-9a-f]/gi, ''); if (v.length === 3) { list[cur] = hsl(v); set(id, list); setTimeout(draw, 250); } else code.value = list[cur] ? hex(list[cur]).slice(1) : ''; }); // sin redibujar: se perdería el toque en "Agregar"
    draw();
    return el('div', { class: 'wheel' }, [el('div', { class: 'cw' }, [ring, el('div', { class: 'gap' }), disk, knob]), el('label', { class: 'code' }, [sw, '#', code]), picks]);
  }

  /* ---------- pantallas ---------- */
  function set(id, v) { S.a[id] = v; save(); }
  function field(q) {
    var id = 'q-' + q.id, a = S.a, head = L(q.q), hint = q.h && el('span', { class: 'hint', id: id + '-h' }, L(q.h));
    if (q.k === 'text' || q.k === 'area') {
      var inp = el(q.k === 'area' ? 'textarea' : 'input', { id: id, class: 'in1', type: q.k === 'text' ? q.type || 'text' : null, inputmode: q.im, autocomplete: q.ac || 'off', maxlength: q.k === 'area' ? 5000 : 200, required: !!q.req, 'aria-describedby': hint ? id + '-h' : null, placeholder: q.e ? t('eg') + L(q.e) : null, value: a[q.id] || '', oninput: function () { set(q.id, this.value); clearErr(this.closest('.q')); } });
      return el('div', { class: 'q', 'data-q': q.id }, [el('label', { class: 'lab', for: id }, head), hint, inp]);
    }
    if (q.k === 'files') return el('div', { class: 'q', 'data-q': q.id }, [el('h2', { class: 'lab' }, head), hint, picker(q.slot, q.acc, t(q.btn))]);
    if (q.k === 'pairs') {
      var wrap = el('div', { class: 'q' }, [el('h2', { class: 'lab' }, head), hint]);
      for (var i = 1; i <= S.houses; i++) wrap.append(el('div', { class: 'house' }, [el('b', {}, t('house', { n: i })), el('div', { class: 'ba' }, [picker('antes-' + i, 'image/*', t('before')), picker('despues-' + i, 'image/*', t('after'))])]));
      if (S.houses < 12) wrap.append(el('button', { type: 'button', class: 'link', onclick: function () { S.houses++; save(); rebuild(); } }, t('addHouse')));
      return wrap;
    }
    if (q.k === 'money') {
      var sv = SERV.filter(function (s) { return (a.serv || []).indexOf(s[0]) >= 0; }).map(function (s) { return [s[0], S.lang === 'en' ? s[2] : s[1]]; });
      if (a['serv-otro']) sv.push(['otro', a['serv-otro']]);
      if (!sv.length) return el('div', { class: 'q', 'data-q': q.id, hidden: true });
      var p = a.precios || {}, u = a.unidad || (S.lang === 'en' ? 'ft²' : 'm²'), list = el('div', { class: 'money' });
      function paint() { // una sola medida para todos los precios; sugiere según el idioma hasta que el pintor elige o escribe
        [].forEach.call(list.querySelectorAll('.u'), function (x) { x.textContent = '/ ' + u; });
        [].forEach.call(list.querySelectorAll('input'), function (x) { x.placeholder = t('eg') + (u === 'm²' ? '32' : '3'); });
      }
      sv.forEach(function (s) {
        list.append(el('label', {}, [s[1], el('div', {}, [el('input', { class: 'in1', inputmode: 'decimal', maxlength: 12, value: p[s[0]] || '', oninput: function () { p[s[0]] = this.value; a.unidad = u; set('precios', p); } }), el('span', { class: 'u' })])]));
      });
      var pickU = el('div', { class: 'opts unit', role: 'radiogroup', 'aria-label': t('unit') }, ['ft²', 'm²'].map(function (x) {
        var c = el('input', { type: 'radio', name: 'unidad', onchange: function () { u = x; set('unidad', x); paint(); } }); c.checked = x === u;
        return el('label', { class: 'opt' }, [c, el('span', {}, t(x === 'm²' ? 'perM' : 'perF'))]);
      }));
      paint();
      return el('fieldset', { class: 'q', 'data-q': q.id }, [el('legend', { class: 'lab' }, L(q.q)), hint, pickU, list]);
    }
    if (q.k === 'wheel') return el('div', { class: 'q', 'data-q': q.id, role: 'group', 'aria-labelledby': id }, [el('h2', { class: 'lab', id: id }, head), hint, wheel(q.id)]);
    var many = q.k === 'many';
    var box = el('fieldset', { class: 'q', 'data-q': q.id }, [el('legend', { class: 'lab' }, head), hint, el('div', { class: 'opts' }, q.o.map(function (o) {
      var on = many ? (a[q.id] || []).indexOf(o[0]) >= 0 : a[q.id] === o[0];
      var c = el('input', { type: many ? 'checkbox' : 'radio', name: id, onchange: function () {
        if (many) { var l = (a[q.id] || []).filter(function (x) { return x !== o[0]; }); if (this.checked) l.push(o[0]); set(q.id, l); } else set(q.id, o[0]);
        depend(q.id);
      } }); c.checked = on;
      return el('label', { class: 'opt' }, [c, el('span', {}, S.lang === 'en' ? o[2] : o[1])]);
    }))]);
    if (many) box.append(el('input', { class: 'in1', 'aria-label': L(q.q) + ' ' + t('other'), placeholder: t('other') + '. ' + t('eg') + L(q.eo), maxlength: 200, value: a[q.id + '-otro'] || '', oninput: function () { set(q.id + '-otro', this.value); }, onchange: function () { depend(q.id); } }));
    return box;
  }
  function depend(id) { // muestra u oculta solo las preguntas que dependen de esta, sin mover el foco
    STEPS[S.step].q.forEach(function (q) {
      if (!((q.if && q.if[0] === id) || (q.ifnot && q.ifnot[0] === id) || (q.k === 'money' && id === 'serv'))) return;
      var cur = $('[data-q="' + q.id + '"]'), nu = field(q); if (!show(q)) nu.hidden = true; cur.replaceWith(nu);
    }); paintFiles();
  }
  function clearErr(q) { if (!q || !q.classList.contains('bad')) return; q.classList.remove('bad'); q.querySelector('.err').remove(); q.querySelector('.in1').removeAttribute('aria-invalid'); }
  function check(i) {
    var bad = [];
    (STEPS[i].q || []).forEach(function (q) {
      var v = String(S.a[q.id] || '').trim(), m = q.req && !v ? 'need' : v && q.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'badMail' : v && q.type === 'tel' && show(q) && v.replace(/\D/g, '').length < 10 ? 'badTel' : null;
      if (m) bad.push([q.id, m]);
    }); return bad;
  }
  function mark(bad) {
    bad.forEach(function (b) { var q = $('[data-q="' + b[0] + '"]'); clearErr(q); q.classList.add('bad'); var i = q.querySelector('.in1'); i.setAttribute('aria-invalid', 'true'); q.append(el('p', { class: 'err', role: 'alert' }, t(b[1]))); });
    $('[data-q="' + bad[0][0] + '"] .in1').focus();
  }
  function go(n) {
    if (n > S.step && S.step >= 0) { var b = check(S.step); if (b.length) return mark(b); }
    if (n > 0) { var c = check(0); if (c.length) { S.step = 0; render(); return mark(c); } }
    notice = ''; S.step = n; S.seen = Math.max(S.seen, n); save(); history.pushState({ n: n }, ''); render(true);
  }
  addEventListener('popstate', function (e) { if (done) return; S.step = e.state ? e.state.n : -1; save(); render(true); });

  function answered(st) { return st.q.filter(function (q) { var v = S.a[q.id]; return show(q) && (q.k === 'money' ? v && Object.keys(v).some(function (k) { return v[k]; }) : Array.isArray(v) ? v.length || S.a[q.id + '-otro'] : v || S.a[q.id + '-otro']); }).length; }
  function slots(st) { var n = 0; st.q.forEach(function (q) { if (!show(q)) return; if (q.slot) n += count(q.slot); if (q.k === 'pairs') n += S.files.filter(function (f) { return /^(antes|despues)-/.test(f.slot); }).length; }); return n; }
  function review() {
    var ul = el('ul', { class: 'sum' }, STEPS.slice(0, LAST).map(function (st, i) {
      var n = answered(st), f = slots(st), s = [n ? t('nAns', { n: n }) : '', f ? t('nFiles', { n: f }) : ''].filter(Boolean).join(', ') || t('blank');
      return el('li', {}, [el('b', {}, L(st.t)), el('button', { type: 'button', class: 'link', 'aria-label': t('edit') + ': ' + L(st.t), onclick: function () { go(i); } }, t('edit')), el('p', {}, s)]);
    }));
    var ck = el('input', { type: 'checkbox', onchange: function () { S.agree = this.checked; save(); $('#agreeErr').hidden = true; } }); ck.checked = S.agree;
    return [ul, field({ id: 'extra', k: 'area', q: T.more, e: T.moreEx }), el('label', { class: 'agree' }, [ck, el('span', {}, t('agree'))]), el('p', { class: 'err', id: 'agreeErr', role: 'alert', hidden: true }, t('needAgree')), el('p', { class: 'hint', style: 'margin-top:18px' }, t('priv'))];
  }

  function hello() {
    function start(l) { return function () { S.lang = l; go(S.seen && !check(0).length ? S.seen : 0); }; }
    return el('div', { class: 'hello' }, [el('div', { class: 'coat' }), rollerV('big'), el('header', {}, logo()), el('main', {}, [
      el('h1', {}, 'Armemos su sitio web'), el('p', { lang: 'en' }, 'Let\'s build your website'),
      el('div', { class: 'two' }, [
        el('div', {}, [el('p', {}, 'Unas preguntas cortas y sus fotos. Si no tiene algo, déjelo en blanco. Lo que escriba queda guardado en este aparato.'), el('button', { type: 'button', class: 'btn', onclick: start('es') }, 'Empezar en español')]),
        el('div', { lang: 'en' }, [el('p', {}, 'A few short questions and your photos. If you don\'t have something, leave it blank. What you type stays saved on this device.'), el('button', { type: 'button', class: 'btn alt', onclick: start('en') }, 'Start in English')])])])]);
  }
  function setLang(l) { return function () { S.lang = l; save(); rebuild(); $('.lang [aria-pressed=true]').focus(); }; }
  function rebuild() { var y = scrollY; render(); scrollTo(0, y); }

  function render(top) {
    document.documentElement.lang = S.lang || 'es';
    document.title = (S.lang === 'en' ? 'Information for your website' : 'Datos para su sitio web') + ' | Pedro Salinas';
    if (done) { app.replaceChildren(el('main', { class: 'done' }, [logo(), el('h1', { tabindex: -1 }, t('doneT')), el('p', {}, t('doneP')), el('div', {}, waLink('doneMsg', 'btn'))])); scrollTo(0, 0); $('h1').focus(); return; }
    if (S.step < 0 || !S.lang) { S.step = -1; app.replaceChildren(hello()); return; }
    var i = S.step, st = STEPS[i], p = Math.round(i / LAST * 1000) / 10;
    var wall = $('.wall'), from = wall ? wall.style.getPropertyValue('--p') : 0;
    wall = el('div', { class: 'wall', style: '--p:' + from }, [el('div', { class: 'track' }, [el('div', { class: 'paint' })].concat(STEPS.map(function (x, n) { return el('i', { class: n <= i ? 'on' : null, style: '--n:' + n / LAST * 100 }); }), rollerH())), el('nav', { class: 'steps', 'aria-label': t('steps') }, STEPS.map(function (x, n) {
      return el('button', { type: 'button', disabled: n > S.seen, 'aria-current': n === i ? 'step' : null, onclick: function () { if (n !== S.step) go(n); } }, L(x.t));
    }))]);
    var body = el('main', { class: 'body' }, [el('p', { class: 'count' }, t('of', { a: i + 1, b: STEPS.length })), el('h1', { tabindex: -1 }, st.review ? t('revT') : L(st.t)), el('p', { class: 'lead' }, st.review ? t('revL') : L(st.l)), el('div', { id: 'note', 'aria-live': 'polite' })]);
    if (st.review) body.append.apply(body, review()); else st.q.forEach(function (q) { var f = field(q); if (!show(q)) f.hidden = true; body.append(f); });
    app.replaceChildren(el('div', { class: 'shell' }, [
      el('div', { class: 'top' }, [el('div', { class: 'in' }, [logo(), el('div', { class: 'lang', role: 'group', 'aria-label': t('lang') }, [el('button', { type: 'button', 'aria-pressed': String(S.lang === 'es'), 'aria-label': 'Español', onclick: setLang('es') }, 'ES'), el('button', { type: 'button', 'aria-pressed': String(S.lang === 'en'), 'aria-label': 'English', onclick: setLang('en') }, 'EN')])]), wall]),
      body,
      el('div', { class: 'nav' }, [el('p', { class: 'up', id: 'up' }), el('div', { class: 'in' }, [el('button', { type: 'button', class: 'btn alt', onclick: function () { go(i - 1 < 0 ? -1 : i - 1); } }, t('back')), el('button', { type: 'button', class: 'btn go', id: 'go', onclick: st.review ? submit : function () { go(i + 1); } }, st.review ? t('send') : t('next'))])])]));
    requestAnimationFrame(function () { requestAnimationFrame(function () { wall.style.setProperty('--p', p); }); });
    paintFiles(); if (top) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
  }

  var sendWhenReady = false, sending = false, sendErr = false;
  function flags() { // avisos y botón de abajo
    var note = $('#note'), up = $('#up'), g = $('#go'); if (!note) return;
    var b = busy().length, no = S.files.filter(function (f) { return f.st === 'no'; }).length, box = [];
    if (notice) box.push(el('p', { class: 'note warn' }, notice));
    if (lost.length) box.push(el('p', { class: 'note warn' }, t('lost', { n: lost.length })));
    if (sendErr) box.push(el('div', { class: 'note warn' }, [el('p', {}, t('sendErr')), waLink('waMsg', 'link')]));
    else if (down) box.push(el('div', { class: 'note warn' }, [el('p', {}, t('offline')), el('button', { type: 'button', class: 'link', onclick: no ? retry : ping }, t('retry')), ' ', waLink('waMsg', 'link')]));
    else if (no) box.push(el('div', { class: 'note warn' }, [el('p', {}, t('someFailed', { n: no })), el('button', { type: 'button', class: 'link', onclick: retry }, t('retry')), ' ', S.step === LAST && el('button', { type: 'button', class: 'link', onclick: function () { S.files.filter(function (f) { return f.st === 'no'; }).forEach(drop); submit(); } }, t('without'))]));
    var sig = box.map(function (x) { return x.textContent; }).join('|'); if (note.dataset.sig !== sig) { note.dataset.sig = sig; note.replaceChildren.apply(note, box); }
    up.hidden = !b; if (b) up.textContent = t('uploading', { a: S.files.length - b - no, b: S.files.length });
    if (S.step === LAST) { g.disabled = sending || sendWhenReady; g.textContent = sending || sendWhenReady ? t('sending') : t('send'); }
  }

  /* ---------- envío: las filas van en español para Pedro ---------- */
  function price(v, u) { // siempre con su unidad y la equivalencia: 1 m² = 10.764 ft²
    v = v.replace(/^\s*\$\s*/, ''); var n = /^\d+([.,]\d{1,2})?$/.test(v.trim()) ? parseFloat(v.replace(',', '.')) : 0, m = u === 'm²';
    return '$' + v + ' por ' + (u || 'unidad sin indicar') + (n && u ? ' (equivale a $' + (m ? n / 10.764 : n * 10.764).toFixed(2) + ' por ' + (m ? 'ft²' : 'm²') + ')' : '');
  }
  function rows() {
    var a = S.a, out = [['Contacto', 'Idioma en que respondió', S.lang === 'en' ? 'Inglés' : 'Español']];
    STEPS.slice(0, LAST).forEach(function (st) {
      st.q.forEach(function (q) {
        if (!show(q)) return; var v = a[q.id], r = '';
        function lab(k) { var o = q.o.find(function (x) { return x[0] === k; }); return o ? o[1] : k; }
        if (q.k === 'text' || q.k === 'area') r = v || '';
        else if (q.k === 'wheel') r = (v || []).map(hex).join(', ');
        else if (q.k === 'one') r = v ? lab(v) : '';
        else if (q.k === 'many') r = (v || []).map(lab).concat(a[q.id + '-otro'] || []).join(', ');
        else if (q.k === 'money') r = SERV.concat([['otro', a['serv-otro'] || '']]).filter(function (s) { return (v || {})[s[0]] && (s[0] === 'otro' ? s[1] : (a.serv || []).indexOf(s[0]) >= 0); }).map(function (s) { return s[1] + ': ' + price(v[s[0]], a.unidad); }).join('\n');
        if (r.trim()) out.push([st.t[0], q.q[0], r]);
      });
    });
    if (a.extra) out.push(['Otros', T.more[0], a.extra]);
    out.push(['Otros', 'Permiso para usar fotos, videos y reseñas', 'Sí, aceptado']);
    return out;
  }
  function submit() {
    if (sending || sendWhenReady) return;
    for (var i = 0; i < LAST; i++) { var b = check(i); if (b.length) { S.step = i; save(); render(true); return mark(b); } }
    if (!S.agree) { var e = $('#agreeErr'); e.hidden = false; $('.agree input').focus(); return; }
    sendErr = false; lost = []; notice = '';
    if (S.files.some(function (f) { return f.st === 'no'; })) { flags(); $('#note').scrollIntoView({ block: 'center' }); return; }
    if (busy().length) { sendWhenReady = true; return flags(); }
    finish();
  }
  function finish() {
    sendWhenReady = false; sending = true; flags();
    session().then(function () { return api('send', {}, JSON.stringify({ empresa: S.a.empresa.trim(), correo: (S.a.correo || '').trim(), filas: rows() })); }).then(function () {
      done = true; sending = false; localStorage.removeItem(KEY); render();
    }).catch(function () { sending = false; sendErr = true; flags(); $('#note').scrollIntoView({ block: 'center' }); });
  }
  addEventListener('beforeunload', function (e) { if (busy().length || sending) e.preventDefault(); });
  addEventListener('online', function () { if (S.files.some(function (f) { return f.st === 'no'; })) retry(); else ping(); });

  history.replaceState({ n: S.step }, '');
  if (S.sid) lost.forEach(function (f) { api('del', { f: f.id }).catch(function () {}); });
  save(); render(); ping();
})();
