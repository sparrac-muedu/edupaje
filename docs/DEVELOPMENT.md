# Guía para desarrolladores

El proyecto está construido con tecnologías web estándar (*Vanilla HTML5, CSS3 y JavaScript*) sin dependencias pesadas de compilación. Es una PWA *offline-first* con persistencia local. Esta guía describe la organización del proyecto, las pruebas y el procedimiento de publicación.

> **Asistentes de IA:** Si colaboras usando agentes o asistentes de programación, revisa las convenciones y reglas del repositorio en [AGENTS.md](../AGENTS.md).

## Estructura del proyecto

- `index.html`: Interfaz HTML y punto de entrada; define `APP_VERSION` en un `<script>` inline, carga los scripts de `js/` en orden y llama a `paintAppVersion()` después.
- `js/`: lógica principal de la aplicación dividida en scripts clásicos de scope global (sin `type="module"` ni IIFE, para mantener la compatibilidad con los `onclick` y eventos inline de `index.html`); todos están precacheados en `sw.js` y se cargan desde `index.html` en este orden:
  - `js/core.js`: estado global (`state`), constantes por defecto (`DEFAULT_SETTINGS`, `DEFAULT_SCHEDULE`, `DEFAULT_SCHOOL_CALENDAR`, `DAY_NAMES_FULL`), utilidades transversales (escape, fechas, modales, avisos, tema, PWA) y varias funciones compartidas de interfaz (`updateUI`, `setLayoutView`, `toggleMoreViewsMenu`, `toggleLeftSidebar`, utilidades de traslado de alumnos).
  - `js/storage.js`: persistencia en `localStorage`, guardado seguro, validación y restauración de copias JSON (`loadFromStorage`, `saveToStorage`, `restaurarBackupSeguro`, `exportBackupJSON`, `importBackupJSON`).
  - `js/gdrive.js`: conexión OAuth y sincronización (subida/bajada) con Google Drive.
  - `js/curriculum-view.js`: vista de currículo LOMLOE, importación de JSON, asignación a grupos y seguimiento.
  - `js/schedule-view.js`: vistas Día/Semana, horario y franjas, overrides, diario/registro de sesión, notificaciones, CSV de horario y enlaces externos/Classroom.
  - `js/agenda-view.js`: calendario escolar, eventos, citas con familias y tareas pendientes del docente.
  - `js/groups-view.js`: vista Grupos, listas de clase, asistencia/control diario, CSV/JSON de grupo y gestión de grupos.
  - `js/grades-view.js`: configuración de calificaciones, tabla, actividades, introducción de notas y exportación CSV de calificaciones.
  - `js/student-profile.js`: ficha individual del alumno, logs/bitácora, fotos en IndexedDB y traslados de grupo.
  - `js/init.js`: bloque `DOMContentLoaded` y `setInterval` de arranque (se carga el último, después de los anteriores módulos).
- `styles.css`: Estilos propios adicionales a Tailwind (precacheados en el service worker).
- `grade-engine.js`: Motor puro de cálculo de calificaciones y exportación CSV de notas.
- `grade-integrity.js`: Validación y saneamiento de calificaciones y referencias al cargar o importar datos.
- `backup-utils.js`: Utilidades puras de copias de seguridad: validación, *payloads* y restauración segura.
- `schedule-utils.js`: Utilidades puras de horario, CSV y fechas lectivas.
- `appointment-utils.js`: Utilidades puras de citas y agenda: filtros, solapes y propuestas de horarios.
- `student-utils.js`: Utilidades puras de alumnado, CSV Plumier y migraciones.
- `pending-task-utils.js`: Utilidades puras de tareas pendientes del docente (normalización, filtros, ordenación, conteo y detección de vencidas).
- `curriculum-utils.js`: Utilidades puras de importación y normalización de currículos LOMLOE (JSON de EDUmind MiClase), marco estatal, asignaciones y seguimiento por grupo.
- `manifest.json`: Metadatos e iconos para instalar la PWA.
- `sw.js`: *Service worker* (caché para uso sin conexión y detección de versiones).
- `tailwind.css`: Hoja de estilos generada con Tailwind CSS (artefacto de runtime precacheado).
- `tools/tailwind/`: Fuente (`input.css`) y configuración (`tailwind.config.cjs`) para regenerar `tailwind.css`.
- `vendor/`: Dependencias servidas localmente: Lucide y JSZip. Consulta [THIRD-PARTY.md](../THIRD-PARTY.md).
- `icon.svg`, `icon-192.png`, `icon-512.png`: Iconos de la aplicación.
- `tests/`: Pruebas automatizadas de calificaciones, copias, horario, citas, alumnado, tareas pendientes, currículo y versiones.
- `demo-data/`: Generador `generate.mjs`, fotos versionadas con SHA256 y prueba `verify.test.cjs`.
- `.github/workflows/release.yml`: Automatización de la publicación de releases a partir de tags.
- `.github/workflows/demo-data-release.yml`: Empaquetado y adjunto del bundle de demostración a las releases.
- `.github/social-preview/`: Fuente Typst de la tarjeta social.
- `README.md`: Presentación e instrucciones para docentes.
- `AGENTS.md`: Reglas para asistentes y colaboradores que modifiquen el código.
- `CHANGELOG.md`: Historial de cambios en formato *Keep a Changelog*.
- `LICENSE`: Licencia MIT.
- `THIRD-PARTY.md`: Avisos y licencias de dependencias de terceros.
- `docs/GOOGLE_DRIVE.md`: Guía de configuración de la sincronización con Google Drive.
- `docs/DEVELOPMENT.md`: Esta guía.

