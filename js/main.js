(function () {
  window.__nebakImgFallback = function (el) { el.onerror = null; el.src = raizRelativa() + 'assets/images/brand/logo.jpg'; };
  'use strict';
  document.documentElement.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Iconos propios de especie (marquee, listados y chat). Trazo cálido y
  // reconocible, coherente con el set de iconos SVG de las fichas.
  (function initIconosEspecie() {
    function claveEspecie(valor) {
      var s = String(valor == null ? '' : valor).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (/gat|felino/.test(s)) return 'gato';
      if (/perr|\bcan\b|canin/.test(s)) return 'perro';
      if (/conej/.test(s)) return 'conejo';
      if (/\bave|\bpajaro|\bpajar/.test(s)) return 'ave';
      return 'otros';
    }
    function especie(postOrKey) {
      if (postOrKey && typeof postOrKey === 'object') {
        var raw = (postOrKey.animal && postOrKey.animal.species) || (postOrKey.group && postOrKey.group.species) || '';
        if (!raw) raw = postOrKey.category || postOrKey.title || '';
        return claveEspecie(raw);
      }
      return claveEspecie(postOrKey);
    }
    var SVGS = {
      gato: '<path class="fill-soft" d="M6 5.2 10 7.8h4L18 5.2l1 5.4a7 7 0 0 1-14 0L6 5.2Z"/><path d="M6 5.2 10 7.8h4L18 5.2l1 5.4a7 7 0 0 1-14 0L6 5.2Z"/><path d="M8.7 12.1c.4.6.8.9 1.2.9s.8-.3 1.2-.9M12.9 12.1c.4.6.8.9 1.2.9s.8-.3 1.2-.9"/><path d="M11.2 14.2h1.6L12 15.4l-.8-1.2Z" fill="currentColor" stroke="none"/><path d="M4.6 13.4 7 13.8M4.8 15.3l2.2-.3M19.4 13.4 17 13.8M19.2 15.3l-2.2-.3"/>',
      perro: '<path class="fill-soft" d="M8.2 5.3c2.5-.9 5.1-.9 7.6 0 1.4 2.1 1.6 5 .8 7.9-1.2 2.4-3.4 4-4.6 4s-3.4-1.6-4.6-4c-.8-2.9-.6-5.8.8-7.9Z"/><path d="M8.2 5.3c2.5-.9 5.1-.9 7.6 0 1.4 2.1 1.6 5 .8 7.9-1.2 2.4-3.4 4-4.6 4s-3.4-1.6-4.6-4c-.8-2.9-.6-5.8.8-7.9Z"/><path d="M8.2 5.5C5.6 5.5 4.2 7.3 4.3 9.4c.1 1.4.7 2.5 1.7 3.3M15.8 5.5c2.6 0 4 1.8 3.9 3.9-.1 1.4-.7 2.5-1.7 3.3"/><circle cx="9.6" cy="10.8" r=".8" fill="currentColor" stroke="none"/><circle cx="14.4" cy="10.8" r=".8" fill="currentColor" stroke="none"/><path d="M10 13.8c.6-.6 1.3-.9 2-.9s1.4.3 2 .9"/><path d="M11.2 14.3h1.6l-.8.9-.8-.9Z" fill="currentColor" stroke="none"/><path d="M12 15.2v1.2c0 .8-.6 1.2-1.3 1.2M12 16.4c0 .8.6 1.2 1.3 1.2"/>',
      conejo: '<ellipse class="fill-soft" cx="12" cy="15.2" rx="5" ry="4.4"/><path d="M8.7 11.8C7.5 9.4 7 5.6 8 4.1c1.1-1.6 2.7.8 3.1 4.6M15.3 11.8c1.2-2.4 1.7-6.2.7-7.7-1.1-1.6-2.7.8-3.1 4.6"/><path d="M7 15.2c0-2.4 2.2-4.3 5-4.3s5 1.9 5 4.3-2.2 4.3-5 4.3-5-1.9-5-4.3Z"/><circle cx="9.9" cy="14.9" r=".8" fill="currentColor" stroke="none"/><circle cx="14.1" cy="14.9" r=".8" fill="currentColor" stroke="none"/><path d="M11.2 15.9h1.6L12 17l-.8-1.1Z" fill="currentColor" stroke="none"/><path d="M10.4 17.5c.4.4.9.5 1.6.5s1.2-.1 1.6-.5"/>',
      ave: '<path class="fill-soft" d="M7 13.7c0-2.8 2.1-4.9 4.8-4.9 1.9 0 3.5 1 4.4 2.6l2.5.7c.5.2.5.8 0 1l-2.6.8c-.8 2.1-2.5 3.6-4.8 3.6C9 17.5 7 16 7 13.7Z"/><path d="M7 13.7c0-2.8 2.1-4.9 4.8-4.9 1.9 0 3.5 1 4.4 2.6l2.5.7c.5.2.5.8 0 1l-2.6.8c-.8 2.1-2.5 3.6-4.8 3.6C9 17.5 7 16 7 13.7Z"/><path d="M16.2 11l3.1 1.2-2.9 1.2z" fill="currentColor" stroke="none"/><circle cx="13.2" cy="10.7" r=".8" fill="currentColor" stroke="none"/><path d="M8.5 13.4c1.4-.8 3.1-.6 4.2.5-1.2 1.3-3.1 1.7-4.5.8M11 18.3v1.9M10.2 20.2h1.7M14 18.1v2.1M13.2 20.2h1.7M7.7 13.2 4.8 14.6l2.7.3"/>',
      otros: '<ellipse class="fill-soft" cx="12" cy="15.3" rx="4.8" ry="3.8"/><circle class="fill-soft" cx="7.4" cy="9.6" r="1.8"/><circle class="fill-soft" cx="12" cy="8" r="1.9"/><circle class="fill-soft" cx="16.6" cy="9.6" r="1.8"/><circle cx="7.4" cy="9.6" r="1.8"/><circle cx="12" cy="8" r="1.9"/><circle cx="16.6" cy="9.6" r="1.8"/><path d="M7.2 15.1c0-2.8 2.2-4.6 4.8-4.6s4.8 1.8 4.8 4.6c0 2.3-2.1 4.1-4.8 4.1s-4.8-1.8-4.8-4.1Z"/><path d="M10.2 15c.5-.9 1.1-1.3 1.8-1.3s1.3.4 1.8 1.3"/>',
      saludo: '<path d="M7.4 11.2V6.4a1.3 1.3 0 0 1 2.6 0v3.8M10 9.4V4.6a1.3 1.3 0 0 1 2.6 0v4.8M12.6 9V5.4a1.3 1.3 0 0 1 2.6 0v4.4M15.2 9.8V7.2a1.3 1.3 0 0 1 2.6 0v5.1c0 3.3-2.3 5.9-5.4 5.9h-.5c-1.4 0-2.7-.6-3.5-1.8l-3-4.1a1.4 1.4 0 0 1 2.1-1.8l1.5 1.5"/>'
    };
    SVGS.huella = SVGS.otros;
    function svg(postOrKey, clave) {
      var key = clave || especie(postOrKey);
      if (!SVGS[key]) key = 'otros';
      return '<svg class="species-icon species-icon--' + key + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + SVGS[key] + '</svg>';
    }
    function icono(postOrKey, extraClass) {
      var key = especie(postOrKey);
      return '<span class="chip-icon' + (extraClass ? ' ' + extraClass : '') + ' chip-icon--' + key + '">' + svg(postOrKey, key) + '</span>';
    }
    function svgInline(clave) {
      var key = clave || 'otros';
      if (!SVGS[key]) key = 'otros';
      return '<svg class="species-icon species-icon--' + key + ' chat-inline-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + SVGS[key] + '</svg>';
    }
    window.NebakIconos = { especie: especie, svg: svg, icono: icono, svgInline: svgInline };
  })();

  function capitalizarTexto(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(s) && s.length > 3) s = s.toLocaleLowerCase('es');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Datos identificativos de una ficha de animal para mostrarlos en listados y
  // resultados del chat sin tener que abrir la ficha.
  function datosAnimal(post) {
    var a = post && (post.animal || post.group);
    if (!a) return null;
    var species = capitalizarTexto(a.species || '');
    var breed = capitalizarTexto(a.breed || '');
    var sex = Array.isArray(a.sex) ? a.sex.filter(Boolean).join(' / ') : String(a.sex || '');
    sex = capitalizarTexto(sex);
    var age = '';
    if (a.age) {
      if (typeof a.age === 'string') age = a.age;
      else if (typeof a.age === 'object') age = a.age.label || [a.age.value, a.age.unit].filter(Boolean).join(' ');
    }
    if (!age) {
      var m = String((post.excerpt || '') + ' ' + (post.title || '')).match(/\b\d+\s*(?:años?|meses?)\b/i);
      if (m) age = m[0];
    }
    age = capitalizarTexto(age);
    var size = capitalizarTexto(a.size || '');
    return { species: species, breed: breed, sex: sex, age: age, size: size };
  }
  function datosAnimalTexto(post) {
    var d = datosAnimal(post);
    if (!d) return '';
    var parts = [d.species, d.breed, d.sex, d.age, d.size];
    var seen = {};
    var out = [];
    parts.forEach(function (v) {
      if (!v) return;
      var k = String(v).toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      out.push(v);
    });
    return out.join(' · ');
  }
  // La canónica de una ficha es su página estática; si aún no existe, se usa
  // el enlace dinámico antiguo.
  // Origen y apadrinamiento: mismo criterio en listados, inicio, historias y ficha.
  function origenDe(post) {
    var vals = [];
    function push(v) {
      if (v == null) return;
      if (typeof v === 'string' || typeof v === 'number') { vals.push(v); return; }
      if (Array.isArray(v)) { v.forEach(push); return; }
      if (typeof v === 'object') {
        ['value', 'slug', 'label', 'name', 'title'].forEach(function (k) { if (v[k] != null) push(v[k]); });
      }
    }
    ['origen', 'origin', 'procedencia', 'perfil', 'profile'].forEach(function (k) { if (post) push(post[k]); });
    if (post && post.animal) {
      ['origen', 'origin', 'procedencia', 'perfil', 'profile'].forEach(function (k) { push(post.animal[k]); });
    }
    if (post && Array.isArray(post.tags)) push(post.tags);
    return /ayuntamiento|municipal/.test([].concat(vals).join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? 'ayuntamiento' : 'nebak';
  }

  function esApadrinable(post) {
    return !!(post && post.sponsor && post.sponsor.available);
  }

  function insigniasHTML(post) {
    var items = [];
    if (origenDe(post) === 'ayuntamiento') items.push('<span class="badge badge--ayuntamiento">Ayuntamiento</span>');
    if (esApadrinable(post)) items.push('<span class="badge badge--apadrinable">Apadrinable</span>');
    return items.length ? '<p class="badges">' + items.join('') + '</p>' : '';
  }

  window.NebakBadges = {
    origenDe: origenDe,
    apadrinable: esApadrinable,
    html: insigniasHTML
  };

  function raizRelativa() {
    var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
    if (link) {
      var href = link.getAttribute('href') || '';
      if (href.charAt(0) === '/') return '/';
      var prefijo = href.match(/^(\.\.\/)+/);
      if (prefijo) return prefijo[0];
    }
    return '';
  }

  function fichaUrl(p, from) {
    if (p && p.urlEstatica) return raizRelativa() + p.urlEstatica;
    return 'post/?slug=' + encodeURIComponent(p.slug) + '&from=' + encodeURIComponent(from || 'historias');
  }

  // El buscador avanzado (coincidencia por texto, etiquetas y sinónimos) se
  // carga solo al enfocar la búsqueda o abrir el chat.
  var busquedaPromesa = null;
  function cargarBusqueda() {
    if (window.NebakBusqueda) return Promise.resolve(window.NebakBusqueda);
    if (busquedaPromesa) return busquedaPromesa;
    busquedaPromesa = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = raizRelativa() + 'js/busqueda-publicaciones.js?v=7';
      s.async = true;
      s.onload = function () { resolve(window.NebakBusqueda || null); };
      s.onerror = function () { busquedaPromesa = null; resolve(null); };
      document.head.appendChild(s);
    });
    return busquedaPromesa;
  }

  // Envío de formularios: EmailJS + reCAPTCHA cuando hay configuración; si no,
  // se mantiene el modo simulado (sin peticiones externas).
  function submitFormPayload(payload) {
    var transport = window.NebakFormsTransport;
    if (transport && typeof transport.send === 'function') return transport.send(payload);
    return new Promise(function (resolve) {
      window.setTimeout(function () { resolve({ simulated: true }); }, 900);
    });
  }

  function formErrorMessage(err) {
    try { console.warn('[NebakForms] no se pudo enviar el formulario', err); } catch (_) {}
    var transport = window.NebakFormsTransport;
    if (transport && typeof transport.errorMessage === 'function') return transport.errorMessage(err);
    return 'No se ha podido enviar el formulario. Inténtalo de nuevo en unos segundos o escríbenos a nebakadopciones@gmail.com.';
  }

  function showFormStatus(el, text, isError) {
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-error', !!isError);
    el.setAttribute('role', isError ? 'alert' : 'status');
    el.classList.add('show');
  }

  function clearFormStatus(el) {
    if (!el) return;
    el.classList.remove('show', 'is-error');
    el.setAttribute('role', 'status');
  }

  // Validación propia de formularios: mensajes en español enlazados al campo
  // con aria-describedby y aria-invalid, sin depender de la validación nativa.
  function mensajeCampo(campo) {
    var v = campo.validity;
    if (!v || v.valid) return '';
    if (v.valueMissing) return campo.tagName === 'SELECT' ? 'Selecciona una opción.' : 'Este campo es obligatorio.';
    if (v.typeMismatch && campo.type === 'email') return 'Escribe un correo electrónico válido.';
    if (v.patternMismatch) return campo.type === 'email' ? 'Escribe un correo electrónico válido.' : 'Revisa el formato de este campo.';
    if (v.tooShort) return 'El texto es demasiado corto.';
    if (v.tooLong) return 'El texto es demasiado largo.';
    if (v.rangeUnderflow || v.rangeOverflow || v.stepMismatch) return 'El valor no es válido.';
    if (v.badInput) return 'Revisa el valor introducido.';
    return 'Revisa este campo.';
  }
  var formSeq = 0;
  function idErrorCampo(campo) {
    var form = campo.form;
    if (form && !form.id) form.id = 'nebak-form-' + (++formSeq);
    var base = (form && form.id) ? form.id : 'nebak-form';
    var name = campo.name || campo.id || 'campo';
    return base + '-' + name + '-error';
  }
  function limpiarErrorCampo(campo) {
    if (!campo) return;
    var id = campo.getAttribute('data-error-id');
    if (id) {
      var err = document.getElementById(id);
      if (err) err.remove();
    }
    campo.removeAttribute('aria-invalid');
    var desc = (campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== id; });
    if (desc.length) campo.setAttribute('aria-describedby', desc.join(' '));
    else campo.removeAttribute('aria-describedby');
    campo.removeAttribute('data-error-id');
  }
  function mostrarErrorCampo(campo, texto) {
    var id = idErrorCampo(campo);
    var err = document.getElementById(id);
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      err.id = id;
      err.setAttribute('role', 'alert');
      var label = campo.closest ? campo.closest('label') : null;
      if (label) label.appendChild(err);
      else if (campo.parentNode) campo.parentNode.insertBefore(err, campo.nextSibling);
    }
    err.textContent = texto;
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('data-error-id', id);
    var actuales = (campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (actuales.indexOf(id) === -1) actuales.push(id);
    campo.setAttribute('aria-describedby', actuales.join(' '));
  }
  function validarCampo(campo) {
    if (!campo || campo.disabled || campo.type === 'hidden' || campo.readOnly) return true;
    if (campo.getAttribute('data-nebak-hp') !== null || campo.name === 'website') return true;
    if (campo.checkValidity()) { limpiarErrorCampo(campo); return true; }
    mostrarErrorCampo(campo, mensajeCampo(campo));
    return false;
  }
  function validarFormulario(form) {
    var campos = Array.prototype.slice.call(form.querySelectorAll('input, select, textarea'));
    var primero = null;
    campos.forEach(function (campo) {
      if (!validarCampo(campo) && !primero) primero = campo;
    });
    if (primero) {
      try { primero.focus(); } catch (e) {}
      try { primero.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) {}
      return false;
    }
    return true;
  }
  function prepararValidacionFormulario(form) {
    if (!form || form.getAttribute('data-validacion-propia') === '1') return;
    form.setAttribute('data-validacion-propia', '1');
    form.noValidate = true;
    form.addEventListener('input', function (e) {
      var campo = e.target;
      if (campo && campo.getAttribute && campo.getAttribute('aria-invalid') === 'true') validarCampo(campo);
    });
    form.addEventListener('change', function (e) {
      var campo = e.target;
      if (campo && campo.getAttribute && campo.getAttribute('aria-invalid') === 'true') validarCampo(campo);
    });
  }

  // Los SDK de formularios (EmailJS y reCAPTCHA) se cargan solo cuando la
  // persona interactúa con un formulario, no en todas las visitas.
  var formsPreloaded = false;
  function preloadForms() {
    if (formsPreloaded) return;
    formsPreloaded = true;
    if (window.NebakFormsTransport && typeof window.NebakFormsTransport.preload === 'function') {
      try { window.NebakFormsTransport.preload(); } catch (_) {}
    }
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('form')) preloadForms();
  });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('[data-open-form],[data-form-type],[data-static-form] button[type="submit"]')) preloadForms();
  });

  // Year
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  // Mobile nav
  var nav = $('#siteNav');
  var toggle = $('.nav-toggle');
  function setNav(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
  }
  document.addEventListener('click', function (e) {
    if (!nav || !toggle) return;
    if (!nav.classList.contains('open')) return;
    if (nav.contains(e.target) || toggle.contains(e.target)) return;
    setNav(false);
  });

  // Dropdowns
  $$('.nav-dropdown > button').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var item = btn.closest('.nav-dropdown');
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      $$('.nav-dropdown.open').forEach(function (other) {
        if (other !== item) {
          other.classList.remove('open');
          var b = other.querySelector('button');
          if (b) b.setAttribute('aria-expanded', 'false');
        }
      });
    });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.nav-dropdown')) return;
    $$('.nav-dropdown.open').forEach(function (item) {
      item.classList.remove('open');
      var b = item.querySelector('button');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setNav(false);
      $$('.nav-dropdown.open').forEach(function (item) {
        item.classList.remove('open');
        var b = item.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
  });

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal on scroll (with stagger support via classes)
  var reveals = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else if (reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // Subtle interactive tilt for media/cards
  (function initTilt() {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    $$('.hero-media, .split-media .rounded-img, .impact-band').forEach(function (el) {
      if (el.dataset.tiltBound) return;
      el.dataset.tiltBound = '1';
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 3.5).toFixed(2) + 'deg) rotateY(' + (x * 4.5).toFixed(2) + 'deg) translateY(-2px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  })();

  // Dynamic adoption listings (cats/dogs) with search & filters
  (function initAdoptionListings() {
    var containers = $$('[data-adoption-list]');
    if (!containers.length) return;
    function norm(s){ return (s||'').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
    function imgPath(p){ if(!p) return ''; var s=String(p); if(s.indexOf('http://')===0 || s.indexOf('https://')===0 || s.indexOf('../')===0 || s.charAt(0)==='/') return s; return raizRelativa()+s; }
    function sameCat(a,b){ return norm(a) === norm(b); }
    function tagFlags(p){
      // Solo datos estructurados y etiquetas: nada de buscar en descripciones
      // o extractos, que dan lugar a badges y filtros confusos.
      var tagsTxt = norm((p.tags||[]).join(' '));
      var age = p.animal && p.animal.age;
      var ageTxt = norm(age && (typeof age === 'object' ? [age.label, age.value, age.unit].filter(Boolean).join(' ') : age));
      var t = norm([p.title || '', tagsTxt, ageTxt].join(' '));
      var saludEsp = !!(p.animal && p.animal.health && p.animal.health.specialNeeds === true);
      return {
        urgente: /urgent|urgente/.test(t),
        cachorro: /cachorr|gatit|\bbebes?\b/.test(t) || /\bmeses?\b/.test(ageTxt),
        adulto: /adult|senior/.test(t) || /\ba[nñ]os?\b/.test(ageTxt),
        especial: /necesidades especiales/.test(tagsTxt) || saludEsp ||
          /\b(cieg[oa]s?|tuert[oa]s?|neuron\w*|discapacidad(?:es)?|paralisis|epilepsia)\b/.test(t)
      };
    }
    var api = (typeof PublicacionesAPI !== 'undefined') ? PublicacionesAPI : null;
    if (!api) return;
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }
    var secciones = [];
    var faltaSeccion = false;
    containers.forEach(function(root){
      var c = root.getAttribute('data-adoption-list');
      var s = /gatos/i.test(c) ? 'gatos'
        : (/perros/i.test(c) ? 'perros'
        : (/otro/i.test(c) ? 'otros'
        : (/acogid/i.test(c) ? 'acogidas'
        : (/adoptad/i.test(c) ? 'adoptados'
        : (/caso externo/i.test(c) ? 'casosExternos'
        : (/grupo/i.test(c) ? 'grupos'
        : (/evento/i.test(c) ? 'eventos' : '')))))));

      if (!s) faltaSeccion = true;
      else if (secciones.indexOf(s) === -1) secciones.push(s);
    });
    var teniaCarga = containers.some(function (root) { return !!root.querySelector('.listing-loading'); });
    api.load(faltaSeccion ? undefined : secciones).then(function(){
      // El retraso solo tiene sentido si de verdad se muestra «Cargando datos».
      // Con las tarjetas prerenderizadas se evita el parpadeo.
      if (!teniaCarga) return null;
      return new Promise(function (resolve) { setTimeout(resolve, 600); });
    }).then(function(){
      var posts = api.getAllPosts();
      containers.forEach(function(root){
        var cat = root.getAttribute('data-adoption-list');
        var seccion = /gatos/i.test(cat) ? 'gatos'
          : (/perros/i.test(cat) ? 'perros'
          : (/otro/i.test(cat) ? 'otros'
          : (/acogid/i.test(cat) ? 'acogidas'
          : (/adoptad/i.test(cat) ? 'adoptados'
          : (/caso externo/i.test(cat) ? 'casosExternos'
          : (/grupo/i.test(cat) ? 'grupos'
          : (/evento/i.test(cat) ? 'eventos' : '')))))));

        var list = (seccion && typeof api.getPostsFor === 'function')
          ? api.getPostsFor(seccion)
          : posts.filter(function(p){ return sameCat(p.category, cat); });
        var search = document.querySelector('[data-adoption-search="'+cat+'"]');
        var filterSel = document.querySelector('[data-adoption-filter="'+cat+'"]');
        var chipsWrap = document.querySelector('[data-adoption-chips="'+cat+'"]');
        var meta = document.querySelector('[data-adoption-meta="'+cat+'"]');
        var state = { q:'', filter:'all', sort:'recent' };
        // Preselección por URL: ?origen=ayuntamiento|nebak (también acepta ?perfil=).
        try {
          var params = new URLSearchParams(window.location.search);
          var origenParam = norm(params.get('origen') || params.get('perfil') || '');
          if (/ayuntamiento|municipal/.test(origenParam)) state.filter = 'ayuntamiento';
          else if (/nebak|propio/.test(origenParam)) state.filter = 'nebak';
        } catch (e) {}
        function syncUrl() {
          try {
            if (!window.history || typeof window.history.replaceState !== 'function') return;
            var url = new URL(window.location.href);
            if (state.filter === 'ayuntamiento' || state.filter === 'nebak') {
              url.searchParams.set('origen', state.filter);
              url.searchParams.delete('perfil');
            } else {
              url.searchParams.delete('origen');
              url.searchParams.delete('perfil');
            }
            window.history.replaceState({}, '', url);
          } catch (e) {}
        }
        var taxonomyStatuses = null; // null = no cargado; [] = sin taxonomías
        var CHIP_KEYS = ['urgente','cachorro','adulto','especial'];

        // En las páginas de adopción el filtro de perfil se deriva del texto
        // (cachorros, adultos, urgente, necesidades especiales); las taxonomías
        // de estado del canal (en_adopcion, reservado...) no aportan aquí.
        var esAdopcion = /gatos|perros|otro/i.test(cat);
        var tipoTax = /grupo/i.test(cat) ? 'animal_grupo'
          : (/evento/i.test(cat) ? 'evento' : 'animal');
        if (esAdopcion) {
          taxonomyStatuses = [];
          renderChips();
        } else if (api.taxonomias) {
          api.taxonomias(tipoTax).then(function (res) {
            var data = (res && res.data) || res || {};
            var statuses = (data.status || data.statuses || []);
            if (Array.isArray(statuses) && statuses.length) {
              taxonomyStatuses = statuses;
              renderChips();
              render();
            }
          }).catch(function () { taxonomyStatuses = []; });
        }

        function renderChips() {
          if (!chipsWrap) return;
          var isTax = !!(taxonomyStatuses && taxonomyStatuses.length);
          var chips = [];
          function addChip(val, label) {
            var on = state.filter === val;
            chips.push('<button type="button" class="filter-chip' + (on ? ' is-active' : '') + '" data-filter="' + escAttr(val) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(label) + '</button>');
          }
          addChip('all', 'Todos');
          if (isTax) {
            taxonomyStatuses.forEach(function (st) {
              var val = (typeof st === 'string') ? st : (st.value || st.slug || st.label || '');
              var lab = (typeof st === 'string') ? st : (st.label || st.value || st.slug || '');
              if (!val) return;
              addChip(val, lab);
            });
          } else {
            addChip('nebak', 'Propios');
            addChip('ayuntamiento', 'Ayuntamiento');
            addChip('urgente', 'Urgente');
            addChip('cachorro', 'Cachorros');
            addChip('adulto', 'Adultos / Senior');
            addChip('especial', 'Necesidades especiales');
          }
          chipsWrap.innerHTML = chips.join('');
        }

        function render(){
          var q = String(state.q || '').trim();
          var filtered = list.filter(function(p){
            // Descartar publicaciones retiradas o redirigidas.
            if (p && (p.status === 'gone' || p.redirect)) return false;
            if (q) {
              if (window.NebakBusqueda && typeof window.NebakBusqueda.coincide === 'function') {
                if (!window.NebakBusqueda.coincide(p, q)) return false;
              } else {
                var text = norm([p.title,p.category,(p.tags||[]).join(' ')].join(' '));
                if (text.indexOf(norm(q)) === -1) return false;
              }
            }
            var isTax = !!(taxonomyStatuses && taxonomyStatuses.length);
            if (state.filter !== 'all') {
              if (isTax) {
                if (p.status !== state.filter) return false;
              } else if (state.filter === 'nebak' || state.filter === 'ayuntamiento') {
                if (origenDe(p) !== state.filter) return false;
              } else {
                var f = tagFlags(p);
                if (state.filter === 'urgente' && !f.urgente) return false;
                if (state.filter === 'cachorro' && !f.cachorro) return false;
                if (state.filter === 'adulto' && !f.adulto) return false;
                if (state.filter === 'especial' && !f.especial) return false;
              }
            }
            return true;
          });
          if (state.sort === 'name') filtered.sort(function(a,b){ return (a.title||'').localeCompare(b.title||'', 'es'); });
          else filtered.sort(function(a,b){ return String(b.date||b.publishedAt||'').localeCompare(String(a.date||a.publishedAt||'')); });
          if (meta) meta.textContent = filtered.length + ' caso' + (filtered.length===1?'':'s') + ' mostrado' + (filtered.length===1?'':'s');
          if (!filtered.length) {
            var emptyMsg = q
              ? 'No hay animales que coincidan con «' + esc(q) + '». Prueba con otro nombre, especie o raza.'
              : ((state.filter && state.filter !== 'all')
                ? 'No hay animales disponibles con este filtro. Prueba con «Todos».'
                : 'No hay animales disponibles en este momento.');
            root.innerHTML = '<div class="listing-empty">' + emptyMsg + '</div>';
            return;
          }
          root.innerHTML = filtered.map(function(p){
            var cNorm = norm(cat);
            var from = (cNorm.indexOf('gatos') !== -1) ? 'gatos'
              : (cNorm.indexOf('perros') !== -1 ? 'perros'
              : (cNorm.indexOf('otro') !== -1 ? 'otros'
              : (cNorm.indexOf('grupo') !== -1 ? 'grupos'
              : (cNorm.indexOf('evento') !== -1 ? 'eventos'
              : (cNorm.indexOf('acogid') !== -1 ? 'acogidas'
              : (cNorm.indexOf('adoptad') !== -1 ? 'adoptados'
              : (cNorm.indexOf('caso externo') !== -1 ? 'casosExternos' : 'historias')))))));

            var href = fichaUrl(p, from);
            var img = imgPath(p.image);
            var flags = tagFlags(p);
            var badges = [];
            if (p.featured) badges.push('Destacado');
            if ((p.foster && p.foster.active) || (p.animal && p.animal.foster && p.animal.foster.active)) badges.push('En acogida');
            if (flags.urgente) badges.push('Urgente');
            if (flags.cachorro) badges.push('Cachorro');
            if (flags.especial) badges.push('Necesidades especiales');
            var metaFallback = (seccion === 'otros' && p.animal && p.animal.species) ? p.animal.species : (p.category || 'Adopción');
            var badgeHtml = badges.length ? '<p class="meta">' + badges.join(' · ') + '</p>' : '<p class="meta">' + esc(metaFallback) + '</p>';
            var factsTxt = datosAnimalTexto(p);
            var iconHtml = ((p.animal || p.group) && window.NebakIconos) ? window.NebakIconos.icono(p, 'listing-card-icon') : '';
            return '<article class="card listing-card reveal is-visible">' +
              (img ? '<a href="'+href+'"><img src="'+img+'" alt="'+escAttr(p.title||'Animal en adopción')+'" loading="lazy" onerror="window.__nebakImgFallback(this)"></a>' : '') +
              '<div class="card-body">' + insigniasHTML(p) + badgeHtml +
              '<h3>' + iconHtml + '<span>' + esc(p.title||'') + '</span></h3>' +
              (factsTxt ? '<p class="listing-facts">' + esc(factsTxt) + '</p>' : '') +
              '<a class="card-link" href="'+href+'">Ver ficha →</a></div></article>';
          }).join('');
        }

        if (search) {
          search.addEventListener('focus', function () {
            cargarBusqueda().then(function () {
              if ((search.value || '').trim()) { state.q = search.value || ''; render(); }
            });
          });
          search.addEventListener('input', function(){ state.q = search.value || ''; render(); });
        }
        if (filterSel) filterSel.addEventListener('change', function(){ state.sort = filterSel.value || 'recent'; render(); });
        // Delegación para chips (estáticos o dinámicos por taxonomías).
        if (chipsWrap) {
          chipsWrap.addEventListener('click', function (e) {
            var btn = e.target && e.target.closest ? e.target.closest('[data-filter]') : null;
            if (!btn || !chipsWrap.contains(btn)) return;
            $$('.filter-chip', chipsWrap).forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
            btn.classList.add('is-active'); btn.setAttribute('aria-pressed', 'true');
            state.filter = btn.getAttribute('data-filter') || 'all';
            render();
            syncUrl();
          });
        }
        // Render inicial de chips (fallback) y luego taxonomías.
        renderChips();
        render();
      });
    }).catch(function(){
      containers.forEach(function(root){
        if (root.querySelector('.listing-card')) return;
        root.innerHTML = '<div class="listing-empty">No se pudo cargar el listado ahora mismo. Puedes escribirnos en <a href="' + raizRelativa() + 'contacto/">contacto</a>.</div>';
      });
    });
  })();

  // Modal de origen (páginas de adopción): Propios / Ayuntamiento / Todos,
  // aplicado por defecto al listado de la página actual.
  (function initOriginPicker() {
    var modal = $('#originPicker');
    var openBtn = $('[data-origin-picker-open]');
    if (!modal || !openBtn) return;
    var chipsWrap = $('[data-adoption-chips]');

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    }

    openBtn.addEventListener('click', function () {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    });

    $$('[data-origin-pick]', modal).forEach(function (b) {
      b.addEventListener('click', function () {
        var val = b.getAttribute('data-origin-pick');
        // Aplicar el filtro haciendo clic en el chip correspondiente del listado.
        if (chipsWrap) {
          var target = chipsWrap.querySelector('[data-filter="' + val + '"]');
          if (target) target.click();
        }
        close();
      });
    });

    $$('[data-origin-picker-close]', modal).forEach(function (b) { b.addEventListener('click', close); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });
  })();

  // Redirección a otra especie con filtro de origen por defecto (estilo inicio).
  // Botones [data-species-to] abren un modal de origen; al elegir, navegan a
  // la página de esa especie con ?origen=nebak|ayuntamiento (o sin filtro si
  // se elige Todos), y el listado de destino aplica el filtro por defecto.
  (function initSpeciesOriginRedirect() {
    var modal = $('#speciesOriginModal');
    var triggers = $$('[data-species-to]');
    if (!modal || !triggers.length) return;
    var targetEl = modal.querySelector('#speciesOriginTarget');

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    }

    var prefijo = raizRelativa();
    var base = {
      perros: prefijo + 'perros-en-adopcion/',
      gatos: prefijo + 'gatos-en-adopcion/',
      otros: prefijo + 'otros-en-adopcion/'
    };
    var currentTarget = '';

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTarget = btn.getAttribute('data-species-to') || '';
        if (targetEl) targetEl.textContent = currentTarget;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
      });
    });

    $$('[data-species-origin]', modal).forEach(function (b) {
      b.addEventListener('click', function () {
        var origin = b.getAttribute('data-species-origin');
        var url = base[currentTarget] || prefijo;
        if (origin === 'nebak' || origin === 'ayuntamiento') url += '?origen=' + origin;
        window.location.href = url;
      });
    });

    $$('[data-species-origin-close]', modal).forEach(function (b) { b.addEventListener('click', close); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });
  })();

  // Modal de adopción (inicio): especie -> origen y salto a la página filtrada.
  (function initAdoptionPicker() {
    var modal = $('#adoptionPicker');
    var triggers = $$('[data-adoption-open]');
    if (!modal || !triggers.length) return;
    var dialog = modal.querySelector('.form-modal-dialog');
    var title = modal.querySelector('#adoptionPickerTitle');
    var kicker = modal.querySelector('#adoptionPickerKicker');
    var steps = {
      species: modal.querySelector('[data-picker-step="species"]'),
      origin: modal.querySelector('[data-picker-step="origin"]')
    };
    if (!dialog || !title || !steps.species || !steps.origin) return;
    var speciesLabel = modal.querySelector('[data-picker-species-label]');
    var speciesBtns = $$('[data-picker-species]', modal);
    var originBtns = $$('[data-picker-origin]', modal);
    var backBtn = modal.querySelector('[data-picker-back]');
    var base = {
      gatos: 'gatos-en-adopcion/',
      perros: 'perros-en-adopcion/',
      otros: 'otros-en-adopcion/'
    };
    var nombres = { gatos: 'gatos', perros: 'perros', otros: 'otros' };
    var species = 'gatos';
    var lastFocus = null;

    function show(step) {
      Object.keys(steps).forEach(function (k) { steps[k].hidden = (k !== step); });
      if (step === 'origin') {
        title.textContent = '¿De dónde quieres verlos?';
        if (kicker) kicker.textContent = 'Adopción · ' + nombres[species];
        if (speciesLabel) speciesLabel.textContent = nombres[species];
      } else {
        title.textContent = '¿Qué animales quieres ver?';
        if (kicker) kicker.textContent = 'Adopción';
      }
      var first = steps[step].querySelector('button, a[href]');
      if (first) try { first.focus(); } catch (e) {}
    }

    function open(speciesKey, trigger) {
      species = base[speciesKey] ? speciesKey : 'gatos';
      lastFocus = trigger || document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      show(speciesKey ? 'origin' : 'species');
    }

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
    }

    function goTo(origin) {
      var url = base[species] || 'gatos-en-adopcion/';
      if (origin === 'nebak' || origin === 'ayuntamiento') url += '?origen=' + origin;
      window.location.href = url;
    }

    triggers.forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        open(el.getAttribute('data-species') || '', el);
      });
    });
    speciesBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-picker-species');
        if (base[key]) species = key;
        show('origin');
      });
    });
    originBtns.forEach(function (b) {
      b.addEventListener('click', function () { goTo(b.getAttribute('data-picker-origin')); });
    });
    if (backBtn) backBtn.addEventListener('click', function () { show('species'); });
    $$('[data-picker-close]', modal).forEach(function (b) { b.addEventListener('click', close); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var foco = $$('button, a[href]', dialog).filter(function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
      if (!foco.length) return;
      var first = foco[0], last = foco[foco.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  })();

  // Simple carousel
  $$('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.carousel-track');
    var slides = $$('.carousel-slide', root);
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var dotsWrap = root.querySelector('.carousel-dots');
    if (!track || !slides.length) return;
    var index = 0;
    var perView = 1;
    var timer = null;

    function calcPerView() {
      var w = root.clientWidth || window.innerWidth;
      perView = w >= 1100 ? 3 : (w >= 800 ? 2 : 1);
      return perView;
    }
    function maxIndex() { return Math.max(0, slides.length - calcPerView()); }
    function renderDots() {
      if (!dotsWrap) return;
      var count = maxIndex() + 1;
      dotsWrap.innerHTML = '';
      for (var i = 0; i < count; i++) {
        (function (i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'carousel-dot' + (i === index ? ' active' : '');
          b.setAttribute('aria-label', 'Ir al grupo ' + (i + 1));
          b.addEventListener('click', function () { go(i); });
          dotsWrap.appendChild(b);
        })(i);
      }
    }
    function update() {
      var pv = calcPerView();
      if (index > maxIndex()) index = maxIndex();
      var pct = (100 / pv) * index;
      track.style.transform = 'translateX(-' + pct + '%)';
      if (dotsWrap) {
        $$('.carousel-dot', dotsWrap).forEach(function (d, i) { d.classList.toggle('active', i === index); });
      }
    }
    function go(i) { index = Math.min(Math.max(0, i), maxIndex()); update(); }
    function step(dir) { go(index + dir); }
    function start() { if (reduced || slides.length <= calcPerView()) return; stop(); timer = window.setInterval(function(){ go(index >= maxIndex() ? 0 : index + 1); }, 4500); }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    if (prev) prev.addEventListener('click', function () { step(-1); start(); });
    if (next) next.addEventListener('click', function () { step(1); start(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', start);
    window.addEventListener('resize', function () { renderDots(); update(); });
    renderDots(); update(); start();
  });

  // Typed contact/form modal system (conceptos para clasificación de email)
  var NebakForms = (function () {
    var modal, dialog, titleEl, introEl, formEl, successEl, conceptEl, pageEl, lastFocus;
    var typeAliases = { adopt: 'adopcion-animal', acoge: 'acogida', donar: 'donaciones' };
    var types = {
      'contacto-general': { title: 'Contacto general', intro: 'Cuéntanos en qué podemos ayudarte y te responderemos lo antes posible.', subject: 'Contacto general', fields: ['asunto','mensaje'], success: 'Gracias por tu mensaje. Hemos registrado tu consulta general.' },
      'donaciones': { title: 'Consulta sobre donaciones', intro: 'Resuelve tus dudas sobre cómo colaborar con Nebak.', subject: 'Consulta sobre donaciones', fields: ['tipo_donacion','mensaje'], success: 'Gracias por tu interés en donar. Te responderemos con la información solicitada.' },
      'acogida': { title: 'Solicitud de acogida', intro: 'Ofrecer una casa de acogida es un paso muy valioso. Cuéntanos tu situación.', subject: 'Solicitud de acogida', fields: ['tipo_acogida','duracion','convivencia','mensaje'], success: 'Gracias por tu interés en acoger. Te contactaremos lo antes posible.' },
      'adopcion-animal': { title: 'Consulta de adopción', intro: 'Pregúntanos por este animal y te orientaremos sobre el proceso de adopción.', subject: 'Consulta de adopción', fields: ['animal','mensaje'], success: 'Gracias por tu interés en adoptar. Te responderemos con más información.' },
      'consulta-animal': { title: 'Consulta sobre un caso', intro: 'Escríbenos sobre este caso y te daremos más información.', subject: 'Consulta sobre un caso', fields: ['animal','mensaje'], success: 'Gracias por tu consulta. Te responderemos lo antes posible.' },
      'socio': { title: 'Hacerme socio/a', intro: 'Solicita información para hacerte socio/a de Nebak.', subject: 'Solicitud de socio/a', fields: ['modalidad_socio','mensaje'], success: 'Gracias por tu interés en hacerte socio/a. Te contactaremos pronto.' }
    };
    function esc(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function pageName(){ try { return document.title || location.pathname; } catch(e){ return ''; } }
    function ensure() {
      if (modal) return modal;
      modal = document.createElement('div');
      modal.className = 'form-modal';
      modal.id = 'nebakFormModal';
      modal.setAttribute('aria-hidden','true');
      modal.innerHTML = ''+
        '<div class="form-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="nebakFormTitle">'+
          '<div class="form-modal-header">'+
            '<div class="form-modal-header-copy"><p class="eyebrow" id="nebakFormConcept">Formulario</p><h2 id="nebakFormTitle">Contacto</h2></div>'+
            '<button type="button" class="form-modal-close" data-form-close aria-label="Cerrar formulario"><span aria-hidden="true">&times;</span></button>'+
          '</div>'+
          '<div class="form-modal-body">'+
            '<p id="nebakFormIntro" class="form-modal-intro"></p>'+
            '<form id="nebakModalForm" novalidate>'+
              '<input type="hidden" name="form_type" id="nebakFormType">'+
              '<input type="hidden" name="concepto" id="nebakFormConceptValue">'+
              '<input type="hidden" name="origen_pagina" id="nebakFormPage">'+
              '<input type="hidden" name="animal_slug" id="nebakAnimalSlug">'+
              '<div class="form-modal-grid" id="nebakFormFields"></div>'+
              '<div class="actions form-modal-actions"><button class="btn btn-primary" type="submit">Enviar</button><button class="btn btn-secondary" type="button" data-form-close>Cancelar</button></div>'+
              '<p class="form-success" id="nebakFormSuccess" role="status"></p>'+
              '<p class="form-note">Formulario de contacto: incluimos el tipo de consulta y el contexto de la página para clasificar tu mensaje.</p>'+
            '</form>'+
          '</div>'+
        '</div>';
      document.body.appendChild(modal);
      dialog = modal.querySelector('.form-modal-dialog');
      titleEl = modal.querySelector('#nebakFormTitle');
      introEl = modal.querySelector('#nebakFormIntro');
      formEl = modal.querySelector('#nebakModalForm');
      prepararValidacionFormulario(formEl);
      if (window.NebakFormsTransport && typeof window.NebakFormsTransport.installHoneypots === 'function') {
        window.NebakFormsTransport.installHoneypots(formEl);
      }
      successEl = modal.querySelector('#nebakFormSuccess');
      conceptEl = modal.querySelector('#nebakFormConcept');
      pageEl = modal.querySelector('#nebakFormPage');
      modal.addEventListener('click', function(e){ if (e.target === modal) close(); });
      $$('[data-form-close]', modal).forEach(function(b){ b.addEventListener('click', close); });
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });
      formEl.addEventListener('submit', function(e){
        e.preventDefault();
        if (!validarFormulario(formEl)) return;
        var btn = formEl.querySelector('button[type="submit"]');
        var orig = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
        formEl.setAttribute('aria-busy', 'true');
        var payload = {};
        new FormData(formEl).forEach(function(v,k){ payload[k]=v; });
        window.__nebakLastFormPayload = payload; // preparado para integración email/backend
        function restore() {
          if (btn) { btn.disabled = false; btn.textContent = orig || 'Enviar'; }
          formEl.removeAttribute('aria-busy');
        }
        function ok(result) {
          formEl.reset();
          modal.querySelector('#nebakFormType').value = payload.form_type || '';
          modal.querySelector('#nebakFormConceptValue').value = payload.concepto || '';
          modal.querySelector('#nebakFormPage').value = payload.origen_pagina || pageName();
          modal.querySelector('#nebakAnimalSlug').value = payload.animal_slug || '';
          restore();
          showFormStatus(successEl, (types[payload.form_type] && types[payload.form_type].success) || 'Gracias. Hemos recibido tu mensaje.', false);
          if (typeof showToast === 'function') {
            showToast(result && result.simulated ? ('Solicitud registrada (' + (payload.concepto || payload.form_type || 'formulario') + ')') : 'Mensaje enviado correctamente');
          }
        }
        function fail(err) {
          restore();
          showFormStatus(successEl, formErrorMessage(err), true);
        }
        submitFormPayload(payload).then(ok, fail);
      });
      formEl.addEventListener('input', function(){ clearFormStatus(successEl); });
      return modal;
    }
    function fieldHtml(name, ctx, cfg) {
      var v = function(k){ return esc((ctx && ctx[k]) || ''); };
      var animalRO = ctx && (ctx.animal || ctx.animal_name) ? ' readonly' : '';
      switch(name) {
        case 'nombre': return '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>';
        case 'email': return '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>';
        case 'telefono': return '<label>Teléfono<input type="tel" name="telefono" maxlength="50" autocomplete="tel"></label>';
        case 'asunto': return '<label>Asunto<input type="text" name="asunto" maxlength="250" value="'+esc((ctx&&ctx.subject)||cfg.subject||'')+'"></label>';
        case 'tipo_donacion': return '<label>Tipo de consulta de donación *<select name="tipo_donacion" required><option value="">Selecciona una opción</option><option>Donación puntual / transferencia</option><option>Teaming (1 €/mes)</option><option>Hacerme socio/a o cuota</option><option>Donación de material</option><option>Dudas generales sobre donaciones</option><option>Otra colaboración</option></select></label>';
        case 'modalidad_socio': return '<label>Modalidad *<select name="modalidad_socio" required><option value="">Selecciona una opción</option><option>5 €/mes</option><option>60 €/año</option><option>Quiero información</option></select></label>';
        case 'tipo_acogida': return '<label>Tipo de acogida<input type="text" name="tipo_acogida" placeholder="Gato, perro, cachorro, urgencia, cuidados..."></label>';
        case 'duracion': return '<label>Tiempo disponible<input type="text" name="duracion" placeholder="Semanas, meses, según necesidad..."></label>';
        case 'convivencia': return '<label>Convivencia<input type="text" name="convivencia" placeholder="Otros animales, niños, vivienda, etc."></label>';
        case 'animal': return '<label>Animal / caso<input type="text" name="animal" value="'+v('animal')+v('animal_name')+'" placeholder="Nombre del animal o caso"'+animalRO+'></label>';
        case 'mensaje': return '<label>Mensaje *<textarea name="mensaje" required placeholder="'+esc((ctx&&ctx.placeholder)||'Cuéntanos los detalles...')+'">'+esc((ctx&&ctx.message)||'')+'</textarea></label>';
        default: return '';
      }
    }
    function fieldsFor(cfg, ctx) {
      var list = ['nombre','email','telefono'].concat(cfg.fields || ['mensaje']);
      // de-dup keep order
      var seen={}, out=[];
      list.forEach(function(f){ if(!seen[f]){ seen[f]=1; out.push(f); } });
      return out.map(function(f){ return fieldHtml(f, ctx, cfg); }).join('');
    }
    function open(type, ctx) {
      ensure();
      preloadForms();
      ctx = ctx || {};
      type = typeAliases[type] || type;
      var cfg = types[type] || types['contacto-general'];
      var concept = (ctx.concept || cfg.subject || type);
      titleEl.textContent = cfg.title;
      introEl.textContent = ctx.intro || cfg.intro;
      conceptEl.textContent = concept;
      modal.querySelector('#nebakFormType').value = type;
      modal.querySelector('#nebakFormConceptValue').value = concept;
      modal.querySelector('#nebakFormPage').value = ctx.page || pageName();
      modal.querySelector('#nebakAnimalSlug').value = ctx.animal_slug || ctx.slug || '';
      modal.querySelector('#nebakFormFields').innerHTML = fieldsFor(cfg, ctx);
      if (successEl) successEl.classList.remove('show');
      lastFocus = document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden','false');
      document.body.classList.add('modal-open');
      var first = modal.querySelector('input:not([type="hidden"]), select, textarea, button');
      if (first) try { first.focus(); } catch(e){}
    }
    function close() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden','true');
      document.body.classList.remove('modal-open');
      if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch(e){}
    }
    function inferType(el) {
      var t = (el.getAttribute('data-form-type') || el.getAttribute('data-open-form') || '').toLowerCase();
      if (t) return t;
      return 'contacto-general';
    }
    document.addEventListener('click', function(e){
      var target = e.target;
      if (!target || !target.closest) return;
      // Los formularios incrustados en la página se rellenan directamente:
      // pulsar un campo o cualquier elemento dentro de un <form> no abre el modal.
      if (target.closest('form')) return;
      var trigger = target.closest('[data-open-form],[data-form-type]');
      if (!trigger) return;
      if (/^(FORM|INPUT|SELECT|TEXTAREA|LABEL|OPTION)$/.test(trigger.tagName)) return;
      if (trigger.closest('form')) return;
      if (trigger.tagName === 'A') e.preventDefault();
      var type = inferType(trigger);
      var ctx = {
        concept: trigger.getAttribute('data-form-concept') || '',
        subject: trigger.getAttribute('data-form-subject') || trigger.getAttribute('data-subject') || '',
        animal: trigger.getAttribute('data-animal') || '',
        animal_slug: trigger.getAttribute('data-animal-slug') || '',
        message: trigger.getAttribute('data-message') || '',
        placeholder: trigger.getAttribute('data-placeholder') || '',
        intro: trigger.getAttribute('data-form-intro') || '',
        page: pageName()
      };
      open(type, ctx);
    });
    return { open: open, close: close, types: types };
  })();
  window.NebakForms = NebakForms;

  // Contact/forms (static) with concept metadata
  $$('form[data-static-form]').forEach(function (form) {
    var success = form.querySelector('.form-success');
    var successText = success ? success.textContent : '';
    prepararValidacionFormulario(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validarFormulario(form)) return;
      var btn = form.querySelector('button[type="submit"], input[type="submit"]');
      var orig = btn ? (btn.textContent || btn.value) : '';
      if (btn) { btn.disabled = true; if (btn.textContent) btn.textContent = 'Enviando…'; else btn.value = 'Enviando…'; }
      form.setAttribute('aria-busy', 'true');
      var payload = {};
      try { new FormData(form).forEach(function(v,k){ payload[k]=v; }); } catch(_){}
      payload.form_type = form.getAttribute('data-form-type') || payload.form_type || 'formulario-estatico';
      payload.concepto = form.getAttribute('data-form-concept') || payload.concepto || payload.form_type;
      payload.origen_pagina = document.title || location.pathname;
      window.__nebakLastFormPayload = payload;
      function restore() {
        form.removeAttribute('aria-busy');
        if (!btn) return;
        btn.disabled = false;
        if (btn.textContent !== undefined && orig) btn.textContent = orig;
        else if (orig) btn.value = orig;
      }
      submitFormPayload(payload).then(function (result) {
        form.reset();
        // reset() vacía también los campos ocultos: se reponen para el siguiente envío.
        var typeInput = form.querySelector('input[name="form_type"]');
        var conceptInput = form.querySelector('input[name="concepto"]');
        if (typeInput) typeInput.value = payload.form_type;
        if (conceptInput) conceptInput.value = payload.concepto;
        restore();
        showFormStatus(success, successText, false);
        if (typeof showToast === 'function') {
          showToast(result && result.simulated ? ('Solicitud registrada (' + (payload.concepto || payload.form_type) + ')') : 'Mensaje enviado correctamente');
        }
      }, function (err) {
        restore();
        showFormStatus(success, formErrorMessage(err), true);
      });
    });
    form.addEventListener('input', function () {
      clearFormStatus(success);
    });
  });

  // Toast helper
  var toastEl = $('#toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  // Cookies (aviso informativo; solo almacenamiento técnico necesario)
  (function initCookies() {
    var CONSENT_KEY = 'nebak-cookie-consent-v2';
    var banner = $('#cookieBanner');
    if (!banner) return;

    function readConsent() {
      try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null'); } catch (e) { return null; }
    }
    // El chat flota sobre el aviso: se mide su altura real porque a 320 px
    // envuelve más líneas y en horizontal no cabe el hueco fijo que había.
    // `has-cookie` se sincroniza aquí (y no solo al mostrar/ocultar) para que
    // una extensión que oculte el aviso o un CSS que no cargue no dejen el chat
    // elevado sin banner visible.
    function syncCookieSpace() {
      var root = document.documentElement;
      // Fuerza un reflow para que los cambios de display (p. ej. al abrir/cerrar
      // el chat) se apliquen antes de medir; evita que has-cookie quede desfasado.
      void banner.offsetHeight;
      var visible = banner.classList.contains('is-visible');
      var h = visible ? Math.ceil(banner.getBoundingClientRect().height) : 0;
      document.body.classList.toggle('has-cookie', h > 0);
      if (h > 0) root.style.setProperty('--chat-cookie-space', (h + 12) + 'px');
      else root.style.removeProperty('--chat-cookie-space');
    }
    function showBanner() { banner.classList.add('is-visible'); banner.setAttribute('aria-hidden', 'false'); syncCookieSpace(); }
    function hideBanner() { banner.classList.remove('is-visible'); banner.setAttribute('aria-hidden', 'true'); syncCookieSpace(); }
    function saveConsent() {
      try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ necessary: true, analytics: false, marketing: false, ts: Date.now() })); } catch (e) {}
      hideBanner();
    }

    if (readConsent()) hideBanner(); else showBanner();
    if (typeof ResizeObserver === 'function') {
      try { new ResizeObserver(syncCookieSpace).observe(banner); } catch (e) {}
    }
    window.addEventListener('resize', syncCookieSpace);
    window.addEventListener('orientationchange', syncCookieSpace);
    window.__nebakSyncCookieSpace = syncCookieSpace;

    var accept = $('[data-cookie-accept]');
    var close = $('[data-cookie-close]');
    if (accept) accept.addEventListener('click', saveConsent);
    if (close) close.addEventListener('click', saveConsent);
  })();

  // Utilidades compartidas con el chat, que se carga bajo demanda.
  window.NebakCore = {
    $: $, $$: $$,
    raizRelativa: raizRelativa, fichaUrl: fichaUrl, datosAnimalTexto: datosAnimalTexto,
    submitFormPayload: submitFormPayload, formErrorMessage: formErrorMessage,
    showFormStatus: showFormStatus,
    validarCampo: validarCampo, validarFormulario: validarFormulario,
    prepararValidacionFormulario: prepararValidacionFormulario
  };

  // Chat: el código pesado se carga la primera vez que se pulsa el botón.
  var chatCargando = false;
  function cargarChat() {
    if (window.NebakChat || chatCargando) return;
    chatCargando = true;
    cargarBusqueda().catch(function () {});
    var s = document.createElement('script');
    s.src = raizRelativa() + 'js/chat.js?v=1';
    s.async = true;
    s.onload = function () {
      chatCargando = false;
      if (window.NebakChat && typeof window.NebakChat.init === 'function') window.NebakChat.init();
    };
    s.onerror = function () { chatCargando = false; window.__nebakAbrirChatPendiente = false; };
    document.body.appendChild(s);
  }
  (function initChatLoader() {
    var toggle = $('#chatToggle');
    if (!toggle) return;
    toggle.addEventListener('click', function (e) {
      if (window.NebakChat) return;
      e.preventDefault();
      window.__nebakAbrirChatPendiente = true;
      cargarChat();
    });
  })();
})();
