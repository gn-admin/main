# CHANGELOG.md - Grupo Nebak

Historial resumido del proyecto. Ordenado de mas reciente a mas antiguo.

## 2026-12-30

- Firma de contrato · Descarga del contrato firmado: al terminar la firma (editor online o archivo subido) la tarjeta final muestra el botón «Descargar contrato firmado» con el mismo archivo enviado. El correo de confirmación adjunta el PDF firmado cuando el documento es PDF (las fotos de papel no se adjuntan). Versión: `firma-contrato.js?v=5`.
- Inicio · Adopción: se restaura el modal `#adoptionPicker` en portada (se había retirado en la auditoría del 24 dic). El CTA «Ver animales en adopción» del hero mantiene el desplazamiento al carrusel; los botones «Ver gatos/perros/otros en adopción» abren el paso de origen (`Propios`, `Ayuntamiento` o `Todos`) y navegan con `?origen=nebak|ayuntamiento` (o sin parámetro con `Todos`). El modal conserva la vuelta a la selección de especie, el cierre por Escape/fondo y la atracción de foco.

## 2026-12-27

- Alta de voluntariado · Curso: el editor genérico de PDF se sustituye por el Manual de Formación Inicial interactivo (`js/formacion-voluntariado.js`, `NebakFormacionEditor`): a la izquierda las 13 páginas A4 del manual (portada, índice, 11 secciones y glosario) y a la derecha el formulario. La portada (nombre, fecha y firma dibujada) es obligatoria para activar «Descargar PDF» y «Enviar documento firmado»; nombre y fecha se precargan. Cada página admite notas opcionales y las páginas 7, 8 y 9 checklists, que se reflejan al instante en el documento y se imprimen en el PDF; pulsar un hueco o una casilla del documento lleva a su campo. El PDF se genera con html2canvas + jsPDF (13 páginas, ~2,1 MB) y se envía con `alta-voluntariado-subir-documento` (`tipo: formacion`) y su reCAPTCHA. «Editar y firmar online» queda visible en la fase de curso aunque el enlace sea una carpeta de Drive (el manual ya no depende del PDF de Drive). Se retiran `editor-pdf.js` y el bloque `#pdfEd` de `alta-voluntariado/index.html` (siguen en `firma-contrato/`). Estilos nuevos `.formed-*` en `css/main.css`. El recorrido de Playwright (`tests/voluntariado-playwright.js`) cubre compromiso y curso, incluida la descarga. Versiones: `main.css?v=65`, `formacion-voluntariado.js?v=1`, `alta-voluntariado.js?v=10`.
- Alta de voluntariado · Compromiso: la compensación económica por gastos (apartado V.e) ya no la escribe la persona voluntaria. La define el gestor al validar el curso y abrir la fase de compromiso; el backend la guarda en la ficha y la envía en `alta-voluntariado-validar`, y el editor la muestra como texto de solo lectura. Si el backend no envía el dato, el editor mantiene el campo anterior. Versiones: `main.css?v=64`, `compromiso-voluntariado.js?v=4`, `alta-voluntariado.js?v=9`.
- Historias: rediseño de la sección pública en cuatro categorías (Finales felices, Recuerdos, Prensa y Otros, que agrupa Eventos y Otras historias). El submenú y el footer enlazan a `/historias/finales-felices/`, `/historias/recuerdos/`, `/historias/prensa/` y `/historias/otros/`; `/historias/` redirige directo a `/historias/otros/` y `/historias/eventos/` y `/historias/otras-historias/` redirigen a `/historias/otros/` con `noindex,follow` (fuera del sitemap). Finales felices muestra la galería de adoptados con nombre y tipo de animal, debajo un carrusel de animales en adopción (`PublicacionesAPI`/`pickCarouselAnimals`) y un banner «Puedes adoptar gatos, perros, otros…» con botones `data-species-to` que abren `#speciesOriginModal` (Propios, Ayuntamiento y Todos). `HistoriasAPI` incluye la sección `adoptados`; `storyKind()`/`storyType()` separan `evento` y `other` en `js/blog-render-index.js`, `js/home.js` y `scripts/home-stories.js`; el home mantiene eventos, recuerdos y prensa. En `scripts/prerender.js` los `final_feliz` (solo galería, sin slug) no generan ficha y `/historias/eventos/` se sustituye por `/historias/otros/` en `PAGINAS_FIJAS`. Se restaura el modal `#storiesPicker` en portada con las cuatro categorías. Versiones: `main.css?v=63`, `blog-api.js?v=9`, `blog-render-index.js?v=15`, `blog-render.js?v=10`, `post-template.js?v=45`, `home.js?v=20`.
- Alta de voluntariado · Compromiso: la descarga del documento y la subida manual se mantienen; lo que cambia es el editor de PDF de la fase. El botón «Editar y firmar online» abre un editor interactivo propio (`js/compromiso-voluntariado.js?v=3`): documento a la izquierda y formulario a la derecha, con vista previa en tiempo real. Valida DNI/NIE y domicilio español, pide datos y firma de padre, madre o tutor/a si la persona es menor, fechas (o texto libre), actividades, compensación opcional y fecha de firma; dibuja las firmas en pantalla y muestra el progreso por apartados. Al completarlo genera el PDF con html2canvas + jsPDF (cargados bajo demanda desde cdnjs) y lo envía al servidor con `alta-voluntariado-subir-documento` y su reCAPTCHA («Enviar documento firmado»); también permite descargarlo. Los campos de nombre, DNI y domicilio se precargan con los datos del alta. La fase de curso mantiene el editor anterior (`editor-pdf.js`). Imágenes del documento en `assets/images/voluntariado/`. Estilos nuevos en `css/main.css` (`.comped-*`). El domicilio se muestra con «calle» una sola vez: se quita el prefijo «Calle»/«C/»/«C.» (aunque venga repetido) del valor y del marcador de ejemplo. Al recibir el documento, la tarjeta de confirmación se acerca a la vista y recibe el foco (también en móvil). Se corrigen dos iconos «＋» que salían con caracteres corruptos en el alta (`alta-voluntariado/index.html`). Versiones: `main.css?v=63`, `alta-voluntariado.js?v=8`, `compromiso-voluntariado.js?v=3`.

