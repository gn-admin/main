/*
 * Búsqueda de publicaciones para el asistente (chat) y los listados de adopción.
 *
 * Se indexan las fichas por campos útiles (nombre, especie, raza, sexo, edad,
 * tamaño, carácter, etiquetas, estado, origen...) y se puntúan las
 * coincidencias con sinónimos (gato/gata/felino, perro/cachorro, ave/pájaro,
 * evento/jornada...). El texto libre de la descripción de una ficha de animal
 * NO se usa para devolver resultados: así una palabra suelta del cuerpo no
 * hace aparecer animales que no encajan con lo pedido. En eventos e historias
 * el extracto sí se tiene en cuenta como apoyo.
 *
 * API:
 *   window.NebakBusqueda.buscar(posts, consulta, filtro, limite)
 *     -> [{ post, score, tipo, etiqueta }]  (mejor puntuación primero; 8 por defecto)
 *   filtro: '' | 'animales' | 'eventos' | 'historias' | 'acogida' |
 *           'adopcion' | 'gatos' | 'perros' | 'ayuntamiento' | 'nebak'
 *   Las palabras de origen de la consulta (ayuntamiento, municipal...,
 *   propio, nebak...) buscan solo fichas de animal de ese origen; si no
 *   quedan más palabras útiles, se listan las primeras de ese origen. Un
 *   filtro de origen explícito ('ayuntamiento' o 'nebak') manda sobre la
 *   palabra de origen de la consulta.
 *   Una consulta con texto pero sin palabras útiles (solo artículos,
 *   preposiciones o palabras de una letra) devuelve [] en vez del catálogo.
 *   window.NebakBusqueda.coincide(post, consulta)
 *     -> true/false; para los buscadores de los listados (todas las palabras
 *        útiles de la consulta deben coincidir con los campos indexados).
 *   window.NebakBusqueda.tipo(post)     -> 'animal' | 'evento' | 'historia'
 *   window.NebakBusqueda.etiqueta(post) -> 'En adopción' | 'En acogida' | ...
 *   window.NebakBusqueda.origen(post)   -> 'ayuntamiento' | 'nebak'
 */
