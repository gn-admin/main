/*
 * Alta de voluntariado (fases de curso y compromiso).
 *
 * Flujo:
 *   1. El enlace se comprueba al cargar (alta-voluntariado-estado).
 *   2. Siempre se pide primero el DNI/NIE. Al enviar se valida con reCAPTCHA
 *      y, si coincide, se muestra SOLO el formulario del documento de la fase.
 *   3. El documento se descarga desde el enlace, se firma y se sube con un
 *      segundo reCAPTCHA (también se puede subir un archivo firmado a mano).
 *      «Editar y firmar online» abre el editor de PDF de la fase: el genérico
 *      para curso y el interactivo de compromiso (compromiso-voluntariado.js).
 *
 * Contrato con el Web App de Apps Script:
 *   GET  alta-voluntariado-estado?t=...            -> existe, fase, estado
 *   GET  alta-voluntariado-validar?t=...&dni=...   -> ficha de la persona
 *   POST alta-voluntariado-subir-documento         -> {t, dni, tipo, archivo_base64, ...}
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
  var datos = null;
  var dniVerificado = '';
  var documentoCache = null;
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

  function fecha(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function sobre(data) {
    if (!data || data.status === 'error' || data.status === 'warning') {
      var err = new Error((data && (data.error || data.message)) || 'No se pudo completar la operación');
      err.code = data && data.code;
      throw err;
    }
    return data.data || {};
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
    }).then(function (res) {
      if (!res.ok) throw new Error('El servidor no respondió (' + res.status + ')');
      return res.text();
    }).then(function (t) {
      var data;
      try { data = JSON.parse(t); }
      catch (e) { throw new Error('Respuesta no válida del servidor'); }
      return sobre(data);
    });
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
    }).then(function (res) {
      if (!res.ok) throw new Error('El servidor no respondió (' + res.status + ')');
      return res.text();
    }).then(function (t) {
      var data;
      try { data = JSON.parse(t); }
      catch (e) { throw new Error('Respuesta no válida del servidor'); }
      return sobre(data);
    });
  }

  function mostrarError(titulo, mensaje) {
    ocultar('altaCargando', true);
    ocultar('altaContenido', true);
    ocultar('altaError', false);
    texto('altaErrorTitulo', titulo);
    texto('altaErrorTexto', mensaje);
  }

  function nombreFase(fase) {
    return fase === 'compromiso' ? 'Documento de compromiso' : 'Documento de curso';
  }

  // Extrae el ID de un enlace de archivo de Drive. Sirve para saber si el
  // documento de la fase se puede pedir al Web App y editar en el navegador.
  function driveIdDocumento(url) {
    var u = String(url || '');
    var m = u.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
    if (m) return m[1];
    m = u.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([A-Za-z0-9_-]+)/i);
    return m ? m[1] : '';
  }

  function base64ABytes(b64) {
    var bin = window.atob(String(b64 || ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // El PDF de la fase se pide una sola vez al Web App (base64) y se reutiliza
  // mientras dure la página. Evita descargarlo y volver a subirlo a mano.
  function cargarDocumentoFase() {
    if (documentoCache) return Promise.resolve(documentoCache);
    return pedir('alta-voluntariado-documento', { t: token, dni: dniVerificado }).then(function (d) {
      var bytes = base64ABytes(d && d.archivo_base64);
      if (!bytes.length) throw new Error('No se pudo cargar el documento de esta fase.');
      documentoCache = bytes;
      return bytes;
    }).catch(function (err) {
      if (err && (err.code === 403 || err.code === 404 || err.code === 409 || err.code === 410)) throw err;
      throw new Error('No se pudo preparar el documento para editarlo. Descárgalo, fírmalo y súbelo desde el formulario.');
    });
  }

  function pintarProgreso(paso) {
    var items = document.querySelectorAll('#altaProgreso .alta-progress-step');
    for (var i = 0; i < items.length; i++) {
      var n = parseInt(items[i].getAttribute('data-paso'), 10) || 0;
      items[i].classList.toggle('is-active', n === paso);
      items[i].classList.toggle('is-done', n < paso);
      if (n === paso) items[i].setAttribute('aria-current', 'step');
      else items[i].removeAttribute('aria-current');
    }
  }

  function pintarDocumento(d) {
    var descarga = porId('altaDoc');
    var wrap = porId('altaDocWrap');
    var sinDoc = porId('altaSinDoc');
    var titulo = porId('altaDocTitulo');
    var editar = porId('altaEditar');
    var nota = porId('altaDocNota');
    var url = String(d.documento_pdf_url || '');
    var fase = d.fase === 'compromiso' ? 'compromiso' : 'curso';
    if (/^https?:\/\//i.test(url) && descarga) {
      descarga.href = url;
      if (/\/folders\//i.test(url)) {
        descarga.textContent = 'Abrir carpeta del curso';
      } else {
        descarga.textContent = fase === 'compromiso' ? 'Abrir documento de compromiso' : 'Descargar documento de curso';
      }
      if (titulo) titulo.textContent = fase === 'compromiso' ? 'Documento de compromiso' : 'Documento de curso';
      // El compromiso se rellena con su editor interactivo, que no necesita
      // el PDF de Drive. El curso mantiene el editor genérico sobre el PDF.
      var editable = fase === 'compromiso' || !!driveIdDocumento(url);
      if (editar) editar.hidden = !editable;
      if (nota) nota.textContent = editable
        ? 'Descárgalo y fírmalo, o edítalo aquí mismo y envíalo sin salir.'
        : 'Descárgalo, fírmalo y súbelo aquí.';
      wrap.hidden = false;
      sinDoc.hidden = true;
    } else {
      if (descarga) descarga.removeAttribute('href');
      if (editar) editar.hidden = true;
      if (nota) nota.textContent = 'Descárgalo, fírmalo y súbelo aquí.';
      wrap.hidden = true;
      sinDoc.hidden = false;
    }
  }

  function abrirEditor() {
    if (!datos) return;
    var fase = datos.fase === 'compromiso' ? 'compromiso' : 'curso';
    if (fase === 'compromiso') {
      abrirCompromiso();
      return;
    }
    if (!window.NebakPdfEditor) return;
    var url = String(datos.documento_pdf_url || '');
    if (!driveIdDocumento(url)) return;
    errorEn('altaArchivoError', '');
    window.NebakPdfEditor.open({
      loader: cargarDocumentoFase,
      downloadUrl: url,
      title: nombreFase(fase),
      filename: 'documento-' + fase + '-firmado.pdf',
      onSubmit: function (file) { return subirArchivo(file); }
    });
  }

  function abrirCompromiso() {
    errorEn('altaArchivoError', '');
    if (!window.NebakCompromisoEditor) {
      errorEn('altaArchivoError', 'No se pudo abrir el editor del compromiso. Recarga la página e inténtalo de nuevo.');
      return;
    }
    var opciones = {
      nombre: datos.nombre || '',
      dni: dniVerificado || datos.dni || '',
      direccion: datos.direccion_postal || '',
      volverA: porId('altaEditar'),
      onSubmit: function (file) { return subirArchivo(file); }
    };
    // La compensación por gastos la fija el gestor y viaja en `validar`. Si el
    // backend aún no la envía, el editor mantiene el campo editable de antes.
    if (datos && Object.prototype.hasOwnProperty.call(datos, 'compensacion_gastos')) {
      opciones.compensacion = String(datos.compensacion_gastos || '');
    }
    window.NebakCompromisoEditor.open(opciones);
  }

  function mostrarOk(titulo, mensaje, completo) {
    ocultar('altaDniForm', true);
    ocultar('altaSubidaCard', true);
    ocultar('altaOk', false);
    texto('altaOkTitulo', titulo);
    texto('altaOkTexto', mensaje);
    if (completo) pintarProgreso(3);
    // Se acerca y recibe el foco cuando el editor ya se ha cerrado y la página
    // vuelve a estar activa (si viene de ahí); en móvil puede quedar fuera de vista.
    var ok = porId('altaOk');
    if (ok) {
      setTimeout(function () {
        if (typeof ok.scrollIntoView === 'function') ok.scrollIntoView({ block: 'center' });
        if (typeof ok.focus === 'function') {
          try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); }
        }
      }, 0);
    }
  }

  function pintarEstado(d) {
    datos = d;
    ocultar('altaCargando', true);
    ocultar('altaError', true);
    ocultar('altaContenido', false);

    var fase = d.fase === 'compromiso' ? 'compromiso' : 'curso';
    texto('altaFase', nombreFase(fase));
    texto('altaTitulo', nombreFase(fase));
    texto('altaMensaje', d.mensaje || '');
    pintarDocumento(d);

    // Documento ya entregado: no se vuelve a pedir DNI ni se permite otra subida.
    if (d.documento_subido) {
      var recibido = fecha(d.documento_subido_en);
      var validado = !!d.documento_validado;
      mostrarOk(
        validado ? 'Documento validado' : 'Documento recibido',
        validado
          ? (fase === 'curso'
            ? 'Ya hemos revisado tu documento. Si necesitas hacer algo más, te enviaremos un enlace nuevo.'
            : 'Todo correcto. Tu alta como voluntario o voluntaria ya está completa. ¡Gracias!')
          : 'Lo hemos recibido' + (recibido ? ' el ' + recibido : '') + '. El equipo lo revisará y te avisará si necesita algo más.',
        true
      );
      return;
    }

    if (!d.puede_subir_documentos) {
      mostrarOk('Enlace sin subidas', d.mensaje || 'Este enlace ya no admite subidas. Escríbenos si necesitas ayuda.', true);
      return;
    }

    // Flujo normal: primero el DNI y, solo si coincide, el documento.
    ocultar('altaOk', true);
    ocultar('altaSubidaCard', true);
    ocultar('altaDniForm', false);
    pintarProgreso(1);
    var input = porId('altaDni');
    if (input) input.focus();
    cargarRecaptcha().catch(function () { /* se reintenta al enviar */ });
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
              var holder = porId('altaRecaptcha');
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

  function alValidarDni(ev) {
    if (ev) ev.preventDefault();
    var input = porId('altaDni');
    var boton = porId('altaDniBtn');
    var valor = input ? input.value : '';
    errorEn('altaDniError', '');
    documentoCache = null;
    if (!valor.trim()) { errorEn('altaDniError', 'Introduce tu DNI/NIE.'); return; }
    if (!validarDni(valor)) { errorEn('altaDniError', 'El DNI/NIE no tiene un formato válido.'); return; }

    bloquear(boton, true, 'Comprobando…');
    tokenRecaptcha().then(function (recaptchaToken) {
      return pedir('alta-voluntariado-validar', {
        t: token,
        dni: valor,
        recaptcha_token: recaptchaToken,
        recaptcha_action: 'alta_voluntariado_dni'
      });
    }).then(function (d) {
      datos = d;
      dniVerificado = String(d.dni || valor).toUpperCase();
      if (d.documento_subido || !d.puede_subir_documentos) {
        pintarEstado(d);
        return;
      }

      var fase = d.fase === 'compromiso' ? 'compromiso' : 'curso';
      texto('altaFase', nombreFase(fase));
      texto('altaTitulo', nombreFase(fase));
      texto('altaMensaje', d.mensaje || 'Descarga el documento de esta fase, fírmalo y súbelo aquí.');
      texto('altaNombre', d.nombre || 'voluntario/a');
      ocultar('altaSaludo', false);
      pintarDocumento(d);

      ocultar('altaDniForm', true);
      ocultar('altaOk', true);
      ocultar('altaSubidaCard', false);
      pintarProgreso(2);
      limpiarArchivo();
      var archivo = porId('altaArchivo');
      if (archivo) archivo.focus();
    }).catch(function (err) {
      var mensaje = err && err.message ? err.message : 'No se pudo comprobar el DNI.';
      if (err && err.code === 403) mensaje = 'El DNI/NIE no coincide con el enlace. Revísalo e inténtalo de nuevo.';
      else if (err && err.code === 'recaptcha') mensaje = err.message || 'No se pudo verificar la seguridad. Recarga la página e inténtalo de nuevo.';
      errorEn('altaDniError', mensaje);
    }).then(function () {
      bloquear(boton, false, 'Comprobar DNI');
    });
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

  function limpiarArchivo() {
    var input = porId('altaArchivo');
    if (input) input.value = '';
    actualizarArchivo();
  }

  function actualizarArchivo() {
    var input = porId('altaArchivo');
    var file = input && input.files && input.files[0];
    var nombre = porId('altaArchivoNombre');
    var accion = porId('altaSubirAccion');
    var drop = document.querySelector('.alta-drop');
    errorEn('altaArchivoError', '');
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

  function leerArchivo(file) {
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

  function validarArchivo(file) {
    if (!file) throw new Error('Selecciona el documento firmado.');
    if (file.size > MAX_BYTES) {
      throw new Error('El archivo supera los 5 MB. Prueba con un PDF más ligero o una foto de menor tamaño.');
    }
    if (MIMES.indexOf(String(file.type || '').toLowerCase()) === -1 && !extensionValida(file.name)) {
      throw new Error('Solo se admiten PDF o imágenes JPG, PNG o WebP.');
    }
  }

  function subirArchivo(file) {
    return Promise.resolve().then(function () {
      validarArchivo(file);
      return tokenRecaptcha();
    }).then(function (recaptchaToken) {
      return leerArchivo(file).then(function (base64) {
        if (base64.length * 0.75 > MAX_BYTES) {
          throw new Error('El archivo supera los 5 MB. Prueba con un PDF más ligero.');
        }
        return enviar('alta-voluntariado-subir-documento', {
          t: token,
          dni: dniVerificado,
          tipo: datos && datos.tipo_documento ? datos.tipo_documento : 'formacion',
          archivo_base64: base64,
          nombre_archivo: file.name,
          mime_type: file.type || '',
          recaptcha_token: recaptchaToken,
          recaptcha_action: 'alta_voluntariado_documento'
        });
      });
    }).then(function () {
      var esCompromiso = datos && datos.tipo_documento === 'compromiso';
      var mensaje = esCompromiso
        ? 'Hemos recibido tu compromiso. Si todo está correcto, no tendrás que hacer nada más. El equipo te avisará si falta algo.'
        : 'Hemos recibido tu documento. El equipo lo revisará y te avisará si necesita algo más.';
      mostrarOk('Documento recibido', mensaje, true);
      texto('altaMensaje', mensaje);
    });
  }

  function alSubir(ev) {
    if (ev) ev.preventDefault();
    var input = porId('altaArchivo');
    var boton = porId('altaSubirBtn');
    var file = input && input.files && input.files[0];
    errorEn('altaArchivoError', '');

    bloquear(boton, true, 'Subiendo…');
    subirArchivo(file).catch(function (err) {
      errorEn('altaArchivoError', (err && err.message) || 'No se pudo enviar el documento. Inténtalo de nuevo.');
    }).then(function () {
      bloquear(boton, false, 'Subir documento firmado');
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
    var botones = document.querySelectorAll('.nav-dropdown > button');
    for (var i = 0; i < botones.length; i++) {
      botones[i].addEventListener('click', function () {
        var li = this.parentNode;
        var abierto = li.classList.toggle('open');
        this.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      });
    }
    var year = document.querySelector('[data-year]');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function iniciar() {
    iniciarNavegacion();
    try {
      token = new URLSearchParams(window.location.search).get('t') || '';
    } catch (e) {
      token = '';
    }
    if (!token) {
      mostrarError('Enlace no válido', 'Este enlace no incluye los datos necesarios. Abre el enlace completo que te enviamos por correo.');
      return;
    }

    pedir('alta-voluntariado-estado', { t: token }).then(function (d) {
      if (!d || d.existe === false) {
        mostrarError('No podemos abrir este enlace', 'El enlace no existe o ha dejado de estar activo.');
        return;
      }
      pintarEstado(d);
    }).catch(function (err) {
      var mensaje = (err && err.message) || 'No se pudo comprobar el enlace.';
      if (err && err.code === 410) mensaje = 'El enlace ha caducado. Pide uno nuevo a la asociación.';
      if (err && err.code === 409) mensaje = 'Este enlace ya no está activo. Si necesitas otra cosa, escríbenos.';
      if (err && err.code === 404) mensaje = 'El enlace no existe o ha caducado. Pide uno nuevo a la asociación.';
      mostrarError('No podemos abrir este enlace', mensaje);
    });

    var formDni = porId('altaDniForm');
    if (formDni) formDni.addEventListener('submit', alValidarDni);
    var formSubida = porId('altaSubida');
    if (formSubida) formSubida.addEventListener('submit', alSubir);
    var archivo = porId('altaArchivo');
    if (archivo) archivo.addEventListener('change', actualizarArchivo);
    var editar = porId('altaEditar');
    if (editar) editar.addEventListener('click', abrirEditor);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
