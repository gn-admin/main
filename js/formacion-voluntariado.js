/*
 * Manual de formación inicial: editor interactivo del alta pública.
 *
 * Se usa en la fase de curso en lugar del editor genérico de PDF: muestra el
 * manual (13 páginas A4) a la izquierda y el formulario a la derecha. La
 * portada (nombre, fecha y firma) es obligatoria; las notas y los checklists
 * de cada página son opcionales y aparecen al instante en el documento.
 * Cuando la portada está completa se genera el PDF (html2canvas + jsPDF,
 * cargados bajo demanda desde cdnjs) y se envía con el mismo flujo de subida
 * del alta (reCAPTCHA incluido).
 *
 * API:
 *   window.NebakFormacionEditor.open({
 *     nombre, volverA,
 *     onSubmit: function (file) { return Promise; }
 *   });
 *   window.NebakFormacionEditor.close();
 */
(function () {
  'use strict';

  var HTML2CANVAS_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var JSPDF_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var MAX_BYTES = 5 * 1024 * 1024;
  var LOGO = '../assets/images/voluntariado/documento-logo.jpg';
  // Resolución y compresión del PDF: suficiente para leer el manual y mantener
  // las 13 páginas por debajo del límite de 5 MB de la subida.
  var PDF_SCALE = 1.5;
  var PDF_CALIDAD = 0.88;

  // Constructores del contenido del manual (mismo formato que el adjunto).
  function P(t) { return '<p class="formed-j">' + t + '</p>'; }
  function H(t) { return '<p class="formed-sh">' + t + '</p>'; }
  function L() {
    return Array.prototype.map.call(arguments, function (t) {
      return '<p class="formed-ic formed-j">' + t + '</p>';
    }).join('');
  }
  function I(t, x) { return '<p class="formed-sh formed-ib">' + t + '</p>' + P(x); }
  function D(t, x) { return H(t) + P(x); }
  function B(t, x) { return '<b>' + t + '</b> ' + x; }

  var S = [
{t:'1. Presentación de la Asociación',pg:3,n:2,b:P('&emsp;El objetivo principal y prioritario de nuestra <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b> es tal como su nombre indica el <b>bienestar animal, situándose por encima de cualquier otro interés</b>. Es fundamental que tengamos siempre presente que nuestros posibles errores, negligencias, desidias o tolerancias pueden, en muchos casos, costar la vida a los animales que pretendemos proteger. Por duro que resulte, esta es la realidad a la que nos enfrentamos la mayoría de las veces. Por este motivo, debemos recordarlo constantemente y tenerlo en cuenta en el desempeño de nuestras funciones dentro de la asociación.')+P('&emsp;Nuestro fin fundacional tiene como objetivo el de de proteger y mejorar la vida de los animales en situación de abandono, maltrato o riesgo. Somos una organización sin ánimo de lucro que trabaja <b>gracias al compromiso de personas voluntarias como tú</b>.')+H('¿Por qué es importante tu labor?')+P('Cada voluntario es una pieza clave: alimentas, rescatas, cuidas y das cariño a animales que han sufrido o están sufriendo. Tu trabajo contribuye a que estos tengan una segunda oportunidad.')+H('Nuestra misión:')+L('Rescatar animales en peligro.','Proporcionar atención veterinaria y cuidados básicos.','Promover la adopción responsable y la educación sobre bienestar animal.')},
{t:'2. Normas y Protocolos Básicos',pg:4,n:2,b:P('Antes de actuar, debes conocer las reglas que garantizan tu seguridad y la de los animales')+H('Respeto y compromiso:')+L('Cumple siempre con los horarios y tareas asignadas.','Si no puedes asistir, avisa con la mayor antelación posible.')+H('Seguridad personal:')+L('Utiliza ropa cómoda y adecuada para el trabajo.','Usa calzado cerrado en todo momento.','Ponte guantes al manipular animales o limpiar zonas.')+H('Protocolo interno:')+L('Registra cada acción (alimentación, rescate, incidencias) en el cuaderno o aplicación designada.','Comunica cualquier problema directamente al coordinador.')+H('Prohibiciones:')+L('No administres medicación sin autorización veterinaria.','No intentes realizar rescates peligrosos sin apoyo.')+P('<b><i>Ejemplo práctico:</i></b> <i>Si encuentras un gato herido, no lo mediques por tu cuenta. Llama al responsable y sigue sus indicaciones.</i>')},
{t:'3. Conocimiento sobre Gatos Callejeros',pg:5,n:2,b:P(B('Actitud habitual:','Los gatos callejeros suelen presentar comportamientos reservados ante la presencia humana, mostrando tendencia a huir o adoptar posturas defensivas. En situaciones de acorralamiento, pueden reaccionar de forma agresiva. Es fundamental mantener la compostura y actuar con respeto y paciencia en todo momento.'))+H('Lenguaje corporal:')+L('Lomo arqueado y pelaje erizado: indica miedo o sensación de amenaza.','Orejas hacia atrás o bufidos: señala incomodidad, estrés o actitud defensiva.')+H('Interacción segura:')+L('Se recomienda evitar el contacto visual directo y prolongado, pues podría percibirse como un desafío.','Es aconsejable emplear un tono de voz suave para transmitir calma y reducir el nivel de estrés del animal.','El uso de alimento puede facilitar el acercamiento paulatino y fomentar la confianza del gato.')+P(B('Precaución:','Si el animal evidencia signos de temor, resulta prioritario proporcionarle espacio suficiente y abstenerse de intentar tocarlo directamente. No se debe sujetar con las manos descubiertas; es imprescindible recurrir a un transportín para prevenir posibles arañazos o mordeduras.'))+P(B('Control poblacional:','Es recomendable apoyar los programas de Captura, Esterilización y Retorno (TNR), como método ético y efectivo para el control de la población felina callejera y la mejora de sus condiciones de vida.'))+P(B('Consejo de seguridad:','La seguridad propia y la del animal deberá ser siempre prioritaria. Ante cualquier incertidumbre, se sugiere contactar con la persona responsable antes de proceder.'))},
{t:'4. Conocimiento sobre Perros',pg:6,n:2,b:H('Características del Comportamiento Canino:')+P('&emsp;Los perros que han sido abandonados pueden experimentar altos niveles de miedo o desarrollar conductas agresivas como respuesta a situaciones desconocidas. Es importante reconocer estas señales para garantizar una interacción segura tanto para la persona como para el animal.')+H('Lenguaje Corporal:')+L('Cola entre las patas: Indica que el perro siente miedo. Esta postura denota inseguridad y busca evitar el conflicto.','Orejas hacia atrás: Es una señal de inseguridad o nerviosismo. Cuando un perro coloca las orejas en esta posición, puede estar anticipando una situación que le resulta incómoda o amenazante.')+H('Pautas para una Interacción segura:')+L('Evita invadir el espacio personal del animal. Mantén una distancia prudente y no realices movimientos bruscos que puedan interpretarse como amenaza.','Permite que el perro huela tu mano antes de intentar tocarlo. Este gesto le ofrece la oportunidad de familiarizarse contigo y reduce la probabilidad de reacciones defensivas.')+D('Precauciones:','Si el animal emite gruñidos o enseña los dientes, no insistas en acercarte ni lo obligues a interactuar. En estas circunstancias, lo más recomendable es mantener la calma y esperar la llegada de ayuda especializada para evitar situaciones de riesgo.')},
{t:'5. Procedimientos de Rescate y Manejo',pg:7,n:2,ck:['Evaluar entorno','Preparar material','Mantener calma','Asegurar traslado'],b:P('&emsp;Antes de realizar cualquier intervención para rescatar a un animal, es fundamental evaluar cuidadosamente el entorno. Debes prestar especial atención a posibles riesgos como la presencia de tráfico, otros animales que puedan provocar situaciones peligrosas o cualquier circunstancia que represente un peligro tanto para ti como para el animal. Una valoración inicial precisa contribuye a evitar accidentes y a planificar la actuación de forma segura.')+P('&emsp;Para llevar a cabo el rescate, asegúrate de contar con el material necesario. Para gatos, utiliza un transportín adecuado que facilite su traslado sin causarles estrés adicional ni exponerte a arañazos. En el caso de perros, es recomendable disponer de una correa y, si fuera necesario, un bozal para prevenir mordeduras o reacciones defensivas. El uso de guantes gruesos es aconsejable en todos los casos para protegerte de posibles arañazos o mordidas.')+H('Sigue estos pasos para garantizar un rescate seguro:')+L('Mantén la calma en todo momento, ya que los animales perciben el nerviosismo y esto puede aumentar su inquietud.','Acércate despacio y con movimientos suaves, procurando no invadir el espacio personal del animal para no asustarlo.','Utiliza comida como método de aproximación; esto ayuda a ganar la confianza del animal y facilita su captura sin generar estrés innecesario.','Una vez que el animal se muestre receptivo, colócalo con suavidad en el transportín o ponle la correa, evitando movimientos bruscos o forzados.')},
{t:'6. Alimentación y Cuidados Básicos',pg:8,n:2,ck:['Comida adecuada','Agua fresca','Limpieza diaria'],b:P('&emsp;La correcta alimentación y el cuidado básico de los animales son fundamentales para su bienestar y salud. A continuación, se detallan las pautas esenciales para gatos y perros, así como las recomendaciones de higiene que deben seguirse diariamente.')+I('Gatos','Es importante ofrecer tanto comida húmeda como seca a los gatos, garantizando que tengan acceso permanente a agua fresca. Este equilibrio en la dieta contribuye a cubrir sus necesidades nutricionales y a mantenerlos hidratados en todo momento.')+I('Perros','Para los perros, se recomienda proporcionar un pienso equilibrado que cubra todos los nutrientes necesarios para su desarrollo y salud. Se debe evitar darles huesos cocidos, ya que pueden causar problemas de salud.')+I('Higiene','La limpieza de los comederos y bebederos debe realizarse a diario. Esta práctica reduce el riesgo de aparición de enfermedades y asegura que los animales consuman alimento y agua en condiciones óptimas.')+I('Observación de Comportamientos','En caso de que un gato no quiera comer, es fundamental observar si presenta signos de estrés o enfermedad. Ante cualquier anomalía, se debe informar de inmediato para que se tomen las medidas oportunas.')},
{t:'7. Salud y Primeros Auxilios',pg:9,n:2,ck:['Revisar signos','Aplicar primeros auxilios','Contactar veterinario'],b:P('&emsp;La vigilancia de la salud de los animales es fundamental para garantizar su bienestar. Es importante estar atento a los siguientes signos de alerta, ya que pueden indicar la presencia de problemas médicos o situaciones que requieren atención especial:')+L(B('Falta de apetito:','Cuando un animal deja de comer, puede estar manifestando estrés, malestar o alguna enfermedad.'),B('Heridas visibles:','La presencia de cortes, laceraciones o cualquier tipo de lesión en la piel debe ser detectada rápidamente para evitar complicaciones.'),B('Comportamiento apático:','Si el animal muestra desinterés, está menos activo o se aísla, puede ser señal de que no se encuentra bien.'))+D('Primeros Auxilios Básicos:','Ante la aparición de alguno de los signos de alerta mencionados, se recomienda aplicar los siguientes primeros auxilios básicos:')+L('<u>Heridas leves</u>: Limpia la zona afectada con suero fisiológico y cúbrela con una gasa limpia para protegerla de infecciones.','<u>Golpe de calor</u>: Si el animal muestra síntomas de sobrecalentamiento, trasládalo de inmediato a un lugar sombreado, mójalo con agua fresca (no fría) y contacta al veterinario lo antes posible.')+P('<b><i>Nunca improvises tratamientos. Ante cualquier duda o si la situación lo requiere, contacta siempre al responsable o al veterinario para recibir indicaciones precisas.</i></b>')},
{t:'8. Comunicación y Trabajo en Equipo',pg:10,n:2,b:D('Utilización de canales oficiales:','Emplea siempre los canales de comunicación designados por la organización, como WhatsApp y correo electrónico, para garantizar que la información llegue de forma clara y a todos los miembros.')+D('Reporte de actividades:','Informa puntualmente sobre cada acción realizada, incluyendo rescates, incidencias, tareas de alimentación y cualquier situación relevante. El registro adecuado facilita la coordinación y seguimiento de los casos.')+D('Gestión de conflictos:','Ante cualquier desacuerdo o malentendido, aborda la situación con respeto, empatía y disposición al diálogo. Busca soluciones de manera constructiva y, si es necesario, solicita la intervención de un responsable.')+D('Colaboración:','Fomenta el trabajo en equipo, apoya a tus compañeros y comparte información útil para el bienestar animal y el buen desarrollo de las actividades.')},
{t:'9. Ética y Bienestar Animal',pg:11,n:2,b:L(B('Bienestar animal como prioridad:','En todas las acciones y decisiones, pon siempre como objetivo principal el bienestar físico y emocional de cada animal bajo tu cuidado.'),B('Prohibición absoluta de métodos dolorosos:','Está terminantemente prohibido recurrir a la fuerza física, castigos, o cualquier método que pueda causar sufrimiento, miedo o daño al animal.'),B('Manejo responsable de situaciones difíciles:','Las decisiones complejas, como la eutanasia, deben ser evaluadas únicamente por un veterinario acreditado, quien determinará el curso de acción más ético y adecuado para el animal.'),B('Fomento de la empatía y el respeto:','Trata a cada animal con respeto, paciencia y comprensión, considerando su historia, temperamento y necesidades particulares.'),B('Promoción de prácticas humanitarias:','Aplica métodos de manejo que prioricen el confort, la seguridad y la confianza de los animales, favoreciendo su socialización y adaptación positiva al entorno.'),B('Comunicación transparente:','Informa de inmediato a los responsables sobre cualquier signo de malestar, enfermedad o comportamiento preocupante en los animales, para tomar medidas oportunas y adecuadas.'))},
{t:'10. Procedimientos Administrativos',pg:12,n:2,b:P('&emsp;La correcta gestión administrativa es fundamental para asegurar una labor eficaz y transparente dentro de la organización. A continuación, se detallan los procedimientos clave que los voluntarios deben seguir en materia administrativa:')+D('Registro de Voluntarios:','Todo voluntario debe proporcionar su Documento Nacional de Identidad (DNI), así como sus datos de contacto y su disponibilidad horaria. Esta información es esencial para coordinar las actividades, garantizar la comunicación eficiente y velar por la seguridad y organización del equipo.')+D('Gestión de Adopciones:','El proceso de adopción incluye una entrevista previa con los posibles adoptantes para evaluar su idoneidad y compromiso. Posteriormente, se debe formalizar la adopción mediante la firma de un contrato, que establece las responsabilidades y obligaciones de ambas partes, asegurando así el bienestar del animal y la claridad en el proceso.')+D('Control de Recursos:','De manera mensual, se debe realizar un inventario detallado de los alimentos y medicinas disponibles. Este control permite una administración eficiente de los recursos, evitando carencias e identificando necesidades a tiempo para garantizar la atención adecuada de los animales bajo cuidado.')},
{t:'Glosario de Términos Clave',pg:13,n:7,b:D('TNR (Captura-Esterilización-Retorno):','Es un método utilizado en el control de colonias felinas, que consiste en capturar a los gatos callejeros, proceder a su esterilización para evitar la reproducción, y posteriormente devolverlos a su entorno original. Este procedimiento ayuda a controlar el crecimiento de la población felina y a mejorar su calidad de vida.')+D('Esterilización:','Intervención quirúrgica, generalmente realizada por un veterinario, cuyo objetivo es evitar la reproducción de animales. Esta práctica contribuye al control de la sobrepoblación, disminuye el riesgo de ciertas enfermedades y puede mejorar el comportamiento del animal.')+D('Socialización:','Proceso gradual mediante el cual se acostumbra a un animal, especialmente si ha tenido poca o ninguna interacción previa con personas, al contacto humano. La socialización busca que el animal pierda el miedo, gane confianza y pueda integrarse con mayor facilidad en un entorno familiar o comunitario, mejorando sus posibilidades de adopción.')}
  ];
  var IDX = ['Portada','Índice','Presentación de la Asociación','Normas y Protocolos Básicos','Conocimiento sobre Gatos Callejeros','Conocimiento sobre Perros','Procedimientos de Rescate y Manejo','Alimentación y Cuidados Básicos','Salud y Primeros Auxilios','Comunicación y Trabajo en Equipo','Ética y Bienestar Animal','Procedimientos Administrativos','Glosario'];

  var root = null;
  var opciones = null;
  var abierto = false;
  var ocupado = false;
  var inicializado = false;
  var datosAplicados = false;
  var libsPromise = null;
  var ultimoFoco = null;
  var V = { nombre: '', fecha: '' };
  var N = {};
  var C = {};
  var G = { sv: 0 };

  function $$(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  function fechaHoy() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var dia = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (dia.length < 2) dia = '0' + dia;
    return d.getFullYear() + '-' + m + '-' + dia;
  }

  function fmt(v) {
    if (!v) return '';
    var d = new Date(v + 'T00:00');
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleDateString('es-ES'); } catch (e) { return v; }
  }

  function reducirMovimiento() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function htmlManual() {
    var lg = '<img class="formed-logo" src="' + LOGO + '" alt="">';
    var pn = function (n) { return '<div class="formed-pn">' + n + '</div>'; };
    var html =
      '<section class="formed-pg formed-cover">' +
        '<div class="formed-g">ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</div>' +
        '<h1>Manual de Formación Inicial<br>Para Voluntarios</h1>' +
        '<img class="formed-big" src="' + LOGO + '" alt="">' +
        '<div class="formed-cv">' +
          '<p>Con esta firma, el voluntario declara haber leído y comprendido el contenido del Manual de Formación Inicial Para Voluntarios de la <b>Asociación Pro-Bienestar Animal, Grupo Nebak.</b></p>' +
          '<table class="formed-t">' +
            '<tr><td>Nombre del Voluntario</td><td>Fecha</td><td>Firma</td></tr>' +
            '<tr>' +
              '<td><span class="formed-bl" data-f="nombre" data-ph="nombre y apellidos"></span></td>' +
              '<td><span class="formed-bl" data-f="fecha" data-ph="fecha"></span></td>' +
              '<td><img class="formed-svimg" alt="Firma"></td>' +
            '</tr>' +
          '</table>' +
        '</div>' +
      '</section>';
    html += '<section class="formed-pg">' + lg + '<h2>Índice</h2><ol class="formed-idx">' +
      IDX.map(function (x) { return '<li>' + x + '</li>'; }).join('') +
      '</ol>' + pn(2) + '</section>';
    S.forEach(function (s, i) {
      html += '<section class="formed-pg">' + lg + '<h2>' + s.t + '</h2>' + s.b +
        (s.ck ? H('Checklist:') + '<ul class="formed-ckl">' + s.ck.map(function (x, j) {
          return '<li><span class="formed-cb" data-c="c' + i + '_' + j + '">☐</span> ' + x + '</li>';
        }).join('') + '</ul>' : '') +
        '<div class="formed-nw"><p class="formed-nt">Notas del voluntario:</p>' +
        '<div class="formed-notes" data-f="n' + i + '" data-ph="tus notas aparecerán aquí" style="--n:' + s.n + '"></div>' +
        '</div>' + pn(s.pg) + '</section>';
    });
    return html;
  }

  function htmlFormulario() {
    var h = '<fieldset>' +
      '<legend>1. Portada <span class="formed-req">· obligatorio</span></legend>' +
      '<p class="formed-hint">Estos tres datos aparecen en la portada del manual.</p>' +
      '<label for="formEdNombre">Nombre del voluntario</label>' +
      '<input id="formEdNombre" type="text" placeholder="Nombre y apellidos" autocomplete="name" spellcheck="false">' +
      '<label for="formEdFecha">Fecha</label>' +
      '<input id="formEdFecha" type="date">' +
      '<label for="formEdSv">Firma</label>' +
      '<canvas class="formed-pad" id="formEdSv" aria-label="Dibuja tu firma con el ratón o el dedo"></canvas>' +
      '<button type="button" class="formed-clr" id="formEdClr">Borrar firma</button>' +
      '</fieldset>';
    h += '<fieldset><legend>2. Notas y checklists · opcional</legend>' +
      '<p class="formed-hint">Cada bloque corresponde a una página del manual: lo que escribas se imprime en «Notas del voluntario» de esa página. No es necesario rellenar ninguno.</p>';
    S.forEach(function (s, i) {
      h += '<details data-i="' + i + '"><summary><b>Pág. ' + s.pg + '</b> · ' + s.t +
        '<span class="formed-bd" id="formEdB' + i + '"></span></summary>' +
        '<label for="formEdN' + i + '">Notas de la página ' + s.pg + ' · ' + s.t + '</label>' +
        '<textarea id="formEdN' + i + '" data-sec="' + i + '" placeholder="Escribe aquí tus notas para la página ' + s.pg + '…"></textarea>' +
        (s.ck ? '<label>Checklist de la página ' + s.pg + '</label>' + s.ck.map(function (x, j) {
          return '<label class="formed-chk"><input type="checkbox" data-c="c' + i + '_' + j + '">' + x + '</label>';
        }).join('') : '') +
        '</details>';
    });
    return h + '</fieldset>';
  }

  function faltan() {
    var miss = [];
    var nom = String(V.nombre || '');
    if (!(nom.trim().length >= 3 && /[A-Za-zÀ-ÿ]{2}/.test(nom))) miss.push('nombre');
    if (!V.fecha) miss.push('fecha');
    if (!G.sv) miss.push('firma');
    return miss;
  }

  function actualizarBotones() {
    var listo = faltan().length === 0;
    var bajar = document.getElementById('formEdDownload');
    var enviar = document.getElementById('formEdSend');
    var cerrarBtn = document.getElementById('formEdClose');
    if (bajar) bajar.disabled = ocupado || !listo;
    if (enviar) enviar.disabled = ocupado || !listo || !(opciones && typeof opciones.onSubmit === 'function');
    if (cerrarBtn) cerrarBtn.disabled = ocupado;
  }

  function render() {
    if (!root) return;
    $$('#formEdPages [data-f]').forEach(function (el) {
      var k = el.dataset.f;
      el.textContent = k === 'fecha' ? fmt(V.fecha) : k === 'nombre' ? V.nombre : (N[k] || '');
    });
    $$('.formed-cb').forEach(function (el) {
      el.textContent = C[el.dataset.c] ? '☑' : '☐';
    });
    S.forEach(function (s, i) {
      var b = document.getElementById('formEdB' + i);
      if (!b) return;
      var hayNotas = String(N['n' + i] || '').trim() !== '';
      var hayClick = (s.ck || []).some(function (_, j) { return !!C['c' + i + '_' + j]; });
      b.textContent = hayNotas || hayClick ? ' ✓' : '';
    });
    var miss = faltan();
    var estado = document.getElementById('formEdEstado');
    if (estado) {
      estado.textContent = miss.length
        ? 'Falta en la portada: ' + miss.join(', ') + '.'
        : '✓ Portada completa. Ya puedes descargar el PDF o enviarlo.';
    }
    var cnt = document.getElementById('formEdCnt');
    if (cnt) cnt.textContent = (3 - miss.length) + ' de 3 datos de la portada completados';
    var bar = document.getElementById('formEdBar');
    if (bar) bar.style.width = (100 * (3 - miss.length) / 3) + '%';
    actualizarBotones();
  }

  function mark(k) {
    if (!root) return;
    $$('#formEdPages [data-f]').forEach(function (el) {
      el.classList.toggle('formed-on', el.dataset.f === k);
    });
    var t = root.querySelector('#formEdPages [data-f="' + k + '"]');
    if (t && typeof t.scrollIntoView === 'function') {
      t.scrollIntoView({ block: 'center', behavior: reducirMovimiento() ? 'auto' : 'smooth' });
    }
  }

  function grow(t) {
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = Math.max(90, t.scrollHeight + 2) + 'px';
  }

  function fit() {
    if (!abierto || !root) return;
    var d = document.getElementById('formEdDocpane');
    var p = document.getElementById('formEdPages');
    var sheet = document.getElementById('formEdSheet');
    if (!d || !p || !sheet) return;
    var pad = window.innerWidth > 860 ? 44 : 20;
    var s = Math.min(1, Math.max(0.2, (d.clientWidth - pad) / 794));
    p.style.transform = 'scale(' + s + ')';
    sheet.style.width = (794 * s) + 'px';
    sheet.style.height = (p.offsetHeight * s) + 'px';
  }

  function iniciarPad() {
    var c = document.getElementById('formEdSv');
    var im = root.querySelector('.formed-svimg');
    var x = c.getContext('2d');
    c.width = 640;
    c.height = 220;
    x.lineWidth = 4;
    x.lineCap = 'round';
    x.strokeStyle = '#10224f';
    var on = 0;

    function pos(e) {
      var r = c.getBoundingClientRect();
      return [(e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 220 / r.height];
    }

    c.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      on = 1;
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      x.beginPath();
      var p = pos(e);
      x.moveTo(p[0], p[1]);
      x.lineTo(p[0] + 0.1, p[1]);
      x.stroke();
    });
    c.addEventListener('pointermove', function (e) {
      if (!on) return;
      e.preventDefault();
      var p = pos(e);
      x.lineTo(p[0], p[1]);
      x.stroke();
    });
    function fin() {
      if (!on) return;
      on = 0;
      im.src = c.toDataURL();
      G.sv = 1;
      render();
    }
    c.addEventListener('pointerup', fin);
    c.addEventListener('pointercancel', fin);

    document.getElementById('formEdClr').addEventListener('click', function () {
      x.clearRect(0, 0, 640, 220);
      im.removeAttribute('src');
      G.sv = 0;
      render();
    });
  }

  function cargarScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('No se pudo cargar el generador de PDF.')); };
      document.head.appendChild(s);
    });
  }

  function cargarLibrerias() {
    if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
    if (libsPromise) return libsPromise;
    libsPromise = cargarScript(HTML2CANVAS_SRC).then(function () {
      return cargarScript(JSPDF_SRC);
    }).then(function () {
      if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) throw new Error('No se pudo iniciar el generador de PDF.');
    }).catch(function () {
      libsPromise = null;
      throw new Error('No se pudo preparar el PDF. Comprueba tu conexión e inténtalo de nuevo.');
    });
    return libsPromise;
  }

  function nombrePdf() {
    var nm = String(V.nombre || 'voluntario').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'voluntario';
    return 'formacion_inicial_voluntariado_' + nm + '.pdf';
  }

  function guardarBlob(blob, nombre) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1000);
  }

  function esperarImagenes(cont) {
    var imgs = Array.prototype.slice.call(cont.querySelectorAll('img'));
    return Promise.all(imgs.map(function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (resolve) {
        var fin = false;
        var ok = function () { if (fin) return; fin = true; resolve(); };
        img.addEventListener('load', ok);
        img.addEventListener('error', ok);
        setTimeout(ok, 4000);
      });
    }));
  }

  async function makePdf() {
    await cargarLibrerias();
    var pages = document.getElementById('formEdPages');
    var c = pages.cloneNode(true);
    c.removeAttribute('id');
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
    c.style.transform = 'none';
    Array.prototype.forEach.call(c.querySelectorAll('.formed-on'), function (el) { el.classList.remove('formed-on'); });
    Array.prototype.forEach.call(c.querySelectorAll('[data-ph]'), function (el) { el.removeAttribute('data-ph'); });
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px';
    box.appendChild(c);
    document.body.appendChild(box);
    try {
      await esperarImagenes(c);
      var pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
      var pw = 595.28, ph = 841.89;
      var pgs = Array.prototype.slice.call(c.querySelectorAll('.formed-pg'));
      for (var i = 0; i < pgs.length; i++) {
        var cv = await window.html2canvas(pgs[i], { scale: PDF_SCALE, backgroundColor: '#ffffff', logging: false });
        var w = pw, h = cv.height * pw / cv.width;
        if (h > ph) { w = pw * ph / h; h = ph; }
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', PDF_CALIDAD), 'JPEG', (pw - w) / 2, 0, w, h);
      }
      pdf.setProperties({ title: 'Manual de Formación Inicial', subject: 'Alta de voluntariado · Grupo Nebak' });
      return pdf.output('blob');
    } finally {
      box.remove();
    }
  }

  function mostrarMsg(texto, esError) {
    var msg = document.getElementById('formEdMsg');
    if (!msg) return;
    msg.textContent = texto || '';
    msg.classList.toggle('formed-msg-err', !!esError);
  }

  async function descargar() {
    if (ocupado) return;
    if (faltan().length) { render(); return; }
    var boton = document.getElementById('formEdDownload');
    var original = boton ? boton.textContent : 'Descargar PDF';
    ocupado = true;
    actualizarBotones();
    try {
      mostrarMsg('Generando PDF… pueden ser unos segundos.', false);
      if (boton) boton.textContent = 'Generando…';
      var blob = await makePdf();
      if (!blob || !blob.size) throw new Error('No se pudo generar el PDF.');
      guardarBlob(blob, nombrePdf());
      mostrarMsg('', false);
    } catch (err) {
      mostrarMsg('No se pudo descargar el PDF: ' + (err && err.message ? err.message : 'inténtalo de nuevo.'), true);
    } finally {
      ocupado = false;
      if (boton) boton.textContent = original;
      actualizarBotones();
    }
  }

  async function enviar() {
    if (ocupado) return;
    if (faltan().length) { render(); return; }
    if (!opciones || typeof opciones.onSubmit !== 'function') return;
    var boton = document.getElementById('formEdSend');
    var original = boton ? boton.textContent : 'Enviar documento firmado';
    ocupado = true;
    actualizarBotones();
    try {
      mostrarMsg('Generando PDF… pueden ser unos segundos.', false);
      if (boton) boton.textContent = 'Generando PDF…';
      var blob = await makePdf();
      if (!blob || !blob.size) throw new Error('No se pudo generar el PDF.');
      if (blob.size > MAX_BYTES) throw new Error('El PDF generado supera los 5 MB.');
      var file = new File([blob], nombrePdf(), { type: 'application/pdf' });
      mostrarMsg('Enviando documento…', false);
      if (boton) boton.textContent = 'Enviando…';
      await opciones.onSubmit(file);
      ocupado = false;
      if (boton) boton.textContent = original;
      mostrarMsg('', false);
      cerrar();
    } catch (err) {
      ocupado = false;
      if (boton) boton.textContent = original;
      actualizarBotones();
      mostrarMsg('No se pudo enviar el documento: ' + (err && err.message ? err.message : 'inténtalo de nuevo.'), true);
    }
  }

  function setInert(on) {
    var zonas = [
      document.querySelector('.skip-link'),
      document.querySelector('.site-header'),
      document.getElementById('contenido'),
      document.querySelector('.site-footer')
    ];
    zonas.forEach(function (el) { if (el && 'inert' in el) el.inert = !!on; });
  }

  function aplicarDatos() {
    var o = opciones || {};
    V.nombre = String(o.nombre || '').trim();
    V.fecha = fechaHoy();
    var ni = document.getElementById('formEdNombre');
    if (ni) ni.value = V.nombre;
    var fi = document.getElementById('formEdFecha');
    if (fi) fi.value = V.fecha;
  }

  function construir() {
    root = document.createElement('div');
    root.id = 'formEd';
    root.className = 'formed';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'formEdTitle');
    root.hidden = true;
    root.innerHTML =
      '<div class="formed-top">' +
        '<div class="formed-brand">' +
          '<picture><source srcset="../assets/images/brand/logo.avif" type="image/avif"><source srcset="../assets/images/brand/logo.webp" type="image/webp"><img src="../assets/images/brand/logo.jpg" alt="" width="32" height="32"></picture>' +
          '<div><h2 id="formEdTitle">Manual de formación</h2><p class="formed-fname">Rellena la portada, añade notas y firma</p></div>' +
        '</div>' +
        '<div class="formed-top-actions">' +
          '<button id="formEdDownload" class="btn btn-secondary formed-btn" type="button" disabled>Descargar PDF</button>' +
          '<button id="formEdSend" class="btn btn-primary formed-btn" type="button" disabled>Enviar documento firmado</button>' +
        '</div>' +
        '<button id="formEdClose" class="formed-close" type="button" aria-label="Cerrar y volver al alta">✕</button>' +
      '</div>' +
      '<div class="formed-app">' +
        '<div class="formed-docpane" id="formEdDocpane">' +
          '<div class="formed-sheet" id="formEdSheet">' +
            '<div class="formed-pages" id="formEdPages">' + htmlManual() + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="formed-formpane" id="formEdForm">' +
          '<h2 class="formed-formtitle">Rellenar manual</h2>' +
          '<p class="formed-lead">Lo que escribas aparece al instante en el documento. También puedes hacer clic en un hueco o en una casilla del documento.</p>' +
          '<div class="formed-prog" aria-hidden="true"><i id="formEdBar"></i></div>' +
          '<div class="formed-cnt" id="formEdCnt"></div>' +
          '<div class="formed-estado" id="formEdEstado" role="status" aria-live="polite"></div>' +
          '<div id="formEdFields">' + htmlFormulario() + '</div>' +
          '<p id="formEdMsg" class="formed-note formed-msg" role="status" aria-live="polite"></p>' +
          '<p class="formed-note">Los botones de descarga y envío se activan al completar la portada. Las notas y checklists son opcionales.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    var form = document.getElementById('formEdForm');

    form.addEventListener('input', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.dataset && t.dataset.c) {
        C[t.dataset.c] = t.checked;
      } else if (t.id === 'formEdNombre') {
        V.nombre = t.value;
      } else if (t.id === 'formEdFecha') {
        V.fecha = t.value;
      } else if (t.tagName === 'TEXTAREA') {
        N['n' + t.dataset.sec] = t.value;
        grow(t);
      } else {
        return;
      }
      render();
    });

    form.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'formEdNombre') mark('nombre');
      else if (t.id === 'formEdFecha') mark('fecha');
      else if (t.tagName === 'TEXTAREA') mark('n' + t.dataset.sec);
      else if (t.dataset && t.dataset.c) mark('n' + t.dataset.c.slice(1).split('_')[0]);
    });

    // El evento toggle de <details> no burbujea: se escucha en captura.
    form.addEventListener('toggle', function (e) {
      var d = e.target;
      if (!d || d.tagName !== 'DETAILS' || !d.open) return;
      var i = d.dataset.i;
      grow(document.getElementById('formEdN' + i));
      mark('n' + i);
    }, true);

    var docpane = document.getElementById('formEdDocpane');
    docpane.addEventListener('click', function (e) {
      var cb = e.target.closest ? e.target.closest('.formed-cb') : null;
      if (cb) {
        var key = cb.dataset.c;
        C[key] = !C[key];
        var input = form.querySelector('input[data-c="' + key + '"]');
        if (input) input.checked = C[key];
        var det = input && input.closest('details');
        if (det) det.open = true;
        render();
        mark('n' + key.slice(1).split('_')[0]);
        return;
      }
      var notas = e.target.closest ? e.target.closest('.formed-notes') : null;
      if (notas) {
        var idx = notas.dataset.f.slice(1);
        var d = form.querySelector('details[data-i="' + idx + '"]');
        if (d) d.open = true;
        var ta = document.getElementById('formEdN' + idx);
        if (ta) ta.focus();
        mark(notas.dataset.f);
        return;
      }
      var bl = e.target.closest ? e.target.closest('.formed-bl') : null;
      if (bl) {
        var f = bl.dataset.f;
        var campo = f === 'nombre' ? document.getElementById('formEdNombre')
          : f === 'fecha' ? document.getElementById('formEdFecha') : null;
        if (campo) campo.focus();
        mark(f);
      }
    });

    document.getElementById('formEdDownload').addEventListener('click', descargar);
    document.getElementById('formEdSend').addEventListener('click', enviar);
    document.getElementById('formEdClose').addEventListener('click', function () { if (!ocupado) cerrar(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && abierto && !ocupado) {
        e.preventDefault();
        cerrar();
      }
    });

    iniciarPad();

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { fit(); });
      ro.observe(docpane);
      ro.observe(document.getElementById('formEdPages'));
    } else {
      window.addEventListener('resize', fit);
    }

    inicializado = true;
  }

  function abrir(opts) {
    opciones = opts || {};
    ultimoFoco = document.activeElement;
    if (!inicializado) construir();
    if (!datosAplicados) { aplicarDatos(); datosAplicados = true; }
    abierto = true;
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('formed-open');
    setInert(true);
    render();
    fit();
    if (window.requestAnimationFrame) window.requestAnimationFrame(fit);
    cargarLibrerias().catch(function () {});
    var cerrarBtn = document.getElementById('formEdClose');
    if (cerrarBtn) cerrarBtn.focus();
  }

  function cerrar() {
    if (!root || !abierto) return;
    abierto = false;
    ocupado = false;
    root.classList.remove('is-open');
    root.hidden = true;
    document.body.classList.remove('formed-open');
    setInert(false);
    var destino = (opciones && opciones.volverA) || ultimoFoco;
    if (destino && typeof destino.focus === 'function' && (destino.offsetWidth || destino.offsetHeight || destino.getClientRects().length)) {
      destino.focus();
    }
  }

  window.NebakFormacionEditor = { open: abrir, close: cerrar };
})();
