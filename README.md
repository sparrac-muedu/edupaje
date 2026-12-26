# EduPaje (v2.47 PWA)

**EduPaje** es una aplicación web progresiva (PWA) ligera, rápida y *offline-first* diseñada como cuaderno digital todo-en-uno para docentes. Permite gestionar el horario semanal, el calendario escolar, el seguimiento diario del alumnado, la asistencia por grupos y las citas con las familias sin necesidad de servidores externos ni suscripciones.

---

## Funcionalidades principales

### Horario y Sesión Actual

- **Control en tiempo real:** Muestra la clase en curso, el aula, la cuenta atrás hasta el timbre y la siguiente sesión; cuando no hay sesión activa ni próxima (jornada finalizada, día no lectivo o al consultar otra fecha), indica «Lectivo: En N días» con la fecha del próximo día lectivo en el tooltip.
- **Vista semanal interactiva:** Horario completo de lunes a viernes con acceso rápido a cada grupo, pase de lista rápido o tramo horario. El botón «Hoy» lleva siempre al día real; en fin de semana muestra el viernes de la semana en curso y ofrece un acceso explícito a «Próximo día lectivo».
- **Notas rápidas de clase:** Bloc integrado en la tarjeta de sesión para apuntar incidencias o tareas del momento.

### Calificaciones

- **Criterios por grupo:** pesos de exámenes/tareas, pesos de E1/E2/E3, modalidad de tareas, margen por evaluación, decimales y redondeo.
- **Actividades y recuperaciones:** exámenes y tareas en E1/E2/E3, recuperaciones parciales R1/R2/R3 y recuperación final RF.
- **Reglas:** las recuperaciones usan la mejor nota; una tarea pendiente no cuenta como cero; RF solo mejora la nota final global y no modifica E1/E2/E3.
- **Consulta:** resumen en la ficha del alumno y tabla adaptable del grupo, con leyenda de columnas, estados visibles y aviso de cambios sin guardar.

### Agenda (Calendario, Eventos y Citas con Familias)

- **Sub-navegación en tres vistas:** Selector horizontal dividido en **Calendario**, **Eventos** (con contador y filtros por *Próximos*, *Mes actual* o *Todo el curso*) y **Citas** (con contador de entrevistas pendientes).
- **Calendario escolar del curso:** Vista mensual con festivos, evaluaciones y periodos no lectivos. Al pulsar cualquier día se despliega un resumen inferior con los eventos y citas de la fecha junto a accesos rápidos (`+ Evento` y `+ Cita`).
- **Gestión de citas con familias:**
  - Creación directa desde la agenda o haciendo clic en tramos libres y horas de tutoría del horario.
  - Detección automática de solapamientos horarios y autocompletado inteligente del alumnado.
  - **Acceso a expediente y volcado de acuerdos:** Botón **Ver ficha** dentro del modal de cita para consultar el historial antes o durante la reunión, y envío directo de acuerdos a la bitácora del alumno con un clic.

### Grupos y Seguimiento de Alumnado

- **Vista dedicada por grupo:** Selector rápido entre grupos y cabecera global del grupo siempre visible.
- **Subpestañas por grupo (como en Agenda):** `Listado`, `Calificaciones` y `Diario`, con contadores y recordando la pestaña seleccionada al cambiar de grupo.
  - **Listado:** selector puntual «Control diario / Solo listado», fecha y contadores P/F/R/D/M, buscador/filtros y acciones del día (`+ Cita`, copiar ausentes y desplegable «Exportar ▾» con *Listado del día (CSV)*, *Historial de todas las fechas (CSV)* y *Datos del grupo (JSON)*). En modo «Solo listado» (automático en días no lectivos) no se registran ni asistencia ni positivos; los totales quedan visibles en solo lectura. La carga de identidad del alumnado (CSV Plumier, pegar lista y acceso rápido a fotos ZIP) se agrupa en el desplegable «Cargar alumnado» de la cabecera de *Grupos y Alumnado*, junto a «+ Nuevo grupo»; solo actualiza nombre, NRE, expediente, nacimiento y grupo, sin modificar asistencia ni positivos. La gestión completa de fotos sigue en Ajustes.
  - **Calificaciones:** actividades del grupo, edición de actividades (título/fecha/evaluación sin perder notas), “Poner notas” para todo el alumnado y resumen por evaluación/nota final.
  - **Diario:** diario del grupo y recordatorios pendientes del grupo.
