/*
 * Generación de fichas, lápidas y redirecciones estáticas (F2/F3).
 * Usa la misma plantilla que el cliente (js/post-template.js).
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const PostTemplate = require(path.join(__dirname, '..', 'js', 'post-template.js'));

const SITE_POR_DEFECTO = 'https://www.gruponebak.net';

function esc(v) {
  return PostTemplate.esc(v);
}

function absoluta(siteUrl, valor) {
  if (!valor) return '';
  if (/^https?:\/\//i.test(valor)) return valor;
  try {
    return new URL(valor, String(siteUrl).replace(/\/+$/, '') + '/').href;
  } catch (err) {
    return '';
  }
}

function seccionDe(post) {
  const categoria = String((post && post.category) || '').trim();
  const tipo = String((post && post.type) || '').toLowerCase();
  const cat = categoria.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (tipo === 'final_feliz' || /^finales? felices$|^adoptados?$/.test(cat)) return 'finalesFelices';
  if (/^prensa$/.test(cat)) return 'prensa';
  if (/^recuerdos?$/.test(cat)) return 'recuerdos';
  if (/^eventos?$/.test(cat)) return 'eventos';
  if (/^(otras historias|otros|historias?)$/.test(cat)) return 'historias';
  if (/^gatos/.test(cat)) return 'gatos';
  if (/^perros/.test(cat)) return 'perros';
  if (/^otros/.test(cat)) return 'otros';
  return 'historias';
}

// Normaliza el payload del canal al Post que espera la plantilla.
function prepararPost(publicacion, detalle) {
  const post = Object.assign({}, publicacion || {}, detalle || {});
  if (!post.content && post.contentHtml) post.content = post.contentHtml;
  if (!post.image && post.coverImage && post.coverImage.src) post.image = post.coverImage.src;
  if (!post.imageAlt && post.coverImage && post.coverImage.alt) post.imageAlt = post.coverImage.alt;
  if (!post.date && post.publishedAt) post.date = post.publishedAt;
  if (!post.publication && (post.icons || post.gallery || post.videos)) {
    post.publication = {
      schema: 'nebak-post-v1',
      icons: post.icons || [],
      gallery: post.gallery || [],
      videos: post.videos || []
    };
  }
  return post;
}

function tituloSeo(post) {
  const meta = post.seo && post.seo.metaTitle ? post.seo.metaTitle : post.title;
  const titulo = String(meta || post.title || 'Publicación');
  return /Grupo Nebak/.test(titulo) ? titulo : titulo + ' · Grupo Nebak';
}

function descripcionSeo(post) {
  return String((post.seo && post.seo.metaDescription) || post.excerpt || post.title || '');
}

function imagenSeo(post, siteUrl) {
  const src = (post.seo && post.seo.ogImage) ||
    (post.coverImage && post.coverImage.src) ||
    post.image || '';
  return absoluta(siteUrl, src);
}

function esEvento(post) {
  const tipo = String((post && post.type) || '').toLowerCase();
  const categoria = String((post && post.category) || '').toLowerCase();
  return tipo === 'evento' || /evento/.test(categoria);
}

const SECCIONES_META = {
  gatos: { url: 'gatos-en-adopcion/', nombre: 'Gatos en adopcion' },
  perros: { url: 'perros-en-adopcion/', nombre: 'Perros en adopcion' },
  otros: { url: 'otros-en-adopcion/', nombre: 'Otros en adopcion' },
  finalesFelices: { url: 'historias/finales-felices/', nombre: 'Finales felices' },
  eventos: { url: 'historias/otros/', nombre: 'Otros' },
  recuerdos: { url: 'historias/recuerdos/', nombre: 'Recuerdos' },
  prensa: { url: 'historias/prensa/', nombre: 'Prensa' },
  historias: { url: 'historias/otros/', nombre: 'Otros' }
};

// El breadcrumb debe enlazar a la sección real de la ficha, no siempre al
// listado de eventos. Las fichas de animal conservan su sección de especie.
function seccionBreadcrumb(post) {
  const categoria = String((post && post.category) || '').trim();
  const tipo = String((post && post.type) || '').toLowerCase();
  if (tipo === 'final_feliz' || /^finales?\s*felices$|^adoptados?$/i.test(categoria)) return 'finalesFelices';
  if (/^prensa$/i.test(categoria)) return 'prensa';
  if (/^recuerdos?$/i.test(categoria)) return 'recuerdos';
  if (/^eventos?$/i.test(categoria)) return 'eventos';
  if (/^(otras historias|otros|historias?)$/i.test(categoria)) return 'historias';
  return seccionDe(post);
}

function seccionUrl(siteUrl, seccion) {
  const base = String(siteUrl).replace(/\/+$/, '');
  const meta = SECCIONES_META[seccion];
  return meta ? base + '/' + meta.url : base + '/';
}

function seccionNombre(seccion) {
  const meta = SECCIONES_META[seccion];
  return meta ? meta.nombre : 'Inicio';
}

function esEvento(post) {
  const tipo = String((post && post.type) || '').toLowerCase();
  const categoria = String((post && post.category) || '').toLowerCase();
  return tipo === 'evento' || /evento/.test(categoria);
}

function jsonLd(post, canonical, siteUrl) {
  const imagen = imagenSeo(post, siteUrl);
  const seccion = seccionBreadcrumb(post);
  const principal = esEvento(post)
    ? {
        '@type': 'Event',
        name: post.title,
        description: descripcionSeo(post),
        startDate: (post.event && post.event.startDate) || post.publishedAt || post.date || '',
        endDate: (post.event && (post.event.endDate || post.event.startDate)) || post.publishedAt || post.date || '',
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        url: canonical,
        image: imagen,
        location: {
          '@type': 'Place',
          name: (post.event && post.event.location && post.event.location.name) || 'Grupo Nebak',
          address: (post.event && post.event.location && post.event.location.address) || 'Irún, Gipuzkoa, ES'
        },
        organizer: { '@type': 'Organization', name: 'Grupo Nebak', url: siteUrl }
      }
    : {
        '@type': 'Article',
        headline: post.title,
        description: descripcionSeo(post),
        image: imagen,
        datePublished: post.publishedAt || post.date || '',
        dateModified: post.updatedAt || post.publishedAt || post.date || '',
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        url: canonical,
        author: { '@type': 'Organization', name: 'Grupo Nebak' },
        publisher: { '@type': 'Organization', name: 'Grupo Nebak', url: siteUrl }
      };

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: String(siteUrl).replace(/\/+$/, '') + '/' },
      { '@type': 'ListItem', position: 2, name: seccionNombre(seccion), item: seccionUrl(siteUrl, seccion) },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonical }
    ]
  };

  const datos = {
    '@context': 'https://schema.org',
    '@graph': [principal, breadcrumb]
  };
  return '<script type="application/ld+json">' +
    JSON.stringify(datos).replace(/</g, '\\u003c') +
    '</script>';
}




function cabeceraSeo(post, pagina, siteUrl) {
  const canonical = pagina.canonical;
  const imagen = imagenSeo(post, siteUrl);
  const robots = pagina.indexable
    ? String((post.seo && post.seo.robots) || 'index,follow')
    : 'noindex,nofollow';
  const lineas = [
    '<link rel="canonical" href="' + esc(canonical) + '">',
    '<meta name="robots" content="' + esc(robots) + '">',
    '<meta property="og:type" content="article">',
    '<meta property="og:title" content="' + esc(tituloSeo(post)) + '">',
    '<meta property="og:description" content="' + esc(descripcionSeo(post)) + '">',
    '<meta property="og:url" content="' + esc(canonical) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(tituloSeo(post)) + '">',
    '<meta name="twitter:description" content="' + esc(descripcionSeo(post)) + '">'
  ];
  const logoSocial = siteUrl.replace(/\/$/, '') + '/assets/images/og/logo-social.png';
  const imagenSocial = imagen || logoSocial;
  const altSocial = (imagen && (post.imageAlt || (post.coverImage && post.coverImage.alt) || post.title)) || 'Logo de Grupo Nebak';
  lineas.push('<meta property="og:image" content="' + esc(imagenSocial) + '">');
  if (imagenSocial === logoSocial) {
    lineas.push('<meta property="og:image:type" content="image/png">');
    lineas.push('<meta property="og:image:width" content="1200">');
    lineas.push('<meta property="og:image:height" content="630">');
  }
  lineas.push('<meta property="og:image:alt" content="' + esc(altSocial) + '">');
  lineas.push('<meta name="twitter:image" content="' + esc(imagenSocial) + '">');
  lineas.push('<meta name="twitter:image:alt" content="' + esc(altSocial) + '">');
  lineas.push(jsonLd(post, canonical, siteUrl));
  return lineas.join('\n  ');
}

// Las fichas viven un nivel por debajo: todas las rutas relativas suben uno.
function prefijarRutas(html) {
  return html.replace(/(\s(?:href|src)=")([^"]+)(")/g, function (todo, antes, url, despues) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\.\.\/)/i.test(url)) return todo;
    return antes + '../' + url + despues;
  });
}

function seleccionarRelacionadas(post, publicaciones, opciones) {
  return PostTemplate.relacionadas(post, publicaciones, opciones);
}

function generarHtml(post, pagina, shell, siteUrl, relacionadas) {
  const canonical = pagina.canonical;
  let html = shell;

  html = html.replace(/<title>[^<]*<\/title>/, '<title>' + esc(tituloSeo(post)) + '</title>');
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    '<meta name="description" content="' + esc(descripcionSeo(post)) + '">'
  );
  // La shell ahora declara noindex por defecto (SPA); la ficha estática decide
  // sus metas en cabeceraSeo, así que se elimina la de la shell.
  html = html.replace(/<meta name="robots" content="[^"]*">\s*/g, '');
  html = html.replace('</head>', '  ' + cabeceraSeo(post, pagina, siteUrl) + '\n</head>');
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>\s*/g, '');

  const articulo = PostTemplate.renderArticle(post, {
    from: seccionDe(post),
    fallbackImage: function (src) { return src || 'assets/images/brand/logo.jpg'; },
    related: relacionadas || [],
    relatedUrl: function (p) {
      return 'publicaciones/' + encodeURIComponent(String(p.slug || '')) + '.html';
    }
  });
  html = html.replace(
    /<div id="blogPostDetail"><\/div>/,
    '<div id="blogPostDetail">' + articulo + '</div>'
  );

  // La ficha estática no necesita la capa de datos ni el router de historias.
  html = html.replace(
    /<script src="js\/(?:data-source|canal-publico|publicaciones-api|blog-api|blog-render|post-template)\.js[^"]*"><\/script>\s*/g,
    ''
  );
  html = html.replace(
    '</body>',
    '<script src="../js/post-template.js?v=45"></script>\n' +
    '<script>PostTemplate.initCarousels(document);</script>\n\n' +
    '</body>'
  );

  return prefijarRutas(html);
}

