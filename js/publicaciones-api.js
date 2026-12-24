/*
 * Acceso único a las publicaciones del sitio.
 *
 * Fase 1: todo se sirve desde `data/blog-posts.json` (modo fake) y no se hace
 * ninguna petición al canal. El camino 'real' ya está implementado (envelope,
 * JSONP y normalización) pero permanece inactivo mientras
 * `js/data-source.js` no marque una sección como 'real'.
 *
 * Contrato de salida (lo que consumen blog-api.js, blog-render*.js y main.js):
 *   load()               -> Promise<{site, posts, sections}>
 *   getAllPosts()        -> Post[]            (copia, mismo orden que el JSON)
 *   getPostsFor(section) -> Post[]            (solo esa sección; en 'real' nunca mezcla fake)
 *   getPostBySlug(slug)  -> Post | null
 *   getSiteConfig()      -> site
 *   fallbackImage(src)   -> src | imagen por defecto
 */
var PublicacionesAPI = (function () {
  'use strict';

  var LOCAL_DATA_URL = 'data/blog-posts.json';
  var STATIC_DATA_URL = 'data/publicaciones.json';
  var STATIC_HOME_URL = 'data/publicaciones-home.json';
  var STATIC_TAXONOMIAS_URL = 'data/taxonomias.json';

  var FALLBACK_IMAGE = 'assets/images/brand/logo.jpg';

  // Sección -> ámbito en los datos locales y consulta al canal público.
  //   scope 'category': posee esas categorías del JSON (una ficha por sección).
  //   scope 'rest':     feed editorial: todo lo que no es una ficha de animal
  //                     (historias, eventos, D.E.P, finales felices y casos).
  //   scope 'view':     vista sobre el catálogo completo (home); no posee datos.
  // `query: null` = el canal todavía no emite esa sección.
  var SECTIONS = {
    historias: {
      scope: 'rest',
      query: { endpoint: 'historias-publicas' }
    },
    gatos: {
      scope: 'category',
      categories: ['Gatos en adopción'],
      query: { endpoint: 'animales-publicos', species: 'gato', status: 'en_adopcion' }
    },
    perros: {
      scope: 'category',
      categories: ['Perros en adopción'],
      query: { endpoint: 'animales-publicos', species: 'perro', status: 'en_adopcion' }
    },
    otros: {
      scope: 'category',
      categories: ['Otros en adopción', 'Otros'],
      // Sin categoría pública propia: se pide el listado de adopciones y el
      // filtro por especie se aplica en cliente (ver `esOtroPost`).
      query: { endpoint: 'animales-publicos', status: 'en_adopcion', pageSize: 50 }
    },
    acogidas: {
      scope: 'category',
      categories: ['Acogida', 'Acogidas'],
      // Puente R1: `publicaciones&status=en_acogida` incluye animales y
      // grupos (`animal_grupo`) sin duplicar al miembro. `animales-publicos`
      // mantiene `type=animal` y no llega a los grupos.
      query: { endpoint: 'publicaciones', status: 'en_acogida' }
    },
    adoptados: {
      scope: 'category',
      categories: ['Adoptados'],
      query: { endpoint: 'animales-publicos', status: 'adoptado' }
    },
    casosExternos: {
      scope: 'category',
      categories: ['Caso externo'],
      query: { endpoint: 'publicaciones', category: 'Caso externo' }
    },
    grupos: {
      scope: 'category',
      categories: ['Grupo', 'Grupos'],
      query: { endpoint: 'publicaciones', type: 'animal_grupo' }
    },
    eventos: {
      scope: 'category',
      categories: ['Evento', 'Eventos'],
      query: { endpoint: 'publicaciones', type: 'evento' }
    },
    finalesFelices: {
      scope: 'category',
      categories: [],
      query: { endpoint: 'finales-felices-publicos' }
    },
    apadrinamiento: {
      scope: 'category',
      categories: ['Apadrinamiento'],
      query: null
    },
    home: {
      scope: 'view',
      query: { endpoint: 'publicaciones' }
    }
  };

  // Categorías que el índice de historias nunca muestra (espejo de
  // blog-render-index.js): su feed es el resto editorial.
  var HISTORIAS_EXCLUDED = ['Acogida', 'Acogidas', 'Gatos en adopción', 'Perros en adopción', 'Otros en adopción', 'Otros', 'SC'];

  var fake = null;          // { site, posts }
  var fakePending = null;
  var loaded = null;        // resultado de load()
  var pending = null;
  var realPosts = {};       // sección -> Post[]
  var realPending = {};     // sección -> Promise
  var realServed = {};      // sección -> true si el canal respondió
  var realBySlug = {};      // slug -> sección real que lo sirvió
  var staticData = null;    // { posts, site } de data/publicaciones.json
  var staticPending = null;
  var homeStaticData = null; // { posts, site } de data/publicaciones-home.json
  var homeStaticPending = null;

  // ---------- configuración ----------

  function config() {
    return (typeof window !== 'undefined' && window.NEBAK_DATA_SOURCE) ? window.NEBAK_DATA_SOURCE : {};
  }

  function options() {
    return config().options || {};
  }

  function endpointBase() {
    return String(config().endpointBase || '').trim().replace(/\/+$/, '');
  }

  function modeFor(section) {
    var cfg = config();
    var sectionCfg = (cfg.sections && cfg.sections[section]) || {};
    var mode = sectionCfg.mode || cfg.defaultMode || 'fake';
    if (mode !== 'real' && mode !== 'fake') mode = 'fake';
    if (mode === 'real') {
      var def = SECTIONS[section];
      if (!endpointBase() || !def || !def.query) {
        if (options().debug) {
          console.warn('[datos] sección "' + section + '" sin canal disponible: se usa fake');
        }
        mode = 'fake';
      }
    }
    return mode;
  }

  function realSections() {
    var out = [];
    for (var name in SECTIONS) {
      if (Object.prototype.hasOwnProperty.call(SECTIONS, name) && modeFor(name) === 'real') out.push(name);
    }
    return out;
  }

  // ---------- normalización ----------

  // Acepta tanto el formato local como el payload del canal y devuelve el
  // `Post` interno que ya esperan los renderizadores.
  // `opciones.canal` marca que la fila proviene del canal público y, por tanto,
  // tiene página estática generada: se añade `urlEstatica`.
  function normalizePost(raw, opciones) {
    var deCanal = !!(opciones && opciones.canal);
    if (!raw || typeof raw !== 'object') return null;
    var post = {};
    for (var key in raw) {
      if (Object.prototype.hasOwnProperty.call(raw, key)) post[key] = raw[key];
    }
    if (!post.content && post.contentHtml) post.content = post.contentHtml;
    if (!post.date && post.publishedAt) post.date = post.publishedAt;
    if (!post.image && post.coverImage && post.coverImage.src) post.image = post.coverImage.src;
    if (!post.imageAlt && post.coverImage && post.coverImage.alt) post.imageAlt = post.coverImage.alt;
    if (!post.publication) {
      var pub = {};
      if (Array.isArray(post.icons)) pub.icons = post.icons;
      if (Array.isArray(post.gallery)) pub.gallery = post.gallery;
      if (Array.isArray(post.videos)) pub.videos = post.videos;
      if (pub.icons || pub.gallery || pub.videos) {
        pub.schema = 'nebak-post-v1';
        post.publication = pub;
      }
    }
    // Solo las publicaciones que existen en el canal tienen página estática
    // generada por el prerender; las fichas locales mantienen su enlace dinámico.
    if (deCanal && post.slug) {
      post.urlEstatica = 'publicaciones/' + encodeURIComponent(String(post.slug)) + '.html';
    }
    return post;
  }

  // `foster.active` es un flag derivado del canal (acogida temporal activa).
  // Puede venir en la raíz o dentro del bloque `animal`; se aceptan las dos
  // formas para que la ficha y los listados no dependan del formato.
  function isFosterActive(post) {
    if (!post || typeof post !== 'object') return false;
    if (post.foster && post.foster.active) return true;
    return !!(post.animal && post.animal.foster && post.animal.foster.active);
  }

  // «Otros» no tiene categoría pública propia: se sirve del listado de
  // animales en adopción y se queda con las especies que no tienen página
  // propia (perro y gato). También descarta los adoptados que llegan en el
  // JSON estático.
  function esOtroPost(post) {
    if (!post || !post.slug) return false;
    if (post.status !== 'en_adopcion') return false;
    var species = String((post.animal && post.animal.species) || '').toLowerCase().trim();
    return !!species && species !== 'perro' && species !== 'gato';
  }

  // Los grupos (`animal_grupo`) comparten categoría con la especie (perros,
  // gatos), pero además forman su propia sección para el feed de historias.
  function esGrupoPost(post) {
    return !!(post && (post.isGroup === true || String(post.type || '') === 'animal_grupo'));
  }

  function normalizeDataset(data) {
    var site = (data && data.site) ? data.site : {};
    var posts = (data && Array.isArray(data.posts)) ? data.posts.map(normalizePost).filter(Boolean) : [];
    return { site: site, posts: posts };
  }

  // ---------- carga local (fake) ----------

  function loadFake() {
    if (fake) return Promise.resolve(fake);
    if (!fakePending) {
      fakePending = requestJson(staticUrl(LOCAL_DATA_URL)).then(function (data) {
        fake = normalizeDataset(data);
        return fake;
      }).catch(function (err) {
        console.error('[publicaciones-api]', err);
        fake = { site: {}, posts: [] };
        return fake;
      }).then(function (result) {
        fakePending = null;
        return result;
      });
    }
    return fakePending;
  }

  // ---------- datos estáticos (Fase 1 del plan de datos) ----------

  function staticMode() {
    return !!config().staticMode;
  }

  // Las fichas estáticas viven en la raíz del sitio; las páginas de sección
  // (gatos, perros, historias…) necesitan el prefijo ../ para llegar a data/.
  function staticUrl(nombre) {
    if (typeof document === 'undefined') return nombre;
    var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
    if (link) {
      var href = link.getAttribute('href') || '';
      var prefijo = href.match(/^(\.\.\/)+/);
      if (prefijo) return prefijo[0] + nombre;
    }
    return nombre;
  }

  function loadStatic() {
    if (staticData) return Promise.resolve(staticData);
    if (staticPending) return staticPending;
    staticPending = requestJson(staticUrl(STATIC_DATA_URL)).then(function (data) {
      var rows = (data && Array.isArray(data.posts)) ? data.posts
        : (data && Array.isArray(data.data) ? data.data : []);
      var posts = rows.map(function (row) { return normalizePost(row, { canal: true }); }).filter(Boolean);
      var bySection = {};
      posts.forEach(function (post) {
        var owner = fakeSectionFor(post);
        if (!bySection[owner]) bySection[owner] = [];
        bySection[owner].push(post);
      });
      if (!bySection['acogidas']) bySection['acogidas'] = [];
      posts.forEach(function (post) {
        if (!isFosterActive(post)) return;
        var exists = bySection['acogidas'].some(function (p) { return p.slug === post.slug; });
        if (!exists) bySection['acogidas'].push(post);
      });
      // Un grupo pertenece a su categoría de especie y también a «grupos», que
      // es el feed que consume historias. Así la tarjeta no desaparece de
      // perros/gatos y sí aparece como una historia más.
      if (!bySection['grupos']) bySection['grupos'] = [];
      posts.forEach(function (post) {
        if (!esGrupoPost(post)) return;
        var exists = bySection['grupos'].some(function (p) { return p.slug === post.slug; });
        if (!exists) bySection['grupos'].push(post);
      });
      realSections().forEach(function (section) {
        var list = section === 'otros' ? posts.filter(esOtroPost) : (bySection[section] || []);
        realPosts[section] = list;
        realServed[section] = true;
        list.forEach(function (post) { if (post.slug) realBySlug[post.slug] = section; });
      });
      staticData = { posts: posts, site: (data && data.site) || {} };
      return staticData;
    }).catch(function (err) {
      console.warn('[datos] no se pudo leer ' + STATIC_DATA_URL + '; se usa el canal: ' + (err && err.message));
      staticData = { posts: [], site: {} };
      throw err;
    }).then(function (result) {
      staticPending = null;
      return result;
    });
    return staticPending;
  }

  // Portada: JSON ligero con solo los campos que usan marquesina, carrusel e
  // historias. No sustituye a loadStatic(), que sigue sirviendo el catálogo
  // completo al chat y a las secciones.
  function loadHome() {
    if (homeStaticData) return Promise.resolve(homeStaticData);
    if (homeStaticPending) return homeStaticPending;
    homeStaticPending = requestJson(staticUrl(STATIC_HOME_URL)).then(function (data) {
      var rows = (data && Array.isArray(data.posts)) ? data.posts
        : (data && Array.isArray(data.data) ? data.data : []);
      var posts = rows.map(function (row) { return normalizePost(row, { canal: true }); }).filter(Boolean);
      homeStaticData = { posts: posts, site: (data && data.site) || {} };
      return homeStaticData;
    }).catch(function (err) {
      console.warn('[datos] no se pudo leer ' + STATIC_HOME_URL + '; se usa el catálogo completo: ' + (err && err.message));
      return load().then(function () {
        homeStaticData = { posts: mergedPosts(), site: fake ? fake.site : {} };
        return homeStaticData;
      });
    }).then(function (result) {
      homeStaticPending = null;
      return result;
    }, function (err) {
      homeStaticPending = null;
      throw err;
    });
    return homeStaticPending;
  }

  // Misma separación por sección que loadStatic(), pero sobre el JSON ligero.
  function getHomePostsFor(section) {
    if (!homeStaticData) return [];
    var posts = homeStaticData.posts || [];
    var def = SECTIONS[section];
    if (!def || def.scope === 'view') return posts.slice();
    if (section === 'otros') return posts.filter(esOtroPost);
    if (section === 'acogidas') {
      var list = posts.filter(function (p) { return fakeSectionFor(p) === 'acogidas'; });
      var seen = {};
      list.forEach(function (p) { if (p && p.slug) seen[p.slug] = true; });
      posts.forEach(function (p) {
        if (!p || p.status === 'gone' || p.redirect) return;
        if (!isFosterActive(p)) return;
        if (p.slug && seen[p.slug]) return;
        seen[p.slug] = true;
        list.push(p);
      });
      return list.slice();
    }
    if (def.scope === 'rest') {
      return posts.filter(function (p) { return fakeSectionFor(p) === 'historias'; });
    }
    return posts.filter(function (p) { return fakeSectionFor(p) === section; });
  }

  // ---------- canal público (real, inactivo en Fase 1) ----------

  function buildQuery(params) {
    var parts = [];
    for (var key in params) {
      if (!Object.prototype.hasOwnProperty.call(params, key)) continue;
      var value = params[key];
      if (value === undefined || value === null || value === '') continue;
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    }
    return parts.join('&');
  }

  function withQuery(base, params) {
    var qs = buildQuery(params);
    if (!qs) return base;
    return base + (base.indexOf('?') === -1 ? '?' : '&') + qs;
  }

  function requestJson(url) {
    var opts = options();
    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeoutMs || 15000) : null;
    return fetch(url, {
      cache: 'no-store',
      credentials: 'omit',
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then(function (text) {
      return JSON.parse(text);
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  // JSONP: el canal no puede fijar cabeceras CORS (ContentService), así que es
  // el transporte de respaldo cuando `fetch` no está disponible o falla.
  function requestJsonp(base, params) {
    return new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') {
        reject(new Error('JSONP no disponible sin DOM'));
        return;
      }
      var name = '__gnPub' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () {
        finish(reject, new Error('JSONP: tiempo de espera agotado'));
      }, options().timeoutMs || 15000);

      function cleanup() {
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      function finish(fn, value) {
        if (done) return;
        done = true;
        cleanup();
        fn(value);
      }

      window[name] = function (data) { finish(resolve, data); };
      script.onerror = function () { finish(reject, new Error('JSONP: no se pudo cargar el canal')); };
      script.async = true;
      script.src = withQuery(base, shallow(params, { callback: name }));
      document.head.appendChild(script);
    });
  }

  var canalCliente = null;

  // Cliente único (js/canal-publico.js): fetch con respaldo JSONP, como el
  // contrato de admin-dashboard. Se recrea solo si cambia la base.
  function cliente() {
    var base = endpointBase();
    if (!base || typeof window === 'undefined' || !window.CanalPublico) return null;
    if (!canalCliente || canalCliente.base !== base) {
      canalCliente = {
        base: base,
        api: window.CanalPublico.crearCanal({ baseUrl: base, timeoutMs: options().timeoutMs || 15000 })
      };
    }
    return canalCliente.api;
  }

  function requestChannel(query) {
    var base = endpointBase();
    if (!base) return Promise.reject(new Error('endpointBase vacío'));
    var endpoint = query.endpoint;
    var params = shallow(query);
    delete params.endpoint;
    var api = cliente();
    if (api) {
      if (options().transport === 'jsonp') return api.jsonp(endpoint, params);
      return api.pedir(endpoint, params);
    }
    // Respaldo sin canal-publico.js (no debería ocurrir: se carga antes).
    if (options().transport === 'jsonp') return requestJsonp(base, query);
    return requestJson(base + '?' + buildQuery(query)).catch(function (err) {
      return requestJsonp(base, query).catch(function () { throw err; });
    });
  }

  // El canal responde {status, data, pagination}; 'warning' = hoja sin
  // configurar, 'error' = no encontrado, 'gone' = publicación retirada.
  function readEnvelope(res) {
    if (!res || typeof res !== 'object') throw new Error('Respuesta del canal no válida');
    if (res.status === 'warning' || res.status === 'error' || res.status === 'gone') {
      var err = new Error(res.error || 'Canal de publicaciones no disponible');
      err.status = res.status;
      err.code = res.code || '';
      throw err;
    }
    var rows = Array.isArray(res.data) ? res.data : (res.data ? [res.data] : []);
    return rows.map(function (fila) { return normalizePost(fila, { canal: true }); }).filter(Boolean);
  }

  function sectionQuery(section) {
    var def = SECTIONS[section];
    if (!def || !def.query) return null;
    var query = shallow(def.query);
    var pageSize = def.query.pageSize || options().pageSize || 24;
    query.pageSize = Math.min(50, Math.max(1, pageSize));
    return query;
  }

  function loadRealSection(section) {
    if (realServed[section]) return Promise.resolve(realPosts[section] || []);
    if (realPending[section]) return realPending[section];
    var query = sectionQuery(section);
    if (!query) {
      realServed[section] = true;
      realPosts[section] = [];
      return Promise.resolve([]);
    }
    realPending[section] = requestChannel(query).then(function (res) {
      var rows = readEnvelope(res);
      if (section === 'otros') rows = rows.filter(esOtroPost);
      realPosts[section] = rows;
      realPosts[section].forEach(function (post) {
        if (post && post.slug) realBySlug[post.slug] = section;
      });
      realServed[section] = true;
      return realPosts[section];
    }).then(function (posts) {
      realPending[section] = null;
      return posts;
    }, function (err) {
      realPending[section] = null;
      if (options().fallbackOnError) {
        console.warn('[datos] sección "' + section + '" no disponible; se mantiene fake: ' + (err && err.message));
      } else {
        realServed[section] = true;
        realPosts[section] = [];
      }
      throw err;
    });
    return realPending[section];
  }

  // ---------- mezcla de fuentes ----------

  // Sección local propietaria de una publicación: primera sección de categoría
  // que la reclama; el resto (historias, eventos, D.E.P…) pertenece a 'historias'.
  function fakeSectionFor(post) {
    if (post && String(post.type || '') === 'final_feliz') return 'finalesFelices';
    var category = String((post && post.category) || '').trim();
    for (var name in SECTIONS) {
      if (!Object.prototype.hasOwnProperty.call(SECTIONS, name)) continue;
      var def = SECTIONS[name];
      if (def.scope !== 'category' || !def.categories) continue;
      for (var i = 0; i < def.categories.length; i++) {
        if (def.categories[i] === category) return name;
      }
    }
    return 'historias';
  }

  // El fake de una sección solo se oculta cuando esa sección está en 'real' y
  // el canal ya respondió; si falló y hay fallback, el fake se mantiene.
  function fakeHiddenByReal(post) {
    var owner = fakeSectionFor(post);
    return modeFor(owner) === 'real' && !!realServed[owner];
  }

  function mergedPosts() {
    var out = [];
    var seen = {};
    realSections().forEach(function (section) {
      (realPosts[section] || []).forEach(function (post) {
        if (!post || !post.slug || seen[post.slug]) return;
        if (post.status === 'gone' || post.redirect) return;
        seen[post.slug] = true;
        out.push(post);
      });
    });
    var fakePosts = fake ? fake.posts : [];
    fakePosts.forEach(function (post) {
      if (!post || seen[post.slug]) return;
      if (fakeHiddenByReal(post)) return; // la sección ya se sirve del canal
      seen[post.slug] = true;
      out.push(post);
    });
    return out;
  }

  function inHistoriasFeed(post) {
    var category = String((post && post.category) || '').trim();
    return HISTORIAS_EXCLUDED.indexOf(category) === -1;
  }

  // Lectura por sección: en 'real' devuelve solo lo del canal; en 'fake' su
  // ámbito local (home, al ser una vista, ve todo lo cargado).
  function getPostsFor(section) {
    var def = SECTIONS[section];
    if (!def) return getAllPosts();
    if (modeFor(section) === 'real') {
      if (realServed[section]) {
        var list = (realPosts[section] || []).filter(function (p) {
          return !(p && (p.status === 'gone' || p.redirect));
        });
        if (section === 'acogidas') {
          var seen = {};
          list.forEach(function (p) { if (p && p.slug) seen[p.slug] = true; });
          Object.keys(realPosts).forEach(function (key) {
            (realPosts[key] || []).forEach(function (p) {
              if (!p || p.status === 'gone' || p.redirect) return;
              if (!isFosterActive(p)) return;
              if (p.slug && seen[p.slug]) return;
              seen[p.slug] = true;
              list.push(p);
            });
          });
        }
        return list.slice();
      }
      // Canal caído con fallback: la sección se queda con su fake, igual que
      // el feed, en vez de devolver una lista vacía.
      if (!options().fallbackOnError) return [];
    }
    if (def.scope === 'view') return getAllPosts();
    var out = [];
    var fakePosts = fake ? fake.posts : [];
    for (var i = 0; i < fakePosts.length; i++) {
      var post = fakePosts[i];
      if (realBySlug[post.slug]) continue; // una sección fake lee solo datos locales
      if (def.scope === 'rest') {
        if (inHistoriasFeed(post)) out.push(post);
        continue;
      }
      if (fakeSectionFor(post) === section) out.push(post);
      else if (section === 'grupos' && esGrupoPost(post)) out.push(post);
    }
    return out;
  }

  // ---------- API pública ----------

  function normalizeSections(sections) {
    if (sections === undefined || sections === null) return null;
    if (typeof sections === 'string') return [sections];
    return Array.isArray(sections) ? sections : null;
  }

  // Carga mínima: solo la sección pedida. El JSON local se descarga únicamente
  // si esa sección está en fake o si el canal falla y hay que degradar.
  function ensureSection(section) {
    var def = SECTIONS[section];
    if (!def) return load();                 // sección desconocida: catálogo
    if (def.scope === 'view') return load(); // 'home' es una vista de todo
    if (staticMode()) {
      return loadStatic().then(function () {
        return getPostsFor(section);
      }).catch(function () {
        if (modeFor(section) !== 'real') return loadFake();
        return loadRealSection(section).catch(function () {
          return options().fallbackOnError ? loadFake() : null;
        });
      });
    }
    if (modeFor(section) === 'real') {
      return loadRealSection(section).catch(function () {
        return options().fallbackOnError ? loadFake() : null;
      });
    }
    return loadFake();
  }

  // load()               -> catálogo completo (chat, home): fake + todas las reales
  // load(['gatos'])      -> solo esa sección (y solo su llamada al canal)
  function load(sections) {
    var list = normalizeSections(sections);
    if (list) {
      var seen = {};
      var uniq = [];
      list.forEach(function (section) {
        if (section && SECTIONS[section] && !seen[section]) {
          seen[section] = true;
          uniq.push(section);
        }
      });
      if (!uniq.length) {
        return Promise.resolve({ site: fake ? fake.site : {}, posts: [], sections: {} });
      }
      return Promise.all(uniq.map(ensureSection)).then(function () {
        var state = {};
        var posts = [];
        uniq.forEach(function (section) {
          state[section] = { mode: modeFor(section), served: !!realServed[section] };
          posts = posts.concat(getPostsFor(section));
        });
        return { site: fake ? fake.site : {}, posts: posts, sections: state };
      });
    }
    if (loaded) return Promise.resolve(loaded);
    if (pending) return pending;
    if (staticMode()) {
      pending = loadFake().then(function () {
        return loadStatic().then(function () { return true; }).catch(function () { return false; });
      }).then(function (staticOk) {
        var allSections = realSections();
        // Si el JSON estático no está disponible, se pide el catálogo al canal
        // (GAS) sección a sección, igual que en el modo real. Las vistas
        // (home) no poseen datos propios y no se consultan.
        var dataSections = allSections.filter(function (section) {
          return SECTIONS[section] && SECTIONS[section].scope !== 'view';
        });
        var byChannel = staticOk ? Promise.resolve() : Promise.all(dataSections.map(function (section) {
          return loadRealSection(section).catch(function () { return []; });
        }));
        return byChannel.then(function () {
          var state = {};
          allSections.forEach(function (section) {
            state[section] = { mode: 'real', served: !!realServed[section] };
          });
          return { site: fake.site, posts: mergedPosts(), sections: state };
        });
      }).then(function (result) {
        loaded = result;
        pending = null;
        return result;
      }).catch(function (err) {
        console.error('[publicaciones-api]', err);
        pending = null;
        loaded = { site: {}, posts: [], sections: {} };
        return loaded;
      });
      return pending;
    }
    pending = loadFake().then(function () {
      var allSections = realSections();
      if (!allSections.length) {
        return { site: fake.site, posts: fake.posts.slice(), sections: {} };
      }
      return Promise.all(allSections.map(function (section) {
        return loadRealSection(section).catch(function () { return []; });
      })).then(function () {
        var state = {};
        allSections.forEach(function (section) { state[section] = { mode: 'real', served: !!realServed[section] }; });
        return { site: fake.site, posts: mergedPosts(), sections: state };
      });
    }).then(function (result) {
      loaded = result;
      pending = null;
      return result;
    }).catch(function (err) {
      console.error('[publicaciones-api]', err);
      pending = null;
      loaded = { site: {}, posts: [], sections: {} };
      return loaded;
    });
    return pending;
  }  function getAllPosts() {
    return loaded ? loaded.posts.slice() : [];
  }

  // Detalle por ficha: una sola llamada 'publicacion&slug=' cuando está en real.
  function detalleReal() {
    var cfg = config();
    var sec = (cfg.sections && cfg.sections.detalle) || {};
    var mode = sec.mode || cfg.defaultMode || 'fake';
    return mode === 'real' && !!endpointBase();
  }

  function loadPost(slug) {
    var wanted = decodeURIComponent(String(slug || ''));
    if (!wanted) return Promise.resolve({ post: null, notFound: true });
    if (staticMode()) {
      return load().then(function () {
        var post = getPostBySlug(wanted) || localPostBySlug(wanted);
        if (post) return { post: post };
        // El slug puede ser nuevo y no estar aún en el JSON estático: se
        // pregunta al canal (GAS) antes de dar la ficha por inexistente.
        var api = cliente();
        if (!api) return { post: null, notFound: true };
        return api.ficha(wanted).then(function (res) {
          if (res && res.status === 'gone') return { post: null, gone: true, message: res.error || '' };
          if (!res || res.status !== 'success') {
            return { post: null, notFound: true, message: (res && res.error) || '' };
          }
          var found = normalizePost(res.data, { canal: true });
          if (found && found.slug) {
            found.url = 'post/?slug=' + encodeURIComponent(found.slug);
            realBySlug[found.slug] = 'detalle';
          }
          return { post: found, redirect: res.redirect || null };
        }).catch(function () {
          return { post: null, notFound: true };
        });
      });
    }
    var api = detalleReal() ? cliente() : null;
    if (!api) {
      return loadFake().then(function () { return { post: getPostBySlug(wanted) || localPostBySlug(wanted) }; });
    }
    return api.ficha(wanted).then(function (res) {
      if (res && res.status === 'gone') return { post: null, gone: true, message: res.error || '' };
      if (!res || res.status !== 'success') {
        // Compatibilidad: un enlace antiguo a una ficha local sigue abriéndose
        // aunque el canal no conozca ese slug.
        return loadFake().then(function () {
          var local = getPostBySlug(wanted) || localPostBySlug(wanted);
          if (local) return { post: local };
          return { post: null, notFound: true, message: (res && res.error) || '' };
        });
      }
      var post = normalizePost(res.data, { canal: true });
      if (post && post.slug) {
        post.url = 'post/?slug=' + encodeURIComponent(post.slug);
        realBySlug[post.slug] = 'detalle';
      }
      return { post: post, redirect: res.redirect || null };
    }).catch(function () {
      // Sin red: lo ya cargado en el listado sigue sirviendo la ficha.
      return load().then(function () { return { post: getPostBySlug(wanted) }; });
    });
  }

  // Búsqueda directa en el JSON local, aunque su sección ya esté en real:
  // conserva los enlaces antiguos a fichas que aún no están en el canal.
  function localPostBySlug(slug) {
    if (!fake) return null;
    var wanted = decodeURIComponent(String(slug || ''));
    for (var i = 0; i < fake.posts.length; i++) {
      if (fake.posts[i].slug === wanted) return fake.posts[i];
    }
    return null;
  }

  function getPostBySlug(slug) {
    if (!slug || !loaded) return null;
    var wanted = decodeURIComponent(String(slug));
    return loaded.posts.find(function (post) { return post.slug === wanted; }) || null;
  }

  function getSiteConfig() {
    return loaded ? loaded.site : {};
  }

  function getSource(section) {
    return modeFor(section);
  }

  // Taxonomías del canal (filtros). Devuelve la promesa del sobre.
  function taxonomias(type) {
    if (staticMode()) {
      return requestJson(staticUrl(STATIC_TAXONOMIAS_URL)).catch(function () {
        var query = { endpoint: 'taxonomias' };
        if (type) query.type = type;
        var api = cliente();
        if (api) return api.taxonomias(type);
        return requestChannel(query);
      });
    }
    var query = { endpoint: 'taxonomias' };
    if (type) query.type = type;
    var api = cliente();
    if (api) return api.taxonomias(type);
    return requestChannel(query);
  }

  function fallbackImage(src) {
    if (!src || !String(src).trim()) return FALLBACK_IMAGE;
    return String(src);
  }

  // Copia superficial: evita compartir la config entre llamadas.
  function shallow(base, extra) {
    var out = {};
    if (base) {
      for (var key in base) {
        if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key];
      }
    }
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
      }
    }
    return out;
  }

  return {
    load: load,
    loadHome: loadHome,
    getAllPosts: getAllPosts,
    getPostsFor: getPostsFor,
    getHomePostsFor: getHomePostsFor,
    getPostBySlug: getPostBySlug,
    loadPost: loadPost,
    getSiteConfig: getSiteConfig,
    getSource: getSource,
    taxonomias: taxonomias,
    fallbackImage: fallbackImage,
    urlEstatica: function (slug) {
      var s = String(slug == null ? '' : slug).trim();
      if (!s) return '';
      return 'publicaciones/' + encodeURIComponent(s) + '.html';
    }
  };
})();
