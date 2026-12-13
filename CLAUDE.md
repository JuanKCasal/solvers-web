# CLAUDE.md — solvers-web

Guía de trabajo para Claude (y cualquier colaborador) en este repositorio.
**Leer también `HANDOFF.md` al iniciar cada sesión y actualizarlo al terminar.**

## Proyecto

Sitio web corporativo estático de **Solvers Industriales, C.A.** (RIF J-500294450), empresa venezolana de
servicios de ingeniería mecánica, metalmecánica, eléctrica y civil para los sectores petrolero, petroquímico
e hidrológico (clientes: PDVSA, Pequiven, Hidroven, HidroCaribe, Empresa Nacional de Transporte).

- Responsable técnico: Juan Casal (GitHub **@JuanKCasal**, casaljuanc@gmail.com).
- Dominio: **solversindustriales.com** (comprado vía Google Workspace; DNS en **Squarespace Domains**). Sitio en producción con HTTPS.
- Repositorio: `github.com/JuanKCasal/solvers-web` (público). Copia local: `C:\dev\solvers-web` (Windows).
- Objetivo: presencia profesional y captación de contactos B2B (contratistas, gerentes de mantenimiento,
  procura de empresas del sector energético).

## Fuente de verdad del contenido

- `docs/empresa.md` → todos los datos de la empresa (servicios, clientes, contacto, visión, flota, marca).
- **No inventar** cifras, certificaciones, clientes, años, direcciones, testimonios ni proyectos. Si falta un dato,
  dejar un marcador visible solo en desarrollo (`TODO(contenido): …`) y anotarlo en `HANDOFF.md`.
- Las erratas del brochure (inglés) se corrigen en la web; ver `docs/empresa.md` §6.

## Decisiones tomadas (19-oct-2026)

| Tema | Decisión |
|---|---|
| Tipo de sitio | Estático, sin backend |
| Stack | **Astro 7** + CSS propio con variables (sin frameworks de UI) + `@astrojs/sitemap`; tipografías Barlow / Barlow Condensed autoalojadas (`@fontsource`) |
| Hosting | **GitHub Pages**, despliegue con **GitHub Actions** (`withastro/action` + `actions/deploy-pages`) en cada push a `main` |
| Dominio | `solversindustriales.com` (apex) + `www` → redirige al apex; HTTPS forzado |
| Idiomas | **Bilingüe**: español principal en `/`, inglés en `/en/` con slugs traducidos. Rutas manuales en `src/i18n/routes.ts` (no se usa el i18n nativo de Astro porque los slugs difieren por idioma) |
| Estructura | **Multipágina** (ver mapa abajo) |
| Contacto | Botón flotante de **WhatsApp** (+58 412-411 4055), **email** y **formulario**: servicio externo configurable en `src/config/site.ts` (`CONTACT_FORM`); sin configurar, el formulario abre el correo (mailto) |
| Dirección visual | **Industrial sobrio**: fondos claros, header/footer azul marino, acentos naranja, fotos protagonistas |

## Mapa del sitio

| ES | EN | Contenido |
|---|---|---|
| `/` | `/en/` | Hero, propuesta de valor, líneas de servicio, clientes, trabajos destacados, CTA |
| `/nosotros/` | `/en/about/` | Quiénes somos, visión (misión pendiente), experiencia del equipo |
| `/servicios/` | `/en/services/` | Índice de líneas de servicio |
| `/servicios/proyectos-y-mantenimiento/` | `/en/services/projects-and-maintenance/` | §4.1 |
| `/servicios/limpieza-quimica-industrial/` | `/en/services/industrial-chemical-cleaning/` | §4.9 |
| `/servicios/mantenimiento-mecanico/` | `/en/services/mechanical-maintenance/` | §4.3 |
| `/servicios/refractarios-y-aislamiento-termico/` | `/en/services/refractories-and-thermal-insulation/` | §4.4 |
| `/servicios/obras-civiles/` | `/en/services/civil-works/` | §4.5 |
| `/servicios/procura/` | `/en/services/procurement/` | §4.2 |
| `/maquinaria-y-equipos/` | `/en/equipment-rental/` | §4.6–4.8 |
| `/proyectos/` | `/en/projects/` | Galería de trabajos ejecutados (casos 1–9 + civiles) |
| `/contacto/` | `/en/contact/` | Formulario, WhatsApp, teléfonos, email |
| `/404` | — | Página de error bilingüe |

