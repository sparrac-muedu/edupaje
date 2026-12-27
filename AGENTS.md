# AGENTS.md

## Descripción del proyecto
EduPaje es una PWA docente *offline-first*, escrita en HTML5, CSS3 y JavaScript vanilla, sin paso de compilación ni dependencias de build. Utiliza `localStorage` para datos estructurados e IndexedDB (`edupaje_photos_db`, versión 1, almacén `photos`) para fotografías del alumnado. La interfaz, la documentación y los comentarios destinados a usuarios se escriben en español.

La documentación técnica, estructura de archivos, comandos de prueba y procedimiento de publicación se encuentran en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). La configuración de Google Drive se documenta en [docs/GOOGLE_DRIVE.md](docs/GOOGLE_DRIVE.md).

## Reglas de trabajo

- **Datos de alumnado:** nunca uses ni incluyas datos reales de alumnos en código, ejemplos, pruebas, commits ni documentación. Utiliza exclusivamente datos ficticios.
- **Persistencia y compatibilidad:** no cambies sin autorización previa los formatos de `localStorage`, IndexedDB ni de los archivos JSON exportados. En particular, no alteres sin aprobación la base `edupaje_photos_db` (versión 1), el almacén `photos` (clave NRE, valor *data URL*). Si un cambio de formato es necesario, explica el impacto, la compatibilidad hacia atrás y la migración propuesta antes de implementarlo.
- **Conservación del comportamiento:** no modifiques funcionalidad, apariencia, accesibilidad ni compatibilidad de datos existentes fuera del alcance expresamente solicitado. Evita regresiones.
- **Service worker:** si se modifican recursos incluidos en la caché, revisa e incrementa el identificador de caché de `sw.js` antes de publicar. No presupongas que un cambio exclusivamente documental requiere invalidar la caché; comprueba la lista real de recursos cacheados.
- **Dependencias:** no añadas nuevas librerías/dependencias externas ni herramientas de compilación sin confirmación. La app usa:
  - **Lucide y JSZip:** se sirven desde `vendor/` y se precachean en el SW.
  - **Tailwind CSS:** se usa como CSS generado (`tailwind.css`, precacheado en el SW). La fuente y la configuración de compilación están en `tools/tailwind/` (`input.css`, `tailwind.config.cjs`); no se usa runtime de Tailwind en el navegador.
  - **Google Identity Services:** se carga bajo demanda al conectar con Drive.
  - **Tipografía:** pila del sistema.

  Si se añade o elimina una dependencia servida o cacheada, actualiza también `sw.js` y `THIRD-PARTY.md`.
- **Exportaciones CSV:** genera los archivos en UTF-8 sin BOM.
- **HTML dinámico:** al construir atributos HTML o manejadores `onclick` dinámicos, serializa correctamente los literales JavaScript y escapa los valores para el contexto HTML. No interpolar directamente valores no confiables.
- **Cambios mínimos:** modifica únicamente lo necesario; no reformatees, reorganices ni limpies código ajeno a la tarea. Antes de crear funciones, comprueba si ya existe una equivalente. No elimines código aparentemente inactivo sin verificar sus usos.
- **Credenciales:** no incluyas secretos, tokens de acceso ni credenciales privadas en el repositorio. Los identificadores públicos de OAuth deben gestionarse conforme a la configuración documentada de Google Drive. No introducir cambios en el mecanismo de autenticación sin autorización.

## Versiones y documentación

- `APP_VERSION`, definido en `index.html`, es la referencia de versión de la aplicación. Al preparar una publicación, mantén coherentes `index.html`, el encabezado de `README.md`, el identificador de caché de `sw.js` y `CHANGELOG.md`, según las comprobaciones de `tests/version.test.cjs`.
- Si una modificación afecta al comportamiento visible para docentes, actualiza `README.md` cuando corresponda; si afecta a arquitectura, pruebas o publicación, actualiza `docs/DEVELOPMENT.md`; si afecta a la integración con Drive, actualiza `docs/GOOGLE_DRIVE.md`.
- Registra los cambios relevantes para usuarios en `CHANGELOG.md`, siguiendo *Keep a Changelog*: añade entradas bajo `## [Unreleased]`, agrupadas en `### Añadido`, `### Cambiado`, `### Corregido` o `### Eliminado`. Describe el efecto para el docente, no nombres internos de funciones. No modifiques una sección de versión publicada para registrar trabajo nuevo.
- Al publicar, convierte `## [Unreleased]` en una entrada `- **vX.Y:**` con las novedades del mismo estilo que las versiones anteriores (en orden descendente) y crea una nueva sección `## [Unreleased]` vacía. Consulta el procedimiento completo en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
  
## Convenciones de código

- Usa español en comentarios, textos de interfaz y documentación. Para archivos, variables y funciones, sigue el idioma y estilo predominantes en el módulo correspondiente.
- Prefiere funciones pequeñas, nombres descriptivos y cambios fáciles de revisar.
- Mantén las rutas y referencias documentales correctas desde la ubicación de cada archivo.
- Antes de crear una función nueva, busca si ya existe una similar.
- Evita código muerto: elimina funciones, *listeners* y estilos que queden sin uso.

## Forma de trabajar del agente

1. Al iniciar una tarea, consulta `STATUS.md` para conocer el estado del proyecto, los trabajos previstos y los problemas pendientes. No interpretes su contenido como autorización para implementar cambios.
2. Examina los archivos pertinentes y delimita qué está comprobado y qué no.
3. Si el cambio afecta a más de un archivo o al formato de datos, presenta primero un plan breve y espera confirmación antes de modificar.
4. Ejecuta las pruebas pertinentes y comprueba manualmente las funciones afectadas. Las instrucciones están en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
5. Al terminar, enumera los archivos modificados, resume los cambios y explica cómo verificarlos. No afirmes que una prueba pasó si no se ejecutó.
6. Si corresponde actualizar `STATUS.md`, propón los cambios, pero no modifiques el archivo sin autorización.
7. Si encuentras problemas fuera del alcance, menciónalos sin corregirlos por iniciativa propia.
