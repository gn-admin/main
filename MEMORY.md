# MEMORY.md - Grupo Nebak

Memoria tecnica del proyecto. Consolidada a partir de la documentacion anterior de `docs/` y `PENDIENTES.md`.

## Proyecto y despliegue

- Sitio estatico de Grupo Nebak desplegado en GitHub Pages desde `gn-admin/main`.
- URL: https://www.gruponebak.net/
- Rama canonica: `main`.
- Build: `.github/workflows/pages.yml` (tests, exportacion de datos, prerender, minificacion de CSS/JS con `scripts/minificar.js`, check-links, deploy).
- No hay service worker propio; el cliente usa `cache: 'no-store'`.

## Arquitectura de datos

- El cliente lee primero JSON estatico (`data/publicaciones.json`) y usa Google Apps Script solo como fallback.
- `scripts/exportar-datos.js` descarga el canal publico y escribe `data/publicaciones.json`, `data/retiradas.json`, `data/redirects.json`, `data/taxonomias.json` y `data/config-publica.json`.
- El deploy ejecuta la exportacion con `--soft` antes del prerender.
- Fichas prerenderizadas en build por `scripts/prerender.js` + `scripts/prerender-paginas.js`.
- `data/blog-posts.json` sigue siendo fuente rica de historias; `data/animal-posts.json` y `data/blog-list.json` se eliminaron por no estar referenciados.
- Descripciones HTML del gestor: el backend (`WebPublicaciones.gs`, `webSanearHtml`/`webSanearEstiloInline`) conserva una lista blanca amplia de etiquetas y propiedades inline seguras (incluida `background-color`, fuentes, rejillas, sombras y transformaciones) para que la web muestre los estilos aplicados en el gestor. No permite scripts, hojas `<style>`, iframes, formularios, atributos `on*`, `url()`, `expression()`, `!important` ni `position`.

## Fichas de animales

- Galería de las fichas de animales (`renderFichaMedia` y `renderGallery` en `js/post-template.js`): mosaico tipo recuerdos con fotos y vídeos (`layout: 'mosaic'` con `videos`). El mosaico mezcla fotos y vídeos por `order` (los vídeos con `order` se sitúan entre las fotos; sin `order` van al final). Empate: foto antes que vídeo y luego el índice original. El `data-lightbox-index` se asigna en el orden final del mosaico. Los vídeos de YouTube/Vimeo/TikTok/Instagram se abren en el visor ampliado (iframe solo en la diapositiva activa; Instagram usa `https://www.instagram.com/<tipo>/<código>/embed/` y, si no se reconoce la URL, enlace externo); los propios del gestor (enlaces de Google Drive convertidos a `/preview`, o archivos directos mp4/webm/mov con `<video>`) también se reproducen en el visor; los enlaces externos (TikTok corto u otros) abren en pestaña nueva. Si hay más de 6 piezas en total, la rejilla muestra 5 y un botón final «+N · Ver galería» (`post-gallery-more-btn`, `data-gallery-expand`) que muestra todas las piezas en el propio mosaico (`is-expanded`; la última pieza ocupa dos columnas si el total es impar en móvil o si el resto es 1 en escritorio) y desaparece; después cada pieza se abre en el visor ampliado. Las piezas extra siguen en el DOM con `post-gallery-item--extra` (ocultas) hasta pulsar el botón. Los audios siguen en `renderVideo`. La CSP de `post/index.html` permite `https://player.vimeo.com`, `https://www.instagram.com` y `https://drive.google.com` en `frame-src` y `media-src 'self' https:`. Mosaico en móvil: los vídeos verticales (`post-gallery-video--vertical`) no ocupan dos columnas en las reglas de cola (`is-tail-*`, `is-expanded-*`) y usan proporción 4:5 en su celda; en escritorio mantienen 4:3. Las piezas del mosaico usan `align-self: start` para que una foto con pie no estire la de al lado. El carrusel `.post-carousel` queda para eventos e historias. El visor ampliado (`.post-lightbox-*`) usa una columna de rejilla `minmax(0, 1fr)`, etapa con `min-width: 0` y diapositivas `flex: 0 0 100%`, para que las flechas queden dentro del diálogo y el contenido se centre en escritorio, tablet y móvil. Ancho y alineación del mosaico (`main.css?v=59`): en escritorio la sección de galería y su mosaico ocupan el mismo ancho que las demás secciones y se alinean a su borde izquierdo; la rejilla usa 6 columnas para repartir las piezas sin huecos (2 y 4 → filas de 2; 3 y 6 → filas de 3; 5 → 3 arriba y 2 centradas abajo; expandida → última fila de 1 o 2 piezas centrada y del mismo tamaño). En móvil, 2 piezas usan 4:5 y las galerías de 4 ya no dejan hueco; los vídeos verticales siguen en 4:5 en su celda.
- «También te puede interesar» (`renderRelated` en `js/post-template.js`) muestra hasta 4 fichas de la misma especie. En escritorio es una rejilla; en móvil (<= 719 px) es un carrusel horizontal de una ficha por vista con flechas, puntos y avance automático cada 4,5 s, pausado al pasar el ratón o al enfocar y sin avance con `prefers-reduced-motion`. `PostTemplate.initCarousels` inicializa `[data-related-carousel]` tanto en la ficha SPA como en las páginas estáticas del prerender.