function htmlBase(shell, titulo, descripcion) {
  let html = shell
    .replace(/<title>[^<]*<\/title>/, '<title>' + esc(titulo) + '</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(descripcion) + '">')
    .replace(/<meta name="robots" content="[^"]*">\s*/g, '')
    .replace(/<noscript>[\s\S]*?<\/noscript>\s*/g, '');
  return html.replace(
    /<script src="js\/(?:data-source|canal-publico|publicaciones-api|blog-api|blog-render|post-template)\.js[^"]*"><\/script>\s*/g,
    ''
  );
}

// Lápida: conserva la URL, pero no compite en buscadores ni tiene canónica.
function paginaRetirada(shell) {
  let html = htmlBase(
    shell,
    'Publicación retirada · Grupo Nebak',
    'Esta publicación se retiró y ya no está disponible.'
  );
  html = html.replace('</head>', '  <meta name="robots" content="noindex,nofollow">\n</head>');
  const cuerpo =
    '<article class="post-sheet">' +
      '<header class="post-hero"><div class="post-hero-copy">' +
        '<p class="eyebrow">Publicación retirada</p>' +
        '<h1>Contenido retirado</h1>' +
        '<p class="lead">Esta publicación se retiró y ya no está disponible. Si llegaste desde un enlace antiguo, puedes volver al inicio o consultar las adopciones e historias actuales.</p>' +
        '<div class="actions">' +
          '<a class="btn btn-primary" href="../">Volver al inicio</a>' +
          '<a class="btn btn-secondary" href="../historias/otros/">Ver historias</a>' +
        '</div>' +
      '</div></header>' +
    '</article>';
  html = html.replace(/<div id="blogPostDetail"><\/div>/, '<div id="blogPostDetail">' + cuerpo + '</div>');
  return prefijarRutas(html);
}

