#!/usr/bin/env node
'use strict';

/*
 * Genera js/tema-config.js, el archivo que lee js/navidad.js al cargar.
 *
 * El valor se puede fijar, por orden de prioridad:
 *   1. --navidad=auto|1|0
 *   2. Variable de entorno NAVIDAD_MODE (GitHub Actions: vars.NAVIDAD_MODE)
 *   3. Archivo .env en la raíz del repo (solo local, ignorado por Git)
 *   4. auto (temporada: 1 de diciembre - 6 de enero)
 *
 * Uso:
 *   node scripts/build-tema.js
 *   node scripts/build-tema.js --navidad=1
 *   node scripts/build-tema.js --dry
 */

const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..');
const DESTINO = path.join(RAIZ, 'js', 'tema-config.js');

const VALORES = /^(auto|1|0)$/;

function normalizar(valor) {
  const s = String(valor === undefined || valor === null ? '' : valor).trim().toLowerCase();
  if (!s) return null;
  if (/^(auto|temporada|season)$/.test(s)) return 'auto';
  if (/^(1|on|si|sí|true|yes)$/.test(s)) return '1';
  if (/^(0|off|no|false)$/.test(s)) return '0';
  return null;
}

function leerDotEnv() {
  const archivo = path.join(RAIZ, '.env');
  const salida = {};
  if (!fs.existsSync(archivo)) return salida;
  const lineas = fs.readFileSync(archivo, 'utf8').split(/\r?\n/);
  for (const linea of lineas) {
    const m = linea.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let valor = m[2];
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    salida[m[1]] = valor;
  }
  return salida;
}

function leerArgumento(nombre) {
  const prefijo = '--' + nombre + '=';
  const arg = process.argv.slice(2).find((a) => a.indexOf(prefijo) === 0);
  return arg ? arg.slice(prefijo.length) : null;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Uso: node scripts/build-tema.js [--navidad=auto|1|0] [--dry]');
    return;
  }

  const env = leerDotEnv();
  const candidatos = [
    { origen: '--navidad', valor: leerArgumento('navidad') },
    { origen: 'NAVIDAD_MODE', valor: process.env.NAVIDAD_MODE !== undefined ? process.env.NAVIDAD_MODE : '' },
    { origen: '.env', valor: env.NAVIDAD_MODE !== undefined ? env.NAVIDAD_MODE : '' }
  ];

  let elegido = null;
  let origen = 'por defecto';
  for (const c of candidatos) {
    if (c.valor === undefined || c.valor === null) continue;
    const bruto = String(c.valor).trim();
    if (bruto === '') continue;
    const v = normalizar(bruto);
    if (v !== null) { elegido = v; origen = c.origen; break; }
    console.warn('Aviso: ' + c.origen + '="' + bruto + '" no es válido (auto|1|0). Se ignora.');
  }
  if (elegido === null) elegido = 'auto';
  if (!VALORES.test(elegido)) throw new Error('Valor de tema no válido: ' + elegido);

  const contenido = [
    '/* Generado por scripts/build-tema.js. No editar a mano.',
    '   auto = temporada (1 de diciembre - 6 de enero); 1 = siempre; 0 = nunca.',
    '   Se controla con NAVIDAD_MODE en .env (local) o en la variable de',
    '   repositorio de GitHub Actions (Settings > Secrets and variables > Actions). */',
    "window.NEBAK_TEMA = { navidad: '" + elegido + "' };",
    ''
  ].join('\n');

  const anterior = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : '';
  if (args.includes('--dry')) {
    console.log('build-tema (dry): ' + elegido + ' (' + origen + ') -> ' + path.relative(RAIZ, DESTINO));
    return;
  }

  if (anterior === contenido) {
    console.log('build-tema: sin cambios (' + elegido + ', ' + origen + ')');
    return;
  }
  fs.writeFileSync(DESTINO, contenido, 'utf8');
  console.log('build-tema: ' + elegido + ' (' + origen + ') -> ' + path.relative(RAIZ, DESTINO));
}

main();
