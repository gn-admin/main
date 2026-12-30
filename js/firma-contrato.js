/*
 * Firma pública del contrato de adopción.
 *
 * Flujo:
 *   1. El enlace trae `?token=`. Se consulta el estado y se pide el DNI/NIE.
 *   2. Se envía un código OTP al email del contrato. Si no llega, se puede
 *      pedir otro indicando el email, que debe coincidir con el DNI/adoptante.
 *   3. Tras verificar el código, se elige descargar el contrato para firmarlo a
 *      mano o abrirlo en el editor PDF y firmarlo online.
 *
 * Contrato con el Web App de Apps Script:
 *   GET  contrato-firma-estado?token=...
 *   POST contrato-firma-dni             { token, dni, recaptcha_token }
 *   POST contrato-firma-reenviar        { token, dni, email, recaptcha_token }
 *   POST contrato-firma-verificar       { token, dni, otp, recaptcha_token }
 *   POST contrato-firma-documento       { token, dni, contrato_modelo }
 *   POST contrato-firma-guardar         { token, pdf_base64 | archivo_base64, ... }
 *
 * El token del enlace es personal: no se registra en consola, no se envía a
 * terceros y las peticiones se hacen con `referrerPolicy: no-referrer`.
 */
(function () {
  'use strict';

  var API_BASE = 'https://script.google.com/macros/s/AKfycbw4_FLxXrizvhP-Xq7wkeLVafrWkd13boi13bNi1KKaZijoWvTmpQAnwjy3n9LgmCv3/exec';
  if (typeof window !== 'undefined' && window.NEBAK_DATA_SOURCE && window.NEBAK_DATA_SOURCE.endpointBase) {
    API_BASE = String(window.NEBAK_DATA_SOURCE.endpointBase);
  }

  var MAX_BYTES = 5 * 1024 * 1024;
  var MIMES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  var EXTENSIONES = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

  // Misma clave pública v2 invisible que usan los formularios del sitio.
  var RECAPTCHA_SITE_KEY = '6Lf_hiEuAAAAAIPhzqJgNuXEJmO7Rghx6ZTMduI5';
  var RECAPTCHA_SRC = 'https://www.google.com/recaptcha/api.js?render=explicit&hl=es';
  var RECAPTCHA_TIMEOUT = 120000;

  var token = '';
  var dniVerificado = '';
  var contrato = null;
  var modeloContrato = null;
  var tutorFirma = '';
  var ultimoFirmado = null;
  var pdfCache = null;
  var assets = null;
  var recaptcha = { cargando: null, widget: null, usado: false, pendiente: null, timer: null };

  function porId(id) { return document.getElementById(id); }

  function texto(id, valor) {
    var el = porId(id);
    if (el) el.textContent = valor || '';
  }

  function ocultar(id, oculto) {
    var el = porId(id);
    if (el) el.hidden = !!oculto;
  }

  function errorEn(id, mensaje) {
    var el = porId(id);
    if (!el) return;
    el.textContent = mensaje || '';
    el.hidden = !mensaje;
  }

  function bloquear(boton, bloqueado, textoLibre) {
    if (!boton) return;
    boton.disabled = !!bloqueado;
    if (textoLibre) boton.textContent = textoLibre;
  }

  function validarDni(valor) {
    var v = String(valor || '').toUpperCase().replace(/[\s\-.]/g, '');
    return /^([XYZ]?\d{7,8})[A-Z]$/.test(v);
  }

  function normalizarDni(valor) {
    return String(valor || '').toUpperCase().replace(/[\s\-.]/g, '');
  }

  function sobre(data) {
    if (!data || data.status === 'error' || data.status === 'warning') {
      var err = new Error((data && (data.error || data.message)) || 'No se pudo completar la operación');
      err.code = data && data.code;
      throw err;
    }
    return data.data || {};
  }

  // Apps Script devuelve el JSON de error con el mismo cuerpo aunque el estado
  // HTTP sea 403/404/410. Se lee siempre el texto para no perder el mensaje
  // real ("el DNI no coincide", "quedan N intentos", etc.).
  function leerRespuesta(res) {
    return res.text().then(function (texto) {
      var data = null;
      try { data = JSON.parse(texto); } catch (e) { data = null; }
      if (!data) {
        if (!res.ok) throw new Error('El servidor no respondió (' + res.status + ')');
        throw new Error('Respuesta no válida del servidor');
      }
      return sobre(data);
    });
  }

  function respuestaError(err) {
    var mensaje = (err && err.message) || 'No se pudo completar la operación. Inténtalo de nuevo.';
    if (err && err.code === 410) mensaje = err.message || 'El enlace ha caducado. Pide uno nuevo a la asociación.';
    else if (err && err.code === 404) mensaje = err.message || 'El enlace no existe o ha caducado.';
    else if (err && err.code === 409) mensaje = err.message || 'Este contrato ya no admite cambios.';
    return mensaje;
  }

  function urlAccion(accion, params) {
    var u = new URL(API_BASE);
    u.searchParams.set('endpoint', accion);
    var extra = params || {};
    Object.keys(extra).forEach(function (k) {
      var v = extra[k];
      if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, v);
    });
    return u.toString();
  }

  function pedir(accion, params) {
    return fetch(urlAccion(accion, params), {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    }).then(leerRespuesta);
  }

  function enviar(accion, cuerpo) {
    return fetch(urlAccion(accion, {}), {
      method: 'POST',
      // text/plain evita el preflight CORS; Apps Script lee el JSON del body.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(cuerpo || {}),
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    }).then(leerRespuesta);
  }

  function mostrarError(titulo, mensaje) {
    ocultar('fcCargando', true);
    ocultar('fcContenido', true);
    ocultar('fcError', false);
    texto('fcErrorTitulo', titulo);
    texto('fcErrorTexto', mensaje);
  }

  function pintarProgreso(paso) {
    var items = document.querySelectorAll('#fcProgreso .alta-progress-step');
    for (var i = 0; i < items.length; i++) {
      var n = parseInt(items[i].getAttribute('data-paso'), 10) || 0;
      items[i].classList.toggle('is-active', n === paso);
      items[i].classList.toggle('is-done', n < paso);
      if (n === paso) items[i].setAttribute('aria-current', 'step');
      else items[i].removeAttribute('aria-current');
    }
  }

  function etiquetaEstado(estado) {
    var mapa = { pendiente: 'Pendiente de verificar', verificado: 'Identidad verificada', firmado: 'Firmado', expirado: 'Caducado' };
    return mapa[String(estado || '').toLowerCase()] || estado || '';
  }

  function fechaCorta(valor) {
    if (!valor) return '';
    var s = String(valor).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    try {
      return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function siNo(valor) {
    if (valor === true || /^(si|sí|true|1)$/i.test(String(valor))) return 'Si';
    if (valor === false || /^(no|false|0)$/i.test(String(valor))) return 'No';
    return '—';
  }

  function importe(valor, defecto) {
    if (valor === undefined || valor === null || valor === '') return defecto;
    var n = Number(String(valor).replace(',', '.'));
    return (!isNaN(n) && n >= 0) ? n : defecto;
  }

  function firmaValida(firma) {
    return (firma && String(firma).indexOf('data:') === 0) ? firma : '';
  }

  function fotoAbsoluta(url) {
    var s = String(url || '');
    if (!s || /^(data:|https?:|blob:)/i.test(s)) return s;
    try { return new URL(s, document.baseURI).href; } catch (e) { return s; }
  }

  function blobADataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('No se pudo leer un recurso del contrato.')); };
      reader.readAsDataURL(blob);
    });
  }

  // Los assets de la entidad se envían al servidor como data URL: así el PDF se
  // genera igual en local y en producción sin depender de rutas relativas.
  function cargarAssets() {
    if (assets) return Promise.resolve(assets);
    var rutas = {
      firma: '../assets/contratos/firma-nebak.jpg',
      logo: '../assets/contratos/logo-nebak-horizontal.jpg'
    };
    return Promise.all(Object.keys(rutas).map(function (k) {
      return fetch(rutas[k], { cache: 'force-cache', credentials: 'omit' }).then(function (res) {
        if (!res.ok) throw new Error('No se pudo cargar un recurso del contrato.');
        return res.blob();
      }).then(blobADataUrl).then(function (url) {
        return { clave: k, url: url };
      });
    })).then(function (lista) {
      assets = {};
      lista.forEach(function (x) { assets[x.clave] = x.url; });
      return assets;
    });
  }

  function construirModeloSync(c, a) {
    var T = window.ContratoTextos;
    var M = window.ContratoModelo;
    if (!T || !M) throw new Error('No se pudo cargar el modelo del contrato.');

    var entidad = {
      nombre: c.entidad_nombre || 'Asociación Pro-Bienestar Animal, Grupo Nebak',
      cif: c.entidad_cif || 'G75203562',
      domicilio: c.entidad_domicilio || 'calle Santiago, n.º 27, 1.º izquierda, Irún, 20304',
      email: c.entidad_email || 'nebakadopciones@gmail.com',
      telefono: c.entidad_telefono || '625140588 y 600042594',
      registro: c.entidad_registro || '',
      web: c.entidad_web || 'https://www.gruponebak.net'
    };

    var tutor = null;
    var f2Nombre = String(c.f2_nombre || '').trim();
    var f2Rol = String(c.f2_rol || '').trim();
    var f2EsEntidad = /entidad|asociaci[oó]n|grupo\s*nebak/i.test(f2Rol + ' ' + f2Nombre);
    if (f2Nombre && !f2EsEntidad) {
      tutor = {
        nombre: f2Nombre,
        dni: c.f2_dni || '',
        relacion: c.f2_relacion || f2Rol,
        direccion: c.f2_direccion || '',
        email: c.f2_email || '',
        telefono: c.f2_telefono || '',
        firma: firmaValida(c.f2_firma)
      };
    }

    var responsable65 = null;
    if (/^(1|si|sí|true|on|x)$/i.test(String(c.adoptante_mayor_65 || '')) || c.responsable_nombre) {
      responsable65 = {
        nombre: c.responsable_nombre || '',
        dni: c.responsable_dni || '',
        telefono: c.responsable_telefono || '',
        email: c.responsable_email || '',
        direccion: c.responsable_direccion || ''
      };
    }

    var fecha = fechaCorta(c.fecha) || fechaCorta(new Date());
    var nacimiento = fechaCorta(c.animal_fecha_nacimiento);
    var nombreArchivo = ('Contrato-Adopcion-' + (c.animal || 'Grupo-Nebak') + '-' + (c.fecha || c.id || 'signed'))
      .replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '') + '.pdf';

    var modelo = M.construir({
      c: c,
      animal: {
        nombre: c.animal || '',
        nombre_definitivo: c.nombre_definitivo || '',
        foto: fotoAbsoluta(c.animal_foto),
        especie: c.especie || '',
        raza: c.raza || '',
        edad: c.edad || '',
        sexo: c.animal_sexo || '',
        microchip: c.animal_microchip || '',
        referencia: c.animal_referencia || '',
        fecha_nacimiento: nacimiento,
        capa: c.animal_capa || '',
        color: c.animal_color || '',
        tamano: c.animal_tamano || '',
        esterilizada: siNo(c.animal_esterilizada),
        descripcion: c.animal_descripcion || ''
      },
      entidad: entidad,
      tutor: tutor,
      entidadFirma: a.firma,
      entidadLogo: a.logo,
      responsable65: responsable65,
      importes: {
        donacion: importe(c.donacion_adoptante, 100),
        indemnizacion: importe(c.indemnizacion_importe, 900)
      },
      fecha: fecha,
      fechaNacimiento: nacimiento,
      ciudad: c.ciudad || 'Irún',
      textos: T,
      nombreArchivo: nombreArchivo
    });
    modelo.nombre = nombreArchivo;
    return modelo;
  }

  function construirModelo() {
    if (modeloContrato) return Promise.resolve(modeloContrato);
    if (!contrato) return Promise.reject(new Error('No hay ningún contrato cargado.'));
    return cargarAssets().then(function (a) {
      modeloContrato = construirModeloSync(contrato, a);
      return modeloContrato;
    });
  }

  function base64ABytes(b64) {
    var bin = window.atob(String(b64 || ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function leerArchivoBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var s = String(reader.result || '');
        var coma = s.indexOf(',');
        resolve(coma >= 0 ? s.slice(coma + 1) : s);
      };
      reader.onerror = function () { reject(new Error('No se pudo leer el archivo.')); };
      reader.readAsDataURL(file);
    });
  }

  function descargarBytes(bytes, nombre, mime) {
    var blob = new Blob([bytes], { type: mime || 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nombre || 'contrato.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function nombrePdf() {
    var animal = (contrato && contrato.animal) || 'Animal';
    var fecha = fechaCorta((contrato && contrato.fecha) || new Date()).replace(/\//g, '-') || 'fecha';
    return 'Contrato - ' + animal + ' - ' + fecha + '.pdf';
  }

  // El PDF sin firmar lo genera el servidor a partir del modelo que ya usa el
  // panel. Se pide una vez y se reutiliza mientras dure la página.
  function cargarPdfContrato() {
    if (pdfCache) return Promise.resolve(pdfCache);
    return construirModelo().then(function (modelo) {
      return enviar('contrato-firma-documento', {
        token: token,
        dni: dniVerificado,
        contrato_modelo: modelo
      });
    }).then(function (d) {
      var bytes = base64ABytes(d && d.pdf_base64);
      if (!bytes.length) throw new Error('No se pudo preparar el contrato.');
      pdfCache = bytes;
      return bytes;
    }).catch(function (err) {
      if (err && err.code) throw err;
      throw new Error('No se pudo preparar el contrato para firmar. Inténtalo de nuevo.');
    });
  }

  function cargarRecaptcha() {
    if (recaptcha.cargando) return recaptcha.cargando;
    recaptcha.cargando = new Promise(function (resolve, reject) {
      if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
        resolve();
        return;
      }
      var script = document.createElement('script');
      script.src = RECAPTCHA_SRC;
      script.async = true;
      script.defer = true;
      script.onload = function () { resolve(); };
      script.onerror = function () {
        recaptcha.cargando = null;
        reject(new Error('No se pudo cargar la verificación de seguridad. Inténtalo de nuevo.'));
      };
      document.head.appendChild(script);
    });
    return recaptcha.cargando;
  }

  function resolverRecaptcha(err, valor) {
    var pendiente = recaptcha.pendiente;
    if (!pendiente) return;
    recaptcha.pendiente = null;
    if (recaptcha.timer) {
      clearTimeout(recaptcha.timer);
      recaptcha.timer = null;
    }
    if (err) pendiente.reject(err);
    else pendiente.resolve(valor || '');
  }

  function tokenRecaptcha() {
    if (!RECAPTCHA_SITE_KEY) return Promise.resolve('');
    return cargarRecaptcha().then(function () {
      return new Promise(function (resolve, reject) {
        if (!window.grecaptcha || typeof window.grecaptcha.ready !== 'function') {
          reject(new Error('La verificación de seguridad no está disponible. Recarga la página.'));
          return;
        }
        window.grecaptcha.ready(function () {
          try {
            if (recaptcha.widget === null) {
              var holder = porId('fcRecaptcha');
              if (!holder) throw new Error('No se encontró el contenedor de reCAPTCHA.');
              recaptcha.widget = window.grecaptcha.render(holder, {
                sitekey: RECAPTCHA_SITE_KEY,
                size: 'invisible',
                badge: 'bottomright',
                callback: function (t) { resolverRecaptcha(null, t); },
                'error-callback': function () { resolverRecaptcha(new Error('reCAPTCHA: error de verificación. Inténtalo de nuevo.')); },
                'expired-callback': function () { resolverRecaptcha(new Error('reCAPTCHA: la verificación ha caducado. Inténtalo de nuevo.')); }
              });
            }
            recaptcha.pendiente = { resolve: resolve, reject: reject };
            if (recaptcha.timer) clearTimeout(recaptcha.timer);
            recaptcha.timer = setTimeout(function () {
              resolverRecaptcha(new Error('La verificación de seguridad ha tardado demasiado. Inténtalo de nuevo.'));
            }, RECAPTCHA_TIMEOUT);
            if (recaptcha.usado) window.grecaptcha.reset(recaptcha.widget);
            recaptcha.usado = true;
            window.grecaptcha.execute(recaptcha.widget);
          } catch (err) {
            if (recaptcha.pendiente) resolverRecaptcha(err);
            else reject(err);
          }
        });
      });
    });
  }

  function pintarResumen(d) {
    ocultar('fcResumen', false);
    texto('fcAnimal', d.animal || 'tu animal');
    texto('fcNombre', d.nombre || '');
    texto('fcEstado', etiquetaEstado(d.estado));
  }

  function mostrarDni(estado) {
    ocultar('fcDniForm', false);
    ocultar('fcOtpForm', true);
    ocultar('fcFirmaCard', true);
    ocultar('fcOk', true);
    pintarProgreso(1);
    texto('fcDniNota', estado === 'verificado'
      ? 'Tu identidad ya está verificada, pero por seguridad hace falta un código nuevo. Introduce tu DNI/NIE y te lo enviaremos al correo del contrato.'
      : 'Introduce el DNI/NIE que indicaste en la adopción. Solo se usa para comprobar que este enlace es tuyo.');
    var input = porId('fcDni');
    if (input) input.focus();
    cargarRecaptcha().catch(function () { /* se reintenta al enviar */ });
  }

  function mostrarOtp(d) {
    ocultar('fcDniForm', true);
    ocultar('fcOtpForm', false);
    ocultar('fcFirmaCard', true);
    ocultar('fcOk', true);
    ocultar('fcReenvio', true);
    ocultar('fcReenvioOk', true);
    errorEn('fcOtpError', '');
    errorEn('fcReenvioError', '');
    texto('fcOtpEmail', d.email_enmascarado || 'tu correo');
    pintarProgreso(2);
    var otp = porId('fcOtp');
    if (otp) { otp.value = ''; otp.focus(); }
    cargarRecaptcha().catch(function () { /* se reintenta al enviar */ });
  }

  function tieneTutor() {
    return !!(contrato && String(contrato.f2_nombre || '').trim());
  }

  function tutorCanvas() { return porId('fcTutorCanvas'); }

  function limpiarTutorPad() {
    var cv = tutorCanvas();
    if (cv) {
      var ctx = cv.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
    }
    tutorFirma = '';
    if (contrato && Object.prototype.hasOwnProperty.call(contrato, 'f2_firma')) delete contrato.f2_firma;
    modeloContrato = null;
    pdfCache = null;
  }

  function tutorFirmaValor() {
    var cv = tutorCanvas();
    if (!cv) return '';
    try {
      var px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      for (var i = 0; i < px.length; i += 4) if (px[i + 3] > 0) return cv.toDataURL('image/png');
    } catch (e) { /* canvas no disponible */ }
    return '';
  }

  function actualizarTutorUi() {
    var online = porId('fcModoOnline') && porId('fcModoOnline').checked;
    var mostrar = !!(online && tieneTutor());
    ocultar('fcTutorBox', !mostrar);
    if (mostrar) texto('fcTutorNombre', String(contrato.f2_nombre || '').trim());
    errorEn('fcTutorError', '');
  }

  function aceptaContrato() {
    errorEn('fcAceptaError', '');
    var chk = porId('fcAcepta');
    if (!chk || !chk.checked) {
      errorEn('fcAceptaError', 'Marca que has leído y aceptas la hoja de estipulaciones del contrato.');
      return false;
    }
    return true;
  }

  function iniciarTutorPad() {
    var cv = tutorCanvas();
    if (!cv || cv.getAttribute('data-listo') === '1') return;
    cv.setAttribute('data-listo', '1');
    var ctx = cv.getContext('2d');
    var dibujando = false;
    function punto(ev) {
      var r = cv.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) * (cv.width / (r.width || 1)),
        y: (ev.clientY - r.top) * (cv.height / (r.height || 1))
      };
    }
    function empezar(ev) {
      ev.preventDefault();
      dibujando = true;
      try { if (cv.setPointerCapture) cv.setPointerCapture(ev.pointerId); } catch (e) { /* puntero no capturable */ }
      var p = punto(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    }
    function mover(ev) {
      if (!dibujando) return;
      ev.preventDefault();
      var p = punto(ev);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    function parar(ev) {
      if (!dibujando) return;
      dibujando = false;
      try { if (cv.releasePointerCapture && ev.pointerId !== undefined) cv.releasePointerCapture(ev.pointerId); } catch (e) { /* puntero ya liberado */ }
      ctx.beginPath();
    }
    cv.addEventListener('pointerdown', empezar);
    cv.addEventListener('pointermove', mover);
    cv.addEventListener('pointerup', parar);
    cv.addEventListener('pointercancel', parar);
    cv.addEventListener('pointerleave', parar);
  }

  function mostrarFirma() {
    ocultar('fcDniForm', true);
    ocultar('fcOtpForm', true);
    ocultar('fcFirmaCard', false);
    ocultar('fcOk', true);
    pintarProgreso(3);
    texto('fcAnimal', (contrato && contrato.animal) || 'tu animal');
    texto('fcEstado', 'Identidad verificada');
    errorEn('fcAceptaError', '');
    errorEn('fcTutorError', '');
    limpiarTutorPad();
    iniciarTutorPad();
    var manual = porId('fcModoManual');
    if (manual) manual.checked = true;
    alCambiarModo();
    cargarRecaptcha().catch(function () { /* se reintenta al enviar */ });
  }

  function alCambiarModo() {
    var online = porId('fcModoOnline') && porId('fcModoOnline').checked;
    ocultar('fcManual', online);
    ocultar('fcOnline', !online);
    errorEn('fcManualError', '');
    errorEn('fcOnlineError', '');
    actualizarTutorUi();
  }

  function mostrarOk(titulo, mensaje) {
    ocultar('fcDniForm', true);
    ocultar('fcOtpForm', true);
    ocultar('fcFirmaCard', true);
    ocultar('fcOk', false);
    texto('fcOkTitulo', titulo);
    texto('fcOkTexto', mensaje);
    ocultar('fcDescargarFirmado', !ultimoFirmado);
    texto('fcEstado', 'Firmado');
    pintarProgreso(4);
  }

  function mimePorNombre(nombre) {
    var n = String(nombre || '').toLowerCase();
    if (n.slice(-4) === '.pdf') return 'application/pdf';
    if (n.slice(-4) === '.png') return 'image/png';
    if (n.slice(-4) === '.webp') return 'image/webp';
    if (n.slice(-4) === '.jpg' || n.slice(-5) === '.jpeg') return 'image/jpeg';
    return 'application/pdf';
  }

  function alValidarDni(ev) {
    if (ev) ev.preventDefault();
    var input = porId('fcDni');
    var boton = porId('fcDniBtn');
    var valor = input ? input.value : '';
    errorEn('fcDniError', '');
    if (!valor.trim()) { errorEn('fcDniError', 'Introduce tu DNI/NIE.'); return; }
    if (!validarDni(valor)) { errorEn('fcDniError', 'El DNI/NIE no tiene un formato válido.'); return; }

    var dni = normalizarDni(valor);
    bloquear(boton, true, 'Comprobando…');
    tokenRecaptcha().then(function (recaptchaToken) {
      return enviar('contrato-firma-dni', {
        token: token,
        dni: dni,
        recaptcha_token: recaptchaToken
      });
    }).then(function (d) {
      dniVerificado = dni;
      contrato = null;
      mostrarOtp(d);
    }).catch(function (err) {
      errorEn('fcDniError', respuestaError(err));
    }).then(function () {
      bloquear(boton, false, 'Comprobar DNI');
    });
  }

  function alVerificarOtp(ev) {
    if (ev) ev.preventDefault();
    var input = porId('fcOtp');
    var boton = porId('fcOtpBtn');
    var valor = String(input ? input.value : '').replace(/\s+/g, '');
    errorEn('fcOtpError', '');
    if (!dniVerificado) {
      errorEn('fcOtpError', 'Primero valida tu DNI/NIE.');
      return;
    }
    if (!/^\d{6}$/.test(valor)) {
      errorEn('fcOtpError', 'El código tiene 6 dígitos. Revísalo e inténtalo de nuevo.');
      return;
    }

    bloquear(boton, true, 'Verificando…');
    tokenRecaptcha().then(function (recaptchaToken) {
      return enviar('contrato-firma-verificar', {
        token: token,
        dni: dniVerificado,
        otp: valor,
        recaptcha_token: recaptchaToken
      });
    }).then(function (d) {
      contrato = d;
      mostrarFirma();
    }).catch(function (err) {
      errorEn('fcOtpError', respuestaError(err));
    }).then(function () {
      bloquear(boton, false, 'Verificar código');
    });
  }

  function alternarReenvio() {
    var panel = porId('fcReenvio');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      var email = porId('fcEmail');
      if (email) email.focus();
    }
  }

  function alReenviar(ev) {
    if (ev) ev.preventDefault();
    var input = porId('fcEmail');
    var boton = porId('fcReenviarBtn');
    var email = String(input ? input.value : '').trim();
    errorEn('fcReenvioError', '');
    ocultar('fcReenvioOk', true);
    if (!dniVerificado) {
      errorEn('fcReenvioError', 'Primero valida tu DNI/NIE.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errorEn('fcReenvioError', 'Escribe un email válido.');
      return;
    }

    bloquear(boton, true, 'Enviando…');
    tokenRecaptcha().then(function (recaptchaToken) {
      return enviar('contrato-firma-reenviar', {
        token: token,
        dni: dniVerificado,
        email: email,
        recaptcha_token: recaptchaToken
      });
    }).then(function (d) {
      texto('fcReenvioOk', 'Hemos enviado otro código a ' + (d.email_enmascarado || email) + '. Revisa también la carpeta de spam.');
      ocultar('fcReenvioOk', false);
      texto('fcOtpEmail', d.email_enmascarado || email);
      var otp = porId('fcOtp');
      if (otp) { otp.value = ''; otp.focus(); }
    }).catch(function (err) {
      errorEn('fcReenvioError', respuestaError(err));
    }).then(function () {
      bloquear(boton, false, 'Enviar otro código');
    });
  }

  function alDescargar(ev) {
    if (ev) ev.preventDefault();
    var boton = porId('fcDescargar');
    errorEn('fcManualError', '');
    texto('fcManualMsg', 'Preparando el contrato…');
    bloquear(boton, true, 'Preparando…');
    cargarPdfContrato().then(function (bytes) {
      descargarBytes(bytes, nombrePdf());
      texto('fcManualMsg', 'Contrato descargado. Fírmalo a mano y sube aquí el documento firmado cuando lo tengas.');
    }).catch(function (err) {
      texto('fcManualMsg', '');
      errorEn('fcManualError', respuestaError(err));
    }).then(function () {
      bloquear(boton, false, 'Descargar contrato');
    });
  }

  function abrirEditor() {
    errorEn('fcOnlineError', '');
    errorEn('fcTutorError', '');
    if (!aceptaContrato()) return;
    if (tieneTutor()) {
      var firmaTutor = tutorFirmaValor();
      if (!firmaTutor) {
        errorEn('fcTutorError', 'Falta la firma del tutor: dibújala en el recuadro antes de abrir el editor.');
        return;
      }
      tutorFirma = firmaTutor;
      contrato.f2_firma = firmaTutor;
      modeloContrato = null;
      pdfCache = null;
    }
    if (!window.NebakPdfEditor) {
      errorEn('fcOnlineError', 'El editor no está disponible. Recarga la página e inténtalo de nuevo.');
      return;
    }
    window.NebakPdfEditor.open({
      loader: cargarPdfContrato,
      title: 'Firma del contrato',
      filename: nombrePdf(),
      onSubmit: subirPdfFirmado
    });
  }

  function validarArchivo(file) {
    if (!file) throw new Error('Selecciona el contrato firmado.');
    if (file.size > MAX_BYTES) {
      throw new Error('El archivo supera los 5 MB. Prueba con un PDF más ligero o una foto de menor tamaño.');
    }
    if (MIMES.indexOf(String(file.type || '').toLowerCase()) === -1 && !extensionValida(file.name)) {
      throw new Error('Solo se admiten PDF o imágenes JPG, PNG o WebP.');
    }
  }

  function extensionValida(nombre) {
    var n = String(nombre || '').toLowerCase();
    for (var i = 0; i < EXTENSIONES.length; i++) {
      if (n.slice(-EXTENSIONES[i].length) === EXTENSIONES[i]) return true;
    }
    return false;
  }

  function formatearBytes(n) {
    if (!n) return '0 KB';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
    return (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  }

  function actualizarArchivo() {
    var input = porId('fcArchivo');
    var file = input && input.files && input.files[0];
    var nombre = porId('fcArchivoNombre');
    var accion = porId('fcSubirAccion');
    var drop = document.querySelector('.alta-drop');
    errorEn('fcManualError', '');
    if (file) {
      if (nombre) {
        nombre.textContent = file.name + ' · ' + formatearBytes(file.size);
        nombre.hidden = false;
      }
      if (accion) accion.hidden = false;
      if (drop) drop.classList.add('has-file');
    } else {
      if (nombre) { nombre.textContent = ''; nombre.hidden = true; }
      if (accion) accion.hidden = true;
      if (drop) drop.classList.remove('has-file');
    }
  }

  function guardarDocumento(cuerpo) {
    return tokenRecaptcha().then(function (recaptchaToken) {
      var datos = cuerpo || {};
      datos.token = token;
      datos.recaptcha_token = recaptchaToken;
      return enviar('contrato-firma-guardar', datos);
    });
  }

  function subirPdfFirmado(file) {
    return Promise.resolve().then(function () {
      var chk = porId('fcAcepta');
      if (!chk || !chk.checked) {
        throw new Error('Marca que has leído y aceptas la hoja de estipulaciones del contrato.');
      }
      validarArchivo(file);
      var f2Firma = tieneTutor() ? (tutorFirma || (contrato && contrato.f2_firma) || '') : '';
      if (tieneTutor() && !f2Firma) {
        throw new Error('Falta la firma del tutor.');
      }
      return leerArchivoBase64(file).then(function (base64) { return { base64: base64, f2Firma: f2Firma }; });
    }).then(function (datos) {
      if (datos.base64.length * 0.75 > MAX_BYTES) {
        throw new Error('El PDF supera los 5 MB. Prueba con un PDF más ligero.');
      }
      return guardarDocumento({
        pdf_base64: datos.base64,
        mime_type: 'application/pdf',
        nombre_archivo: file.name,
        f2_firma: datos.f2Firma,
        terminos_aceptados: true
      }).then(function () {
        ultimoFirmado = {
          base64: datos.base64,
          nombre: file.name || nombrePdf(),
          mime: 'application/pdf'
        };
      });
    }).then(function () {
      mostrarOk('Contrato firmado', 'Hemos guardado tu contrato firmado. Puedes descargar tu copia aquí; también te la enviamos por email.');
    });
  }

  function alSubirManual(ev) {
    if (ev) ev.preventDefault();
    var input = porId('fcArchivo');
    var boton = porId('fcSubirBtn');
    var file = input && input.files && input.files[0];
    errorEn('fcManualError', '');
    if (!aceptaContrato()) return;

    bloquear(boton, true, 'Subiendo…');
    Promise.resolve().then(function () {
      validarArchivo(file);
      return leerArchivoBase64(file);
    }).then(function (base64) {
      if (base64.length * 0.75 > MAX_BYTES) {
        throw new Error('El archivo supera los 5 MB. Prueba con un PDF más ligero.');
      }
      return guardarDocumento({
        archivo_base64: base64,
        mime_type: file.type || '',
        nombre_archivo: file.name,
        terminos_aceptados: true
      }).then(function () {
        ultimoFirmado = {
          base64: base64,
          nombre: file.name || 'contrato-firmado',
          mime: file.type || mimePorNombre(file.name)
        };
      });
    }).then(function () {
      mostrarOk('Contrato firmado', 'Hemos guardado tu contrato firmado. Puedes descargar tu copia aquí; también te la enviamos por email.');
    }).catch(function (err) {
      errorEn('fcManualError', respuestaError(err));
    }).then(function () {
      bloquear(boton, false, 'Subir contrato firmado');
    });
  }

  function iniciarNavegacion() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = porId('siteNav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var abierto = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
        toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      });
    }
    var year = document.querySelector('[data-year]');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function iniciarEstado() {
    pedir('contrato-firma-estado', { token: token }).then(function (d) {
      ocultar('fcCargando', true);
      ocultar('fcContenido', false);
      pintarResumen(d);
      if (d.estado === 'firmado') {
        mostrarOk('Contrato ya firmado', 'Este contrato ya está firmado. Si necesitas una copia, escribe a nebakadopciones@gmail.com.');
        return;
      }
      if (d.estado === 'expirado') {
        mostrarError('Enlace caducado', 'Este enlace ha caducado. Pide uno nuevo a la asociación escribiendo a nebakadopciones@gmail.com.');
        return;
      }
      mostrarDni(d.estado);
    }).catch(function (err) {
      mostrarError('No podemos abrir este enlace', respuestaError(err));
    });
  }

  function iniciar() {
    iniciarNavegacion();
    try {
      var params = new URLSearchParams(window.location.search);
      token = params.get('token') || params.get('t') || '';
    } catch (e) {
      token = '';
    }
    if (!token) {
      mostrarError('Enlace no válido', 'Este enlace no incluye los datos necesarios. Abre el enlace completo que te enviamos por correo.');
      return;
    }

    var formDni = porId('fcDniForm');
    if (formDni) formDni.addEventListener('submit', alValidarDni);
    var formOtp = porId('fcOtpForm');
    if (formOtp) formOtp.addEventListener('submit', alVerificarOtp);
    var reenviarBtn = porId('fcReenviarBtn');
    if (reenviarBtn) reenviarBtn.addEventListener('click', alReenviar);
    var emailInput = porId('fcEmail');
    if (emailInput) emailInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); alReenviar(ev); }
    });
    var pedirOtro = porId('fcPedirOtro');
    if (pedirOtro) pedirOtro.addEventListener('click', alternarReenvio);
    var formSubida = porId('fcSubida');
    if (formSubida) formSubida.addEventListener('submit', alSubirManual);
    var archivo = porId('fcArchivo');
    if (archivo) archivo.addEventListener('change', actualizarArchivo);
    var descargar = porId('fcDescargar');
    if (descargar) descargar.addEventListener('click', alDescargar);
    var descargarFirmado = porId('fcDescargarFirmado');
    if (descargarFirmado) descargarFirmado.addEventListener('click', function () {
      if (!ultimoFirmado) return;
      descargarBytes(base64ABytes(ultimoFirmado.base64), ultimoFirmado.nombre, ultimoFirmado.mime);
    });
    var editar = porId('fcEditar');
    if (editar) editar.addEventListener('click', abrirEditor);
    var tutorLimpiar = porId('fcTutorLimpiar');
    if (tutorLimpiar) tutorLimpiar.addEventListener('click', function () {
      limpiarTutorPad();
      errorEn('fcTutorError', '');
    });
    var aceita = porId('fcAcepta');
    if (aceita) aceita.addEventListener('change', function () { errorEn('fcAceptaError', ''); });
    var modos = document.querySelectorAll('input[name="fcModo"]');
    for (var i = 0; i < modos.length; i++) modos[i].addEventListener('change', alCambiarModo);

    iniciarEstado();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