## 2026-12-25

- Listados de adopción: se retiran los filtros «Cachorros», «Adultos / Senior» y «Necesidades especiales» de gatos, perros y otros; quedan «Todos», «Propios», «Ayuntamiento» y «Urgente». Las insignias de las tarjetas no cambian. Versión: `main.js?v=50`.
- Voluntariado: la página pasa a `/hazte-voluntario/` (canonical, Open Graph, JSON-LD y enlaces del menú actualizados) y `/hazte-socio/` redirige a la nueva URL para evitar confusión con la cuota de socio/a. La imagen primaria del JSON-LD (`primaryImageOfPage`) se renombra a `assets/images/og/hazte-voluntario.jpg`.
- Donaciones: se retira la sección de preguntas frecuentes y el nodo `FAQPage` del JSON-LD (se mantiene el `WebPage`). La imagen de Teaming pasa a un banner rectangular 16:9 (1200×675, `?v=4`) para igualarse al resto de métodos de donación.
- Listados prerenderizados: `scripts/prerender-listados.js` inyecta tarjetas estáticas (adopción e historias, incluidas Finales felices) entre marcadores `<!-- listado:start -->` / `<!-- listado:end -->` en las 7 páginas de listado; el cliente sigue filtrando y ordenando, y la inyección solo se ejecuta en el prerender real (no en `--dry` ni `--fixture`). Si falla la carga de datos en cliente, se conservan las tarjetas estáticas. Las historias se alinean con `HistoriasAPI`: no se incluyen publicaciones de categorías ajenas (como `Adoptados` sin `final_feliz`). Los `noscript` de los listados indican que solo los filtros y la búsqueda necesitan JavaScript.
- Preguntas frecuentes: se añaden 5 preguntas visibles con `<details>` y un nodo `FAQPage` dentro del `@graph` existente en Protocolo, Acoge y Voluntariado, con los mismos textos en HTML y JSON-LD.
- Accesibilidad: foco global sólido con `--brand-deep`, anillo de foco en componentes especiales, `.tag` con contraste corregido y validación propia en español (`aria-invalid`, `aria-describedby`, `.field-error` y `role="alert"`) en formularios estáticos, modal y chat; el chat mantiene su validación por pasos.
- Carga diferida y minificación: el chat se extrae a `js/chat.js` y se carga al pulsar el botón; `busqueda-publicaciones.js` se carga al enfocar la búsqueda o abrir el chat (se retira de todos los HTML); `scripts/minificar.js` minifica CSS y JS en el deploy antes de `check-links.js`. Se corrige `raizRelativa()` para rutas absolutas (404) y se evita duplicar IDs de error en formularios sin `id`.
- Versiones: `main.css?v=61`, `main.js?v=49`, `blog-render-index.js?v=14`, `chat.js?v=1`.

## 2026-12-24