## Eventos e historias

- Recuerdos: usan el mismo esquema de galería que las fichas de animales (mosaico con fotos y vídeos integrados en una sola galería, visor ampliado mixto, límite de 6 piezas con botón «+N · Ver galería»); los audios mantienen su bloque propio. Tipo de recuerdo: el gestor guarda `recuerdo_tipo` (`evento` o `fallecimiento`) y el canal publica `recuerdoTipo`; la ficha muestra «Así lo vivimos» en recuerdos de evento y «Siempre en el recuerdo» en los de fallecimiento (por defecto). `js/post-template.js?v=42`.
- Historias: el menú principal es un desplegable con cuatro categorías (Finales felices, Recuerdos, Prensa y Otros). Cada categoría tiene su pantalla en `/historias/<slug>/` en modo listado con filtros; Finales felices no lleva filtros y muestra una galería de imágenes con nombre y tipo de animal (`animalType`), debajo un carrusel de animales en adopción y un banner «Puedes adoptar gatos, perros, otros…» con botones `data-species-to` que abren `#speciesOriginModal` (Propios/Ayuntamiento/Todos). Eventos y Otras historias se agrupan en «Otros» (`/historias/otros/`); `/historias/` redirige a `/historias/otros/`, y `/historias/eventos/` y `/historias/otras-historias/` redirigen a `/historias/otros/` (todas fuera del sitemap).
- Las pantallas de categoría no llevan el bloque de «¿Quieres adoptar o acoger?»; el panel de filtros se inyecta sin clase `.reveal` para que sea visible desde el primer render.
- Finales felices en el backend: `animalType` (Perro, Gato u Otro) se guarda en la columna `especie`; si el origen es un animal adoptado se hereda de su ficha y es obligatorio para publicar.
- Inicio: la sección «Eventos e historias» va antes de «Conoce a quienes buscan hogar o acogida» y muestra como máximo 4 publicaciones: primero la destacada de cada categoría (Eventos, Recuerdos y Prensa) o, si no hay, la más reciente; después se completan los huecos con las mejores restantes (`pickHomeStories` en `js/home.js`). Tarjetas responsive: 4 columnas en escritorio, 2 en tablet y 1 horizontal en móvil.
- Inicio: el hero mantiene el botón «Ver eventos e historias» hacia `#eventos-e-historias`; los pills «Adopción responsable», «Control de colonias felinas (CES)» y «Casas de acogida» se han eliminado de `index.html` y de `css/main.css`.
- Inicio: el botón «Ver más historias» abre el modal `#storiesPicker` para elegir categoría (Finales felices, Recuerdos, Prensa y Otros). Se cierra con el botón X, clic fuera o Escape y devuelve el foco al botón.
- `storyKind()`/`storyType()` en `js/home.js`, `js/blog-render-index.js` y `scripts/home-stories.js` clasifican por tipo y categoría: `storyKind()` devuelve `final_feliz`/`evento`/`recuerdo`/`prensa`/`other` y `storyType()` colapsa `evento` en `other` para la categoría pública «Otros». Inicio (`HOME_STORY_KEYS`) usa `storyKind()` y sigue incluyendo eventos, recuerdos y prensa (no finales felices ni otros).
- `HistoriasAPI` (`js/blog-api.js`) lee las secciones `historias`, `eventos`, `finalesFelices` y `adoptados` del canal/JSON estático. Los finales felices vienen del endpoint `finales-felices-publicos` y `scripts/exportar-datos.js` los añade a `data/publicaciones.json`; `adoptados` alimenta la galería de Finales felices.
- Categoría «Prensa»: nueva categoría pública (constante en `src/js/web.js` y opción del formulario de recuerdos del gestor). Se usa para entrevistas, reportajes y apariciones en medios; la entrevista de Cadena SER tiene categoría «Prensa». En la ficha se mantiene la plantilla de historia normal.
- La categoría «Historias» (`other`) y los «Eventos» se agrupan en la categoría pública «Otros» (`/historias/otros/`).
- Historias se divide en cuatro pantallas: `/historias/finales-felices/`, `/historias/recuerdos/`, `/historias/prensa/` y `/historias/otros/`. Cada una lleva título, descripción corta y listado con búsqueda, orden y rango de fechas (salvo Finales felices, que muestra la galería de adoptados con nombre y tipo de animal, el carrusel de adopción y el banner de especie/origen). `/historias/` redirige a `/historias/otros/`. Las rutas de datos y assets se calculan con el prefijo `../` repetido según la profundidad.
- Las fichas de eventos, recuerdos, prensa y otros vuelven a su categoría (`backTarget` en `js/post-template.js`): eventos/otros -> `/historias/otros/`, recuerdos -> `/historias/recuerdos/`, prensa -> `/historias/prensa/`, adoptados/finales felices -> `/historias/finales-felices/`.
- `PostTemplate.renderVideo` detecta URLs de audio embebido (`/embed/audio/`, p. ej. el reproductor oficial de Cadena SER) y las muestra en la sección «Audio». La CSP de `post/index.html` permite `https://cadenaser.com` en `frame-src`; las fichas estáticas heredan esa CSP de la plantilla.
- `isFichaPost` no considera ficha a los tipos `evento`, `recuerdo`, `final_feliz` ni `historia`, ni a las categorías Eventos/Recuerdos/Prensa/Historias/Otras historias, aunque tengan galería o audio. Así usan la plantilla de historia y el título «La historia».
- La cabecera `.post-hero-story` usa una rejilla con imagen y texto superpuestos (`grid-area: 1 / 1`); la altura crece con el contenido para no recortar títulos largos y la imagen se estira al alto de la fila.
- Estética por tipo (`tipoEditorial` en `js/post-template.js`): los eventos (`post-sheet--evento`, `post-hero-story--evento`) llevan insignia «Evento», bloque `post-event-strip` con fecha, hora y lugar a partir de `post.event`, y epígrafe «Sobre el evento»; los recuerdos (`post-sheet--recuerdo`, `post-hero-story--recuerdo`) usan tono cálido, tipografía serif y epígrafe «Siempre en el recuerdo». Las historias, incluidas las de categoría «Historias» con tipo `recuerdo`, mantienen la plantilla de historia.

