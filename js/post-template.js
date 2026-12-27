/*
 * Plantilla de ficha compartida por el cliente (blog-render.js) y el
 * prerender (scripts/prerender.js). Solo genera HTML: no toca el DOM salvo
 * initCarousels, que se llama después de insertar el markup.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PostTemplate = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var FALLBACK_IMAGE = 'assets/images/brand/logo.jpg';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  // Origen del animal: "ayuntamiento" si el dato lo marca (campo o etiqueta);
  // en el resto de casos se considera propio de la asociación ("nebak").
  function originOf(post) {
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
    return /ayuntamiento|municipal/.test(norm(vals.join(' '))) ? 'ayuntamiento' : 'nebak';
  }

  function imagen(src, fallbackImage) {
    var fn = typeof fallbackImage === 'function' ? fallbackImage : function (v) { return v || FALLBACK_IMAGE; };
    var result = fn(src);
    if (typeof window !== 'undefined' && result && result.indexOf('http') !== 0 && result.indexOf('../') !== 0 && result.charAt(0) !== '/') {
      var link = document.querySelector('link[rel="stylesheet"][href*="main.css"]');
      if (link && (link.getAttribute('href') || '').indexOf('../') === 0) result = '../' + result;
    }
    return result;
  }

  function svgFor(label, icon, title, category) {
    var l = norm(label + ' ' + icon + ' ' + title + ' ' + category);
    var paw = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse class="fill-soft" cx="12" cy="15.2" rx="4.8" ry="3.8"/><circle cx="7.6" cy="9.2" r="1.7"/><circle cx="12" cy="7.8" r="1.8"/><circle cx="16.4" cy="9.2" r="1.7"/><path d="M7.2 15.1c0-2.8 2.2-4.6 4.8-4.6s4.8 1.8 4.8 4.6c0 2.3-2.1 4.1-4.8 4.1s-4.8-1.8-4.8-4.1Z"/><path d="M10.2 15.1c.5-.7 1.1-1 1.8-1s1.3.3 1.8 1"/></svg>';
    var home = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M7.5 11.2 12 7.8l4.5 3.4V18h-9z"/><path d="M4.2 11.6 12 5.5l7.8 6.1"/><path d="M7.2 10.8V18.5h9.6v-7.7"/><path d="M12 12.2c.8-1 2.2-1 3 0 .8 1 .5 2.2-.5 3.1L12 17.5l-2.5-2.2c-1-.9-1.3-2.1-.5-3.1.8-1 2.2-1 3 0Z"/></svg>';
    var pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M12 20s6-5.1 6-10.1A6 6 0 0 0 6 9.9C6 14.9 12 20 12 20Z"/><circle cx="12" cy="10" r="2.4"/></svg>';
    var clock = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="fill-soft" cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="7.5"/><path d="M12 7.4v5l3.2 1.9"/></svg>';
    var heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M12 18.4 6.4 13a4 4 0 0 1 5.6-5.7l.9.9.9-.9A4 4 0 0 1 19.4 13Z"/><path d="M12 18.4 6.4 13a4 4 0 0 1 5.6-5.7l.9.9.9-.9A4 4 0 0 1 19.4 13Z"/></svg>';
    var doc = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M7.5 4h6.2l2.8 2.8V20H7.5z"/><path d="M7 3.8h6.8L17 7v13.2H7z"/><path d="M13.8 3.8v3.6H17"/><path d="M9.5 11h5M9.5 14h5M9.5 17h3.4"/></svg>';
    var alert = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M12 4.2 3.8 18.8h16.4z"/><path d="M12 4.2 3.8 18.8h16.4z"/><path d="M12 9v4.8"/><circle cx="12" cy="16.6" r=".9"/></svg>';
    var people = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="fill-soft" cx="9" cy="8.6" r="2.6"/><circle cx="9" cy="8.6" r="2.6"/><path d="M4.6 18.4a4.5 4.5 0 0 1 8.8 0"/><path d="M14.2 11.2a2.2 2.2 0 1 0 0-4.4"/><path d="M14.8 18.4c.2-1.8 1.5-3.1 3.3-3.4"/></svg>';
    var mail = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="fill-soft" x="4.2" y="6.6" width="15.6" height="10.8" rx="2.4"/><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="m5 7.5 7 5 7-5"/></svg>';
    var star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-soft" d="M12 4.2l2.3 4.8 5.3.8-3.8 3.7.9 5.3L12 16.3 7.3 18.8l.9-5.3-3.8-3.7 5.3-.8z"/><path d="M12 4.2l2.3 4.8 5.3.8-3.8 3.7.9 5.3L12 16.3 7.3 18.8l.9-5.3-3.8-3.7 5.3-.8z"/></svg>';
    if (/urgente|prioridad|alert/.test(l)) return { svg: alert, tone: 'tone-peach' };
    if (/zona|ubic|lugar|irun|gipuz/.test(l)) return { svg: pin, tone: 'tone-sky' };
    if (/duracion|tiempo|plazo|fecha|edad/.test(l)) return { svg: clock, tone: 'tone-sun' };
    if (/hogar|casa|acog|familia|estado|final feliz|adoptad/.test(l)) return { svg: home, tone: 'tone-mint' };
    if (/contact|correo|email|telefono/.test(l)) return { svg: mail, tone: 'tone-sky' };
    if (/vinculo|junt|conjunt|herman|duo|trio|grupo|person/.test(l)) return { svg: people, tone: 'tone-green' };
    if (/proceso|seguim|apoyo|cuidado|requisit/.test(l)) return { svg: doc, tone: 'tone-leaf' };
    if (/especie|gato|perro|animal/.test(l)) return { svg: paw, tone: 'tone-green' };
    if (/evento|hito|campan/.test(l)) return { svg: star, tone: 'tone-sun' };

  return { svg: heart, tone: 'tone-mint' };
  }

  // Aviso flotante independiente del botón: algunos navegadores reescriben su
  // texto y el usuario necesita ver que la acción ocurrió.
  function showShareToast(msg) {
    if (typeof document === 'undefined' || !document.body) return;
    var el = document.createElement('div');
    el.className = 'post-share-toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2200);
  }

  function initShare(root) {
    var scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || !scope.querySelectorAll) return;
    function copyLink(url, btn) {
      var original = btn.textContent || 'Compartir';
      var done = function () {
        btn.textContent = 'Copiado';
        showShareToast('Enlace copiado');
        setTimeout(function () { btn.textContent = original; }, 2000);
      };
      var showFallback = function () {
        btn.textContent = 'Enlace listo';
        setTimeout(function () { btn.textContent = original; }, 3000);
        if (document.querySelector('.post-share-fallback')) return;
        var box = document.createElement('div');
        box.className = 'post-share-fallback';
        box.setAttribute('role', 'status');
        box.innerHTML = '<p>No se pudo copiar automáticamente. Copia este enlace:</p>';
        var input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.value = url;
        box.appendChild(input);
        document.body.appendChild(box);
        try { input.focus(); input.select(); } catch (e) {}
      };
      // Feedback inmediato: el portapapeles puede tardar o quedar pendiente.
      btn.textContent = 'Copiando…';
      var attempt = function () {
        // Solo Clipboard API: execCommand puede abrir un permiso que bloquea
        // el hilo y deja el botón sin respuesta. Si no responde, mostramos el enlace.
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          var timer = setTimeout(showFallback, 900);
          navigator.clipboard.writeText(url).then(function () {
            clearTimeout(timer);
            done();
          }).catch(function () {
            clearTimeout(timer);
            showFallback();
          });
        } else {
          showFallback();
        }
      };
      setTimeout(attempt, 0);
    }
    // Delegación en window: un listener puesto en document durante
    // DOMContentLoaded puede quedar inerte en algunos navegadores.
    var target = (typeof window !== 'undefined') ? window : scope;
    if (!target.addEventListener || target.__shareInit) return;
    target.__shareInit = true;
    target.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.post-share-btn') : null;
      if (!btn) return;
      e.preventDefault();
      var url = (typeof window !== 'undefined' && window.location) ? window.location.href : '';
      var title = btn.getAttribute('data-title') || (typeof document !== 'undefined' ? document.title : '');
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        navigator.share({ title: title, url: url }).catch(function () { copyLink(url, btn); });
      } else {
        copyLink(url, btn);
      }
    }, true);
  }

  if (typeof document !== 'undefined') {
    // Se engancha tras la carga completa: en algunos navegadores un listener
    // añadido durante DOMContentLoaded queda inerte.
    var bootShare = function () { setTimeout(function () { initShare(document); }, 0); };
    if (document.readyState === 'complete') bootShare();
    else if (typeof window !== 'undefined') window.addEventListener('load', bootShare);
    else bootShare();
  }

  function backTarget(post, fromParam) {
    var from = String(fromParam || '').toLowerCase();
    var cat = String(post.category || '');
    if (from === 'gatos') return { href: '../gatos-en-adopcion/', label: 'Volver a gatos en adopción' };
    if (from === 'perros') return { href: '../perros-en-adopcion/', label: 'Volver a perros en adopción' };
    if (from === 'otros') return { href: '../otros-en-adopcion/', label: 'Volver a otros en adopción' };
    if (cat === 'Gatos en adopción') return { href: '../gatos-en-adopcion/', label: 'Volver a gatos en adopción' };
    if (cat === 'Perros en adopción') return { href: '../perros-en-adopcion/', label: 'Volver a perros en adopción' };
    if (cat === 'Otros en adopción' || cat === 'Otros') return { href: '../otros-en-adopcion/', label: 'Volver a otros en adopción' };
    if (from === 'finales-felices' || from === 'finalesfelices' || from === 'adopted') return { href: '../historias/finales-felices/', label: 'Volver a finales felices' };
    if (cat === 'Adoptados' || /^finales?\s*felices$/i.test(cat)) return { href: '../historias/finales-felices/', label: 'Volver a finales felices' };
    if (from === 'prensa' || /^prensa$/i.test(cat)) return { href: '../historias/prensa/', label: 'Volver a prensa' };
    if (from === 'recuerdos' || /^recuerdos?$/i.test(cat)) return { href: '../historias/recuerdos/', label: 'Volver a recuerdos' };
    if (/^eventos?$/i.test(cat)) return { href: '../historias/otros/', label: 'Volver a historias' };
    if (/^(historias?|otras historias)$/i.test(cat)) return { href: '../historias/otros/', label: 'Volver a historias' };
    if (from === 'eventos' || from === 'historias') return { href: '../historias/otros/', label: 'Volver a historias' };
    if (/evento/i.test(cat)) return { href: '../historias/otros/', label: 'Volver a historias' };
    return { href: '../historias/otros/', label: 'Volver a historias' };
  }

  function isFichaPost(post) {
    var cat = String(post.category || '');
    var type = String(post.type || '').toLowerCase();
    if (type === 'evento' || type === 'recuerdo' || type === 'final_feliz' || type === 'historia') return false;
    if (cat === 'Adoptados') return false;
    if (/^(eventos?|recuerdos?|historias?|otras historias|prensa)$/i.test(cat)) return false;
    return !!post.publication || cat === 'Gatos en adopción' || cat === 'Perros en adopción' ||
      cat === 'Otros en adopción' || cat === 'Otros' ||
      cat === 'Acogida' || cat === 'Acogidas' || cat === 'Caso externo';
  }

  // Los eventos y los recuerdos tienen su propia estética editorial; las
  // historias con categoría «Historias» (aunque sean de tipo recuerdo) se
  // mantienen como historia normal.
  function tipoEditorial(post) {
    var cat = norm(post && post.category);
    var type = norm(post && post.type);
    if (type === 'evento' || /^eventos?$/.test(cat)) return 'evento';
    if (/^recuerdos?$/.test(cat)) return 'recuerdo';
    if (type === 'recuerdo' && !/historia|prensa/.test(cat)) return 'recuerdo';
    return 'historia';
  }

  function fechaLarga(value) {
    var raw = String(value || '').slice(0, 10);
    var m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var txt;
    try {
      txt = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { txt = raw; }
    return txt.replace(/^./, function (c) { return c.toUpperCase(); });
  }

  function renderEventoDatos(post) {
    var ev = post && post.event;
    if (!ev || typeof ev !== 'object') return '';
    var fecha = fechaLarga(ev.startDate);
    var fin = fechaLarga(ev.endDate);
    if (fin && fin !== fecha) fecha = fecha ? fecha + ' – ' + fin : fin;
    var hi = String(ev.startTime || '').slice(0, 5);
    var hf = String(ev.endTime || '').slice(0, 5);
    var hora = '';
    if (hi && hf) hora = hi + ' – ' + hf + ' h';
    else if (hi) hora = hi + ' h';
    else if (hf) hora = 'Hasta las ' + hf + ' h';
    else if (ev.allDay) hora = 'Todo el día';
    var loc = ev.location && typeof ev.location === 'object' ? ev.location : {};
    var lugar = [loc.name, loc.city].filter(Boolean).join(', ');
    if (!lugar) lugar = [loc.address, loc.city].filter(Boolean).join(', ');
    var items = [];
    if (fecha) items.push('<div class="post-event-fact post-event-fact--fecha"><span class="post-event-fact-label">Fecha</span><strong>' + esc(fecha) + '</strong></div>');
    if (hora) items.push('<div class="post-event-fact post-event-fact--hora"><span class="post-event-fact-label">Hora</span><strong>' + esc(hora) + '</strong></div>');
    if (lugar) items.push('<div class="post-event-fact post-event-fact--lugar"><span class="post-event-fact-label">Lugar</span><strong>' + esc(lugar) + '</strong></div>');
    if (!items.length) return '';
    return '<section class="post-event-strip" aria-label="Datos del evento">' + items.join('') + '</section>';
  }

  function renderIcons(pub, post) {
    var icons = pub && Array.isArray(pub.icons) ? pub.icons : [];
    if (!icons.length) return '';
    return '<section class="post-section post-facts post-section--compact" aria-label="Datos destacados">' +
      '<div class="section-head section-head--compact"><h2>Datos destacados</h2></div>' +
      '<div class="post-facts-grid">' + icons.map(function (it) {
        var meta = svgFor(it.label || '', it.icon || '', post.title || '', post.category || '');
        return '<article class="feature-card ' + meta.tone + ' post-fact-card">' +
          '<div class="feature-icon" aria-hidden="true">' + meta.svg + '</div>' +
          '<div class="post-fact-copy"><h3>' + esc(it.label || '') + '</h3><p>' + esc(it.value || '') + '</p></div></article>';
      }).join('') + '</div></section>';
  }

  function renderGallery(pub, fallbackImage, opts) {
    var g = pub && Array.isArray(pub.gallery) ? pub.gallery : [];
    var options = opts || {};
    var layout = options.layout || 'carousel';
    var extraVideos = (layout === 'mosaic' && Array.isArray(options.videos)) ? options.videos : [];
    if (!g.length && !extraVideos.length) return '';
    var mosaicLimit = 6;
    var zoomIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 15v5h-5"/><path d="M15 4h5v5"/><path d="M9 20H4v-5"/></svg>';
    function ordenNum(valor) {
      if (valor === undefined || valor === null || valor === '') return null;
      var n = Number(valor);
      return isFinite(n) ? n : null;
    }

    if (layout === 'mosaic') {
      // Fotos y vídeos comparten una sola lista ordenada por `order`. Sin
      // `order` en un vídeo, queda al final (como antes). Empate: foto antes
      // que vídeo y, dentro de cada tipo, el orden original.
      var piezas = [];
      g.forEach(function (item, i) {
        var o = ordenNum(item && item.order);
        piezas.push({ tipo: 'foto', idx: i, order: o === null ? i : o, item: item || {} });
      });
      extraVideos.forEach(function (v, vi) {
        var o = ordenNum(v && v.order);
        piezas.push({ tipo: 'video', idx: vi, order: o === null ? (1e9 + vi) : o, item: v || {} });
      });
      piezas.sort(function (a, b) {
        if (a.order !== b.order) return a.order - b.order;
        if (a.tipo !== b.tipo) return a.tipo === 'foto' ? -1 : 1;
        return a.idx - b.idx;
      });
      var count = piezas.length;
      var visibleLimit = count > mosaicLimit ? (mosaicLimit - 1) : count;
      var mediaIndex = 0;
      var playIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
      var piezasHtml = piezas.map(function (pz, pos) {
        var extraCls = pos >= visibleLimit ? ' post-gallery-item--extra' : '';
        if (pz.tipo === 'foto') {
          var item = pz.item;
          var src = imagen(item.src || item.image || '', fallbackImage);
          var alt = item.alt || ('Imagen ' + (pz.idx + 1));
          var cap = item.caption ? '<figcaption>' + esc(item.caption) + '</figcaption>' : '';
          var idxLb = mediaIndex++;
          return '<figure class="post-slide post-gallery-item' + extraCls + '">' +
            '<button type="button" class="post-slide-zoom" data-lightbox-open data-lightbox-index="' + idxLb + '" aria-label="Ampliar imagen ' + (pz.idx + 1) + ' de ' + g.length + ': ' + esc(alt) + '">' +
              '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="' + (pos === 0 ? 'eager' : 'lazy') + '" width="1200" height="800" decoding="async">' +
              '<span class="post-slide-zoom-hint" aria-hidden="true">' + zoomIcon + '</span>' +
            '</button>' + cap +
          '</figure>';
        }
        var v = pz.item;
        var info = videoEmbedInfo(v.url);
        var title = v.title || 'Vídeo';
        var providerLabel = info.provider === 'youtube' ? 'YouTube'
          : (info.provider === 'vimeo' ? 'Vimeo'
            : ((info.provider === 'tiktok' || info.provider === 'tiktok-link') ? 'TikTok'
              : ((info.provider === 'instagram' || info.provider === 'instagram-link') ? 'Instagram'
                : ((info.provider === 'drive' || info.provider === 'file') ? 'Vídeo propio' : 'Vídeo'))));
        var embed = info.provider === 'youtube' || info.provider === 'vimeo' || info.provider === 'tiktok' || info.provider === 'instagram' || info.provider === 'drive' || info.provider === 'file';
        var vertical = info.provider === 'tiktok' || info.provider === 'tiktok-link' || info.provider === 'instagram' || info.provider === 'instagram-link';
        var thumbSrc = '';
        if (info.provider === 'youtube') {
          var yt = info.url.match(/\/embed\/([A-Za-z0-9_-]+)/);
          if (yt && yt[1]) thumbSrc = 'https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg';
        }
        var thumb = thumbSrc
          ? '<img src="' + esc(thumbSrc) + '" alt="" loading="lazy" width="1200" height="800" decoding="async" onerror="this.style.display=\'none\'">'
          : '';
        var tileInner = thumb +
          '<span class="post-gallery-video-play" aria-hidden="true"><span class="post-gallery-video-play-icon">' + playIcon + '</span></span>' +
          '<span class="post-gallery-video-meta"><span class="post-gallery-video-kicker">' + esc(providerLabel) + '</span><span class="post-gallery-video-title">' + esc(title) + '</span></span>';
        var note = v.note ? '<figcaption>' + esc(v.note) + '</figcaption>' : '';
        var figClass = 'post-slide post-gallery-item post-gallery-video' + (vertical ? ' post-gallery-video--vertical' : '') + extraCls;
        if (embed) {
          var idx = mediaIndex++;
          var caption = title + (v.note ? ' · ' + v.note : '');
          return '<figure class="' + figClass + '" data-media-type="video" data-video-url="' + esc(info.url) + '" data-video-provider="' + esc(info.provider) + '" data-video-title="' + esc(title) + '" data-video-caption="' + esc(caption) + '" data-video-vertical="' + (vertical ? '1' : '0') + '">' +
            '<button type="button" class="post-slide-zoom post-gallery-video-tile post-gallery-video-tile--' + esc(info.provider) + '" data-lightbox-open data-lightbox-index="' + idx + '" aria-label="Reproducir vídeo: ' + esc(title) + '">' +
              tileInner +
            '</button>' + note +
          '</figure>';
        }
        return '<figure class="' + figClass + '" data-media-type="link">' +
          '<a class="post-slide-zoom post-gallery-video-tile post-gallery-video-tile--' + esc(info.provider) + '" href="' + esc(info.url) + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir vídeo (' + esc(providerLabel) + '): ' + esc(title) + '">' +
            tileInner +
            '<span class="post-gallery-video-open" aria-hidden="true">Abrir ↗</span>' +
          '</a>' + note +
        '</figure>';
      }).join('');
      var shownCount = count > mosaicLimit ? mosaicLimit : count;
      var mod = shownCount % 3;
      var mosaicClass = 'post-gallery-mosaic post-gallery-mosaic--n' + shownCount + (mod === 1 ? ' is-tail-1' : (mod === 2 ? ' is-tail-2' : ''));
      var moreTile = '';
      if (count > mosaicLimit) {
        var remaining = count - visibleLimit;
        moreTile = '<figure class="post-slide post-gallery-item post-gallery-more" data-media-type="more">' +
          '<button type="button" class="post-gallery-more-btn" data-gallery-expand aria-label="Mostrar ' + remaining + (remaining === 1 ? ' elemento más' : ' elementos más') + ' de la galería">' +
            '<span class="post-gallery-more-count" aria-hidden="true">+' + remaining + '</span>' +
            '<span class="post-gallery-more-label" aria-hidden="true">Ver galería</span>' +
          '</button>' +
        '</figure>';
      }
      var countParts = [];
      if (g.length) countParts.push(g.length === 1 ? '1 foto' : (g.length + ' fotos'));
      if (extraVideos.length) countParts.push(extraVideos.length === 1 ? '1 vídeo' : (extraVideos.length + ' vídeos'));
      var countLabel = countParts.join(' · ');
      var sectionLabel = extraVideos.length ? 'Galería de fotos y vídeos' : 'Galería de imágenes';
      return '<section class="post-section post-media-block post-media-block--gallery" aria-label="' + sectionLabel + '">' +
        '<div class="section-head section-head--compact"><h2>Galería</h2><p class="post-gallery-count">' + countLabel + '</p></div>' +
        '<div class="' + mosaicClass + '" data-post-carousel>' + piezasHtml + moreTile + '</div>' +
      '</section>';
    }

    var slides = g.map(function (item, i) {
      var src = imagen(item.src || item.image || '', fallbackImage);
      var alt = item.alt || ('Imagen ' + (i + 1));
      var cap = item.caption ? '<figcaption>' + esc(item.caption) + '</figcaption>' : '';
      return '<figure class="post-slide">' +
        '<button type="button" class="post-slide-zoom" data-lightbox-open data-lightbox-index="' + i + '" aria-label="Ampliar imagen ' + (i + 1) + ' de ' + g.length + ': ' + esc(alt) + '">' +
          '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="' + (i === 0 ? 'eager' : 'lazy') + '" width="1200" height="800" decoding="async">' +
          '<span class="post-slide-zoom-hint" aria-hidden="true">' + zoomIcon + '</span>' +
        '</button>' + cap +
      '</figure>';
    }).join('');
    var dots = g.length > 1 ? '<div class="post-carousel-dots" role="tablist" aria-label="Seleccionar imagen">' + g.map(function (_, i) {
      return '<button type="button" class="post-carousel-dot' + (i === 0 ? ' active' : '') + '" data-index="' + i + '" aria-label="Imagen ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
    }).join('') + '</div>' : '';
    var controls = g.length > 1 ? '<div class="post-carousel-controls"><button type="button" class="post-carousel-btn" data-dir="-1" aria-label="Imagen anterior">‹</button><button type="button" class="post-carousel-btn" data-dir="1" aria-label="Imagen siguiente">›</button></div>' : '';
    return '<section class="post-section post-media-block" aria-label="Galería de imágenes">' +
      '<div class="section-head section-head--compact"><h2>Galería</h2></div>' +
      '<div class="post-carousel" data-post-carousel><div class="post-carousel-viewport"><div class="post-carousel-track">' + slides + '</div></div>' + controls + dots + '</div>' +
    '</section>';
  }

  // Galería unificada de las fichas de animales: fotos y vídeos en mosaico.
  // Los audios (p. ej. reproductores de Cadena SER) siguen en su bloque.
  function renderFichaMedia(pub, fallbackImage) {
    var gallery = pub && Array.isArray(pub.gallery) ? pub.gallery : [];
    var videos = getVideos(pub);
    var embeds = videos.filter(function (v) { return !esAudio(v); });
    var audios = videos.filter(esAudio);
    var html = '';
    if (gallery.length || embeds.length) {
      html += renderGallery(pub, fallbackImage, { layout: 'mosaic', videos: embeds });
    }
    if (audios.length) html += renderVideo({ videos: audios });
    return html;
  }

  function videoEmbedInfo(url) {
    var s = String(url == null ? '' : url).trim();
    var lower = s.toLowerCase();
    // YouTube
    var ytId = '';
    if (lower.indexOf('youtu') !== -1) {
      var idx;
      if (lower.indexOf('youtu.be/') !== -1) { idx = lower.indexOf('youtu.be/') + 'youtu.be/'.length; }
      else if (lower.indexOf('shorts/') !== -1) { idx = lower.indexOf('shorts/') + 'shorts/'.length; }
      else if (lower.indexOf('embed/') !== -1) { idx = lower.indexOf('embed/') + 'embed/'.length; }
      else if (lower.indexOf('v=') !== -1) { idx = lower.indexOf('v=') + 2; }
      else { idx = -1; }
      if (idx !== -1) {
        var rest = s.slice(idx);
        var stop = rest.search(/[?&#]/);
        ytId = (stop === -1 ? rest : rest.slice(0, stop)).trim();
      }
    }
    if (ytId) return { url: 'https://www.youtube-nocookie.com/embed/' + ytId + '?rel=0', provider: 'youtube' };
    // Vimeo
    if (lower.indexOf('vimeo.com') !== -1) {
      var vi = lower.indexOf('vimeo.com/') + 'vimeo.com/'.length;
      if (lower.slice(vi, vi + 6) === 'video/') vi += 6;
      var rest2 = s.slice(vi);
      var digits = '';
      for (var i = 0; i < rest2.length; i++) { if (/[0-9]/.test(rest2.charAt(i))) digits += rest2.charAt(i); else break; }
      if (digits) return { url: 'https://player.vimeo.com/video/' + digits, provider: 'vimeo' };
    }
    // TikTok (vídeo o foto)
    if (lower.indexOf('tiktok.com') !== -1) {
      var tMatch = s.match(/\/(?:video|photo|embed\/v2)\/(\d+)/);
      if (tMatch && tMatch[1]) return { url: 'https://www.tiktok.com/embed/v2/' + tMatch[1], provider: 'tiktok' };
      var qMatch = s.match(/[?&]item_id=(\d+)/);
      if (qMatch && qMatch[1]) return { url: 'https://www.tiktok.com/embed/v2/' + qMatch[1], provider: 'tiktok' };
      // Enlace corto (vm.tiktok.com / vt.tiktok.com) o formato no reconocido:
      // no se puede resolver el ID sin red, así que mostramos enlace directo.
      return { url: s, provider: 'tiktok-link' };
    }
    // Instagram (reel, publicación o vídeo)
    if (lower.indexOf('instagram.com') !== -1) {
      var ig = s.match(/instagram\.com\/(reels?|p|tv)\/([A-Za-z0-9_-]+)/);
      if (ig && ig[2]) {
        var igKind = ig[1] === 'p' ? 'p' : (ig[1] === 'tv' ? 'tv' : 'reel');
        return { url: 'https://www.instagram.com/' + igKind + '/' + ig[2] + '/embed/', provider: 'instagram' };
      }
      return { url: s, provider: 'instagram-link' };
    }
    // Google Drive (vídeos propios subidos desde el gestor)
    if (lower.indexOf('drive.google.com') !== -1) {
      var drive = s.match(/\/file\/d\/([A-Za-z0-9_-]+)/) || s.match(/[?&]id=([A-Za-z0-9_-]+)/);
      if (drive && drive[1]) return { url: 'https://drive.google.com/file/d/' + drive[1] + '/preview', provider: 'drive' };
    }
    // Archivo de vídeo directo (mp4, webm, mov)
    if (/\.(?:mp4|webm|mov)(?:[?#]|$)/i.test(s)) return { url: s, provider: 'file' };
    return { url: s, provider: 'other' };
  }

  function getVideos(pub) {
    if (!pub) return [];
    if (Array.isArray(pub.videos)) return pub.videos.filter(function (v) { return v && v.url; });
    if (pub.video && pub.video.url) return [pub.video];
    return [];
  }

  function esAudio(v) {
    return !!(v && (/\/embed\/audio\//i.test(String(v.url || '')) || String(v.provider || '').toLowerCase() === 'audio'));
  }

  function renderVideo(pub) {
    var videos = getVideos(pub);
    if (!videos.length) return '';
    var allAudio = videos.every(esAudio);
    var someAudio = videos.some(esAudio);
    var multi = videos.length > 1;
    var metas = videos.map(function (v) {
      var audio = esAudio(v);
      var info = videoEmbedInfo(v.url);
      var vertical = info.provider === 'tiktok' || info.provider === 'tiktok-link' || info.provider === 'instagram' || info.provider === 'instagram-link';
      return { audio: audio, info: info, vertical: vertical };
    });
    var allVertical = metas.every(function (m) { return m.vertical; });
    var items = videos.map(function (v, i) {
      var meta = metas[i];
      var audio = meta.audio;
      var info = meta.info;
      var title = esc(v.title || ((audio ? 'Audio ' : 'Vídeo ') + (i + 1)));
      var note = v.note ? '<p class="post-video-note">' + esc(v.note) + '</p>' : '';
      var frame;
      if (info.provider === 'tiktok-link') {
        var safeLink = esc(info.url);
        frame = '<a class="post-video-external post-video-external--tiktok" href="' + safeLink + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="post-video-external-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.04.88.1V9.01a6.33 6.33 0 0 0-.88-.06 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.02-.06z"/></svg></span>' +
          '<span class="post-video-external-body"><span class="post-video-external-kicker">TikTok</span><span class="post-video-external-title">Ver vídeo en TikTok</span><span class="post-video-external-cta">Abrir ↗</span></span>' +
        '</a>';
      } else {
        var safeUrl = esc(info.url);
        var frameClass = 'post-video-frame'
          + ((info.provider === 'tiktok' || info.provider === 'instagram') ? ' post-video-frame--' + info.provider : '')
          + (info.provider === 'file' ? ' post-video-frame--file' : '')
          + (audio ? ' post-video-frame--audio' : '');
        if (info.provider === 'file') {
          frame = '<div class="' + frameClass + '"><video controls playsinline preload="metadata" src="' + safeUrl + '" title="' + title + '"></video></div>';
        } else {
          var allow = (info.provider === 'tiktok' || info.provider === 'instagram')
            ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
            : 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
          frame = '<div class="' + frameClass + '"><iframe src="' + safeUrl + '" title="' + title + '" loading="lazy" allow="' + allow + '" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>';
        }
      }
      return '<div class="post-video-item' + (audio ? ' post-audio-item' : '') + (meta.vertical ? ' post-video-item--tiktok' : '') + (multi ? ' post-video-item--card' : '') + '">' +
        (multi && v.title ? '<h3 class="post-video-title">' + esc(v.title) + '</h3>' : '') +
        frame + note + '</div>';
    }).join('');
    var heading = allAudio ? (videos.length > 1 ? 'Audios' : 'Audio') : (someAudio ? 'Vídeos y audio' : (videos.length > 1 ? 'Vídeos' : 'Vídeo'));
    var countLabel = multi ? (videos.length + (allAudio ? ' audios' : ' vídeos')) : '';
    var multiClass = multi
      ? ' post-videos--multi post-videos--gallery ' + (allVertical ? 'post-videos--reels' : 'post-videos--grid')
      : '';
    return '<section class="post-section post-media-block' + (multi ? ' post-media-block--videos' : '') + '" aria-label="' + heading + '">' +
      '<div class="section-head section-head--compact"><h2>' + heading + '</h2>' +
      (countLabel ? '<p class="post-video-count">' + countLabel + '</p>' : '') + '</div>' +
      '<div class="post-videos' + multiClass + '">' + items + '</div>' +
    '</section>';
  }

  function speciesKey(post) {
    if (!post) return '';
    var sp = post.animal && post.animal.species;
    if (sp) return norm(sp).trim();
    var cat = norm(post.category || '');
    if (cat.indexOf('gato') !== -1) return 'gato';
    if (cat.indexOf('perro') !== -1) return 'perro';
    if (cat.indexOf('otro') !== -1) return 'otros';
    return '';
  }

  function esPublicacionAnimal(post) {
    if (!post) return false;
    var type = norm(post.type || '');
    if (type === 'animal' || type === 'animal_grupo') return true;
    var cat = norm(post.category || '');
    return /gatos en adopcion|perros en adopcion|otros en adopcion/.test(cat);
  }

  function fechaOrden(post) {
    var raw = post && (post.publishedAt || post.date || post.updatedAt);
    var t = raw ? Date.parse(raw) : NaN;
    return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
  }

  // Otras publicaciones de animales de la misma especie, de la más antigua a
  // la más reciente (se priorizan las fichas con más tiempo publicadas).
  function relacionadas(post, publicaciones, opciones) {
    var opts = opciones || {};
    if (!post || !esPublicacionAnimal(post)) return [];
    var key = speciesKey(post);
    if (!key) return [];
    var limit = opts.limit > 0 ? opts.limit : 4;
    var exclude = {};
    exclude[post.slug] = true;
    if (opts.excluir) {
      if (Array.isArray(opts.excluir)) opts.excluir.forEach(function (s) { exclude[s] = true; });
      else Object.keys(opts.excluir).forEach(function (s) { if (opts.excluir[s]) exclude[s] = true; });
    }
    return (Array.isArray(publicaciones) ? publicaciones : []).filter(function (p) {
      if (!p || !p.slug || exclude[p.slug]) return false;
      if (p.status === 'gone' || p.redirect) return false;
      if (/borrador|oculto/i.test(String(p.status || ''))) return false;
      if (p.seo && /noindex/i.test(String(p.seo.robots || ''))) return false;
      if (!esPublicacionAnimal(p)) return false;
      return speciesKey(p) === key;
    }).sort(function (a, b) {
      var da = fechaOrden(a);
      var db = fechaOrden(b);
      if (da !== db) return da - db;
      return String(a.title || '').localeCompare(String(b.title || ''), 'es');
    }).slice(0, limit);
  }

  function renderRelated(post, related, opciones) {
    if (!Array.isArray(related) || !related.length) return '';
    var opts = opciones || {};
    var fallbackImage = opts.fallbackImage;
    var urlFor = typeof opts.urlFor === 'function' ? opts.urlFor : function (p) {
      return 'post/?slug=' + encodeURIComponent(p.slug || '');
    };
    var cards = related.map(function (p) {
      var url = urlFor(p);
      var img = imagen(p.image || (p.coverImage && p.coverImage.src) || '', fallbackImage);
      var alt = p.imageAlt || (p.coverImage && p.coverImage.alt) || p.title || 'Animal en adopción';
      var meta = p.category || (p.animal && p.animal.species) || 'Adopción';
      return '<div class="post-related-slide"><article class="card listing-card reveal is-visible">' +
        (img ? '<a href="' + esc(url) + '" aria-label="' + esc(p.title || alt) + '"><img src="' + esc(img) + '" alt="' + esc(alt) + '" width="400" height="300" loading="lazy" decoding="async" onerror="window.__nebakImgFallback(this)"></a>' : '') +
        '<div class="card-body">' +
          '<p class="meta">' + esc(meta) + '</p>' +
          '<h3>' + esc(p.title || '') + '</h3>' +
          '<a class="card-link" href="' + esc(url) + '">Ver ficha →</a>' +
        '</div>' +
      '</article></div>';
    }).join('');
    return '<section class="post-related" aria-labelledby="post-related-title">' +
      '<div class="section-head section-head--compact"><h2 id="post-related-title">También te puede interesar</h2><p>Otros animales de la misma especie que buscan familia.</p></div>' +
      '<div class="post-related-carousel' + (related.length <= 1 ? ' is-single' : '') + '" data-related-carousel>' +
        '<div class="post-related-viewport">' +
          '<div class="listing-grid post-related-grid post-related-track" data-related-track>' + cards + '</div>' +
        '</div>' +
        '<div class="carousel-controls post-related-controls">' +
          '<button class="carousel-btn" type="button" data-related-prev aria-label="Recomendaciones anteriores">‹</button>' +
          '<div class="carousel-dots" data-related-dots></div>' +
          '<button class="carousel-btn" type="button" data-related-next aria-label="Siguientes recomendaciones">›</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  // HTML completo del detalle (lo que antes montaba blog-render.js).
  function renderArticle(post, opciones) {
    var opts = opciones || {};
    var fallbackImage = opts.fallbackImage;
    var fromParam = opts.from;
    var ficha = isFichaPost(post);
    var tipo = tipoEditorial(post);
    var esRecuerdoEvento = tipo === 'recuerdo' && String((post && post.recuerdoTipo) || '').toLowerCase() === 'evento';
    var tipoClase = tipo === 'evento' ? ' post-sheet--evento' : (tipo === 'recuerdo' ? ' post-sheet--recuerdo' : '');
    var heroClase = 'post-hero-story' + (tipo === 'evento' ? ' post-hero-story--evento' : (tipo === 'recuerdo' ? ' post-hero-story--recuerdo' : ''));
    var eyebrowHistoria = tipo === 'evento' ? 'Evento' : (tipo === 'recuerdo' ? 'Recuerdo' : (post.category || 'Historia'));
    var image = imagen(post.image, fallbackImage);
    var cta = post.cta || { label: 'Contactar con Nebak', url: '../contacto/' };
    var ctaUrl = (cta && cta.url) || '../contacto/';
    var ctaExterno = /^https?:\/\//i.test(String(ctaUrl));
    var ctaHtml;
    if (cta && !ctaExterno && /contacto/.test(String(cta.url || ''))) {
      var formType = (post.category === 'Acogida' || post.category === 'Acogidas') ? 'acogida' : 'adopcion-animal';
      var concept = formType === 'acogida' ? ('Consulta de acogida: ' + post.title) : ('Consulta de adopción: ' + post.title);
      ctaHtml = '<a class="btn btn-primary" href="../contacto/" data-open-form="' + formType + '" data-form-concept="' + esc(concept) + '" data-form-subject="' + esc(concept) + '" data-animal="' + esc(post.title) + '" data-animal-slug="' + esc(post.slug) + '">' + esc(cta.label || 'Contactar con Nebak') + '</a>';
    } else {
      var ctaAtributos = ctaExterno ? ' target="_blank" rel="noopener noreferrer"' : '';
      ctaHtml = '<a class="btn btn-primary" href="' + esc(ctaUrl) + '"' + ctaAtributos + '>' + esc((cta && cta.label) || 'Contactar con Nebak') + '</a>';
    }
    var tags = Array.isArray(post.tags) ? post.tags : [];
    var content = post.content || ('<p>' + esc(post.excerpt || '') + '</p>');
    var pub = post.publication || null;
    var back = backTarget(post, fromParam);
    var metaLine = [post.category || '', post.dateFormatted || post.date || '', post.readTime || ''].filter(Boolean).join(' · ');
    var fosterActive = (post.foster && post.foster.active) || (post.animal && post.animal.foster && post.animal.foster.active);
    if (fosterActive) metaLine = (metaLine ? metaLine + ' · ' : '') + 'En acogida';
    var esAnimal = /gatos|perros|otro|animal/i.test([post.type, post.category].join(' '));
    var esAyuntamiento = esAnimal && originOf(post) === 'ayuntamiento';
    var esApadrinable = !!(post.sponsor && post.sponsor.available);
    var insignias = '';
    if (esAyuntamiento || esApadrinable) {
      var chips = [];
      if (esAyuntamiento) chips.push('<span class="badge badge--ayuntamiento">Ayuntamiento</span>');
      if (esApadrinable) chips.push('<span class="badge badge--apadrinable">Apadrinable</span>');
      insignias = '<p class="badges">' + chips.join('') + '</p>';
    }

    var hero = ficha ? (
      '<header class="post-hero">' +
        '<div class="post-hero-copy">' +
          '<p class="eyebrow">' + esc(post.category || 'Ficha') + '</p>' +
          insignias +
          '<h1>' + esc(post.title) + '</h1>' +
          (post.excerpt ? '<p class="lead">' + esc(post.excerpt) + '</p>' : '') +
          (metaLine ? '<p class="meta">' + esc(metaLine) + '</p>' : '') +
          '<div class="actions">' + ctaHtml + '<button type="button" class="btn btn-secondary post-share-btn" data-title="' + esc(post.title) + '">Compartir</button><a class="btn btn-secondary" href="' + esc(back.href) + '">' + esc(back.label) + '</a></div>' +
        '</div>' +
        '<div class="post-hero-media"><img src="' + esc(image) + '" alt="' + esc(post.imageAlt || post.title) + '" width="1200" height="800" loading="eager" decoding="async"></div>' +
      '</header>'
    ) : (
      '<header class="' + heroClase + '">' +
        '<div class="post-hero-media-story"><img src="' + esc(image) + '" alt="' + esc(post.imageAlt || post.title) + '" width="1200" height="800" loading="eager" decoding="async"></div>' +
        '<div class="post-hero-copy-story">' +
          '<p class="eyebrow">' + esc(eyebrowHistoria) + '</p>' +
          insignias +
          '<h1>' + esc(post.title) + '</h1>' +
          (post.excerpt ? '<p class="lead">' + esc(post.excerpt) + '</p>' : '') +
          (metaLine ? '<p class="meta">' + esc(metaLine) + '</p>' : '') +
          '<div class="actions">' + ctaHtml + '<button type="button" class="btn btn-secondary post-share-btn" data-title="' + esc(post.title) + '">Compartir</button><a class="btn btn-secondary" href="' + esc(back.href) + '">' + esc(back.label) + '</a></div>' +
        '</div>' +
      '</header>'
    );

    var mediaBlocks = '';
    if (ficha) {
      mediaBlocks = renderFichaMedia(pub, fallbackImage);
    } else if (tipo === 'recuerdo') {
      // Recuerdos: mismo esquema de galería que las fichas (mosaico con fotos
      // y vídeos integrados en una sola galería, visor ampliado mixto, +N).
      mediaBlocks = renderFichaMedia(pub, fallbackImage);
    } else {
      mediaBlocks = renderGallery(pub, fallbackImage, { layout: 'carousel' }) + renderVideo(pub);
    }

    var descHead = ficha
      ? '<div class="section-head section-head--compact"><h2>Sobre este caso</h2></div>'
      : (tipo === 'evento'
        ? '<div class="section-head section-head--compact"><h2>Sobre el evento</h2></div>'
        : (tipo === 'recuerdo'
          ? '<div class="section-head section-head--compact"><h2>' + (esRecuerdoEvento ? 'Así lo vivimos' : 'Siempre en el recuerdo') + '</h2></div>'
          : '<div class="section-head section-head--compact"><h2>La historia</h2></div>'));
    var relatedHtml = opts.related ? renderRelated(post, opts.related, {
      fallbackImage: fallbackImage,
      urlFor: opts.relatedUrl
    }) : '';

    return '<a class="card-link post-back" href="' + esc(back.href) + '">← ' + esc(back.label) + '</a>' +
      '<article class="post-sheet ' + (ficha ? 'post-sheet--ficha' : 'post-sheet--story') + tipoClase + '">' +
        hero +
        (tipo === 'evento' ? renderEventoDatos(post) : '') +
        renderIcons(pub, post) +
        (tags.length ? '<div class="card-tags post-tags">' + tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<section class="post-section post-section--desc">' + descHead + '<div class="post-body">' + content + '</div></section>' +
        mediaBlocks +
        '<div class="actions actions-center post-actions">' + ctaHtml + ' <a class="btn btn-secondary" href="' + esc(back.href) + '">' + esc(back.label) + '</a></div>' +
      '</article>' + relatedHtml;
  }

  // Galería ampliada: se abre desde la imagen del carrusel y muestra la foto
  // completa (object-fit: contain), con el mismo carrusel dentro del modal.
  var lightboxEl = null;
  var lightboxState = { items: [], idx: 0, carousel: null, trigger: null };

  function ensureLightbox() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (lightboxEl && document.body.contains(lightboxEl)) return lightboxEl;
    var el = document.createElement('div');
    el.className = 'post-lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Galería ampliada');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="post-lightbox-dialog">' +
        '<button type="button" class="post-lightbox-close" data-lightbox-close aria-label="Cerrar galería ampliada"><span aria-hidden="true">&times;</span></button>' +
        '<div class="post-lightbox-stage">' +
          '<button type="button" class="post-lightbox-nav post-lightbox-nav--prev" data-lightbox-prev aria-label="Imagen anterior">‹</button>' +
          '<div class="post-lightbox-viewport"><div class="post-lightbox-track" data-lightbox-track></div></div>' +
          '<button type="button" class="post-lightbox-nav post-lightbox-nav--next" data-lightbox-next aria-label="Imagen siguiente">›</button>' +
        '</div>' +
        '<div class="post-lightbox-bar">' +
          '<p class="post-lightbox-caption" data-lightbox-caption></p>' +
          '<span class="post-lightbox-counter" data-lightbox-counter aria-live="polite"></span>' +
        '</div>' +
        '<div class="post-lightbox-dots" data-lightbox-dots></div>' +
      '</div>';
    document.body.appendChild(el);
    lightboxEl = el;
    return el;
  }

  function lightboxParts() {
    if (!lightboxEl) return {};
    return {
      dialog: lightboxEl.querySelector('.post-lightbox-dialog'),
      track: lightboxEl.querySelector('[data-lightbox-track]'),
      caption: lightboxEl.querySelector('[data-lightbox-caption]'),
      counter: lightboxEl.querySelector('[data-lightbox-counter]'),
      dots: lightboxEl.querySelector('[data-lightbox-dots]')
    };
  }

  function goLightbox(i) {
    var parts = lightboxParts();
    var total = lightboxState.items.length;
    if (!total || !parts.track) return;
    lightboxState.idx = ((i % total) + total) % total;
    parts.track.style.transform = 'translateX(-' + (lightboxState.idx * 100) + '%)';
    var item = lightboxState.items[lightboxState.idx] || {};
    if (parts.caption) parts.caption.textContent = item.caption || '';
    if (parts.counter) parts.counter.textContent = total > 1 ? (lightboxState.idx + 1) + ' / ' + total : '';
    Array.prototype.forEach.call(parts.dots ? parts.dots.children : [], function (dot, di) {
      var on = di === lightboxState.idx;
      dot.classList.toggle('active', on);
      if (on) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
    });
    syncLightboxVideo();
  }

  // Solo la diapositiva activa tiene iframe: al cambiar de diapositiva se
  // quita el vídeo anterior y se detiene la reproducción.
  function syncLightboxVideo() {
    if (!lightboxEl) return;
    Array.prototype.forEach.call(lightboxEl.querySelectorAll('[data-video-slide]'), function (holder) {
      var active = (parseInt(holder.getAttribute('data-video-slide'), 10) || 0) === lightboxState.idx;
      var media = holder.querySelector('iframe, video');
      if (active && !media) {
        var provider = holder.getAttribute('data-video-provider') || '';
        if (provider === 'file') {
          var vid = document.createElement('video');
          vid.src = holder.getAttribute('data-video-url') || '';
          vid.controls = true;
          vid.setAttribute('playsinline', '');
          vid.setAttribute('preload', 'metadata');
          holder.appendChild(vid);
        } else {
          var f = document.createElement('iframe');
          f.src = holder.getAttribute('data-video-url') || '';
          f.title = holder.getAttribute('data-video-title') || 'Vídeo';
          var allow = provider === 'tiktok'
            ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
            : 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
          f.setAttribute('allow', allow);
          f.setAttribute('allowfullscreen', '');
          f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          holder.appendChild(f);
        }
      } else if (!active && media) {
        holder.removeChild(media);
      }
    });
  }

  function renderLightbox() {
    var parts = lightboxParts();
    var items = lightboxState.items;
    if (!parts.track) return;
    parts.track.innerHTML = items.map(function (item, i) {
      if (item.type === 'video') {
        return '<figure class="post-lightbox-slide post-lightbox-slide--video"><div class="post-lightbox-video' + (item.vertical ? ' post-lightbox-video--vertical' : '') + '" data-video-slide="' + i + '" data-video-url="' + esc(item.url) + '" data-video-provider="' + esc(item.provider || '') + '" data-video-title="' + esc(item.title || '') + '"></div></figure>';
      }
      return '<figure class="post-lightbox-slide"><img src="' + esc(item.src) + '" alt="' + esc(item.alt) + '" width="1200" height="800" decoding="async"></figure>';
    }).join('');
    if (parts.dialog) parts.dialog.classList.toggle('is-single', items.length <= 1);
    if (parts.dots) {
      parts.dots.innerHTML = items.length > 1 ? items.map(function (item, i) {
        var label = item.type === 'video' ? ('Vídeo ' + (i + 1)) : ('Imagen ' + (i + 1));
        return '<button type="button" class="post-lightbox-dot" data-lightbox-dot="' + i + '" aria-label="Ver ' + label + '"></button>';
      }).join('') : '';
    }
    goLightbox(lightboxState.idx);
  }

  function bindLightbox(el) {
    if (!el || el.__postLightboxWired) return;
    el.__postLightboxWired = true;
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-lightbox-close]')) { e.preventDefault(); closeLightbox(); return; }
      if (t.closest('[data-lightbox-prev]')) { e.preventDefault(); goLightbox(lightboxState.idx - 1); return; }
      if (t.closest('[data-lightbox-next]')) { e.preventDefault(); goLightbox(lightboxState.idx + 1); return; }
      var dot = t.closest('[data-lightbox-dot]');
      if (dot) { e.preventDefault(); goLightbox(parseInt(dot.getAttribute('data-lightbox-dot'), 10) || 0); }
    });
    var track = el.querySelector('[data-lightbox-track]');
    var startX = null;
    if (track) {
      track.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
      track.addEventListener('touchend', function (e) {
        if (startX == null) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 40) goLightbox(lightboxState.idx + (dx < 0 ? 1 : -1));
        startX = null;
      }, { passive: true });
    }
  }

  function openLightbox(carousel, index, trigger) {
    if (!carousel) return;
    var slides = Array.prototype.slice.call(carousel.querySelectorAll('.post-slide'));
    var items = [];
    slides.forEach(function (slide) {
      var mediaType = slide.getAttribute('data-media-type');
      if (mediaType === 'link' || mediaType === 'more') return;
      if (mediaType === 'video') {
        items.push({
          type: 'video',
          url: slide.getAttribute('data-video-url') || '',
          provider: slide.getAttribute('data-video-provider') || '',
          title: slide.getAttribute('data-video-title') || 'Vídeo',
          caption: slide.getAttribute('data-video-caption') || slide.getAttribute('data-video-title') || '',
          vertical: slide.getAttribute('data-video-vertical') === '1'
        });
        return;
      }
      var img = slide.querySelector('img');
      if (!img) return;
      var cap = slide.querySelector('figcaption');
      items.push({
        type: 'image',
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        caption: cap ? String(cap.textContent || '').trim() : ''
      });
    });
    if (!items.length) return;
    var el = ensureLightbox();
    if (!el) return;
    bindLightbox(el);
    lightboxState.items = items;
    lightboxState.idx = Math.max(0, Math.min(parseInt(index, 10) || 0, items.length - 1));
    lightboxState.carousel = carousel;
    lightboxState.trigger = trigger || null;
    renderLightbox();
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('post-lightbox-open');
    var closeBtn = el.querySelector('[data-lightbox-close]');
    if (closeBtn) setTimeout(function () { try { closeBtn.focus(); } catch (e) {} }, 20);
  }

  function closeLightbox() {
    var el = lightboxEl;
    if (!el || !el.classList.contains('is-open')) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (document.body) document.body.classList.remove('post-lightbox-open');
    Array.prototype.forEach.call(el.querySelectorAll('[data-video-slide] iframe, [data-video-slide] video'), function (f) {
      if (f.parentNode) f.parentNode.removeChild(f);
    });
    var carousel = lightboxState.carousel;
    var trigger = lightboxState.trigger;
    if (carousel && typeof carousel.__postCarouselGo === 'function') carousel.__postCarouselGo(lightboxState.idx);
    lightboxState.carousel = null;
    lightboxState.trigger = null;
    if (trigger && typeof trigger.focus === 'function') { try { trigger.focus(); } catch (e) {} }
  }

  function trapLightboxFocus(e) {
    if (!lightboxEl) return;
    var focusables = Array.prototype.filter.call(
      lightboxEl.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) { return !el.disabled && el.offsetParent !== null; }
    );
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (!lightboxEl.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // Botón «+N · Ver galería»: muestra todas las piezas ocultas en el propio
  // mosaico y quita el botón. Después cada pieza se abre en el visor ampliado.
  function expandMosaic(btn) {
    var mosaic = btn && btn.closest ? btn.closest('.post-gallery-mosaic') : null;
    if (!mosaic) return;
    var extras = Array.prototype.slice.call(mosaic.querySelectorAll('.post-gallery-item--extra'));
    extras.forEach(function (el) { el.classList.remove('post-gallery-item--extra'); });
    var more = btn.closest('.post-gallery-more');
    if (more && more.parentNode) more.parentNode.removeChild(more);
    var total = mosaic.querySelectorAll('.post-gallery-item').length;
    var cls = mosaic.className.split(/\s+/).filter(function (c) {
      return !!c && !/^post-gallery-mosaic--n\d+$/.test(c) && c !== 'is-tail-1' && c !== 'is-tail-2' && c !== 'is-expanded' && c !== 'is-expanded-odd';
    });
    cls.push('post-gallery-mosaic--n' + total, 'is-expanded');
    if (total % 3 === 1) cls.push('is-tail-1');
    else if (total % 3 === 2) cls.push('is-tail-2');
    if (total % 2 === 1) cls.push('is-expanded-odd');
    mosaic.className = cls.join(' ');
    var first = extras[0] ? extras[0].querySelector('[data-lightbox-open], a') : null;
    if (first && typeof first.focus === 'function') { try { first.focus(); } catch (e) {} }
  }

  function bindLightboxEvents() {
    if (typeof document === 'undefined' || document.__postLightboxEvents) return;
    document.__postLightboxEvents = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var expander = t.closest('[data-gallery-expand]');
      if (expander) { e.preventDefault(); expandMosaic(expander); return; }
      var opener = t.closest('[data-lightbox-open]');
      if (opener) {
        var carousel = opener.closest('[data-post-carousel]');
        if (!carousel) return;
        // Tras deslizar el carrusel, algunos navegadores aún emiten el click:
        // no conviene abrir el modal en ese caso.
        if (carousel.__postCarouselSwipeAt && Date.now() - carousel.__postCarouselSwipeAt < 500) return;
        e.preventDefault();
        var index = parseInt(opener.getAttribute('data-lightbox-index'), 10);
        if (isNaN(index)) {
          var slide = opener.closest('.post-slide');
          var slides = Array.prototype.slice.call(carousel.querySelectorAll('.post-slide'));
          index = slide ? slides.indexOf(slide) : 0;
        }
        openLightbox(carousel, index, opener);
        return;
      }
      if (lightboxEl && (e.target === lightboxEl || (e.target.closest('.post-lightbox-viewport') && !e.target.closest('img')))) {
        closeLightbox();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (!lightboxEl || !lightboxEl.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goLightbox(lightboxState.idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goLightbox(lightboxState.idx + 1); }
      else if (e.key === 'Home') { e.preventDefault(); goLightbox(0); }
      else if (e.key === 'End') { e.preventDefault(); goLightbox(lightboxState.items.length - 1); }
      else if (e.key === 'Tab') { trapLightboxFocus(e); }
    });
  }

  // Recomendaciones: en móvil se comportan como el carrusel del inicio; en
  // escritorio siguen siendo una rejilla. El mismo markup sirve para los dos.
  function initRelatedCarousels(scope) {
    if (!scope || !scope.querySelectorAll) return;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-related-carousel]'), function (car) {
      if (car.__relatedInit) return;
      var track = car.querySelector('[data-related-track]');
      var slides = car.querySelectorAll('.post-related-slide');
      var prev = car.querySelector('[data-related-prev]');
      var next = car.querySelector('[data-related-next]');
      var dotsWrap = car.querySelector('[data-related-dots]');
      if (!track || !slides.length) return;
      car.__relatedInit = true;
      var index = 0;
      var timer = null;
      var mq = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(max-width: 719px)') : null;
      function isMobile() {
        if (mq) return mq.matches;
        return typeof window !== 'undefined' && window.innerWidth <= 719;
      }
      function maxIndex() { return Math.max(0, slides.length - 1); }
      function renderDots() {
        if (!dotsWrap) return;
        dotsWrap.innerHTML = '';
        if (slides.length <= 1) return;
        for (var i = 0; i < slides.length; i++) {
          (function (i) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'carousel-dot' + (i === index ? ' active' : '');
            b.setAttribute('aria-label', 'Ver recomendación ' + (i + 1));
            b.addEventListener('click', function () { go(i); start(); });
            dotsWrap.appendChild(b);
          })(i);
        }
      }
      function update() {
        if (!isMobile()) {
          track.style.transform = '';
          return;
        }
        if (index > maxIndex()) index = maxIndex();
        track.style.transform = 'translateX(-' + (index * 100) + '%)';
        if (dotsWrap) {
          Array.prototype.slice.call(dotsWrap.querySelectorAll('.carousel-dot')).forEach(function (d, i) {
            var on = i === index;
            d.classList.toggle('active', on);
            if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
          });
        }
      }
      function go(i) {
        index = Math.min(Math.max(0, i), maxIndex());
        update();
      }
      function step(dir) { go(index + dir); }
      function stop() {
        if (timer) { window.clearInterval(timer); timer = null; }
      }
      function start() {
        stop();
        if (!isMobile() || slides.length <= 1) return;
        if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        timer = window.setInterval(function () {
          go(index >= maxIndex() ? 0 : index + 1);
        }, 4500);
      }
      function onResize() {
        if (!isMobile()) stop();
        update();
        if (isMobile()) start();
      }
      if (prev) prev.addEventListener('click', function () { step(-1); start(); });
      if (next) next.addEventListener('click', function () { step(1); start(); });
      car.addEventListener('mouseenter', stop);
      car.addEventListener('mouseleave', start);
      car.addEventListener('focusin', stop);
      car.addEventListener('focusout', start);
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', onResize);
        if (mq) {
          if (mq.addEventListener) mq.addEventListener('change', onResize);
          else if (mq.addListener) mq.addListener(onResize);
        }
      }
      var startX = null;
      track.addEventListener('touchstart', function (e) {
        startX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
      }, { passive: true });
      track.addEventListener('touchend', function (e) {
        if (startX == null || !isMobile()) { startX = null; return; }
        var dx = (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : startX) - startX;
        if (Math.abs(dx) > 40) { step(dx < 0 ? 1 : -1); start(); }
        startX = null;
      }, { passive: true });
      track.addEventListener('touchcancel', function () { startX = null; }, { passive: true });
      renderDots();
      update();
      start();
    });
  }

  function initCarousels(root) {
    var scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || !scope.querySelectorAll) return;
    bindLightboxEvents();
    initRelatedCarousels(scope);
    Array.prototype.forEach.call(scope.querySelectorAll('[data-post-carousel]'), function (car) {
      if (car.__postCarouselGo) return;
      var track = car.querySelector('.post-carousel-track');
      var slides = car.querySelectorAll('.post-slide');
      var dots = car.querySelectorAll('.post-carousel-dot');
      var btns = car.querySelectorAll('.post-carousel-btn');
      if (!track || !slides.length) return;
      var idx = 0;
      function go(i) {
        idx = (i + slides.length) % slides.length;
        track.style.transform = 'translateX(-' + (idx * 100) + '%)';
        Array.prototype.forEach.call(dots, function (d, di) {
          var on = di === idx;
          d.classList.toggle('active', on);
          if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
      }
      car.__postCarouselGo = go;
      Array.prototype.forEach.call(btns, function (b) {
        b.addEventListener('click', function () { go(idx + parseInt(b.getAttribute('data-dir') || '1', 10)); });
      });
      Array.prototype.forEach.call(dots, function (d) {
        d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-index') || '0', 10)); });
      });
      var startX = null;
      track.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
      track.addEventListener('touchend', function (e) {
        if (startX == null) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 40) {
          car.__postCarouselSwipeAt = Date.now();
          go(idx + (dx < 0 ? 1 : -1));
        }
        startX = null;
      }, { passive: true });
    });
  }

  return {
    FALLBACK_IMAGE: FALLBACK_IMAGE,
    esc: esc,
    norm: norm,
    svgFor: svgFor,
    backTarget: backTarget,
    isFichaPost: isFichaPost,
    speciesKey: speciesKey,
    esPublicacionAnimal: esPublicacionAnimal,
    relacionadas: relacionadas,
    renderRelated: renderRelated,
    renderIcons: renderIcons,
    renderGallery: renderGallery,
    renderVideo: renderVideo,
    renderArticle: renderArticle,
    initCarousels: initCarousels,
    initShare: initShare
  };
});
