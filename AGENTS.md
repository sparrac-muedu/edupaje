# AGENTS.md

## Descripción del proyecto
EduPaje es una PWA docente sin servidor, escrita en HTML5, CSS3 y JavaScript vanilla, sin paso de compilación ni dependencias de build. Funciona offline-first y guarda todos los datos en el navegador (`localStorage`). Su idioma de interfaz y de comentarios de usuario es el español.

## Estructura
- `index.html`: interfaz, estilos y lógica principal de la aplicación.
- `grade-engine.js`: motor puro de cálculo de calificaciones, usado por `index.html`.
- `backup-utils.js`: utilidades puras de copias de seguridad (validación y payloads).
- `schedule-utils.js`: utilidades puras de horario, CSV y fechas lectivas.
- `appointment-utils.js`: utilidades puras de citas y agenda.
- `student-utils.js`: utilidades puras de alumnado, CSV Plumier y migraciones.
- `manifest.json`: metadatos e iconos de la PWA.
- `sw.js`: service worker (caché offline y detección de nuevas versiones).
- `vendor/`: dependencias externas vendorizadas (p. ej. Lucide, JSZip) servidas y cacheadas localmente.
- `icon.svg`, `icon-192.png`, `icon-512.png`: iconos de la aplicación.
- `tests/`: pruebas automatizadas de calificaciones, copias, horario, citas y alumnado.
- `README.md`: documentación de usuario e historial de versiones.

## Cómo probar
- Sirve la carpeta con un servidor estático (por ejemplo, `python3 -m http.server 8000`) y abre `http://localhost:8000`. No abras `index.html` directamente con `file://`, porque el service worker no funciona así.
- Tras cambios que afecten a la caché, prueba en una ventana de incógnito o borra el service worker desde las herramientas de desarrollo.
- Antes de dar una tarea por terminada, comprueba manualmente: horario y sesión actual, agenda (calendario, eventos y citas), grupos, asistencia, ficha de alumno, exportación e importación JSON.
- Ejecuta las pruebas automatizadas: `node --test tests/*.test.cjs` (si la tarea afecta solo al motor de calificaciones, basta `node --test tests/grade-engine.test.cjs`).

## Reglas de trabajo
- **Datos de alumnado:** nunca uses ni incluyas datos reales de alumnos en código, ejemplos, pruebas, commits ni documentación. Usa siempre datos ficticios.
- **Formato de datos:** no cambies la estructura de lo guardado en `localStorage` ni de los JSON exportados sin proponerlo antes y esperar confirmación. Si cambia, hay que contemplar la migración de datos existentes.
- **Service worker:** cada cambio que afecte a archivos servidos debe subir el número de versión de la caché en `sw.js`.
- **Dependencias:** no añadas nuevas librerías/dependencias externas ni herramientas de compilación sin confirmación. La app usa Tailwind por CDN y Google Identity Services (cargado bajo demanda al conectar con Drive); Lucide y JSZip se sirven localmente desde `vendor/` y se precachean en el SW. La tipografía usa la pila del sistema. Si se añade o elimina una dependencia servida o cacheada, actualiza también `sw.js`.
- **Cambios pequeños:** modifica solo lo necesario para la tarea. No reformatees ni reorganices código ajeno a ella.
- **Credenciales:** no escribas claves de API, IDs de cliente ni tokens en el código. Si la sincronización con Google Drive los necesita, deben quedar fuera del repositorio.
- **Documentación:** si una tarea cambia el comportamiento visible, actualiza el README y añade una entrada en el historial de versiones.

## Convenciones de código
- Usa nombres de variables, funciones y comentarios en español, coherentes con el código existente.
- Mantén la lógica en funciones pequeñas y con nombres descriptivos.
- Antes de crear una función nueva, busca si ya existe una similar.
- Evita código muerto: elimina funciones, listeners y estilos que queden sin uso.

## Forma de trabajar del agente
- Para cualquier cambio que afecte a más de un archivo o a los datos, propón primero un plan breve y espera confirmación.
- Al terminar, resume los archivos modificados, los cambios realizados y cómo verificarlos.
- Si detectas algo fuera del alcance de la tarea, anótalo en la respuesta en lugar de corregirlo.
