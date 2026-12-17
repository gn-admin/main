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

  // Pestañas del apartado. `optional` solo se muestra si tiene contenido, para
  // que una historia que no encaje en las tres fijas no desaparezca en silencio.
  var TABS = [
    { key: 'adopted', hash: 'finales-felices', label: 'Finales felices', link: 'Ver historia', lead: 'Cada foto es un animal que ya encontró su familia.' },
    { key: 'evento', hash: 'eventos', label: 'Eventos', link: 'Ver evento', lead: 'Jornadas, campañas y convocatorias de la protectora.' },
    { key: 'memory', hash: 'recuerdos', label: 'Recuerdos', link: 'Ver recuerdo', lead: 'Los animales que ya no están y siguen formando parte de Nebak.' },
    { key: 'other', hash: 'otras-historias', label: 'Otras historias', link: 'Ver historia', lead: 'Rescates, colaboraciones y otras historias que no encajan en el resto.', optional: true }
  ];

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

  function panelLead(tab) {
    return '<p class="historias-panel-lead">' + esc(tab.lead) + '</p>';
  }

  // Filtro interno del panel: texto + rango de fechas.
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

  function fillFilteredPanel(panel, tab, list) {
    if (!list.length) {
      panel.innerHTML = panelLead(tab) + emptyHTML('Todavía no hay ' + esc(tab.label.toLowerCase()) + ' publicados.');
      return;
    }

    panel.innerHTML = panelLead(tab) + filtroHTML(tab);

    var qEl = panel.querySelector('[data-f="q"]');
    var desdeEl = panel.querySelector('[data-f="desde"]');
    var hastaEl = panel.querySelector('[data-f="hasta"]');
    var metaEl = panel.querySelector('[data-meta]');
    var clearEl = panel.querySelector('[data-clear]');
    var gridEl = panel.querySelector('[data-grid]');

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

  function fillGalleryPanel(panel, tab, list) {
    panel.innerHTML = panelLead(tab) + (list.length
      ? '<div class="finales-grid">' + galleryHTML(list) + '</div>'
      : emptyHTML('Todavía no hay finales felices publicados.'));
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tabsWrap = document.getElementById('historiasTabs');
    var panelsWrap = document.getElementById('historiasPanels');
    var counter = document.getElementById('blogCount');
    if (!tabsWrap || !panelsWrap || typeof HistoriasAPI === 'undefined') return;

    panelsWrap.innerHTML = emptyHTML('Cargando historias…');

    HistoriasAPI.load().then(function () {
      var posts = HistoriasAPI.getAllPosts().filter(function (p) {
        return !isExcludedCategory(p.category);
      });
      if (counter) counter.textContent = posts.length + (posts.length === 1 ? ' historia' : ' historias');

      if (!posts.length) {
        tabsWrap.innerHTML = '';
        panelsWrap.innerHTML = emptyHTML('No hay historias disponibles en este apartado.');
        return;
      }

      var byType = {};
      TABS.forEach(function (t) {
        byType[t.key] = posts.filter(function (p) { return storyType(p) === t.key; });
      });

      var visible = TABS.filter(function (t) { return !t.optional || byType[t.key].length > 0; });

      tabsWrap.innerHTML = visible.map(function (t, i) {
        var n = byType[t.key].length;
        return '<button class="historias-tab' + (i === 0 ? ' is-active' : '') + (n ? '' : ' is-empty') + '" type="button" role="tab"' +
          ' id="tab-' + t.hash + '" data-tab="' + esc(t.key) + '"' +
          ' aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-controls="panel-' + t.hash + '">' +
          '<span>' + esc(t.label) + '</span>' +
          '<span class="historias-tab-count">' + n + '</span>' +
          '</button>';
      }).join('');

      panelsWrap.innerHTML = visible.map(function (t, i) {
        return '<div class="historias-panel' + (i === 0 ? ' is-active' : '') + '" id="panel-' + t.hash + '" role="tabpanel" aria-labelledby="tab-' + t.hash + '"></div>';
      }).join('');

      visible.forEach(function (t) {
        var panel = document.getElementById('panel-' + t.hash);
        if (!panel) return;
        if (t.key === 'adopted') fillGalleryPanel(panel, t, byType[t.key]);
        else fillFilteredPanel(panel, t, byType[t.key]);
      });

      function activate(key) {
        visible.forEach(function (t) {
          var btn = document.getElementById('tab-' + t.hash);
          var panel = document.getElementById('panel-' + t.hash);
          var on = t.key === key;
          if (btn) {
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
          }
          if (panel) panel.classList.toggle('is-active', on);
        });
        var tab = visible.filter(function (t) { return t.key === key; })[0];
        if (tab && window.history && history.replaceState) history.replaceState(null, '', '#' + tab.hash);
      }

      tabsWrap.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.historias-tab') : null;
        if (!btn || !tabsWrap.contains(btn)) return;
        activate(btn.getAttribute('data-tab'));
      });

      tabsWrap.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var btns = Array.prototype.slice.call(tabsWrap.querySelectorAll('.historias-tab'));
        var i = btns.indexOf(document.activeElement);
        if (i === -1) return;
        var next = e.key === 'ArrowRight' ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
        btns[next].focus();
        activate(btns[next].getAttribute('data-tab'));
      });

      function activateFromHash() {
        var h = (location.hash || '').replace('#', '');
        var t = visible.filter(function (x) { return x.hash === h; })[0];
        if (t) activate(t.key);
      }
      activateFromHash();
      window.addEventListener('hashchange', activateFromHash);
    }).catch(function () {
      tabsWrap.innerHTML = '';
      panelsWrap.innerHTML = emptyHTML('No se han podido cargar las historias. Inténtalo de nuevo más tarde.');
    });
  });
})();