## Formularios y reCAPTCHA

- Todos los formularios públicos usan reCAPTCHA v2 invisible con la misma site key: el modal de contacto y el formulario incrustado de Contacto pasan por `NebakFormsTransport.send` (que obtiene el token y lo envía a EmailJS); los formularios del chat (`formAdopt`, `formContact`, `formDonar`, `formSocio`) usan el mismo transporte; el alta de voluntariado y la firma de contrato piden token en DNI, OTP, reenvío, subida y guardado. El chat deriva acogida y voluntariado a los formularios oficiales externos.

## Listados de adopción

- Prerender de listados: `scripts/prerender-listados.js` (integrado en `scripts/prerender.js`, solo con `!args.dry && !args.fixture`) genera tarjetas estáticas de adopción e historias dentro de los marcadores `<!-- listado:start -->` / `<!-- listado:end -->` de las 7 páginas de listado; Finales felices genera las figuras `final-feliz`. El cliente sigue aplicando filtros y orden sobre ese contenido y conserva las tarjetas estáticas si falla la carga de datos. El script solo inyecta tarjetas (no el panel de filtros). Las historias se filtran como `HistoriasAPI` (secciones historias, eventos y finalesFelices; fuera `Adoptados` u `Otros` sin `final_feliz`). Los listados usan `../publicaciones/<slug>.html` (o `../../` en historias).
- Listados de adopción (gatos, perros y otros): los chips de filtro son «Todos», «Propios», «Ayuntamiento» y «Urgente»; se retiraron «Cachorros», «Adultos / Senior» y «Necesidades especiales». Las insignias de las tarjetas se mantienen.
- `tagFlags()` (`js/main.js`) deduce la insignia «Necesidades especiales» de la etiqueta `necesidades especiales`, de `animal.health.specialNeeds` o de términos médicos concretos (ciego, tuerto, neuronal, discapacidad, parálisis, epilepsia), nunca de palabras genéricas como «cuidados» o «especial». En «Otros en adopción», las aves sin insignias muestran su especie (`Ave`, `Pájaro`).