## Estructura de carpetas

```
solvers-web/
├── CLAUDE.md, HANDOFF.md, README.md
├── astro.config.mjs        # site/base (SITE_URL, BASE_PATH por variable de entorno), sitemap
├── docs/empresa.md         # contenido de la empresa (fuente de verdad)
├── brand/                  # logo vectorial original (PDF) y SVG derivados
├── fuentes/brochure/       # brochure PDF y fotos extraídas (material crudo; no se publica)
├── brochure/              # brochure PDF propio + material CONFIDENCIAL — ignorado por git, solo local (ver brochure/README.md)
├── public/                 # CNAME, robots.txt, favicon(s), og-image.jpg, logo-solvers.png
│   └── formularios/        #   app estática Formularios SOLVERS (PWA, sin build; ver abajo)
├── src/
│   ├── assets/brand/       #   logos usados por el sitio
│   ├── assets/fotos/<cat>/ #   fotos optimizadas por Astro (los collages del brochure ya están recortados)
│   ├── config/site.ts      #   datos de contacto, clientes, WhatsApp, CONTACT_FORM
│   ├── data/               #   servicios.ts, proyectos.ts, equipos.ts, images.ts (contenido ES/EN)
│   ├── i18n/               #   routes.ts (mapa de rutas ES/EN, href() con base) y ui.ts (textos de interfaz)
│   ├── components/         #   Header, Footer, PageHero, ServiceCard, Gallery (lightbox), ContactForm, CtaBand, Icon, WhatsAppFloat
│   ├── layouts/BaseLayout  #   <head> SEO (canonical, hreflang, OG, JSON-LD Organization)
│   ├── views/              #   una vista por página, recibe `lang`
│   └── pages/              #   rutas ES en raíz, EN bajo /en/ (archivos finos que llaman a views/)
└── .github/workflows/deploy.yml
```

Reglas:
- **Todo enlace interno** se construye con `href()` / `route()` de `src/i18n/routes.ts` (respetan el base path).
- Agregar una página = crear la vista en `src/views/`, las dos rutas en `src/pages/` y la clave en `ROUTES`.
- Agregar fotos = copiarlas a `src/assets/fotos/<categoria>/` y referenciarlas en `src/data/` (ruta relativa a `fotos/`).
- `fuentes/` nunca se enlaza desde el sitio.
- `brochure/` está en `.gitignore`: nunca copiar su contenido a `src/`, `public/`, `docs/` ni `fuentes/` (el repo es público).

## Formularios SOLVERS (`public/formularios/`)

App de formularios de campo en **https://solversindustriales.com/formularios/** (HTML + CSS + JS con módulos ES, sin build;
jsPDF en `vendor/`; PWA con `sw.js` de alcance `/formularios/`; datos solo en el teléfono: localStorage `fs:*` y fotos en IndexedDB).
Especificación en `docs/formularios/`. Formularios: Inspección Acueducto (`js/forms/acueducto/`) y Mantenimiento de bombas
(`js/forms/bomba/`, en construcción por fases). Comunes: `js/equipo.js` (paso Equipo), `js/pdfkit.js` (encabezado, tablas y pie del PDF).
Bombas lleva Sitio, Recepción, Desarme, Eje, Mediciones, END, Diagnóstico, Reparación y ensamble, Pruebas en taller,
Montaje y alineación y Puesta en marcha (`end.js`, `diag.js`, `rep.js`, `pruebas.js`, `montaje.js`, `arranque.js`); falta Historial por TAG.
**Levantamiento izaje cono-riser** (`js/forms/izaje/`, v1.11.0, prefijo LV): levantamiento de campo del proyecto solvers-izaje (regenerador D-6103/04,
según SOL-IZJ-MEM-001 Rev. C). Medición indirecta en `calc.js` (radio por circunferencia, ángulo por arco/cuerda desde la marca o desde otro punto,
cota desde un nivel, descentramiento por mínimos cuadrados, plomo con plomada); fichas por punto en `puntos.js`; tablas como tarjetas en `tablas.js`;
fotos + **croquis a mano** y **anotar sobre una foto** (lápiz con presión, palma ignorada) en `medios.js` (lienzo `.croq`, z-index 60; sus hojas a 70).
Ejemplos para restaurar en `docs/formularios/ejemplos/` (generadores en Python; las fotos reales de Bombas van en
`ejemplos/fotos-bomba/<id>.jpg` y reemplazan los cuadros «FOTO DE EJEMPLO»).
Fases condicionales: la sección declara `when(d)` y `na: { text, k, label }` (aviso «no aplica» con botón que marca la casilla `k` de General).
Campos condicionales: cualquier campo del esquema acepta `when(d)` (se oculta solo; `applyWhen` en `engine.js`).
Unidad variable: un `number` con `unitK` muestra como unidad el valor de otro campo (p. ej. `prue.presU`, bar / psi).
Fotos por fase: `forms/bomba/fotos.js` (`slotFotos` con leyenda, `slotFotosReq` para fotos obligatorias, `fotosInforme` arma el anexo).

