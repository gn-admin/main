(function () {
  'use strict';

  window.__nebakImgFallback = function (el) { el.onerror = null; el.src = raizRelativa() + 'assets/images/logo.jpg'; };
  function raizRelativa() {
    var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
    if (link) {
      var href = link.getAttribute('href') || '';
      if (href.indexOf('../') === 0) return '../';
    }
    return '';
  }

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

  function postUrl(slug, from) { return 'post/?slug=' + encodeURIComponent(slug) + '&from=' + encodeURIComponent(from || 'historias'); }

  // Preferimos la ficha estática cuando el prerender la generó (urlEstatica);
  // si no existe, mantenemos el enlace dinámico antiguo.
  function urlFicha(post, from) {
    if (post && post.urlEstatica) return raizRelativa() + post.urlEstatica;
    return postUrl(post && post.slug, from);
  }

  function imgUrl(src) {
    var image = (typeof HistoriasAPI !== 'undefined' && HistoriasAPI.fallbackImage)
      ? HistoriasAPI.fallbackImage(src)
      : (src || 'assets/images/logo.jpg');
    if (image && image.indexOf('http') !== 0 && image.indexOf('../') !== 0) image = raizRelativa() + image;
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

  // Mapea una categoría a un tipo de historia fijo para el filtrado intuitivo.
  function storyType(post) {
    var c = norm(post && post.category);
    var t = norm((post && post.title) || '');
    // La categoría manda: un evento con «adopción» en el título sigue siendo evento.
    if (/evento|jornada|campan|puertas abiertas|fiesta/.test(c)) return 'evento';
    if (/d\.e\.p|fallec|recuerdo|memoria/.test(c)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(c)) return 'adopted';
    if (/historia/.test(c)) return 'other';
    if (/evento|jornada|campan/.test(t)) return 'evento';
    if (/d\.e\.p|fallec|recuerdo/.test(t)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(t)) return 'adopted';
    return 'other';
  }

  // Categorías de Historias. La página muestra todas las que tienen contenido
  // en un menú de accesos y en secciones seguidas: nada queda oculto tras
  // pestañas que puedan abrirse vacías.
  var SECCIONES = [
    { key: 'evento', hash: 'eventos', label: 'Eventos', link: 'Ver evento', lead: 'Jornadas, campañas y convocatorias de la protectora.', desc: 'Jornadas, campañas y citas con la protectora.', icon: 'calendar' },
    { key: 'memory', hash: 'recuerdos', label: 'Recuerdos', link: 'Ver recuerdo', lead: 'Los animales que ya no están y siguen formando parte de Nebak.', desc: 'Animales que siguen en la memoria de Nebak.', icon: 'heart' },
    { key: 'adopted', hash: 'finales-felices', label: 'Finales felices', link: 'Ver historia', lead: 'Cada foto es un animal que ya encontró su familia.', desc: 'Animales que ya encontraron su familia.', icon: 'home' },
    { key: 'other', hash: 'otras-historias', label: 'Otras historias', link: 'Ver historia', lead: 'Prensa, rescates y colaboraciones que no encajan en las demás categorías.', desc: 'Prensa, rescates y colaboraciones.', icon: 'star' }
  ];

  var ICONOS = {
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.2 6.2 13.5a4.2 4.2 0 0 1 5.9-5.9l.9.9.9-.9a4.2 4.2 0 0 1 5.9 5.9Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.6 7.2 19.1l.9-5.4-3.9-3.8 5.4-.8z"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 11.6 12 5.5l7.8 6.1"/><path d="M7.2 10.8V18.5h9.6v-7.7"/><path d="M12 12.2c.8-1 2.2-1 3 0 .8 1 .5 2.2-.5 3.1L12 17.5l-2.5-2.2c-1-.9-1.3-2.1-.5-3.1.8-1 2.2-1 3 0Z"/></svg>'
  };

  function fechaIso(p) {
    return String((p && (p.date || p.publishedAt)) || '').slice(0, 10);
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

  // Final feliz: solo foto y nombre, sin ficha ni enlace a la publicación.
  function galleryHTML(list) {
    return list.map(function (p) {
      return '<figure class="final-feliz reveal is-visible">' +
        '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.imageAlt || p.title) + '" loading="lazy" onerror="window.__nebakImgFallback(this)">' +
        '<figcaption>' + esc(p.title) + '</figcaption>' +
      '</figure>';
    }).join('');
  }

  // Eventos, recuerdos y otras historias: tarjeta tipo ficha de animal.
  function fichaHTML(p, tab) {
    var url = urlFicha(p, 'historias');
    return '<article class="card listing-card reveal is-visible">' +
      '<a href="' + esc(url) + '" aria-label="' + esc(p.title) + '">' +
        '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.imageAlt || p.title) + '" loading="lazy" onerror="window.__nebakImgFallback(this)">' +
      '</a>' +
      '<div class="card-body">' +
        '<p class="meta">' + esc(tab.label) + ' · ' + esc(fechaTexto(p)) + '</p>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<a class="card-link" href="' + esc(url) + '">' + esc(tab.link) + ' →</a>' +
      '</div>' +
    '</article>';
  }

  // Filtro interno del bloque: texto + rango de fechas.
  function filtroHTML(tab) {
    var label = tab.label.toLowerCase();
    return '<div class="search-panel adoption-filters" role="search" aria-label="Filtrar ' + esc(label) + '">' +
      '<div class="adoption-filters-top adoption-filters-top--3">' +
        '<label class="filter-field"><span class="filter-label">Buscar ' + esc(label) + '</span>' +
          '<input type="search" data-f="q" placeholder="Título, tema o palabra clave..." autocomplete="off" aria-label="Buscar por texto"></label>' +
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

  function enlazarFiltro(root, tab, list) {
    var qEl = root.querySelector('[data-f="q"]');
    var desdeEl = root.querySelector('[data-f="desde"]');
    var hastaEl = root.querySelector('[data-f="hasta"]');
    var metaEl = root.querySelector('[data-meta]');
    var clearEl = root.querySelector('[data-clear]');
    var gridEl = root.querySelector('[data-grid]');
    if (!qEl || !desdeEl || !hastaEl || !metaEl || !clearEl || !gridEl) return;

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

      metaEl.textContent = out.length + ' de ' + list.length + ' ' + (list.length === 1 ? 'resultado' : 'resultados');
      clearEl.hidden = !(qEl.value.trim() || desdeEl.value || hastaEl.value);

      if (!out.length) {
        gridEl.innerHTML = emptyHTML('No hay resultados con esos filtros. Prueba con otro texto o un rango de fechas más amplio.');
        return;
      }
      gridEl.innerHTML = out.map(function (p) { return fichaHTML(p, tab); }).join('');
    }

    qEl.addEventListener('input', apply);
    desdeEl.addEventListener('change', apply);
    hastaEl.addEventListener('change', apply);
    clearEl.addEventListener('click', function () {
      qEl.value = '';
      desdeEl.value = '';
      hastaEl.value = '';
      apply();
      qEl.focus();
    });

    apply();
  }

  function fillFilteredBlock(container, tab, list) {
    if (!list.length) {
      container.innerHTML = emptyHTML('Todavía no hay ' + esc(tab.label.toLowerCase()) + ' publicados.');
      return;
    }
    // Con una sola publicación no hace falta mostrar filtros.
    if (list.length === 1) {
      container.innerHTML = '<div class="listing-grid">' + fichaHTML(list[0], tab) + '</div>';
      return;
    }
    container.innerHTML = filtroHTML(tab);
    enlazarFiltro(container, tab, list);
  }

  function fillGalleryBlock(container, list) {
    container.innerHTML = list.length
      ? '<div class="finales-grid">' + galleryHTML(list) + '</div>'
      : emptyHTML('Todavía no hay finales felices publicados.');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var menuWrap = document.getElementById('historiasCategorias');
    var sectionsWrap = document.getElementById('historiasSecciones');
    var counter = document.getElementById('blogCount');
    if (!menuWrap || !sectionsWrap || typeof HistoriasAPI === 'undefined') return;

    sectionsWrap.innerHTML = emptyHTML('Cargando historias…');

    HistoriasAPI.load().then(function () {
      var posts = HistoriasAPI.getAllPosts().filter(function (p) {
        return !isExcludedCategory(p.category);
      });
      if (counter) counter.textContent = posts.length + (posts.length === 1 ? ' historia' : ' historias');

      if (!posts.length) {
        menuWrap.innerHTML = '';
        sectionsWrap.innerHTML = emptyHTML('No hay historias disponibles en este apartado.');
        return;
      }

      var byType = {};
      SECCIONES.forEach(function (t) {
        byType[t.key] = posts.filter(function (p) { return storyType(p) === t.key; });
      });

      // El menú enseña siempre las cuatro categorías (las vacías, apagadas)
      // y las secciones solo se pintan cuando tienen contenido.
      var visible = SECCIONES.filter(function (t) { return byType[t.key].length > 0; });
      if (!visible.length) {
        menuWrap.innerHTML = '';
        sectionsWrap.innerHTML = emptyHTML('No hay historias disponibles en este apartado.');
        return;
      }

      menuWrap.innerHTML = SECCIONES.map(function (t) {
        var n = byType[t.key].length;
        var icono = '<span class="historias-categoria-icon" aria-hidden="true">' + (ICONOS[t.icon] || '') + '</span>';
        var copy = '<span class="historias-categoria-copy"><strong>' + esc(t.label) + '</strong><small>' + esc(n ? t.desc : 'Aún no hay publicaciones') + '</small></span>';
        var count = '<span class="historias-categoria-count" aria-label="' + n + (n === 1 ? ' publicación' : ' publicaciones') + '">' + n + '</span>';
        if (!n) {
          return '<span class="historias-categoria historias-categoria--' + esc(t.key) + ' is-empty" aria-disabled="true">' + icono + copy + count + '</span>';
        }
        return '<a class="historias-categoria historias-categoria--' + esc(t.key) + '" href="#' + esc(t.hash) + '">' + icono + copy + count + '</a>';
      }).join('');

      sectionsWrap.innerHTML = visible.map(function (t) {
        var n = byType[t.key].length;
        return '<section class="historias-bloque" id="' + esc(t.hash) + '" aria-labelledby="titulo-' + esc(t.hash) + '">' +
          '<div class="historias-bloque-head">' +
            '<div><h2 id="titulo-' + esc(t.hash) + '">' + esc(t.label) + '</h2>' +
            '<p class="historias-panel-lead">' + esc(t.lead) + '</p></div>' +
            '<span class="historias-bloque-count">' + n + ' ' + (n === 1 ? 'publicación' : 'publicaciones') + '</span>' +
          '</div>' +
          '<div class="historias-bloque-body" id="bloque-' + esc(t.hash) + '"></div>' +
        '</section>';
      }).join('');

      visible.forEach(function (t) {
        var body = document.getElementById('bloque-' + t.hash);
        if (!body) return;
        if (t.key === 'adopted') fillGalleryBlock(body, byType[t.key]);
        else fillFilteredBlock(body, t, byType[t.key]);
      });

      function scrollToHash() {
        var h = (location.hash || '').replace(/^#/, '');
        if (!h) return;
        var el = document.getElementById(h);
        if (!el) return;
        setTimeout(function () {
          try { el.scrollIntoView({ block: 'start' }); } catch (e) { el.scrollIntoView(); }
        }, 60);
      }
      scrollToHash();
      window.addEventListener('hashchange', scrollToHash);
    }).catch(function () {
      menuWrap.innerHTML = '';
      sectionsWrap.innerHTML = emptyHTML('No se han podido cargar las historias. Inténtalo de nuevo más tarde.');
    });
  });
})();
