#!/usr/bin/env node
/*
 * Minifica CSS y JS en el artefacto de despliegue sin dependencias externas.
 *
 * - CSS: quita comentarios, compacta espacios y espacios junto a {};,
 *   respetando cadenas.
 * - JS: quita comentarios, sangría y líneas vacías, respetando cadenas,
 *   plantillas y expresiones regulares. Conserva los saltos de línea para no
 *   alterar la inserción automática de punto y coma.
 *
 * Uso:
 *   node scripts/minificar.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function minificarCss(texto) {
  const src = String(texto == null ? '' : texto);
  let out = '';
  let i = 0;
  let quote = '';
  let space = false;
  function flushSpace() {
    if (space && out && !/[\s{};,(]$/.test(out)) out += ' ';
    space = false;
  }
  while (i < src.length) {
    const c = src[i];
    if (quote) {
      out += c;
      if (c === '\\' && i + 1 < src.length) out += src[++i];
      else if (c === quote) quote = '';
      i++;
      continue;
    }
    if (c === '"' || c === "'") { flushSpace(); quote = c; out += c; i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const fin = src.indexOf('*/', i + 2);
      i = fin === -1 ? src.length : fin + 2;
      continue;
    }
    if (/\s/.test(c)) { space = true; i++; continue; }
    if ('{};,'.indexOf(c) !== -1) { out = out.replace(/ $/, ''); out += c; space = false; i++; continue; }
    flushSpace();
    out += c;
    i++;
  }
  return out.replace(/;}/g, '}').trim() + '\n';
}

const REGEX_PREV = new Set(['(', ',', '=', ':', '[', '!', '&', '|', '?', '{', ';', '+', '-', '*', '%', '^', '~', '<', '>']);
const REGEX_KEYWORDS = new Set(['return', 'case', 'throw', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'yield', 'await', 'else', 'do']);

function minificarJs(texto) {
  const src = String(texto == null ? '' : texto);
  let out = '';
  let i = 0;
  let lastSig = '';
  let lastWord = '';
  let spacePending = false;

  function pushSpace() {
    if (out && !/[\s(]$/.test(out)) spacePending = true;
  }
  function emit(ch) {
    if (spacePending) { out += ' '; spacePending = false; }
    out += ch;
  }
  function wordChar(ch) { return /[A-Za-z0-9_$]/.test(ch); }

  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1];

    // Cadenas y plantillas: se conservan tal cual.
    if (c === '"' || c === "'" || c === '`') {
      const quote = c;
      emit(c);
      i++;
      while (i < src.length) {
        const d = src[i];
        emit(d);
        if (d === '\\' && i + 1 < src.length) { emit(src[++i]); i++; continue; }
        i++;
        if (d === quote) break;
      }
      lastSig = quote;
      lastWord = '';
      continue;
    }

    // Comentario de bloque.
    if (c === '/' && next === '*') {
      const fin = src.indexOf('*/', i + 2);
      i = fin === -1 ? src.length : fin + 2;
      pushSpace();
      continue;
    }

    // Comentario de línea.
    if (c === '/' && next === '/') {
      const fin = src.indexOf('\n', i + 2);
      i = fin === -1 ? src.length : fin;
      continue;
    }

    // Expresión regular literal (según el token anterior).
    if (c === '/') {
      const puedeRegex = lastSig === '' || REGEX_PREV.has(lastSig) || REGEX_KEYWORDS.has(lastWord);
      if (puedeRegex) {
        emit(c);
        i++;
        let enClase = false;
        while (i < src.length) {
          const d = src[i];
          emit(d);
          if (d === '\\' && i + 1 < src.length) { emit(src[++i]); i++; continue; }
          i++;
          if (d === '[') enClase = true;
          else if (d === ']') enClase = false;
          else if (d === '/' && !enClase) break;
        }
        lastSig = '/';
        lastWord = '';
        continue;
      }
    }

    // Espacios y saltos de línea: solo se conserva un salto simple cuando toca.
    if (c === '\n' || c === '\r') {
      if (c === '\r' && next === '\n') i++;
      i++;
      // Se descartan líneas vacías y la sangría; se conserva un salto para ASI.
      while (i < src.length && (src[i] === ' ' || src[i] === '\t' || src[i] === '\r')) i++;
      if (src[i] === '\n') {
        while (i < src.length && (src[i] === '\n' || src[i] === '\r' || src[i] === ' ' || src[i] === '\t')) i++;
      }
      if (out && !out.endsWith('\n')) out += '\n';
      spacePending = false;
      lastSig = ';';
      lastWord = '';
      continue;
    }
    if (c === ' ' || c === '\t') {
      i++;
      pushSpace();
      continue;
    }

    emit(c);
    if (wordChar(c)) {
      lastWord += c;
    } else {
      lastWord = '';
    }
    if (!/\s/.test(c)) lastSig = c;
    i++;
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function procesar(root) {
  const base = path.resolve(root || path.join(__dirname, '..'));
  const resultados = [];
  const cssPath = path.join(base, 'css', 'main.css');
  if (fs.existsSync(cssPath)) {
    const antes = fs.readFileSync(cssPath, 'utf8');
    const despues = minificarCss(antes);
    fs.writeFileSync(cssPath, despues, 'utf8');
    resultados.push({ archivo: 'css/main.css', antes: antes.length, despues: despues.length });
  }
  const jsDir = path.join(base, 'js');
  if (fs.existsSync(jsDir)) {
    fs.readdirSync(jsDir).filter(function (n) { return n.endsWith('.js'); }).sort().forEach(function (nombre) {
      const ruta = path.join(jsDir, nombre);
      const antes = fs.readFileSync(ruta, 'utf8');
      const despues = minificarJs(antes);
      fs.writeFileSync(ruta, despues, 'utf8');
      resultados.push({ archivo: 'js/' + nombre, antes: antes.length, despues: despues.length });
    });
  }
  return resultados;
}

if (require.main === module) {
  const res = procesar(path.join(__dirname, '..'));
  const totalAntes = res.reduce(function (n, r) { return n + r.antes; }, 0);
  const totalDespues = res.reduce(function (n, r) { return n + r.despues; }, 0);
  res.forEach(function (r) {
    console.log(r.archivo + ': ' + r.antes + ' -> ' + r.despues + ' bytes');
  });
  const pct = totalAntes ? Math.round((1 - totalDespues / totalAntes) * 100) : 0;
  console.log('total: ' + totalAntes + ' -> ' + totalDespues + ' bytes (-' + pct + '%)');
}

module.exports = { minificarCss, minificarJs, procesar };
