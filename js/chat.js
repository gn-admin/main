/* Chat asistente de Nebak. Se carga bajo demanda desde js/main.js. */
(function () {
  'use strict';
  var core = window.NebakCore;
  if (!core) return;
  var $ = core.$;
  var $$ = core.$$;
  var raizRelativa = core.raizRelativa;
  var fichaUrl = core.fichaUrl;
  var datosAnimalTexto = core.datosAnimalTexto;
  var submitFormPayload = core.submitFormPayload;
  var formErrorMessage = core.formErrorMessage;
  var showFormStatus = core.showFormStatus;
  var validarCampo = core.validarCampo;
  var validarFormulario = core.validarFormulario;
  var prepararValidacionFormulario = core.prepararValidacionFormulario;

  // Chat assistant with inline forms and animal search
  (function initChat() {
    var toggle = $('#chatToggle');
    var panel = $('#chatPanel');
    var close = $('#chatClose');
    var body = $('#chatBody');
    if (!toggle || !panel || !body) return;

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    var headTitle = panel.querySelector('.chat-head h3');
    if (headTitle) {
      if (!headTitle.id) headTitle.id = 'chatTitle';
      panel.setAttribute('aria-labelledby', headTitle.id);
    }
    toggle.setAttribute('aria-haspopup', 'dialog');
    var statusEl = panel.querySelector('.chat-status');
    var resetBtn = $('#chatReset');

    function setStatus(text) { if (statusEl) statusEl.textContent = text; }
    function focusPanel() {
      window.setTimeout(function () {
        var target = panel.querySelector('#chatAnimalSearch');
        if (!target) {
          target = $$('input:not([type="hidden"]), select, textarea, button', panel).filter(function (el) { return el.offsetParent !== null; })[0];
        }
        if (target) try { target.focus(); } catch (e) {}
      }, 30);
    }
    function syncCookieAfterToggle() { if (typeof window.__nebakSyncCookieSpace === 'function') { try { window.__nebakSyncCookieSpace(); } catch (e) {} } }
    function open() { panel.classList.add('is-open'); panel.setAttribute('aria-hidden','false'); toggle.setAttribute('aria-expanded','true'); document.body.classList.add('chat-open'); syncCookieAfterToggle(); focusPanel(); }
    function closeChat() { panel.classList.remove('is-open'); panel.setAttribute('aria-hidden','true'); toggle.setAttribute('aria-expanded','false'); document.body.classList.remove('chat-open'); syncCookieAfterToggle(); try { toggle.focus(); } catch (e) {} }

    var blogCache = null;
    function loadPosts(cb) {
      if (blogCache) { cb(blogCache); return; }
      if (typeof PublicacionesAPI === 'undefined') { cb([]); return; }
      PublicacionesAPI.load().then(function () {
        blogCache = PublicacionesAPI.getAllPosts();
        cb(blogCache);
      }).catch(function () { cb([]); });
    }
    function normalize(s) { return (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
    function imgPath(p){ if(!p) return ''; var s=String(p); if(s.indexOf('http://')===0 || s.indexOf('https://')===0 || s.indexOf('../')===0 || s.charAt(0)==='/') return s; return raizRelativa()+s; }

    function _composer() { return body.querySelector('.chat-composer'); }
    function _insertBeforeComposer(node) { var c = _composer(); if (c) body.insertBefore(node, c); else body.appendChild(node); }
    function avatarMini() {
      var navidad = !!(window.NebakNavidad && typeof window.NebakNavidad.activa === 'function' && window.NebakNavidad.activa());
      var file = navidad ? 'nebi-navidad.svg' : 'nebi.svg';
      return '<span class="chat-avatar-mini" aria-hidden="true"><img class="chat-logo chat-logo-mini" src="' + raizRelativa() + 'assets/images/brand/' + file + '" alt="" width="18" height="18" decoding="async"></span>';
    }

    function nowStr() {
      var d = new Date();
      return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    }
    function scrollToBottom() { try { body.scrollTop = body.scrollHeight; } catch (e) {} }
    function escHtml(v) {
      return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escAttr(v) { return escHtml(v).replace(/'/g, '&#39;'); }

    // Estado de la conversación.
    var convState = {
      gen: 0,              // se incrementa al reiniciar: invalida respuestas pendientes
      lastSearch: { query: '', filter: '' },
      pendingForm: null,   // { type, step, data }
      lastSuggestion: null // { type, label, ctx }
    };

    // Mensaje del hilo: burbuja con avatar del asistente o burbuja del usuario.
    function appendMsg(html, role, opts) {
      opts = opts || {};
      var msg = document.createElement('div');
      msg.className = 'chat-msg' + (role === 'user' ? ' user' : '');
      if (opts.ts !== false) {
        msg.setAttribute('data-ts', nowStr());
      }
      if (role === 'bot' && opts.announce) {
        msg.setAttribute('aria-live', 'polite');
      }
      msg.innerHTML = (role === 'user' ? '' : avatarMini()) +
        '<span class="chat-msg-body">' + html + '</span>' +
        (opts.ts !== false ? '<span class="chat-ts">' + nowStr() + '</span>' : '');
      _insertBeforeComposer(msg);
      scrollToBottom();
      return msg;
    }

    // Bloque suelto (chips, resultados, opciones) alineado bajo la burbuja.
    function appendBlock(html) {
      var wrap = document.createElement('div');
      wrap.innerHTML = html;
      while (wrap.firstChild) _insertBeforeComposer(wrap.firstChild);
      scrollToBottom();
    }

    function setComposerBusy(busy) {
      var btn = $('#chatSearchBtn');
      // El input sigue activo: se puede escribir mientras el bot contesta.
      if (btn) btn.disabled = !!busy;
    }

    // Indicador "escribiendo…": cada respuesta posee su propio nodo.
    var pendingReplies = 0;
    function beginReply() {
      pendingReplies++;
      setComposerBusy(true);
      setStatus('Escribiendo…');
      var node = document.createElement('div');
      node.className = 'chat-msg chat-typing';
      node.innerHTML = avatarMini() + '<span class="chat-msg-body"><span class="chat-dots" aria-label="Escribiendo"><span></span><span></span><span></span></span></span>';
      _insertBeforeComposer(node);
      scrollToBottom();
      return node;
    }
    function endReply(node) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
      pendingReplies = Math.max(0, pendingReplies - 1);
      if (!pendingReplies) setComposerBusy(false);
    }

    // Respuesta del asistente con retardo natural y escritura progresiva.
    function botSay(html, opts) {
      opts = opts || {};
      var node = beginReply();
      var gen = convState.gen;
      var delay = opts.delay || Math.min(1600, 500 + String(html || '').length * 5);
      window.setTimeout(function () {
        if (gen !== convState.gen) { endReply(node); return; }
        endReply(node);
        if (html) appendMsg(html, 'bot', { announce: opts.announce !== false, ts: opts.ts !== false });
        setStatus(opts.status || 'Listo para ayudarte');
        if (opts.then) opts.then();
        scrollToBottom();
      }, delay);
    }

    function chatForm(type) {
      convState.lastSuggestion = null;
      if (type === 'adopcion-animal') formAdopt();
      else if (type === 'acogida') formAcoge();
      else if (type === 'voluntariado') formVol();
      else if (type === 'donaciones') formDonar();
      else if (type === 'socio') formSocio();
      else formContact();
    }

    function quicksHtml() {
      return '<div class="chat-quick">' +
        '<button type="button" data-quick="adoptar">Adoptar</button>' +
        '<button type="button" data-quick="acoger">Acoger</button>' +
        '<button type="button" data-quick="voluntariado">Voluntariado</button>' +
        '<button type="button" data-quick="donar">Donar</button>' +
        '<button type="button" data-quick="socio">Socio/a</button>' +
        '<button type="button" data-quick="eventos">Eventos</button>' +
        '<button type="button" data-quick="historias">Historias</button>' +
      '</div>';
    }
    function pushQuicks() { appendBlock(quicksHtml()); }

    // Menú completo de formularios: se ofrece cuando la petición es ambigua.
    function pushFormQuicks() {
      appendBlock('<div class="chat-opts">' +
        '<button class="chat-opt" type="button" data-chat-form="adopcion-animal">Solicitud de adopción</button>' +
        '<button class="chat-opt" type="button" data-chat-form="acogida">Solicitud de acogida (formulario oficial)</button>' +
        '<button class="chat-opt" type="button" data-chat-form="voluntariado">Voluntariado (solicitud oficial)</button>' +
        '<button class="chat-opt" type="button" data-chat-form="donaciones">Consulta sobre donaciones</button>' +
        '<button class="chat-opt" type="button" data-chat-form="socio">Hacerme socio/a</button>' +
        '<button class="chat-opt" type="button" data-chat-form="contacto-general">Contacto</button>' +
      '</div>');
    }

    function ensureComposer() {
      if (_composer()) return;
      var composer = document.createElement('div');
      composer.className = 'chat-composer';
      composer.innerHTML = '<div class="chat-search"><input id="chatAnimalSearch" type="text" placeholder="Escribe tu consulta…" aria-label="Buscar publicaciones o escribir consulta" autocomplete="off"><button type="button" id="chatSearchBtn">Enviar</button></div>';
      body.appendChild(composer);
      var btn = $('#chatSearchBtn');
      var inp = $('#chatAnimalSearch');
      if (btn) btn.addEventListener('click', function () { routeIntent(inp ? inp.value : ''); });
      if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); routeIntent(inp.value || ''); } });
    }

    // Apertura del chat: nunca borra el historial si ya hay conversación.
    function homeView() {
      setStatus('Listo para ayudarte');
      ensureComposer();
      var hasHistory = body.querySelectorAll(':scope > .chat-msg').length > 0;
      if (!hasHistory) {
        convState.lastSearch = { query: '', filter: '' };
        convState.pendingForm = null;
        convState.lastSuggestion = null;
        appendMsg('<strong>Hola, soy Nebi ' + ((window.NebakIconos && window.NebakIconos.svgInline('saludo')) || '') + '</strong><br>Busco fichas de animales, grupos y casos, eventos e historias, y te paso el formulario o enlace oficial que necesites.', 'bot', { ts: false });
        var gen = convState.gen;
        window.setTimeout(function () {
          if (gen !== convState.gen) return;
          // Si el usuario ya escribió o abrió un formulario, no soltar la
          // bienvenida encima de la conversación.
          if (body.querySelector('.chat-msg.user, [data-chat-inline-form]')) return;
          botSay('Prueba con <strong>"Trufa"</strong>, <strong>"perro senior"</strong>, <strong>"evento"</strong>, <strong>"acogida"</strong> o <strong>"voluntariado"</strong>. Dime qué necesitas.', { then: pushQuicks });
        }, 700);
      }
      scrollToBottom();
      if (panel.classList.contains('is-open')) focusPanel();
    }

    // Reinicio explícito: vacía el hilo y vuelve a la bienvenida.
    function resetChat() {
      if (resetBtn) resetBtn.blur();
      convState.gen++;
      $$(':scope > *', body).forEach(function (n) { body.removeChild(n); });
      convState.lastSearch = { query: '', filter: '' };
      convState.pendingForm = null;
      convState.lastSuggestion = null;
      pendingReplies = 0;
      setComposerBusy(false);
      homeView();
      try { var inp = $('#chatAnimalSearch'); if (inp) inp.focus(); } catch (e) {}
    }

    // -------- Motor de intenciones --------
    function matchIntent(t) {
      // Devuelve {type, entities}
      if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|holi|que tal|saludos)$/.test(t)) return { type: 'saludo' };
      if (/^(gracias|grax|genial|perfecto|vale|de nada|muy bien|estupendo)$/.test(t)) return { type: 'agradecimiento' };
      if (/^(adios|hasta luego|chao|nos vemos|bye|adiós)$/.test(t)) return { type: 'despedida' };
      if (/^(no se|nose|ayuda|ayúdame|ayudame|duda|dudas|informacion|información|info|que puedo hacer|qué puedo hacer|que haces|qué haces|para que sirves|para qué sirves)$/.test(t)) return { type: 'ayuda' };

      var wantsForm = /\b(formulario|solicitud|rellenar|inscrib|apuntarme|apuntar|quiero me inscribo|quiero apuntar)\b/.test(t);
      var wantsTo = /(quiero|me gustaría|me gustaria|me interesa|necesito)\s+(adoptar|acoger|ser voluntari|ser socio|ser socia|colaborar|donar|hacerme socio)/.test(t);

      if (/adop/.test(t) && (wantsForm || wantsTo)) return { type: 'form-adopcion', entity: t };
      if (/acog/.test(t) && (wantsForm || wantsTo)) return { type: 'form-acogida' };
      if (/(volunt|colabor)/.test(t) && (wantsForm || wantsTo)) return { type: 'form-voluntariado', entity: t };
      if (/\b(socio|socia|socios|socias)\b/.test(t) && (wantsForm || wantsTo)) return { type: 'form-socio' };
      if (/\b(donar|donacion|donación|donaciones|donativo|donativos|teaming|bizum|material|cuota)\b/.test(t) && (wantsForm || wantsTo)) return { type: 'form-donaciones' };

      // "quiero adoptar un perro", "necesito un gato para adoptar", "busco una gata":
      // el usuario nombra un animal concreto junto al verbo de intención. Prioriza
      // el formulario de adopción/acogida sobre la búsqueda libre.
      if ((/quiero|necesito|me gustaría|me gustaria|me interesa|busco un|busco una|busco un/.test(t)) && /\b(perro|perra|gato|gata|animal|animales|perros|gatos)\b/.test(t)) {
        if (/adop/.test(t)) return { type: 'form-adopcion', entity: t };
        if (/acog/.test(t)) return { type: 'form-acogida' };
      }

      // Palabra suelta de intención: primero se busca, y solo si no hay
      // resultados se sugiere el formulario.
      var words = t.split(/\s+/).filter(Boolean);
      if (words.length === 1) {
        if (/^(adoptar|adopcion|adopción|adopciones|adoptados)$/.test(t)) return { type: 'buscar-adopcion' };
        if (/^(acoger|acogida|acogidas)$/.test(t)) return { type: 'buscar-acogida' };
        if (/^(voluntariado|voluntario|voluntaria)$/.test(t)) return { type: 'form-voluntariado' };
        if (/^(donar|donacion|donación|donaciones|teaming|bizum|material|cuota)$/.test(t)) return { type: 'form-donaciones' };
        if (/^(socio|socia|socios|socias)$/.test(t)) return { type: 'form-socio' };
        if (/^eventos?$/.test(t)) return { type: 'buscar-eventos' };
        if (/^historias?$/.test(t)) return { type: 'buscar-historias' };
        if (/^(contacto|contactar|escribir|consulta)$/.test(t)) return { type: 'form-contacto' };
      }

      // El usuario pide un formulario pero no queda claro cuál.
      // Pide ayuda o colaborar sin concretar: mostrar el menú de formularios.
      if (/\b(ayudar|ayudo|colaborar|colaboro|colaboracion)\b/.test(t)) return { type: 'form-ambiguo' };

      if (wantsForm || wantsTo) return { type: 'form-ambiguo' };

      return { type: 'buscar', query: t };
    }

    function sugerenciaForm(q, filtro, items) {
      var t = normalize(q || '');
      if (/acog/.test(t) || filtro === 'acogida') return { type: 'acogida', label: 'Formulario oficial de acogida' };
      if (/volunt|colabor/.test(t)) return { type: 'voluntariado', label: 'Solicitud oficial de voluntariado' };
      if (/socio/.test(t)) return { type: 'socio', label: 'Hacerme socio/a' };
      if (/donar|donacion|donación|donativo|teaming|bizum|cuota|material/.test(t)) return { type: 'donaciones', label: 'Consulta sobre donaciones' };
      if (/contact|consulta|duda|pregunta/.test(t)) return { type: 'contacto-general', label: 'Contacto' };
      if (filtro === 'eventos' || filtro === 'historias') return { type: 'contacto-general', label: 'Contacto' };
      if (filtro === 'adopcion') return { type: 'adopcion-animal', label: 'Solicitud de adopción' };
      // Si los resultados son fichas de animales, la oferta natural es adopción.
      var hayAnimales = (items || []).some(function (it) {
        var p = (it && it.post) || {};
        return /adop|acog|gato|perro|caso externo|grupo/.test(normalize((p.category || '') + ' ' + (p.type || '')));
      });
      if (hayAnimales) return { type: 'adopcion-animal', label: 'Solicitud de adopción' };
      return { type: 'contacto-general', label: 'Contacto' };
    }

    function resultUrl(post) {
      var c = normalize(post.category);
      var from = 'historias';
      if (post.type === 'evento' || (post.event && !post.animal)) from = 'eventos';
      else if (c.indexOf('gatos') !== -1) from = 'gatos';
      else if (c.indexOf('perros') !== -1) from = 'perros';
      else if (/adopcion|adopción|acogida|adoptados|caso externo|grupo/.test(c)) from = 'acogidas';
      return fichaUrl(post, from);
    }

    function filterChips(active) {
      var options = [['', 'Todos'], ['adopcion', 'Adopción'], ['gatos', 'Gatos'], ['perros', 'Perros'], ['nebak', 'Propios'], ['ayuntamiento', 'Ayuntamiento'], ['acogida', 'Acogida'], ['eventos', 'Eventos'], ['historias', 'Historias']];
      return '<div class="chat-quick chat-filters">' + options.map(function (o) {
        var on = (active || '') === o[0];
        return '<button type="button" data-chat-refilter="' + o[0] + '" class="' + (on ? 'is-active' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }

    function renderSearchResults(items, q, filtro) {
      convState.lastSearch.query = q || '';
      convState.lastSearch.filter = filtro || '';
      var s = sugerenciaForm(q, filtro, items);
      if (!items.length) {
        var vacio = q
          ? 'No he encontrado <strong>"' + escHtml(q) + '"</strong>. Puedes probar con otro nombre, especie o raza, o cambiar el filtro:'
          : 'No hay publicaciones en este apartado ahora mismo. Puedes cambiar el filtro o probar con otra consulta:';
        var empty = appendMsg(vacio, 'bot', { announce: true });
        empty.classList.add('chat-empty');
        appendBlock(filterChips(filtro));
        appendMsg('Si buscabas ayuda con esto, puedo abrirte el formulario correspondiente:', 'bot');
        appendBlock('<div class="chat-opts">' +
          '<button class="chat-opt" type="button" data-chat-form="' + s.type + '">' + escHtml(s.label) + '</button>' +
          '<button class="chat-opt" type="button" data-chat-form-menu>Ver todos los formularios</button>' +
        '</div>');
        convState.lastSuggestion = s;
        setStatus('Listo para ayudarte');
        scrollToBottom();
        return;
      }
      var rows = items.map(function (item) {
        var p = item.post || {};
        var img = imgPath(p.image);
        var facts = datosAnimalTexto(p);
        var meta = (facts ? [item.etiqueta, facts] : [item.etiqueta, p.category, p.dateFormatted]).filter(Boolean).join(' · ');
        var iconHtml = ((p.animal || p.group) && window.NebakIconos) ? window.NebakIconos.icono(p, 'chat-result-icon') : '';
        var imgTag = img ? ('<img src="' + escHtml(img) + '" alt="" loading="lazy" onerror="this.hidden=true;this.parentElement.classList.add(&#39;no-img&#39;)">') : '';
        return '<div class="chat-result' + (img ? '' : ' no-img') + '">' +
          imgTag +
          '<div><h4>' + iconHtml + '<span>' + escHtml(p.title) + '</span></h4><p class="chat-result-meta">' + escHtml(meta) + '</p>' +
          '<a href="' + escHtml(resultUrl(p)) + '" data-chat-open-ficha>Ver ficha →</a></div>' +
        '</div>';
      }).join('');
      var count = items.length === 1 ? 'Mostrando 1 coincidencia' : 'Mostrando ' + items.length + ' coincidencias';
      appendMsg(count + (q ? ' para <strong>"' + escHtml(q) + '"</strong>' : '') + ':', 'bot');
      appendBlock(filterChips(filtro));
      appendBlock('<div class="chat-results">' + rows + '</div>');
      appendMsg('¿Te interesa alguno? Si buscabas otra cosa, puedo abrirte el formulario correspondiente.', 'bot');
      appendBlock('<div class="chat-opts">' +
        '<button class="chat-opt" type="button" data-chat-form="' + s.type + '">' + escHtml(s.label) + '</button>' +
      '</div>');
      convState.lastSuggestion = s;
      setStatus('Listo para ayudarte');
      scrollToBottom();
    }

    function doSearch(q, filtro, intro) {
      convState.lastSearch = { query: q || '', filter: filtro || '' };
      var node = beginReply();
      setStatus('Buscando…');
      var t0 = Date.now();
      var gen = convState.gen;
      loadPosts(function (posts) {
        var wait = Math.max(0, 650 - (Date.now() - t0));
        window.setTimeout(function () {
          if (gen !== convState.gen) { endReply(node); return; }
          endReply(node);
          if (intro) appendMsg(intro, 'bot');
          if (!posts || !posts.length) {
            var err = appendMsg('No he podido cargar las publicaciones ahora mismo. Puedes reintentar o abrir un formulario:', 'bot', { announce: true });
            err.classList.add('chat-empty');
            appendBlock('<div class="chat-opts">' +
              '<button class="chat-opt" type="button" data-chat-retry>Reintentar la búsqueda</button>' +
              '<button class="chat-opt" type="button" data-chat-form="adopcion-animal">Solicitud de adopción</button>' +
              '<button class="chat-opt" type="button" data-chat-form="acogida">Solicitud de acogida (formulario oficial)</button>' +
              '<button class="chat-opt" type="button" data-chat-form="voluntariado">Voluntariado (solicitud oficial)</button>' +
            '</div>');
            setStatus('Sin conexión');
            scrollToBottom();
            return;
          }
          var items = [];
          if (window.NebakBusqueda && typeof window.NebakBusqueda.buscar === 'function') {
            items = window.NebakBusqueda.buscar(posts, q, filtro);
          } else {
            var nq = normalize(q);
            items = posts.filter(function (p) {
              return !nq || (normalize(p.title) + ' ' + normalize(p.category)).indexOf(nq) !== -1;
            }).slice(0, 8).map(function (p) { return { post: p, etiqueta: p.category || '' }; });
          }
          renderSearchResults(items, q, filtro);
        }, wait);
      });
    }

    function routeIntent(q) {
      var raw = (q || '').trim();
      var t = normalize(raw);
      var inp = $('#chatAnimalSearch');
      if (inp) inp.value = '';
      if (raw) appendMsg(escHtml(raw), 'user', { announce: true });
      if (!t) {
        if (inp) try { inp.focus(); } catch (e) {}
        botSay('Escribe un nombre, una especie o un tipo de publicación; por ejemplo <strong>"Trufa"</strong>, <strong>"gato"</strong>, <strong>"evento"</strong> o <strong>"acogida"</strong>.');
        return;
      }

      // Respuestas cortas sobre la última sugerencia (conversación natural).
      if (convState.lastSuggestion && /^(si|sii|claro|vale|ok|okey|perfecto|de acuerdo|adelante|me interesa|quiero|venga|por supuesto|hazlo)$/.test(t)) {
        var sug = convState.lastSuggestion;
        botSay('Perfecto, te paso la información de ' + escHtml(String(sug.label || 'contacto').toLowerCase()) + '.', { delay: 450, then: function () { chatForm(sug.type); } });
        return;
      }
      if (/^(no|nop|no gracias|otra cosa|nada|busco otra cosa|mejor no)$/.test(t)) {
        convState.lastSuggestion = null;
        botSay('Sin problema. ¿Qué más puedo buscar o abrirte?', { then: pushQuicks });
        return;
      }
      convState.lastSuggestion = null;

      var intent = matchIntent(t);

      if (intent.type === 'saludo') {
        botSay('¡Hola! ' + ((window.NebakIconos && window.NebakIconos.svgInline('saludo')) || '') + ' Soy Nebi, el asistente de Grupo Nebak. Puedo buscar animales en adopción o acogida, enseñarte eventos e historias, y pasarte el formulario o enlace oficial que necesites. ¿Qué te apetece?', { then: pushQuicks });
        return;
      }
      if (intent.type === 'agradecimiento') {
        botSay('¡A ti! Aquí sigo por si necesitas algo más.', { then: pushQuicks });
        return;
      }
      if (intent.type === 'despedida') {
        botSay('¡Hasta luego! Cuando quieras, aquí estaré para ayudarte. ' + ((window.NebakIconos && window.NebakIconos.svgInline('huella')) || ''));
        return;
      }
      if (intent.type === 'ayuda') {
        botSay('Puedo buscar animales en adopción o acogida, enseñarte eventos e historias, y pasarte el formulario o enlace oficial que necesites: adopción, donaciones, socio/a o contacto, y los formularios de acogida y voluntariado. Dime qué te interesa.', { then: pushQuicks });
        return;
      }

      if (intent.type === 'form-adopcion') {
        botSay('Perfecto, te abro la solicitud de adopción.', { delay: 550, then: function () { formAdopt(intent.entity || ''); } });
        return;
      }
      if (intent.type === 'form-acogida') {
        botSay('Perfecto, te dejo el formulario oficial de acogida.', { delay: 550, then: function () { formAcoge(); } });
        return;
      }
      if (intent.type === 'form-voluntariado') {
        botSay('El voluntariado nos ayuda en colonias, rescates, traslados y eventos. Te cuento los pasos y te dejo la solicitud oficial:', { delay: 550, then: function () { formVol(); } });
        return;
      }
      if (intent.type === 'form-socio') {
        botSay('Hacerte socio/a nos ayuda a seguir rescatando. Te dejo el formulario:', { delay: 550, then: function () { formSocio(); } });
        return;
      }
      if (intent.type === 'form-donaciones') {
        botSay('Gracias por tu interés en colaborar. Te explico las opciones y te abro la consulta:', { delay: 550, then: function () { formDonar(); } });
        return;
      }
      if (intent.type === 'form-contacto') {
        botSay('Escríbenos y te responderemos lo antes posible:', { delay: 550, then: function () { formContact(); } });
        return;
      }
      if (intent.type === 'buscar-adopcion') {
        doSearch('', 'adopcion', 'Te muestro los animales disponibles para adopción. Si no encuentras el que buscas, puedo abrirte la solicitud.');
        return;
      }
      if (intent.type === 'buscar-acogida') {
        doSearch('', 'acogida', 'Estas son las fichas en acogida. Si quieres ofrecer acogida, al final te dejo el formulario oficial.');
        return;
      }
      if (intent.type === 'buscar-eventos') {
        doSearch('', 'eventos', 'Estos son los eventos y actividades próximos:');
        return;
      }
      if (intent.type === 'buscar-historias') {
        doSearch('', 'historias', 'Aquí tienes nuestras historias:');
        return;
      }
      if (intent.type === 'form-ambiguo') {
        botSay('¿Qué necesitas? Puedo abrirte el formulario de adopción, donaciones, socio/a o contacto, o darte el enlace oficial de acogida y voluntariado:', { then: pushFormQuicks });
        return;
      }

      // Búsqueda libre con contexto.
      doSearch(raw, '');
    }

    // -------- Formularios por pasos (secuenciales) --------
    function buildStepFieldset(title, fieldsHtml, stepIndex, totalSteps, isLast) {
      var nav = '';
      if (stepIndex > 0) {
        nav += '<button type="button" class="chat-btn chat-btn-ghost" data-chat-step-prev>← Atrás</button> ';
      }
      if (!isLast) {
        nav += '<button type="button" class="chat-btn" data-chat-step-next>Siguiente →</button>';
      } else {
        nav += '<button class="chat-btn" type="submit">Enviar</button>';
      }
      nav += '<button class="chat-btn chat-btn-ghost" type="button" data-back>Cancelar</button>';
      return '<fieldset class="chat-form-step" data-chat-step="' + stepIndex + '"' + (stepIndex !== 0 ? ' style="display:none"' : '') + '>' +
        '<legend class="chat-form-step-title">Paso ' + (stepIndex + 1) + ' de ' + totalSteps + ': ' + escHtml(title) + '</legend>' +
        fieldsHtml +
        '<div class="chat-actions-row">' + nav + '</div>' +
        '</fieldset>';
    }

    function renderForm(title, intro, steps, successText, meta) {
      meta = meta || {};
      setStatus('Formulario abierto');
      appendMsg('<strong>' + escHtml(title) + '</strong><br>' + intro, 'bot');
      var formWrap = document.createElement('div');
      var total = steps.length;
      var fieldsHtml = steps.map(function (s, i) {
        return buildStepFieldset(s.title, s.fields, i, total, i === total - 1);
      }).join('');
      formWrap.innerHTML = '<form class="chat-form-inline" data-chat-inline-form>' +
        '<input type="hidden" name="form_type" value="' + escAttr(meta.form_type || 'chat') + '">' +
        '<input type="hidden" name="concepto" value="' + escAttr(meta.concepto || title) + '">' +
        '<input type="hidden" name="origen_pagina" value="' + escAttr(document.title || 'main') + '">' +
        fieldsHtml +
        '<p class="form-note">Usamos estos datos solo para responderte.</p></form>';
      var formEl = formWrap.querySelector('form');
      // Cerrar formularios previos.
      $$('[data-chat-inline-form]', body).forEach(function (old) {
        $$('input, textarea, select, button', old).forEach(function (n) { n.disabled = true; });
        old.classList.add('is-closed');
      });
      _insertBeforeComposer(formWrap);
      scrollToBottom();
      var f = formEl;
      if (f) prepararValidacionFormulario(f);
      if (f && window.NebakFormsTransport && typeof window.NebakFormsTransport.installHoneypots === 'function') {
        window.NebakFormsTransport.installHoneypots(f);
      }
      if (f) {
        var firstField = f.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
        if (firstField) try { firstField.focus(); } catch (e) {}
      }
      if (f) f.addEventListener('input', function () {
        var notice = $('.chat-form-error', body);
        if (notice) notice.remove();
      });
      // Enter avanza de paso en vez de enviar un formulario a medias.
      if (f) f.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || (e.target && e.target.tagName === 'TEXTAREA')) return;
        var step = e.target && e.target.closest ? e.target.closest('[data-chat-step]') : null;
        var next = step && step.querySelector('[data-chat-step-next]');
        if (next) { e.preventDefault(); next.click(); }
      });
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validarFormulario(f)) return;
        var payload = {};
        try { new FormData(f).forEach(function (v, k) { payload[k] = v; }); } catch (_) { }
        window.__nebakLastFormPayload = payload;
        var btn = f.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
        f.setAttribute('aria-busy', 'true');
        submitFormPayload(payload).then(function () {
          $$('input, textarea, select, button', f).forEach(function (n) { n.disabled = true; });
          f.classList.add('is-closed');
          var ok = appendMsg(successText, 'bot', { announce: true });
          ok.setAttribute('role', 'status');
          pushQuicks();
          setStatus('Mensaje enviado');
          scrollToBottom();
          ok.tabIndex = -1;
          try { ok.focus(); } catch (e) {}
        }, function (err) {
          if (btn) { btn.disabled = false; btn.textContent = 'Enviar'; }
          f.removeAttribute('aria-busy');
          var notice = $('.chat-form-error', body);
          if (!notice) {
            notice = document.createElement('p');
            notice.className = 'chat-msg chat-empty chat-form-error';
            notice.tabIndex = -1;
            f.appendChild(notice);
          }
          showFormStatus(notice, formErrorMessage(err), true);
          try { notice.focus(); } catch (e) {}
        });
      });
    }

    function formAdopt(prefill) {
      var animal = (prefill && !/(adopt|form|solicitud|rellen)/i.test(prefill)) ? prefill : '';
      renderForm('Adopción', 'Cuéntanos tu interés y te contactamos. Puedes revisar el <a href="' + raizRelativa() + 'protocolo/">protocolo de adopción</a> antes de enviar.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' +
            '<label>Teléfono<input type="tel" name="telefono" maxlength="50" autocomplete="tel"></label>' },
          { title: 'Animal y mensaje', fields: '<label>¿Qué animal te interesa?<input type="text" name="animal" maxlength="120" placeholder="Nombre o tipo (gato/perro)" value="' + escAttr(animal) + '"></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Háblanos de tu hogar, experiencia y disponibilidad…"></textarea></label>' }
        ],
        '¡Gracias! Hemos recibido tu solicitud de adopción. Te responderemos lo antes posible.',
        { form_type: 'adopcion-animal', concepto: animal ? ('Consulta de adopción: ' + animal) : 'Solicitud de adopción' });
    }
    // Formularios oficiales externos: la acogida y el alta de voluntariado se
    // gestionan en Google Forms, así que el chat no duplica esos formularios.
    var urlFormAcogida = 'https://docs.google.com/forms/d/e/1FAIpQLSfRFiKU5k0mMDCXTgPgwrv-xd5dap6yF0wIJ4f9qWxxtvVjKQ/viewform';
    var urlFormVoluntariado = 'https://docs.google.com/forms/d/16COGCdUdT9y0BNer5t9HSKPHqounbgpGUJZ8CXQumP4/viewform';

    function formAcoge() {
      setStatus('Solicitud de acogida');
      botSay('La solicitud de acogida se hace en el formulario oficial. Rellénalo y te contactaremos para orientarte:<br>' +
        '<a class="chat-link" href="' + urlFormAcogida + '" target="_blank" rel="noopener noreferrer">Rellenar el formulario de acogida</a>');
    }
    function formVol() {
      // La solicitud oficial es la única entrada que el backend sincroniza con
      // el gestor de voluntariado. El chat no duplica el alta.
      setStatus('Solicitud de voluntariado');
      botSay('El alta de voluntariado se hace en tres pasos:<br>' +
        '<strong>1. Solicitud.</strong> Rellena el formulario oficial con tus datos, disponibilidad y la actividad que te interesa.<br>' +
        '<strong>2. Curso.</strong> Si encaja, recibirás un enlace personal para descargar, firmar y subir el documento del curso.<br>' +
        '<strong>3. Compromiso.</strong> Al validar el curso recibirás el enlace del compromiso; con él se completa el alta.<br>' +
        '<a class="chat-link" href="' + urlFormVoluntariado + '" target="_blank" rel="noopener noreferrer">Rellenar la solicitud oficial</a>');
    }
    function formContact(subject) {
      renderForm('Contacto', 'Escríbenos y te responderemos lo antes posible.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' +
            '<label>Teléfono<input type="tel" name="telefono" maxlength="50" autocomplete="tel"></label>' },
          { title: 'Mensaje', fields: '<label>Asunto<input type="text" name="asunto" maxlength="250" value="' + escAttr(subject) + '"></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Tu mensaje…"></textarea></label>' }
        ],
        '¡Gracias por tu mensaje! Te responderemos lo antes posible.',
        { form_type: 'contacto-general', concepto: subject || 'Contacto general' });
    }
    function formDonar() {
      renderForm('Donaciones', 'Cuéntanos qué tipo de colaboración te interesa y te enviamos la información.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' },
          { title: 'Tipo de consulta', fields: '<label>Tipo de consulta *<select name="tipo_donacion" required><option value="">Selecciona una opción</option><option>Donación puntual / transferencia</option><option>Teaming (1 €/mes)</option><option>Hacerme socio/a o cuota</option><option>Donación de material</option><option>Dudas generales sobre donaciones</option><option>Otra colaboración</option></select></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Cuéntanos qué necesitas saber…"></textarea></label>' }
        ],
        '¡Gracias por tu interés en donar! Te responderemos con la información solicitada.',
        { form_type: 'donaciones', concepto: 'Consulta sobre donaciones' });
    }
    function formSocio() {
      renderForm('Hacerme socio/a', 'Déjanos tus datos y te explicamos las modalidades de socio/a.',
        [
          { title: 'Tus datos', fields: '<label>Nombre *<input type="text" name="nombre" required maxlength="100" autocomplete="name"></label>' +
            '<label>Email *<input type="email" name="email" required maxlength="250" autocomplete="email"></label>' },
          { title: 'Modalidad', fields: '<label>Modalidad *<select name="modalidad_socio" required><option value="">Selecciona una opción</option><option>5 €/mes</option><option>60 €/año</option><option>Quiero información</option></select></label>' +
            '<label>Mensaje *<textarea name="mensaje" required maxlength="4000" placeholder="Cuéntanos qué modalidad te interesa…"></textarea></label>' }
        ],
        '¡Gracias por tu interés en hacerte socio/a! Te contactaremos pronto.',
        { form_type: 'socio', concepto: 'Solicitud de socio/a' });
    }


    // Un solo oyente delegado: evita listeners duplicados al repintar el hilo.
    body.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-quick],[data-chat-form],[data-chat-form-menu],[data-chat-refilter],[data-chat-retry],[data-back],[data-chat-step-next],[data-chat-step-prev]') : null;
      if (!el || !body.contains(el)) return;
      var v;
      if (el.hasAttribute('data-chat-form-menu')) {
        botSay('Estos son los formularios disponibles. Elige el que necesites:', { then: pushFormQuicks });
        return;
      }
      if (el.hasAttribute('data-back')) {
        var form = el.closest('[data-chat-inline-form]');
        if (form) {
          $$('input, textarea, select, button', form).forEach(function (n) { n.disabled = true; });
          form.classList.add('is-closed');
        }
        botSay('Sin problema. ¿En qué más puedo ayudarte?', { then: pushQuicks });
        return;
      }
      if (el.hasAttribute('data-chat-step-next')) {
        var step = el.closest('[data-chat-step]');
        if (!step) return;
        // Validar campos visibles del paso actual.
        var fields = step.querySelectorAll('input, select, textarea');
        var valid = true;
        for (var i = 0; i < fields.length; i++) {
          if (!validarCampo(fields[i])) { fields[i].focus(); valid = false; break; }
        }
        if (!valid) return;
        var idx = parseInt(step.getAttribute('data-chat-step'), 10);
        var form = el.closest('[data-chat-inline-form]');
        var next = form && form.querySelector('[data-chat-step="' + (idx + 1) + '"]');
        if (next) {
          step.style.display = 'none';
          next.style.display = '';
          var nf = next.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
          if (nf) try { nf.focus(); } catch (e2) {}
          scrollToBottom();
        }
        return;
      }
      if (el.hasAttribute('data-chat-step-prev')) {
        var stepP = el.closest('[data-chat-step]');
        if (!stepP) return;
        var idxP = parseInt(stepP.getAttribute('data-chat-step'), 10);
        var formP = el.closest('[data-chat-inline-form]');
        var prev = formP && formP.querySelector('[data-chat-step="' + (idxP - 1) + '"]');
        if (prev) {
          stepP.style.display = 'none';
          prev.style.display = '';
          var pf = prev.querySelector('input:not([type="hidden"]):not([data-nebak-hp]), select, textarea');
          if (pf) try { pf.focus(); } catch (e2) {}
          scrollToBottom();
        }
        return;
      }
      if ((v = el.getAttribute('data-quick')) !== null) { routeIntent(v); return; }
      if ((v = el.getAttribute('data-chat-form')) !== null) {
        appendMsg(escHtml(el.textContent || ''), 'user');
        var tipo = v;
        botSay('', { delay: 550, then: function () { chatForm(tipo); } });
        return;
      }
      if ((v = el.getAttribute('data-chat-refilter')) !== null) { doSearch(convState.lastSearch.query, v); return; }
      if (el.hasAttribute('data-chat-retry')) { doSearch(convState.lastSearch.query, convState.lastSearch.filter); return; }
    });

    toggle.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) closeChat();
      else { if (!body.firstChild) homeView(); open(); }
    });
    if (resetBtn) resetBtn.addEventListener('click', resetChat);
    if (close) close.addEventListener('click', closeChat);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) closeChat(); });
    // Mantener el foco dentro del diálogo mientras está abierto.
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !panel.classList.contains('is-open')) return;
      var focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])', panel).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (!e.target || e.target.isConnected === false) return;
      if (panel.contains(e.target) || toggle.contains(e.target)) return;
      // No cerrar con un clic fuera si hay un formulario abierto: se perderían los datos.
      if (panel.querySelector('[data-chat-inline-form]:not(.is-closed)')) return;
      closeChat();
    });
  })();
  window.NebakChat = {
    init: function () {
      if (window.__nebakAbrirChatPendiente) {
        window.__nebakAbrirChatPendiente = false;
        var toggle = document.getElementById('chatToggle');
        if (toggle) toggle.click();
      }
    }
  };
})();
