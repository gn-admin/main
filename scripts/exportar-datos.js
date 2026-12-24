#!/usr/bin/env node
/*
 * Exporta datos del canal público a JSON estático en `data/`.
 *
 * Uso:
 *   node scripts/exportar-datos.js --dry
 *   node scripts/exportar-datos.js --soft
 *   node scripts/exportar-datos.js --fixture tests/fixtures/prerender
 *
 * El script es idempotente: escribe a un `.tmp` y solo reemplaza el archivo
 * anterior si la respuesta es válida. Si una llamada falla y ya existe un
 * archivo bueno, se conserva (modo `--soft` no falla por endpoints opcionales).
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const tiktokLinks = require('./tiktok-links.js');

const RAIZ = path.resolve(__dirname, '..');
const DATA_DIR = path.join(RAIZ, 'data');
const SITE_URL = (process.env.SITE_URL || 'https://www.gruponebak.net').replace(/\/+$/, '');

// La configuracion publica no debe exponer la URL del panel de gestion ni
// telefonos de relleno: se normaliza al dominio del sitio y se retira el telefono.
function sanearConfigPublica(doc) {
  const datos = doc && doc.data;
  if (!datos) return doc;
  if (datos.site) datos.site.url = SITE_URL + '/';
  if (datos.seo) datos.seo.baseUrl = SITE_URL + '/';
  if (datos.contact) {
    delete datos.contact.phone;
    delete datos.contact.telefono;
  }
  return doc;
}
const MAX_PAGINAS = 50;

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const SOFT = args.includes('--soft');
const FIXTURE = valorArg('--fixture');

function valorArg(nombre) {
  const i = args.indexOf(nombre);
  if (i === -1) return '';
  return args[i + 1] && args[i + 1].charAt(0) !== '-' ? args[i + 1] : '';
}

function cargarConfig() {
  const archivo = path.join(RAIZ, 'js', 'data-source.js');
  const codigo = fs.readFileSync(archivo, 'utf8');
  const sandbox = { window: {}, console: { log() {}, warn() {}, error() {} } };
  vm.createContext(sandbox);
  vm.runInContext(codigo, sandbox);
  const cfg = sandbox.window.NEBAK_DATA_SOURCE;
  if (!cfg || !cfg.endpointBase) throw new Error('js/data-source.js no define endpointBase');
  const opciones = cfg.options || {};
  return {
    endpointBase: String(cfg.endpointBase).replace(/\/+$/, ''),
    pageSize: Math.min(50, Math.max(1, Number(opciones.pageSize) || 24)),
    timeoutMs: Number(opciones.timeoutMs) || 15000
  };
}

function clienteCanal(config) {
  return async function consultar(endpoint, params) {
    const url = new URL(config.endpointBase);
    url.searchParams.set('endpoint', endpoint);
    Object.keys(params || {}).forEach(function (key) {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
    });
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, config.timeoutMs);
    try {
      const res = await fetch(url.toString(), { signal: controller.signal, redirect: 'follow' });
      if (!res.ok) throw new Error('HTTP ' + res.status + ' en ' + endpoint);
      const json = JSON.parse(await res.text());
      if (!json || !json.status) throw new Error('Respuesta sin envoltorio en ' + endpoint);
      return json;
    } finally {
      clearTimeout(timer);
    }
  };
}

async function descargarListado(consultar, pageSize) {
  const items = [];
  const vistos = {};
  let page = 1;
  let totalPages = 1;
  let total = 0;
  do {
    const res = await consultar('publicaciones', { pageSize: pageSize, page: page });
    if (res.status !== 'success') throw new Error('Listado: ' + (res.error || res.status));
    (Array.isArray(res.data) ? res.data : []).forEach(function (fila) {
      const slug = fila && fila.slug;
      if (slug && vistos[slug]) return;
      if (slug) vistos[slug] = true;
      items.push(fila);
    });
    totalPages = (res.pagination && Number(res.pagination.totalPages)) || 1;
    total = (res.pagination && Number(res.pagination.total)) || items.length;
    page += 1;
  } while (page <= totalPages && page <= MAX_PAGINAS);
  return { items: items, paginas: Math.min(totalPages, MAX_PAGINAS), total: total };
}

// Los finales felices tienen su propio endpoint público (no salen en el listado
// general del canal). Se añaden al JSON estático para que la web pueda pintar
// su carrusel con datos estáticos.
async function descargarFinalesFelices(consultar, pageSize) {
  const items = [];
  const vistos = {};
  let page = 1;
  let totalPages = 1;
  do {
    const res = await consultar('finales-felices-publicos', { pageSize: pageSize, page: page });
    if (!res || res.status !== 'success') throw new Error('Finales felices: ' + ((res && res.error) || (res && res.status)));
    (Array.isArray(res.data) ? res.data : []).forEach(function (fila) {
      if (!fila || String(fila.type || '') !== 'final_feliz') return;
      const clave = fila.id || fila.title;
      if (clave && vistos[clave]) return;
      if (clave) vistos[clave] = true;
      items.push(fila);
    });
    totalPages = (res.pagination && Number(res.pagination.totalPages)) || 1;
    page += 1;
  } while (page <= totalPages && page <= MAX_PAGINAS);
  return items;
}

function escribirJsonAtomico(nombre, obj) {
  const destino = path.join(DATA_DIR, nombre);
  const tmp = destino + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, destino);
}

function existe(nombre) {
  return fs.existsSync(path.join(DATA_DIR, nombre));
}

function leerFixture(nombre) {
  if (!FIXTURE) return null;
  const archivo = path.join(path.resolve(RAIZ, FIXTURE), nombre);
  if (!fs.existsSync(archivo)) return null;
  return JSON.parse(fs.readFileSync(archivo, 'utf8'));
}

function normalizarIrun(valor) {
  if (typeof valor === 'string') {
    return valor.replace(/\bIrun\b/g, function (match, offset, texto) {
      var antes = texto.slice(Math.max(0, offset - 20), offset);
      if (/(?:Hoy por Hoy |Nebak Radio |Radio )$/.test(antes)) return match;
      return 'Irún';
    });
  }
  if (Array.isArray(valor)) return valor.map(normalizarIrun);
  if (valor && typeof valor === 'object') {
    var out = {};
    for (var key in valor) {
      if (Object.prototype.hasOwnProperty.call(valor, key)) out[key] = normalizarIrun(valor[key]);
    }
    return out;
  }
  return valor;
}

function guardar(nombre, obj, errores) {
  if (DRY) {
    console.log('  [dry] ' + nombre + ' listo');
    return true;
  }
  try {
    escribirJsonAtomico(nombre, obj);
    console.log('  escrito ' + nombre);
    return true;
  } catch (err) {
    errores.push(nombre + ': ' + err.message);
    return false;
  }
}

async function exportar() {
  const config = cargarConfig();
  const consultar = clienteCanal(config);
  const errores = [];
  const avisos = [];

  let listado;
  const fixtureListado = leerFixture('listado.json');
  if (fixtureListado) {
    listado = {
      items: Array.isArray(fixtureListado.data) ? fixtureListado.data : [],
      paginas: 1,
      total: Array.isArray(fixtureListado.data) ? fixtureListado.data.length : 0
    };
  } else {
    listado = await descargarListado(consultar, config.pageSize);
  }

  let finalesFelices = [];
  const fixtureFinales = leerFixture('finales-felices.json');
  if (fixtureFinales) {
    finalesFelices = (Array.isArray(fixtureFinales.data) ? fixtureFinales.data : []).filter(function (f) {
      return f && String(f.type || '') === 'final_feliz';
    });
  } else if (!FIXTURE) {
    try {
      finalesFelices = await descargarFinalesFelices(consultar, config.pageSize);
    } catch (err) {
      avisos.push('finales-felices-publicos: ' + err.message);
    }
  }
  let posts = listado.items.concat(finalesFelices);

  // Resuelve enlaces cortos de TikTok para que el cliente pueda embeberlos.
  if (!FIXTURE) {
    try { await tiktokLinks.resolverVideosEnPosts(posts); } catch (err) { avisos.push("tiktok-links: " + err.message); }
  }

  // Unifica el topónimo «Irún» en los textos exportados sin tocar los nombres
  // propios de programas («Hoy por Hoy Irun», «Radio Irun», «Nebak Radio Irun»).
  // El origen sigue en el gestor; esto mantiene la web coherente hasta corregirlo allí.
  posts = normalizarIrun(posts);

  const publicaciones = {
    generatedAt: new Date().toISOString(),
    source: 'gas-canal',
    site: { name: 'Grupo Nebak', url: SITE_URL + '/' },
    posts: posts,
    pagination: {
      page: 1,
      pageSize: config.pageSize,
      totalPages: listado.paginas,
      total: listado.total + finalesFelices.length
    }
  };
  guardar('publicaciones.json', publicaciones, errores);

  // Portada: copia ligera sin contenido ni metadatos que la home no usa.
  // El chat y las secciones siguen leyendo publicaciones.json completo.
  const HOME_FIELDS = ['slug', 'type', 'category', 'status', 'title', 'image', 'imageAlt', 'coverImage', 'animal', 'foster', 'publishedAt', 'date', 'dateFormatted', 'updatedAt', 'featured', 'destacado', 'urgent', 'isGroup', 'redirect'];
  const publicacionesHome = {
    generatedAt: publicaciones.generatedAt,
    source: publicaciones.source,
    site: publicaciones.site,
    posts: posts.map(function (post) {
      const out = {};
      HOME_FIELDS.forEach(function (key) {
        if (post && post[key] !== undefined) out[key] = post[key];
      });
      return out;
    })
  };
  guardar('publicaciones-home.json', publicacionesHome, errores);

  const opcionales = [
    { nombre: 'retiradas.json', endpoint: 'retiradas', fixture: 'retiradas.json' },
    { nombre: 'redirects.json', endpoint: 'redirects', fixture: 'redirects.json' },
    { nombre: 'taxonomias.json', endpoint: 'taxonomias', fixture: 'taxonomias.json' },
    { nombre: 'config-publica.json', endpoint: 'config-publica', fixture: 'config-publica.json' }
  ];

  for (const item of opcionales) {
    const fixture = leerFixture(item.fixture);
    let contenido = null;
    if (fixture) {
      contenido = Object.assign({ generatedAt: new Date().toISOString(), source: 'fixture' }, fixture);
    } else {
      try {
        const res = await consultar(item.endpoint, {});
        if (res.status !== 'success') throw new Error(res.error || res.status);
        contenido = Object.assign({ generatedAt: new Date().toISOString(), source: 'gas-canal' }, res);
      } catch (err) {
        if (existe(item.nombre)) {
          avisos.push(item.nombre + ': ' + err.message + ' (se conserva el anterior)');
        } else {
          errores.push(item.nombre + ': ' + err.message);
        }
        continue;
      }
    }
    if (item.endpoint === 'config-publica') contenido = sanearConfigPublica(contenido);
    guardar(item.nombre, contenido, errores);
  }

  return { errores, avisos, total: listado.items.length };
}

(async function main() {
  console.log('Exportar datos estáticos');
  console.log('SITE_URL: ' + SITE_URL);
  try {
    const res = await exportar();
    if (res.avisos.length) res.avisos.forEach(function (a) { console.log('aviso: ' + a); });
    if (res.errores.length) {
      res.errores.forEach(function (e) { console.error('error: ' + e); });
      if (!SOFT) process.exit(1);
      console.log('modo --soft: se continúa pese a los errores');
    }
    console.log('publicaciones: ' + res.total);
    console.log(DRY ? 'dry: no se ha escrito nada' : 'datos escritos en data/');
  } catch (err) {
    console.error('error fatal: ' + (err && err.message));
    process.exit(1);
  }
})();