- Ajustes de auditoría web: `404.html` usa rutas absolutas para funcionar en cualquier ruta anidada y `scripts/check-links.js` resuelve esas rutas contra la raíz del sitio; los formularios ya no precargan EmailJS/reCAPTCHA en todas las visitas (solo al interactuar con un formulario); el breadcrumb JSON-LD de las fichas enlaza a su sección real (Finales felices, Prensa, Recuerdos o Eventos); el aviso de cookies pasa a ser informativo, sin modal ni opciones, y la política se actualiza; el logo del JSON-LD usa `logo-grande.jpg` (640×640 con `width`/`height`); las fuentes Inter y Montserrat se sirven desde `assets/fonts/` y se retiran Google Fonts y sus orígenes de la CSP; la portada consume `data/publicaciones-home.json` (generado en cada exportación e ignorado en git) y no repinta las historias ya prerenderizadas; el footer enlaza directamente a `/historias/eventos/`. Se corrigen los textos fijos «Irun» → «Irún» y `scripts/exportar-datos.js` unifica el topónimo en los textos exportados respetando «Hoy por Hoy Irun», «Radio Irun» y «Nebak Radio Irun». Versiones: `main.css?v=60`, `main.js?v=48`, `publicaciones-api.js?v=16`, `home.js?v=19`, `blog-render.js?v=9`, `firma-contrato.js?v=4`.
- Galería en mosaico · Ancho y alineación: en escritorio la sección de galería y su mosaico ocupan el mismo ancho que las demás secciones y se alinean a su borde izquierdo; se eliminan el límite de 1000 px (760 px con una sola pieza) y el centrado automático. El diseño del mosaico y su orden no cambian. Versión: `main.css?v=59`.

## 2026-12-22

- Galería en mosaico · Tamaño y armonía: el mosaico de las fichas se limita a 1000 px de ancho y se centra en escritorio (760 px si hay una sola pieza), con el título «Galería» alineado a su borde. Las fotos bajan de tamaño (3 columnas de 324 px y filas de 2 de 493 px, antes 379 y 574 px) y las galerías de 2 piezas pasan de formato vertical 4:5 a 4:3. Cada número de piezas se reparte sin huecos: 2 y 4 en filas de 2; 3 y 6 en filas de 3; 5 con 3 arriba y 2 centradas abajo; en el mosaico expandido, la fila final de 1 o 2 piezas se centra con el mismo tamaño. En móvil, las galerías de 4 piezas ya no dejan una celda vacía y las de 2 usan 4:5. Versión: `main.css?v=58`.
- Galería en mosaico · Orden mezclado de fotos y vídeos: la galería de fichas y recuerdos ordena fotos y vídeos por `order` en una sola lista. Un vídeo con `order` se coloca entre las fotos que le tocan (p. ej. `0.5` va después de la primera foto); sin `order` queda al final, como antes. Las publicaciones antiguas se ven igual. El visor ampliado sigue el mismo orden. Versión: `post-template.js?v=44`.
- Galería en mosaico · Botón «+N · Ver galería»: ahora muestra todas las piezas que faltan en el propio mosaico y luego desaparece (antes abría el visor ampliado). En móvil, si el total es impar, la última pieza ocupa las dos columnas; en escritorio, si el resto es 1, ocupa dos de las tres columnas. El texto y la etiqueta accesible del botón indican que muestra los elementos restantes. Versiones: `main.css?v=57`, `post-template.js?v=43`.
- Galería en mosaico · Móvil (390 px): los vídeos verticales (TikTok, Instagram) ya no ocupan dos columnas como una franja 16:9. Quedan en su celda con formato 4:5, ocupan la celda libre junto a la última foto y la miniatura de la foto ya no se estira por el pie de foto de la vecina (cada pieza conserva su proporción). En escritorio el vídeo vertical mantiene la proporción 4:3 del resto de piezas. Versión: `main.css?v=57`.
- Recuerdos · Tipo de recuerdo: en el gestor, el formulario de recuerdos añade la casilla «Es un recuerdo por un evento o momento que salió bien». El canal público envía el atributo `recuerdoTipo` (`evento` o `fallecimiento`; por defecto `fallecimiento`). En la ficha, los recuerdos de evento muestran el epígrafe «Así lo vivimos» y los de fallecimiento mantienen «Siempre en el recuerdo». La descripción de `/historias/recuerdos/` y sus metadatos pasan a ser neutros (sin dar a entender que todos son por fallecimiento). El recuerdo «Así vivimos nuestra primera Pop-Up de Adopciones» queda marcado como evento. Versiones: `post-template.js?v=42`.
- Galería ampliada (visor): se corrige el desajuste de flechas y contenido en escritorio, tablet y móvil. La zona de la galería ya no se ensancha más que el diálogo; las flechas quedan dentro de los bordes y la foto o el vídeo se centra y se ajusta al espacio disponible. Versión: `main.css?v=56`.

