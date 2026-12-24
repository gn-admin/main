(function () {
  'use strict';

  function raizRelativa() {
    var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
    if (link) {
      var href = link.getAttribute('href') || '';
      if (href.indexOf('../') === 0) return '../';
    }
    return '';
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderError(root, message) {
    root.innerHTML = '<a class="card-link" href="../historias/eventos/">← Volver a historias</a>' +
      '<div class="post-sheet" style="margin-top:1rem"><h1>No encontramos esta ficha</h1><p>' + esc(message) + '</p><p><a class="btn btn-primary" href="../historias/eventos/">Ver historias</a></p></div>';
  }

  function getCatalogPosts() {
    if (typeof PublicacionesAPI !== 'undefined' && PublicacionesAPI && typeof PublicacionesAPI.getAllPosts === 'function') {
      var loaded = PublicacionesAPI.getAllPosts() || [];
      if (loaded.length) return Promise.resolve(loaded);
      if (typeof PublicacionesAPI.load === 'function') {
        return PublicacionesAPI.load().then(function () {
          return PublicacionesAPI.getAllPosts() || [];
        }).catch(function () { return loaded; });
      }
      return Promise.resolve(loaded);
    }
    if (typeof HistoriasAPI !== 'undefined' && typeof HistoriasAPI.getAllPosts === 'function') {
      return Promise.resolve(HistoriasAPI.getAllPosts() || []);
    }
    return Promise.resolve([]);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('blogPostDetail');
    if (!root || typeof HistoriasAPI === 'undefined') return;
    if (typeof PostTemplate === 'undefined') {
      renderError(root, 'No se pudo cargar la plantilla de la ficha.');
      return;
    }
    var params = new URLSearchParams(window.location.search);
    var slug = params.get('slug');
    var fromParam = params.get('from');
    if (!slug) { renderError(root, 'El enlace no incluye el identificador de la publicación.'); return; }
    HistoriasAPI.loadPost(slug).then(function (resultado) {
      var post = resultado && resultado.post;
      if (!post) {
        if (resultado && resultado.gone) {
          var meta = document.createElement('meta');
          meta.name = 'robots';
          meta.content = 'noindex,nofollow';
          document.head.appendChild(meta);
        }
        renderError(root, (resultado && resultado.gone)
          ? (resultado.message || 'Esta publicación se ha retirado.')
          : 'Puede que la publicación se haya movido o ya no esté disponible.');
        return;
      }
      // Slug histórico: misma ficha, URL nueva (sin recargar).
      if (resultado.redirect && resultado.redirect.slug && resultado.redirect.slug !== post.slug) {
        params.set('slug', resultado.redirect.slug);
        if (window.history && history.replaceState) {
          history.replaceState(null, '', 'post/?' + params.toString());
        }
      }
      // La ficha estática es la canónica: evita que el SPA compita en buscadores.
      if (post && post.urlEstatica) {
        var estatica = post.urlEstatica;
        if (!/^https?:\/\//i.test(estatica)) {
          estatica = raizRelativa() + post.urlEstatica;
        }
        var canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement('link');
          canonical.rel = 'canonical';
          document.head.appendChild(canonical);
        }
        canonical.href = estatica;
      }
      document.title = post.title + ' · Grupo Nebak';
      getCatalogPosts().catch(function () { return []; }).then(function (pool) {
        var relacionadas = (typeof PostTemplate.relacionadas === 'function')
          ? PostTemplate.relacionadas(post, pool, { limit: 4 })
          : [];
        root.innerHTML = PostTemplate.renderArticle(post, {
          from: fromParam,
          fallbackImage: HistoriasAPI.fallbackImage,
          related: relacionadas,
          relatedUrl: function (p) {
            if (p && p.urlEstatica) return raizRelativa() + p.urlEstatica;
            return raizRelativa() + 'post/?slug=' + encodeURIComponent(p.slug || '');
          }
        });
        PostTemplate.initCarousels(root);
      });
    }).catch(function (err) {
      renderError(root, 'No se pudo cargar la publicación. Comprueba tu conexión o inténtalo de nuevo.');
      console.error(err);
    });
  });
})();