## Entorno local

Se necesita un navegador moderno y un servidor HTTP estático.

1. Opción 1. Python 3:

   ```bash
   python3 -m http.server 8000
   ```
   
2. Opción 2. Node.js:

   ```bash
   npx --yes http-server . -p 8000
   ```
   Utiliza el paquete externo http-server, que npx puede descargar si no está disponible. No es necesario incorporarlo como dependencia del proyecto

Abre <http://localhost:8000>.

No abras `index.html` directamente con `file://`, porque el *service worker* no funciona en ese contexto.

Tras cambios que afecten a la caché, prueba en una ventana de incógnito o borra el *service worker* desde las herramientas de desarrollo.

No hay que compilar la aplicación para ejecutarla. Las pruebas automatizadas requieren Node.js con soporte para el ejecutor integrado `node --test`; la versión mínima concreta debe determinarse a partir de los tests y del entorno real, no suponerse.

Para regenerar la hoja de estilos de Tailwind CSS (v3.4.19), desde la raíz del proyecto:

```bash
npx --yes tailwindcss@3.4.19 -c tools/tailwind/tailwind.config.cjs -i tools/tailwind/input.css -o tailwind.css --minify
```

Tras regenerar `tailwind.css`, revísalo como recurso cacheado y sigue las reglas del *service worker* antes de publicar.

## Arquitectura y datos persistentes

- **Datos estructurados:** se almacenan localmente mediante `localStorage`.
- **Fotografías:** se almacenan en IndexedDB, base `edupaje_photos_db`, versión 1, almacén `photos`, con clave NRE y contenido en formato *data URL*.
- **Copias JSON:** permiten exportar e importar los datos estructurados descritos en el [README](../README.md). Las fotografías se gestionan por separado mediante ZIP.
- **Integridad:** `grade-integrity.js` valida y sanea referencias de calificaciones al cargar o importar datos; `backup-utils.js` reúne utilidades de validación y restauración.
- **Migraciones:** cualquier cambio en estructuras persistentes debe considerar datos ya guardados, copias anteriores y pruebas de compatibilidad. No se deben alterar formatos sin autorización.
- **Google Drive:** es una integración opcional. La configuración y las limitaciones deben describirse en [GOOGLE_DRIVE.md](GOOGLE_DRIVE.md). Antes de documentar detalles sobre conflictos, restauración o contenido sincronizado, comprueba su implementación local.

## Pruebas automatizadas

Las pruebas utilizan el ejecutor integrado de Node.js. Desde la raíz del proyecto:

```bash
node --test tests/*.test.cjs
```

Para ejecutar únicamente el motor de calificaciones:

```bash
node --test tests/grade-engine.test.cjs
```

Para comprobar la coherencia de versiones:

```bash
node --test tests/version.test.cjs
```

Para ejecutar únicamente las utilidades de currículo:

```bash
node --test tests/curriculum-utils.test.cjs
```

Si se modifican los datos de demostración:

```bash
node --test demo-data/verify.test.cjs
```

Estas órdenes presuponen que los archivos de prueba indicados existen en la copia local. No des por superada ninguna prueba que no hayas ejecutado.

`demo-data/verify.test.cjs` ejecuta en un contexto VM los scripts de la aplicación leyendo `index.html` (el `APP_VERSION` inline, los `./js/*.js` en orden y los demás inline). Cualquier otra prueba o herramienta que cargue la lógica de la aplicación debe hacer lo mismo, no solo ejecutar los bloques `<script>` inline de `index.html`.

## Pruebas manuales

Además de los tests, revisa las áreas afectadas por cada cambio. Antes de una publicación, comprueba al menos:

