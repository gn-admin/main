# AGENTS.md - Grupo Nebak (sitio web publicado)

Guia operativa para agentes y desarrolladores que trabajen en este repositorio.

## Proyecto

- Repositorio de despliegue: `gn-admin/main`
- URL publica: https://www.gruponebak.net/
- Hosting: GitHub Pages (Actions), rama `main`.
- Sitio estatico: HTML en raiz, `css/`, `js/`, `assets/`, `data/`.

## Estructura principal

- `*.html` y carpetas `*/index.html`: paginas del sitio.
- `css/main.css`: estilos.
- `js/`: logica de cliente (formularios, chat, publicaciones, prerender helpers).
- `scripts/`: `exportar-datos.js`, `prerender.js`, `prerender-paginas.js`, `check-links.js`.
- `data/`: JSON estaticos consumidos por el sitio (fallback incluido).
- `.github/workflows/`: deploy (`pages.yml`) y tests (`tests.yml`).
- `AGENTS.md`, `CHANGELOG.md`, `MEMORY.md`: documentacion principal (solo estos tres MD en raiz).
- `local/`: documentacion confidencial, ignorada por Git.

## Comandos

```powershell
node --test
node scripts/prerender.js --dry
node scripts/check-links.js .
node scripts/exportar-datos.js --dry
node scripts/exportar-datos.js --soft
```

- `node --test` ejecuta las pruebas locales (no versionadas).
- `node scripts/prerender.js --dry` valida el prerender sin escribir.
- El deploy ejecuta `exportar-datos.js --soft` y luego `prerender.js`.

## Convenciones

- No commitear secretos, tokens, IDs sensibles ni `.env`.
- Las pruebas y fixtures viven solo en local (`tests/` esta ignorado).
- La documentacion se reduce a `AGENTS.md`, `CHANGELOG.md` y `MEMORY.md`.
- La informacion confidencial va en `local/` (ignorado).
- Mantener `node --test` en verde tras cada cambio.
- Los datos generados (`publicaciones/`, `sitemap.xml`, `robots.txt`) no se commitean.
- PowerShell en Windows: usar `;` en vez de `&&`.

## Despliegue

- Push a `main` o ejecucion manual dispara `.github/workflows/pages.yml`.
- El workflow ejecuta tests, exporta datos estaticos, prerenderiza fichas y sitemap, valida enlaces y despliega.
- No hay service worker propio en `main`.

## Notas de trabajo

- Los cambios en HTML incluyen bloques SEO entre `<!-- seo:start -->` y `<!-- seo:end -->`.
- Las versiones de assets (`?v=...`) deben incrementarse al cambiar JS/CSS relevantes.
- El modo de formularios esta activo (`enabled: true`) con EmailJS + reCAPTCHA v2.
- El alta de voluntariado (`alta-voluntariado/`) usa su propio flujo DNI -> documento con reCAPTCHA v2 invisible en ambos pasos; no pasa por EmailJS.
- La firma del contrato de adopción vive en `firma-contrato/` (DNI -> OTP -> descarga/editor PDF). Los endpoints públicos son `contrato-firma-*` y el enlace nuevo es `PUBLIC_WEB_BASE_URL/firma-contrato/?token=...`.
- El cliente lee primero JSON estatico (`data/publicaciones.json`) y usa GAS solo como fallback.