## 2026-12-21

- Recuerdos · Galería: los recuerdos pasan a usar el mismo esquema de galería que las fichas de animales (mosaico con fotos y vídeos integrados en una sola galería, visor ampliado mixto, límite de 6 piezas con botón «+N · Ver galería»). Los audios mantienen su bloque propio. Versiones: `post-template.js?v=41`.
- Fichas de animales · Galería: la galería de fotos pasa del carrusel al mosaico de recuerdos (2 columnas en móvil, 3 en escritorio, con visor ampliado). Los vídeos de la ficha se integran como piezas de la misma galería: miniatura con botón de reproducción para YouTube (miniatura automática), Vimeo, TikTok, Instagram (reels y publicaciones) y vídeos propios (Drive o archivo directo mp4/webm/mov), y enlace externo para TikTok corto u otros; el visor ampliado reproduce el vídeo y comparte navegación con las fotos. Si la galería tiene más de 6 piezas, solo se muestran 5 más un botón «+N · Ver galería» que abre el visor con todas (así la ficha no crece en exceso). Los audios (p. ej. Cadena SER) mantienen su bloque propio. Versiones: `main.css?v=56`, `post-template.js?v=40`.
- Descripciones de publicaciones: el saneado del canal publico (Apps Script, `WebPublicaciones.gs`) conserva ya las etiquetas y estilos inline habituales del gestor (`div`, `span`, `article`, `aside`, `h1`, `mark`, `dl/dt/dd`, `section` y propiedades como `background-color`, `box-shadow`, `font-family`, `grid`, `transform`, `transition`, `max-width`, etc.). Se mantienen las restricciones de seguridad: sin `script`/`style`/`iframe`/formularios, sin eventos `on*`, sin `url()`, `expression()`, `!important` ni posicionamiento. Los estilos de las descripciones existentes se aplican de nuevo en la web sin tocar el HTML guardado.
- Backend Apps Script: version 374 activa en GN-Backend. El siguiente deploy de Pages actualiza `data/publicaciones.json` y las fichas prerenderizadas.

## 2026-12-19

- Inicio: se retiran del hero los pills «Adopción responsable», «Control de colonias felinas (CES)» y «Casas de acogida»; se mantiene el botón «Ver eventos e historias» que baja a `#eventos-e-historias`.
- Inicio · Eventos e historias: sección rediseñada antes de las fichas de animales, con tarjetas responsive (4 columnas en escritorio, 2 en tablet y 1 horizontal en móvil) y un máximo de 4 publicaciones: la destacada de Eventos, Recuerdos y Prensa o, si no hay, la más reciente de cada categoría; el resto de huecos se completa con las mejores restantes.
- Inicio · Ver más historias: el botón abre un modal accesible para elegir categoría (Eventos, Recuerdos, Prensa y Finales felices), con cierre por botón, fondo o tecla Escape.
- Versiones de assets: `main.css?v=48`, `home.js?v=17`.
- Historias: el menú principal «Historias» pasa a ser un desplegable con Eventos, Recuerdos, Finales felices y Prensa. Cada opción abre su pantalla en modo listado con filtros (salvo Finales felices); se retira «Otras historias» y `/historias/` redirige a `/historias/eventos/`.
- Finales felices: galería sin filtros con imagen, título y tipo de animal (`animalType`); se elimina el carrusel y el bloque introductorio largo.
- Inicio: el botón de la sección «Eventos e historias» pasa a «Ver eventos» y enlaza a `/historias/eventos/`; `home.js?v=16`.
- Las pantallas de categoría ya no muestran el bloque de «¿Quieres adoptar o acoger?» y el panel de filtros aparece desde el primer render (sin animación de entrada).
- Versiones de assets: `main.css?v=47`, `blog-render-index.js?v=13`, `post-template.js?v=36`. El sitemap deja de incluir `/historias/` y `/historias/otras-historias/`.
- Terminología: Grupo Nebak se describe como asociación (no protectora ni refugio). Se sustituye "protectora"/"refugio" por "la asociación"/"Grupo Nebak" en textos visibles, metas, JSON-LD, pies de página y plantillas. Se aplica la definición oficial ("Somos una asociación dedicada al bienestar de los animales de la comarca del Bidasoa") en `index.html` y `sobre-nebak/`, conservando "en Irún desde 2018". Se actualizan `js/contrato-textos.js`, `js/post-template.js`, `data/blog-posts.json` y `data/config-publica.json`. En `admin-dashboard` se actualizan `WebPublicaciones.gs` (prompts, `defaultDescription`, origen) y `src/js/web.js`.