(function (root) {
  'use strict';

  var GROUPS = [
    ['gato', 'gata', 'gatos', 'gatas', 'gatito', 'gatita', 'gatitos', 'felino', 'felina', 'minino', 'minina', 'michi'],
    ['perro', 'perra', 'perros', 'perras', 'can', 'chucho'],
    ['conejo', 'conejos', 'conejita', 'conejito', 'conejitos'],
    ['ave', 'aves', 'pajaro', 'pajaros', 'pajara', 'pajarito', 'pajaritos'],
    ['adoptar', 'adopcion', 'adopciones', 'adopta', 'adoptante'],
    // Estado "adoptado" aparte: buscar "adoptado" no debe devolver todo lo que
    // está en la sección "en adopción".
    ['adoptado', 'adoptada', 'adoptados', 'adoptadas'],
    ['acoger', 'acogida', 'acogidas', 'acogido', 'acogida temporal', 'temporal'],
    ['voluntariado', 'voluntario', 'voluntaria', 'voluntarios', 'colaborar', 'colaboracion'],
    ['donar', 'donacion', 'donaciones', 'teaming', 'bizum', 'cuota', 'socio', 'socia', 'socios'],
    ['evento', 'eventos', 'jornada', 'jornadas', 'campana', 'campanas', 'puertas abiertas', 'fiesta'],
    ['historia', 'historias', 'blog', 'noticia', 'noticias', 'final feliz', 'finales felices'],
    ['urgente', 'urgencia', 'urgentes'],
    ['cachorro', 'cachorra', 'cachorros', 'cachorras', 'gatito', 'gatita', 'bebe', 'bebes'],
    ['pequeno', 'pequena', 'pequenos', 'pequenas'],
    ['senior', 'mayor', 'mayores', 'veterano', 'veterana'],
    ['joven', 'jovenes', 'juvenil', 'juveniles', 'adolescente'],
    ['macho', 'masculino'],
    ['hembra', 'femenino'],
    ['grupo', 'grupos', 'camada', 'camadas', 'hermanos', 'hermanas'],
    ['tranquilo', 'tranquila', 'tranquilos', 'tranquilas', 'calmado', 'calmada', 'calmados', 'calmadas'],
    ['activo', 'activa', 'activos', 'activas', 'energico', 'energica', 'energeticos', 'energeticas', 'jugueton', 'juguetona', 'juguetones', 'juguetonas']
  ];

  var STOPWORDS = {
    de: 1, la: 1, el: 1, los: 1, las: 1, un: 1, una: 1, unos: 1, unas: 1,
    y: 1, o: 1, u: 1, e: 1, en: 1, con: 1, por: 1, para: 1, que: 1, al: 1, del: 1,
    mi: 1, me: 1, tu: 1, su: 1, sus: 1, mis: 1, te: 1, se: 1, lo: 1, le: 1, les: 1, nos: 1,
    es: 1, son: 1, soy: 1, eres: 1, ser: 1, esta: 1, estan: 1, hay: 1, tengo: 1, tiene: 1,
    quiero: 1, queria: 1, busco: 1, buscar: 1, buscando: 1, ver: 1, sobre: 1, mas: 1, muy: 1,
    algun: 1, alguna: 1, alguno: 1, algunas: 1, como: 1, donde: 1, cuando: 1,
    algo: 1, cosa: 1, cosas: 1, bonito: 1, bonita: 1, bonitos: 1, bonitas: 1,
    lindo: 1, linda: 1, bueno: 1, buena: 1, buenos: 1, buenas: 1,
    gusta: 1, gustan: 1, gustaria: 1, encanta: 1, encantan: 1,
    necesito: 1, necesitamos: 1, necesita: 1, necesitan: 1, necesite: 1, necesites: 1,
    saber: 1, dime: 1, muestrame: 1, ensename: 1, mostrar: 1, mostrarme: 1,
    puedes: 1, podrias: 1, porfa: 1, favor: 1, gracias: 1, hola: 1, adios: 1,
    pues: 1, entonces: 1, tambien: 1, solo: 1, unicamente: 1, tipo: 1, clase: 1,
    hogar: 1, familia: 1, casita: 1, dame: 1, lista: 1, listado: 1,
    busque: 1, busques: 1, buscan: 1, buscamos: 1, encuentra: 1, encontrar: 1,
    encontrarme: 1, teneis: 1, tengais: 1
  };

  // Claves que no aportan a la búsqueda (identificadores, media, SEO...).
  var IGNORE_KEYS = {
    id: 1, slug: 1, url: 1, canonical: 1, seo: 1, image: 1, imageAlt: 1,
    coverimage: 1, gallery: 1, videos: 1, icons: 1, publication: 1,
    content: 1, contenthtml: 1, urlestatica: 1, cta: 1, createdat: 1,
    updatedat: 1, publishedat: 1, status: 1, type: 1, category: 1,
    fecha: 1, date: 1, redirect: 1, featured: 1, listed: 1, orden: 1
  };

  // Orden de peso por campo: el título y el nombre del animal mandan.
  var WEIGHTS = { title: 8, names: 8, species: 7, breed: 6, attrs: 5, tags: 4, category: 3, body: 1.5 };
  // Longitud mínima para aceptar coincidencia por prefijo en cada campo.
  var PREFIX_LEN = { title: 3, names: 3, species: 3, breed: 3, attrs: 4, tags: 4, category: 4, body: 4 };

  function normalizar(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/([a-z0-9])\.(?=[a-z0-9])/g, '$1')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Mismo criterio que los listados y las fichas: "ayuntamiento" si el dato
  // lo marca (campo o etiqueta); en el resto de casos es propio ("nebak").
  function origen(post) {
    var vals = [];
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
    return /ayuntamiento|municipal/.test(normalizar(vals.join(' '))) ? 'ayuntamiento' : 'nebak';
  }

  var ORIGEN_AYUNTAMIENTO = /^(ayuntamiento|ayuntamientos|municipal|municipales|municipio|municipios|consistorio)$/;
  var ORIGEN_PROPIO = /^(propio|propia|propios|propias|nebak)$/;

  // Separa el origen pedido en la consulta ("gatos del ayuntamiento") del
  // resto del texto: el resto busca normal y el origen filtra las fichas. Si
  // aparecen ambos orígenes, manda "ayuntamiento".
  function extraerOrigen(consulta) {
    var origenPedido = '';
    var resto = [];
    normalizar(consulta).split(' ').forEach(function (palabra) {
      if (!palabra) return;
      if (ORIGEN_AYUNTAMIENTO.test(palabra)) origenPedido = 'ayuntamiento';
      else if (ORIGEN_PROPIO.test(palabra)) { if (!origenPedido) origenPedido = 'nebak'; }
      else resto.push(palabra);
    });
    return { origen: origenPedido, consulta: resto.join(' ') };
  }

  var EXPANSIONS = {};
  var SPECIES_FOR_WORD = {};
  GROUPS.forEach(function (group) {
    var words = group.map(normalizar);
    // 'gato' y 'perro' fijan la especie: la consulta no debe mezclar especies
    // aunque la ficha mencione a la otra ("sin gatos", "convive con perros").
    var species = words[0] === 'gato' ? 'gato' : (words[0] === 'perro' ? 'perro' : '');
    words.forEach(function (word) {
      EXPANSIONS[word] = (EXPANSIONS[word] || []).concat(words);
      if (species) SPECIES_FOR_WORD[word] = species;
    });
  });

  function stripHtml(value) {
    return String(value == null ? '' : value).replace(/<[^>]*>/g, ' ');
  }

  function flatten(value, out, depth) {
    if (value == null || depth > 4) return out;
    if (typeof value === 'string' || typeof value === 'number') {
      out.push(String(value));
      return out;
    }
    if (Array.isArray(value)) {
      value.forEach(function (item) { flatten(item, out, depth + 1); });
      return out;
    }
    if (typeof value === 'object') {
      for (var key in value) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
        if (IGNORE_KEYS[String(key).toLowerCase()]) continue;
        flatten(value[key], out, depth + 1);
      }
    }
    return out;
  }

  function tipo(post) {
    var type = normalizar(post && post.type);
    var cat = normalizar(post && post.category);
    if (type === 'evento' || (post && post.event) || /\beventos?\b/.test(cat)) return 'evento';
    if (type === 'animal' || type === 'animal grupo' || type === 'animal_grupo') return 'animal';
    if (post && (post.animal || post.group)) return 'animal';
    if (/adopcion|acogida|acogidas|adoptados|caso externo|grupo/.test(cat)) return 'animal';
    return 'historia';
  }

  function etiqueta(post) {
    var estado = normalizar(post && post.status);
    var kind = tipo(post);
    if (kind === 'evento') return 'Evento';
    if (/adoptad/.test(estado)) return 'Adoptado';
    if (/acogida/.test(estado)) return 'En acogida';
    if (/reservad/.test(estado)) return 'Reservado';
    if (/urgente/.test(estado)) return 'Urgente';
    if (kind === 'animal') return /acogida/.test(normalizar(post && post.category)) ? 'En acogida' : 'En adopción';
    return 'Historia';
  }

  function postSpecies(post) {
    var species = normalizar((post.animal && post.animal.species) || (post.group && post.group.species) || '');
    if (species) {
      if (species.indexOf('gato') !== -1) return 'gato';
      if (species.indexOf('perro') !== -1) return 'perro';
      return species;
    }
    var cat = normalizar([post.category, post.title].filter(Boolean).join(' '));
    if (/\bgatos?\b|\bgata\b/.test(cat)) return 'gato';
    if (/\bperros?\b|\bperra\b/.test(cat)) return 'perro';
    return '';
  }

  function textFrom(value) {
    if (Array.isArray(value)) return value.map(textFrom).join(' ');
    if (value && typeof value === 'object') return flatten(value, [], 0).join(' ');
    return stripHtml(value);
  }

  // Del HTML de la ficha solo se aprovecha el bloque estructurado de carácter
  // ("Carácter: Amigable y tranquila"); el resto del texto libre no indexa.
  function caracterDe(post) {
    var html = String((post && (post.contentHtml || post.content)) || '');
    if (!html) return '';
    var out = [];
    var re = /<strong[^>]*>\s*Car[aá]cter\s*<\/strong>([\s\S]*?)<\/li>/gi;
    var m;
    while ((m = re.exec(html))) {
      var txt = stripHtml(m[1]).replace(/\s+/g, ' ').trim();
      if (txt && !/^(no especificado|desconocido|sin datos|no tenemos datos)/i.test(txt)) out.push(txt);
    }
    return out.join(' ');
  }

  function attrsPost(post) {
    var a = post && post.animal;
    if (!a) return '';
    var parts = [];
    function push(v) {
      if (v == null) return;
      if (Array.isArray(v)) { v.forEach(push); return; }
      if (typeof v === 'object') {
        ['label', 'value', 'name'].forEach(function (k) { if (v[k] != null) push(v[k]); });
        return;
      }
      var t = stripHtml(v).replace(/\s+/g, ' ').trim();
      if (t) parts.push(t);
    }
    push(a.sex);
    push(a.age);
    push(a.size);
    push(a.color);
    push(a.temperament);
    if (a.health && a.health.specialNeeds) parts.push('necesidades especiales');
    var caracter = caracterDe(post);
    if (caracter) parts.push(caracter);

    // Edad visible en título/extracto ("11 años", "4 meses") y palabras de
    // perfil que sí describen al animal (cachorro, joven, senior, urgente...).
    var visible = [post.title, post.excerpt].filter(Boolean).join(' ');
    var ageMatch = visible.match(/\b\d+\s*(?:a[nñ]os?|meses?)\b/i);
    if (ageMatch) parts.push(ageMatch[0]);
    var raw = normalizar([visible, Array.isArray(post.tags) ? post.tags.join(' ') : post.tags].join(' '));
    if (/urgent/.test(raw)) parts.push('urgente');
    if (/cachorr|gatit|\bbebes?\b|\bmes(es)?\b/.test(raw)) parts.push('cachorro');
    if (/\bsenior\b/.test(raw)) parts.push('senior');
    if (/\bjoven\b/.test(raw)) parts.push('joven');
    if (/necesidades especiales/.test(raw)) parts.push('necesidades especiales');
    if ((post.foster && post.foster.active) || (a.foster && a.foster.active)) parts.push('acogida');
    var estado = normalizar((post.status || '') + ' ' + (post.category || ''));
    if (/adoptad/.test(estado)) parts.push('adoptado');
    if (/reservad/.test(normalizar(post.status || ''))) parts.push('reservado');
    parts.push(origen(post) === 'ayuntamiento' ? 'ayuntamiento municipal' : 'nebak propio');
    return normalizar(parts.join(' '));
  }

  // Las etiquetas negativas ("sin gatos", "no niños"...) no deben hacer que
  // buscar "gato" devuelva una ficha que precisamente pide un hogar sin gatos.
  function tagsBusqueda(post) {
    if (!post || post.tags == null) return '';
    if (!Array.isArray(post.tags)) return normalizar(post.tags);
    return normalizar(post.tags.filter(function (tag) {
      return !/^(sin|no|nunca)\b/.test(normalizar(tag));
    }).join(' '));
  }

  var cache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;

  function indexPost(post) {
    if (cache) {
      var hit = cache.get(post);
      if (hit) return hit;
    }
    var kind = tipo(post);
    var names = [];
    if (post.animal && Array.isArray(post.animal.names)) names = names.concat(post.animal.names);
    if (post.group && post.group.groupName) names.push(post.group.groupName);
    if (post.group && post.group.members) names = names.concat(textFrom(post.group.members).split(' '));
    var speciesParts = [];
    if (post.animal && post.animal.species) speciesParts.push(post.animal.species);
    if (post.group && post.group.species) speciesParts.push(post.group.species);
    var speciesKey = postSpecies(post);
    if (speciesKey) speciesParts.push(speciesKey);
    var breedParts = [];
    if (post.animal && post.animal.breed) breedParts.push(post.animal.breed);
    if (post.group && post.group.breed) breedParts.push(post.group.breed);
    var catBits = [post.category, post.type, etiqueta(post), post.status, post.dateFormatted, speciesParts.join(' ')];
    if (kind === 'animal') catBits.push('animal animales');
    else if (kind === 'evento') catBits.push('evento eventos');
    else catBits.push('historia historias');
    var index = {
      title: normalizar(post.title),
      names: normalizar(names.join(' ')),
      species: normalizar(speciesParts.join(' ')),
      breed: normalizar(breedParts.join(' ')),
      attrs: attrsPost(post),
      tags: tagsBusqueda(post),
      category: normalizar(catBits.filter(Boolean).join(' ')),
      // El texto libre de las fichas de animal no se indexa; en eventos e
      // historias el extracto sirve de apoyo.
      body: kind === 'animal' ? '' : normalizar(post.excerpt || '')
    };
    if (cache) cache.set(post, index);
    return index;
  }

  function fieldScore(text, variants, minPrefix, token) {
    if (!text) return 0;
    var best = 0;
    var prefixLen = minPrefix || 3;
    for (var i = 0; i < variants.length; i++) {
      var variant = variants[i];
      if (!variant) continue;
      // El prefijo solo se aplica a la palabra escrita por la persona (o a una
      // variante que empiece igual), nunca a un sinónimo corto como "can"
      // (que convertiría "Canario" o "Canela" en perros).
      var allowPrefix = !token || variant.indexOf(token) === 0;
      var from = 0;
      while (from <= text.length) {
        var idx = text.indexOf(variant, from);
        if (idx === -1) break;
        var beforeOk = idx === 0 || text.charAt(idx - 1) === ' ';
        var end = idx + variant.length;
        var afterOk = end === text.length || text.charAt(end) === ' ';
        if (beforeOk && afterOk) { best = 1; break; }
        // Prefijo de palabra ("tru" -> "Trufa", "adop" -> "adopcion").
        if (allowPrefix && beforeOk && variant.length >= prefixLen) best = Math.max(best, 0.8);
        from = idx + 1;
      }
      if (best === 1) break;
    }
    return best;
  }

  function queryGroups(consulta) {
    var tokens = normalizar(consulta).split(' ').filter(function (token) {
      if (STOPWORDS[token]) return false;
      // Los números sueltos también cuentan ("2 años", "5 meses").
      return token.length >= 2 || /^[0-9]$/.test(token);
    });
    var seen = {};
    var groups = [];
    tokens.forEach(function (token) {
      var numerico = /^[0-9]+$/.test(token);
      var variants = EXPANSIONS[token] ? EXPANSIONS[token].slice() : [token];
      if (!EXPANSIONS[token] && !numerico) {
        if (token.length > 4 && token.charAt(token.length - 1) === 's') variants.push(token.slice(0, -1));
        else variants.push(token + 's');
      }
      var key = variants.join('|');
      if (seen[key]) return;
      seen[key] = 1;
      groups.push({ token: token, variants: variants });
    });
    return groups;
  }

  function scorePost(index, groups, requireAll) {
    var total = 0;
    var matched = 0;
    groups.forEach(function (group) {
      var variants = group.variants || group;
      var token = group.token || '';
      var best = 0;
      for (var field in WEIGHTS) {
        if (!Object.prototype.hasOwnProperty.call(WEIGHTS, field)) continue;
        var value = fieldScore(index[field], variants, PREFIX_LEN[field] || 3, token);
        if (value) best = Math.max(best, value * WEIGHTS[field]);
      }
      if (best) {
        matched++;
        total += best;
      }
    });
    if (!matched) return 0;
    if (requireAll && matched < groups.length) return 0;
    return total + matched * 2;
  }

  function matchesFilter(post, filtro) {
    if (!filtro) return true;
    var kind = tipo(post);
    var cat = normalizar(post.category);
    var estado = normalizar(post.status);
    var species = normalizar((post.animal && post.animal.species) || (post.group && post.group.species) || '');
    switch (filtro) {
      case 'animales': return kind === 'animal';
      case 'eventos': return kind === 'evento';
      case 'historias': return kind === 'historia';
      // El estado manda cuando existe; la categoría solo cubre fichas sin estado.
      case 'acogida': return /acogida/.test(estado) || (!estado && /acogida/.test(cat));
      case 'adopcion': return kind === 'animal' && (/adopcion/.test(estado) || (!estado && /adopcion/.test(cat)));
      case 'gatos': return species === 'gato' || /\bgatos?\b|\bgata\b/.test(cat + ' ' + normalizar(post.title));
      case 'perros': return species === 'perro' || /\bperros?\b|\bperra\b/.test(cat + ' ' + normalizar(post.title));
      case 'ayuntamiento': return kind === 'animal' && origen(post) === 'ayuntamiento';
      case 'nebak': return kind === 'animal' && origen(post) === 'nebak';
      default: return true;
    }
  }

  // Buscador de los listados: coincidencia por palabras en los campos
  // indexados (nombre, especie, raza, edad, sexo, tamaño, carácter, etiquetas,
  // estado, origen...). Todas las palabras útiles deben coincidir.
  function coincide(post, consulta) {
    if (!post) return false;
    var q = normalizar(consulta);
    if (!q) return true;
    var groups = queryGroups(consulta);
    if (!groups.length) return false;
    return scorePost(indexPost(post), groups, true) > 0;
  }

  function buscar(posts, consulta, filtro, limite) {
    var parsed = extraerOrigen(consulta);
    var consultaBase = parsed.consulta;
    // El filtro de origen explícito ya restringe el pool; la palabra de origen
    // de la consulta no debe contradecirlo (p. ej. busca "ayuntamiento" y pulsa
    // el chip "Propios").
    var origenPedido = (filtro === 'ayuntamiento' || filtro === 'nebak') ? '' : parsed.origen;
    var speciesWanted = {};
    consultaBase.split(' ').forEach(function (word) {
      if (SPECIES_FOR_WORD[word]) speciesWanted[SPECIES_FOR_WORD[word]] = 1;
    });
    var wantedKeys = Object.keys(speciesWanted);
    var pool = (Array.isArray(posts) ? posts : []).filter(function (post) {
      if (!post || post.redirect || post.status === 'gone') return false;
      if (!matchesFilter(post, filtro)) return false;
      if (origenPedido && (tipo(post) !== 'animal' || origen(post) !== origenPedido)) return false;
      if (wantedKeys.length) {
        if (tipo(post) !== 'animal') return false;
        var species = postSpecies(post);
        if (species && !speciesWanted[species]) return false;
      }
      return true;
    });
    var groups = queryGroups(consultaBase);
    var pedido = Number(limite);
    var limit = isFinite(pedido) && pedido > 0 ? Math.min(50, Math.floor(pedido)) : 8;

    if (!groups.length) {
      // Sin palabras útiles: con origen se listan sus fichas; sin origen y
      // con texto se devuelve [] en vez de un catálogo arbitrario.
      if (!origenPedido && consultaBase) return [];
      return pool.slice(0, limit).map(function (post) {
        return { post: post, score: 0, tipo: tipo(post), etiqueta: etiqueta(post) };
      });
    }

    var hits = [];
    pool.forEach(function (post) {
      var score = scorePost(indexPost(post), groups, true); // todas las palabras deben coincidir
      if (score) hits.push({ post: post, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.slice(0, limit).map(function (hit) {
      return { post: hit.post, score: hit.score, tipo: tipo(hit.post), etiqueta: etiqueta(hit.post) };
    });
  }

  var api = { buscar: buscar, coincide: coincide, tipo: tipo, etiqueta: etiqueta, normalizar: normalizar, origen: origen };
  root.NebakBusqueda = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