// Página de paso para un slug histórico: noindex,follow y canónica al destino.
function paginaRedirect(destino) {
  const url = esc(destino);
  const json = JSON.stringify(String(destino)).replace(/</g, '\\u003c');
  return '<!doctype html>\n<html lang="es">\n<head>\n' +
    '  <meta charset="utf-8">\n' +
    '  <meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '  <title>Redirigiendo · Grupo Nebak</title>\n' +
    '  <meta name="robots" content="noindex,follow">\n' +
    '  <link rel="canonical" href="' + url + '">\n' +
    '  <meta http-equiv="refresh" content="0; url=' + url + '">\n' +
    '  <link rel="stylesheet" href="../css/main.css?v=63">\n' +
    '  <script>location.replace(' + json + ');</script>\n' +
    '</head>\n<body>\n' +
    '  <main id="contenido" class="section"><div class="container" style="max-width:720px">\n' +
    '    <p class="eyebrow">Esta ficha se ha movido</p>\n' +
    '    <h1>Redirigiendo…</h1>\n' +
    '    <p class="lead">Si no ocurre automáticamente, <a href="' + url + '">continúa a la nueva ficha</a>.</p>\n' +
    '  </div></main>\n' +
    '</body>\n</html>\n';
}

function escribirPaginas(paginas, dir, extras) {
  fs.mkdirSync(dir, { recursive: true });
  const nombres = {};
  paginas.forEach(function (pagina) {
    const archivo = pagina.slug + '.html';
    nombres[archivo] = true;
    fs.writeFileSync(path.join(dir, archivo), pagina.html);
  });
  const extrasDir = (extras && extras.root) ? extras.root : dir;
  fs.mkdirSync(extrasDir, { recursive: true });
  if (extras && extras.sitemap) fs.writeFileSync(path.join(extrasDir, 'sitemap.xml'), extras.sitemap);
  if (extras && extras.robots) fs.writeFileSync(path.join(extrasDir, 'robots.txt'), extras.robots);

  // Solo se limpian fichas .html de primer nivel que ya no se generan.
  const eliminadas = [];
  fs.readdirSync(dir).forEach(function (nombre) {
    if (!/\.html$/.test(nombre) || nombres[nombre]) return;
    const ruta = path.join(dir, nombre);
    try {
      if (fs.statSync(ruta).isFile()) {
        fs.unlinkSync(ruta);
        eliminadas.push(nombre);
      }
    } catch (err) {
      // Si no se puede borrar, se deja y se avisa por consola.
      console.warn('No se pudo borrar ' + ruta + ': ' + err.message);
    }
  });

  return { escritas: paginas.length, eliminadas: eliminadas };
}