## 2026-12-18

- Inicio: la sección «Eventos e historias» sube antes de «Conoce a quienes buscan hogar o acogida» y muestra como máximo 3 publicaciones recientes (eventos, recuerdos, otras historias y prensa).
- Inicio: el hero añade el botón «Ver eventos e historias» que baja a la sección `#eventos-e-historias` de la propia página.
- Inicio: las pills del hero («Adopción responsable», «Control de colonias felinas (CES)», «Casas de acogida») quedan comentadas en `index.html` para poder recuperarlas más adelante; el CSS se mantiene.
- Versiones de assets: `home.js?v=15`.

## 2026-12-17

- Prensa: nueva categoría pública «Prensa» para entrevistas, reportajes y apariciones en medios (como la entrevista de Cadena SER). En el gestor, el formulario de recuerdos permite elegir entre «Recuerdos» y «Prensa»; la entrevista de Cadena SER pasa a categoría «Prensa».
- Historias por categorías: la pantalla principal de Historias es ahora un menú de tarjetas (Eventos, Recuerdos, Finales felices, Otras historias y Prensa) que abre una subpantalla por categoría en `/historias/<categoria>/`. Cada subpantalla tiene su título, descripción corta y, justo debajo, el banner de adoptar o acoger. Eventos, Recuerdos, Otras historias y Prensa usan un listado al estilo de las adopciones con búsqueda, orden y rango de fechas. Finales felices muestra una descripción más larga del motivo de la pantalla y un carrusel de fotos con título.
- Finales felices en datos estáticos: `exportar-datos.js` añade los finales felices del endpoint `finales-felices-publicos` a `data/publicaciones.json`; `PublicacionesAPI` y `HistoriasAPI` los cargan en su propia sección. Las rutas relativas de datos y scripts se adaptan a subcarpetas de dos niveles.
- Versiones de assets: `main.css?v=45`, `main.js?v=44`, `data-source.js?v=8`, `publicaciones-api.js?v=15`, `blog-api.js?v=8`, `home.js?v=14`, `blog-render-index.js?v=11`, `post-template.js?v=34`.
- Inicio: «Eventos e historias» incluye también las publicaciones de «Otras historias» (como la entrevista de Cadena SER), además de eventos y recuerdos. Botón «Ver todas las historias».
- Historias: pantalla única reorganizada sin pestañas ocultas. Arriba hay un menú de tarjetas de categoría (Eventos, Recuerdos, Finales felices y Otras historias) con descripción y número de publicaciones; las categorías vacías se ven apagadas. Debajo se apilan las secciones con contenido, con filtros solo cuando hay más de una publicación. Los accesos de adoptar/acoger pasan al final. Versiones: `main.css?v=44`, `home.js?v=13`, `blog-render-index.js?v=10`.
- Formularios: verificado que todos los formularios públicos usan reCAPTCHA v2: modal de contacto, formulario incrustado de Contacto, formularios del chat, alta de voluntariado y firma de contrato (DNI, OTP, reenvío y guardado).
- Publicaciones: eventos y recuerdos tienen estética propia y ya no parecen ficha de animal. Los eventos usan cabecera con insignia «Evento», bloque destacado con fecha, hora y lugar, y el epígrafe «Sobre el evento»; los recuerdos usan cabecera y cuerpo en tono cálido con tipografía serif y el epígrafe «Siempre en el recuerdo». Las historias (incluida la entrevista de categoría «Historias») mantienen la plantilla de historia. La imagen de la cabecera se posiciona en absoluto para que una portada vertical no alargue la cabecera. Versiones: `main.css?v=43`, `post-template.js?v=33`.
- Eventos en Inicio e Historias: la clasificación por tipo prioriza la categoría sobre el título, así un evento con «adopción» o «adopciones» en el título se muestra en la sección de eventos y en la pestaña Eventos. `HistoriasAPI` suma la sección `eventos` del canal al feed de Historias.
- Historias: las publicaciones con categoría «Historias» se muestran en la pestaña «Otras historias» y ya no dependen del título. La ficha incrusta el audio con reproductor oficial de Cadena SER (iframe) y la CSP de la ficha permite `https://cadenaser.com` en `frame-src`. Los eventos, recuerdos e historias con galería o audio mantienen la plantilla de historia («La historia») y no la de ficha de animal. La cabecera de historia crece con el contenido para que los títulos largos no se recorten, con una sombra suave en el título.
- Navegación en escritorio: los submenús desplegables quedan por encima de la guirnalda y las luces de Navidad, que ya no tapan sus opciones.
- Listados de adopción: la insignia «Necesidades especiales» y su filtro salen solo de la etiqueta del animal, de `health.specialNeeds` o de términos médicos concretos (ciego, tuerto, neuronal, discapacidad, parálisis, epilepsia). Ya no se activan por palabras genéricas como «cuidados» o «momentos especiales»; las aves vuelven a mostrar su especie («Ave», «Pájaro») en la tarjeta.
- Fichas de animales en móvil: «También te puede interesar» pasa a carrusel horizontal con flechas, puntos y avance automático (como el carrusel del inicio) en pantallas de hasta 719 px; en escritorio se mantiene la rejilla de 4 columnas. Se aplica a perros, gatos y otros, tanto en la ficha SPA como en las páginas estáticas del prerender. Se pausa al pasar el ratón o al enfocar y respeta `prefers-reduced-motion`.
- Versiones de assets: `main.css?v=44`, `main.js?v=43`, `home.js?v=13`, `blog-render-index.js?v=10`, `blog-api.js?v=7`, `post-template.js?v=33`.

