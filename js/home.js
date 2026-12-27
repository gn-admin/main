(function () {
  'use strict';

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escAttr(v) { return esc(v); }

  function animalName(post) {
    if (post && post.animal && Array.isArray(post.animal.names) && post.animal.names.length) {
      return post.animal.names.join(' & ');
    }
    var t = (post && post.title) || '';
    // Algunos títulos del canal incluyen descripción tras la coma
    // ("Nube, mestizo de 2 años"); en la marquesina solo el nombre.
    if (t.indexOf(',') !== -1) t = t.split(',')[0];
    return String(t).trim();
  }

  function animalIcon(post) {
    if (window.NebakIconos && typeof window.NebakIconos.icono === 'function') {
      return window.NebakIconos.icono(post);
    }
    return '<span class="chip-dot"></span>';
  }

  function fichaUrl(p) {
    if (p && p.urlEstatica) return p.urlEstatica;
    return 'post/?slug=' + encodeURIComponent(p.slug);
  }

  function imgOf(p) {
    if (p && p.image) return p.image;
    if (p && p.coverImage && p.coverImage.src) return p.coverImage.src;
    return 'assets/images/brand/logo.jpg';
  }

  function altOf(p) {
    if (p && p.imageAlt) return p.imageAlt;
    return (p && p.title) || 'Animal';
  }

  function uniquePosts(posts) {
    var seen = {};
    var out = [];
    (posts || []).forEach(function (p) {
      if (!p || !p.slug || seen[p.slug]) return;
      if (p.status === 'gone' || p.redirect) return;
      seen[p.slug] = true;
      out.push(p);
    });
    return out;
  }

  function weight(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function speciesKeyOf(post) {
    var raw = post && post.animal && post.animal.species;
    if (!raw) raw = (post && post.category) || '';
    var s = weight(raw);
    if (s.indexOf('gat') !== -1) return 'gato';
    if (s.indexOf('perr') !== -1) return 'perro';
    if (s.indexOf('acogid') !== -1) return 'acogida';
    return s.trim() || 'otros';
  }

  // Mismo criterio de tipos que la pantalla de historias (blog-render-index.js):
  // la home muestra eventos, recuerdos y prensa (como la entrevista de
  // Cadena SER), nunca finales felices ni fichas de animales.
  function storyKind(post) {
    var c = weight(post && post.category);
    var ty = weight(post && post.type);
    var t = weight((post && post.title) || '');
    if (ty === 'final_feliz') return 'adopted';
    // La categoría manda: un evento con «adopción» en el título sigue siendo evento.
    if (ty === 'evento' || /^eventos?$/.test(c)) return 'evento';
    if (/prensa|entrevista|periodic|noticia|radio/.test(c)) return 'prensa';
    if (/d\.e\.p|fallec|recuerdo|memoria/.test(c)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(c)) return 'adopted';
    if (/historia/.test(c)) return 'other';
    if (ty === 'recuerdo') return 'memory';
    if (/evento|jornada|campan/.test(t)) return 'evento';
    if (/d\.e\.p|fallec|recuerdo/.test(t)) return 'memory';
    if (/adoptad|final feliz|adopcion/.test(t)) return 'adopted';
    if (/prensa|entrevista|radio/.test(t)) return 'prensa';
    return 'other';
  }

  // Categoría pública de Historias: eventos y otras historias van a «Otros».
  function storyType(post) {
    var kind = storyKind(post);
    return kind === 'evento' ? 'other' : kind;
  }

  function esFichaAnimal(post) {
    if (!post) return false;
    var type = weight(post.type || '');
    if (type === 'animal' || type === 'animal_grupo') return true;
    return !!(post.animal && (post.animal.species || (Array.isArray(post.animal.names) && post.animal.names.length)));
  }

  function homeStoryDate(p) {
    return String((p && (p.publishedAt || p.date || p.updatedAt)) || '');
  }

  var MAX_HOME_STORIES = 4;
  var HOME_STORY_KEYS = ['evento', 'memory', 'prensa'];
  var HOME_STORY_LABELS = { evento: 'Evento', memory: 'Recuerdo', prensa: 'Prensa', other: 'Historia', adopted: 'Final feliz' };

  function sortByRecent(list) {
    return (list || []).slice().sort(function (a, b) {
      return homeStoryDate(b).localeCompare(homeStoryDate(a));
    });
  }

  function homeStoryFeatured(p) {
    if (!p) return false;
    return p.featured === true || p.featured === 'true' || p.featured === 1 || p.featured === '1' || p.destacado === true;
  }

  function homeStoryLabel(type) {
    return HOME_STORY_LABELS[type] || 'Historia';
  }

  function sortStoriesBest(list) {
    return (list || []).slice().sort(function (a, b) {
      var fa = homeStoryFeatured(a) ? 1 : 0;
      var fb = homeStoryFeatured(b) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return homeStoryDate(b).localeCompare(homeStoryDate(a));
    });
  }

  // Hasta 4 publicaciones editoriales: primero la destacada de cada categoría
  // (Eventos, Recuerdos y Prensa) o, si no hay destacada, la más reciente;
  // el resto de huecos se llena con las mejores candidatas restantes.
  function pickHomeStories(posts, max) {
    var limit = max > 0 ? max : MAX_HOME_STORIES;
    var pool = uniquePosts(posts).filter(function (p) {
      if (esFichaAnimal(p)) return false;
      return HOME_STORY_KEYS.indexOf(storyKind(p)) !== -1;
    });
    var buckets = {};
    HOME_STORY_KEYS.forEach(function (key) {
      buckets[key] = sortStoriesBest(pool.filter(function (p) { return storyKind(p) === key; }));
    });
    var picked = [];
    var seen = {};
    function add(p) {
      if (!p || !p.slug || seen[p.slug] || picked.length >= limit) return false;
      seen[p.slug] = true;
      picked.push(p);
      return true;
    }
    HOME_STORY_KEYS.forEach(function (key) { add(buckets[key][0]); });
    sortStoriesBest(pool).forEach(add);
    return sortStoriesBest(picked);
  }

  function homeStoryDateText(p) {
    if (p && p.dateFormatted) return String(p.dateFormatted);
    var iso = homeStoryDate(p);
    if (!iso) return '';
    var d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + 'T00:00:00' : iso);
    if (isNaN(d.getTime())) return iso.slice(0, 10);
    try {
      return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\.$/, '');
    } catch (e) { return iso.slice(0, 10); }
  }

  function homeStoryCardHTML(p) {
    var type = storyKind(p);
    var url = fichaUrl(p);
    var img = imgOf(p);
    var alt = altOf(p);
    var date = homeStoryDateText(p);
    var featured = homeStoryFeatured(p);
    return '<article class="card home-story-card home-story-card--' + esc(type) + '">' +
      '<a class="home-story-media" href="' + escAttr(url) + '" tabindex="-1" aria-hidden="true">' +
        '<img src="' + escAttr(img) + '" alt="' + escAttr(alt) + '" loading="lazy" onerror="this.onerror=null;this.src=\'assets/images/brand/logo.jpg\'">' +
      '</a>' +
      '<div class="card-body home-story-body">' +
        '<div class="home-story-meta">' +
          '<span class="home-story-type">' + esc(homeStoryLabel(type)) + '</span>' +
          (featured ? '<span class="home-story-featured">Destacado</span>' : '') +
        '</div>' +
        (date ? '<p class="home-story-date">' + esc(date) + '</p>' : '') +
        '<h3><a href="' + escAttr(url) + '">' + esc(p.title || '') + '</a></h3>' +
        '<a class="card-link" href="' + escAttr(url) + '">Ver historia →</a>' +
      '</div>' +
    '</article>';
  }

  function initStoriesModal() {
    var modal = document.getElementById('storiesPicker');
    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-stories-open]'));
    if (!modal || !triggers.length) return;
    var dialog = modal.querySelector('.form-modal-dialog');
    var lastFocus = null;
    function close() {
      if (!modal.classList.contains('is-open')) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }
    function open(trigger) {
      lastFocus = trigger || document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      var first = modal.querySelector('.stories-option');
      if (first) { try { first.focus(); } catch (e) {} }
    }
    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () { open(btn); });
    });
    Array.prototype.slice.call(modal.querySelectorAll('[data-stories-close]')).forEach(function (b) {
      b.addEventListener('click', close);
    });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab' && dialog) {
        var focusables = Array.prototype.slice.call(dialog.querySelectorAll('a[href], button:not([disabled])'));
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // Carrusel: primero los urgentes, después el más reciente de cada especie y
  // el resto de huecos hasta 10 se rellena con los más recientes.
  function pickCarouselAnimals(animals, max) {
    var limit = max > 0 ? max : 10;
    var pool = uniquePosts(animals);
    var recent = sortByRecent(pool);
    var out = [];
    var seen = {};
    function add(p) {
      if (!p || !p.slug || seen[p.slug] || out.length >= limit) return false;
      seen[p.slug] = true;
      out.push(p);
      return true;
    }
    sortByRecent(pool.filter(function (p) { return p && p.urgent; })).forEach(add);
    var speciesSeen = {};
    recent.forEach(function (p) {
      var key = speciesKeyOf(p);
      if (!key || speciesSeen[key]) return;
      // El más reciente de cada especie; si ya entró como urgente, se da por
      // cubierta sin duplicarlo.
      speciesSeen[key] = true;
      add(p);
    });
    recent.forEach(add);
    return out;
  }

  // Máximo de chips en la marquesina: con 8 el bucle mantiene una velocidad
  // legible y sigue habiendo al menos un nombre de cada especie disponible.
  var MAX_MARQUEE_CHIPS = 8;

  function pickMarqueeAnimals(animals, max) {
    var limit = max > 0 ? max : MAX_MARQUEE_CHIPS;
    var buckets = [];
    var index = {};
    (animals || []).forEach(function (p) {
      var key = speciesKeyOf(p);
      if (!index[key]) {
        index[key] = buckets.length;
        buckets.push([]);
      }
      buckets[index[key]].push(p);
    });
    // Si hay más especies que el máximo habitual, se amplía hasta 10 para
    // mantener al menos una por especie sin superar el tope visual.
    if (buckets.length > limit) limit = Math.min(10, buckets.length);
    var out = [];
    for (var round = 0; out.length < limit; round++) {
      var added = false;
      for (var i = 0; i < buckets.length && out.length < limit; i++) {
        if (buckets[i][round]) {
          out.push(buckets[i][round]);
          added = true;
        }
      }
      if (!added) break;
    }
    return out;
  }

  function initCarousel(root) {
    var track = root.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.carousel-slide'));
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
        Array.prototype.slice.call(dotsWrap.querySelectorAll('.carousel-dot')).forEach(function (d, i) { d.classList.toggle('active', i === index); });
      }
    }
    function go(i) { index = Math.min(Math.max(0, i), maxIndex()); update(); }
    function step(dir) { go(index + dir); }
    function start() { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches || slides.length <= calcPerView()) return; stop(); timer = window.setInterval(function () { go(index >= maxIndex() ? 0 : index + 1); }, 4500); }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    if (prev) prev.addEventListener('click', function () { step(-1); start(); });
    if (next) next.addEventListener('click', function () { step(1); start(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', start);
    window.addEventListener('resize', function () { renderDots(); update(); });
    renderDots(); update(); start();
  }

  function run() {
    initStoriesModal();
    var marquee = document.querySelector('[data-marquee]');
    var track = document.querySelector('[data-carousel-track]');
    var eventsGrid = document.querySelector('[data-events-stories]');
    if (!marquee && !track && !eventsGrid) return;

    var api = (typeof PublicacionesAPI !== 'undefined') ? PublicacionesAPI : null;
    if (!api) return;

    var loadHome = (typeof api.loadHome === 'function') ? api.loadHome() : api.load();
    var getHomePosts = (typeof api.getHomePostsFor === 'function')
      ? api.getHomePostsFor.bind(api)
      : api.getPostsFor.bind(api);
    loadHome.then(function () {
      // Animals for marquee + carousel. Se combinan por turnos para que las
      // especies de «otros» no queden siempre detrás de perros y gatos.
      var groups = ['gatos', 'perros', 'otros', 'acogidas'].map(function (s) {
        return getHomePosts(s) || [];
      });
      var animals = [];
      var max = groups.reduce(function (n, list) { return Math.max(n, list.length); }, 0);
      for (var i = 0; i < max; i++) {
        groups.forEach(function (list) {
          if (list[i]) animals.push(list[i]);
        });
      }
      animals = uniquePosts(animals);

      // Marquee: only names + icon (máximo 8, repartidos por especie)
      if (marquee) {
        var marqueeAnimals = pickMarqueeAnimals(animals, MAX_MARQUEE_CHIPS);
        var chips = marqueeAnimals.map(function (p) {
          return '<span class="chip">' + animalIcon(p) + '<span>' + esc(animalName(p)) + '</span></span>';
        });
        // duplicate for seamless loop
        marquee.innerHTML = chips.concat(chips).join('');
      }

      // Carousel: máximo 10, urgentes primero, luego el más reciente de cada
      // especie y el resto con los más recientes publicados.
      var carouselAnimals = pickCarouselAnimals(animals, 10);

      if (track) {
        track.innerHTML = carouselAnimals.map(function (p) {
          var url = fichaUrl(p);
          var img = imgOf(p);
          var alt = altOf(p);
          var meta = p.category || 'Adopción';
          var badges = (window.NebakBadges && typeof window.NebakBadges.html === 'function') ? window.NebakBadges.html(p) : '';
          return '<div class="carousel-slide"><article class="card"><a href="' + escAttr(url) + '"><img src="' + escAttr(img) + '" alt="' + escAttr(alt) + '" loading="lazy" onerror="this.onerror=null;this.src=\'assets/images/brand/logo.jpg\'"></a><div class="card-body">' + badges + '<p class="meta">' + esc(meta) + '</p><h3>' + esc(p.title) + '</h3><a class="card-link" href="' + escAttr(url) + '">Conocer historia →</a></div></article></div>';
        }).join('');
        var carouselRoot = track.closest('[data-carousel]');
        if (carouselRoot) initCarousel(carouselRoot);
      }

      // Events + stories: eventos, recuerdos y prensa (sin finales felices ni
      // fichas de animales). Máximo 4: la destacada de cada categoría o, si no
      // hay, la más reciente; el resto se completa con las mejores restantes.
      if (eventsGrid && !eventsGrid.querySelector('.home-story-card')) {
        var editorialPosts = uniquePosts((getHomePosts('eventos') || []).concat(getHomePosts('historias') || []));
        var stories = pickHomeStories(editorialPosts, MAX_HOME_STORIES);
        if (!stories.length) {
          eventsGrid.innerHTML = '<div class="home-stories-empty"><strong>Próximamente</strong><p>Todavía no hay eventos ni historias publicados. Vuelve pronto para ver las novedades.</p></div>';
        } else {
          eventsGrid.innerHTML = stories.map(homeStoryCardHTML).join('');
        }
      }
    }).catch(function () {
      if (eventsGrid) {
        eventsGrid.innerHTML = '<div class="home-stories-empty"><strong>No se han podido cargar</strong><p>Inténtalo de nuevo en unos minutos.</p></div>';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