- Carga inicial sin errores en consola, pintado correcto de la versión (`EduPaje v… PWA`) y funcionamiento de botones con `onclick`/eventos inline tras cargar los módulos `js/`.
- Horario semanal, sesión actual y navegación entre fechas.
- Agenda: calendario, eventos, citas y detección de solapes.
- Grupos, listado, asistencia y ficha individual del alumnado.
- Calificaciones y conservación de notas tras editar actividades o alumnado.
- Currículo: importación de JSON locales de materia/CCAA y marco estatal, asignación por grupo, consulta y registro de seguimiento. Comprobar el acceso desde la pestaña «Currículo» en escritorio y desde «Más vistas» (`⋯`) en pantallas estrechas, así como la apertura de «Semana» desde ese mismo menú sin desbordamiento de la barra.
- Exportación, importación y restauración de copias JSON.
- Importación y visualización de fotografías.
- Presentación en pantallas estrechas y anchas, especialmente menús y avisos.
- Persistencia de datos después de cerrar y volver a abrir la aplicación.

### Comprobaciones específicas de PWA

- Primera carga e instalación en un navegador compatible.
- Segunda apertura sin conexión, una vez almacenados los recursos necesarios.
- Actualización desde una versión anterior, incluida la detección de cambios del *service worker*.
- Comportamiento tras cambiar recursos cacheados; usa una ventana de incógnito o elimina el *service worker* desde las herramientas de desarrollo cuando necesites probar una instalación limpia.
- Comportamiento de Google Drive sin conexión y al recuperar conectividad, si se modifica esa integración.

No supongas que una primera visita garantiza por sí sola que todos los recursos están disponibles sin conexión: compruébalo.

## Datos de demostración

El generador `demo-data/generate.mjs` prepara el paquete `edupaje-demo-data.zip`, que incluye los datos de ejemplo y las fotografías correspondientes. La prueba de verificación se ejecuta con:

```bash
node --test demo-data/verify.test.cjs
```

Si cambias los datos de demostración, verifica el paquete antes de publicar. Los SHA256 se muestran en el resumen del workflow. Los archivos se distribuyen dentro del ZIP, no como adjuntos sueltos.

Utiliza siempre datos ficticios y respeta las reglas de [AGENTS.md](../AGENTS.md).

## Versionado y publicación

`APP_VERSION` en `index.html` es la referencia de versión de la aplicación. Antes de publicar, comprueba la coherencia de:

1. `APP_VERSION` en `index.html`.
2. Versión indicada en el título de `README.md`.
3. Identificador de caché de `sw.js`.
4. Encabezado de la versión en `CHANGELOG.md`.

No es necesario invalidar la caché por cambios exclusivamente documentales si esos documentos no forman parte de los recursos cacheados. Revisa siempre la lista real de `sw.js`.

### Preparación de una release

1. Finaliza y revisa los cambios de código y documentación.
2. Actualiza los cuatro lugares de versionado que correspondan a la nueva publicación.
3. En `CHANGELOG.md`, convierte `## [Unreleased]` en una entrada `- **vX.Y:**` (mismo formato y orden descendente que las versiones anteriores) y crea una nueva sección `## [Unreleased]` vacía. Mantén las entradas orientadas al usuario.
4. Ejecuta las pruebas automatizadas, incluida `tests/version.test.cjs`, y las comprobaciones manuales pertinentes.
5. Revisa `.github/workflows/release.yml` para confirmar cómo obtiene las notas de publicación: desde el changelog, desde la anotación del tag o mediante otro mecanismo. No presupongas ese detalle.
6. Crea y sube un tag anotado con el formato `X.Y`, sin prefijo `v`. La creación local del tag no activa por sí sola el workflow remoto.

Ejemplo ilustrativo para una versión `X.Y` (sustituye ambos valores por la versión real):

```bash
git tag -a X.Y -m "EduPaje X.Y"
git push origin X.Y
```

Si el workflow utiliza el mensaje del tag como notas de publicación, adapta la anotación al contenido de la sección correspondiente de `CHANGELOG.md`.

Según la configuración documentada, `release.yml` publica la release al recibir el tag y `demo-data-release.yml` adjunta después `edupaje-demo-data.zip`. Confirma que ambos workflows locales mantienen ese comportamiento antes de publicar.

## Documentación relacionada

- [README principal](../README.md): instalación, uso y funcionalidades para docentes.
- [AGENTS.md](../AGENTS.md): reglas obligatorias para cambios en el proyecto.
- [GOOGLE_DRIVE.md](GOOGLE_DRIVE.md): configuración de la sincronización.
- [CHANGELOG.md](../CHANGELOG.md): historial de versiones.

[← Volver al README principal](../README.md)