## Navegación y tema navideño

- En escritorio `.dropdown-menu` lleva `z-index: 4` para quedar por encima de la guirnalda y las luces del header en modo Navidad (`z-index` 2 y 3); así los submenús no quedan tapados.

## SEO

- FAQPage: Protocolo, Acoge y Voluntariado llevan 5 preguntas visibles con `<details class="faq-item">` y un único nodo `FAQPage` dentro del `@graph` existente (`https://www.gruponebak.net/<ruta>/#faq`); los textos del HTML y del JSON-LD coinciden. Donaciones no lleva FAQ ni `FAQPage`.
- Voluntariado: la página vive en `/hazte-voluntario/` (antes `/hazte-socio/`); `/hazte-socio/` es una página de redirección (`noindex,follow`) a la nueva URL fuera del sitemap. La imagen primaria del JSON-LD (`primaryImageOfPage`) es `assets/images/og/hazte-voluntario.jpg`.
- Donaciones: la imagen de Teaming es un banner rectangular 16:9 (1200×675) con el logo centrado sobre fondo de marca; usa `object-fit:cover` como el resto de imágenes de métodos de donación.
- Se inyectaron metadatos (canonical, Open Graph, Twitter Card, JSON-LD) en las paginas principales.
- Terminología: Grupo Nebak se describe como asociación (no protectora ni refugio). La definición oficial ("Somos una asociación dedicada al bienestar de los animales de la comarca del Bidasoa") se usa como texto de referencia en title/description, pie de página, JSON-LD y "Sobre Nebak"; se conserva "en Irún desde 2018". Los pies de página combinan la definición con "En Irún desde 2018.". El alias `protectora` se retiró de `ORIGEN_PROPIO` en `js/busqueda-publicaciones.js`.
- El prerender ahora incluye paginas institucionales y legales en `PAGINAS_FIJAS`.
- Pruebas SEO en `tests/seo-paginas.test.js` (locales).
- Sitemap y robots se generan en cada deploy.

## Accesibilidad

- Foco visible global con color solido `--brand-deep`; anillo de foco en componentes especiales (chips, enlaces de tarjetas, etc.) y `:focus-visible` en `summary` de FAQ. Las etiquetas `.tag` usan `--brand-deep` para mantener contraste.

## Adopciones: origen (Nebak / Ayuntamiento)

