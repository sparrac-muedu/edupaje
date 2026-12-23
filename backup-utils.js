/*
 * Utilidades puras de copias de seguridad de EduPaje.
 * No acceden a DOM, almacenamiento ni estado global de la app.
 */
(function (global) {
    'use strict';

    const DIAS_LECTIVOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
    const SCHEMA_VERSION_ACTUAL = 2;

    function esObjetoPlano(valor) {
        return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
    }

    function esTextoSimple(valor) {
        return typeof valor === 'string';
    }

    function esHoraValida(valor) {
        return esTextoSimple(valor) && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
    }

    function esFechaISOValida(valor) {
        return esTextoSimple(valor) && /^\d{4}-\d{2}-\d{2}$/.test(valor);
    }

    function timeToMinutes(timeStr) {
        if (!timeStr) return 0;
        const [h, m] = timeStr.split(':').map(Number);
        return (h * 60) + (m || 0);
    }

    function esListaDe(valor, validadorItem) {
        return Array.isArray(valor) && valor.every(validadorItem);
    }

    function esNumeroSeguro(valor) {
        return typeof valor === 'number' && Number.isFinite(valor);
    }

    function esFranjaValida(franja) {
        return esObjetoPlano(franja)
            && esTextoSimple(franja.id) && franja.id.trim() !== ''
            && DIAS_LECTIVOS.includes(franja.day)
            && esHoraValida(franja.start) && esHoraValida(franja.end)
            && timeToMinutes(franja.end) > timeToMinutes(franja.start)
            && esTextoSimple(franja.type) && esTextoSimple(franja.title)
            && esTextoSimple(franja.group) && esTextoSimple(franja.room);
    }

    function esTareaValida(tarea) {
        return esObjetoPlano(tarea)
            && esTextoSimple(tarea.id) && tarea.id.trim() !== ''
            && esTextoSimple(tarea.text)
            && typeof tarea.done === 'boolean'
            && ['slot', 'date', 'group'].includes(tarea.scope)
            && (tarea.targetDate === null || esFechaISOValida(tarea.targetDate));
    }

    function esEntradaLogValida(entrada) {
        return esObjetoPlano(entrada)
            && esTextoSimple(entrada.id) && entrada.id.trim() !== ''
            && esTextoSimple(entrada.text)
            && esFechaISOValida(entrada.date)
            && esTextoSimple(entrada.day)
            && esHoraValida(entrada.start);
    }

    function esAlumnoValido(alumno) {
        return esObjetoPlano(alumno)
            && esTextoSimple(alumno.id) && alumno.id.trim() !== ''
            && esTextoSimple(alumno.name) && alumno.name.trim() !== ''
            && (alumno.daily === undefined || esObjetoPlano(alumno.daily))
            && (alumno.homeworkDaily === undefined || esObjetoPlano(alumno.homeworkDaily))
            && (alumno.materialsDaily === undefined || esObjetoPlano(alumno.materialsDaily))
            && (alumno.logs === undefined || Array.isArray(alumno.logs))
            && (alumno.groupHistory === undefined || Array.isArray(alumno.groupHistory));
    }

    function esGrupoValido(grupo) {
        return esObjetoPlano(grupo)
            && (grupo.label === undefined || esTextoSimple(grupo.label))
            && Array.isArray(grupo.students)
            && grupo.students.every(esAlumnoValido);
    }

    function esCitaValida(cita) {
        return esObjetoPlano(cita)
            && esTextoSimple(cita.id) && cita.id.trim() !== ''
            && esFechaISOValida(cita.date)
            && esHoraValida(cita.start) && esHoraValida(cita.end)
            && timeToMinutes(cita.end) > timeToMinutes(cita.start)
            && ['studentName', 'group', 'studentId', 'studentNre', 'attendee', 'room', 'topic', 'notes']
                .every(campo => cita[campo] === undefined || esTextoSimple(cita[campo]))
            && (cita.done === undefined || typeof cita.done === 'boolean');
    }

    function esEventoCalendarioValido(evento) {
        return esObjetoPlano(evento)
            && esFechaISOValida(evento.date)
            && esTextoSimple(evento.type) && esTextoSimple(evento.title)
            && (evento.notes === undefined || esTextoSimple(evento.notes));
    }

    function esScheduleValido(valor) {
        return Array.isArray(valor) && valor.every(esFranjaValida);
    }

    function esMapaTareasValido(valor) {
        return esObjetoPlano(valor) && Object.values(valor)
            .every(lista => Array.isArray(lista) && lista.every(esTareaValida));
    }

    function esConfigCalificacionesValida(config) {
        if (!esObjetoPlano(config)) return false;
        if (config.id !== undefined && !esTextoSimple(config.id)) return false;
        if (config.scale !== undefined) {
            if (!esObjetoPlano(config.scale) || !esNumeroSeguro(config.scale.min) || !esNumeroSeguro(config.scale.max)) return false;
            if (config.scale.max <= config.scale.min) return false;
        }
        if (config.decimals !== undefined && (!Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 4)) return false;
        if (config.rounding !== undefined && !['halfUp', 'halfEven', 'floor', 'ceil'].includes(config.rounding)) return false;
        if (config.taskMode !== undefined && !['numeric', 'binary'].includes(config.taskMode)) return false;
        if (config.weights !== undefined) {
            if (!esObjetoPlano(config.weights)) return false;
            if (config.weights.exams !== undefined && (!esNumeroSeguro(config.weights.exams) || config.weights.exams < 0)) return false;
            if (config.weights.tasks !== undefined && (!esNumeroSeguro(config.weights.tasks) || config.weights.tasks < 0)) return false;
            if (config.weights.periods !== undefined && !esObjetoPlano(config.weights.periods)) return false;
        }
        if (config.taskForgiveness !== undefined && !esObjetoPlano(config.taskForgiveness)) return false;
        if (config.recoveryRules !== undefined && !esObjetoPlano(config.recoveryRules)) return false;
        return true;
    }

    function esMapaConfigsCalificacionesValido(valor) {
        return esObjetoPlano(valor) && Object.values(valor).every(esConfigCalificacionesValida);
    }

    function esActividadCalificacionValida(actividad) {
        return esObjetoPlano(actividad)
            && esTextoSimple(actividad.id) && actividad.id.trim() !== ''
            && esTextoSimple(actividad.groupKey) && actividad.groupKey.trim() !== ''
            && esTextoSimple(actividad.periodId) && actividad.periodId.trim() !== ''
            && ['exam', 'task'].includes(actividad.kind)
            && (actividad.taskMode === undefined || ['numeric', 'binary'].includes(actividad.taskMode))
            && esTextoSimple(actividad.title)
            && (actividad.date === undefined || actividad.date === '' || esFechaISOValida(actividad.date))
            && (actividad.weight === undefined || (esNumeroSeguro(actividad.weight) && actividad.weight > 0))
            && (actividad.subject === undefined || esTextoSimple(actividad.subject));
    }

    function esListaActividadesCalificacionValida(valor) {
        return Array.isArray(valor) && valor.every(esActividadCalificacionValida);
    }

    function esValorCalificacionValido(valor) {
        if (!esObjetoPlano(valor)) return false;
        if (valor.value !== undefined && valor.value !== null && !esNumeroSeguro(valor.value)) return false;
        if (valor.state !== undefined && !['done', 'notDone', 'pending'].includes(valor.state)) return false;
        if (valor.updatedAt !== undefined && !esTextoSimple(valor.updatedAt)) return false;
        return true;
    }

    function esMapaValoresCalificacionValido(valor) {
        if (!esObjetoPlano(valor)) return false;
        return Object.values(valor).every(mapaAlumno => esObjetoPlano(mapaAlumno)
            && Object.values(mapaAlumno).every(esValorCalificacionValido));
    }

    function esMapaLogsValido(valor) {
        return esObjetoPlano(valor) && Object.values(valor)
            .every(lista => Array.isArray(lista) && lista.every(esEntradaLogValida));
    }

    function esMapaGruposValido(valor) {
        return esObjetoPlano(valor) && Object.values(valor).every(esGrupoValido);
    }

    function esListaCitasValida(valor) {
        return Array.isArray(valor) && valor.every(esCitaValida);
    }

    function esListaEventosValida(valor) {
        return Array.isArray(valor) && valor.every(esEventoCalendarioValido);
    }

    function esMapaDeListas(valor, validadorItem) {
        return esObjetoPlano(valor) && Object.values(valor)
            .every(lista => Array.isArray(lista) && lista.every(validadorItem));
    }

    function esScheduleCargable(valor) {
        return Array.isArray(valor) && valor.every(esObjetoPlano);
    }

    function esMapaGruposCargable(valor) {
        return esObjetoPlano(valor) && Object.values(valor)
            .every(grupo => esObjetoPlano(grupo) && Array.isArray(grupo.students));
    }

    function esListaActividadesCargable(valor) {
        return Array.isArray(valor) && valor.every(esObjetoPlano);
    }

    function esMapaValoresCalificacionCargable(valor) {
        if (!esObjetoPlano(valor)) return false;
        return Object.values(valor).every(mapaAlumno => esObjetoPlano(mapaAlumno));
    }

    function prepararCopiaParaValidar(datos) {
        if (!esObjetoPlano(datos)) return { datos, motivo: 'el archivo no contiene un objeto JSON' };
        const version = datos.schemaVersion === undefined ? 1 : datos.schemaVersion;
        if (!Number.isInteger(version) || version < 1) return { datos, motivo: 'la versión de esquema de la copia no es válida' };
        if (version > SCHEMA_VERSION_ACTUAL) return { datos, motivo: `la copia usa una versión de esquema futura (${version}); actualiza EduPaje` };
        const copia = { ...datos, schemaVersion: SCHEMA_VERSION_ACTUAL };
        return { datos: copia, motivo: '' };
    }

    function validarCopiaSeguridad(datos) {
        if (!esObjetoPlano(datos)) return 'el archivo no contiene un objeto JSON';
        if (datos.schemaVersion !== undefined && (!Number.isInteger(datos.schemaVersion) || datos.schemaVersion < 1)) {
            return 'la versión de esquema de la copia no es válida';
        }
        if (datos.schemaVersion !== undefined && datos.schemaVersion > SCHEMA_VERSION_ACTUAL) {
            return `la copia usa una versión de esquema futura (${datos.schemaVersion}); actualiza EduPaje`;
        }
        const secciones = [
            ['schedule', esScheduleValido, 'el horario no es válido'],
            ['tasks', esMapaTareasValido, 'los recordatorios no son válidos'],
            ['sessionLogs', esMapaLogsValido, 'el diario de sesiones no es válido'],
            ['rosters', esMapaGruposValido, 'los grupos y el alumnado no son válidos'],
            ['appointments', esListaCitasValida, 'las citas no son válidas'],
            ['calendarEvents', esListaEventosValida, 'el calendario no es válido']
        ];
        for (const [clave, validador, motivo] of secciones) {
            if (!Object.prototype.hasOwnProperty.call(datos, clave)) return `falta la sección ${clave}`;
            if (!validador(datos[clave])) return motivo;
        }
        if (datos.settings !== undefined && !esObjetoPlano(datos.settings)) return 'las preferencias no son válidas';
        const opcionales = [
            ['gradeConfigs', esMapaConfigsCalificacionesValido, 'la configuración de calificaciones no es válida'],
            ['gradeActivities', esListaActividadesCalificacionValida, 'las actividades de evaluación no son válidas'],
            ['gradeValues', esMapaValoresCalificacionValido, 'las calificaciones no son válidas']
        ];
        for (const [clave, validador, motivo] of opcionales) {
            if (Object.prototype.hasOwnProperty.call(datos, clave) && !validador(datos[clave])) return motivo;
        }
        return '';
    }

    function describirCopiaSeguridad(datos) {
        if (!esObjetoPlano(datos)) return 'copia no válida';
        const num = (v) => Array.isArray(v) ? v.length : 0;
        const grupos = esObjetoPlano(datos.rosters) ? Object.keys(datos.rosters).length : 0;
        return [
            `${num(datos.schedule)} franjas`,
            `${grupos} grupos`,
            `${num(datos.appointments)} citas`,
            `${num(datos.calendarEvents)} eventos`
        ].join(', ');
    }

    function normalizarSeccionesCalificaciones(datos) {
        return {
            gradeConfigs: esMapaConfigsCalificacionesValido(datos && datos.gradeConfigs) ? datos.gradeConfigs : {},
            gradeActivities: esListaActividadesCalificacionValida(datos && datos.gradeActivities) ? datos.gradeActivities : [],
            gradeValues: esMapaValoresCalificacionValido(datos && datos.gradeValues) ? datos.gradeValues : {}
        };
    }

    function construirPayloadExportacion(estado, fechaIso) {
        const datos = estado || {};
        return {
            app: 'EduPaje',
            version: '2.1',
            schemaVersion: SCHEMA_VERSION_ACTUAL,
            exportedAt: fechaIso || new Date().toISOString(),
            schedule: datos.schedule,
            tasks: datos.tasks,
            sessionLogs: datos.sessionLogs,
            rosters: datos.rosters,
            appointments: datos.appointments,
            calendarEvents: datos.calendarEvents,
            gradeConfigs: datos.gradeConfigs || {},
            gradeActivities: datos.gradeActivities || [],
            gradeValues: datos.gradeValues || {},
            settings: datos.settings
        };
    }

    function construirPayloadSincronizacionDrive(estado, fechaIso) {
        const datos = estado || {};
        const ajustes = esObjetoPlano(datos.settings) ? datos.settings : {};
        return {
            app: 'EduPaje',
            version: '2.1',
            schemaVersion: SCHEMA_VERSION_ACTUAL,
            syncedAt: fechaIso || new Date().toISOString(),
            schedule: datos.schedule,
            tasks: datos.tasks,
            sessionLogs: datos.sessionLogs,
            rosters: datos.rosters,
            appointments: datos.appointments,
            calendarEvents: datos.calendarEvents,
            gradeConfigs: datos.gradeConfigs || {},
            gradeActivities: datos.gradeActivities || [],
            gradeValues: datos.gradeValues || {},
            settings: {
                plumierUrl: ajustes.plumierUrl,
                redarUrl: ajustes.redarUrl,
                classroomUrl: ajustes.classroomUrl,
                theme: ajustes.theme
            }
        };
    }

    const api = {
        esObjetoPlano,
        esTextoSimple,
        esHoraValida,
        esFechaISOValida,
        esFranjaValida,
        esTareaValida,
        esEntradaLogValida,
        esAlumnoValido,
        esGrupoValido,
        esCitaValida,
        esEventoCalendarioValido,
        esScheduleValido,
        esMapaTareasValido,
        esMapaLogsValido,
        esMapaGruposValido,
        esListaCitasValida,
        esListaEventosValida,
        esListaDe,
        esMapaDeListas,
        esNumeroSeguro,
        esConfigCalificacionesValida,
        esMapaConfigsCalificacionesValido,
        esActividadCalificacionValida,
        esListaActividadesCalificacionValida,
        esValorCalificacionValido,
        esMapaValoresCalificacionValido,
        esScheduleCargable,
        esMapaGruposCargable,
        esListaActividadesCargable,
        esMapaValoresCalificacionCargable,
        SCHEMA_VERSION_ACTUAL,
        prepararCopiaParaValidar,
        validarCopiaSeguridad,
        describirCopiaSeguridad,
        normalizarSeccionesCalificaciones,
        construirPayloadExportacion,
        construirPayloadSincronizacionDrive
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.BackupUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