## 2026-12-16

- Formularios: pulsar un campo dentro de un formulario incrustado ya no abre el modal de contacto; solo los disparadores explícitos (`data-open-form`) lo abren.
- Publicaciones: el detalle usa el mismo ancho de contenedor que las páginas principales (sin límite de 860 px).
- Fichas de animales: al final se muestra «También te puede interesar» con otras publicaciones de la misma especie, priorizando las más antiguas; se renderiza también en las fichas estáticas del prerender.
- Inicio: la marquesina de nombres limita a 8 chips repartidos por especie (al menos uno de cada especie disponible) para evitar que el bucle vaya demasiado rápido.
- Inicio: el bloque «Eventos e historias» solo muestra eventos y recuerdos (sin finales felices ni fichas de animales), ordenados por fecha más reciente y con un máximo de 4.
- Inicio: el carrusel de animales prioriza los urgentes, después muestra el más reciente de cada especie y completa hasta 10 con los más recientes.
- Versiones de assets: `main.css?v=38`, `main.js?v=42`, `post-template.js?v=29`, `blog-render.js?v=8`, `home.js?v=10`.

## 2026-12-15

- Firma del contrato (`firma-contrato/`): si el contrato tiene `f2_nombre`, el modo online muestra un recuadro para la firma del tutor y la incorpora al PDF. La casilla obligatoria «He leído y acepto la hoja de estipulaciones del contrato de adopción» se valida antes de abrir el editor y antes de subir el contrato manual. El guardado envia `f2_firma` y `terminos_aceptados` al backend.
- Versiones de assets: `main.css?v=34` en la pagina de firma, `firma-contrato.js?v=3`.

## 2026-12-14

- Publicaciones: insignias `Ayuntamiento` y `Apadrinable` en las tarjetas de los listados de adopción, el carrusel del inicio, el listado de historias y la cabecera de la ficha. Se calculan en `window.NebakBadges` (`js/main.js`) según el origen y `sponsor.available`.
- Inicio: al pulsar `Ver animales en adopción` (hero) o los botones de gatos/perros/otros se abre un modal accesible: primero especie y después origen (`Propios` / `Ayuntamiento` / `Todos`). Al confirmar lleva a la página con `?origen=...`; sin JavaScript los botones siguen siendo enlaces normales al listado.
- Paginas de adopcion: el grupo de chips de `Perfil` incluye ahora `Propios` y `Ayuntamiento`; el filtro y la URL (`?origen=`) se sincronizan sin recargar, y el chip vuelve a `Todos` al pulsar de nuevo.
- `js/main.js`: `originOf()` detecta el origen por campos (`origen`, `origin`, `procedencia`, `perfil`, `profile`) o etiquetas con `ayuntamiento`/`municipal`; el resto se considera propio de la asociación. Las fichas del ayuntamiento muestran la insignia `Ayuntamiento`.
- `js/post-template.js`: el `metaLine` de las fichas marca `Ayuntamiento` cuando corresponde (cliente y prerender comparten plantilla).
- Mensaje de listado vacio con filtro activo: invita a volver a `Todos` en lugar de mostrar el texto generico.
- Navidad: acento sutil en los chips de origen activos y en las tarjetas del modal dentro de `body.xmas` (sin cambios en `js/navidad.js`).
- Versiones de assets: `main.css?v=33`, `main.js?v=37`, `home.js?v=5`, `blog-render-index.js?v=4`, `post-template.js?v=27`.

## 2026-12-13