- Astro la copia tal cual; no usa `href()`/`route()` ni `src/i18n` (es una app aparte, solo en español) y no entra al sitemap
  (`robots.txt` → `Disallow: /formularios/`, `noindex`).
- En cada cambio publicable: subir `VERSION` en `sw.js` **y** `APP_VERSION` en `js/config.js`; archivos nuevos → `ASSETS` de `sw.js`.
  La app busca la versión nueva sola (al abrir, al volver y cada 30 min) y recarga; Ajustes → «Buscar actualización» la fuerza.
- Compatibilidad: los informes viven en los teléfonos; si cambian claves, subir `DATA_V` y adaptar `migrate()` del formulario.
- Nuevo formulario: carpeta `js/forms/<id>/` (copiar acueducto), registrarlo en `js/forms/registry.js`, sumar archivos a `ASSETS`.
- **Estándar** (`docs/formularios/estandar-formularios.md`): ajustes en dos niveles — generales en `#/ajustes` (personas, instrumentos,
  listas comunes, unidad principal, respaldo) y de cada formulario en `#/f/<id>/ajustes` (botón ⚙), **declarativos**
  (`schema.settings = { defaults, lists, sections }`, motor `js/ajustes.js`) y guardados en `fs:settings` → `forms.<id>`.
  Herramientas propias (Consolidado…) van en `form.tools(s)`, dentro de la pantalla del formulario; el inicio muestra solo formularios.
  Longitudes de precisión: se guardan en mm y se capturan en la unidad principal (`js/unidades.js`); Acueducto siempre en mm.
- Identidad: encabezado azul `#001B50` con el logo blanco y franja naranja; nunca el logo de letras negras sobre blanco en la app
  (el PDF sí usa `img/logo-solvers.png`).
- Probar: Playwright (Python) con `Pixel 7` / `iPhone 13`, `service_workers='block'`, sin errores de consola; descargar el PDF y mirarlo.

## Identidad visual

- Logos: `brand/logo-solvers.svg` (fondo claro), `brand/logo-solvers-blanco.svg` (fondo oscuro), `brand/isotipo-solvers.svg` (favicon).
- No redibujar, deformar ni recolorear el logo fuera de estas variantes.
- Tokens de color:
  - `--color-naranja: #FE3600` (marca; contraste 3.7:1 sobre blanco → solo texto grande/íconos/botones)
  - `--color-naranja-texto: #C42A00` (variante para enlaces/texto pequeño sobre blanco, 5.7:1)
  - `--color-azul: #001B50` (fondos, header/footer; 16.5:1 con blanco)
  - `--color-naranja-boton: #D42E00` (fondo de botones con texto blanco, 5.0:1)
  - `--color-negro: #000`, `--color-blanco: #fff`; neutros en `src/styles/global.css`. WhatsApp: `#0E7A40`.
- Tipografía: **Barlow** (texto) y **Barlow Condensed** (títulos, botones, etiquetas en mayúsculas), autoalojadas.
- Estilo: industrial, sobrio, fotográfico; transmitir seguridad y capacidad técnica.

## Convenciones

