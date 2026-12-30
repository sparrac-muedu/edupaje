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
- Versión local (árbol de trabajo): 2.51.
- Caché del service worker local: `edupaje-v2.51`.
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

- Preparación de **v2.51** en el árbol de trabajo (lista para verificación/publicación):
  - **Modularización de JavaScript:** extraído de `index.html` a los módulos clásicos en `js/` (manteniendo el alcance global sin empaquetadores); `sw.js` precachea `js/` (incluido `seating-view.js`).
  - **Plano del aula:** subpestaña «Plano» en Grupos y modal de acceso rápido desde el horario (`layout-grid`), con pizarra alternable, inversión visual al hacer `flip`, bandeja «Sin asignar», intercambio con dos toques, rellenado alfabético, pasillos y modo consulta. Incluye desplegable «Imprimir / Exportar» (PDF por impresión, JSON, CSV matriz para Excel, copiar texto) e importación de JSON con validación/confirmación.
  - **Plano del aula (usabilidad):** steppers compactos para filas/columnas (sin flechas nativas), control Consulta/Editar unificado, edición atenuada en modo consulta, mayor contraste en pasillos e indicadores de desplazamiento horizontal en móvil.
  - **Currículo LOMLOE:** cabecera compacta, importación en desplegable («Marco autonómico» / «Marco estatal»), selectores de *Grupo* y *Currículo asignado* en 2 columnas y vínculo opcional `session.curriculumId` desde «Diario de aula, notas y tareas».
  - **Horario:** botón `users` unificado para abrir Plumier XXI en la sesión exacta (clases y guardias), liberando espacio para el botón del plano.
  - **Grupos:** fila superior con `flex-wrap` para evitar solapamiento de píldoras de grupo.
- Funcionalidades ya implementadas en **v2.49** pendientes de publicación junto con v2.51: Currículo LOMLOE (copias y sincronización en Drive), menú «Más vistas» (`⋯`) para *Semana* y *Currículo* en pantallas estrechas y extracción de estilos a `styles.css`.

## Verificaciones pendientes

- [ ] Comprobar la aplicación en pantallas estrechas y anchas antes de publicar (menú «Más vistas», desplegable «Importar currículo», selectores en 2 columnas y `flex-wrap` en Grupos).
- [ ] Verificar el plano del aula tanto en la pestaña *Grupos* como en el modal desde *Horario* (contraste de `PIZARRA` en ambos temas, inversión de filas al hacer `flip`, *tap-to-swap*, pasillos y modo consulta).
- [ ] Verificar que el botón `users` en las tarjetas de *Horario* abre Plumier XXI en la sesión correcta tanto en clases como en guardias, y que la tarjeta conserva toda su información izquierda.
- [ ] Repetir la verificación sin conexión antes de publicar (confirmar que `sw.js` precachea `styles.css` y todos los ficheros de `js/`, incluido `seating-view.js`, y comprobar la actualización desde cachés anteriores).
- [ ] Comprobar en navegador la modularización de `js/`: carga sin errores en consola, versión pintada (`EduPaje v2.51 PWA`), navegación por vistas y modales mediante `onclick` y eventos inline.
- [ ] Comprobar la exportación e importación de datos.
- [ ] Volver a ejecutar las pruebas automatizadas (`tests/*.test.cjs` y `demo-data/verify.test.cjs`) tras los últimos cambios antes de publicar.

## Última actualización

2026-12-29.
