# Estado del proyecto

Este documento resume el estado del desarrollo de EduPaje,
los trabajos previstos y los problemas pendientes.

No sustituye a CHANGELOG.md ni constituye una autorización
para implementar cambios.

## Estado actual

- Aplicación PWA offline-first, sin servidor propio.
- Tecnologías: HTML5, CSS3 y JavaScript vanilla.
- Persistencia local mediante localStorage e IndexedDB.
- Dependencias vendorizadas en runtime: Lucide y JSZip (`vendor/`).
- Estilos con Tailwind CSS generado (`tailwind.css`; fuente/config en `tools/tailwind/`) y estilos propios en `styles.css`, ambos precacheados en el service worker.
- Lógica principal en scripts clásicos de scope global bajo `js/` (`core.js`, `storage.js`, `gdrive.js`, `curriculum-view.js`, `schedule-view.js`, `agenda-view.js`, `groups-view.js`, `grades-view.js`, `student-profile.js` e `init.js`), cargados en orden desde `index.html` y precacheados en el service worker.
- Sincronización opcional con Google Drive.
- Versión local (árbol de trabajo): 2.49.
- Última versión publicada (tag): 2.48.

## Mejoras previstas

- [ ] Simplificar y organizar progresivamente los estilos, manteniendo Tailwind si resulta conveniente, sin cambiar la apariencia ni el comportamiento de la interfaz.
- [ ] Revisar y simplificar los estilos existentes sin introducir
      regresiones visuales.
- [ ] Continuar mejorando la adaptación a pantallas estrechas.
- [x] Revisar la documentación de exportación, importación
      y sincronización con Google Drive.

### Organización docente

- [x] Incorporar tareas pendientes del docente.
- [ ] Facilitar el registro de contenidos realmente impartidos.

### Alumnado y asistencia

- [ ] Gestionar alumnado inactivo o que causa baja.
- [ ] Revisar la conservación del historial al trasladar alumnos.
- [ ] Contemplar agrupaciones temporales y desdobles.

### Tutoría y seguimiento

- [ ] Registrar compromisos derivados de entrevistas familiares,
      con responsables, fechas de revisión y estado.
- [ ] Contemplar reuniones vinculadas a varios alumnos.
- [ ] Facilitar el seguimiento de ausencias prolongadas.

### Evaluación

- [ ] Valorar la incorporación de rúbricas.
- [ ] Contemplar actividades evaluadas en grupo.
- [ ] Estudiar la evaluación mediante criterios competenciales.

### Gestión del curso académico

- [ ] Facilitar el cierre y archivo de un curso académico.
- [ ] Preparar la apertura de un nuevo curso sin perder
      la información histórica.

## Problemas conocidos

- Ninguno confirmado en esta revisión.

## Trabajo en curso

- Preparación de v2.49 en el árbol de trabajo (Currículo LOMLOE, inclusión del currículo en copias y sincronización con Drive, y acceso en pantallas estrechas a Semana y Currículo).
- Acceso en pantallas estrechas a “Semana” y “Currículo” mediante el botón «Más vistas» (`⋯`) en la barra principal, manteniendo el escritorio sin cambios (implementado).
- Estilos propios extraídos de `index.html` a `styles.css` (precacheado en `sw.js`); verificado manualmente en navegador, incluido el funcionamiento sin conexión.
- JavaScript principal extraído de `index.html` a los módulos clásicos en `js/` (`index.html` conserva solo `APP_VERSION` y la llamada `paintAppVersion()`); `sw.js` precachea los 10 ficheros de `js/` con caché `edupaje-v2.49.2`, y `demo-data/verify.test.cjs` quedó adaptado para cargar los `js/`.

## Verificaciones pendientes

- [ ] Comprobar la aplicación en pantallas estrechas y anchas antes de publicar (incluido el menú «Más vistas»).
- [ ] Repetir la verificación sin conexión antes de publicar (la caché del service worker `edupaje-v2.49.2` incluye ahora `styles.css` y los 10 ficheros de `js/`; comprobar también la actualización desde cachés anteriores).
- [ ] Comprobar en navegador la modularización de `js/`: carga sin errores en consola, versión pintada (`EduPaje v2.49 PWA`), navegación por vistas y modales mediante `onclick` y eventos inline.
- [ ] Comprobar la exportación e importación de datos.
- [x] Ejecutar las pruebas automatizadas (125/125 en `tests/*.test.cjs` y 3/3 en `demo-data/verify.test.cjs`, ejecutadas tras la modularización); repetir antes de publicar.

## Última actualización

2026-12-29.
