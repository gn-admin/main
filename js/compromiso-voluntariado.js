/*
 * Compromiso de voluntariado: editor interactivo del alta pública.
 *
 * Se usa en la fase de compromiso en lugar del editor genérico de PDF:
 * muestra el documento a la izquierda y el formulario a la derecha, y lo que
 * se escribe aparece al instante en el documento. Cuando está completo se
 * genera el PDF (html2canvas + jsPDF, cargados bajo demanda desde cdnjs) y se
 * envía al servidor con el mismo flujo de subida del alta (reCAPTCHA incluido).
 *
 * API:
 *   window.NebakCompromisoEditor.open({
 *     nombre, dni, direccion, volverA,
 *     onSubmit: function (file) { return Promise; }
 *   });
 *   window.NebakCompromisoEditor.close();
 */
(function () {
  'use strict';

  var HTML2CANVAS_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var JSPDF_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var MAX_BYTES = 5 * 1024 * 1024;

  var DOC_HTML = "\n<img class=\"comped-logo\" src=\"../assets/images/voluntariado/documento-logo.jpg\" alt=\"Grupo Nebak\">\n<h1>DOCUMENTO DE ACUERDO O COMPROMISO ENTRE LA ORGANIZACIÓN Y LA PERSONA VOLUNTARIA</h1>\n<div class=\"comped-sub\">ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</div>\n<p>En Irun, 6 de diciembre de 2026</p>\n<p><b>REUNIDOS:</b></p>\n<p>D. <b>Francisco Javier Navais Paino</b>, mayor de edad, provisto de <b>D.N.I</b>. núm.<b>15954112R</b>, en calidad de vicepresidente y en representación de la organización sin ánimo de lucro <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b> domiciliada en calle Santiago 27, 1º izda., 20300 Irun GIPUZKOA, y registrada con el núm. <b>AS/G/21730/2018 en el Registro General de Asociaciones del Pais Vasco</b></p>\n<p class=\"comped-fp\" data-x=\"1\">D./Dña. <span class=\"comped-bl\" data-f=\"v_nom\" style=\"--w:15em\"></span> Mayor de edad, provisto/a de D.N.I. núm. <span class=\"comped-bl\" data-f=\"v_dni\" style=\"--w:11em\"></span>, y domiciliada en, calle <span class=\"comped-fl\" data-f=\"v_calle\"></span><span class=\"comped-fill\" data-f=\"v_calle\"></span></p>\n<div class=\"comped-tutor comped-off\" id=\"compEdTutor\">\n<p><b><i>* Rellenar solo por padre o tutor si el voluntario es menor de edad.</i></b></p>\n<p class=\"comped-fp\" data-x=\"1\"><b>*</b> D./Dña. <span class=\"comped-bl\" data-f=\"t_nom\" style=\"--w:14em\"></span> mayor de edad, provisto/a de D.N.I. núm. <span class=\"comped-bl\" data-f=\"t_dni\" style=\"--w:11em\"></span>, y domiciliado/a en, calle <span class=\"comped-fl\" data-f=\"t_calle\"></span><span class=\"comped-fill\" data-f=\"t_calle\"></span></p>\n</div>\n<p>Con el presente documento, y de acuerdo con lo dispuesto en el Estatuto interno de la organización y en el artículo 8.3 de la Ley 17/1998, de 25 de junio, del voluntariado, establecen el siguiente</p>\n<p><b>ACUERDO/COMPROMISO DE VOLUNTARIADO</b></p>\n<p><u>I. Compromiso de la persona voluntaria</u></p>\n<p>D./Dña. <span class=\"comped-bl\" data-f=\"v_nom\" style=\"--w:16em\"></span> se compromete a realizar, a través de la organización sin ánimo de lucro <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b> durante el período que se cita, las actividades de interés general que se indican a continuación, dentro de los proyectos o programas que así mismo se indican, de manera desinteresada y con carácter solidario, voluntaria y libremente, sin traer causa de una relación laboral, funcionarial o mercantil, o de una obligación personal o deber jurídico, sin retribución económica, y sin sustituir, en ningún caso, servicios profesionales remunerados.</p>\n<p class=\"comped-fp\" data-x=\"1\"><b>Las actividades se realizarán en el período comprendido entre:</b> <span class=\"comped-fl\" data-f=\"periodo\"></span><span class=\"comped-fill\" data-f=\"periodo\"></span></p>\n<p><b>Actividades:</b></p>\n<p><b><i>Descripción, con el suficiente detalle, de las actividades y de los programas o proyectos en que están comprendidas. &lt;&lt; enumerarlas &gt;&gt;</i></b></p>\n<span class=\"comped-bl comped-area\" data-f=\"act\"></span>\n<p><b>II. Aceptación de la organización.</b></p>\n<p class=\"comped-fp\" data-x=\"0\">La organización sin ánimo de lucro <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b> acepta el compromiso de Dña. <span class=\"comped-fl\" data-f=\"v_nom\"></span><span class=\"comped-fill\" data-f=\"v_nom\"></span></p>\n<h3><u>ESTATUTO INTERNO DE VOLUNTARIADO</u></h3>\n<p><b>III. Criterios de admisión</b></p>\n<p>Para formar parte del voluntariado de la <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b>, la persona interesada deberá cumplir los siguientes requisitos:</p>\n<p><b>a)</b> Ser mayor de edad o, en caso de ser menor, contar con autorización expresa del tutor legal.<br><b>b)</b> Aceptar y firmar el acuerdo de compromiso con la asociación, asumiendo las normas internas y los valores que rigen la actividad.<br><b>c)</b> Mostrar sensibilidad, respeto y empatía hacia los animales, así como hacia la misión y objetivos de la organización.<br><b>d)</b> Disponer de tiempo suficiente para participar en las actividades programadas y asistir/realizar la formación inicial obligatoria.</p>\n<p><b>IV. Criterios de exclusión</b></p>\n<p>La <b>ASOCIACIÓN PRO-BIENESTAR ANIMAL, GRUPO NEBAK</b> podrá excluir del voluntariado a aquellas personas que incurran en alguna de las siguientes conductas:</p>\n<p><b>a)</b> Incumplir las obligaciones establecidas en el acuerdo de compromiso o en el presente Estatuto.<br><b>b)</b> Adoptar actitudes violentas, irrespetuosas o conflictivas hacia los animales, otros voluntarios, personal de la asociación o terceros.<br><b>c)</b> Faltar reiteradamente a las actividades sin justificación previa, afectando al correcto desarrollo de las tareas.<br><b>d)</b> Utilizar la condición de voluntario para obtener beneficios personales, realizar actos contrarios a la normativa vigente o perjudicar la imagen y objetivos de la asociación.</p>\n<p><b>V. Derechos de la persona voluntaria</b></p>\n<p><b>a)</b> Participar activamente en la organización, recibiendo la debida información sobre ella, y en especial sobre sus fines, estructura organizativa y funcionamiento, así como de constituir y ser parte de los órganos de participación constituidos en el seno de la entidad.</p>\n<p><b>b)</b> Colaborar en el diseño, elaboración, ejecución, y evaluación de los programas o proyectos en que intervenga, así como tener la oportunidad de dar su opinión sobre aspectos de la organización que le afecten como voluntario/a.</p>\n<p><b>c)</b> Recibir el apoyo técnico, humano y formativo que requiera la tarea que desempeña como voluntario/a, y recibir orientación sobre las actividades para las que reúna las mejores condiciones.</p>\n<p><b>d)</b> Recibir la cobertura de un seguro por los daños y perjuicios que el desempeño de su actividad como voluntario/a pudiera causar a terceros.</p>\n<p class=\"comped-fp\" data-x=\"0\"><b>e)</b> (Opcional) Recibir una compensación económica por los gastos realizados en el desempeño de su actividad, con los siguientes límites: <span class=\"comped-fl\" data-f=\"comp\"></span><span class=\"comped-fill\" data-f=\"comp\"></span></p>\n<p><b>f)</b> Desarrollar las actividades en su entorno más próximo, en la medida que los programas o proyectos lo permitan.</p>\n<p><b>g)</b> Recibir un trato no discriminatorio y justo, respetando su libertad, dignidad, intimidad y creencias.</p>\n<p><b>h)</b> Realizar su actividad en las debidas condiciones de seguridad e higiene, en función de la naturaleza y características de esta.</p>\n<p><b>i)</b> Obtener el respeto y reconocimiento a su contribución social.</p>\n<p><b>j)</b> Cesar libremente, previo aviso, en su condición de voluntario/a.</p>\n<p><b>k)</b> Los demás que el ordenamiento jurídico reconozca al voluntariado.</p>\n<p><b>VI. Obligaciones de la persona voluntaria</b></p>\n<p><b>a)</b> Apoyar, en la medida de sus posibilidades y voluntad, activamente a la organización, participando y colaborando con la misma.</p>\n<p><b>b)</b> Cumplir los compromisos adquiridos con la organización, respetando los fines y la normativa por la que se rige.</p>\n<p><b>c)</b> Actuar diligentemente en la ejecución de las tareas que le sean encomendadas y seguir las instrucciones que se le impartan por los responsables de la organización.</p>\n<p><b>d)</b> Participar en las actividades formativas previstas por la organización y en las que sean necesarias para mantenerla calidad de los servicios que se prestan.</p>\n<p><b>e)</b> Guardar la confidencialidad de la información recibida y conocida en el desarrollo de su actividad voluntaria.</p>\n<p><b>f)</b> Respetar los derechos de las personas o grupo de personas a quien dirige su actividad.</p>\n<p><b>g)</b> Utilizar adecuadamente la acreditación de voluntario y el distintivo de su organización.</p>\n<p><b>h)</b> Cuidar los recursos materiales que se pongan a su disposición.</p>\n<p><b>i)</b> Realizar la acción voluntaria conforme a los principios establecidos en la legislación vigente.</p>\n<p><b>j)</b> Las demás que se deriven del ordenamiento jurídico que hagan referencia al voluntariado.</p>\n<p><b>k)</b> Observar las medidas de seguridad e higiene que se adopten.</p>\n<p><b><u>VII. Causas de resolución del acuerdo/compromiso.</u></b></p>\n<p>El acuerdo de compromiso entre la persona voluntaria y la asociación podrá resolverse por cualquiera de las siguientes causas:</p>\n<p><b>a)</b> Finalización del periodo de voluntariado acordado, sin renovación expresa por ambas partes.<br><b>b)</b> Solicitud voluntaria de la persona interesada, comunicada por escrito con antelación razonable.<br><b>c)</b> Incumplimiento de las obligaciones establecidas en el acuerdo de compromiso o en el presente Estatuto.<br><b>d)</b> Conductas que vulneren los principios éticos, la normativa interna o la legislación vigente aplicable a la actividad de voluntariado.<br><b>e)</b> Situaciones que, a juicio de la asociación, comprometan la seguridad, bienestar de los animales o la correcta convivencia con el equipo.<br><b>f)</b> Cualquier otra causa justificada que imposibilite la continuidad de la relación de voluntariado.</p>\n<p style=\"margin-top:26px;text-align:right\">En Irun, <span class=\"comped-bl\" data-f=\"fd\" style=\"--w:3em\"></span> de <span class=\"comped-bl\" data-f=\"fm\" style=\"--w:7em\"></span> de <span class=\"comped-bl\" data-f=\"fy\" style=\"--w:4em\"></span></p>\n<table class=\"comped-sg\">\n<tr><td>Representante de la asociación:</td><td><img src=\"../assets/images/voluntariado/representante-sello.jpg\" alt=\"\" style=\"max-height:34px\"> <img src=\"../assets/images/voluntariado/representante-firma.jpg\" alt=\"\" style=\"max-height:48px\"></td></tr>\n<tr><td>Voluntario/a:</td><td><img id=\"compEdImgSv\" alt=\"Firma del voluntario\"></td></tr>\n<tr class=\"comped-tutor comped-off\" id=\"compEdTutorsig\"><td>Padre o tutor (si procede):</td><td><img id=\"compEdImgSt\" alt=\"Firma del tutor\"></td></tr>\n</table>\n";

  var CAMPOS = [
    ['menor', 'La persona voluntaria es menor de edad', 'check', 'Persona voluntaria'],
    ['v_nom', 'Nombre y apellidos', 'text'],
    ['v_dni', 'D.N.I.', 'text'],
    ['v_calle', 'Domicilio: calle, número, piso, C.P., localidad y provincia', 'text'],
    ['t_nom', 'Nombre y apellidos', 'text', 'Padre, madre o tutor/a'],
    ['t_dni', 'D.N.I.', 'text'],
    ['t_calle', 'Domicilio: calle, número, piso, C.P., localidad y provincia', 'text'],
    ['desde', 'Fecha de inicio', 'date', 'Compromiso'],
    ['hasta', 'Fecha de fin', 'date'],
    ['act', 'Actividades y proyectos', 'list'],
    ['firma', 'Fecha de firma', 'date', 'Fecha']
  ];

  // Campos de compensación antiguos: solo se muestran si el backend todavía no
  // envía la compensación fijada por el gestor (`opciones.compensacion`).
  var COMP_CAMPOS = [
    ['comp_on', 'Se acordará una compensación económica por gastos (opcional)', 'check'],
    ['comp', 'Límite de compensación por gastos', 'text']
  ];

  // [placeholder, ayuda] por campo.
  var AYUDA = {
    v_nom: ['Ej.: Ana García López', 'Aparece 3 veces: encabezado, compromiso (I) y aceptación (II).'],
    v_dni: ['Ej.: 12345678A'],
    menor: ['', 'Si lo marcas, se pedirán los datos y la firma del padre, madre o tutor/a.'],
    v_calle: ['Ej.: Calle Mayor 5, 2º B, 20300 Irun, Gipuzkoa', 'Se escribe tras «calle» y continúa en la línea siguiente del documento. Incluye el C.P. (5 cifras) para poder comprobarlo.'],
    t_nom: ['Nombre del padre, madre o tutor/a', 'Solo si la persona voluntaria es menor de edad.'],
    t_dni: ['Ej.: 12345678A'],
    t_calle: ['Ej.: Calle Mayor 5, 2º B, 20300 Irun, Gipuzkoa'],
    hasta: ['', 'Con fechas aparece como «del … al …»; con texto, tal cual lo escribas.'],
    act: ['', 'Apartado I. Una actividad por fila: al escribir en la última aparece otra nueva. Con × se quita una.'],
    comp: ['Ej.: hasta 50 € al mes, con justificantes', 'Apartado V.e del documento.'],
    firma: ['', 'Rellena «En Irun, día de mes de año» al final del documento.']
  };

  // Claves que se escriben en el documento y qué campo del formulario las edita.
  var DESTINO = { desde: ['periodo'], hasta: ['periodo'], firma: ['fd', 'fm', 'fy'] };
  var ORIGEN = { periodo: 'desde', fd: 'firma', fm: 'firma', fy: 'firma' };

  var PISTAS = {
    v_nom: 'nombre y apellidos', v_dni: 'DNI',
    v_calle: 'número, piso, C.P., localidad y provincia',
    t_nom: 'nombre y apellidos', t_dni: 'DNI',
    t_calle: 'número, piso, C.P., localidad y provincia',
    periodo: 'fecha de inicio y fecha de fin',
    act: 'descripción de las actividades y proyectos (una por línea)',
    comp: 'importe o límites (opcional)',
    fd: 'día', fm: 'mes', fy: 'año'
  };

  var ETIQUETAS_FALTA = {
    v_nom: 'nombre', v_dni: 'DNI', v_calle: 'domicilio',
    t_nom: 'nombre del tutor/a', t_dni: 'DNI del tutor/a', t_calle: 'domicilio del tutor/a',
    desde: 'inicio del periodo', hasta: 'fin del periodo', act: 'actividades',
    comp: 'límite de compensación', firma: 'fecha de firma'
  };

  var CAMPOS_TUTOR = ['t_nom', 't_dni', 't_calle'];

  var PROV = {};
  ('01 Álava|Araba,02 Albacete,03 Alicante|Alacant,04 Almería,05 Ávila,06 Badajoz,07 Illes Balears|Baleares|Mallorca,08 Barcelona,09 Burgos,10 Cáceres,11 Cádiz,12 Castellón|Castelló,13 Ciudad Real,14 Córdoba,15 A Coruña|La Coruña,16 Cuenca,17 Girona|Gerona,18 Granada,19 Guadalajara,20 Gipuzkoa|Guipúzcoa,21 Huelva,22 Huesca,23 Jaén,24 León,25 Lleida|Lérida,26 La Rioja,27 Lugo,28 Madrid,29 Málaga,30 Murcia,31 Navarra|Nafarroa,32 Ourense|Orense,33 Asturias,34 Palencia,35 Las Palmas,36 Pontevedra,37 Salamanca,38 Santa Cruz de Tenerife|Tenerife,39 Cantabria,40 Segovia,41 Sevilla,42 Soria,43 Tarragona,44 Teruel,45 Toledo,46 Valencia|València,47 Valladolid,48 Bizkaia|Vizcaya,49 Zamora,50 Zaragoza,51 Ceuta,52 Melilla')
    .split(',').forEach(function (s) { PROV[+s.slice(0, 2)] = s.slice(3).split('|'); });

  var root = null;
  var opciones = null;
  var abierto = false;
  var ocupado = false;
  var inicializado = false;
  var datosAplicados = false;
  var compensacionGestor = false;
  var pasos = [];
  var abiertosAntes = 1;
  var primerRender = true;
  var V = {};
  var S = {};
  var tocado = {};
  var libsPromise = null;
  var ultimoFoco = null;

  function $$(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function campo(k) { return document.getElementById('compEdF_' + k); }
  function idCampo(k) { return 'compEdF_' + k; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function reducirMovimiento() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function nz(x) {
    return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function dniN(s) {
    return String(s || '').toUpperCase().replace(/[\s.\-]/g, '');
  }

  function dni(s) {
    var v = dniN(s);
    if (!v) return { ok: 0, msg: '' };
    var m = /^([XYZ\d])(\d{7})([A-Z])$/.exec(v);
    if (!m) return { ok: 0, msg: 'Formato no válido: 8 números y una letra (NIE: X, Y o Z + 7 números + letra).' };
    var n = +((m[1] >= '0' && m[1] <= '9' ? m[1] : 'XYZ'.indexOf(m[1])) + m[2]);
    var L = 'TRWAGMYFPDXBNJZSQVHLCKE'[n % 23];
    return m[3] === L ? { ok: 1, msg: 'DNI/NIE válido' } : { ok: 0, msg: 'La letra no coincide con el número (debería ser ' + L + ').' };
  }

  function addr(s) {
    var t = String(s || '').trim();
    if (!t) return { ok: 0, msg: '' };
    var cp = /\b(\d{5})\b/.exec(t);
    var rest = cp ? t.replace(cp[1], ' ') : t;
    if (t.length < 8 || !/[a-záéíóúñü]{3}/i.test(rest)) return { ok: 0, msg: 'Escribe calle, número, C.P. y localidad.' };
    if (!/\d|s\/n/i.test(rest)) return { ok: 0, msg: 'Falta el número de la calle (o «s/n»).' };
    if (!cp) return { ok: 0, msg: 'Falta el código postal (5 cifras).' };
    var c = +cp[1].slice(0, 2), nombre = PROV[c];
    if (!nombre) return { ok: 0, msg: 'El código postal ' + cp[1] + ' no existe en España.' };
    var w = nz(t);
    var tiene = function (n) { return new RegExp('(^|[^a-z])' + nz(n) + '([^a-z]|$)').test(w); };
    var otra = null;
    if (!nombre.some(tiene)) {
      for (var p in PROV) {
        if (+p !== c && PROV[p].some(tiene)) { otra = PROV[p][0]; break; }
      }
    }
    return otra
      ? { ok: 1, warn: 1, msg: 'El C.P. ' + cp[1] + ' es de ' + nombre[0] + ' y el texto menciona ' + otra + ': revísalo.' }
      : { ok: 1, msg: 'C.P. ' + cp[1] + ' · ' + nombre[0] };
  }

  function fmt(v) {
    return v ? new Date(v + 'T00:00').toLocaleDateString('es-ES') : '';
  }

  // Quita «Calle», «C/», «C.»... del principio del domicilio: el documento ya
  // escribe «calle» antes del hueco, asi que no se repite (tampoco si viene
  // repetido en el valor, p. ej. «Calle Calle Mayor»).
  function sinCalle(s) {
    var t = String(s || '').trim();
    for (var i = 0; i < 4; i++) {
      var n = t.replace(/^(?:calle\b|c\/|c\.|cl\.)\s*[.,:]?\s*/i, '');
      if (n === t || !n) break;
      t = n;
    }
    return t;
  }

  function val(k) {
    var d = V.firma ? new Date(V.firma + 'T00:00') : null;
    if (k === 'periodo') {
      var q = function (c, w) { return V[c] ? (V[c + '_t'] ? V[c] : w + fmt(V[c])) : ''; };
      return V.desde && V.hasta && !V.desde_t && !V.hasta_t
        ? 'del ' + fmt(V.desde) + ' al ' + fmt(V.hasta)
        : [q('desde', 'desde el '), q('hasta', 'hasta el ')].filter(Boolean).join(', ');
    }
    if (k === 'fd') return d ? d.getDate() : '';
    if (k === 'fm') return d ? d.toLocaleDateString('es-ES', { month: 'long' }) : '';
    if (k === 'fy') return d ? d.getFullYear() : '';
    if (k === 'act') return String(V.act || '').split('\n').filter(Boolean).map(function (l) { return '• ' + l; }).join('\n');
    if (k === 'comp') return compensacionGestor ? (V.comp || '') : (V.comp_on ? (V.comp || '') : '');
    // El documento ya escribe «calle» antes del hueco: no se repite.
    if (k === 'v_calle' || k === 't_calle') return sinCalle(V[k]);
    if (k === 'v_dni' || k === 't_dni') return dni(V[k]).ok ? dniN(V[k]) : (V[k] || '');
    return V[k] || '';
  }

  function filled(k) { return String(V[k] || '').trim() !== ''; }

  function okk(k) {
    if (/dni$/.test(k)) return !!dni(V[k]).ok;
    if (/calle$/.test(k)) return !!addr(V[k]).ok;
    return filled(k);
  }

  var comprobaciones = [
    function () { return ['v_nom', 'v_dni', 'v_calle'].every(okk); },
    function () { return !V.menor || CAMPOS_TUTOR.every(okk); },
    function () { return ['desde', 'hasta', 'act'].concat(!compensacionGestor && V.comp_on ? ['comp'] : []).every(filled); },
    function () { return filled('firma'); },
    function () { return !!S.sv && (!V.menor || !!S.st); }
  ];

  function camposObligatorios() {
    return ['v_nom', 'v_dni', 'v_calle', 'desde', 'hasta', 'act', 'firma']
      .concat(V.menor ? CAMPOS_TUTOR : [], !compensacionGestor && V.comp_on ? ['comp'] : []);
  }

  function faltanCampos() {
    var req = camposObligatorios();
    var miss = req.filter(function (k) { return !okk(k); }).map(function (k) {
      return filled(k) && /dni$|calle$/.test(k) ? ETIQUETAS_FALTA[k] + ' no válido' : ETIQUETAS_FALTA[k];
    });
    if (!S.sv) miss.push('firma de la persona voluntaria');
    if (V.menor && !S.st) miss.push('firma del tutor/a');
    return miss;
  }

  function fechaHoy() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var dia = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (dia.length < 2) dia = '0' + dia;
    return d.getFullYear() + '-' + m + '-' + dia;
  }

  // Campos visibles: con la compensación fijada por el gestor se quitan los
  // campos antiguos (casilla y límite); sin ella (backend anterior) se mantienen.
  function camposFormulario() {
    if (compensacionGestor) return CAMPOS;
    var i = CAMPOS.findIndex(function (f) { return f[0] === 'firma'; });
    return CAMPOS.slice(0, i).concat(COMP_CAMPOS, CAMPOS.slice(i));
  }

  // Compensación definida por el gestor: solo lectura, ya escrita en el documento.
  function bloqueCompGestor() {
    return '<label>Compensación por gastos</label>' +
      '<div class="comped-ro" id="compEdCompRo"></div>' +
      '<div class="comped-hint">La fija la asociación y se escribe en el apartado V.e del documento.</div>';
  }

  // Construye el HTML de los campos (con sus ayudas y avisos de validación).
  function htmlCampos() {
    var h = '', g = 0;
    camposFormulario().forEach(function (f) {
      var id = f[0], texto = f[1], tipo = f[2], grupo = f[3];
      if (id === 'firma' && compensacionGestor) h += bloqueCompGestor();
      if (grupo) {
        if (g++) h += '</fieldset>';
        h += '<fieldset><legend>' + grupo + '</legend>';
      }
      var ayuda = AYUDA[id] || [];
      var ph = ayuda[0] || '', hint = ayuda[1] || '';
      var fid = idCampo(id);
      if (tipo === 'check') {
        h += '<label class="comped-chk"><input type="checkbox" id="' + fid + '" data-campo="' + id + '"> ' + texto + '</label>';
      } else {
        if (id === 'comp') h += '<div id="compEdCompW" hidden>';
        h += '<label for="' + fid + '">' + texto + '</label>';
        if (tipo === 'list') {
          h += '<div id="compEdActs" class="comped-acts"></div>';
        } else {
          h += '<input id="' + fid + '" data-campo="' + id + '" type="' + tipo + '"'
            + (ph ? ' placeholder="' + esc(ph) + '"' : '')
            + (tipo === 'text' ? ' autocomplete="off"' : '') + '>';
        }
        if (/dni$|calle$/.test(id)) {
          h += '<div class="comped-vmsg" id="compEdMsg_' + id + '"></div>';
        }
      }
      if (hint) h += '<div class="comped-hint">' + hint + '</div>';
      if (id === 'desde' || id === 'hasta') {
        h += '<label class="comped-chk comped-chk-sm"><input type="checkbox" id="' + fid + '_t" data-campo="' + id + '_t"> Escribir texto en lugar de fecha (p. ej. indefinido)</label>';
      }
      if (id === 'comp') h += '</div>';
    });
    return h + '</fieldset>';
  }

  function flow(p) {
    var a = p.querySelector('.comped-fl'), b = p.querySelector('.comped-fill');
    if (!a || !b) return;
    var lh = parseFloat(getComputedStyle(p).lineHeight);
    if (!lh) return;
    var L = function () { return Math.round(p.scrollHeight / lh); };
    p.style.maxHeight = ''; p.style.overflow = '';
    a.textContent = ''; b.textContent = '';
    var l0 = L();
    a.textContent = val(a.dataset.f);
    var lv = L();
    b.textContent = new Array(401).join('_');
    p.style.overflow = 'clip';
    p.style.maxHeight = Math.max(l0 + (+p.dataset.x), lv) * lh + 'px';
  }

  function mark(k) {
    if (/_t$/.test(k)) k = k.slice(0, -2);
    var ts = DESTINO[k] || [k];
    $$('.comped-paper [data-f]').forEach(function (s) {
      s.classList.toggle('comped-on', ts.indexOf(s.dataset.f) !== -1);
    });
    var visible = $$('.comped-paper [data-f].comped-on').filter(function (e) { return e.offsetWidth > 0; })[0];
    if (visible) {
      var t = visible.matches('.comped-fl, .comped-fill') ? visible.closest('.comped-fp') : visible;
      if (t && typeof t.scrollIntoView === 'function') {
        t.scrollIntoView({ block: 'center', behavior: reducirMovimiento() ? 'auto' : 'smooth' });
      }
    }
  }

  function actualizarBotones() {
    var listo = faltanCampos().length === 0;
    var bajar = document.getElementById('compEdDownload');
    var enviar = document.getElementById('compEdSend');
    var cerrarBtn = document.getElementById('compEdClose');
    if (bajar) bajar.disabled = ocupado || !listo;
    if (enviar) enviar.disabled = ocupado || !listo || !(opciones && typeof opciones.onSubmit === 'function');
    if (cerrarBtn) cerrarBtn.disabled = ocupado;
  }

  function render() {
    $$('.comped-bl').forEach(function (s) { s.textContent = val(s.dataset.f); });
    $$('.comped-fp').forEach(flow);
    var ro = document.getElementById('compEdCompRo');
    if (ro) ro.textContent = String(V.comp || '').trim() || 'Sin límite definido por la asociación.';

    var m = !!V.menor;
    var tutor = document.getElementById('compEdTutor');
    var tutorsig = document.getElementById('compEdTutorsig');
    if (tutor) tutor.classList.toggle('comped-off', !m);
    if (tutorsig) tutorsig.classList.toggle('comped-off', !m);
    var st = document.getElementById('compEdSt');
    if (st) st.classList.toggle('comped-pad-dis', !m);
    CAMPOS_TUTOR.forEach(function (k) { var el = campo(k); if (el) el.disabled = !m; });
    var tpad = document.getElementById('compEdTpad');
    if (tpad) tpad.hidden = !m;
    var cw = document.getElementById('compEdCompW');
    if (cw) cw.hidden = !V.comp_on;

    ['v_dni', 'v_calle', 't_dni', 't_calle'].forEach(function (k) {
      var r = /dni$/.test(k) ? dni(V[k]) : addr(V[k]);
      var el = document.getElementById('compEdMsg_' + k);
      var show = !!r.msg && (r.ok || tocado[k]);
      if (el) {
        el.textContent = show ? (r.ok ? (r.warn ? '⚠ ' : '✓ ') : '✗ ') + r.msg : '';
        el.className = 'comped-vmsg ' + (r.ok ? (r.warn ? 'comped-warn' : 'comped-ok') : 'comped-err');
      }
      var input = campo(k);
      if (input) input.classList.toggle('comped-bad', !r.ok && show);
    });

    var req = camposObligatorios();
    var miss = faltanCampos();
    var tot = req.length + 1 + (m ? 1 : 0), n = tot - miss.length;
    var estado = document.getElementById('compEdEstado');
    if (estado) estado.textContent = miss.length
      ? 'Falta: ' + miss.join(', ') + '.'
      : '✓ Documento completo. Ya puedes descargarlo o enviarlo.';
    var cnt = document.getElementById('compEdCnt');
    if (cnt) cnt.textContent = n + ' de ' + tot + ' campos obligatorios completados';
    var bar = document.getElementById('compEdBar');
    if (bar) bar.style.width = (100 * n / tot) + '%';

    actualizarBotones();

    var open = true;
    pasos.forEach(function (f, i) {
      if (i === 1) {
        f.hidden = !m;
        if (!m) { f.inert = false; f.classList.remove('comped-locked', 'comped-done'); return; }
      }
      var ok = !!comprobaciones[i]();
      f.inert = !open;
      f.classList.toggle('comped-locked', !open);
      f.classList.toggle('comped-done', open && ok);
      open = open && ok;
    });
    var visibles = pasos.filter(function (f) { return !f.hidden && !f.inert; });
    if (!primerRender && visibles.length > abiertosAntes) {
      var nueva = visibles[visibles.length - 1];
      if (nueva && typeof nueva.scrollIntoView === 'function') {
        nueva.scrollIntoView({ block: 'nearest', behavior: reducirMovimiento() ? 'auto' : 'smooth' });
      }
    }
    primerRender = false;
    abiertosAntes = visibles.length;
  }

  function fit() {
    if (!abierto || !root) return;
    var d = document.getElementById('compEdDocpane');
    var p = document.getElementById('compEdPaper');
    var sheet = document.getElementById('compEdSheet');
    if (!d || !p || !sheet) return;
    var pad = window.innerWidth > 860 ? 44 : 20;
    var s = Math.min(1, Math.max(0.2, (d.clientWidth - pad) / 794));
    p.style.transform = 'scale(' + s + ')';
    sheet.style.width = (794 * s) + 'px';
    sheet.style.height = (p.offsetHeight * s) + 'px';
  }

  function actsSync() {
    var inputs = root.querySelectorAll('#compEdActs input');
    var lines = [];
    for (var i = 0; i < inputs.length; i++) {
      var v = inputs[i].value.trim();
      if (v) lines.push(v);
    }
    V.act = lines.join('\n');
    render();
  }

  function addAct() {
    var w = document.getElementById('compEdActs');
    var r = document.createElement('div');
    var n = document.createElement('input');
    var x = document.createElement('button');
    r.className = 'comped-arow';
    n.type = 'text';
    n.dataset.k = 'act';
    n.placeholder = 'Actividad ' + (w.children.length + 1);
    n.setAttribute('aria-label', 'Actividad ' + (w.children.length + 1));
    x.type = 'button';
    x.textContent = '×';
    x.title = 'Quitar esta actividad';
    x.setAttribute('aria-label', 'Quitar esta actividad');
    n.addEventListener('input', function () {
      if (n.value.trim() && r === w.lastElementChild) addAct();
      actsSync();
    });
    n.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var nx = r.nextElementSibling;
        if (nx && nx.firstChild) nx.firstChild.focus();
      }
    });
    x.addEventListener('click', function () {
      if (w.children.length > 1) {
        r.remove();
        Array.prototype.forEach.call(w.children, function (el, i) {
          el.firstChild.placeholder = 'Actividad ' + (i + 1);
          el.firstChild.setAttribute('aria-label', 'Actividad ' + (i + 1));
        });
        if (w.lastElementChild.firstChild.value.trim()) addAct();
      } else {
        n.value = '';
      }
      actsSync();
    });
    r.appendChild(n);
    r.appendChild(x);
    w.appendChild(r);
  }

  function pad(id) {
    var c = document.getElementById(id === 'sv' ? 'compEdSv' : 'compEdSt');
    var im = document.getElementById(id === 'sv' ? 'compEdImgSv' : 'compEdImgSt');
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
      if (id === 'st' && !V.menor) return;
      e.preventDefault();
      on = 1;
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      x.beginPath();
      var p = pos(e);
      x.moveTo(p[0], p[1]);
      x.lineTo(p[0] + 0.1, p[1]);
      x.stroke();
      $$('.comped-on').forEach(function (s) { s.classList.remove('comped-on'); });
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
      S[id] = 1;
      render();
    }
    c.addEventListener('pointerup', fin);
    c.addEventListener('pointercancel', fin);
    var clr = root.querySelector('[data-clr="' + id + '"]');
    if (clr) {
      clr.addEventListener('click', function () {
        x.clearRect(0, 0, 640, 220);
        im.removeAttribute('src');
        S[id] = 0;
        render();
      });
    }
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
    var nm = String(V.v_nom || 'voluntario').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'voluntario';
    return 'compromiso_voluntariado_' + nm + '.pdf';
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

  async function makePdf() {
    await cargarLibrerias();
    var paper = document.getElementById('compEdPaper');
    var c = paper.cloneNode(true);
    var box = document.createElement('div');
    c.removeAttribute('id');
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
    c.style.cssText = 'transform:none;box-shadow:none;margin:0';
    Array.prototype.forEach.call(c.querySelectorAll('.comped-on'), function (el) { el.classList.remove('comped-on'); });
    Array.prototype.forEach.call(c.querySelectorAll('.comped-off'), function (el) { el.classList.remove('comped-off'); });
    Array.prototype.forEach.call(c.querySelectorAll('[data-ph]'), function (el) { el.removeAttribute('data-ph'); });
    box.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px';
    box.appendChild(c);
    document.body.appendChild(box);
    try {
      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
      }
      // En el clon, los párrafos con hueco (.comped-fp) llevan las rayas justas
      // para ocupar las mismas líneas que en pantalla, sin recortar con
      // overflow (html2canvas puede cortar la última línea al recortar).
      Array.prototype.forEach.call(c.querySelectorAll('.comped-fp'), function (p) {
        var fill = p.querySelector('.comped-fill');
        var maxH = parseFloat(p.style.maxHeight);
        var lh = parseFloat(getComputedStyle(p).lineHeight);
        p.style.maxHeight = '';
        p.style.overflow = '';
        if (!fill) return;
        if (!maxH || !lh) { fill.textContent = ''; return; }
        var lineas = Math.max(1, Math.round(maxH / lh));
        var limite = lineas * lh + 0.5;
        var medir = function () { return p.getBoundingClientRect().height; };
        fill.textContent = '';
        if (medir() > limite) return;
        var lo = 0, hi = 600;
        while (lo < hi) {
          var medio = Math.ceil((lo + hi) / 2);
          fill.textContent = new Array(medio + 1).join('_');
          if (medir() <= limite) lo = medio; else hi = medio - 1;
        }
        fill.textContent = lo ? new Array(lo + 1).join('_') : '';
      });
      var cv = await window.html2canvas(c, { scale: 2, backgroundColor: '#ffffff', logging: false });
      var W = cv.width, pw = 595.28, k = W / pw, m = 36;
      var ph = Math.floor((841.89 - 2 * m) * k);
      var cx = cv.getContext('2d'), H = cv.height - 100;
      var blank = function (y) {
        var d = cx.getImageData(0, y, W, 1).data;
        for (var i = 0; i < d.length; i += 4) {
          if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) return false;
        }
        return true;
      };
      var pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
      var y = 80, first = true;
      while (y < H) {
        var e = Math.min(y + ph, H);
        if (e < H) {
          var t = e;
          while (t > y + ph * 0.7 && !blank(t)) t--;
          if (t > y + ph * 0.7) e = t;
        }
        var h = e - y;
        var pc = document.createElement('canvas');
        pc.width = W;
        pc.height = h;
        var px = pc.getContext('2d');
        px.fillStyle = '#ffffff';
        px.fillRect(0, 0, W, h);
        px.drawImage(cv, 0, y, W, h, 0, 0, W, h);
        if (!first) pdf.addPage();
        first = false;
        pdf.addImage(pc.toDataURL('image/jpeg', 0.92), 'JPEG', 0, m, pw, h / k);
        y = e;
      }
      pdf.setProperties({ title: 'Compromiso de voluntariado', subject: 'Alta de voluntariado · Grupo Nebak' });
      return pdf.output('blob');
    } finally {
      box.remove();
    }
  }

  function mostrarMsg(texto, esError) {
    var msg = document.getElementById('compEdMsg');
    if (!msg) return;
    msg.textContent = texto || '';
    msg.classList.toggle('comped-msg-err', !!esError);
  }

  async function descargar() {
    if (ocupado) return;
    if (faltanCampos().length) { render(); return; }
    var boton = document.getElementById('compEdDownload');
    var original = boton ? boton.textContent : 'Descargar PDF';
    ocupado = true;
    actualizarBotones();
    try {
      mostrarMsg('Generando PDF…', false);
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
    if (faltanCampos().length) { render(); return; }
    if (!opciones || typeof opciones.onSubmit !== 'function') return;
    var boton = document.getElementById('compEdSend');
    var original = boton ? boton.textContent : 'Enviar documento firmado';
    ocupado = true;
    actualizarBotones();
    try {
      mostrarMsg('Generando PDF…', false);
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
    V.comp = compensacionGestor ? String(o.compensacion || '').trim() : '';
    V.v_nom = String(o.nombre || '').trim();
    V.v_dni = dniN(o.dni || '');
    V.v_calle = String(o.direccion || '').trim();
    V.firma = fechaHoy();
    ['v_nom', 'v_dni', 'v_calle', 'firma'].forEach(function (k) {
      var el = campo(k);
      if (el) el.value = V[k];
    });
  }

  function construir() {
    root = document.createElement('div');
    root.id = 'compEd';
    root.className = 'comped';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'compEdTitle');
    root.hidden = true;
    root.innerHTML =
      '<div class="comped-top">' +
        '<div class="comped-brand">' +
          '<picture><source srcset="../assets/images/brand/logo.avif" type="image/avif"><source srcset="../assets/images/brand/logo.webp" type="image/webp"><img src="../assets/images/brand/logo.jpg" alt="" width="32" height="32"></picture>' +
          '<div><h2 id="compEdTitle">Compromiso de voluntariado</h2><p class="comped-fname">Rellena el documento, fírmalo y envíalo</p></div>' +
        '</div>' +
        '<div class="comped-top-actions">' +
          '<button id="compEdDownload" class="btn btn-secondary comped-btn" type="button" disabled>Descargar PDF</button>' +
          '<button id="compEdSend" class="btn btn-primary comped-btn" type="button" disabled>Enviar documento firmado</button>' +
        '</div>' +
        '<button id="compEdClose" class="comped-close" type="button" aria-label="Cerrar y volver al alta">✕</button>' +
      '</div>' +
      '<div class="comped-app">' +
        '<div class="comped-docpane" id="compEdDocpane">' +
          '<div class="comped-sheet" id="compEdSheet">' +
            '<div class="comped-paper" id="compEdPaper">' + DOC_HTML + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="comped-formpane" id="compEdForm">' +
          '<h2 class="comped-formtitle">Rellena tus datos</h2>' +
          '<p class="comped-lead">Lo que escribes aparece al instante en el documento. También puedes pulsar en cualquier hueco del documento para ir a su campo.</p>' +
          '<div class="comped-prog" aria-hidden="true"><i id="compEdBar"></i></div>' +
          '<div class="comped-cnt" id="compEdCnt"></div>' +
          '<div class="comped-estado" id="compEdEstado" role="status" aria-live="polite"></div>' +
          '<div id="compEdFields">' + htmlCampos() + '</div>' +
          '<fieldset>' +
            '<legend>Firmas</legend>' +
            '<label for="compEdSv">Firma de la persona voluntaria</label>' +
            '<canvas class="comped-pad" id="compEdSv" aria-label="Dibuja tu firma con el ratón o el dedo"></canvas>' +
            '<button type="button" class="comped-clr" data-clr="sv">Borrar firma</button>' +
            '<div id="compEdTpad" hidden>' +
              '<label for="compEdSt">Firma del padre o tutor</label>' +
              '<canvas class="comped-pad comped-pad-dis" id="compEdSt" aria-label="Dibuja la firma del padre, madre o tutor"></canvas>' +
              '<button type="button" class="comped-clr" data-clr="st">Borrar firma</button>' +
            '</div>' +
          '</fieldset>' +
          '<p id="compEdMsg" class="comped-note comped-msg" role="status" aria-live="polite"></p>' +
          '<p class="comped-note">Los botones de descarga y envío se activan cuando todos los campos obligatorios están completos.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    $$('.comped-paper [data-f]').forEach(function (s) {
      s.dataset.ph = compensacionGestor && s.dataset.f === 'comp' ? '' : (PISTAS[s.dataset.f] || '');
    });

    pasos = Array.prototype.slice.call(root.querySelectorAll('#compEdForm fieldset'));

    var fields = document.getElementById('compEdFields');
    fields.addEventListener('input', function (e) {
      var t = e.target;
      var k = t && t.dataset ? t.dataset.campo : '';
      if (!k) return;
      V[k] = t.type === 'checkbox' ? t.checked : t.value;
      if (/^(desde|hasta)_t$/.test(k)) {
        var base = k.slice(0, -2);
        var input = campo(base);
        if (input) {
          input.type = t.checked ? 'text' : 'date';
          input.value = '';
          V[base] = '';
          input.placeholder = t.checked ? 'Ej.: indefinido' : '';
          input.focus();
        }
      }
      render();
    });
    fields.addEventListener('focusin', function (e) {
      var t = e.target;
      if (t && t.dataset && t.dataset.campo) mark(t.dataset.campo);
    });
    fields.addEventListener('focusout', function (e) {
      var t = e.target;
      var k = t && t.dataset ? t.dataset.campo : '';
      if (!k) return;
      tocado[k] = 1;
      if (/dni$/.test(k) && dni(V[k]).ok) t.value = V[k] = dniN(V[k]);
      render();
    });

    var docpane = document.getElementById('compEdDocpane');
    docpane.addEventListener('click', function (e) {
      var s = e.target.closest ? e.target.closest('[data-f]') : null;
      if (!s || (s.closest && s.closest('.comped-off'))) return;
      var k = ORIGEN[s.dataset.f] || s.dataset.f;
      var el = campo(k);
      if (el && !el.disabled) el.focus();
    });

    document.getElementById('compEdDownload').addEventListener('click', descargar);
    document.getElementById('compEdSend').addEventListener('click', enviar);
    document.getElementById('compEdClose').addEventListener('click', function () { if (!ocupado) cerrar(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && abierto && !ocupado) {
        e.preventDefault();
        cerrar();
      }
    });

    pad('sv');
    pad('st');
    addAct();

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { fit(); });
      ro.observe(docpane);
      ro.observe(document.getElementById('compEdPaper'));
    } else {
      window.addEventListener('resize', fit);
    }

    inicializado = true;
  }

  function abrir(opts) {
    opciones = opts || {};
    compensacionGestor = opciones.compensacion !== undefined;
    ultimoFoco = document.activeElement;
    if (!inicializado) construir();
    if (!datosAplicados) { aplicarDatos(); datosAplicados = true; }
    abierto = true;
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('comped-open');
    setInert(true);
    render();
    fit();
    if (window.requestAnimationFrame) window.requestAnimationFrame(fit);
    cargarLibrerias().catch(function () {});
    var cerrarBtn = document.getElementById('compEdClose');
    if (cerrarBtn) cerrarBtn.focus();
  }

  function cerrar() {
    if (!root || !abierto) return;
    abierto = false;
    ocupado = false;
    root.classList.remove('is-open');
    root.hidden = true;
    document.body.classList.remove('comped-open');
    setInert(false);
    var destino = (opciones && opciones.volverA) || ultimoFoco;
    if (destino && typeof destino.focus === 'function' && (destino.offsetWidth || destino.offsetHeight || destino.getClientRects().length)) {
      destino.focus();
    }
  }

  window.NebakCompromisoEditor = { open: abrir, close: cerrar };
})();