- **Idioma de trabajo:** español (documentación, comentarios y mensajes de commit).
- **Commits:** Conventional Commits en español (`feat:`, `fix:`, `docs:`, `chore:`, `style:`, `refactor:`, `content:`).
- **Rama principal:** `main` (despliega a producción). Trabajo grande en ramas `feat/...` y PR.
- **Finales de línea:** LF (forzado por `.gitattributes`); el repo se edita desde Windows.
- **Nombres de archivo:** minúsculas, kebab-case, sin acentos ni espacios.
- **Textos:** cada texto visible existe en ES y EN; nada de cadenas duras en componentes (usar `src/i18n/`).
- **Imágenes:** siempre vía `astro:assets` (WebP/AVIF, `width`/`height`, `alt` descriptivo en ambos idiomas, `loading="lazy"` salvo el hero).
- **Accesibilidad:** WCAG 2.1 AA (contraste, foco visible, navegación por teclado, `lang` correcto, landmarks).
- **SEO:** `<title>` y meta description por página e idioma, `hreflang` es/en/x-default, canonical, sitemap (`@astrojs/sitemap`),
  Open Graph, JSON-LD `Organization`/`LocalBusiness` con datos de `docs/empresa.md`.
- **Rendimiento:** objetivo Lighthouse ≥ 95 en las 4 categorías; JS mínimo (islas solo donde haga falta).
- **Logos de clientes:** no publicarlos sin autorización escrita; mientras tanto, solo nombres en texto.
- **Privacidad:** sin trackers por defecto; si se añade analítica, preferir una sin cookies.

## Comandos (Node ≥ 22.22; recomendado Node 24 LTS)

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # genera dist/
npm run preview
```

## Despliegue y DNS (resumen; detalle en HANDOFF.md)

- GitHub Pages con origen "GitHub Actions" (`.github/workflows/deploy.yml`: checkout@v7, withastro/action@v6, deploy-pages@v5). `public/CNAME` = `solversindustriales.com`.
- `astro.config.mjs` usa por defecto `site = https://solversindustriales.com` y `base = /`. Para publicar en `juankcasal.github.io/solvers-web/` antes del DNS, definir las variables de repositorio `SITE_URL=https://juankcasal.github.io` y `BASE_PATH=/solvers-web` (y borrarlas al activar el dominio).
- DNS del apex: registros A/AAAA de GitHub Pages; `www` CNAME → `juankcasal.github.io`.
- **No tocar** los registros MX/SPF/DKIM/DMARC de Google Workspace.
- GitHub Pages en cuentas personales gratuitas exige **repositorio público** (privado requiere GitHub Pro).

## Calidad (verificado en cada entrega)

- `npm run build` sin errores ni advertencias; enlaces internos y `srcset` sin rotos.
- axe-core (WCAG 2 A/AA) sin violaciones en las páginas principales; sin scroll horizontal a 390 px.

## Notas del entorno

- Las sesiones con Claude trabajan sobre `C:\dev\solvers-web` a través del puente de escritorio (shell Linux con la carpeta montada);
  git se ejecuta desde ahí con identidad local `Juan Casal <casaljuanc@gmail.com>`.
- **Dos PC** con copia del repo en `C:\dev\solvers-web`: **Elizabeth** y **juankpc** (desde el 01-12-2026). Al empezar: `git pull`;
  al terminar: commit + `git push`. No cambiar de PC con commits sin subir. La tarea de Claude se enlaza a una PC a la vez.
- Si Git para Windows reclama "dubious ownership": `git config --global --add safe.directory C:/dev/solvers-web`.
- Claude no puede hacer `git push` (no tiene credenciales): hace commit local y Juan ejecuta `git push` en PowerShell.
  **Siempre** darle a Juan los comandos exactos de PowerShell al final (pedido de Juan, 30-11-2026):
  `cd C:\dev\solvers-web` · `git status` · `git log --oneline -3` · `git push`.
- Si un commit hecho por Claude deja archivos `.lock` en `.git`, pedir permiso de borrado de la carpeta y limpiarlos.
- **Navegadores:** hay dos Chrome con Claude in Chrome — Browser 1 = GitHub (casaljuanc@gmail.com) y Browser 2 =
  presidencia@solversindustriales.com (Workspace, Squarespace DNS, Search Console). Ver tabla en `HANDOFF.md`.
- Producción: **https://solversindustriales.com** (HTTPS forzado; DNS en Squarespace Domains).
