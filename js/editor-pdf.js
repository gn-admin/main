/*
 * Editor de PDF para el alta de voluntariado.
 *
 * Se abre en un modal a pantalla completa con el documento de la fase ya
 * cargado (curso o compromiso). Permite añadir texto, imágenes, firma y
 * marcas, y después descargar el PDF o enviarlo directamente al alta.
 *
 * pdf.js y pdf-lib se cargan bajo demanda desde cdnjs para no penalizar la
 * carga inicial de la página.
 */
(function () {
  'use strict';

  var PDFJS_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDFLIB_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
  var PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var MAX_BYTES = 5 * 1024 * 1024;

  var $ = function (id) { return document.getElementById('pdfEd' + id); };

  var root = null;
  var pdfBytes = null;
  var fileName = 'documento.pdf';
  var S = 1.4;
  var fitS = 1.4;
  var pages = [];
  var items = [];
  var tool = null;
  var pendingImg = null;
  var selected = null;
  var checks = new Map();
  var hist = [];
  var redoS = [];
  var styled = null;
  var markColor = '#000000';
  var markPt = 14;
  var clipboard = null;
  var clipboardN = 0;
  var opts = null;
  var libsPromise = null;
  var lastFocus = null;
  var renderSeq = 0;
  var editorListo = false;

  function status(msg) { var el = $('Status'); if (el) el.textContent = msg; }

  function cargarScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('No se pudo cargar el editor. Comprueba tu conexión.')); };
      document.head.appendChild(s);
    });
  }

  function cargarLibrerias() {
    if (window.pdfjsLib && window.PDFLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return Promise.resolve();
    }
    if (libsPromise) return libsPromise;
    libsPromise = cargarScript(PDFJS_SRC).then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return cargarScript(PDFLIB_SRC);
    }).then(function () {
      if (!window.pdfjsLib || !window.PDFLib) throw new Error('No se pudo iniciar el editor.');
    }).catch(function (err) {
      libsPromise = null;
      throw err;
    });
    return libsPromise;
  }

  function setInert(on) {
    var zonas = [document.querySelector('.site-header'), document.getElementById('contenido'), document.querySelector('.site-footer')];
    zonas.forEach(function (el) { if (el && 'inert' in el) el.inert = !!on; });
  }

  function abrir(options) {
    opts = options || {};
    root = $('');
    if (!root) return;
    lastFocus = document.activeElement;
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('pdfed-open');
    setInert(true);
    if ($('Title')) $('Title').textContent = opts.title || 'Editar documento';
    $('Send').hidden = !opts.onSubmit;
    $('Send').disabled = true;
    $('Download').disabled = true;
    $('Fname').textContent = '';
    $('Empty').hidden = false;
    $('Empty').textContent = 'Cargando documento…';
    $('Main').querySelectorAll('.pdfed-page').forEach(function (el) { el.remove(); });
    pages = [];
    items = [];
    checks = new Map();
    hist = [];
    redoS = [];
    selected = null;
    tool = null;
    pendingImg = null;
    pdfBytes = null;
    editorListo = false;
    renderSeq++;
    select(null);
    actualizarUndoRedo();
    setTool(null);
    if ($('Close')) $('Close').focus();
    status('Cargando documento…');

    if (!opts.url && !opts.loader && !opts.data) {
      $('Empty').textContent = 'No hay ningún documento disponible para editar.';
      status('Documento no disponible.');
      return;
    }

    var fuente;
    if (opts.loader) {
      fuente = Promise.resolve().then(function () { return opts.loader(); });
    } else if (opts.data) {
      fuente = Promise.resolve(opts.data);
    } else {
      fuente = descargarPdf(opts.url);
    }

    cargarLibrerias().then(function () {
      return fuente;
    }).then(function (bytes) {
      return cargarPdf(normalizarPdf(bytes), opts.filename || 'documento.pdf');
    }).catch(function (err) {
      mostrarErrorCarga(err);
    });
  }

  function cerrar() {
    if (!root) return;
    editorListo = false;
    renderSeq++;
    root.classList.remove('is-open');
    root.hidden = true;
    document.body.classList.remove('pdfed-open');
    setInert(false);
    var sign = $('SignModal');
    if (sign) sign.classList.remove('show');
    var confirm = $('ConfirmModal');
    if (confirm) confirm.classList.remove('show');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function normalizarPdf(data) {
    if (!data) throw new Error('No se pudo cargar el documento.');
    var bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    var cabecera = new TextDecoder('utf-8').decode(bytes.slice(0, 5));
    if (cabecera !== '%PDF-') throw new Error('El documento recibido no es un PDF.');
    if (bytes.byteLength > MAX_BYTES) throw new Error('El documento supera los 5 MB.');
    return bytes;
  }

  function descargarPdf(url) {
    return fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('No se pudo descargar el documento (' + res.status + ').');
      return res.arrayBuffer();
    }).then(normalizarPdf);
  }

  function mostrarErrorCarga(err) {
    editorListo = false;
    $('Download').disabled = true;
    $('Send').disabled = true;
    var empty = $('Empty');
    empty.hidden = false;
    empty.textContent = (err && err.message ? err.message + ' ' : '') + 'Puedes cerrar el editor e intentarlo de nuevo. ';
    if (opts && opts.downloadUrl) {
      var a = document.createElement('a');
      a.href = opts.downloadUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Descargar el documento';
      empty.appendChild(a);
    }
    status('No se pudo cargar el documento. Cierra el editor e inténtalo de nuevo.');
  }

  function cargarPdf(bytes, name) {
    pdfBytes = bytes;
    fileName = String(name || 'documento.pdf').replace(/[\\/:*?"<>|]+/g, '-');
    $('Fname').textContent = fileName;
    $('Empty').hidden = true;
    $('Download').disabled = true;
    $('Send').disabled = true;
    editorListo = false;
    status('Preparando el documento…');
    var seq = renderSeq + 1;
    return render().then(function () {
      if (seq !== renderSeq) return;
      editorListo = true;
      $('Download').disabled = false;
      if (opts && typeof opts.onSubmit === 'function') $('Send').disabled = false;
    }).catch(function (err) {
      if (seq !== renderSeq) return;
      editorListo = false;
      $('Download').disabled = true;
      $('Send').disabled = true;
      mostrarErrorCarga(err);
    });
  }

  function setTool(t) {
    tool = t;
    $('Text').classList.toggle('pdfed-on', t === 'text');
    $('Img').classList.toggle('pdfed-on', t === 'image');
    $('Tick').classList.toggle('pdfed-on', t === 'tick');
    $('Cross').classList.toggle('pdfed-on', t === 'cross');
    pages.forEach(function (p) { p.layer.classList.toggle('pdfed-armed', !!t); });
    if (t === 'text') status('Haz clic en la página donde quieras escribir.');
    else if (t === 'image') status('Haz clic en la página donde quieras colocar la imagen.');
    else if (t === 'tick' || t === 'cross') status('Haz clic en cada casilla para marcarla. Ajusta el tamaño de la primera con la esquina y las siguientes lo mantienen. Esc para terminar.');
    else status('Arrastra los elementos para moverlos. Selecciona uno para ajustarlo. Flechas del teclado = ajuste fino.');
  }

  $('Text').onclick = function () { setTool(tool === 'text' ? null : 'text'); };
  $('Img').onclick = function () { $('ImgInput').click(); };

  async function render() {
    var seq = ++renderSeq;
    var doc = await window.pdfjsLib.getDocument({ data: pdfBytes.slice(0) }).promise;
    if (seq !== renderSeq) return;
    var main = $('Main');
    main.querySelectorAll('.pdfed-page').forEach(function (el) { el.remove(); });
    pages = [];
    items = [];
    checks = new Map();
    hist = [];
    redoS = [];
    actualizarUndoRedo();
    select(null);
    $('Empty').hidden = true;

    var first = await doc.getPage(1);
    var est = getComputedStyle(main);
    var pad = (parseFloat(est.paddingLeft) || 0) + (parseFloat(est.paddingRight) || 0);
    S = Math.min(1.6, (main.clientWidth - pad - 18) / first.getViewport({ scale: 1 }).width);
    fitS = S;
    zoomLabel();

    for (var i = 1; i <= doc.numPages; i++) {
      if (seq !== renderSeq) return;
      var pg = i === 1 ? first : await doc.getPage(i);
      var vp = pg.getViewport({ scale: S });
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var div = document.createElement('div');
      div.className = 'pdfed-page';
      div.style.width = vp.width + 'px';
      div.style.height = vp.height + 'px';
      var cv = document.createElement('canvas');
      cv.width = vp.width * dpr;
      cv.height = vp.height * dpr;
      cv.style.width = vp.width + 'px';
      cv.style.height = vp.height + 'px';
      var layer = document.createElement('div');
      layer.className = 'pdfed-layer';
      div.append(cv, layer);
      main.append(div);
      var idx = i - 1;
      pages.push({ div: div, layer: layer, cv: cv, pg: pg, task: null, w: vp.width, h: vp.height });
      layer.addEventListener('pointerdown', (function (pi) {
        return function (e) { alPulsarPagina(pi, e); };
      })(idx));
      await paintPage(idx);
      status('Renderizando página ' + i + ' de ' + doc.numPages + '…');
    }
    status('Listo. ' + doc.numPages + ' página(s). Añade texto, firma o marcas y descarga o envía el documento.');
    await detectChecks();
  }

  function alPulsarPagina(idx, ev) {
    var p = pages[idx];
    if (ev.target !== p.layer) return;
    var r = p.layer.getBoundingClientRect();
    var x = ev.clientX - r.left;
    var y = ev.clientY - r.top;
    if (tool === 'text') { addText(idx, x, y); setTool(null); }
    else if (tool === 'image' && pendingImg) { addImage(idx, x, y); setTool(null); }
    else if (tool === 'tick' || tool === 'cross') {
      var w = markPt * S;
      addMark(idx, x - w / 2, y - w / 2, tool, markColor, w);
    } else select(null);
  }

  function select(it) {
    if (selected) selected.el.classList.remove('pdfed-selected');
    selected = it;
    $('Sel').classList.toggle('show', !!it);
    if (it) {
      it.el.classList.add('pdfed-selected');
      $('TextProps').style.display = it.type !== 'image' ? 'flex' : 'none';
      $('FsLbl').style.display = it.type === 'text' ? '' : 'none';
      if (it.type !== 'image') {
        if (it.type === 'text') $('Fs').value = it.size;
        $('Fc').value = it.color;
      }
    }
  }

  function drag(handle, it, mode) {
    handle.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      select(it);
      handle.setPointerCapture(ev.pointerId);
      var sx = ev.clientX, sy = ev.clientY;
      var ox = it.x, oy = it.y, ow = it.w, oh = it.h;
      var g0 = geo(it);
      var mv = function (m) {
        var dx = m.clientX - sx, dy = m.clientY - sy;
        if (mode === 'move') { it.x = ox + dx; it.y = oy + dy; }
        else {
          it.w = Math.max(it.type === 'mark' ? 6 : 20, ow + dx);
          it.h = it.w * oh / ow;
          if (it.type === 'mark') markPt = it.w / S;
        }
        place(it);
      };
      var up = function () {
        handle.removeEventListener('pointermove', mv);
        handle.removeEventListener('pointerup', up);
        var g1 = geo(it);
        if (JSON.stringify(g0) !== JSON.stringify(g1)) {
          push({ undo: function () { setGeo(it, g0); }, redo: function () { setGeo(it, g1); } });
        }
      };
      handle.addEventListener('pointermove', mv);
      handle.addEventListener('pointerup', up);
    });
  }

  function place(it) {
    var s = it.el.style;
    s.left = it.x + 'px';
    s.top = it.y + 'px';
    if (it.type !== 'text') { s.width = it.w + 'px'; s.height = it.h + 'px'; }
  }

  function addText(pi, x, y, init) {
    var it = { type: 'text', page: pi, x: x, y: y, size: init ? init.size : 16, color: init ? init.color : '#000000', text: init ? init.text : '' };
    var el = document.createElement('div');
    el.className = 'pdfed-item pdfed-txt';
    var grip = document.createElement('span');
    grip.className = 'pdfed-grip';
    grip.textContent = '✥';
    var t = document.createElement('div');
    t.className = 'pdfed-t';
    t.contentEditable = 'true';
    t.spellcheck = false;
    el.append(grip, t);
    it.el = el;
    it.t = t;
    styleText(it);
    place(it);
    if (init) t.innerText = init.text;
    pages[pi].layer.append(el);
    items.push(it);
    t.addEventListener('focus', function () { select(it); it._t0 = it.text; });
    t.addEventListener('blur', function () {
      var a = it._t0, b = it.text;
      if (a !== undefined && a !== b) push({ undo: function () { setText(it, a); }, redo: function () { setText(it, b); } });
      it._t0 = b;
    });
    t.addEventListener('input', function () { it.text = t.innerText.replace(/\n$/, ''); });
    drag(grip, it, 'move');
    select(it);
    push({ undo: function () { removeItem(it); }, redo: function () { restoreItem(it); } });
    if (!init) t.focus();
  }

  function styleText(it) {
    if (it.type === 'mark') { it.el.style.color = it.color; return; }
    it.t.style.fontSize = it.size * S + 'px';
    it.t.style.color = it.color;
  }

  $('Fs').oninput = function (e) {
    if (selected && selected.type === 'text') {
      styleHist(selected);
      selected.size = Math.max(6, +e.target.value || 16);
      styleText(selected);
    }
  };
  $('Fc').oninput = function (e) {
    if (selected && selected.type !== 'image') {
      styleHist(selected);
      selected.color = e.target.value;
      if (selected.type === 'mark') markColor = e.target.value;
      styleText(selected);
    }
  };

  $('ImgInput').onchange = async function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var url = URL.createObjectURL(f);
    var im = new Image();
    im.src = url;
    try { await im.decode(); }
    catch (err) { status('No se pudo leer la imagen.'); return; }
    var bytes, kind;
    if (f.type === 'image/png' || f.type === 'image/jpeg') {
      bytes = new Uint8Array(await f.arrayBuffer());
      kind = f.type === 'image/png' ? 'png' : 'jpg';
    } else {
      var c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      c.getContext('2d').drawImage(im, 0, 0);
      var blob = await new Promise(function (r) { c.toBlob(r, 'image/png'); });
      bytes = new Uint8Array(await blob.arrayBuffer());
      kind = 'png';
    }
    pendingImg = { url: url, bytes: bytes, kind: kind, ratio: im.naturalHeight / im.naturalWidth };
    e.target.value = '';
    setTool('image');
  };

  function addImage(pi, x, y, wInit) {
    var w = wInit || Math.min(200, pages[pi].w * 0.5);
    var it = { type: 'image', page: pi, x: x, y: y, w: w, h: w * pendingImg.ratio, bytes: pendingImg.bytes, kind: pendingImg.kind };
    var el = document.createElement('div');
    el.className = 'pdfed-item pdfed-img';
    var im = document.createElement('img');
    im.src = pendingImg.url;
    var rz = document.createElement('span');
    rz.className = 'pdfed-rz';
    el.append(im, rz);
    it.el = el;
    place(it);
    pages[pi].layer.append(el);
    items.push(it);
    drag(el, it, 'move');
    drag(rz, it, 'resize');
    select(it);
    pendingImg = null;
    push({ undo: function () { removeItem(it); }, redo: function () { restoreItem(it); } });
  }

  function actualizarUndoRedo() {
    $('Undo').disabled = !hist.length;
    $('Redo').disabled = !redoS.length;
  }
  function push(a) { hist.push(a); redoS = []; actualizarUndoRedo(); }
  function undo() { var a = hist.pop(); if (!a) return; a.undo(); redoS.push(a); actualizarUndoRedo(); }
  function redo() { var a = redoS.pop(); if (!a) return; a.redo(); hist.push(a); actualizarUndoRedo(); }
  $('Undo').onclick = undo;
  $('Redo').onclick = redo;

  document.addEventListener('keydown', function (e) {
    if (!root || root.hidden) return;
    var ae = document.activeElement;
    if ((ae && (ae.isContentEditable || ae.tagName === 'INPUT')) || !(e.ctrlKey || e.metaKey)) return;
    var k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    else if (k === 'c' && selected) copyItem();
    else if (k === 'v' && clipboard) { e.preventDefault(); pasteItem(visiblePage(), false); }
    else if (k === 'd' && selected) { e.preventDefault(); duplicate(); }
  });

  function geo(it) { return { x: it.x / S, y: it.y / S, w: (it.w || 0) / S, h: (it.h || 0) / S }; }
  function setGeo(it, g) {
    it.x = g.x * S;
    it.y = g.y * S;
    if (it.type !== 'text') { it.w = g.w * S; it.h = g.h * S; }
    place(it);
  }
  function removeItem(it) { it.el.remove(); items = items.filter(function (i) { return i !== it; }); if (selected === it) select(null); }
  function restoreItem(it) { pages[it.page].layer.append(it.el); items.push(it); select(it); }
  function setText(it, s) { it.text = s; it.t.innerText = s; }
  function setStyle(it, s) {
    it.size = s.size;
    it.color = s.color;
    styleText(it);
    if (selected === it) { $('Fs').value = it.size; $('Fc').value = it.color; }
  }
  function styleHist(it) { if (!it._st) it._st = { size: it.size, color: it.color }; styled = it; }
  ['Fs', 'Fc'].forEach(function (id) {
    $(id).onchange = function () {
      var it = styled;
      if (!it || !it._st) return;
      var a = it._st, b = { size: it.size, color: it.color };
      it._st = null;
      if (a.size !== b.size || a.color !== b.color) push({ undo: function () { setStyle(it, a); }, redo: function () { setStyle(it, b); } });
    };
  });

  var MK = { tick: '<path d="M4 12.5 9.5 18 20 6"/>', cross: '<path d="M5 5 19 19M19 5 5 19"/>' };
  function addMark(pi, x, y, kind, color, w) {
    w = w || markPt * S;
    var it = { type: 'mark', kind: kind, page: pi, x: x, y: y, w: w, h: w, color: color || markColor };
    var el = document.createElement('div');
    el.className = 'pdfed-item pdfed-img pdfed-mark';
    el.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="display:block;pointer-events:none">' + MK[kind] + '</svg><span class="pdfed-rz"></span>';
    it.el = el;
    styleText(it);
    place(it);
    pages[pi].layer.append(el);
    items.push(it);
    drag(el, it, 'move');
    drag(el.querySelector('.pdfed-rz'), it, 'resize');
    select(it);
    push({ undo: function () { removeItem(it); }, redo: function () { restoreItem(it); } });
  }
  function drawMark(pg, it, ph, k) {
    var W = it.w * k, X = it.x * k, Y = ph - it.y * k;
    var c = hex(it.color), th = 2.6 / 24 * W;
    var P = function (a, b) { return { x: X + a / 24 * W, y: Y - b / 24 * W }; };
    var segs = it.kind === 'tick'
      ? [[4, 12.5, 9.5, 18], [9.5, 18, 20, 6]]
      : [[5, 5, 19, 19], [19, 5, 5, 19]];
    segs.forEach(function (g) {
      pg.drawLine({ start: P(g[0], g[1]), end: P(g[2], g[3]), thickness: th, color: c, lineCap: PDFLib.LineCapStyle.Round });
    });
  }
  $('Tick').onclick = function () { setTool(tool === 'tick' ? null : 'tick'); };
  $('Cross').onclick = function () { setTool(tool === 'cross' ? null : 'cross'); };

  document.addEventListener('keydown', function (e) {
    if (!root || root.hidden) return;
    var ae = document.activeElement;
    if (!selected || (ae && (ae.isContentEditable || ae.tagName === 'INPUT'))) return;
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    var st = e.shiftKey ? 5 : 1;
    var it = selected, g0 = geo(it);
    it.x += d[0] * st;
    it.y += d[1] * st;
    place(it);
    var g1 = geo(it);
    push({ undo: function () { setGeo(it, g0); }, redo: function () { setGeo(it, g1); } });
  });

  function copyItem() {
    var s = selected;
    if (!s) return;
    clipboard = {
      type: s.type, page: s.page, x: s.x / S, y: s.y / S, w: (s.w || 0) / S,
      text: s.text, size: s.size, color: s.color, bytes: s.bytes, kind: s.kind,
      ratio: s.type === 'image' ? s.h / s.w : 0,
      url: s.type === 'image' ? s.el.querySelector('img').src : null
    };
    clipboardN = 0;
    status('Elemento copiado. Pega con Ctrl+V en cualquier página.');
  }
  function visiblePage() {
    var best = 0, bv = -1e9;
    pages.forEach(function (p, i) {
      var r = p.div.getBoundingClientRect();
      var v = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (v > bv) { bv = v; best = i; }
    });
    return best;
  }
  function pasteItem(pg, samePos) {
    if (!clipboard || !pages[pg]) return;
    var o = (pg === clipboard.page) ? 14 * (++clipboardN) : 0;
    var x = Math.min(clipboard.x * S + o, pages[pg].w - 30);
    var y = Math.min(clipboard.y * S + o, pages[pg].h - 20);
    if (clipboard.type === 'text') addText(pg, x, y, { text: clipboard.text, size: clipboard.size, color: clipboard.color });
    else if (clipboard.type === 'mark') addMark(pg, x, y, clipboard.kind, clipboard.color, clipboard.w * S);
    else {
      pendingImg = { url: clipboard.url, bytes: clipboard.bytes, kind: clipboard.kind, ratio: clipboard.ratio };
      addImage(pg, x, y, clipboard.w * S);
    }
    status('Elemento pegado.');
  }
  function duplicate() { copyItem(); if (clipboard) pasteItem(clipboard.page, true); }
  $('Dup').onclick = duplicate;

  var ZST = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
  function zoomLabel() { $('ZoomLbl').textContent = Math.round(S / fitS * 100) + '%'; }
  function sizePage(i) {
    var p = pages[i];
    var v = p.pg.getViewport({ scale: S });
    p.w = v.width;
    p.h = v.height;
    [p.div, p.cv].forEach(function (el) { el.style.width = v.width + 'px'; el.style.height = v.height + 'px'; });
  }
  async function paintPage(i) {
    var p = pages[i];
    sizePage(i);
    var vp = p.pg.getViewport({ scale: S });
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    dpr = Math.min(dpr, Math.sqrt(16e6 / (vp.width * vp.height)));
    var nc = document.createElement('canvas');
    nc.width = Math.floor(vp.width * dpr);
    nc.height = Math.floor(vp.height * dpr);
    nc.style.cssText = 'display:block;width:' + vp.width + 'px;height:' + vp.height + 'px';
    if (p.task) { try { p.task.cancel(); } catch (err) {} }
    var task = p.task = p.pg.render({ canvasContext: nc.getContext('2d'), viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] });
    try { await task.promise; } catch (err) { return; }
    if (p.task !== task) return;
    p.cv.replaceWith(nc);
    p.cv = nc;
  }
  function layoutChk(el) {
    var r = el._r;
    Object.assign(el.style, {
      left: r.l * S + 'px', top: r.t * S + 'px', width: r.w * S + 'px', height: r.h * S + 'px',
      fontSize: Math.max(8, r.h * S * 0.9) + 'px'
    });
  }
  async function setZoom(ns) {
    ns = Math.max(fitS * 0.4, Math.min(fitS * 4, ns));
    if (Math.abs(ns - S) < 1e-6) return;
    var f = ns / S;
    var sy = window.scrollY, sx = $('Main').scrollLeft;
    S = ns;
    items.forEach(function (it) {
      it.x *= f; it.y *= f;
      if (it.type !== 'text') { it.w *= f; it.h *= f; }
      else styleText(it);
      place(it);
    });
    checks.forEach(function (en) { en.els.forEach(layoutChk); });
    pages.forEach(function (_, i) { sizePage(i); });
    zoomLabel();
    window.scrollTo(0, sy * f);
    $('Main').scrollLeft = sx * f;
    for (var i = 0; i < pages.length; i++) await paintPage(i);
  }
  $('ZoomIn').onclick = function () {
    var c = S / fitS;
    var n = ZST.find(function (z) { return z > c + 0.01; });
    if (n) setZoom(n * fitS);
  };
  $('ZoomOut').onclick = function () {
    var c = S / fitS;
    var n = ZST.slice().reverse().find(function (z) { return z < c - 0.01; });
    if (n) setZoom(n * fitS);
  };
  $('ZoomFit').onclick = function () { setZoom(fitS); };

  function paintCheck(en) { en.els.forEach(function (el) { el.textContent = en.checked ? '✓' : ''; }); }
  async function detectChecks() {
    var n = 0;
    try {
      var doc = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      var form = doc.getForm();
      var pgs = doc.getPages();
      form.getFields().forEach(function (f) {
        if (!(f instanceof PDFLib.PDFCheckBox)) return;
        var inicial = f.isChecked();
        var entry = { checked: inicial, inicial: inicial, els: [] };
        f.acroField.getWidgets().forEach(function (w) {
          var r = w.getRectangle();
          var pi = -1;
          var pr = w.P();
          if (pr) pi = pgs.findIndex(function (p) { return p.ref.toString() === pr.toString(); });
          if (pi < 0) {
            var wr = doc.context.getObjectRef(w.dict);
            pi = pgs.findIndex(function (p) {
              var a = p.node.Annots();
              return a && wr && a.asArray().some(function (x) { return x.toString() === wr.toString(); });
            });
          }
          if (pi < 0) return;
          var ph = pgs[pi].getSize().height;
          var el = document.createElement('div');
          el.className = 'pdfed-chk';
          el._r = { l: r.x, t: ph - r.y - r.height, w: r.width, h: r.height };
          layoutChk(el);
          el.onclick = function () {
            var tg = function () { entry.checked = !entry.checked; paintCheck(entry); };
            tg();
            push({ undo: tg, redo: tg });
          };
          pages[pi].layer.append(el);
          entry.els.push(el);
          n++;
        });
        if (entry.els.length) { checks.set(f.getName(), entry); paintCheck(entry); }
      });
    } catch (err) {}
    status(n
      ? 'Listo. Se han detectado ' + n + ' casilla(s) marcables (con borde discontinuo): haz clic para marcarlas o desmarcarlas.'
      : 'Listo. No se han detectado casillas de formulario. Si el PDF tiene cuadrados dibujados, marca con un texto «X».');
  }

  var pad = $('Pad');
  var pctx = pad.getContext('2d');
  var drawing = false, bb = null, last = null;
  function padReset() { pctx.clearRect(0, 0, pad.width, pad.height); bb = null; }
  function padPt(e) {
    var r = pad.getBoundingClientRect();
    return { x: (e.clientX - r.left) * pad.width / r.width, y: (e.clientY - r.top) * pad.height / r.height };
  }
  function grow(p) {
    bb = bb
      ? { x0: Math.min(bb.x0, p.x), y0: Math.min(bb.y0, p.y), x1: Math.max(bb.x1, p.x), y1: Math.max(bb.y1, p.y) }
      : { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
  }
  pad.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    drawing = true;
    last = padPt(e);
    grow(last);
    pctx.fillStyle = $('Pc').value;
    pctx.beginPath();
    pctx.arc(last.x, last.y, +$('Pw').value / 2, 0, 7);
    pctx.fill();
  });
  pad.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = padPt(e);
    pctx.strokeStyle = $('Pc').value;
    pctx.lineWidth = +$('Pw').value;
    pctx.lineCap = pctx.lineJoin = 'round';
    pctx.beginPath();
    pctx.moveTo(last.x, last.y);
    pctx.lineTo(p.x, p.y);
    pctx.stroke();
    last = p;
    grow(p);
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { pad.addEventListener(ev, function () { drawing = false; }); });
  $('Sign').onclick = function () { padReset(); $('SignModal').classList.add('show'); };
  $('PClear').onclick = padReset;
  $('PCancel').onclick = function () { $('SignModal').classList.remove('show'); };
  $('POk').onclick = async function () {
    if (!bb) { status('Dibuja primero tu firma.'); return; }
    var m = 8;
    var x = Math.max(0, bb.x0 - m), y = Math.max(0, bb.y0 - m);
    var w = Math.min(pad.width, bb.x1 + m) - x, h = Math.min(pad.height, bb.y1 + m) - y;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(pad, x, y, w, h, 0, 0, w, h);
    var blob = await new Promise(function (r) { c.toBlob(r, 'image/png'); });
    pendingImg = { url: URL.createObjectURL(blob), bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'png', ratio: h / w };
    $('SignModal').classList.remove('show');
    setTool('image');
    status('Haz clic en la página donde quieras colocar la firma.');
  };

  function del() {
    if (!selected) return;
    var it = selected;
    removeItem(it);
    push({ undo: function () { restoreItem(it); }, redo: function () { removeItem(it); } });
  }
  $('Del').onclick = del;
  document.addEventListener('keydown', function (e) {
    if (!root || root.hidden) return;
    if (e.key === 'Delete' && selected && !(document.activeElement && document.activeElement.isContentEditable)) del();
    if (e.key === 'Escape') {
      var confirm = $('ConfirmModal');
      if (confirm && confirm.classList.contains('show')) { cerrarConfirm(); return; }
      var sign = $('SignModal');
      if (sign && sign.classList.contains('show')) { sign.classList.remove('show'); return; }
      if (selected || tool) { setTool(null); select(null); return; }
      cerrar();
    }
  });

  function hex(h) {
    var n = parseInt(h.slice(1), 16);
    return PDFLib.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
  }

  async function generarPdf() {
    if (!pdfBytes) throw new Error('Abre un documento antes de guardarlo.');
    var doc = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    if (checks.size) {
      var form0 = doc.getForm();
      checks.forEach(function (en, name) {
        try { var cb = form0.getCheckBox(name); en.checked ? cb.check() : cb.uncheck(); } catch (err) {}
      });
    }
    var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var set = new Set(font.getCharacterSet());
    var pgs = doc.getPages();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var pg = pgs[it.page];
      var size = pg.getSize();
      var k = size.width / pages[it.page].w;
      if (it.type === 'mark') { drawMark(pg, it, size.height, k); continue; }
      if (it.type === 'text') {
        var lines = (it.text || '').split('\n');
        lines.forEach(function (ln, li) {
          var clean = Array.from(ln).map(function (c) { return set.has(c.codePointAt(0)) ? c : '?'; }).join('');
          if (!clean.trim()) return;
          var base = it.y * k + it.size * 1.03 + li * it.size * 1.2;
          pg.drawText(clean, { x: it.x * k, y: size.height - base, size: it.size, font: font, color: hex(it.color) });
        });
      } else {
        var img = it.kind === 'png' ? await doc.embedPng(it.bytes) : await doc.embedJpg(it.bytes);
        pg.drawImage(img, { x: it.x * k, y: size.height - (it.y + it.h) * k, width: it.w * k, height: it.h * k });
      }
    }
    try { return await doc.save({ useObjectStreams: false }); }
    catch (err) { return await doc.save({ useObjectStreams: false, updateFieldAppearances: false }); }
  }

  function descargarBytes(bytes, name) {
    var blob = new Blob([bytes], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  $('Download').onclick = async function () {
    if (!editorListo || !pdfBytes) {
      status('Espera a que termine de cargar el documento.');
      return;
    }
    var btn = $('Download');
    btn.disabled = true;
    status('Generando PDF…');
    try {
      var out = await generarPdf();
      descargarBytes(out, fileName);
      status('PDF descargado.');
    } catch (err) {
      status('Error al guardar: ' + (err.message || err));
    }
    btn.disabled = false;
  };

  function tieneElementos() {
    var hayItem = items.some(function (it) {
      return it.type !== 'text' || String(it.text || '').trim().length > 0;
    });
    var hayCasilla = Array.from(checks.values()).some(function (en) {
      return en.checked !== en.inicial;
    });
    return hayItem || hayCasilla;
  }

  function cerrarConfirm() {
    var modal = $('ConfirmModal');
    if (modal) modal.classList.remove('show');
  }

  function abrirConfirm() {
    var modal = $('ConfirmModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pdfEdConfirmModal';
      modal.className = 'pdfed-modal';
      modal.innerHTML =
        '<div class="pdfed-box" role="dialog" aria-modal="true" aria-labelledby="pdfEdConfirmTitle">' +
          '<h3 id="pdfEdConfirmTitle"></h3>' +
          '<p id="pdfEdConfirmText" class="pdfed-modal-note"></p>' +
          '<div class="pdfed-sign-row">' +
            '<span class="pdfed-spacer"></span>' +
            '<button id="pdfEdConfirmCancel" class="btn btn-secondary pdfed-btn" type="button">Seguir editando</button>' +
            '<button id="pdfEdConfirmSend" class="btn btn-primary pdfed-btn" type="button">Enviar documento</button>' +
          '</div>' +
        '</div>';
      root.appendChild(modal);
      $('ConfirmCancel').onclick = cerrarConfirm;
      $('ConfirmSend').onclick = function () { cerrarConfirm(); enviarDocumento(); };
      modal.addEventListener('click', function (e) {
        if (e.target === modal) cerrarConfirm();
      });
    }
    var hay = tieneElementos();
    $('ConfirmTitle').textContent = hay ? '¿Enviar el documento?' : 'No has añadido nada';
    $('ConfirmText').textContent = hay
      ? 'El documento tiene cambios. ¿Quieres enviarlo ahora o prefieres seguir editando?'
      : 'Todavía no has añadido ningún texto ni firma al documento. Añade al menos un elemento antes de enviarlo.';
    $('ConfirmSend').hidden = !hay;
    modal.classList.add('show');
    ($('ConfirmSend').hidden ? $('ConfirmCancel') : $('ConfirmSend')).focus();
  }

  async function enviarDocumento() {
    var btn = $('Send');
    btn.disabled = true;
    $('Download').disabled = true;
    status('Generando PDF…');
    try {
      var out = await generarPdf();
      var file = new File([out], fileName, { type: 'application/pdf' });
      status('Enviando documento…');
      await opts.onSubmit(file);
      status('Documento enviado.');
      cerrar();
    } catch (err) {
      status('No se pudo enviar: ' + (err && err.message ? err.message : 'inténtalo de nuevo.'));
      btn.disabled = false;
      $('Download').disabled = false;
    }
  }

  $('Send').onclick = function () {
    if (!opts || typeof opts.onSubmit !== 'function') return;
    if (!editorListo || !pdfBytes) {
      status('Espera a que termine de cargar el documento.');
      return;
    }
    abrirConfirm();
  };

  $('Close').onclick = cerrar;
  $('SignModal').addEventListener('click', function (e) {
    if (e.target === $('SignModal')) $('SignModal').classList.remove('show');
  });

  window.NebakPdfEditor = { open: abrir, close: cerrar };
})();
