'use strict';

// Resuelve enlaces cortos de TikTok (vm.tiktok.com, vt.tiktok.com,
// tiktok.com/t/...) siguiendo la redirección hasta la URL canónica
// /@usuario/video/<id>, que es la que permite construir el embed.
// Si la resolución falla se conserva la URL original (la plantilla mostrará
// una tarjeta con enlace externo en lugar de un iframe roto).

const SHORT_RE = /^(?:https?:)?\/\/(?:(?:vm|vt)\.tiktok\.com\/|(?:www\.|m\.)?tiktok\.com\/t\/|m\.tiktok\.com\/)/i;
const CANONICAL_RE = /\/(?:video|photo|embed\/v2)\/\d+/i;

function esTikTokCorto(url) {
  const s = String(url == null ? '' : url).trim();
  if (!/tiktok\.com/i.test(s)) return false;
  if (CANONICAL_RE.test(s)) return false;
  if (/[?&]item_id=\d+/i.test(s)) return false;
  return SHORT_RE.test(s);
}

async function resolverTikTokUrl(url, cache, timeoutMs) {
  const original = String(url == null ? '' : url).trim();
  if (!esTikTokCorto(original)) return original;
  const memoria = cache || new Map();
  if (memoria.has(original)) return memoria.get(original);

  let destino = original;
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
  try {
    let actual = original;
    for (let i = 0; i < 5; i++) {
      const res = await fetch(actual, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml'
        },
        signal: controller.signal
      });
      const location = res.headers.get('location');
      if (!location) break;
      actual = new URL(location, actual).toString();
      if (CANONICAL_RE.test(actual)) {
        destino = actual;
        break;
      }
    }
  } catch (err) {
    // Sin red o timeout: se conserva el enlace original.
  } finally {
    clearTimeout(timer);
  }
  memoria.set(original, destino);
  return destino;
}

function objetosVideo(post) {
  const lista = [];
  if (!post || typeof post !== 'object') return lista;
  if (Array.isArray(post.videos)) {
    post.videos.forEach(function (v) { if (v && typeof v === 'object') lista.push(v); });
  }
  if (post.video && typeof post.video === 'object') lista.push(post.video);
  const pub = post.publication;
  if (pub && typeof pub === 'object') {
    if (Array.isArray(pub.videos)) {
      pub.videos.forEach(function (v) { if (v && typeof v === 'object') lista.push(v); });
    }
    if (pub.video && typeof pub.video === 'object') lista.push(pub.video);
  }
  return lista;
}

async function resolverVideosEnPost(post, cache, timeoutMs) {
  const videos = objetosVideo(post);
  for (const v of videos) {
    if (!v || !v.url) continue;
    const nueva = await resolverTikTokUrl(v.url, cache, timeoutMs);
    if (nueva && nueva !== v.url) v.url = nueva;
  }
  return post;
}

async function resolverVideosEnPosts(posts, opciones) {
  const opts = opciones || {};
  const cache = new Map();
  const lista = Array.isArray(posts) ? posts : [];
  for (const post of lista) {
    await resolverVideosEnPost(post, cache, opts.timeoutMs);
  }
  return lista;
}

module.exports = {
  esTikTokCorto,
  resolverTikTokUrl,
  resolverVideosEnPost,
  resolverVideosEnPosts
};
