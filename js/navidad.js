/*
 * Decoración navideña opcional para todo el sitio.
 *
 * Prioridad:
 *   1. ?navidad=1|0 -> enciende o apaga y lo recuerda en este navegador.
 *      ?navidad=auto -> borra esa preferencia y vuelve al modo global.
 *   2. Preferencia guardada en localStorage, solo mientras no cambie el tema
 *      del despliegue: al cambiar NAVIDAD_MODE se descarta y manda el nuevo
 *      valor (así apagar la Navidad desde GitHub afecta a todos).
 *   3. Tema global de js/tema-config.js (NAVIDAD_MODE del despliegue).
 *   4. Temporada: del 1 de diciembre al 6 de enero.
 *
 * js/tema-config.js se genera con scripts/build-tema.js a partir de .env
 * (local) o de la variable de repositorio de GitHub Actions. Así se puede
 * cambiar el modo del sitio sin tocar el código ni volver a desplegar a mano:
 * el deploy (también el horario) reescribe el archivo.
 *
 * Los adornos son puramente decorativos (aria-hidden) y se desactivan con
 * prefers-reduced-motion o al imprimir.
 */
(function () {
  'use strict';

  var CLAVE = 'nebak-navidad';
  var HAT_CLASS = 'xmas-hat';
  var reducido = false;
  var activo = false;
  var scrollListo = false;

  try {
    reducido = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    reducido = false;
  }

  function modoGlobal() {
    var tema = (typeof window !== 'undefined') ? window.NEBAK_TEMA : null;
    if (!tema) return null;
    var valor = tema.navidad;
    if (valor === undefined || valor === null) valor = tema.tema;
    if (valor === undefined || valor === null) return null;
    var s = String(valor).toLowerCase().trim();
    if (/^(auto|temporada|season)$/.test(s)) return 'auto';
    if (/^(1|on|si|sí|true|yes)$/.test(s)) return true;
    if (/^(0|off|no|false)$/.test(s)) return false;
    return null;
  }

  // Valor del despliegue en forma de cadena ('1', '0' o 'auto'). La preferencia
  // del navegador se guarda junto a este valor para poder invalidarla cuando el
  // tema global cambie.
  function modoGlobalClave() {
    var global = modoGlobal();
    if (global === true) return '1';
    if (global === false) return '0';
    return 'auto';
  }

  function leerPreferencia() {
    try {
      var bruto = window.localStorage.getItem(CLAVE);
      if (!bruto) return null;
      // Formato antiguo ('1'/'0' suelto): se descarta para que el valor del
      // despliegue se aplique también a quien ya tenía una preferencia.
      if (bruto === '1' || bruto === '0') {
        window.localStorage.removeItem(CLAVE);
        return null;
      }
      var datos = JSON.parse(bruto);
      if (!datos || (datos.v !== '1' && datos.v !== '0')) {
        window.localStorage.removeItem(CLAVE);
        return null;
      }
      if (datos.g !== modoGlobalClave()) {
        window.localStorage.removeItem(CLAVE);
        return null;
      }
      return datos.v === '1';
    } catch (e) { /* almacenamiento no disponible o datos corruptos */ }
    return null;
  }

  function guardarPreferencia(valor) {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify({ v: valor ? '1' : '0', g: modoGlobalClave() }));
    } catch (e) { /* ignore */ }
  }

  function parametro(params) {
    if (!params || !params.has('navidad')) return null;
    var valor = String(params.get('navidad') || '').toLowerCase().trim();
    if (!valor) return true;
    if (/^(auto|temporada|season)$/.test(valor)) return 'auto';
    if (/^(0|off|no|false|n)$/.test(valor)) return false;
    return true;
  }

  function esTemporada() {
    var hoy = new Date();
    var mes = hoy.getMonth() + 1;
    var dia = hoy.getDate();
    return mes === 12 || (mes === 1 && dia <= 6);
  }

  function decidir() {
    var params = null;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    var forzado = parametro(params);
    if (forzado === 'auto') {
      try { window.localStorage.removeItem(CLAVE); } catch (e) { /* ignore */ }
    } else if (forzado !== null) {
      guardarPreferencia(forzado);
      return forzado;
    }
    var guardado = leerPreferencia();
    if (guardado !== null) return guardado;
    var global = modoGlobal();
    if (global === true || global === false) return global;
    return esTemporada();
  }

  function crearCopo(contenedor) {
    var ancho = window.innerWidth || 1024;
    var total = Math.min(46, Math.max(20, Math.round(ancho / 38)));
    var glifos = ['❄', '❅', '❆'];
    for (var i = 0; i < total; i++) {
      var copo = document.createElement('span');
      var tam = 9 + Math.random() * 11;
      var duracion = 9 + Math.random() * 10;
      copo.textContent = glifos[Math.floor(Math.random() * glifos.length)];
      copo.setAttribute('aria-hidden', 'true');
      copo.style.left = (Math.random() * 100).toFixed(2) + '%';
      copo.style.fontSize = tam.toFixed(1) + 'px';
      copo.style.opacity = (0.4 + Math.random() * 0.5).toFixed(2);
      copo.style.animationDuration = duracion.toFixed(2) + 's';
      copo.style.animationDelay = (-duracion * Math.random()).toFixed(2) + 's';
      if (Math.random() < 0.25) copo.style.filter = 'blur(1px)';
      copo.style.setProperty('--xmas-drift', ((Math.random() * 2 - 1) * 80).toFixed(0) + 'px');
      contenedor.appendChild(copo);
    }
  }

  function montarGuirnalda(host, total) {
    if (!host || host.querySelector('.xmas-garland')) return;
    var colores = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#c77dff', '#ffd166', '#ff8fab'];
    var compacto = (window.innerWidth || 1024) < 620;
    var guirnalda = document.createElement('div');
    guirnalda.className = 'xmas-garland';
    guirnalda.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < total; i++) {
      var bola = document.createElement('span');
      bola.className = 'xmas-bauble';
      var x = ((i + 0.5) / total) * 100 + (Math.random() * 4 - 2);
      bola.style.setProperty('--x', Math.max(1.5, Math.min(98.5, x)).toFixed(1) + '%');
      bola.style.setProperty('--h', (compacto ? 8 + Math.random() * 8 : 12 + Math.random() * 16).toFixed(0) + 'px');
      bola.style.setProperty('--w', (compacto ? 10 + Math.random() * 5 : 11 + Math.random() * 7).toFixed(0) + 'px');
      bola.style.setProperty('--c', colores[i % colores.length]);
      bola.style.setProperty('--delay', (-Math.random() * 4).toFixed(2) + 's');
      guirnalda.appendChild(bola);
    }
    host.appendChild(guirnalda);
  }

  function montarFelicitacion() {
    var grid = document.querySelector('.site-footer .footer-grid');
    if (!grid || grid.querySelector('.xmas-greeting')) return;
    var aviso = document.createElement('p');
    aviso.className = 'xmas-greeting';
    var arbol = document.createElement('span');
    arbol.setAttribute('aria-hidden', 'true');
    arbol.textContent = '🎄';
    var texto = document.createElement('span');
    texto.textContent = '¡Feliz Navidad de parte de Grupo Nebak!';
    var santa = document.createElement('span');
    santa.setAttribute('aria-hidden', 'true');
    santa.textContent = '🎅';
    aviso.appendChild(arbol);
    aviso.appendChild(texto);
    aviso.appendChild(santa);
    grid.insertBefore(aviso, grid.firstChild);
  }

  // Logo de Nebi: normal o con gorro segun el tema activo. El HTML trae el
  // normal por defecto y aqui se cambia el src (sin recargar la pagina).
  function sincronizarLogoChat() {
    var logos = document.querySelectorAll('img.chat-logo');
    if (!logos.length) return;
    var destino = activo ? 'nebi-navidad.svg' : 'nebi.svg';
    for (var i = 0; i < logos.length; i++) {
      var el = logos[i];
      var src = el.getAttribute('src') || '';
      if (src.indexOf(destino) !== -1) continue;
      var nuevo = src.replace(/nebi(?:-navidad)?\.svg/, destino);
      if (nuevo) el.setAttribute('src', nuevo);
    }
  }

  function sincronizarScroll() {
    if (!document.body) return;
    document.body.classList.toggle('xmas-scrolled', (window.pageYOffset || 0) > 30);
  }

  function montar() {
    if (!document.body) return;
    document.body.classList.toggle('xmas', activo);
    document.documentElement.classList.toggle('xmas', activo);
    sincronizarLogoChat();
    if (!activo) {
      document.body.classList.remove('xmas-scrolled');
      return;
    }
    if (!scrollListo) {
      scrollListo = true;
      window.addEventListener('scroll', sincronizarScroll, { passive: true });
    }
    sincronizarScroll();

    var marca = document.querySelector('.brand');
    if (marca && !marca.querySelector('.' + HAT_CLASS)) {
      var gorro = document.createElement('span');
      gorro.className = HAT_CLASS;
      gorro.setAttribute('aria-hidden', 'true');
      marca.appendChild(gorro);
    }

    montarGuirnalda(document.querySelector('.site-header'), 14);
    montarGuirnalda(document.querySelector('.site-footer'), 12);
    montarFelicitacion();

    if (!reducido && !document.querySelector('.xmas-snow')) {
      var nieve = document.createElement('div');
      nieve.className = 'xmas-snow';
      nieve.setAttribute('aria-hidden', 'true');
      crearCopo(nieve);
      document.body.appendChild(nieve);
    }
  }

  activo = decidir();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montar);
  } else {
    montar();
  }

  window.NebakNavidad = {
    activa: function () { return activo; },
    recargar: montar
  };
})();
