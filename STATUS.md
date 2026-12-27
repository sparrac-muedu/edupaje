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
- Estilos con Tailwind CSS generado (`tailwind.css`); fuente/config en `tools/tailwind/`.
- Sincronización opcional con Google Drive.
- Versión local (árbol de trabajo): 2.48.
- Última versión publicada (tag): 2.47.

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

- Preparación de v2.48 en el árbol de trabajo (migración Tailwind a CSS generado, ajustes de documentación y pequeños ajustes de interfaz).

## Verificaciones pendientes

- [ ] Comprobar la aplicación en pantallas estrechas y anchas.
- [ ] Verificar el funcionamiento sin conexión (especialmente tras el cambio de recurso cacheado en el service worker).
- [ ] Comprobar la exportación e importación de datos.
- [x] Ejecutar las pruebas automatizadas (117/117 en `tests/*.test.cjs` y 3/3 en `demo-data/verify.test.cjs`); repetir antes de publicar.

## Última actualización

2026-12-27.
