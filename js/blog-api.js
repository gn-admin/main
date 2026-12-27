/* Fachada de historias: delega en PublicacionesAPI (fuente configurable). */
var HistoriasAPI = (function () {
  'use strict';
  var FALLBACK_IMAGE = 'assets/images/brand/logo.jpg';

  // El feed de historias es el resto editorial; los eventos, los finales
  // felices y los adoptados van en sus propias secciones del canal y se suman
  // para alimentar las categorías públicas de Historias.
  var SECCIONES = ['historias', 'eventos', 'finalesFelices', 'adoptados'];

  function api() {
    return (typeof PublicacionesAPI !== 'undefined') ? PublicacionesAPI : null;
  }

  function mergePosts(a) {
    var out = [];
    var seen = {};
    SECCIONES.forEach(function (s) {
      (a.getPostsFor(s) || []).forEach(function (p) {
        if (!p) return;
        var clave = p.slug || (String(p.type || '') === 'final_feliz' ? 'ff:' + (p.id || p.title || p.date || '') : '');
        if (!clave || seen[clave]) return;
        seen[clave] = true;
        out.push(p);
      });
    });
    out.sort(function (x, y) {
      return String(y.date || '').localeCompare(String(x.date || ''));
    });
    return out;
  }

  function load() {
    var a = api();
    if (!a) return Promise.resolve({ site: {}, posts: [] });
    return a.load(SECCIONES).then(function () {
      return { site: a.getSiteConfig(), posts: mergePosts(a) };
    });
  }
  // El índice de historias lee 'historias' y 'grupos', no el catálogo completo:
  // así una sección en real no arrastra datos locales.
  function getAllPosts() { var a = api(); return a ? mergePosts(a) : []; }
  function getPostBySlug(slug) { var a = api(); return a ? a.getPostBySlug(slug) : null; }
  // Detalle asíncrono: usa 'publicacion&slug=' en modo real y cae al listado.
  function loadPost(slug) {
    var a = api();
    return a ? a.loadPost(slug) : Promise.resolve({ post: null, notFound: true });
  }
  function getSiteConfig() { var a = api(); return a ? a.getSiteConfig() : {}; }
  function fallbackImage(src) {
    if (!src || !String(src).trim()) return FALLBACK_IMAGE;
    return String(src);
  }
  return { load: load, getAllPosts: getAllPosts, getPostBySlug: getPostBySlug, loadPost: loadPost, getSiteConfig: getSiteConfig, fallbackImage: fallbackImage };
})();
