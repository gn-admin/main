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
  function extractoPost(post, max) {
    var raw = String((post && post.excerpt) || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    var limit = max || 140;
    if (raw.length <= limit) return raw;
    var cut = raw.slice(0, limit);
    var sp = cut.lastIndexOf(' ');
    if (sp > limit * 0.6) cut = cut.slice(0, sp);
    return cut.replace(/[.,;:!?]+$/, '') + '…';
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
      var prefijo = href.match(/^(\.\.\/)+/);
      if (prefijo) return prefijo[0];
    }
    return '';
  }

  function fichaUrl(p, from) {
    if (p && p.urlEstatica) return raizRelativa() + p.urlEstatica;
    return 'post/?slug=' + encodeURIComponent(p.slug) + '&from=' + encodeURIComponent(from || 'historias');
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

  if (window.NebakFormsTransport && typeof window.NebakFormsTransport.preload === 'function') {
    try { window.NebakFormsTransport.preload(); } catch (_) {}
  }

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
      var t = norm([p.title,p.excerpt,p.content,p.contentHtml,(p.tags||[]).join(' ')].join(' '));
      // La etiqueta de necesidades especiales sale de la ficha (tag o salud),
      // nunca de palabras genéricas como «cuidados» o «momentos especiales».
      var tagsTxt = norm((p.tags||[]).join(' '));
      var saludEsp = !!(p.animal && p.animal.health && p.animal.health.specialNeeds === true);
      return {
        urgente: /urgent|urgente/.test(t),
        cachorro: /cachorr|gatit|beb[eé]|meses?/.test(t),
        adulto: /adult|senior|a[nñ]os?/.test(t) && !/meses?/.test(t),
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
    api.load(faltaSeccion ? undefined : secciones).then(function(){
      // Pequeño retraso para que el card "Cargando datos" sea visible
      // aunque el endpoint responda rápido (mejor UX).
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
                var text = norm([p.title,p.excerpt,p.category,(p.tags||[]).join(' ')].join(' '));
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
            var excerpt = extractoPost(p, 150);
            var iconHtml = ((p.animal || p.group) && window.NebakIconos) ? window.NebakIconos.icono(p, 'listing-card-icon') : '';
            return '<article class="card listing-card reveal is-visible">' +
              (img ? '<a href="'+href+'"><img src="'+img+'" alt="'+escAttr(p.title||'Animal en adopción')+'" loading="lazy" onerror="window.__nebakImgFallback(this)"></a>' : '') +
              '<div class="card-body">' + insigniasHTML(p) + badgeHtml +
              '<h3>' + iconHtml + '<span>' + esc(p.title||'') + '</span></h3>' +
              (factsTxt ? '<p class="listing-facts">' + esc(factsTxt) + '</p>' : '') +
              (excerpt ? '<p class="listing-excerpt">' + esc(excerpt) + '</p>' : '') +
              '<a class="card-link" href="'+href+'">Ver ficha →</a></div></article>';
          }).join('');
        }

        if (search) search.addEventListener('input', function(){ state.q = search.value || ''; render(); });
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
      containers.forEach(function(root){ root.innerHTML = '<div class="listing-empty">No se pudo cargar el listado ahora mismo. Puedes escribirnos en <a href="' + raizRelativa() + 'contacto/">contacto</a>.</div>'; });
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
        if (!formEl.checkValidity()) { formEl.reportValidity(); return; }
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
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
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

  // Cookies (banner + modal)
  (function initCookies() {
    var CONSENT_KEY = 'nebak-cookie-consent-v2';
    var banner = $('#cookieBanner');
    var modal = $('#cookieModal');
    var analyticsInput = $('#cookieAnalytics');
    var marketingInput = $('#cookieMarketing');
    if (!banner || !modal) return;

    function readConsent() {
      try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null'); } catch (e) { return null; }
    }
    function applyConsent(c) {
      if (analyticsInput) analyticsInput.checked = !!(c && c.analytics);
      if (marketingInput) marketingInput.checked = !!(c && c.marketing);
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
    function openModal() { applyConsent(readConsent() || { analytics: false, marketing: false }); modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); }
    function closeModal() { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }
    function saveConsent(c, msg) {
      try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {}
      hideBanner(); closeModal(); showToast(msg || 'Preferencias de cookies guardadas.');
    }

    var existing = readConsent();
    if (existing) applyConsent(existing); else showBanner();
    if (typeof ResizeObserver === 'function') {
      try { new ResizeObserver(syncCookieSpace).observe(banner); } catch (e) {}
    }
    window.addEventListener('resize', syncCookieSpace);
    window.addEventListener('orientationchange', syncCookieSpace);
    window.__nebakSyncCookieSpace = syncCookieSpace;

    var accept = $('[data-cookie-accept]');
    var options = $('[data-cookie-options]');
    var close = $('[data-cookie-close]');
    var save = $('[data-cookie-save]');
    var rejectAll = $('[data-cookie-reject-all]');
    var modalClose = $('[data-cookie-modal-close]');
    if (accept) accept.addEventListener('click', function () { saveConsent({ necessary: true, analytics: true, marketing: false, ts: Date.now() }, 'Cookies aceptadas.'); });
    if (options) options.addEventListener('click', openModal);
    if (close) close.addEventListener('click', function () { hideBanner(); });
    if (save) save.addEventListener('click', function () { saveConsent({ necessary: true, analytics: !!(analyticsInput && analyticsInput.checked), marketing: !!(marketingInput && marketingInput.checked), ts: Date.now() }); });
    if (rejectAll) rejectAll.addEventListener('click', function () { saveConsent({ necessary: true, analytics: false, marketing: false, ts: Date.now() }, 'Solo se usarán cookies necesarias.'); });
    if (modalClose) modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
  })();

  // Chat assistant with inline forms and animal search
  (function initChat() {
    var toggle = $('#chatToggle');
    var panel = $('#chatPanel');
    var close = $('#chatClose');
    var body = $('#chatBody');
    if (!toggle || !panel || !body) return;

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    var headTitle = panel.querySelector('.chat-head h3');
    if (headTitle) {
      if (!headTitle.id) headTitle.id = 'chatTitle';
      panel.setAttribute('aria-labelledby', headTitle.id);
    }
    toggle.setAttribute('aria-haspopup', 'dialog');
    var statusEl = panel.querySelector('.chat-status');
    var resetBtn = $('#chatReset');

    function setStatus(text) { if (statusEl) statusEl.textContent = text; }
    function focusPanel() {
      window.setTimeout(function () {
        var target = panel.querySelector('#chatAnimalSearch');
        if (!target) {
          target = $$('input:not([type="hidden"]), select, textarea, button', panel).filter(function (el) { return el.offsetParent !== null; })[0];
        }
        if (target) try { target.focus(); } catch (e) {}
      }, 30);
    }
    function syncCookieAfterToggle() { if (typeof window.__nebakSyncCookieSpace === 'function') { try { window.__nebakSyncCookieSpace(); } catch (e) {} } }
    function open() { panel.classList.add('is-open'); panel.setAttribute('aria-hidden','false'); toggle.setAttribute('aria-expanded','true'); document.body.classList.add('chat-open'); syncCookieAfterToggle(); focusPanel(); }
    function closeChat() { panel.classList.remove('is-open'); panel.setAttribute('aria-hidden','true'); toggle.setAttribute('aria-expanded','false'); document.body.classList.remove('chat-open'); syncCookieAfterToggle(); try { toggle.focus(); } catch (e) {} }

    var blogCache = null;
    function loadPosts(cb) {
      if (blogCache) { cb(blogCache); return; }
      if (typeof PublicacionesAPI === 'undefined') { cb([]); return; }
      PublicacionesAPI.load().then(function () {
        blogCache = PublicacionesAPI.getAllPosts();
        cb(blogCache);
      }).catch(function () { cb([]); });
    }
    function normalize(s) { return (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
    function imgPath(p){ if(!p) return ''; var s=String(p); if(s.indexOf('http://')===0 || s.indexOf('https://')===0 || s.indexOf('../')===0 || s.charAt(0)==='/') return s; return raizRelativa()+s; }

    function _composer() { return body.querySelector('.chat-composer'); }
    function _insertBeforeComposer(node) { var c = _composer(); if (c) body.insertBefore(node, c); else body.appendChild(node); }
    function avatarMini() {
      var navidad = !!(window.NebakNavidad && typeof window.NebakNavidad.activa === 'function' && window.NebakNavidad.activa());
      var file = navidad ? 'nebi-navidad.svg' : 'nebi.svg';
      return '<span class="chat-avatar-mini" aria-hidden="true"><img class="chat-logo chat-logo-mini" src="' + raizRelativa() + 'assets/images/' + file + '" alt="" width="18" height="18" decoding="async"></span>';
    }

    function nowStr() {
      var d = new Date();
      return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    }
    function scrollToBottom() { try { body.scrollTop = body.scrollHeight; } catch (e) {} }
    function escHtml(v) {
      return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escAttr(v) { return escHtml(v).replace(/'/g, '&#39;'); }

    // Estado de la conversación.
    var convState = {
      gen: 0,              // se incrementa al reiniciar: invalida respuestas pendientes
      lastSearch: { query: '', filter: '' },
      pendingForm: null,   // { type, step, data }
      lastSuggestion: null // { type, label, ctx }
    };

    // Mensaje del hilo: burbuja con avatar del asistente o burbuja del usuario.
    function appendMsg(html, role, opts) {
      opts = opts || {};
      var msg = document.createElement('div');
      msg.className = 'chat-msg' + (role === 'user' ? ' user' : '');
      if (opts.ts !== false) {
        msg.setAttribute('data-ts', nowStr());
      }
      if (role === 'bot' && opts.announce) {
        msg.setAttribute('aria-live', 'polite');
      }
      msg.innerHTML = (role === 'user' ? '' : avatarMini()) +
        '<span class="chat-msg-body">' + html + '</span>' +
        (opts.ts !== false ? '<span class="chat-ts">' + nowStr() + '</span>' : '');
      _insertBeforeComposer(msg);
      scrollToBottom();
      return msg;
    }

    // Bloque suelto (chips, resultados, opciones) alineado bajo la burbuja.
    function appendBlock(html) {
      var wrap = document.createElement('div');
      wrap.innerHTML = html;
      while (wrap.firstChild) _insertBeforeComposer(wrap.firstChild);
      scrollToBottom();
    }

    function setComposerBusy(busy) {
      var btn = $('#chatSearchBtn');
      // El input sigue activo: se puede escribir mientras el bot contesta.
      if (btn) btn.disabled = !!busy;
    }

    // Indicador "escribiendo…": cada respuesta posee su propio nodo.
    var pendingReplies = 0;
    function beginReply() {
      pendingReplies++;
      setComposerBusy(true);
      setStatus('Escribiendo…');
      var node = document.createElement('div');
      node.className = 'chat-msg chat-typing';
      node.innerHTML = avatarMini() + '<span class="chat-msg-body"><span class="chat-dots" aria-label="Escribiendo"><span></span><span></span><span></span></span></span>';
      _insertBeforeComposer(node);
      scrollToBottom();
      return node;
    }
    function endReply(node) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
      pendingReplies = Math.max(0, pendingReplies - 1);
      if (!pendingReplies) setComposerBusy(false);
    }

    // Respuesta del asistente con retardo natural y escritura progresiva.
    function botSay(html, opts) {
      opts = opts || {};
      var node = beginReply();
      var gen = convState.gen;
      var delay = opts.delay || Math.min(1600, 500 + String(html || '').length * 5);
      window.setTimeout(function () {
        if (gen !== convState.gen) { endReply(node); return; }
        endReply(node);
        if (html) appendMsg(html, 'bot', { announce: opts.announce !== false, ts: opts.ts !== false });
        setStatus(opts.status || 'Listo para ayudarte');
        if (opts.then) opts.then();
        scrollToBottom();
      }, delay);
    }

    function chatForm(type) {
      convState.lastSuggestion = null;
      if (type === 'adopcion-animal') formAdopt();
      else if (type === 'acogida') formAcoge();
      else if (type === 'voluntariado') formVol();
      else if (type === 'donaciones') formDonar();
      else if (type === 'socio') formSocio();
      else formContact();
    }

    function quicksHtml() {
      return '<div class="chat-quick">' +
        '<button type="button" data-quick="adoptar">Adoptar</button>' +
        '<button type="button" data-quick="acoger">Acoger</button>' +
        '<button type="button" data-quick="voluntariado">Voluntariado</button>' +
        '<button type="button" data-quick="donar">Donar</button>' +
        '<button type="button" data-quick="socio">Socio/a</button>' +
        '<button type="button" data-quick="eventos">Eventos</button>' +
        '<button type="button" data-quick="historias">Historias</button>' +
      '</div>';
    }
    function pushQuicks() { appendBlock(quicksHtml()); }

    // Menú completo de formularios: se ofrece cuando la petición es ambigua.
    function pushFormQuicks() {
      appendBlock('<div class="chat-opts">' +
        '<button class="chat-opt" type="button" data-chat-form="adopcion-animal">Solicitud de adopción</button>' +
        '<button class="chat-opt" type="button" data-chat-form="acogida">Solicitud de acogida (formulario oficial)</button>' +
        '<button class="chat-opt" type="button" data-chat-form="voluntariado">Voluntariado (solicitud oficial)</button>' +
        '<button class="chat-opt" type="button" data-chat-form="donaciones">Consulta sobre donaciones</button>' +
        '<button class="chat-opt" type="button" data-chat-form="socio">Hacerme socio/a</button>' +
        '<button class="chat-opt" type="button" data-chat-form="contacto-general">Contacto</button>' +
      '</div>');
    }

    function ensureComposer() {
      if (_composer()) return;
      var composer = document.createElement('div');
      composer.className = 'chat-composer';
      composer.innerHTML = '<div class="chat-search"><input id="chatAnimalSearch" type="text" placeholder="Escribe tu consulta…" aria-label="Buscar publicaciones o escribir consulta" autocomplete="off"><button type="button" id="chatSearchBtn">Enviar</button></div>';
      body.appendChild(composer);
      var btn = $('#chatSearchBtn');
      var inp = $('#chatAnimalSearch');
      if (btn) btn.addEventListener('click', function () { routeIntent(inp ? inp.value : ''); });
      if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); routeIntent(inp.value || ''); } });
    }

    // Apertura del chat: nunca borra el historial si ya hay conversación.
    function homeView() {
      setStatus('Listo para ayudarte');
      ensureComposer();
      var hasHistory = body.querySelectorAll(':scope > .chat-msg').length > 0;
      if (!hasHistory) {
        convState.lastSearch = { query: '', filter: '' };
        convState.pendingForm = null;
        convState.lastSuggestion = null;
        appendMsg('<strong>Hola, soy Nebi ' + ((window.NebakIconos && window.NebakIconos.svgInline('saludo')) || '') + '</strong><br>Busco fichas de animales, grupos y casos, eventos e historias, y te paso el formulario o enlace oficial que necesites.', 'bot', { ts: false });
        var gen = convState.gen;
        window.setTimeout(function () {
          if (gen !== convState.gen) return;
          // Si el usuario ya escribió o abrió un formulario, no soltar la
          // bienvenida encima de la conversación.
          if (body.querySelector('.chat-msg.user, [data-chat-inline-form]')) return;
          botSay('Prueba con <strong>"Trufa"</strong>, <strong>"perro senior"</strong>, <strong>"evento"</strong>, <strong>"acogida"</strong> o <strong>"voluntariado"</strong>. Dime qué necesitas.', { then: pushQuicks });
        }, 700);
      }
      scrollToBottom();
      if (panel.classList.contains('is-open')) focusPanel();
    }

    // Reinicio explícito: vacía el hilo y vuelve a la bienvenida.
    function resetChat() {
      if (resetBtn) resetBtn.blur();
      convState.gen++;
      $$(':scope > *', body).forEach(function (n) { body.removeChild(n); });
      convState.lastSearch = { query: '', filter: '' };
      convState.pendingForm = null;
      convState.lastSuggestion = null;
      pendingReplies = 0;
      setComposerBusy(false);
      homeView();
      try { var inp = $('#chatAnimalSearch'); if (inp) inp.focus(); } catch (e) {}
    }

    // -------- Motor de intenciones --------
    function matchIntent(t) {
      // Devuelve {type, entities}
      if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|holi|que tal|saludos)$/.test(t)) return { type: 'saludo' };
      if (/^(gracias|grax|genial|perfecto|vale|de nada|muy bien|estupendo)$/.test(t)) return { type: 'agradecimiento' };
      if (/^(adios|hasta luego|chao|nos vemos|bye|adiós)$/.test(t)) return { type: 'despedida' };
      if (/^(no se|nose|ayuda|ayúdame|ayudame|duda|dudas|informacion|información|info|que puedo hacer|qué puedo hacer|que haces|qué haces|para que sirves|para qué sirves)$/.test(t)) return { type: 'ayuda' };

      var wantsForm = /\b(formulario|solicitud|rellenar|inscrib|apuntarme|apuntar|quiero me inscribo|quiero apuntar)\b/.test(t);
      var wantsTo = /(quiero|me gustaría|me gustaria|me interesa|necesito)\s+(adoptar|acoger|ser voluntari|ser socio|ser socia|colaborar|donar|hacerme socio)/.test(t);

      if (/adop/.test(t) && (wantsForm || wantsTo)) return { type: 'form-adopcion', entity: t };
      if (/acog/.test(t) && (wantsForm || wantsTo)) return { type: 'form-acogida' };
      if (/(volunt|colabor)/.test(t) && (wantsForm || wantsTo)) return { type: 'form-voluntariado', entity: t };
      if (/\b(socio|socia|socios|socias)\b/.test(t) && (wantsForm || wantsTo)) return { type: 'form-socio' };
      if (/\b(donar|donacion|donación|donaciones|donativo|donativos|teaming|bizum|material|cuota)\b/.test(t) && (wantsForm || wantsTo)) return { type: 'form-donaciones' };

      // "quiero adoptar un perro", "necesito un gato para adoptar", "busco una gata":
      // el usuario nombra un animal concreto junto al verbo de intención. Prioriza
      // el formulario de adopción/acogida sobre la búsqueda libre.
      if ((/quiero|necesito|me gustaría|me gustaria|me interesa|busco un|busco una|busco un/.test(t)) && /\b(perro|perra|gato|gata|animal|animales|perros|gatos)\b/.test(t)) {
        if (/adop/.test(t)) return { type: 'form-adopcion', entity: t };
        if (/acog/.test(t)) return { type: 'form-acogida' };
      }

      // Palabra suelta de intención: primero se busca, y solo si no hay
      // resultados se sugiere el formulario.
      var words = t.split(/\s+/).filter(Boolean);
      if (words.length === 1) {
        if (/^(adoptar|adopcion|adopción|adopciones|adoptados)$/.test(t)) return { type: 'buscar-adopcion' };
        if (/^(acoger|acogida|acogidas)$/.test(t)) return { type: 'buscar-acogida' };
        if (/^(voluntariado|voluntario|voluntaria)$/.test(t)) return { type: 'form-voluntariado' };
        if (/^(donar|donacion|donación|donaciones|teaming|bizum|material|cuota)$/.test(t)) return { type: 'form-donaciones' };
        if (/^(socio|socia|socios|socias)$/.test(t)) return { type: 'form-socio' };
        if (/^eventos?$/.test(t)) return { type: 'buscar-eventos' };
        if (/^historias?$/.test(t)) return { type: 'buscar-historias' };
        if (/^(contacto|contactar|escribir|consulta)$/.test(t)) return { type: 'form-contacto' };
      }

      // El usuario pide un formulario pero no queda claro cuál.
      // Pide ayuda o colaborar sin concretar: mostrar el menú de formularios.
      if (/\b(ayudar|ayudo|colaborar|colaboro|colaboracion)\b/.test(t)) return { type: 'form-ambiguo' };

      if (wantsForm || wantsTo) return { type: 'form-ambiguo' };

      return { type: 'buscar', query: t };
    }

    function sugerenciaForm(q, filtro, items) {
      var t = normalize(q || '');
      if (/acog/.test(t) || filtro === 'acogida') return { type: 'acogida', label: 'Formulario oficial de acogida' };
      if (/volunt|colabor/.test(t)) return { type: 'voluntariado', label: 'Solicitud oficial de voluntariado' };
      if (/socio/.test(t)) return { type: 'socio', label: 'Hacerme socio/a' };
      if (/donar|donacion|donación|donativo|teaming|bizum|cuota|material/.test(t)) return { type: 'donaciones', label: 'Consulta sobre donaciones' };
      if (/contact|consulta|duda|pregunta/.test(t)) return { type: 'contacto-general', label: 'Contacto' };
      if (filtro === 'eventos' || filtro === 'historias') return { type: 'contacto-general', label: 'Contacto' };
      if (filtro === 'adopcion') return { type: 'adopcion-animal', label: 'Solicitud de adopción' };
      // Si los resultados son fichas de animales, la oferta natural es adopción.
      var hayAnimales = (items || []).some(function (it) {
        var p = (it && it.post) || {};
        return /adop|acog|gato|perro|caso externo|grupo/.test(normalize((p.category || '') + ' ' + (p.type || '')));
      });
      if (hayAnimales) return { type: 'adopcion-animal', label: 'Solicitud de adopción' };
      return { type: 'contacto-general', label: 'Contacto' };
    }

    function resultUrl(post) {
      var c = normalize(post.category);
      var from = 'historias';
      if (post.type === 'evento' || (post.event && !post.animal)) from = 'eventos';
      else if (c.indexOf('gatos') !== -1) from = 'gatos';
      else if (c.indexOf('perros') !== -1) from = 'perros';
      else if (/adopcion|adopción|acogida|adoptados|caso externo|grupo/.test(c)) from = 'acogidas';
      return fichaUrl(post, from);
    }

    function filterChips(active) {
      var options = [['', 'Todos'], ['adopcion', 'Adopción'], ['gatos', 'Gatos'], ['perros', 'Perros'], ['nebak', 'Propios'], ['ayuntamiento', 'Ayuntamiento'], ['acogida', 'Acogida'], ['eventos', 'Eventos'], ['historias', 'Historias']];
      return '<div class="chat-quick chat-filters">' + options.map(function (o) {
        var on = (active || '') === o[0];
        return '<button type="button" data-chat-refilter="' + o[0] + '" class="' + (on ? 'is-active' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }

    function renderSearchResults(items, q, filtro) {
      convState.lastSearch.query = q || '';
      convState.lastSearch.filter = filtro || '';
      var s = sugerenciaForm(q, filtro, items);
      if (!items.length) {
        var vacio = q
          ? 'No he encontrado <strong>"' + escHtml(q) + '"</strong>. Puedes probar con otro nombre, especie o raza, o cambiar el filtro:'
          : 'No hay publicaciones en este apartado ahora mismo. Puedes cambiar el filtro o probar con otra consulta:';
        var empty = appendMsg(vacio, 'bot', { announce: true });
        empty.classList.add('chat-empty');
        appendBlock(filterChips(filtro));
        appendMsg('Si buscabas ayuda con esto, puedo abrirte el formulario correspondiente:', 'bot');
        appendBlock('<div class="chat-opts">' +
          '<button class="chat-opt" type="button" data-chat-form="' + s.type + '">' + escHtml(s.label) + '</button>' +
          '<button class="chat-opt" type="button" data-chat-form-menu>Ver todos los formularios</button>' +
        '</div>');
        convState.lastSuggestion = s;
        setStatus('Listo para ayudarte');
        scrollToBottom();
        return;
      }
      var rows = items.map(function (item) {
        var p = item.post || {};
        var img = imgPath(p.image);
        var facts = datosAnimalTexto(p);
        var meta = (facts ? [item.etiqueta, facts] : [item.etiqueta, p.category, p.dateFormatted]).filter(Boolean).join(' · ');
        var excerpt = extractoPost(p, 130);
        var iconHtml = ((p.animal || p.group) && window.NebakIconos) ? window.NebakIconos.icono(p, 'chat-result-icon') : '';
        var imgTag = img ? ('<img src="' + escHtml(img) + '" alt="" loading="lazy" onerror="this.hidden=true;this.parentElement.classList.add(&#39;no-img&#39;)">') : '';
        return '<div class="chat-result' + (img ? '' : ' no-img') + '">' +
          imgTag +
          '<div><h4>' + iconHtml + '<span>' + escHtml(p.title) + '</span></h4><p class="chat-result-meta">' + escHtml(meta) + '</p>' +
          (excerpt ? '<p class="chat-result-excerpt">' + escHtml(excerpt) + '</p>' : '') +
          '<a href="' + escHtml(resultUrl(p)) + '" data-chat-open-ficha>Ver ficha →</a></div>' +
        '</div>';
      }).join('');
      var count = items.length === 1 ? 'Mostrando 1 coincidencia' : 'Mostrando ' + items.length + ' coincidencias';
      appendMsg(count + (q ? ' para <strong>"' + escHtml(q) + '"</strong>' : '') + ':', 'bot');
      appendBlock(filterChips(filtro));
      appendBlock('<div class="chat-results">' + rows + '</div>');
      appendMsg('¿Te interesa alguno? Si buscabas otra cosa, puedo abrirte el formulario correspondiente.', 'bot');
      appendBlock('<div class="chat-opts">' +
        '<button class="chat-opt" type="button" data-chat-form="' + s.type + '">' + escHtml(s.label) + '</button>' +
      '</div>');
      convState.lastSuggestion = s;
      setStatus('Listo para ayudarte');
      scrollToBottom();
    }

    function doSearch(q, filtro, intro) {
      convState.lastSearch = { query: q || '', filter: filtro || '' };
      var node = beginReply();
      setStatus('Buscando…');
      var t0 = Date.now();
      var gen = convState.gen;
      loadPosts(function (posts) {
        var wait = Math.max(0, 650 - (Date.now() - t0));
        window.setTimeout(function () {
          if (gen !== convState.gen) { endReply(node); return; }
          endReply(node);
          if (intro) appendMsg(intro, 'bot');
          if (!posts || !posts.length) {
            var err = appendMsg('No he podido cargar las publicaciones ahora mismo. Puedes reintentar o abrir un formulario:', 'bot', { announce: true });
            err.classList.add('chat-empty');
            appendBlock('<div class="chat-opts">' +
              '<button class="chat-opt" type="button" data-chat-retry>Reintentar la búsqueda</button>' +
              '<button class="chat-opt" type="button" data-chat-form="adopcion-animal">Solicitud de adopción</button>' +
              '<button class="chat-opt" type="button" data-chat-form="acogida">Solicitud de acogida (formulario oficial)</button>' +
              '<button class="chat-opt" type="button" data-chat-form="voluntariado">Voluntariado (solicitud oficial)</button>' +
            '</div>');
            setStatus('Sin conexión');
            scrollToBottom();
            return;
          }
          var items = [];
          if (window.NebakBusqueda && typeof window.NebakBusqueda.buscar === 'function') {
            items = window.NebakBusqueda.buscar(posts, q, filtro);
          } else {
            var nq = normalize(q);
            items = posts.filter(function (p) {
              return !nq || (normalize(p.title) + ' ' + normalize(p.excerpt) + ' ' + normalize(p.category)).indexOf(nq) !== -1;
            }).slice(0, 8).map(function (p) { return { post: p, etiqueta: p.category || '' }; });
          }
          renderSearchResults(items, q, filtro);
        }, wait);
      });
    }

    function routeIntent(q) {
      var raw = (q || '').trim();
      var t = normalize(raw);
      var inp = $('#chatAnimalSearch');
      if (inp) inp.value = '';
      if (raw) appendMsg(escHtml(raw), 'user', { announce: true });
      if (!t) {
        if (inp) try { inp.focus(); } catch (e) {}
        botSay('Escribe un nombre, una especie o un tipo de publicación; por ejemplo <strong>"Trufa"</strong>, <strong>"gato"</strong>, <strong>"evento"</strong> o <strong>"acogida"</strong>.');
        return;
      }

      // Respuestas cortas sobre la última sugerencia (conversación natural).
      if (convState.lastSuggestion && /^(si|sii|claro|vale|ok|okey|perfecto|de acuerdo|adelante|me interesa|quiero|venga|por supuesto|hazlo)$/.test(t)) {
        var sug = convState.lastSuggestion;
        botSay('Perfecto, te paso la información de ' + escHtml(String(sug.label || 'contacto').toLowerCase()) + '.', { delay: 450, then: function () { chatForm(sug.type); } });
        return;
      }
      if (/^(no|nop|no gracias|otra cosa|nada|busco otra cosa|mejor no)$/.test(t)) {
        convState.lastSuggestion = null;
        botSay('Sin problema. ¿Qué más puedo buscar o abrirte?', { then: pushQuicks });
        return;
      }
      convState.lastSuggestion = null;

      var intent = matchIntent(t);

      if (intent.type === 'saludo') {
        botSay('¡Hola! ' + ((window.NebakIconos && window.NebakIconos.svgInline('saludo')) || '') + ' Soy Nebi, el asistente de Grupo Nebak. Puedo buscar animales en adopción o acogida, enseñarte eventos e historias, y pasarte el formulario o enlace oficial que necesites. ¿Qué te apetece?', { then: pushQuicks });
        return;
      }
      if (intent.type === 'agradecimiento') {
        botSay('¡A ti! Aquí sigo por si necesitas algo más.', { then: pushQuicks });
        return;
      }
      if (intent.type === 'despedida') {
        botSay('¡Hasta luego! Cuando quieras, aquí estaré para ayudarte. ' + ((window.NebakIconos && window.NebakIconos.svgInline('huella')) || ''));
        return;
      }
      if (intent.type === 'ayuda') {
        botSay('Puedo buscar animales en adopción o acogida, enseñarte eventos e historias, y pasarte el formulario o enlace oficial que necesites: adopción, donaciones, socio/a o contacto, y los formularios de acogida y voluntariado. Dime qué te interesa.', { then: pushQuicks });
        return;
      }

      if (intent.type === 'form-adopcion') {
        botSay('Perfecto, te abro la solicitud de adopción.', { delay: 550, then: function () { formAdopt(intent.entity || ''); } });
        return;
      }
      if (intent.type === 'form-acogida') {
        botSay('Perfecto, te dejo el formulario oficial de acogida.', { delay: 550, then: function () { formAcoge(); } });
        return;
      }
      if (intent.type === 'form-voluntariado') {
        botSay('El voluntariado nos ayuda en colonias, rescates, traslados y eventos. Te cuento los pasos y te dejo la solicitud oficial:', { delay: 550, then: function () { formVol(); } });
        return;
      }
      if (intent.type === 'form-socio') {
        botSay('Hacerte socio/a nos ayuda a seguir rescatando. Te dejo el formulario:', { delay: 550, then: function () { formSocio(); } });
        return;
      }
      if (intent.type === 'form-donaciones') {
        botSay('Gracias por tu interés en colaborar. Te explico las opciones y te abro la consulta:', { delay: 550, then: function () { formDonar(); } });
        return;
      }
      if (intent.type === 'form-contacto') {
        botSay('Escríbenos y te responderemos lo antes posible:', { delay: 550, then: function () { formContact(); } });
        return;
      }
      if (intent.type === 'buscar-adopcion') {
        doSearch('', 'adopcion', 'Te muestro los animales disponibles para adopción. Si no encuentras el que buscas, puedo abrirte la solicitud.');
        return;
      }
      if (intent.type === 'buscar-acogida') {
        doSearch('', 'acogida', 'Estas son las fichas en acogida. Si quieres ofrecer acogida, al final te dejo el formulario oficial.');
        return;
      }
      if (intent.type === 'buscar-eventos') {
        doSearch('', 'eventos', 'Estos son los eventos y actividades próximos:');
        return;
      }
      if (intent.type === 'buscar-historias') {
        doSearch('', 'historias', 'Aquí tienes nuestras historias:');
        return;
      }
      if (intent.type === 'form-ambiguo') {
        botSay('¿Qué necesitas? Puedo abrirte el formulario de adopción, donaciones, socio/a o contacto, o darte el enlace oficial de acogida y voluntariado:', { then: pushFormQuicks });
        return;
      }

      // Búsqueda libre con contexto.
      doSearch(raw, '');
    }

    // -------- Formularios por pasos (secuenciales) --------
    function buildStepFieldset(title, fieldsHtml, stepIndex, totalSteps, isLast) {
      var nav = '';
      if (stepIndex > 0) {
        nav += '<button type="button" class="chat-btn chat-btn-ghost" data-chat-step-prev>← Atrás</button> ';
      }
      if (!isLast) {
        nav += '<button type="button" class="chat-btn" data-chat-step-next>Siguiente →</button>';
      } else {
        nav += '<button class="chat-btn" type="submit">Enviar</button>';
      }
      nav += '<button class="chat-btn chat-btn-ghost" type="button" data-back>Cancelar</button>';
      return '<fieldset class="chat-form-step" data-chat-step="' + stepIndex + '"' + (stepIndex !== 0 ? ' style="display:none"' : '') + '>' +
        '<legend class="chat-form-step-title">Paso ' + (stepIndex + 1) + ' de ' + totalSteps + ': ' + escHtml(title) + '</legend>' +
        fieldsHtml +
        '<div class="chat-actions-row">' + nav + '</div>' +
        '</fieldset>';
    }

    function renderForm(title, intro, steps, successText, meta) {
      meta = meta || {};
      setStatus('Formulario abierto');
      appendMsg('<strong>' + escHtml(title) + '</strong><br>' + intro, 'bot');
      var formWrap = document.createElement('div');
      var total = steps.length;
      var fieldsHtml = steps.map(function (s, i) {
        return buildStepFieldset(s.title, s.fields, i, total, i === total - 1);
      }).join('');
      formWrap.innerHTML = '<form class="chat-form-inline" data-chat-inline-form>' +
        '<input type="hidden" name="form_type" value="' + escAttr(meta.form_type || 'chat') + '">' +
        '<input type="hidden" name="concepto" value="' + escAttr(meta.concepto || title) + '">' +
        '<input type="hidden" name="origen_pagina" value="' + escAttr(document.title || 'main') + '">' +
        fieldsHtml +
        '<p class="form-note">Usamos estos datos solo para responderte.</p></form>';
      var formEl = formWrap.querySelector('form');
      // Cerrar formularios previos.
      $$('[data-chat-inline-form]', body).forEach(function (old) {
        $$('input, textarea, select, button', old).forEach(function (n) { n.disabled = true; });
        old.classList.add('is-closed');
      });
      _insertBeforeComposer(formWrap);
      scrollToBottom();
      var f = formEl;
      if (f && window.NebakFormsTransport && typeof window.NebakFormsTransport.installHoneypots === 'function') {
        window.NebakFormsTransport.installHoneypots(f);
      }
      if (f) {
        var firstField = f.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
        if (firstField) try { firstField.focus(); } catch (e) {}
      }
      if (f) f.addEventListener('input', function () {
        var notice = $('.chat-form-error', body);
        if (notice) notice.remove();
      });
      // Enter avanza de paso en vez de enviar un formulario a medias.
      if (f) f.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || (e.target && e.target.tagName === 'TEXTAREA')) return;
        var step = e.target && e.target.closest ? e.target.closest('[data-chat-step]') : null;
        var next = step && step.querySelector('[data-chat-step-next]');
        if (next) { e.preventDefault(); next.click(); }
      });
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!f.checkValidity()) { f.reportValidity(); return; }
        var payload = {};
        try { new FormData(f).forEach(function (v, k) { payload[k] = v; }); } catch (_) { }
        window.__nebakLastFormPayload = payload;
        var btn = f.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
        f.setAttribute('aria-busy', 'true');
        submitFormPayload(payload).then(function () {
          $$('input, textarea, select, button', f).forEach(function (n) { n.disabled = true; });
          f.classList.add('is-closed');
          var ok = appendMsg(successText, 'bot', { announce: true });
          ok.setAttribute('role', 'status');
          pushQuicks();
          setStatus('Mensaje enviado');
          scrollToBottom();
          ok.tabIndex = -1;
          try { ok.focus(); } catch (e) {}
        }, function (err) {
          if (btn) { btn.disabled = false; btn.textContent = 'Enviar'; }
          f.removeAttribute('aria-busy');
          var notice = $('.chat-form-error', body);
          if (!notice) {
            notice = document.createElement('p');
            notice.className = 'chat-msg chat-empty chat-form-error';
            notice.tabIndex = -1;
            f.appendChild(notice);
          }
          showFormStatus(notice, formErrorMessage(err), true);
          try { notice.focus(); } catch (e) {}
        });
      });
    }

    function formAdopt(prefill) {
      var animal = (prefill && !/(adopt|form|solicitud|rellen)/i.test(prefill)) ? prefill : '';
      renderForm('Adopción', 'Cuéntanos tu interés y te contactamos. Puedes revisar el <a href="' + raizRelativa() + 'protocolo/">protocolo de adopción</a> antes de enviar.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' +
            '<label>Teléfono<input type="tel" name="telefono" maxlength="50" autocomplete="tel"></label>' },
          { title: 'Animal y mensaje', fields: '<label>¿Qué animal te interesa?<input type="text" name="animal" maxlength="120" placeholder="Nombre o tipo (gato/perro)" value="' + escAttr(animal) + '"></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Háblanos de tu hogar, experiencia y disponibilidad…"></textarea></label>' }
        ],
        '¡Gracias! Hemos recibido tu solicitud de adopción. Te responderemos lo antes posible.',
        { form_type: 'adopcion-animal', concepto: animal ? ('Consulta de adopción: ' + animal) : 'Solicitud de adopción' });
    }
    // Formularios oficiales externos: la acogida y el alta de voluntariado se
    // gestionan en Google Forms, así que el chat no duplica esos formularios.
    var urlFormAcogida = 'https://docs.google.com/forms/d/e/1FAIpQLSfRFiKU5k0mMDCXTgPgwrv-xd5dap6yF0wIJ4f9qWxxtvVjKQ/viewform';
    var urlFormVoluntariado = 'https://docs.google.com/forms/d/16COGCdUdT9y0BNer5t9HSKPHqounbgpGUJZ8CXQumP4/viewform';

    function formAcoge() {
      setStatus('Solicitud de acogida');
      botSay('La solicitud de acogida se hace en el formulario oficial. Rellénalo y te contactaremos para orientarte:<br>' +
        '<a class="chat-link" href="' + urlFormAcogida + '" target="_blank" rel="noopener noreferrer">Rellenar el formulario de acogida</a>');
    }
    function formVol() {
      // La solicitud oficial es la única entrada que el backend sincroniza con
      // el gestor de voluntariado. El chat no duplica el alta.
      setStatus('Solicitud de voluntariado');
      botSay('El alta de voluntariado se hace en tres pasos:<br>' +
        '<strong>1. Solicitud.</strong> Rellena el formulario oficial con tus datos, disponibilidad y la actividad que te interesa.<br>' +
        '<strong>2. Curso.</strong> Si encaja, recibirás un enlace personal para descargar, firmar y subir el documento del curso.<br>' +
        '<strong>3. Compromiso.</strong> Al validar el curso recibirás el enlace del compromiso; con él se completa el alta.<br>' +
        '<a class="chat-link" href="' + urlFormVoluntariado + '" target="_blank" rel="noopener noreferrer">Rellenar la solicitud oficial</a>');
    }
    function formContact(subject) {
      renderForm('Contacto', 'Escríbenos y te responderemos lo antes posible.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' +
            '<label>Teléfono<input type="tel" name="telefono" maxlength="50" autocomplete="tel"></label>' },
          { title: 'Mensaje', fields: '<label>Asunto<input type="text" name="asunto" maxlength="250" value="' + escAttr(subject) + '"></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Tu mensaje…"></textarea></label>' }
        ],
        '¡Gracias por tu mensaje! Te responderemos lo antes posible.',
        { form_type: 'contacto-general', concepto: subject || 'Contacto general' });
    }
    function formDonar() {
      renderForm('Donaciones', 'Cuéntanos qué tipo de colaboración te interesa y te enviamos la información.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' },
          { title: 'Tipo de consulta', fields: '<label>Tipo de consulta *<select name="tipo_donacion" required><option value="">Selecciona una opción</option><option>Donación puntual / transferencia</option><option>Teaming (1 €/mes)</option><option>Hacerme socio/a o cuota</option><option>Donación de material</option><option>Dudas generales sobre donaciones</option><option>Otra colaboración</option></select></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Cuéntanos qué necesitas saber…"></textarea></label>' }
        ],
        '¡Gracias por tu interés en donar! Te responderemos con la información solicitada.',
        { form_type: 'donaciones', concepto: 'Consulta sobre donaciones' });
    }
    function formSocio() {
      renderForm('Hacerme socio/a', 'Déjanos tus datos y te explicamos las modalidades de socio/a.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' },
          { title: 'Modalidad', fields: '<label>Modalidad *<select name="modalidad_socio" required><option value="">Selecciona una opción</option><option>5 €/mes</option><option>60 €/año</option><option>Quiero información</option></select></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Cuéntanos qué modalidad te interesa…"></textarea></label>' }
        ],
        '¡Gracias por tu interés en hacerte socio/a! Te contactaremos pronto.',
        { form_type: 'socio', concepto: 'Solicitud de socio/a' });
    }


    // Un solo oyente delegado: evita listeners duplicados al repintar el hilo.
    body.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-quick],[data-chat-form],[data-chat-form-menu],[data-chat-refilter],[data-chat-retry],[data-back],[data-chat-step-next],[data-chat-step-prev]') : null;
      if (!el || !body.contains(el)) return;
      var v;
      if (el.hasAttribute('data-chat-form-menu')) {
        botSay('Estos son los formularios disponibles. Elige el que necesites:', { then: pushFormQuicks });
        return;
      }
      if (el.hasAttribute('data-back')) {
        var form = el.closest('[data-chat-inline-form]');
        if (form) {
          $$('input, textarea, select, button', form).forEach(function (n) { n.disabled = true; });
          form.classList.add('is-closed');
        }
        botSay('Sin problema. ¿En qué más puedo ayudarte?', { then: pushQuicks });
        return;
      }
      if (el.hasAttribute('data-chat-step-next')) {
        var step = el.closest('[data-chat-step]');
        if (!step) return;
        // Validar campos visibles del paso actual.
        var fields = step.querySelectorAll('input, select, textarea');
        var valid = true;
        for (var i = 0; i < fields.length; i++) {
          if (!fields[i].checkValidity()) { fields[i].reportValidity(); valid = false; break; }
        }
        if (!valid) return;
        var idx = parseInt(step.getAttribute('data-chat-step'), 10);
        var form = el.closest('[data-chat-inline-form]');
        var next = form && form.querySelector('[data-chat-step="' + (idx + 1) + '"]');
        if (next) {
          step.style.display = 'none';
          next.style.display = '';
          var nf = next.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
          if (nf) try { nf.focus(); } catch (e2) {}
          scrollToBottom();
        }
        return;
      }
      if (el.hasAttribute('data-chat-step-prev')) {
        var stepP = el.closest('[data-chat-step]');
        if (!stepP) return;
        var idxP = parseInt(stepP.getAttribute('data-chat-step'), 10);
        var formP = el.closest('[data-chat-inline-form]');
        var prev = formP && formP.querySelector('[data-chat-step="' + (idxP - 1) + '"]');
        if (prev) {
          stepP.style.display = 'none';
          prev.style.display = '';
          var pf = prev.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
          if (pf) try { pf.focus(); } catch (e2) {}
          scrollToBottom();
        }
        return;
      }
      if ((v = el.getAttribute('data-quick')) !== null) { routeIntent(v); return; }
      if ((v = el.getAttribute('data-chat-form')) !== null) {
        appendMsg(escHtml(el.textContent || ''), 'user');
        var tipo = v;
        botSay('', { delay: 550, then: function () { chatForm(tipo); } });
        return;
      }
      if ((v = el.getAttribute('data-chat-refilter')) !== null) { doSearch(convState.lastSearch.query, v); return; }
      if (el.hasAttribute('data-chat-retry')) { doSearch(convState.lastSearch.query, convState.lastSearch.filter); return; }
    });

    toggle.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) closeChat();
      else { if (!body.firstChild) homeView(); open(); }
    });
    if (resetBtn) resetBtn.addEventListener('click', resetChat);
    if (close) close.addEventListener('click', closeChat);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) closeChat(); });
    // Mantener el foco dentro del diálogo mientras está abierto.
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !panel.classList.contains('is-open')) return;
      var focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])', panel).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (!e.target || e.target.isConnected === false) return;
      if (panel.contains(e.target) || toggle.contains(e.target)) return;
      // No cerrar con un clic fuera si hay un formulario abierto: se perderían los datos.
      if (panel.querySelector('[data-chat-inline-form]:not(.is-closed)')) return;
      closeChat();
    });
  })();
})();