- **Control de asistencia y participación:** Registro ágil diario con estados (`P` Presente, `F` Falta, `R` Retraso, `D` Sin deberes) y contador de positivos (`+1`).
- **Ficha individual de alumno:** Accesible pulsando sobre el nombre en *Grupos* o en el pase de lista rápido, con métricas acumuladas, indicador `🎂` cuando cumple años hoy, botón directo `+ Citar familia` y pestañas internas:
  1. **Bitácora y Datos:** Observación fija visible en lista, datos de contacto familiar y entradas cronológicas categorizadas (*Seguimiento*, *Académico*, *Incidencia* o *Familia*).
  2. **Asistencia:** Desglose por fechas exactas de todas las faltas, retrasos y días sin deberes.
  3. **Calificaciones:** resumen y detalle individual del alumno.
  4. **Citas Familias:** Historial completo de entrevistas vinculadas al alumno con acceso directo para revisar o editar acuerdos.
- **Buscador y filtros:** Localiza rápidamente alumnos con faltas, notas pendientes o anotaciones recientes.
- **Integridad de calificaciones:** Al cargar o importar una copia se descartan actividades/configs de grupos inexistentes y notas de actividades borradas; al quitar un alumno o trasladarlo se conserva su historial de notas (con confirmación antes de quitarlo).

### Privacidad y Sincronización

