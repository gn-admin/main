# CHANGELOG.md - Grupo Nebak

Historial resumido del proyecto. Ordenado de mas reciente a mas antiguo.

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
