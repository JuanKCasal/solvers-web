# HANDOFF — solvers-web

Estado vivo del proyecto. **Actualizar al final de cada sesión** (qué se hizo, qué sigue, qué falta saber).

## Punto de partida — 29-nov-2026 (sesión 7): Formularios SOLVERS

**Nuevo bloque de trabajo:** app de formularios de campo en **https://solversindustriales.com/formularios/** (carpeta
`public/formularios/`, app estática aparte del sitio Astro). Primer formulario: **Inspección Acueducto** (inspección interna
de la tubería de 72" para HIDROVEN; proyecto `C:\dev\solvers-tuberia-72`, D-101).

- **Especificación acordada con Juan:** `docs/formularios/inspeccion-acueducto.md` (decisiones, pantallas, estimado de 250 m).
- **Maqueta v2** (datos de ejemplo): `docs/formularios/maqueta-inspeccion-acueducto.html`. Juan aprobó la v1; la v2 suma
  plan de 250 m, horas, ancho de defectos, paso «último registro + paso» y consolidado de la línea. **Aceptada (29-nov).**
- **Base de código:** copiar la arquitectura de `C:\dev\formularios-merex` (motor genérico, `js/forms/<id>/`, PWA, jsPDF,
  localStorage + IndexedDB) y adaptarla a la identidad SOLVERS. No modificar formularios-merex.
- **Siguiente paso exacto:** crear `public/formularios/` (index.html, manifest, sw.js con scope
  `/formularios/`, css, js/engine, js/forms/acueducto/…), agregar `Disallow: /formularios/` a `public/robots.txt`, probar con
  Playwright (Pixel 7 / iPhone 13, sin service worker) y verificar que `npm run build` copie la carpeta sin advertencias.
- **Confirmado por Juan (29-nov), como valores de trabajo aproximados** (ni los 680 m ni los 500 m entre manholes son exactos):
  reparto de equipos — E1 por MH-B 250 m hacia MH-C; E2 por MH-C 250 m hacia MH-B; E3 30 m de MH-B hacia MH-A y luego
  150 m de MH-C hacia MH-D (2 informes) — y abscisas MH-A 0+000, MH-B 0+480, MH-C 0+980, MH-D 1+480. Van como valores
  por defecto **editables en Ajustes**. Maqueta v2 aceptada: la próxima sesión arranca programando.
- Git (29-nov): esta PC (Elizabeth) estaba al día con `origin/main`; si hay cambios en la PC juank, hacer `git push` allá y
  `git pull` aquí antes de programar.

## Estado del sitio — 07-nov-2026 (fin de sesión 6)

**Fase:** 1 · Sitio v1 publicado en **https://solversindustriales.com** con HTTPS, DMARC en monitoreo y Search Console verificado. Pendiente: formulario y contenido.

### Hecho
**Sesión 1**
- Información del brochure → `docs/empresa.md`; brochure en PDF y 49 fotos → `fuentes/brochure/`.
- Logo vectorial (`brand/`) y paleta de marca. Repo inicializado y subido a `github.com/JuanKCasal/solvers-web`.

**Sesión 2**
- Proyecto **Astro 7.4** con `@astrojs/sitemap`, Barlow/Barlow Condensed autoalojadas, CSS propio.
- 22 páginas + 404: Inicio, Nosotros, Servicios (índice + 5 detalles), Proyectos (11 trabajos con galería), Maquinaria y equipos, Contacto — en español e inglés.
- Collages del brochure recortados en fotos individuales → `src/assets/fotos/` (95 fotos; Astro genera WebP).
- SEO: title/description por página, canonical, hreflang es/en/x-default, Open Graph (`public/og-image.jpg`), JSON-LD `Organization`, sitemap, robots.txt.
- Botón flotante de WhatsApp, galería con visor accesible, menú móvil, formulario de contacto (modo mailto hasta configurar servicio).
- Workflow `.github/workflows/deploy.yml` (checkout@v7, withastro/action@v6 con Node 24, deploy-pages@v5).
- Verificado: build limpio, 0 enlaces rotos, axe-core WCAG A/AA sin violaciones, sin scroll horizontal en 390 px.

**Sesión 3–4:** Pages activado, DNS en Squarespace → GitHub Pages, dominio propio verificado con HTTPS forzado (detalle abajo).

**Verificación previa a la sesión 6 (07-nov-2026)** — todo OK:
- Repo local limpio y sincronizado con `origin/main` (`a0caa2b`); sin `.lock` en `.git`.
- GitHub: repo público; 7 ejecuciones del workflow, las 6 últimas en verde (la #1 falló antes de activar Pages); Pages con origen
  GitHub Actions, dominio `solversindustriales.com` con "DNS check successful" y **Enforce HTTPS** activo.
- Web: las 22 URL del sitemap responden 200 con title, description, canonical, hreflang (3) y un `h1`; 22 enlaces internos y 180 recursos
  (imágenes/srcset/CSS/JS) sin rotos; 404 propia funciona; `http://` y `www` redirigen a `https://solversindustriales.com/`; sin errores de consola.
- DNS público: A ×4 de GitHub, `www` CNAME, MX Google, SPF, `google-site-verification` y DMARC `p=none` presentes.
- No revisado: Search Console (Browser 2 no estaba conectado).

**Sesión 6 (07-nov-2026) — brochure PDF (en revisión)**
- Brochure corporativo en PDF (carta vertical, 14 págs., solo español) en `brochure/salida/brochure-solvers-2026.pdf`, con fuente
  regenerable en `brochure/fuente/` (ver `brochure/README.md`). **`brochure/` está en `.gitignore`: nunca se publica** (contiene material confidencial).
- Incluye sección "Limpiezas químicas y mantenimiento en refinerías" (págs. 5–8) con el caso de la parada de la **Unidad FCC de la Refinería El Palito**
  redactado como experiencia del personal (sin año): caldera B-6102 (limpieza química y reemplazo de tubos), limpieza química de la torre
  fraccionadora D-6202 y despojadores D-6203/D-6204 (ALC)/D-6224 (APC), y reparaciones en el separador de 3.ª etapa.
- La presentación de terceros (`brochure/material/confidencial/`) **no se cita ni se usa** (ni fotos, esquemas, cifras ni marcas).
- Fotos de la FCC: 8 recortadas sin caras ni logos de casco de terceros (`brochure/fuente/fcc/`).
- v2 aprobada por Juan: fotos de la web escaladas con Real-ESRGAN, sin transparencias (un visor las pintaba rosadas), más contraste.
- **Web:** nuevo servicio **Limpieza química industrial** (`/servicios/limpieza-quimica-industrial/`, `/en/services/industrial-chemical-cleaning/`),
  ícono `flask`, foto `src/assets/fotos/limpieza-quimica/caldera-haces-tubos.jpg`; contadores "7 líneas de servicio".
  Correo de la web → **contacto@solversindustriales.com**. Corregido `label-content-name-mismatch` del selector de idioma.
  Verificado: build sin advertencias (24 páginas), 208 enlaces/recursos sin rotos, axe WCAG A/AA 0 violaciones en 9 páginas, sin scroll horizontal a 390 px.
- **Fotos de la web mejoradas:** las 92 fotos de `src/assets/fotos/` (todas menos `limpieza-quimica/`) escaladas ×4 con Real-ESRGAN
  (script `brochure/fuente/sr.py`, ncnn en CPU) y reducidas a ≤1000 px (JPEG q84; carpeta ~11 MB). Mismos nombres: sin cambios de código.
  La IA inventa algo de textura (sobre todo en caras pequeñas); los originales siguen en `fuentes/brochure/fotos/` y en el historial de git.
  Verificado: build sin advertencias, 337 enlaces/recursos sin rotos, axe 0 violaciones, 390 px OK.
- **Proporciones corregidas:** 18 fotos extraídas de los collages del brochure original venían estiradas/achatadas (el autor las
  ajustó sin mantener la proporción). Se llevaron a la proporción estándar más cercana (4:3, 3:4, 16:9, 9:16 o 1:1) encogiendo el lado
  estirado: caldera-02…05, tuberia-01/03/04/05, combustible-05, civiles-a01/b03, bombas-03/04/h02/h06/h09/h11/h12. Aplicado también al brochure.

**Sesión 5 (22-oct-2026)**
- **DMARC** creado en Squarespace: `TXT _dmarc  v=DMARC1; p=none; rua=mailto:presidencia@solversindustriales.com; fo=1` (resuelve en DNS público).
- **Search Console:** propiedad de **dominio** `solversindustriales.com` (cuenta presidencia@) verificada con
  `TXT @ google-site-verification=wDSJwH2Jgpw2zadYA_qeeAa_neq3Y82oZFum8r2WxrI` (**no borrarlo**: Google revalida). Sitemap
  `https://solversindustriales.com/sitemap-index.xml` enviado (estado *Success*). Indexación solicitada para `/` y `/en/`.
  - Ojo: `/` figuraba "Indexada, aunque bloqueada por robots.txt" por un rastreo del **12-oct-2026** (página de aparcamiento previa al sitio).
    El robots.txt actual permite todo; se pidió reindexar. Revisar en unos días en Search Console → Inspección de URL.
- **Maquinaria y equipos (comentarios de Solvers):** la página ahora tiene 3 secciones:
  1. *Alquiler de maquinaria* (5 equipos Volvo/compactador + **Camión Pickman**, con las fotos del camión con grúa articulada).
  2. *Alquiler de equipos y herramientas*: Soldadura de electrodos revestidos (ícono, sin foto), Moto soldadoras (foto Lincoln a motor),
     Sandblasting (foto del compresor CP), Pintura (ícono nuevo `paint`, sin foto).
  3. *Equipos de apoyo*: compresor portátil y torre de iluminación.
  Servicio `maquinaria` renombrado a "Alquiler de maquinaria y equipos" / "Machinery and equipment rental"; meta descriptions ES/EN y `docs/empresa.md` §4.6–4.8 actualizados.
  Verificado: build limpio, 0 enlaces rotos, axe sin violaciones nuevas, sin scroll horizontal en 390 px.

## Pendientes del sitio — sugerencias

### Navegadores Chrome (Claude in Chrome)
Hay **dos Chrome** con la extensión de Claude conectados. Usar `list_connected_browsers` y `select_browser` para cambiar entre ellos:

| Navegador | Perfil / cuenta | Para qué | deviceId (sesión 5, puede cambiar) |
|---|---|---|---|
| **Browser 1** | casaljuanc@gmail.com — sesión de **GitHub** (@JuanKCasal) | Repo, Pages, Actions | `ea888579-1cea-4116-9328-3bde543a082d` |
| **Browser 2** | **presidencia@solversindustriales.com** — Google Workspace Admin + **Squarespace Domains** (DNS) + Search Console | DNS, DMARC, Search Console | `2f0a376d-4f46-4ba7-8852-d04648c96711` |

- Squarespace pide **código de verificación de 6 dígitos** (app de autenticación) antes de cambiar DNS: pedírselo a Juan; Claude no lo ingresa.
  Conviene preparar todos los registros antes de pedir el código (se crean varios en la misma pasada).
- GitHub puede pedir "Confirm access" (GitHub Mobile) para acciones sensibles: lo aprueba Juan.
- DNS: https://account.squarespace.com/domains/managed/solversindustriales.com/dns/dns-settings → "Registros personalizados" → "Agregar registro".
  El combobox "Tipo" es personalizado: abrir y hacer clic en la opción (la lista puede abrirse hacia arriba).
- Build desde Claude: la carpeta no tiene `node_modules` (y no conviene instalar binarios de Linux en ella). Copiar el repo a `$HOME/sw`
  en la VM (`tar --exclude=.git --exclude=fuentes`), `npm ci` y `npm run build` ahí.

### Tareas
0. **Navegadores:** el 07-nov solo estaba conectado Browser 1 (ahora aparece con el nombre "ELIZABETH", mismo deviceId). Para Search Console,
   DNS o Workspace hay que abrir el Chrome de presidencia@ (Browser 2) con la extensión.
1. **Search Console:** confirmar que `/` y `/en/` aparecen indexadas sin el aviso de robots.txt y que el sitemap descubre las 22 URL; revisar "Páginas".
2. **DMARC:** revisar reportes en presidencia@ durante 2–4 semanas; si SPF/DKIM pasan, subir a `p=quarantine` (y luego `p=reject`).
   Opcional: en Workspace Admin → Apps → Gmail → Autenticar correo, confirmar que DKIM está "Autenticando".
3. **Fotos de alquiler:** pedir a Solvers fotos propias de equipos de soldadura por electrodo revestido, sandblasting (equipo de chorro) y pintura;
   hoy dos tarjetas usan ícono y Sandblasting reutiliza la foto del compresor (que también aparece en "Equipos de apoyo").
4. ~~Accesibilidad menor~~ (resuelto en sesión 6): el enlace de idioma del header en EN tiene `aria-label="View this page in Spanish"` y texto visible distinto
   → axe `label-content-name-mismatch` (WCAG 2.5.3). Incluir el texto visible en el `aria-label`.
5. **GitHub (opcional):** activar Dependabot alerts (Settings → Security; hoy desactivado) y completar el "About" del repo
   (descripción + website `https://solversindustriales.com`).

### Pendientes generales
0. **Correo contacto@:** confirmar que el buzón `contacto@solversindustriales.com` existe en Workspace y recibe correo (la web ya lo usa). `presidencia@` va solo en el brochure.
1. **Formulario:** crear cuenta en Web3Forms o Formspree y poner `endpoint`/`accessKey` en `src/config/site.ts` → `CONTACT_FORM`.
2. Revisión de textos con Solvers (versión en inglés, títulos de proyectos).
3. Completar contenido pendiente (ver preguntas abiertas). Las fotos ya están mejoradas con IA (sesión 6), pero siguen haciendo falta originales en alta.
4. Lighthouse sobre el sitio publicado.
5. Aviso de GitHub: `ubuntu-latest` migra a Ubuntu 26 desde el 19-oct-2026; si el build fallara por eso, fijar `runs-on: ubuntu-24.04`.

### Hecho en la sesión 4 (22-oct-2026)
- Squarespace DNS: eliminado el bloque "Opciones predeterminadas de Squarespace"; 4 A + 4 AAAA (@), CNAME `www → juankcasal.github.io`,
  TXT `_github-pages-challenge-JuanKCasal` (dominio verificado en GitHub). Correo intacto (MX `smtp.google.com`, SPF, DKIM). Sin DMARC aún.
- GitHub: dominio `solversindustriales.com` en Pages, **Enforce HTTPS** activo, variables `SITE_URL`/`BASE_PATH` borradas.
- Sitio en producción: **https://solversindustriales.com** (todo pusheado a `origin/main`).
- Caché: Pages sirve con `max-age=600`; si una página queda pegada en una versión vieja, volver a ejecutar el workflow y recargar con Ctrl+Shift+R.

## Cómo trabajar en local (Windows)

```powershell
cd C:\dev\solvers-web
node -v          # requiere >= 22.22 (recomendado 24 LTS)
npm install
npm run dev      # http://localhost:4321
```
`node_modules/` y `dist/` están en `.gitignore`.

## DNS — solversindustriales.com → GitHub Pages

En el panel DNS del dominio (comprado vía Google Workspace; hoy esos dominios suelen administrarse
desde Squarespace Domains — confirmar dónde está):

| Tipo | Host | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | juankcasal.github.io |
| TXT | `_github-pages-challenge-JuanKCasal` | (valor que da GitHub → Settings (perfil) → Pages → Verified domains) |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:presidencia@solversindustriales.com; fo=1` (sesión 5) |
| TXT | @ | `google-site-verification=wDSJwH2Jgpw2zadYA_qeeAa_neq3Y82oZFum8r2WxrI` (Search Console, sesión 5; convive con el SPF) |

- Eliminar cualquier A/CNAME previo del apex o `www` que apunte a otro lado (p. ej. parking).
- **No tocar** MX, SPF, DKIM ni DMARC de Google Workspace.
- En el repo → Settings → Pages: Custom domain = `solversindustriales.com` y **Enforce HTTPS** (cuando GitHub emita el certificado).
- Verificar los valores contra la documentación vigente de GitHub Pages antes de aplicarlos.

## Preguntas abiertas (para Solvers / Juan)

**Contenido**
- [ ] **Misión** de la empresa (el brochure solo trae Visión; la página Nosotros no muestra misión).
- [ ] Año de fundación exacto (el sitio dice "+6 años", según el brochure).
- [ ] Dirección física / ciudad / estado y si se quiere mapa (Google Maps). Hoy el sitio solo dice "cobertura nacional".
- [ ] Horario de atención.
- [ ] Redes sociales (Instagram, LinkedIn, Facebook…).
- [ ] Certificaciones, registros y afiliaciones (RNC, ISO, normas de soldadura, etc.).
- [ ] Autorización para mostrar **logos** de PDVSA, Pequiven, Hidroven, HidroCaribe, ENT (hoy solo nombres en texto).
- [ ] Más clientes, proyectos recientes o cifras publicables.
- [ ] Compactador: la placa dice **BW 211 D-40** (modelo típico de Bomag); el brochure dice "Mobac". Confirmar marca. Hoy se muestra solo el modelo.
- [x] "Pickman": Solvers lo llama **Camión Pickman** y lo ofrece en alquiler (22-oct-2026). Aplicado en la sesión 5.
- [ ] Confirmar que "Soldadura de electrodos revestidos" = alquiler de equipos SMAW y que "Pintura" = equipos de aplicación (así se describe hoy en el sitio).
- [ ] En las fotos de maquinaria aparecen equipos que no están en la lista del brochure (motoniveladora sobre lowboy, camión plataforma,
      mezcladora, compactadores manuales). ¿Se ofrecen en alquiler? Hoy no se muestran.
- [ ] Fotos en **alta resolución** de proyectos y maquinaria (muchas del brochure rondan 300 px).
- [ ] ¿Foto del presidente (Edgar J. Hernández R.) para "Nosotros"? Hoy hay un mensaje suyo basado en la carta del brochure.
- [ ] Revisar textos derivados: títulos y descripciones cortas de proyectos, "sectores que atendemos", lema del hero.

**Técnicas / operativas**
- [ ] Servicio y correo de destino del formulario (Web3Forms vs Formspree).
- [ ] ¿Correo corporativo `@solversindustriales.com` en Workspace para publicarlo en lugar del Gmail?
- [ ] ¿Analítica? (ninguna / Plausible / GA4). Hoy no hay ninguna.
- [ ] Confirmar que el repo es público.
- [x] DNS en Squarespace Domains (cuenta presidencia@solversindustriales.com, con 2FA).

## Registro de sesiones

| Fecha | Sesión | Resumen |
|---|---|---|
| 2026-10-19 | 1 | Extracción del brochure, logo vectorial, CLAUDE.md, HANDOFF.md, primer commit; push a GitHub. |
| 2026-10-19 | 2 | Sitio v1 en Astro 7 (ES/EN, 22 páginas), workflow de Pages, SEO, accesibilidad verificada. |
| 2026-10-19 | 3 | GitHub Pages activado (Actions) y sitio publicado en juankcasal.github.io/solvers-web. |
| 2026-10-22 | 4 | DNS en Squarespace → GitHub Pages; dominio propio con HTTPS forzado; dominio verificado; variables de vista previa eliminadas. |
| 2026-10-22 | — | Comentarios de Solvers recibidos (alquiler de equipos/herramientas y Camión Pickman). Próxima sesión: DMARC, Search Console y esos cambios. |
| 2026-10-22 | 5 | DMARC (p=none), Search Console verificado + sitemap + indexación de / y /en/; alquiler de equipos/herramientas y Camión Pickman en Maquinaria. |
| 2026-11-07 | 6 | Brochure PDF local (ignorado por git) con sección de limpiezas químicas / FCC, aprobado (v2). Web: servicio Limpieza química industrial y correo contacto@. |
| 2026-11-07 | — | Verificación de repo, Pages, web (22 URL, enlaces, recursos, redirecciones) y DNS: todo OK. HANDOFF listo para la sesión 6. |
| 2026-11-29 | 7 | Formularios SOLVERS: requisitos del formulario Inspección Acueducto, maquetas v1 y v2 aceptadas, especificación en `docs/formularios/`; reparto de equipos y abscisas confirmados como aproximados. Sin código aún. |