- En el inicio, el CTA del hero «Ver animales en adopción» baja al carrusel (`#animales-en-adopcion`). Los botones de gatos/perros/otros abren el modal `#adoptionPicker` directamente en el paso 2 de origen (`Propios` / `Ayuntamiento` / `Todos`), con opción de volver al paso 1 de especie. Al elegir origen navega a la pagina con `?origen=...` (con `Todos` va sin parametro). El modal reutiliza las clases `.form-modal`, bloquea el scroll y atrapa el foco.
- En las paginas de adopcion el origen es un chip mas del grupo `Perfil` (seleccion unica); el estado se refleja en la URL con `?origen=` mediante `history.replaceState`, sin recargar.
- `originOf()` (`js/main.js` y `js/post-template.js`) marca `ayuntamiento` si el post trae `origen`/`origin`/`procedencia`/`perfil`/`profile` o una etiqueta con `ayuntamiento`/`municipal`; cualquier otro caso se considera `nebak`.
- Insignias: `window.NebakBadges` (`js/main.js`) pinta `Ayuntamiento` (origen) y `Apadrinable` (`sponsor.available`) como `.badges .badge` en los listados de adopción, el carrusel del inicio, el listado de historias y la cabecera de la ficha. Se pintan aparte del `metaLine` para que se vean de un vistazo.
- Para que un animal salga en el filtro del ayuntamiento hay que etiquetarlo en el canal; `data/publicaciones.json` no se edita a mano.

## Formularios

- Validación propia accesible: `validarCampo`/`validarFormulario` muestran `.field-error` en español, marcan `aria-invalid="true"` y enlazan `aria-describedby`; se aplica en formularios estáticos, modal y chat. Los formularios sin `id` reciben uno único (`nebak-form-N`) para no duplicar IDs de error.
- Modo activo: `enabled: true` en `js/forms-config.js`.
- EmailJS: service `service_k6jkxaq`, plantilla unica `tpl_contacto_general`.
- reCAPTCHA v2 invisible (site key publica documentada en `local/CONFIDENTIAL.md`).
- 7 tipos canonicos: contacto-general, adopcion-animal, consulta-animal, acogida, voluntariado, socio, donaciones.
- Honeypot y limite de 5 envios por sesion/30 minutos en cliente.
- La secret de reCAPTCHA no se guarda en el repo; solo en EmailJS.
- Alta de voluntariado (`alta-voluntariado/`): flujo propio en dos pasos (DNI -> documento) con reCAPTCHA v2 invisible en ambos pasos; no pasa por EmailJS. Los enlaces de descarga salen de `VOLUNTARIADO_CURSO_PDF_URL` y `VOLUNTARIADO_COMPROMISO_PDF_URL` en GAS.
- En la fase de curso, el botón «Editar y firmar online» abre el editor interactivo del Manual de Formación Inicial (`js/formacion-voluntariado.js`, `NebakFormacionEditor`, estilos `.formed-*` en `css/main.css`): 13 páginas A4 a la izquierda (portada, índice, 11 secciones y glosario) y formulario a la derecha. La portada (nombre, fecha y firma dibujada) es obligatoria para activar la descarga y el envío; las notas por página y los checklists de las páginas 7 a 9 son opcionales y se imprimen en el PDF. Genera el PDF con html2canvas + jsPDF (cdnjs bajo demanda) y lo envía por `alta-voluntariado-subir-documento` con `tipo: formacion` y reCAPTCHA. No depende del PDF de Drive, por lo que el botón aparece siempre que haya documento en el enlace.
- El editor genérico `js/editor-pdf.js` y el endpoint `alta-voluntariado-documento` ya no se usan en el alta; el editor genérico sigue en `firma-contrato/`.
- En la fase de compromiso, el boton «Editar y firmar online» abre un editor interactivo propio (`js/compromiso-voluntariado.js`, estilos `.comped-*` en `css/main.css`); la descarga del documento y la subida manual se mantienen. El editor muestra documento y formulario en dos paneles con vista previa, validacion de DNI/NIE y domicilio, tutor/a si es menor, fechas, actividades, compensacion opcional, fecha y firmas (voluntaria y tutor/a). Genera el PDF con html2canvas + jsPDF (cdnjs bajo demanda) y lo envia por `alta-voluntariado-subir-documento` con reCAPTCHA; tambien se puede descargar. Las imagenes del documento estan en `assets/images/voluntariado/`. El domicilio se muestra en el documento con «calle» una sola vez: se quita del valor cualquier prefijo «Calle»/«C/»/«C.» (aunque venga repetido) y el marcador de ejemplo tampoco empieza por «calle».
- La compensación económica por gastos del documento de compromiso (apartado V.e) la define el gestor, no la persona voluntaria: se pide en el gestor al validar el curso y abrir la fase de compromiso (acción `validar-curso`), se guarda en `compensacion_gastos` y viaja en `alta-voluntariado-validar`/`alta-voluntariado-estado`. El editor la muestra como texto de solo lectura y carece de casilla/campo editables; si el backend no envía el dato, mantiene el comportamiento anterior.