- Decoracion navideña opcional en todo el sitio (nieve, guirnaldas con bolas, luces, gorro en el logo y en el chat, franja de caramelo y felicitacion en el footer). Se desactiva con `prefers-reduced-motion` y al imprimir.
- Nuevo `js/navidad.js` con control por `?navidad=1`, `?navidad=0` y `?navidad=auto` (se recuerda en el navegador).
- Chat: el avatar usa el logo de Nebi (`assets/images/nebi.svg`) y cambia a `nebi-navidad.svg` cuando el tema navideño está activo; `js/navidad.js` sincroniza el logo al aplicar el tema.
- La preferencia local de Navidad queda ligada al `NAVIDAD_MODE` del despliegue, para que un cambio global no quede tapado por el navegador.
- Tema global para el despliegue: `scripts/build-tema.js` genera `js/tema-config.js` desde `NAVIDAD_MODE` (.env local o variable de repositorio de GitHub Actions). Cambiar la variable y desplegar (o esperar al cron horario) cambia el front sin tocar codigo. `workflow_dispatch` admite el input `navidad`.
- Chat: usa la altura real del aviso de cookies (`--chat-cookie-space`) en todos los anchos, sin hueco fijo de 6.5rem.
- Chat sin aviso visible: la clase `has-cookie` ahora depende de la altura medida del banner (no solo de mostrarlo/ocultarlo), así que si una extension o un CSS lo ocultan el boton vuelve a su sitio; el valor de respaldo baja a 1rem.
- Footer: sin margen superior ni `padding-bottom` del aviso de cookies; `body` en columna flex y `html` en blanco para que no quede una franja de fondo al final de las paginas.
- Header sticky restaurado: se quita `overflow-x` de `body` (el recorte queda en `html`).
- Firma del contrato: corregidos los radios del paso 3, que el reset global de `input` estiraba a un 100% y empujaba el texto fuera de la tarjeta en escritorio y movil.

## 2026-12-12

- Firma del contrato de adopcion en la web publica (`firma-contrato/`): flujo en tres pasos (DNI/NIE -> codigo por email -> firma). Tras verificar se puede descargar el contrato para firmarlo a mano y subir el PDF o una foto, o abrirlo en el editor PDF y firmarlo online.
- El correo inicial solo lleva el enlace; el codigo se genera y se envia al introducir el DNI en la pagina, para que el primer codigo no quede invalidado por el paso siguiente.
- El reenvio del codigo exige el email del contrato y que coincida con el DNI del adoptante; los intentos de DNI/codigo y los envios de correo quedan limitados en el servidor.
- reCAPTCHA v2 invisible en DNI, reenvio, verificacion y guardado. El backend usa `RECAPTCHA_SECRET_CONTRATO` y, si no existe, `RECAPTCHA_SECRET_VOLUNTARIADO`.
- Nuevos endpoints publicos de Apps Script: `contrato-firma-estado`, `contrato-firma-dni`, `contrato-firma-reenviar` y `contrato-firma-documento`; `contrato-firma-verificar` acepta DNI + OTP y `contrato-firma-guardar` acepta el PDF editado online o un archivo subido, ademas del modo legado con `firma`.
- Los enlaces nuevos apuntan a `https://www.gruponebak.net/firma-contrato/?token=...`. La pagina antigua `firma.html` redirige en produccion al flujo nuevo (en local sigue disponible para las pruebas).
- Requiere desplegar `Code.gs` en Apps Script y publicar la web antes de enviar enlaces nuevos.

## 2026-12-11

- Alta de voluntariado: el documento de la fase (curso o compromiso) se puede editar y firmar online sin descargarlo antes. El botón «Editar y firmar online» abre un editor a pantalla completa con texto, imagen, firma, tick y X; el resultado se descarga o se envía directamente con el mismo flujo de subida y reCAPTCHA.
- El PDF se pide al Web App (`alta-voluntariado-documento`) en base64, reutilizando el supertoken y el DNI ya verificados. El editor carga pdf.js y pdf-lib bajo demanda desde cdnjs y usa la paleta verde de la marca.
- Requiere desplegar en Apps Script los cambios de `Code.gs` y `Voluntarios.gs` (nuevo endpoint) antes de publicar la web.

## 2026-12-09

- Inicio: la marquesina y el carrusel de animales incluyen también las especies de «otros en adopción» (no solo perros y gatos). Los animales se combinan por turnos entre secciones para que las otras especies aparezcan pronto.
- En la marquesina, los animales que no son perro ni gato usan el icono genérico de huella (🐾).
- Fichas de «otros en adopción»: el enlace «Volver» apunta a `otros-en-adopcion/` (antes caía en historias) y la ficha se renderiza con el formato de animal en adopción.
- Acogida: el formulario propio de `acoge/` se sustituye por un botón al formulario oficial de Google Forms.
- Chat: se elimina el formulario de acogida y se ofrece el enlace oficial; el voluntariado pasa a mostrar los tres pasos del alta (solicitud, curso y compromiso) y el enlace a su formulario oficial.
- Historias: los grupos (`animal_grupo`) dejan de tener un apartado propio y aparecen como una historia más del mismo feed, con su etiqueta «Grupo». En el texto de ayuda se añade el acceso a «Otras especies» de adopciones.

