'use strict';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escAttr(v) { return esc(v); }

function weight(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function storyType(post) {
  var c = weight(post && post.category);
  var ty = weight(post && post.type);
  var t = weight((post && post.title) || '');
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

function esFichaAnimal(post) {
  if (!post) return false;
  var type = weight(post.type || '');
  if (type === 'animal' || type === 'animal_grupo') return true;
  return !!(post.animal && (post.animal.species || (Array.isArray(post.animal.names) && post.animal.names.length)));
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

var MAX_HOME_STORIES = 4;
var HOME_STORY_KEYS = ['evento', 'memory', 'prensa'];
var HOME_STORY_LABELS = { evento: 'Evento', memory: 'Recuerdo', prensa: 'Prensa' };

function homeStoryDate(p) {
  return String((p && (p.publishedAt || p.date || p.updatedAt)) || '');
}

function sortByRecent(list) {
  return (list || []).slice().sort(function (a, b) {
    return homeStoryDate(b).localeCompare(homeStoryDate(a));
  });
}

function homeStoryFeatured(p) {
  if (!p) return false;
  return p.featured === true || p.featured === 'true' || p.featured === 1 || p.featured === '1' || p.destacado === true;
}

function sortStoriesBest(list) {
  return (list || []).slice().sort(function (a, b) {
    var fa = homeStoryFeatured(a) ? 1 : 0;
    var fb = homeStoryFeatured(b) ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return homeStoryDate(b).localeCompare(homeStoryDate(a));
  });
}

function pickHomeStories(posts, max) {
  var limit = max > 0 ? max : MAX_HOME_STORIES;
  var pool = uniquePosts(posts).filter(function (p) {
    if (esFichaAnimal(p)) return false;
    return HOME_STORY_KEYS.indexOf(storyType(p)) !== -1;
  });
  var buckets = {};
  HOME_STORY_KEYS.forEach(function (key) {
    buckets[key] = sortStoriesBest(pool.filter(function (p) { return storyType(p) === key; }));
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

function imgUrl(p) {
  if (p && p.image) return p.image;
  if (p && p.coverImage && p.coverImage.src) return p.coverImage.src;
  return 'assets/images/logo.jpg';
}

function altText(p) {
  if (p && p.imageAlt) return p.imageAlt;
  return (p && p.title) || 'Animal';
}

function fichaUrl(p) {
  if (p && p.urlEstatica) return p.urlEstatica;
  return 'publicaciones/' + encodeURIComponent(p.slug) + '.html';
}

function homeStoryCardHTML(p) {
  var type = storyType(p);
  var url = fichaUrl(p);
  var img = imgUrl(p);
  var alt = altText(p);
  var date = homeStoryDateText(p);
  var featured = homeStoryFeatured(p);
  return '<article class="card home-story-card home-story-card--' + esc(type) + '">' +
    '<a class="home-story-media" href="' + escAttr(url) + '" tabindex="-1" aria-hidden="true">' +
      '<img src="' + escAttr(img) + '" alt="' + escAttr(alt) + '" loading="lazy" onerror="this.onerror=null;this.src=\'assets/images/logo.jpg\'">' +
    '</a>' +
    '<div class="card-body home-story-body">' +
      '<div class="home-story-meta">' +
        '<span class="home-story-type">' + esc(HOME_STORY_LABELS[type] || 'Historia') + '</span>' +
        (featured ? '<span class="home-story-featured">Destacado</span>' : '') +
      '</div>' +
      (date ? '<p class="home-story-date">' + esc(date) + '</p>' : '') +
      '<h3><a href="' + escAttr(url) + '">' + esc(p.title || '') + '</a></h3>' +
      '<a class="card-link" href="' + escAttr(url) + '">Ver historia →</a>' +
    '</div>' +
  '</article>';
}

function normalizePost(p) {
  var post = {};
  for (var key in p) {
    if (Object.prototype.hasOwnProperty.call(p, key)) post[key] = p[key];
  }
  if (!post.image && post.coverImage && post.coverImage.src) post.image = post.coverImage.src;
  if (!post.imageAlt && post.coverImage && post.coverImage.alt) post.imageAlt = post.coverImage.alt;
  if (!post.urlEstatica && post.slug) {
    post.urlEstatica = 'publicaciones/' + encodeURIComponent(String(post.slug)) + '.html';
  }
  return post;
}

function generarHomeStoriesHtml(publicaciones) {
  var posts = (publicaciones || []).map(normalizePost);
  var editorial = uniquePosts(posts.filter(function (p) {
    // Only eventos and historias (not fichas de animales)
    if (esFichaAnimal(p)) return false;
    return true;
  }));
  // Filter to eventos + historias categories (match home.js: getPostsFor('eventos') + getPostsFor('historias'))
  var eventos = posts.filter(function (p) {
    if (esFichaAnimal(p)) return false;
    var cat = String(p.category || '').toLowerCase();
    var type = String(p.type || '').toLowerCase();
    return type === 'evento' || /evento/.test(cat);
  });
  var historias = posts.filter(function (p) {
    if (esFichaAnimal(p)) return false;
    var cat = String(p.category || '').toLowerCase();
    var type = String(p.type || '').toLowerCase();
    if (type === 'evento' || /evento/.test(cat)) return false;
    // historias feed: excluded categories
    var excluded = ['acogida', 'acogidas', 'gatos en adopción', 'perros en adopción', 'otros en adopción', 'otros', 'sc'];
    if (excluded.indexOf(cat) !== -1) return false;
    return true;
  });
  var combined = uniquePosts(eventos.concat(historias));
  var stories = pickHomeStories(combined, MAX_HOME_STORIES);
  if (!stories.length) {
    return '<div class="home-stories-empty"><strong>Próximamente</strong><p>Todavía no hay eventos ni historias publicados. Vuelve pronto para ver las novedades.</p></div>';
  }
  return stories.map(homeStoryCardHTML).join('');
}

module.exports = {
  generarHomeStoriesHtml: generarHomeStoriesHtml,
  storyType: storyType,
  esFichaAnimal: esFichaAnimal,
  uniquePosts: uniquePosts,
  pickHomeStories: pickHomeStories,
  homeStoryCardHTML: homeStoryCardHTML
};
