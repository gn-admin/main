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

  function excerptOf(post, max) {
    var text = String(post.excerpt || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    var limit = max || 140;
    if (text.length <= limit) return text;
    return text.slice(0, limit).replace(/\s+\S*$/, '') + '�';
  }

  function postUrl(slug, from) { return 'post/?slug=' + encodeURIComponent(slug) + '&from=' + encodeURIComponent(from || 'historias'); }

  // Preferimos la ficha estática cuando el prerender la generó (urlEstatica);
  // si no existe, mantenemos el enlace dinámico antiguo.
  function urlFicha(post, from) {
    if (post && post.urlEstatica) return raizRelativa() + post.urlEstatica;
    return postUrl(post && post.slug, from);
  }

  function categoryTone(cat) {
    var c = norm(cat);
    if (c.indexOf('adopt') !== -1) return 'is-adopted';
    if (c.indexOf('acog') !== -1) return 'is-foster';
    if (c.indexOf('grupo') !== -1) return 'is-group';
    if (c.indexOf('gato') !== -1 || c.indexOf('perro') !== -1) return 'is-adoption';
    if (c.indexOf('evento') !== -1) return 'is-event';
    if (c.indexOf('d.e.p') !== -1 || c.indexOf('dep') !== -1 || c.indexOf('sc') !== -1) return 'is-memory';
    if (c.indexOf('caso') !== -1) return 'is-case';
    return 'is-default';
  }

  function displayCategory(post) {
    return (post && post.category) || 'Historias';
  }

  function card(post) {
    var url = urlFicha(post, 'historias');
    var image = (typeof HistoriasAPI !== 'undefined' && HistoriasAPI.fallbackImage)
      ? HistoriasAPI.fallbackImage(post.image)
      : (post.image || 'assets/images/logo.jpg');
    if (image && image.indexOf('http') !== 0 && image.indexOf('../') !== 0) image = raizRelativa() + image;
    var type = storyType(post);
    var cat = storyTypeLabel(type);
    var date = post.dateFormatted || post.date || '';
    var badges = (window.NebakBadges && typeof window.NebakBadges.html === 'function') ? window.NebakBadges.html(post) : '';
    return '<article class="card post-card story-feed-card reveal is-visible ' + categoryTone(post.category || '') + '">' +
      '<a class="story-feed-media" href="' + url + '" aria-label="' + esc(post.title) + '">' +
        '<img src="' + esc(image) + '" alt="' + esc(post.imageAlt || post.title) + '" loading="lazy" onerror="window.__nebakImgFallback(this)">' +
        '<span class="story-badge">' + esc(cat) + '</span>' +
      '</a>' +
      '<div class="card-body story-feed-body">' +
        badges +
        (date ? '<p class="meta story-feed-date">' + esc(date) + '</p>' : '') +
        '<h3><a href="' + url + '">' + esc(post.title) + '</a></h3>' +
        '<p>' + esc(excerptOf(post)) + '</p>' +
        '<a class="card-link" href="' + url + '">Leer historia →</a>' +
      '</div></article>';
  }

  function uniqueCategories(posts) {
    var seen = {};
    var out = [];
    posts.forEach(function (p) {
      var c = displayCategory(p).trim();
      if (!c || seen[c]) return;
      seen[c] = true;
      out.push(c);
    });
    return out;
  }

  function renderList(container, posts, emptyText) {
    if (!posts.length) {
      container.innerHTML = '<div class="listing-empty">' + esc(emptyText || 'No hay historias para mostrar con este filtro.') + '</div>';
      return;
    }
    container.innerHTML = posts.map(card).join('');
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
    if (/adoptad|final feliz|adopcion/.test(c) || /adoptad|final feliz|adopcion/.test(t)) return 'adopted';
    if (/evento|jornada|campan|puertas abiertas|fiesta/.test(c) || /evento|jornada|campan/.test(t)) return 'evento';
    if (/d\.e\.p|fallec|recuerdo|memoria/.test(c) || /d\.e\.p|fallec|recuerdo/.test(t)) return 'memory';
    return 'other';
  }

  function storyTypeLabel(type) {
    var labels = { adopted: 'Finales felices', evento: 'Eventos', memory: 'Recuerdos', other: 'Otras historias' };
    return labels[type] || 'Otras historias';
  }

  function storyTypeDotClass(type) {
    var classes = { adopted: 'is-adopted', evento: 'is-event', memory: 'is-memory', other: 'is-default' };
    return classes[type] || 'is-default';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var featured = document.getElementById('blogFeatured');
    var all = document.getElementById('blogPostsContainer');
    var counter = document.getElementById('blogCount');
    var tools = document.getElementById('historiasTools');
    if ((!featured && !all) || typeof HistoriasAPI === 'undefined') return;

    if (all) all.innerHTML = '<div class="listing-empty">Cargando historias�</div>';

    HistoriasAPI.load().then(function () {
      var posts = HistoriasAPI.getAllPosts().filter(function (p) {
        return !isExcludedCategory(p.category);
      });
      if (counter) counter.textContent = posts.length + (posts.length === 1 ? ' historia' : ' historias');

      if (!posts.length) {
        if (featured) featured.innerHTML = '<div class="listing-empty">No hay historias disponibles.</div>';
        if (all) all.innerHTML = '<div class="listing-empty">No hay historias disponibles en este apartado.</div>';
        return;
      }

      if (featured) renderList(featured, posts.slice(0, 3), 'No hay historias destacadas.');

      if (!all) return;

      var state = { q: '', cat: 'all', sort: 'recent' };

      function filtered() {
        var q = norm(state.q);
        var list = posts.filter(function (p) {
          if (state.cat !== 'all' && storyType(p) !== state.cat) return false;
          if (!q) return true;
          var hay = norm([p.title, p.excerpt, storyTypeLabel(storyType(p)), (p.tags || []).join(' ')].join(' '));
          return hay.indexOf(q) !== -1;
        });
        if (state.sort === 'old') list = list.slice().reverse();
        else if (state.sort === 'az') list = list.slice().sort(function (a, b) { return String(a.title || '').localeCompare(String(b.title || ''), 'es'); });
        else list = list.slice(); // recent: keep source order
        return list;
      }

      function update() {
        var list = filtered();
        var meta = document.getElementById('historiasMeta');
        if (meta) meta.textContent = list.length + ' de ' + posts.length + (posts.length === 1 ? ' historia' : ' historias');
        renderList(all, list, 'No hay resultados con esos filtros. Prueba con otra categor�a o b�squeda.');
      }

      if (tools) {
        var typeChips = [
          { key: 'all', label: 'Todas', cls: 'is-default' },
          { key: 'adopted', label: 'Finales felices', cls: 'is-adopted' },
          { key: 'evento', label: 'Eventos', cls: 'is-event' },
          { key: 'memory', label: 'Recuerdos', cls: 'is-memory' },
          { key: 'other', label: 'Otras historias', cls: 'is-default' }
        ];
        var catChips = typeChips.map(function (c) {
          var active = c.key === 'all';
          return '<span class="legend-pill' + (active ? ' is-active' : '') + '" data-hstory="' + esc(c.key) + '"><span class="legend-dot ' + esc(c.cls) + (active ? ' is-active-dot' : '') + '" aria-hidden="true"></span>' + esc(c.label) + '</span>';
        }).join('');

        tools.innerHTML =
          '<div class="adoption-filters-top">' +
            '<label class="filter-field filter-field--search"><span class="filter-label">Buscar historias</span>' +
              '<input type="search" id="historiasSearch" placeholder="Nombre, tema o tipo de historia..." autocomplete="off">' +
            '</label>' +
            '<label class="filter-field filter-field--sort"><span class="filter-label">Ordenar</span>' +
              '<select id="historiasSort" aria-label="Ordenar historias">' +
                '<option value="recent">MÃ¡s recientes</option>' +
                '<option value="old">MÃ¡s antiguas</option>' +
                '<option value="az">TÃ­tulo (A-Z)</option>' +
              '</select>' +
            '</label>' +
          '</div>' +
          '<div class="adoption-filters-bottom">' +
            '<div class="filter-group" role="group" aria-label="Filtrar por tipo de historia">' +
              '<span class="filter-label">Tipo</span>' +
              '<div class="filter-chips" id="historiasCats">' + catChips + '</div>' +
            '</div>' +
            '<div class="results-meta" id="historiasMeta" aria-live="polite"></div>' +
          '</div>';

        var search = document.getElementById('historiasSearch');
        var sort = document.getElementById('historiasSort');
        var chipsWrap = document.getElementById('historiasCats');

        if (search) search.addEventListener('input', function () { state.q = search.value || ''; update(); });
        if (sort) sort.addEventListener('change', function () { state.sort = sort.value || 'recent'; update(); });
        if (chipsWrap) {
          Array.prototype.forEach.call(chipsWrap.querySelectorAll('.legend-pill'), function (pill) {
            pill.addEventListener('click', function () {
              var key = pill.getAttribute('data-hstory');
              if (!key) return;
              Array.prototype.forEach.call(chipsWrap.querySelectorAll('.legend-pill'), function (b) {
                b.classList.remove('is-active');
                b.querySelector('.legend-dot').classList.remove('is-active-dot');
              });
              pill.classList.add('is-active');
              pill.querySelector('.legend-dot').classList.add('is-active-dot');
              state.cat = key;
              update();
            });
          });
        }
      }

      update();
    }).catch(function () {
      if (all) all.innerHTML = '<div class="listing-empty">No se han podido cargar las historias. Int�ntalo de nuevo m�s tarde.</div>';
    });
  });
})();