## 2026-12-04

- Alta de voluntariado rediseñada en dos pasos: primero se pide siempre el DNI/NIE y la comprobación se hace al enviar; si es correcta, se muestra solo el formulario para subir el documento de la fase (curso o compromiso).
- El enlace de descarga del documento de la fase se muestra dentro del paso de subida, con texto adaptado a si es una carpeta de curso o un documento de compromiso.
- reCAPTCHA v2 invisible en la comprobación del DNI y en la subida del documento. El backend puede verificar el token con la propiedad `RECAPTCHA_SECRET_VOLUNTARIADO`; si no está configurada, el alta sigue funcionando y queda registrado el aviso.
- La subida muestra el botón solo cuando hay un archivo seleccionado y confirma con una tarjeta de documento recibido.
- Política de privacidad trasladada a `politica-de-privacidad/`; la ruta antigua `copia-de-politica-de-cookies/` redirige a la nueva y todos los enlaces internos apuntan ya a `politica-de-privacidad/`.
- Política de privacidad y política de cookies reescritas con contenido diferenciado y detallado: datos tratados, bases legales, Google Forms, destinatarios, transferencias, conservación y derechos en privacidad; cookies, almacenamiento local, terceros, duración y gestión de preferencias en cookies.
- El aviso de cookies ahora distingue cookies necesarias de analíticas y marketing; el consentimiento se sigue guardando en `localStorage` (`nebak-cookie-consent-v2`).

## 2026-12-01

- Chat Nebi reescrito: conversacion con respuestas cortas, busqueda con filtros, sugerencia de formulario solo sin resultados y formularios inline por pasos con validacion, Atras/Cancelar y reinicio.
- Una sola capa de estilos `.chat-*` en `css/main.css`, responsive en escritorio, tablet y movil (320 px) y sin duplicados.
- La ficha muestra `En acogida` cuando el animal tiene una acogida activa.

## 2026-11-28

- Inyeccion de metadatos SEO en todas las paginas principales (canonical, Open Graph, Twitter Card, JSON-LD).
- Ampliacion de `PAGINAS_FIJAS` en `scripts/prerender.js` para incluir paginas institucionales y legales.
- Nueva prueba `tests/seo-paginas.test.js` (local).
- Limpieza documental: consolidacion de `docs/` en `AGENTS.md`, `CHANGELOG.md` y `MEMORY.md`.
- Pruebas y fixtures movidas a local-only (`tests/` ignorado).
- Eliminados datos obsoletos no referenciados (`data/animal-posts.json`, `data/blog-list.json`).

## 2026-11-24

- Todas las fases del port de `main` implementadas y verificadas.
- Despliegue por Actions operativo (`build_type=workflow`).
- Sitemap y robots publicados; fichas con canonical, OG/Twitter y JSON-LD.
- Bloqueo anterior de Pages en modo legacy corregido.

## 2026-11-23

- Formularios activados con EmailJS + reCAPTCHA v2 invisible.
- Auditoria del chatbot, formularios y busqueda (18 correcciones, 2 pruebas nuevas).
- Transporte unificado de formularios (`js/forms-transport.js`) y configuracion (`js/forms-config.js`).
- Busqueda del chat por campos y sinonimos (`js/busqueda-publicaciones.js`).
- Exportacion de datos estaticos integrada en el deploy.

## 2026-11-22

- Reescritura del nucleo conversacional del chat (sin duplicados, typing real, saludos, sugerencia contextual).
- UI profesional del chat con avatar, animaciones y tarjetas.

## 2026-11-21

- Chatbot conversacional realista con busqueda primero y formularios contextuales.
- Visor a tamano completo en el carrusel de fichas.

## Anteriores

- Version publicada inicial transferida desde la iteracion de desarrollo.
- Estructura estatica, datos JSON locales, prerender de fichas y sitemap.
- Sistema de formularios tipados y modal global.
- Politicas de cookies y privacidad adaptadas.

## Pendiente operativo

- Despliegue del lote `.gs` en backend GAS.
- Activacion de apadrinamiento (decision D2).
- Rotacion anual o por incidente de claves de reCAPTCHA.