## Firma del contrato de adopción

- Pagina publica `firma-contrato/`: pasos DNI/NIE -> codigo OTP por email -> elegir firma manual (descargar y subir PDF/foto) o firma online con el editor PDF (`pdf.js` + `pdf-lib`).
- El modelo del contrato se construye en el navegador con `js/contrato-textos.js` + `js/contrato-modelo.js` (copias de `admin-dashboard`) y el PDF sin firmar lo renderiza GAS con `generarPdfModelo`.
- Endpoints publicos en `Code.gs`: `contrato-firma-estado` (GET), `contrato-firma-dni`, `contrato-firma-reenviar`, `contrato-firma-documento`, `contrato-firma-verificar` y `contrato-firma-guardar`.
- El enlace personal nuevo es `https://www.gruponebak.net/firma-contrato/?token=...`; `iniciarFirmaContrato` usa `CONFIG.PUBLIC_WEB_BASE_URL`. La pagina antigua `firma.html` redirige en produccion y se mantiene en local para las pruebas.
- reCAPTCHA v2 invisible con la misma site key publica del sitio. El secreto se lee de `RECAPTCHA_SECRET_CONTRATO`; si falta, se usa `RECAPTCHA_SECRET_VOLUNTARIADO` y, si tampoco existe, se deja pasar.
- Limites: 5 intentos de OTP por codigo, 10 intentos de DNI, 8 envios de codigo por contrato y caducidad de 24 h.
- Tutor y aceptacion: si el contrato trae `f2_nombre`, la firma online pide tambien la firma del tutor (canvas propio) y la incluye en el PDF generado. La casilla «He leido y acepto la hoja de estipulaciones» es obligatoria antes de abrir el editor o subir el contrato manual. El guardado envia `f2_firma` y `terminos_aceptados` a `contrato-firma-guardar`.

## Paginas legales

- `politicas-de-cookies/` explica cookies y almacenamiento local: aviso informativo en `nebak-cookie-consent-v2` (sin cookies analíticas ni de marketing ni modal de opciones), fuentes propias en `assets/fonts/`, Google Maps, reCAPTCHA y EmailJS (estos dos solo al interactuar con formularios), Google Forms y enlaces a redes sociales.
- `data/publicaciones-home.json` es una copia ligera (sin contenido ni metadatos) que genera `scripts/exportar-datos.js` para la portada; está ignorada en git y el chat/secciones siguen usando `data/publicaciones.json`.
- `politica-de-privacidad/` detalla el tratamiento de datos: responsable, datos por canal, bases legales, Google Forms, destinatarios, transferencias, conservacion y derechos. Sustituye a `copia-de-politica-de-cookies/`, que redirige a la nueva ruta.
- El banner solo guarda la preferencia; no carga analitica ni marketing de terceros mientras no se activen.

## Busqueda y chat