- **100% Privado (Local-First):** Todos los datos se almacenan localmente en el navegador del dispositivo (`localStorage`).
- **Copias de seguridad en JSON:** Exportación e importación completa de horario, grupos, alumnado, asistencia, bitácora y citas.
- **Sincronización con Google Drive:** Respaldo opcional en tu propia cuenta de Google Drive (consulta la sección [Configurar la sincronización con Google Drive](#configurar-la-sincronización-con-google-drive)).

---

### Configurar la sincronización con Google Drive

EduPaje guarda la copia en la carpeta oculta `appDataFolder` de tu Google Drive. Para activarla:

1. Abre EduPaje por HTTP(S) (`http://localhost:8000`, GitHub Pages…), nunca con `file://`.
2. En [Google Cloud Console](https://console.cloud.google.com/), crea un proyecto y habilita **Google Drive API**.
3. Configura la **pantalla de consentimiento OAuth** (externo o interno) y añade tu correo como usuario de prueba si la app está en publicación.
4. Crea una credencial de tipo **ID de cliente OAuth → Aplicación web**.
5. En *Orígenes autorizados de JavaScript*, añade exactamente `http://localhost:8000`, `http://127.0.0.1:8000` y `https://TU-USUARIO.github.io` (sin barra final). No hace falta *client secret*.
6. Copia el `….apps.googleusercontent.com` y pégalo en EduPaje → Ajustes → «Google OAuth Client ID» → **Guardar ID** → **Conectar con Google Drive**.
7. Usa **Subir ahora** o **Descargar copia**. El archivo `edupaje_sync.json` no aparece en «Mi unidad»: vive en `appDataFolder`.

#### Problemas habituales

| Síntoma | Causa probable | Solución |
|---|---|---|
| `403 access_denied` | Falta un usuario de prueba o el ámbito no está aprobado | Añade tu correo en la pantalla de consentimiento |
| Error de origen no autorizado | Falta el origen exacto en la credencial | Añádelo con el mismo protocolo, dominio y puerto |
| «Conecta primero» al subir | El token ha caducado (~1 h) o has recargado la página | Pulsa de nuevo «Conectar con Google Drive» |
| «No hay ninguna copia guardada todavía» | Aún no se ha subido nada | Pulsa «Subir ahora» una vez |

El Client ID no es un secreto, pero debe ser el tuyo: se guarda solo en este navegador y no debe escribirse en el repositorio.

---

## Instalación y Uso

1. **Acceso web:** Abre la URL de despliegue (GitHub Pages o tu servidor estático) desde Chrome, Safari o Edge.
2. **Instalación como App (PWA):**
   - **Android / Escritorio:** Pulsa en *"Instalar EduPaje"* en la barra de direcciones o en el menú del navegador.
   - **iOS (iPhone / iPad):** Pulsa en el botón **Compartir** y selecciona *"Añadir a la pantalla de inicio"*.
3. **Funcionamiento sin conexión:** Una vez abierta por primera vez, la aplicación funciona íntegramente sin cobertura o en modo avión.

---

## Estructura del Proyecto

El proyecto está construido con tecnologías web estándar (*Vanilla HTML5, CSS3 y JavaScript*) sin dependencias pesadas de compilación:

- `index.html`: Interfaz completa, estilos y lógica principal de la aplicación.
- `grade-engine.js`: Motor puro de cálculo de calificaciones, usado por `index.html`.
- `manifest.json`: Metadatos e iconos para la instalación como PWA.
- `sw.js`: *Service Worker* encargado de la caché *offline* y la detección de nuevas versiones.
- `backup-utils.js`: Utilidades puras de copias de seguridad (validación y construcción de payloads).
- `schedule-utils.js`: Utilidades puras de horario, CSV y fechas lectivas.
- `appointment-utils.js`: Utilidades puras de citas y agenda (filtros, solapes y propuesta de horarios).
- `student-utils.js`: Utilidades puras de alumnado, CSV Plumier y migraciones.
- `icon.svg`, `icon-192.png`, `icon-512.png`: Iconos de la aplicación.
- `tests/`: Pruebas automatizadas de calificaciones, copias de seguridad, horario, citas y alumnado.
- `vendor/`: dependencias servidas localmente (Lucide, JSZip).
- `demo-data/`: generador del conjunto de datos de demo (`generate.mjs`), fotos
  versionadas con SHA256 y pruebas de verificación (`verify.test.cjs`).
- `.github/workflow/demo-data-release.yml`: workflow que empaqueta y adjunta el bundle de demo a
  cada release publicada.
- `.github/social-preview/`: fuente Typst de la tarjeta social.

### Pruebas

- Para probar la app en local, sirve la carpeta con un servidor estático (por ejemplo, `python3 -m http.server 8000`) y abre `http://localhost:8000`.
- Para ejecutar todas las pruebas automatizadas: `node --test tests/*.test.cjs`.

### Datos de demo

Cada release publica un único archivo, `edupaje-demo-data.zip`, con un conjunto de
datos de ejemplo para probar EduPaje sin tocar datos reales:

- **Descarga:** `https://github.com/sparrac-muedu/edupaje/releases/latest/download/edupaje-demo-data.zip`
- **Contenido:** `backup.json` (copia importable desde *Ajustes → Copia de seguridad*),
  `photos.zip` y `README.md` con el detalle del conjunto.
- **Uso:** descomprime el zip e importa `backup.json` como cualquier copia; EduPaje
  pide confirmación antes de sobrescribir los datos actuales.

El bundle se regenera en cada release con `node demo-data/generate.mjs`, se valida
con `node --test demo-data/verify.test.cjs` y sus SHA256 se publican en el resumen
de la ejecución del workflow. Los ficheros no se adjuntan sueltos: van siempre
dentro del zip.

### Publicar una release

Las releases de GitHub se crean automáticamente al subir un tag de versión (formato `*`, por ejemplo `2.46`).

1. Crea el tag localmente (anotado), por ejemplo:
   `git tag -a 2.46 -m "EduPaje 2.46"`
2. Sube el tag al repositorio remoto (crear el tag en local **no** basta para activar la Action):
   `git push origin 2.46`

Al recibir el tag, la GitHub Action (`.github/workflows/release.yml`) crea la release publicada con el nombre del tag y la descripción/anotación del tag como notas. Después, el workflow de datos de demo (`.github/workflows/demo-data-release.yml`) se ejecuta sobre esa release publicada y adjunta `edupaje-demo-data.zip`.

---

## Historial de versiones

- **v2.47:**
  - **Copias más seguras (JSON/Drive):** la restauración se prepara y valida en memoria sin tocar los datos actuales hasta que todas las claves se guardan correctamente; si falla la escritura se intenta revertir y, si la reversión tampoco es posible, se descarga automáticamente una copia de emergencia. Lógica pura extraída a `backup-utils.js` y cubierta con pruebas (incluido fallo de cuota).
  - **Validación de copias reforzada:** se validan semánticamente asistencia, deberes/material por fecha, bitácora, historial de grupo, campos conocidos del alumnado y preferencias, rechazando datos incoherentes antes de aplicarlos y manteniendo compatibilidad con copias antiguas y campos desconocidos.
  - **Privacidad de ajustes en copias/sync:** las copias JSON y la sincronización con Drive dejan de incluir `googleClientId` (dato local/sensible); Drive conserva preferencias no sensibles (`sidebarCollapsed`, `groupsSubView`, `notificationsEnabled`). Al restaurar se preserva el `googleClientId` local cuando la copia no lo trae y solo se aplican ajustes permitidos (se ignoran claves sensibles o desconocidas), con compatibilidad con copias antiguas.
  - **Importación CSV de horario más robusta y segura:** el parser admite campos entrecomillados con comas, comillas escapadas y saltos de línea, y valida horas (`HH:MM`, fin posterior al inicio) para no importar franjas incoherentes. Al importar, las franjas coincidentes conservan sus recordatorios, diario de franja y avisos; si quedan franjas con datos asociados fuera del CSV, se pide confirmación antes de importarlas y limpiar esos huérfanos (cancelar no cambia nada).
  - **Agenda > Citas:** exportación de todas las citas a CSV (`edupaje_citas_YYYY-MM-DD_HHMM.csv`).
  - **CSV en UTF-8 sin BOM:** todas las exportaciones CSV (horario, plantilla, alumnado, historial, calificaciones y citas) se generan en UTF-8 sin BOM. Si Excel no muestra bien los acentos al abrirlos, importar desde *Datos > Obtener datos > Desde texto/CSV* y seleccionar codificación UTF-8.
  - **Google Classroom por asignatura (grupo):** cada grupo puede configurar en *Grupos y alumnado* un enlace de Classroom por asignatura (modal con un campo por materia). En Jornada, el acceso de cada clase es compacto (icono) y abre el enlace de su asignatura; si no hay enlace propio, se abre la URL global de Classroom configurada en Ajustes.
  - **Interfaz:** corrección del centrado de los toasts; en Jornada, los controles de tarjetas/listado se desactivan en días no lectivos.
  - Sin cambios incompatibles en `localStorage` ni en el formato de copias (los enlaces por asignatura se guardan como campo opcional compatible).
- **v2.46:** Corrección de la exportación de calificaciones a CSV del grupo: las columnas resumen (`E1`–`Final`) se calculan con el motor de evaluación (`GradeEngine.calcularResultados`) y muestran valores. La lógica de construcción del CSV se extrae a `GradeEngine.construirCSVCalificacionesGrupo` y se cubre con pruebas automatizadas. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.45:** Se amplía la exportación por grupo a JSON (formato v2) para incluir configuración de evaluación, actividades, calificaciones, diario, tareas y citas con familias. Se añade exportación de calificaciones a CSV desde la vista del grupo. Se incorpora un selector y filtro opcional por asignatura en las actividades de evaluación cuando un grupo tiene más de una materia asignada. Los nombres de archivos exportados añaden ahora la hora (`HHMM`), la plantilla CSV se genera a partir de `DEFAULT_SCHEDULE` y se actualiza el horario de ejemplo (incluyendo un grupo con dos asignaturas).
- **v2.44:** Sin cambios en la interfaz ni en el funcionamiento. El número de versión pasa a definirse una sola vez (`APP_VERSION` en `index.html`, pintada al arrancar en Ajustes) y una prueba (`tests/version.test.cjs`) impide que se desincronice de este README y de `sw.js`. Los datos de demo se publican como un único asset por release (`edupaje-demo-data.zip`), documentado en el README. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.43:** Se distinguen la carga de identidad del alumnado («Cargar alumnado» en la cabecera de *Grupos y Alumnado*, con nota aclaratoria) y el volcado de informes: el botón «CSV» del Listado pasa a ser el desplegable «Exportar ▾» con *Listado del día (CSV)*, *Historial de todas las fechas (CSV)* (una fila por alumno y fecha registrada, sin acumulados por fila; no aplica la restricción de «Solo listado») y *Datos del grupo (JSON)* (solo el grupo activo, sin fotos ni reimportación todavía). Sin cambios en `localStorage` ni en el formato de copias completas.
- **v2.42:** El contador del reloj muestra «Lectivo: En N días» (con la fecha del próximo día lectivo en el tooltip) siempre que no hay sesión activa ni próxima, incluido cuando se consulta una fecha distinta de hoy, en lugar de «—». Se mantienen «Quedan X min» y «Siguiente en X min».
- **v2.41:** Etiqueta del acceso institucional a Google Classroom homogeneizada como «Google Classroom · Aula virtual», siguiendo el patrón de Plumier XXI y Redar.
- **v2.40:** El botón «Hoy» de *Jornada* lleva al día real (en fin de semana, al viernes de la semana en curso) y el aviso de día no lectivo incorpora un botón explícito «Próximo día lectivo»; se bloquean también los accesos rápidos a Plumier/Redar del resumen lateral en días no lectivos. El contador del reloj añade un texto compacto («En N días») con la fecha del próximo día lectivo en el tooltip cuando la jornada ha terminado o el día no es lectivo, manteniendo la cuenta de minutos. En *Grupos*, el modo «Solo listado» oculta y bloquea los botones de positivos (`+1` / `-`), dejando el total en solo lectura. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.39:** En *Grupos y Alumnado*, las importaciones (CSV Plumier, pegar lista y acceso rápido a fotos ZIP) se reúnen en un desplegable «Importar alumnado» junto a «+ Nuevo grupo»; «Pegar lista» se abre en un panel inline que indica el grupo destino. El panel de listado incorpora un selector puntual «Control diario / Solo listado» (no persistente) y, en días no lectivos, muestra un aviso con acceso al próximo día lectivo y desactiva el registro de asistencia salvo activación excepcional. El CSV exportado en modo solo listado deja vacías las columnas de asistencia del día. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.38:** Nuevo acceso directo a Google Classroom (URL configurable en Ajustes, botón en escritorio y móvil). En días no lectivos (festivo del calendario o fin de semana) se bloquea la apertura de Plumier/Redar y el enlace profundo de asistencia de la sesión, mostrando aviso; el resto de acciones (diario, lista, tareas, citas) sigue disponible.
- **v2.37:** Lucide y JSZip se sirven localmente desde `vendor/` y se precachean en el service worker (mejor funcionamiento offline). JSZip y Google Identity Services se cargan bajo demanda (ZIP de fotos / conexión con Drive) en lugar de al arrancar. La tipografía pasa a la pila de fuentes del sistema (se eliminan Google Fonts). Tailwind sigue cargándose por CDN.
- **v2.36:** Campo opcional «Detalles» (`notes`) en los eventos escolares, visible en el listado de Eventos, el resumen del día y el tooltip del calendario. Aditivo y compatible: los eventos y copias anteriores sin `notes` siguen funcionando sin migración.
- **v2.35:** Los eventos escolares se crean, editan y eliminan en un modal individual (al estilo de las citas), accesible desde la celda del calendario, el resumen del día y el listado de Eventos. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.34:** Varios eventos escolares el mismo día (además de las citas, que ya lo permitían): se pueden crear, editar y eliminar eventos de forma individual desde el calendario y el listado de Eventos, y se muestran todos en el resumen del día y en la Jornada. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.33:** Limpieza interna sin cambios funcionales: se precalienta JSZip en el service worker y se unifica la creación de nuevos alumnos y el texto de copia de ausentes entre Jornada y Grupos. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.32:** Limpieza interna: se elimina un wrapper sin uso (`extractStudentSortKey`) en `index.html`. Sin cambios funcionales ni en `localStorage` ni en el formato de copias.
- **v2.31:** Buscador y filtros (Todos/Incidencias/Con nota/Positivos) en el listado de alumnos del modal de Jornada, independientes de los de Grupos. Indicador de “Última copia” en Ajustes (se guarda localmente la fecha de la última exportación JSON o subida a Drive; no se incluye en el JSON exportado). Sin cambios en la estructura de datos existente ni en el formato de copias.
- **v2.30:** Arreglo de visualización del listado de alumnos del modal de Jornada en tablets (640–1023px): la fila se apila como en Grupos para que nombre y controles no queden comprimidos. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.29:** Edición de actividades de calificación desde Grupos (título, fecha y evaluación, conservando las notas ya puestas). El tipo/modalidad no se cambia al editar para evitar incoherencias con las notas. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.28:** Indicador `🎂` en el listado de Grupos y en el pase de lista rápido cuando un alumno cumple años hoy (según la fecha de nacimiento de la ficha). Sin cambios en `localStorage` ni en el formato de copias.
- **v2.27:** Integridad de calificaciones: nuevo módulo puro `grade-integrity.js` (con 8 pruebas automatizadas) que sanea referencias al cargar o importar copias (elimina actividades/configs de grupos inexistentes, deduplica IDs y limpia notas de actividades borradas, conservando el historial de alumnos quitados o trasladados). Confirmación al quitar un alumno del grupo y limpieza de actividades al eliminar un grupo vacío. Sin cambios en `localStorage` de datos ni en el formato de copias.
- **v2.26:** Grupos rediseñado con subpestañas `Listado`, `Calificaciones` y `Diario` (estilo Agenda), con cabecera global del grupo y acciones contextuales por pestaña. La pestaña seleccionada se recuerda. Sin cambios en `localStorage` de datos ni en el formato de copias.
- **v2.25:** Calificaciones rediseñadas a nivel de grupo (opción cuaderno por actividad): desde Grupos se crea la actividad y se abre “Poner notas” para calificar a todo el alumnado en una sola lista, con guardado conjunto (“Guardar todo”) y resumen actualizado. La ficha del alumno mantiene su detalle individual. Sin cambios en `localStorage` ni en el formato de copias.
- **v2.24:** Lógica pura de alumnado, CSV Plumier, migraciones y exportación de listados extraída a `student-utils.js` con 12 pruebas automatizadas nuevas. Sin cambios en `localStorage`, en el formato de copias ni en la interfaz.
- **v2.23:** Lógica pura de citas y agenda extraída a `appointment-utils.js` con 9 pruebas automatizadas nuevas (filtros, orden, solapes, huecos y formatos de fecha). Sin cambios en `localStorage`, en el formato de copias ni en la interfaz.
- **v2.22:** Lógica de horario, importación/exportación CSV y fechas lectivas extraída a `schedule-utils.js` con 9 pruebas automatizadas nuevas. Sin cambios en `localStorage`, en el formato de copias ni en la interfaz.
- **v2.21:** Versionado de esquema en copias JSON y Google Drive (`schemaVersion: 2`, compatible con copias anteriores sin ese campo) y rechazo claro de copias con versión futura. Se mantiene `version: '2.1'` y la estructura existente de datos.
- **v2.20:** Copias de seguridad: lógica pura extraída a `backup-utils.js` y 10 pruebas automatizadas nuevas (validación, compatibilidad con copias antiguas, payloads y normalización de calificaciones). Sin cambios en el formato de datos.
- **v2.19:** Refactor interno de copias de seguridad/sincronización: se unifica la construcción y aplicación de copias JSON y Google Drive para evitar duplicación. Sin cambios en el formato de datos.
- **v2.18:** Dependencias CDN fijadas por versión (Tailwind y Lucide) y caché del service worker alineada, para evitar cambios inesperados y mejorar la carga offline. Sin cambios en datos.
- **v2.17:** Aviso visible cuando falla el guardado local (por ejemplo, por falta de espacio o almacenamiento bloqueado) y estado del último guardado correcto en Ajustes > Copia de seguridad. Sin cambios en el formato de datos.
- **v2.16:** Mejoras de apariencia y usabilidad en calificaciones: tabla de grupo con tarjetas legibles en móvil, leyenda y estados más claros; resumen del alumno con jerarquía reforzada y aviso «Sin guardar»; selección de recuperaciones y modalidad de tareas guiada; totales de pesos visibles en los criterios; navegación por teclado, foco visible y avisos accesibles. Sin cambios en datos ni cálculos.
- **v2.15:** Sistema de calificaciones por grupo: motor de cálculo puro, actividades de examen/tarea por evaluación, recuperaciones R1/R2/R3/RF con regla de mejor nota, tareas numéricas o binarias con margen por evaluación, criterios configurables por grupo, resumen en la ficha del alumno y tabla de calificaciones por grupo. Copias y Drive incluyen la nueva sección de calificaciones (compatibles con copias v2.0).
- **v2.14:** La descarga desde Google Drive valida la copia y pide confirmación antes de sobrescribir, aplica todas las secciones y conserva las preferencias locales; el portapapeles usa la API moderna con respaldo clásico y avisa del resultado real; el manifest añade idioma, identidad estable y una descripción completa.
- **v2.13:** Corregido el escapado de datos en manejadores `onclick` generados dinámicamente: se serializan como literales JavaScript y se escapan para el atributo HTML, de modo que comillas y caracteres especiales en ids, nombres o NRE no alteran la llamada.
- **v2.12:** Almacenamiento más robusto: si una clave de `localStorage` está corrupta, se conserva el resto de datos y aparece un aviso. Las copias JSON se validan y piden confirmación antes de sobrescribir; los identificadores nuevos se generan de forma única; las franjas rechazan horas de fin no posteriores al inicio y advierten de solapes; al eliminar una franja se limpian sus tareas y diarios, respetando los recordatorios de grupo.
- **v2.11:** Corregido el listado de alumnado de «Grupos» en anchos intermedios (640–1023 px): se mantiene el layout vertical para que el nombre no quede comprimido entre los contadores y los botones.
- **v2.10:** Acceso directo a las faltas de Plumier XXI desde las tarjetas de clase y guardia, con la fecha y el número de sesión de la franja (sin recreos).
- **v2.9:** El reloj vuelve a mostrar siempre la fecha real. La fecha consultada se indica con un chip «Viendo: …» en la barra de Jornada/Semana; se eliminan los textos redundantes del contador y del resumen lateral.
- **v2.8:** Navegación entre semanas en «Jornada» y «Semana» (semana anterior, siguiente y botón «Hoy»). El arranque y «Hoy» llevan al próximo día lectivo, omitiendo fines de semana y festivos del calendario. Los registros de asistencia siguen guardándose por fecha y no se sobrescriben al cambiar de semana.
- **v2.7:** Panel izquierdo contraíble en pantallas anchas (reloj, resumen de sesión y accesos institucionales), con preferencia persistente. Corregidos los listados estrechos de alumnado: se muestra siempre el nombre con truncado y se oculta el NRE en esos listados.
- **v2.6:** Eliminada la sincronización entre dispositivos mediante código QR/enlace comprimido y sus dependencias asociadas. Se mantienen la copia de seguridad JSON y la sincronización con Google Drive.
- **v2.5:** Solucionados errores al pasar lista. A "D" (ausencia de deberes) se añade "M" (ausencia de materiales). Se añade botón de cambio de grupo.
- **v2.4:** Fotos en ficha de alumno. Mejorada importación CSV.
- **v2.3:** Añadida ficha individual de alumno (con métricas, bitácora categorizada, historial detallado de asistencia y citas familiares) y sub-navegación en Agenda dividida en Calendario, Eventos y Citas con resumen diario y filtros.
- **v2.2:** Cambios menores.
- **v2.1:** Añadido módulo de citas con familias (con detección de solapamientos y volcado a ficha de alumno), vista unificada de Agenda y pestaña dedicada de Grupos con control de asistencia.
- **v2.0:** Rediseño integral como PWA, respaldo en Google Drive y panel de sesión en tiempo real.

---

## Licencia

MIT © 2026 Salvador Parra Camacho. Consulta [LICENSE](LICENSE).
