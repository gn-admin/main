(function () {
  'use strict';

  function raizRelativa() {
    var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
    if (link) {
      var href = link.getAttribute('href') || '';
      var prefijo = href.match(/^(\.\.\/)+/);
      if (prefijo) return prefijo[0];
    }
    return '';
  }

  window.__nebakImgFallback = function (el) { el.onerror = null; el.src = raizRelativa() + 'assets/images/brand/logo.jpg'; };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function postUrl(slug, from) {
    return raizRelativa() + 'post/?slug=' + encodeURIComponent(slug) + '&from=' + encodeURIComponent(from || 'historias');
  }

  // Preferimos la ficha estática cuando el prerender la generó (urlEstatica);
  // si no existe, mantenemos el enlace dinámico antiguo.
  function urlFicha(post, from) {
    if (post && post.urlEstatica) return raizRelativa() + post.urlEstatica;
    if (post && post.url && /^https?:\/\//i.test(post.url)) return post.url;
    return postUrl(post && post.slug, from);
  }

  function imgUrl(src) {
    var image = (typeof HistoriasAPI !== 'undefined' && HistoriasAPI.fallbackImage)
      ? HistoriasAPI.fallbackImage(src)
      : (src || 'assets/images/brand/logo.jpg');
    if (image && image.indexOf('http') !== 0 && image.indexOf('../') !== 0 && image.charAt(0) !== '/') {
      image = raizRelativa() + image;
    }
    return image;
  }

  function isExcludedCategory(cat) {
    var c = norm(cat).replace(/\./g, '').trim();
    if (!c) return false;
    if (c === 'sc') return true;
    if (c.indexOf('caso externo') !== -1) return true;
    if (c.indexOf('acogida') !== -1 || c.indexOf('acogidas') !== -1) return true;
    if (c.indexOf('gatos en adopcion') !== -1 || c.indexOf('perros en adopcion') !== -1) return true;
    if (c.indexOf('grupo') !== -1) return true;
    return false;
  }

  // Mapea una publicación a una de las categorías de Historias. El tipo manda
  // para finales felices y eventos; después decide la categoría pública.
  function storyType(post) {
    var c = norm(post && post.category);
    var ty = norm(post && post.type);
    var t = norm((post && post.title) || '');
    if (ty === 'final_feliz') return 'adopted';
    if (ty === 'evento' || /^eventos?$/.test(c)) return 'evento';
    if (/prensa|entrevista|periodic|noticia|radio/.test(c)) return 'prensa';
    if (/d\.e\.p|fallec|recuerdo|memoria/.test(c)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(c)) return 'adopted';
    if (/historia/.test(c)) return 'memory';
    if (ty === 'recuerdo') return 'memory';
    if (/evento|jornada|campan/.test(t)) return 'evento';
    if (/d\.e\.p|fallec|recuerdo/.test(t)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(t)) return 'adopted';
    if (/prensa|entrevista|radio/.test(t)) return 'prensa';
    return 'memory';
  }

  // Cuatro categorías de Historias. El menú principal las despliega en un
  // submenú y cada una tiene su propia pantalla en /historias/<slug>/.
  var CATEGORIAS = [
    {
      key: 'evento', slug: 'eventos', label: 'Eventos', link: 'Ver evento',
      empty: 'Todavía no hay eventos publicados.'
    },
    {
      key: 'memory', slug: 'recuerdos', label: 'Recuerdos', link: 'Ver recuerdo',
      empty: 'Todavía no hay recuerdos publicados.'
    },
    {
      key: 'adopted', slug: 'finales-felices', label: 'Finales felices', link: 'Ver historia',
      empty: 'Todavía no hay finales felices publicados.'
    },
    {
      key: 'prensa', slug: 'prensa', label: 'Prensa', link: 'Ver noticia',
      empty: 'Todavía no hay publicaciones de prensa.'
    }
  ];

  function fechaIso(p) {
    return String((p && (p.date || p.publishedAt || p.updatedAt)) || '').slice(0, 10);
  }

  function fechaValor(p) {
    return String((p && (p.date || p.publishedAt || p.updatedAt)) || '');
  }

  function fechaTexto(p) {
    if (p && p.dateFormatted) return p.dateFormatted;
    var iso = fechaIso(p);
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    try {
      return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\.$/, '');
    } catch (e) { return iso; }
  }

  function emptyHTML(text) {
    return '<div class="listing-empty">' + text + '</div>';
  }

  function fichaHTML(p, cat) {
    var url = urlFicha(p, 'historias');
    return '<article class="card listing-card reveal is-visible">' +
      '<a href="' + esc(url) + '" aria-label="' + esc(p.title) + '">' +
        '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.imageAlt || p.title) + '" loading="lazy" onerror="window.__nebakImgFallback(this)">' +
      '</a>' +
      '<div class="card-body">' +
        '<p class="meta">' + esc(cat.label) + (fechaTexto(p) ? ' · ' + esc(fechaTexto(p)) : '') + '</p>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<a class="card-link" href="' + esc(url) + '">' + esc(cat.link) + ' →</a>' +
      '</div>' +
    '</article>';
  }

  // Panel de filtros al estilo de los listados de adopción: búsqueda, orden y
  // rango de fechas.
  function filtroHTML(cat) {
    var label = cat.label.toLowerCase();
    return '<div class="search-panel adoption-filters" role="search" aria-label="Filtrar ' + esc(label) + '">' +
      '<div class="adoption-filters-top adoption-filters-top--stories">' +
        '<label class="filter-field filter-field--search"><span class="filter-label">Buscar</span>' +
          '<input type="search" data-f="q" placeholder="Título, tema o palabra clave..." autocomplete="off" aria-label="Buscar por texto"></label>' +
        '<label class="filter-field filter-field--sort"><span class="filter-label">Ordenar por</span>' +
          '<select data-f="orden" aria-label="Ordenar resultados">' +
            '<option value="recent">Más recientes</option>' +
            '<option value="old">Más antiguos</option>' +
            '<option value="name">Título (A-Z)</option>' +
          '</select></label>' +
        '<label class="filter-field"><span class="filter-label">Desde</span>' +
          '<input type="date" data-f="desde" aria-label="Desde fecha"></label>' +
        '<label class="filter-field"><span class="filter-label">Hasta</span>' +
          '<input type="date" data-f="hasta" aria-label="Hasta fecha"></label>' +
      '</div>' +
      '<div class="adoption-filters-bottom adoption-filters-bottom--split">' +
        '<div class="results-meta" data-meta aria-live="polite"></div>' +
        '<button type="button" class="filter-clear" data-clear hidden>Limpiar filtros</button>' +
      '</div>' +
    '</div>' +
    '<div class="listing-grid" data-grid></div>';
  }

  function enlazarFiltro(root, cat, list) {
    var qEl = root.querySelector('[data-f="q"]');
    var ordenEl = root.querySelector('[data-f="orden"]');
    var desdeEl = root.querySelector('[data-f="desde"]');
    var hastaEl = root.querySelector('[data-f="hasta"]');
    var metaEl = root.querySelector('[data-meta]');
    var clearEl = root.querySelector('[data-clear]');
    var gridEl = root.querySelector('[data-grid]');
    if (!qEl || !ordenEl || !desdeEl || !hastaEl || !metaEl || !clearEl || !gridEl) return;

    function apply() {
      var q = norm(qEl.value.trim());
      var desde = desdeEl.value || '';
      var hasta = hastaEl.value || '';

      var out = list.filter(function (p) {
        var iso = fechaIso(p);
        if (desde && (!iso || iso < desde)) return false;
        if (hasta && (!iso || iso > hasta)) return false;
        if (!q) return true;
        var hay = norm([p.title, p.category, fechaTexto(p), (p.tags || []).join(' ')].join(' '));
        return hay.indexOf(q) !== -1;
      });

      var orden = ordenEl.value || 'recent';
      out.sort(function (a, b) {
        if (orden === 'name') return String(a.title || '').localeCompare(String(b.title || ''), 'es');
        var da = fechaValor(a);
        var db = fechaValor(b);
        return orden === 'old' ? da.localeCompare(db) : db.localeCompare(da);
      });

      metaEl.textContent = out.length + ' de ' + list.length + (list.length === 1 ? ' resultado' : ' resultados');
      clearEl.hidden = !(qEl.value.trim() || desdeEl.value || hastaEl.value || orden !== 'recent');

      if (!out.length) {
        gridEl.innerHTML = emptyHTML('No hay resultados con esos filtros. Prueba con otro texto o un rango de fechas más amplio.');
        return;
      }
      gridEl.innerHTML = out.map(function (p) { return fichaHTML(p, cat); }).join('');
    }

    qEl.addEventListener('input', apply);
    ordenEl.addEventListener('change', apply);
    desdeEl.addEventListener('change', apply);
    hastaEl.addEventListener('change', apply);
    clearEl.addEventListener('click', function () {
      qEl.value = '';
      ordenEl.value = 'recent';
      desdeEl.value = '';
      hastaEl.value = '';
      apply();
      qEl.focus();
    });

    apply();
  }

  function fillFilteredBlock(container, cat, list) {
    if (!list.length) {
      container.innerHTML = emptyHTML(esc(cat.empty));
      return;
    }
    container.innerHTML = filtroHTML(cat);
    enlazarFiltro(container, cat, list);
  }

  // Tipo de animal del final feliz: el backend lo envía normalizado en
  // `animalType`; se acepta también `especie` por compatibilidad.
  function tipoAnimalFinalFeliz(p) {
    var raw = norm((p && (p.animalType || p.animal_type || p.especie)) || '').trim();
    if (!raw) return '';
    if (raw.indexOf('perr') === 0) return 'Perro';
    if (raw.indexOf('gat') === 0) return 'Gato';
    if (raw === 'otro' || raw === 'otros' || raw === 'otra' || raw === 'otras') return 'Otro';
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  // Finales felices: galería sin filtros con imagen, título y tipo de animal.
  function renderFinales(container, list) {
    if (!list.length) {
      container.innerHTML = emptyHTML(esc(CATEGORIAS[2].empty));
      return;
    }
    container.innerHTML = '<div class="finales-grid">' + list.map(function (p) {
      var tipo = tipoAnimalFinalFeliz(p);
      var titulo = p.title || '';
      var alt = p.imageAlt || (titulo + (tipo ? ' · ' + tipo : '')) || 'Final feliz';
      return '<figure class="final-feliz">' +
        '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(alt) + '" loading="lazy" onerror="window.__nebakImgFallback(this)">' +
        '<figcaption>' +
          (tipo ? '<span class="final-feliz-tipo">' + esc(tipo) + '</span>' : '') +
          '<span class="final-feliz-nombre">' + esc(titulo) + '</span>' +
        '</figcaption>' +
      '</figure>';
    }).join('') + '</div>';
  }

  function initCarousel(root) {
    var track = root.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.carousel-slide'));
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var dotsWrap = root.querySelector('.carousel-dots');
    if (!track || !slides.length) return;
    var index = 0;

    function calcPerView() {
      var w = root.clientWidth || window.innerWidth;
      return w >= 1100 ? 3 : (w >= 720 ? 2 : 1);
    }

    function maxIndex() {
      return Math.max(0, slides.length - calcPerView());
    }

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
      root.classList.toggle('is-single', maxIndex() === 0);
      if (dotsWrap) {
        Array.prototype.slice.call(dotsWrap.querySelectorAll('.carousel-dot')).forEach(function (d, i) {
          d.classList.toggle('active', i === index);
        });
      }
    }

    function go(i) { index = Math.min(Math.max(0, i), maxIndex()); update(); }
    function step(dir) { stop(); go(index + dir); }
    function start() {
      stop();
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (maxIndex() === 0) return;
      timer = window.setInterval(function () { go(index >= maxIndex() ? 0 : index + 1); }, 4500);
    }
    var timer = null;
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }

    if (prev) prev.addEventListener('click', function () { step(-1); start(); });
    if (next) next.addEventListener('click', function () { step(1); start(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', start);
    window.addEventListener('resize', function () { renderDots(); update(); });
    renderDots();
    update();
    start();
  }

  function loadPosts() {
    return HistoriasAPI.load().then(function () {
      return HistoriasAPI.getAllPosts().filter(function (p) {
        return !isExcludedCategory(p.category);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var catWrap = document.querySelector('[data-historias-categoria]');
    if (!catWrap) return;
    if (typeof HistoriasAPI === 'undefined') return;

    // Pantalla de una categoría: listado con filtros o galería de finales felices.
    var slug = catWrap.getAttribute('data-historias-categoria');
    var cat = null;
    CATEGORIAS.forEach(function (t) { if (t.slug === slug) cat = t; });
    if (!cat) return;

    // Si el listado ya viene prerenderizado, se mantiene visible mientras carga.
    var teniaContenido = !!catWrap.querySelector('.listing-card, .final-feliz');
    if (!teniaContenido) catWrap.innerHTML = emptyHTML('Cargando historias…');
    loadPosts().then(function (posts) {
      var list = posts.filter(function (p) { return storyType(p) === cat.key; });
      if (cat.key === 'adopted') renderFinales(catWrap, list);
      else fillFilteredBlock(catWrap, cat, list);
    }).catch(function () {
      if (teniaContenido) return;
      catWrap.innerHTML = emptyHTML('No se han podido cargar las historias. Inténtalo de nuevo más tarde.');
    });
  });
})();
