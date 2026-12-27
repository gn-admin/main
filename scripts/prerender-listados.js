'use strict';

/*
 * Genera el HTML estático de los listados de adopción y de las secciones de
 * Historias durante el deploy. El JavaScript del cliente sigue gestionando
 * filtros y ordenación sobre esos mismos datos.
 */

const fs = require('node:fs');
const path = require('node:path');
const HomeStories = require('./home-stories.js');

const storyType = HomeStories.storyType;
const uniquePosts = HomeStories.uniquePosts;

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function norm(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function capitalizarTexto(v) {
  let s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(s) && s.length > 3) s = s.toLocaleLowerCase('es');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function urlFicha(p, prefix) {
  return prefix + 'publicaciones/' + encodeURIComponent(String(p.slug)) + '.html';
}

function imgOf(p, prefix) {
  let src = '';
  if (p && p.image) src = String(p.image);
  else if (p && p.coverImage && p.coverImage.src) src = String(p.coverImage.src);
  if (!src) src = 'assets/images/brand/logo.jpg';
  if (/^(https?:|\/\/|\/|\.\.\/|data:)/i.test(src)) return src;
  return prefix + src;
}

function altOf(p) {
  return (p && (p.imageAlt || p.title)) || 'Grupo Nebak';
}

function reciente(a, b) {
  const da = String((a && (a.date || a.publishedAt || a.updatedAt)) || '');
  const db = String((b && (b.date || b.publishedAt || b.updatedAt)) || '');
  return db.localeCompare(da);
}

// ---------- adopción ----------

const SECCIONES_ADOPCION = [
  { seccion: 'gatos', archivo: 'gatos-en-adopcion/index.html', prefix: '../' },
  { seccion: 'perros', archivo: 'perros-en-adopcion/index.html', prefix: '../' },
  { seccion: 'otros', archivo: 'otros-en-adopcion/index.html', prefix: '../' }
];

const CATEGORIAS_ADOPCION = {
  gatos: ['Gatos en adopción'],
  perros: ['Perros en adopción'],
  otros: ['Otros en adopción', 'Otros']
};

function esOtroPost(p) {
  if (!p || !p.slug) return false;
  if (p.status && p.status !== 'en_adopcion') return false;
  const species = String((p.animal && p.animal.species) || '').toLowerCase().trim();
  return !!species && species !== 'perro' && species !== 'gato';
}

function postsAdopcion(posts, seccion) {
  return uniquePosts(posts).filter(function (p) {
    if (seccion === 'otros') return esOtroPost(p);
    return CATEGORIAS_ADOPCION[seccion].indexOf(String((p && p.category) || '').trim()) !== -1;
  }).sort(reciente);
}

function datosAnimal(post) {
  const a = post && (post.animal || post.group);
  if (!a) return null;
  const species = capitalizarTexto(a.species || '');
  const breed = capitalizarTexto(a.breed || '');
  let sex = Array.isArray(a.sex) ? a.sex.filter(Boolean).join(' / ') : String(a.sex || '');
  sex = capitalizarTexto(sex);
  let age = '';
  if (a.age) {
    if (typeof a.age === 'string') age = a.age;
    else if (typeof a.age === 'object') age = a.age.label || [a.age.value, a.age.unit].filter(Boolean).join(' ');
  }
  if (!age) {
    const m = String((post.excerpt || '') + ' ' + (post.title || '')).match(/\b\d+\s*(?:años?|meses?)\b/i);
    if (m) age = m[0];
  }
  age = capitalizarTexto(age);
  const size = capitalizarTexto(a.size || '');
  return { species: species, breed: breed, sex: sex, age: age, size: size };
}

function datosAnimalTexto(post) {
  const d = datosAnimal(post);
  if (!d) return '';
  const seen = {};
  return [d.species, d.breed, d.sex, d.age, d.size].filter(function (v) {
    if (!v) return false;
    const k = String(v).toLowerCase();
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  }).join(' · ');
}

function tagFlags(p) {
  const tagsTxt = norm((p.tags || []).join(' '));
  const age = p.animal && p.animal.age;
  const ageTxt = norm(age && (typeof age === 'object' ? [age.label, age.value, age.unit].filter(Boolean).join(' ') : age));
  const t = norm([p.title || '', tagsTxt, ageTxt].join(' '));
  const saludEsp = !!(p.animal && p.animal.health && p.animal.health.specialNeeds === true);
  return {
    urgente: /urgent|urgente/.test(t),
    cachorro: /cachorr|gatit|\bbebes?\b/.test(t) || /\bmeses?\b/.test(ageTxt),
    especial: /necesidades especiales/.test(tagsTxt) || saludEsp ||
      /\b(cieg[oa]s?|tuert[oa]s?|neuron\w*|discapacidad(?:es)?|paralisis|epilepsia)\b/.test(t)
  };
}

function origenDe(post) {
  const vals = [];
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
  return /ayuntamiento|municipal/.test(norm([].concat(vals).join(' '))) ? 'ayuntamiento' : 'nebak';
}

function esApadrinable(post) {
  return !!(post && post.sponsor && post.sponsor.available);
}

function insigniasHTML(post) {
  const items = [];
  if (origenDe(post) === 'ayuntamiento') items.push('<span class="badge badge--ayuntamiento">Ayuntamiento</span>');
  if (esApadrinable(post)) items.push('<span class="badge badge--apadrinable">Apadrinable</span>');
  return items.length ? '<p class="badges">' + items.join('') + '</p>' : '';
}

function tarjetaAnimal(p, seccion, prefix) {
  const href = urlFicha(p, prefix);
  const img = imgOf(p, prefix);
  const flags = tagFlags(p);
  const badges = [];
  if (p.featured === true || p.featured === 'true' || p.featured === 1 || p.featured === '1' || p.destacado === true) badges.push('Destacado');
  if ((p.foster && p.foster.active) || (p.animal && p.animal.foster && p.animal.foster.active)) badges.push('En acogida');
  if (flags.urgente) badges.push('Urgente');
  if (flags.cachorro) badges.push('Cachorro');
  if (flags.especial) badges.push('Necesidades especiales');
  const metaFallback = (seccion === 'otros' && p.animal && p.animal.species) ? p.animal.species : (p.category || 'Adopción');
  const badgeHtml = '<p class="meta">' + esc(badges.length ? badges.join(' · ') : metaFallback) + '</p>';
  const factsTxt = datosAnimalTexto(p);
  return '<article class="card listing-card reveal is-visible">' +
    (img ? '<a href="' + esc(href) + '"><img src="' + esc(img) + '" alt="' + esc(p.title || 'Animal en adopción') + '" loading="lazy" decoding="async" onerror="window.__nebakImgFallback(this)"></a>' : '') +
    '<div class="card-body">' + insigniasHTML(p) + badgeHtml +
    '<h3><span>' + esc(p.title || '') + '</span></h3>' +
    (factsTxt ? '<p class="listing-facts">' + esc(factsTxt) + '</p>' : '') +
    '<a class="card-link" href="' + esc(href) + '">Ver ficha →</a></div></article>';
}

function generarListadoAdopcion(seccion, publicaciones, prefix) {
  const list = postsAdopcion(publicaciones, seccion);
  if (!list.length) return '<div class="listing-empty">No hay animales disponibles en este momento.</div>';
  return list.map(function (p) { return tarjetaAnimal(p, seccion, prefix || '../'); }).join('');
}

// ---------- historias ----------

const CATEGORIAS_HISTORIAS = {
  'finales-felices': {
    key: 'adopted', archivo: 'historias/finales-felices/index.html', label: 'Finales felices', link: 'Ver historia',
    empty: 'Todavía no hay finales felices publicados.'
  },
  recuerdos: {
    key: 'memory', archivo: 'historias/recuerdos/index.html', label: 'Recuerdos', link: 'Ver recuerdo',
    empty: 'Todavía no hay recuerdos publicados.'
  },
  prensa: {
    key: 'prensa', archivo: 'historias/prensa/index.html', label: 'Prensa', link: 'Ver noticia',
    empty: 'Todavía no hay publicaciones de prensa.'
  },
  otros: {
    key: 'other', archivo: 'historias/otros/index.html', label: 'Otros', link: 'Ver historia',
    empty: 'Todavía no hay más historias publicadas.'
  }
};
const PREFIX_HISTORIAS = '../../';

function esExcluidaHistorias(cat) {
  const c = norm(cat).replace(/\./g, '').trim();
  if (!c) return false;
  if (c === 'sc') return true;
  if (c.indexOf('caso externo') !== -1) return true;
  if (c.indexOf('acogida') !== -1) return true;
  if (c.indexOf('gatos en adopcion') !== -1 || c.indexOf('perros en adopcion') !== -1) return true;
  if (c.indexOf('grupo') !== -1) return true;
  return false;
}

// HistoriasAPI mezcla las secciones historias, eventos, finalesFelices y
// adoptados. Las categorías de animales en adopción quedan fuera.
function esCategoriaDeOtraSeccion(p) {
  const c = String((p && p.category) || '').trim();
  return c === 'Otros' || c === 'Otros en adopción' || c === 'Apadrinamiento';
}

function poolHistorias(posts) {
  return uniquePosts(posts).filter(function (p) {
    const esFinal = String((p && p.type) || '') === 'final_feliz';
    if (!esFinal && esCategoriaDeOtraSeccion(p)) return false;
    return !esExcluidaHistorias(p && p.category);
  }).sort(reciente);
}

function fechaIso(p) {
  return String((p && (p.date || p.publishedAt || p.updatedAt)) || '').slice(0, 10);
}

function fechaTexto(p) {
  if (p && p.dateFormatted) return p.dateFormatted;
  const iso = fechaIso(p);
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\.$/, '');
  } catch (e) { return iso; }
}

