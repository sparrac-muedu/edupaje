# EduPaje (v2.51.6 PWA)

**EduPaje** es una aplicación web progresiva (PWA) ligera, rápida y *offline-first* diseñada como cuaderno digital todo-en-uno para docentes. Permite gestionar el horario semanal, el calendario escolar, el seguimiento diario del alumnado, la asistencia por grupos y las citas con las familias sin necesidad de servidores externos ni suscripciones.

**[🚀 Abrir EduPaje](https://sparrac-muedu.github.io/edupaje/)** · **[📦 Descargar datos de demo](https://github.com/sparrac-muedu/edupaje/releases/latest/download/edupaje-demo-data.zip)**

> **¿Qué buscas?**
> - **Docentes:** Sigue leyendo esta página para instalarla y ver sus funciones.
> - **Sincronización con Google Drive:** Consulta la guía paso a paso en [`docs/GOOGLE_DRIVE.md`](docs/GOOGLE_DRIVE.md).
> - **Desarrolladores:** Consulta la arquitectura, pruebas y releases en [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).
> - **Novedades y versiones:** Consulta el historial completo en [`CHANGELOG.md`](CHANGELOG.md).

---

## Instalación y uso rápido

1. **Acceso web:** Abre la [aplicación web de EduPaje](https://sparrac-muedu.github.io/edupaje/) desde Chrome, Safari o Edge.
2. **Instalación como App (PWA):**
   - **Android / Escritorio:** Pulsa en «Instalar EduPaje» en la barra de direcciones o en el menú del navegador.
   - **iOS (iPhone / iPad):** Pulsa en el botón **Compartir** y selecciona «Añadir a la pantalla de inicio».
3. **Funcionamiento sin conexión:** una vez abierta por primera vez, la aplicación funciona sin cobertura o en modo avión. La única excepción es la sincronización con Google Drive, que necesita conexión.

### Probar sin riesgo (datos de demo)

Cada release publica un único archivo, `edupaje-demo-data.zip`, con un conjunto de datos de ejemplo para probar EduPaje sin tocar datos reales:

- **Descarga:** [`edupaje-demo-data.zip`](https://github.com/sparrac-muedu/edupaje/releases/latest/download/edupaje-demo-data.zip)
- **Contenido:** `backup.json` (copia importable desde *Ajustes → Copia de seguridad*), `photos.zip` y `README.md` con el detalle del conjunto.
- **Uso:**
  1. Descomprime `edupaje-demo-data.zip`.
  2. En EduPaje, ve a *Ajustes → Copia de seguridad* e importa `backup.json`. La aplicación pedirá confirmación antes de sobrescribir los datos actuales.
  3. En *Ajustes*, en la sección de fotos del alumnado, importa `photos.zip`. Las fotos no se incluyen en el JSON, así que este paso es necesario para verlas.

> Importar `backup.json` reemplaza los datos actuales. Exporta antes una copia si quieres conservarlos.
  
---

## Funcionalidades principales

### Horario y Sesión Actual

- **Control en tiempo real:** Muestra la clase en curso, el aula, la cuenta atrás hasta el timbre y la siguiente sesión; cuando no hay sesión activa ni próxima (jornada finalizada, día no lectivo o al consultar otra fecha), indica «Lectivo: En N días» con la fecha del próximo día lectivo en el tooltip.
- **Vista semanal interactiva:** Horario completo de lunes a viernes con acceso rápido a cada grupo, pase de lista rápido o tramo horario. El botón «Hoy» lleva siempre al día real; en fin de semana muestra el viernes de la semana en curso y ofrece un acceso explícito a «Próximo día lectivo».
- **Notas rápidas de clase:** Bloc integrado en la tarjeta de sesión para apuntar incidencias o tareas del momento.
- **Acciones rápidas por sesión:** Cada tarjeta de clase incluye acceso directo al **plano del aula** (`layout-grid`, en modal sincronizado con *Grupos*) y un único botón con icono de usuarios (`users`) que abre Plumier XXI directamente en la sesión correspondiente para pasar lista (también disponible en guardias).

### Calificaciones

- **Criterios por grupo:** Pesos de exámenes/tareas, pesos de E1/E2/E3, modalidad de tareas, margen por evaluación, decimales y redondeo.
- **Actividades y recuperaciones:** Exámenes y tareas en E1/E2/E3, recuperaciones parciales R1/R2/R3 y recuperación final RF.
- **Reglas:** Las recuperaciones usan la mejor nota; una tarea pendiente no cuenta como cero; RF solo mejora la nota final global y no modifica E1/E2/E3.
- **Consulta:** Resumen en la ficha del alumno y tabla adaptable del grupo, con leyenda de columnas, estados visibles y aviso de cambios sin guardar.

### Agenda (Calendario, Eventos, Citas y Tareas)

- **Sub-navegación en cuatro vistas:** Selector horizontal dividido en **Calendario**, **Eventos** (con contador y filtros por *Próximos*, *Mes actual* o *Todo el curso*), **Citas** (con contador de entrevistas pendientes) y **Tareas** (con contador de tareas pendientes del docente).
- **Tareas pendientes del docente:** Botón **+ Nueva tarea**, descripción obligatoria y fecha límite opcional. Filtros *Pendientes*, *Completadas* y *Todas*; ordenación por fecha límite con las tareas sin fecha al final y aviso visual discreto de las vencidas. Se pueden editar, marcar como completadas o eliminar; las completadas se conservan hasta que se borran.
- **Calendario escolar del curso:** Vista mensual con festivos, evaluaciones y periodos no lectivos. Al pulsar cualquier día se despliega un resumen inferior con los eventos y citas de la fecha junto a accesos rápidos (`+ Evento` y `+ Cita`).
- **Gestión de citas con familias:**
  - Creación directa desde la agenda o haciendo clic en tramos libres y horas de tutoría del horario.
  - Detección automática de solapamientos horarios y autocompletado inteligente del alumnado.
  - **Acceso a expediente y volcado de acuerdos:** Botón **Ver ficha** dentro del modal de cita para consultar el historial antes o durante la reunión, y envío directo de acuerdos a la bitácora del alumno con un clic.

### Grupos y Seguimiento de Alumnado

- **Vista dedicada por grupo:** Selector rápido entre grupos y cabecera global del grupo siempre visible.
- **Subpestañas por grupo (como en Agenda):** `Listado`, `Calificaciones`, `Diario` y `Plano`, con contadores y recordando la pestaña seleccionada al cambiar de grupo.
  - **Listado:** Selector puntual «Control diario / Solo listado», fecha y contadores P/F/R/D/M, buscador/filtros y acciones del día (`+ Cita`, copiar ausentes y desplegable «Exportar ▾» con *Listado del día (CSV)*, *Historial de todas las fechas (CSV)* y *Datos del grupo (JSON)*). En modo «Solo listado» (automático en días no lectivos) no se registran ni asistencia ni positivos; los totales quedan visibles en solo lectura. La carga de identidad del alumnado (CSV Plumier, pegar lista y acceso rápido a fotos ZIP) se agrupa en el desplegable «Cargar alumnado» de la cabecera de *Grupos y Alumnado*, junto a «+ Nuevo grupo»; solo actualiza nombre, NRE, expediente, nacimiento y grupo, sin modificar asistencia ni positivos. La gestión completa de fotos sigue en Ajustes.
  - **Calificaciones:** Actividades del grupo, edición de actividades (título/fecha/evaluación sin perder notas), «Poner notas» para todo el alumnado y resumen por evaluación/nota final.
  - **Diario:** Diario del grupo y recordatorios pendientes del grupo.
  - **Plano:** Mapa de pupitres configurable (filas y columnas), con barra de «PIZARRA» que se puede alternar arriba/abajo. Permite colocar y cambiar asientos con dos toques (entre pupitres o desde la bandeja «Sin asignar»), rellenar por orden alfabético, marcar pasillos (devolviendo a «Sin asignar» a quien ocupara esa celda) y consultar pulsando para abrir la ficha del alumno. El plano se guarda por grupo sin modificar las fichas individuales ni los formatos de copia existentes.
- **Control de asistencia y participación:** Registro ágil diario con estados (`P` Presente, `F` Falta, `R` Retraso, `D` Sin deberes, `M` Sin material) y contador de positivos (`+1`).
- **Ficha individual de alumno:** Accesible pulsando sobre el nombre en *Grupos* o en el pase de lista rápido, con métricas acumuladas, indicador `🎂` cuando cumple años hoy, botón directo `+ Citar familia` y pestañas internas:
  1. **Bitácora y Datos:** Observación fija visible en lista, datos de contacto familiar y entradas cronológicas categorizadas (*Seguimiento*, *Académico*, *Incidencia* o *Familia*).
  2. **Asistencia:** Desglose por fechas exactas de todas las faltas, retrasos y días sin deberes.
  3. **Calificaciones:** Resumen y detalle individual del alumno.
  4. **Citas Familias:** Historial completo de entrevistas vinculadas al alumno con acceso directo para revisar o editar acuerdos.
- **Buscador y filtros:** Localiza rápidamente alumnos con faltas, notas pendientes o anotaciones recientes.
- **Plano del aula:** subpestaña «Plano» para organizar pupitres por filas y columnas (intercambio con dos toques, «Sin asignar», rellenado alfabético, pasillos y modo consulta que abre la ficha). Se accede también desde cada clase del horario y permite imprimir/guardar en PDF, exportar (JSON/CSV) o copiar como texto, e importar un JSON del plano.
- **Integridad de calificaciones:** Al cargar o importar una copia se descartan actividades/configs de grupos inexistentes y notas de actividades borradas; al quitar un alumno o trasladarlo se conserva su historial de notas (con confirmación antes de quitarlo).

### Currículo LOMLOE

- **Pestaña «Currículo»:** en escritorio aparece junto al resto de pestañas. En pantallas estrechas se accede desde el botón «Más vistas» (`⋯`) de la barra principal (junto a *Semana*), para no sobrecargar la navegación móvil.
- **Importación desde JSON locales:** admite los archivos de currículo de materia/CCAA del proyecto EDUmind MiClase y, de forma opcional, el marco estatal de competencias clave y descriptores. Los archivos se importan desde tu equipo; EduPaje no incluye ni descarga currículos.
- **Consulta por grupo:** asigna un currículo importado a cada grupo y consulta *Competencias* (competencias específicas y, si se importó, competencias clave/descriptores como referencia), *Criterios* y *Saberes* (agrupados por bloque), con filtro de texto.
- **Seguimiento manual:** registra el estado de cada criterio de evaluación y saber básico del grupo (*No iniciado*, *En proceso*, *Trabajado*) con una nota breve opcional, y consulta el resumen en *Seguimiento*.
- **Vínculo con una sesión de Jornada:** desde el modal «Diario de aula, notas y tareas» puedes desplegar «Currículo vinculado» para elegir un currículo concreto para esa sesión (o usar el asignado al grupo), ver un resumen breve de su progreso y abrirlo en la pestaña *Currículo*. Se guarda como dato opcional `curriculumId` en la sesión, compatible con copias y sincronización anteriores.

### Privacidad y copias de seguridad

- **Privado y local:** no hay servidor propio ni cuentas de EduPaje. Los datos se guardan en el navegador del dispositivo (`localStorage` para horario, grupos, asistencia, calificaciones, currículo y citas, e IndexedDB para las fotos del alumnado). La sincronización con Google Drive es opcional y, si la activas, envía copias a tu propia cuenta de Google.
- **Copias de seguridad en JSON:** Exportación e importación de horario, grupos, alumnado, asistencia, calificaciones, bitácora, citas, tareas pendientes y currículo importado (biblioteca, marcos estatales, asignación por grupo y seguimiento). Las fotos no se incluyen en el JSON y se gestionan aparte en *Ajustes*.
- **Sincronización con Google Drive (opcional):** Respaldo en tu propia cuenta de Google Drive. Consulta la guía de configuración en [`docs/GOOGLE_DRIVE.md`](docs/GOOGLE_DRIVE.md).

---

## Documentación adicional

- [`docs/GOOGLE_DRIVE.md`](docs/GOOGLE_DRIVE.md) — Configuración paso a paso de la sincronización con Google Drive y resolución de problemas habituales.
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — Estructura del proyecto, ejecución local, pruebas automatizadas, datos de demo y publicación de releases.
- [`CHANGELOG.md`](CHANGELOG.md) — Historial completo de versiones.

---

## Aviso y descargo de responsabilidad

- **Copias de seguridad:** EduPaje es una aplicación *local-first*. Todos los datos se almacenan únicamente en el navegador de tu dispositivo (`localStorage` para datos y calificaciones, e `IndexedDB` para las fotos del alumnado, que no se incluyen en el JSON ni en Google Drive). Si borras los datos del navegador, cambias de equipo o sufres un fallo técnico, la información se perderá si no dispones de una copia de seguridad previa (exportación JSON o sincronización con Google Drive) y del ZIP original de fotos.
- **Protección de datos y normativa:** El usuario es responsable de valorar si el uso de la aplicación —y, en su caso, el almacenamiento de copias en Google Drive— cumple con la normativa de protección de datos vigente (RGPD) y con las directrices de su centro o administración educativa.
- **Carácter no oficial:** EduPaje es un proyecto independiente de apoyo docente, sin vinculación ni respaldo oficial de Plumier XXI, Redar, Google ni de ninguna administración educativa.

---

### Desarrollo asistido por IA

EduPaje es un proyecto desarrollado y mantenido por Salvador Parra Camacho, con asistencia de herramientas de *inteligencia artificial* como OpenCode.

Las decisiones de diseño, la revisión del código y la publicación de versiones son responsabilidad del mantenedor del proyecto.

---

## Licencia

MIT © 2026 Salvador Parra Camacho. Consulta [LICENSE](LICENSE) y las licencias de terceros en [THIRD-PARTY.md](THIRD-PARTY.md).
