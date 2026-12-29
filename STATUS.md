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
- Lógica principal en scripts clásicos de scope global bajo `js/` (`core.js`, `storage.js`, `gdrive.js`, `curriculum-view.js`, `schedule-view.js`, `agenda-view.js`, `groups-view.js`, `seating-view.js`, `grades-view.js`, `student-profile.js` e `init.js`), cargados en orden desde `index.html` y precacheados en el service worker.
- Sincronización opcional con Google Drive.
- Versión local (árbol de trabajo): 2.50.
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

- Preparación de **v2.50** en el árbol de trabajo:
  - **Modularización de JavaScript:** extraído de `index.html` a los módulos clásicos en `js/` (manteniendo el alcance global sin empaquetadores); actualizar `sw.js` si se añade o modifica algún fichero en `js/`.
  - **Plano del aula:** nueva subpestaña «Plano» en Grupos y modal de acceso rápido desde el horario (`layout-grid`), con pizarra alternable (`PIZARRA` con icono `arrow-up-down` y estilos coherentes con claro/oscuro) e inversión visual del orden de filas al hacer `flip`.
  - **Currículo LOMLOE:** cabecera y subpestañas unificadas en una sola tarjeta compacta, desplegable «Importar currículo» («Marco autonómico» / «Marco estatal») al estilo de «Cargar alumnado», y selectores de *Grupo* y *Currículo asignado* alineados en 2 columnas (`grid-cols-2`).
  - **Horario (tarjetas de sesión):** unificado el botón de faltas en un único icono `users` que abre Plumier XXI en la sesión exacta (en clases y guardias), eliminando la píldora «Faltas» redundante y dejando espacio al botón del plano.
  - **Grupos:** fila superior con `flex-wrap` para evitar que los botones de acción tapen las píldoras de grupo en pantallas medianas o anchas.
- Funcionalidades ya implementadas en **v2.49** pendientes de publicación junto con v2.50: Currículo LOMLOE (copias y sincronización en Drive), menú «Más vistas» (`⋯`) para *Semana* y *Currículo* en pantallas estrechas y extracción de estilos a `styles.css`.

## Verificaciones pendientes

- [ ] Comprobar la aplicación en pantallas estrechas y anchas antes de publicar (menú «Más vistas», desplegable «Importar currículo», selectores en 2 columnas y `flex-wrap` en Grupos).
- [ ] Verificar el plano del aula tanto en la pestaña *Grupos* como en el modal desde *Horario* (contraste de `PIZARRA` en ambos temas, inversión de filas al hacer `flip`, *tap-to-swap*, pasillos y modo consulta).
- [ ] Verificar que el botón `users` en las tarjetas de *Horario* abre Plumier XXI en la sesión correcta tanto en clases como en guardias, y que la tarjeta conserva toda su información izquierda.
- [ ] Repetir la verificación sin conexión antes de publicar (confirmar que `sw.js` precachea `styles.css` y todos los ficheros de `js/`, incluido `seating-view.js`, y comprobar la actualización desde cachés anteriores).
- [ ] Comprobar en navegador la modularización de `js/`: carga sin errores en consola, versión pintada (`EduPaje v2.50 PWA`), navegación por vistas y modales mediante `onclick` y eventos inline.
- [ ] Comprobar la exportación e importación de datos.
- [ ] Volver a ejecutar las pruebas automatizadas (`tests/*.test.cjs` y `demo-data/verify.test.cjs`) tras los últimos cambios antes de publicar.

## Última actualización

2026-12-29.