function fichaHistoriaHTML(p, cat, prefix) {
  const url = urlFicha(p, prefix);
  const img = imgOf(p, prefix);
  return '<article class="card listing-card reveal is-visible">' +
    '<a href="' + esc(url) + '" aria-label="' + esc(p.title || '') + '">' +
      '<img src="' + esc(img) + '" alt="' + esc(altOf(p)) + '" loading="lazy" decoding="async" onerror="window.__nebakImgFallback(this)">' +
    '</a>' +
    '<div class="card-body">' +
      '<p class="meta">' + esc(cat.label) + (fechaTexto(p) ? ' · ' + esc(fechaTexto(p)) : '') + '</p>' +
      '<h3>' + esc(p.title || '') + '</h3>' +
      '<a class="card-link" href="' + esc(url) + '">' + esc(cat.link) + ' →</a>' +
    '</div>' +
  '</article>';
}

function tipoAnimalEspecie(raw) {
  const s = norm(raw).trim();
  if (!s) return '';
  if (s.indexOf('perr') === 0 || /\bperr[oa]s?\b|\bcachorr/.test(s)) return 'Perro';
  if (s.indexOf('gat') === 0 || /\bgat[oa]s?\b|\bgatit|\bfelin/.test(s)) return 'Gato';
  if (/^otr[oa]s?$/.test(s)) return 'Otro';
  if (/^aves?$|^pajar[oa]s?$/.test(s)) return 'Ave';
  if (/^conej/.test(s)) return 'Conejo';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function tipoAnimalFinalFeliz(p) {
  const directo = (p && (p.animalType || p.animal_type || p.especie || p.species ||
    (p.animal && p.animal.species))) || '';
  let tipo = tipoAnimalEspecie(directo);
  if (!tipo) {
    const titulo = norm((p && p.title) || '');
    if (/\bperr[oa]s?\b|\bcachorr/.test(titulo)) tipo = 'Perro';
    else if (/\bgat[oa]s?\b|\bgatit|\bfelin/.test(titulo)) tipo = 'Gato';
    else if (/\bconej/.test(titulo)) tipo = 'Conejo';
    else if (/\baves?\b|\bpajar/.test(titulo)) tipo = 'Ave';
    else if (/\bhuron/.test(titulo)) tipo = 'Hurón';
    else if (/\btortuga/.test(titulo)) tipo = 'Tortuga';
  }
  return tipo || 'Animal adoptado';
}

function generarCategoriaHistorias(slug, publicaciones) {
  const cat = CATEGORIAS_HISTORIAS[slug];
  if (!cat) return '';
  const list = poolHistorias(publicaciones).filter(function (p) { return storyType(p) === cat.key; }).sort(reciente);
  if (cat.key === 'adopted') {
    if (!list.length) return '<div class="listing-empty">' + esc(cat.empty) + '</div>';
    return '<div class="finales-grid">' + list.map(function (p) {
      const tipo = tipoAnimalFinalFeliz(p);
      const titulo = p.title || '';
      const alt = p.imageAlt || (titulo + (tipo ? ' · ' + tipo : '')) || 'Final feliz';
      return '<figure class="final-feliz">' +
        '<img src="' + esc(imgOf(p, PREFIX_HISTORIAS)) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" onerror="window.__nebakImgFallback(this)">' +
        '<figcaption>' +
          '<span class="final-feliz-tipo">' + esc(tipo) + '</span>' +
          '<span class="final-feliz-nombre">' + esc(titulo) + '</span>' +
        '</figcaption>' +
      '</figure>';
    }).join('') + '</div>';
  }
  if (!list.length) return '<div class="listing-empty">' + esc(cat.empty) + '</div>';
  return '<div class="listing-grid" data-grid>' +
    list.map(function (p) { return fichaHistoriaHTML(p, cat, PREFIX_HISTORIAS); }).join('') +
  '</div>';
}

// ---------- inyección en HTML ----------

function reemplazarMarcadores(texto, html) {
  const re = /(<!-- listado:start -->)[\s\S]*?(<!-- listado:end -->)/;
  if (!re.test(texto)) return null;
  return texto.replace(re, function (todo, inicio, fin) {
    return inicio + '\n' + html + '\n' + fin;
  });
}

function actualizarListados(root, publicaciones) {
  const posts = Array.isArray(publicaciones) ? publicaciones : [];
  const cambios = [];
  SECCIONES_ADOPCION.forEach(function (item) {
    const archivo = path.join(root, item.archivo);
    if (!fs.existsSync(archivo)) return;
    const html = generarListadoAdopcion(item.seccion, posts, item.prefix);
    const original = fs.readFileSync(archivo, 'utf8');
    const nuevo = reemplazarMarcadores(original, html);
    if (nuevo === null) return;
    if (nuevo !== original) {
      fs.writeFileSync(archivo, nuevo, 'utf8');
      cambios.push(item.archivo);
    }
  });
  Object.keys(CATEGORIAS_HISTORIAS).forEach(function (slug) {
    const item = CATEGORIAS_HISTORIAS[slug];
    const archivo = path.join(root, item.archivo);
    if (!fs.existsSync(archivo)) return;
    const html = generarCategoriaHistorias(slug, posts);
    const original = fs.readFileSync(archivo, 'utf8');
    const nuevo = reemplazarMarcadores(original, html);
    if (nuevo === null) return;
    if (nuevo !== original) {
      fs.writeFileSync(archivo, nuevo, 'utf8');
      cambios.push(item.archivo);
    }
  });
  return cambios;
}

module.exports = { actualizarListados };