// Detalles del canal (ficha/evento). En fixtures se leen de detalles.json.
async function cargarDetalles(publicaciones, opciones) {
  const opts = opciones || {};
  const salida = {};
  if (opts.fixture) {
    let mapa = {};
    const archivoMapa = path.join(opts.fixture, 'detalles.json');
    if (fs.existsSync(archivoMapa)) {
      mapa = JSON.parse(fs.readFileSync(archivoMapa, 'utf8'));
    }
    publicaciones.forEach(function (pub) {
      const archivo = mapa[pub.slug];
      if (!archivo) return;
      const ruta = path.join(opts.fixture, archivo);
      if (!fs.existsSync(ruta)) return;
      const json = JSON.parse(fs.readFileSync(ruta, 'utf8'));
      if (json && json.status === 'success' && json.data) salida[pub.slug] = json.data;
    });
    return salida;
  }

  const consultar = opts.consultar;
  if (!consultar) return salida;
  const pendientes = publicaciones.slice();
  async function trabajador() {
    while (pendientes.length) {
      const pub = pendientes.shift();
      try {
        const res = await consultar('publicacion', { slug: pub.slug });
        if (res && res.status === 'success' && res.data) salida[pub.slug] = res.data;
      } catch (err) {
        // Se genera con lo que ya trae el listado.
      }
    }
  }
  await Promise.all([trabajador(), trabajador(), trabajador()]);
  return salida;
}

module.exports = {
  SITE_POR_DEFECTO,
  absoluta,
  cabeceraSeo,
  cargarDetalles,
  descripcionSeo,
  escribirPaginas,
  generarHtml,
  imagenSeo,
  jsonLd,
  paginaRedirect,
  paginaRetirada,
  prefijarRutas,
  prepararPost,
  seccionDe,
  seleccionarRelacionadas,
  tituloSeo
};
