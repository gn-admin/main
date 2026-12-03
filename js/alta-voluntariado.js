/*
 * Alta de voluntariado (fases de curso y compromiso).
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

  var token = '';
  var datos = null;
  var dniVerificado = '';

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

  function pintarDocumento(d) {
    var descarga = porId('altaDoc');
    var wrap = porId('altaDocWrap');
    var sinDoc = porId('altaSinDoc');
    var url = String(d.documento_pdf_url || '');
    if (/^https?:\/\//i.test(url) && descarga) {
      descarga.href = url;
      wrap.hidden = false;
      sinDoc.hidden = true;
    } else {
      if (descarga) descarga.removeAttribute('href');
      wrap.hidden = true;
      sinDoc.hidden = false;
    }
  }

  function pintarEstado(d) {
    datos = d;
    ocultar('altaCargando', true);
    ocultar('altaError', true);
    ocultar('altaContenido', false);

    var fase = d.fase === 'compromiso' ? 'compromiso' : 'curso';
    texto('altaFase', fase === 'compromiso' ? 'Fase 2 de 2 · Compromiso' : 'Fase 1 de 2 · Curso');
    texto('altaTitulo', nombreFase(fase));
    texto('altaMensaje', d.mensaje || '');
    pintarDocumento(d);

    // Documento ya entregado: no se vuelve a pedir DNI ni se permite otra subida.
    if (d.documento_subido) {
      ocultar('altaDniForm', true);
      ocultar('altaSubida', true);
      ocultar('altaOk', false);
      var recibido = fecha(d.documento_subido_en);
      var validado = !!d.documento_validado;
      texto('altaOkTitulo', validado ? 'Documento validado' : 'Documento recibido');
      texto('altaOkTexto', validado
        ? 'Ya hemos revisado tu documento. ' + (fase === 'curso'
          ? 'Cuando abramos la siguiente fase recibirás un enlace nuevo para el compromiso.'
          : 'Tu alta como voluntario o voluntaria ya está completa. ¡Gracias!')
        : 'Lo hemos recibido' + (recibido ? ' el ' + recibido : '') + '. El equipo lo revisará y te avisará si necesita algo más.');
      return;
    }

    if (!d.puede_subir_documentos) {
      ocultar('altaDniForm', true);
      ocultar('altaSubida', true);
      ocultar('altaOk', false);
      texto('altaMensaje', d.mensaje || 'Este enlace ya no admite subidas. Escríbenos si necesitas ayuda.');
      return;
    }

    ocultar('altaOk', true);
    ocultar('altaSubida', true);
    ocultar('altaDniForm', false);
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

  function alValidarDni(ev) {
    if (ev) ev.preventDefault();
    var input = porId('altaDni');
    var boton = porId('altaDniBtn');
    var valor = input ? input.value : '';
    errorEn('altaDniError', '');
    if (!valor.trim()) { errorEn('altaDniError', 'Introduce tu DNI/NIE.'); return; }
    if (!validarDni(valor)) { errorEn('altaDniError', 'El DNI/NIE no tiene un formato válido.'); return; }

    bloquear(boton, true, 'Comprobando…');
    pedir('alta-voluntariado-validar', { t: token, dni: valor }).then(function (d) {
      datos = d;
      dniVerificado = String(d.dni || valor).toUpperCase();
      ocultar('altaDniForm', true);
      if (d.documento_subido) { pintarEstado(d); return; }
      if (!d.puede_subir_documentos) {
        texto('altaMensaje', d.mensaje || 'Este enlace ya no admite subidas.');
        ocultar('altaOk', false);
        texto('altaOkTitulo', 'Documento recibido');
        texto('altaOkTexto', d.mensaje || 'El equipo revisará tu documento.');
        return;
      }
      texto('altaNombre', d.nombre || '');
      ocultar('altaSubida', false);
      var archivo = porId('altaArchivo');
      if (archivo) archivo.focus();
    }).catch(function (err) {
      var mensaje = err && err.message ? err.message : 'No se pudo comprobar el DNI.';
      if (err && err.code === 403) mensaje = 'El DNI/NIE no coincide con el enlace. Revísalo e inténtalo de nuevo.';
      errorEn('altaDniError', mensaje);
    }).then(function () {
      bloquear(boton, false, 'Continuar');
    });
  }

  function extensionValida(nombre) {
    var n = String(nombre || '').toLowerCase();
    for (var i = 0; i < EXTENSIONES.length; i++) {
      if (n.slice(-EXTENSIONES[i].length) === EXTENSIONES[i]) return true;
    }
    return false;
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

  function alSubir(ev) {
    if (ev) ev.preventDefault();
    var input = porId('altaArchivo');
    var boton = porId('altaSubirBtn');
    var file = input && input.files && input.files[0];
    errorEn('altaArchivoError', '');
    if (!file) { errorEn('altaArchivoError', 'Selecciona el documento firmado.'); return; }
    if (file.size > MAX_BYTES) {
      errorEn('altaArchivoError', 'El archivo supera los 5 MB. Prueba con un PDF más ligero o una foto de menor tamaño.');
      return;
    }
    if (MIMES.indexOf(String(file.type || '').toLowerCase()) === -1 && !extensionValida(file.name)) {
      errorEn('altaArchivoError', 'Solo se admiten PDF o imágenes JPG, PNG o WebP.');
      return;
    }

    bloquear(boton, true, 'Enviando…');
    leerArchivo(file).then(function (base64) {
      if (base64.length * 0.75 > MAX_BYTES) {
        throw new Error('El archivo supera los 5 MB. Prueba con un PDF más ligero.');
      }
      return enviar('alta-voluntariado-subir-documento', {
        t: token,
        dni: dniVerificado,
        tipo: datos && datos.tipo_documento ? datos.tipo_documento : 'formacion',
        archivo_base64: base64,
        nombre_archivo: file.name,
        mime_type: file.type || ''
      });
    }).then(function (res) {
      ocultar('altaSubida', true);
      ocultar('altaDniForm', true);
      ocultar('altaOk', false);
      texto('altaOkTitulo', 'Documento recibido');
      texto('altaOkTexto', 'Hemos guardado tu documento. El equipo lo revisará y te avisará si necesita algo más.');
      var mensaje = porId('altaMensaje');
      if (mensaje) mensaje.textContent = 'Documento recibido. El equipo lo revisará y te avisará si necesita algo más.';
      return res;
    }).catch(function (err) {
      errorEn('altaArchivoError', (err && err.message) || 'No se pudo enviar el documento. Inténtalo de nuevo.');
    }).then(function () {
      bloquear(boton, false, 'Enviar documento');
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