- Carga diferida: `js/chat.js` (chat completo, `?v=1`) se carga al pulsar el botón; `js/busqueda-publicaciones.js` se carga solo al enfocar búsqueda o abrir el chat. Los HTML no incluyen la etiqueta del buscador; `js/main.js` expone `window.NebakCore` y el chat usa `window.NebakChat`.
- `js/busqueda-publicaciones.js` busca por campos y sinonimos con coherencia de especie.
- El chat (Nebi) es conversacional: entiende saludo, agradecimiento, peticion de ayuda y respuestas cortas (`si`, `no`, `vale`) sobre la ultima sugerencia.
- Busca con chips de filtro (todos, adopcion, gatos, perros, acogida, eventos, historias) y muestra tarjetas con portada, categoria y fecha.
- Solo sugiere formulario cuando no hay resultados o cuando la consulta lo pide; no muestra botones de formulario al abrir.
- Los formularios inline van por pasos (1/2, 2/2) con validacion por paso, Enter avanza, Atras/Cancelar y reinicio de la conversacion; `convState.gen` invalida respuestas pendientes.
- Estilos en una sola capa `.chat-*` de `css/main.css` para escritorio, tablet (720-1023 px) y movil (hasta 320 px), con hoja inferior y safe-area.
- Limites conocidos: busqueda por palabras, sin tolerancia a errores tipograficos ni semantica.

## Estado operativo pendiente

- Subir `WebPublicaciones.gs` + `Code.gs` a GAS y configurar propiedades del script.
- Verificar disparo E2E: publicar en el gestor y ejecutar `pages.yml` en menos de 5 min.
- Confirmar que `main` es la unica canonica indexable.
- Activar apadrinamiento (decision D2).
- Revisar anualmente la rotacion de claves de reCAPTCHA.
- Configurar `RECAPTCHA_SECRET_VOLUNTARIADO` en Apps Script para verificar los tokens del alta publica de voluntariado; sin ella la verificacion se omite y solo queda el aviso en el log.

## Decisiones clave

- R1: `main` usa `?endpoint=publicaciones&status=en_acogida` como puente; `animales-publicos` mantiene `type=animal`.
- El cliente prefiere datos estaticos y usa GAS solo como fallback.
- Cron de deploy reducido a cada 6 horas en plan (ver documentacion previa); deploy inmediato al publicar.
- No reescribir historial de Git para credenciales expuestas; se rota la credencial.

## Licencias de imagenes

- `assets/images/nueva/accion-casetas-v2.webp`: Pexels 36782802 (Ozgur Akdeniz), licencia Pexels. Comprobada contra el original de Pexels (misma fotografia, recorte propio). El EXIF "All Right Reserved" es el aviso de camara; la licencia Pexels permite el uso comercial.
- `assets/images/nueva/accion-rescate-v2a.webp`: Pexels, sesion de Dominik Gryzbon en Trinidad (serie con 30556344), licencia Pexels.
- `assets/images/nueva/colabora-voluntariado.jpg`: Pexels 11683916 (Mia X), licencia Pexels. Sustituye a la foto del comedero con logo de Chewy.
- `assets/images/nueva/hero-cuidado.jpg` y su recorte `assets/images/og-portada.jpg`: Pexels 46024 (Snapwire), licencia Pexels. Comprobado por dimensiones (1400x824) y comparacion visual con el original.
- `assets/images/og/*.jpg`: recortes 1200x630 de las imagenes que ya usaba cada pagina (ver ficha de cada archivo de origen).
- Licencia Pexels: uso gratuito, incluido comercial, sin atribucion obligatoria (https://www.pexels.com/license/).
- Pendiente: confirmar el origen del resto de fotos del rediseno (aspecto de banco, sin registro).

## Seguridad

- No guardar tokens, contrasenas ni IDs sensibles en el repositorio.
- `.env` y equivalentes deben permanecer ignorados.
- Las pruebas y datos confidenciales quedan fuera de Git.
- Publicar o retirar una ficha de prueba puede disparar deploy.

## Archivos obsoletos eliminados

- `docs/*` (consolidado aqui).
- `README.md` y `PENDIENTES.md` (consolidados).
- `data/animal-posts.json` y `data/blog-list.json` (no referenciados).
- `tests/` ya no se versiona (solo local).

## Referencias rapidas

- Auditoria chat/formularios: consolidada en este archivo (ver secciones).
- Endpoint y SEO: ver plan historico en memoria; el contrato unificado de publicaciones sigue siendo el objetivo.
- Plantillas EmailJS: una plantilla unica con variables documentadas en `formularios-recaptcha-emailjs` (historico).
