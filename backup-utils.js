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

    const ESTADOS_ASISTENCIA_VALIDOS = ['P', 'F', 'R', 'D'];
    const CAMPOS_NUMERICOS_ALUMNO = ['positives', 'absences', 'delays', 'homeworkFails', 'materialFails'];

    function esMapaFechasValidas(valor, validadorValor) {
        return esObjetoPlano(valor) && Object.keys(valor)
            .every(clave => esFechaISOValida(clave) && validadorValor(valor[clave]));
    }

    function esEntradaBitacoraAlumnoValida(entrada) {
        return esObjetoPlano(entrada)
            && esTextoSimple(entrada.id) && entrada.id.trim() !== ''
            && esFechaISOValida(entrada.date)
            && esTextoSimple(entrada.text)
            && (entrada.type === undefined || esTextoSimple(entrada.type))
            && (entrada.effectiveDate === undefined || esFechaISOValida(entrada.effectiveDate));
    }

    function esEntradaHistorialGrupoValida(entrada) {
        return esObjetoPlano(entrada)
            && esTextoSimple(entrada.fromGroupKey)
            && esTextoSimple(entrada.toGroupKey)
            && esFechaISOValida(entrada.effectiveDate)
            && (entrada.id === undefined || (esTextoSimple(entrada.id) && entrada.id.trim() !== ''))
            && (entrada.fromGroupLabel === undefined || esTextoSimple(entrada.fromGroupLabel))
            && (entrada.toGroupLabel === undefined || esTextoSimple(entrada.toGroupLabel))
            && (entrada.recordedAt === undefined || esTextoSimple(entrada.recordedAt))
            && (entrada.type === undefined || ['transfer', 'undo'].includes(entrada.type))
            && (entrada.undone === undefined || typeof entrada.undone === 'boolean');
    }

    function esAlumnoValido(alumno) {
        if (!esObjetoPlano(alumno)) return false;
        if (!esTextoSimple(alumno.id) || alumno.id.trim() === '') return false;
        if (!esTextoSimple(alumno.name) || alumno.name.trim() === '') return false;
        if (alumno.nre !== undefined && !esTextoSimple(alumno.nre)) return false;
        if (alumno.expediente !== undefined && !esTextoSimple(alumno.expediente)) return false;
        if (alumno.birthDate !== undefined && alumno.birthDate !== '' && !esFechaISOValida(alumno.birthDate)) return false;
        if (alumno.note !== undefined && !esTextoSimple(alumno.note)) return false;
        if (alumno.initialGroup !== undefined && !esTextoSimple(alumno.initialGroup)) return false;
        if (CAMPOS_NUMERICOS_ALUMNO.some(campo => alumno[campo] !== undefined && !esNumeroSeguro(alumno[campo]))) return false;
        if (alumno.daily !== undefined && !esMapaFechasValidas(alumno.daily, valor => ESTADOS_ASISTENCIA_VALIDOS.includes(valor))) return false;
        if (alumno.homeworkDaily !== undefined && !esMapaFechasValidas(alumno.homeworkDaily, valor => valor === true || valor === false || valor === null)) return false;
        if (alumno.materialsDaily !== undefined && !esMapaFechasValidas(alumno.materialsDaily, valor => valor === true || valor === false || valor === null)) return false;
        if (alumno.logs !== undefined && !esListaDe(alumno.logs, esEntradaBitacoraAlumnoValida)) return false;
        if (alumno.groupHistory !== undefined && !esListaDe(alumno.groupHistory, esEntradaHistorialGrupoValida)) return false;
        return true;
    }

    function esMapaUrlsClassroomPorAsignaturaValido(valor) {
        return esObjetoPlano(valor) && Object.values(valor).every(esTextoSimple);
    }

    function esGrupoValido(grupo) {
        return esObjetoPlano(grupo)
            && (grupo.label === undefined || esTextoSimple(grupo.label))
            && (grupo.alias === undefined || esTextoSimple(grupo.alias))
            && (grupo.tutorName === undefined || esTextoSimple(grupo.tutorName))
            && (grupo.tutorEmail === undefined || esTextoSimple(grupo.tutorEmail))
            && (grupo.classroomUrlsBySubject === undefined || esMapaUrlsClassroomPorAsignaturaValido(grupo.classroomUrlsBySubject))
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

    function esTareaPendienteValida(tarea) {
        return esObjetoPlano(tarea)
            && esTextoSimple(tarea.id) && tarea.id.trim() !== ''
            && esTextoSimple(tarea.description) && tarea.description.trim() !== ''
            && (tarea.dueDate === undefined || tarea.dueDate === '' || esFechaISOValida(tarea.dueDate))
            && (tarea.done === undefined || typeof tarea.done === 'boolean')
            && (tarea.createdAt === undefined || esTextoSimple(tarea.createdAt));
    }

    function esListaTareasPendientesValida(valor) {
        return esListaDe(valor, esTareaPendienteValida);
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

    function esEstadoSeguimientoCurricularValido(valor) {
        return valor === 'not_started' || valor === 'in_progress' || valor === 'done';
    }

    function esEntradaSeguimientoCurricularValida(valor) {
        if (!esObjetoPlano(valor)) return false;
        if (valor.status !== undefined && !esEstadoSeguimientoCurricularValido(valor.status)) return false;
        if (valor.note !== undefined && !esTextoSimple(valor.note)) return false;
        if (valor.updatedAt !== undefined && !esTextoSimple(valor.updatedAt)) return false;
        return true;
    }

    function esMapaSeguimientoCurricularItemsValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && esEntradaSeguimientoCurricularValida(valor[clave]));
    }

    function esProgresoCurriculoValido(valor) {
        if (!esObjetoPlano(valor)) return false;
        if (valor.criteria !== undefined && !esMapaSeguimientoCurricularItemsValido(valor.criteria)) return false;
        if (valor.knowledge !== undefined && !esMapaSeguimientoCurricularItemsValido(valor.knowledge)) return false;
        return Object.keys(valor).every(clave => clave === 'criteria' || clave === 'knowledge');
    }

    function esProgresoGrupoCurriculoValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && clave.trim() !== '' && esProgresoCurriculoValido(valor[clave]));
    }

    function esMapaProgresoCurriculoValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && clave.trim() !== '' && esProgresoGrupoCurriculoValido(valor[clave]));
    }

    function esMapaAsignacionesCurriculoValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && clave.trim() !== '' && esTextoSimple(valor[clave]) && valor[clave].trim() !== '');
    }

    function esCurriculoImportadoValido(valor) {
        if (!esObjetoPlano(valor)) return false;
        if (!esTextoSimple(valor.id) || !valor.id.trim()) return false;
        if (valor.type !== undefined && valor.type !== 'subject') return false;
        if (valor.label !== undefined && !esTextoSimple(valor.label)) return false;
        if (valor.meta !== undefined && !esObjetoPlano(valor.meta)) return false;
        if (valor.source !== undefined && !esObjetoPlano(valor.source)) return false;
        if (valor.keyCompetences !== undefined && !Array.isArray(valor.keyCompetences)) return false;
        if (valor.descriptors !== undefined && !Array.isArray(valor.descriptors)) return false;
        if (valor.specificCompetences !== undefined && !Array.isArray(valor.specificCompetences)) return false;
        if (valor.evaluationCriteria !== undefined && !Array.isArray(valor.evaluationCriteria)) return false;
        if (valor.knowledgeBlocks !== undefined && !Array.isArray(valor.knowledgeBlocks)) return false;
        if (valor.basicKnowledge !== undefined && !Array.isArray(valor.basicKnowledge)) return false;
        if (valor.stateFramework !== undefined && !esObjetoPlano(valor.stateFramework)) return false;
        const tieneContenido = (Array.isArray(valor.specificCompetences) && valor.specificCompetences.length > 0)
            || (Array.isArray(valor.evaluationCriteria) && valor.evaluationCriteria.length > 0)
            || (Array.isArray(valor.basicKnowledge) && valor.basicKnowledge.length > 0);
        return tieneContenido;
    }

    function esMapaCurriculumLibraryValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && clave.trim() !== '' && esCurriculoImportadoValido(valor[clave]));
    }

    function esMarcoCurricularValido(valor) {
        if (!esObjetoPlano(valor)) return false;
        if (!esTextoSimple(valor.id) || !valor.id.trim()) return false;
        if (valor.type !== undefined && valor.type !== 'state_framework') return false;
        if (valor.meta !== undefined && !esObjetoPlano(valor.meta)) return false;
        if (valor.keyCompetences !== undefined && !Array.isArray(valor.keyCompetences)) return false;
        if (valor.descriptors !== undefined && !Array.isArray(valor.descriptors)) return false;
        return (Array.isArray(valor.keyCompetences) && valor.keyCompetences.length > 0) || (Array.isArray(valor.descriptors) && valor.descriptors.length > 0);
    }

    function esMapaMarcosCurricularesValido(valor) {
        return esObjetoPlano(valor) && Object.keys(valor).every(clave => esTextoSimple(clave) && clave.trim() !== '' && esMarcoCurricularValido(valor[clave]));
    }

    function normalizarSeccionesCurriculo(datos) {
        return {
            curriculumLibrary: esMapaCurriculumLibraryValido(datos && datos.curriculumLibrary) ? datos.curriculumLibrary : {},
            curriculumAssignments: esMapaAsignacionesCurriculoValido(datos && datos.curriculumAssignments) ? datos.curriculumAssignments : {},
            curriculumProgress: esMapaProgresoCurriculoValido(datos && datos.curriculumProgress) ? datos.curriculumProgress : {},
            curriculumFrameworks: esMapaMarcosCurricularesValido(datos && datos.curriculumFrameworks) ? datos.curriculumFrameworks : {}
        };
    }

    function prepararCopiaParaValidar(datos) {
        if (!esObjetoPlano(datos)) return { datos, motivo: 'el archivo no contiene un objeto JSON' };
        const version = datos.schemaVersion === undefined ? 1 : datos.schemaVersion;
        if (!Number.isInteger(version) || version < 1) return { datos, motivo: 'la versión de esquema de la copia no es válida' };
        if (version > SCHEMA_VERSION_ACTUAL) return { datos, motivo: `la copia usa una versión de esquema futura (${version}); actualiza EduPaje` };
        const copia = { ...datos, schemaVersion: SCHEMA_VERSION_ACTUAL };
        return { datos: copia, motivo: '' };
    }

    function esSettingsValidos(valor) {
        if (!esObjetoPlano(valor)) return false;
        const clavesTexto = ['plumierUrl', 'redarUrl', 'classroomUrl', 'theme', 'googleClientId', 'groupsSubView'];
        if (clavesTexto.some(clave => valor[clave] !== undefined && !esTextoSimple(valor[clave]))) return false;
        const clavesBooleanas = ['sidebarCollapsed', 'notificationsEnabled'];
        if (clavesBooleanas.some(clave => valor[clave] !== undefined && typeof valor[clave] !== 'boolean')) return false;
        return true;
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
        if (datos.settings !== undefined && !esSettingsValidos(datos.settings)) return 'las preferencias no son válidas';
        const opcionales = [
            ['pendingTasks', esListaTareasPendientesValida, 'las tareas pendientes no son válidas'],
            ['gradeConfigs', esMapaConfigsCalificacionesValido, 'la configuración de calificaciones no es válida'],
            ['gradeActivities', esListaActividadesCalificacionValida, 'las actividades de evaluación no son válidas'],
            ['gradeValues', esMapaValoresCalificacionValido, 'las calificaciones no son válidas'],
            ['curriculumLibrary', esMapaCurriculumLibraryValido, 'la biblioteca de currículos no es válida'],
            ['curriculumAssignments', esMapaAsignacionesCurriculoValido, 'las asignaciones de currículo no son válidas'],
            ['curriculumProgress', esMapaProgresoCurriculoValido, 'el seguimiento curricular no es válido'],
            ['curriculumFrameworks', esMapaMarcosCurricularesValido, 'los marcos curriculares no son válidos']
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
        const curriculos = esObjetoPlano(datos.curriculumLibrary) ? Object.keys(datos.curriculumLibrary).length : 0;
        return [
            `${num(datos.schedule)} franjas`,
            `${grupos} grupos`,
            `${num(datos.appointments)} citas`,
            `${num(datos.calendarEvents)} eventos`,
            `${num(datos.pendingTasks)} tareas pendientes`,
            `${curriculos} currículos`
        ].join(', ');
    }

    function normalizarSeccionesCalificaciones(datos) {
        return {
            gradeConfigs: esMapaConfigsCalificacionesValido(datos && datos.gradeConfigs) ? datos.gradeConfigs : {},
            gradeActivities: esListaActividadesCalificacionValida(datos && datos.gradeActivities) ? datos.gradeActivities : [],
            gradeValues: esMapaValoresCalificacionValido(datos && datos.gradeValues) ? datos.gradeValues : {}
        };
    }

    const SETTINGS_CLAVES_EXPORTABLES = [
        'plumierUrl',
        'redarUrl',
        'classroomUrl',
        'theme',
        'sidebarCollapsed',
        'groupsSubView',
        'curriculumSubView',
        'curriculumSelectedGroupKey',
        'notificationsEnabled'
    ];
    const SETTINGS_CLAVES_DRIVE = [...SETTINGS_CLAVES_EXPORTABLES];

    function sanearSettingsExportables(settings, clavesPermitidas = SETTINGS_CLAVES_EXPORTABLES) {
        const ajustes = esObjetoPlano(settings) ? settings : {};
        const resultado = {};
        (Array.isArray(clavesPermitidas) ? clavesPermitidas : []).forEach(clave => {
            if (!Object.prototype.hasOwnProperty.call(ajustes, clave)) return;
            const valor = ajustes[clave];
            if (clave === 'sidebarCollapsed' || clave === 'notificationsEnabled') {
                if (typeof valor === 'boolean') resultado[clave] = valor;
                return;
            }
            if (typeof valor === 'string') resultado[clave] = valor;
        });
        return resultado;
    }

    function combinarSettingsRestaurados(settingsPorDefecto, settingsLocales, settingsCopia, opciones = {}) {
        const base = esObjetoPlano(settingsPorDefecto) ? { ...settingsPorDefecto } : {};
        const locales = esObjetoPlano(settingsLocales) ? settingsLocales : {};
        const copia = esObjetoPlano(settingsCopia) ? settingsCopia : {};
        const claves = Array.isArray(opciones.clavesPermitidas) ? opciones.clavesPermitidas : SETTINGS_CLAVES_EXPORTABLES;
        const resultado = { ...base };

        // Preservar ajustes locales conocidos (incluido googleClientId) como punto de partida.
        Object.keys(locales).forEach(clave => {
            const valor = locales[clave];
            if (clave === 'googleClientId') {
                if (typeof valor === 'string') resultado.googleClientId = valor;
                return;
            }
            if (!SETTINGS_CLAVES_EXPORTABLES.includes(clave)) return;
            if ((clave === 'sidebarCollapsed' || clave === 'notificationsEnabled')) {
                if (typeof valor === 'boolean') resultado[clave] = valor;
                return;
            }
            if (clave === 'groupsSubView') {
                if (['list', 'grades', 'diary', 'seating'].includes(valor)) resultado[clave] = valor;
                return;
            }
            if (clave === 'curriculumSubView') {
                if (['competences', 'criteria', 'knowledge', 'tracking'].includes(valor)) resultado[clave] = valor;
                return;
            }
            if (typeof valor === 'string') resultado[clave] = valor;
        });

        claves.forEach(clave => {
            if (!Object.prototype.hasOwnProperty.call(copia, clave)) return;
            const valor = copia[clave];
            if ((clave === 'sidebarCollapsed' || clave === 'notificationsEnabled')) {
                if (typeof valor === 'boolean') resultado[clave] = valor;
                return;
            }
            if (clave === 'groupsSubView') {
                if (['list', 'grades', 'diary', 'seating'].includes(valor)) resultado[clave] = valor;
                return;
            }
            if (clave === 'curriculumSubView') {
                if (['competences', 'criteria', 'knowledge', 'tracking'].includes(valor)) resultado[clave] = valor;
                return;
            }
            if (typeof valor === 'string') resultado[clave] = valor;
        });

        // Compatibilidad: backups antiguos podían traer googleClientId; no se importa por seguridad.
        return resultado;
    }

    // Las secciones curriculares son opcionales: si están vacías no se añaden al JSON
    // para que las copias sin currículo mantengan exactamente el formato anterior.
    function seccionesCurriculoExportables(estado) {
        const curriculo = normalizarSeccionesCurriculo(estado);
        return Object.values(curriculo).some(seccion => Object.keys(seccion).length > 0) ? curriculo : {};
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
            pendingTasks: Array.isArray(datos.pendingTasks) ? datos.pendingTasks : [],
            gradeConfigs: datos.gradeConfigs || {},
            gradeActivities: datos.gradeActivities || [],
            gradeValues: datos.gradeValues || {},
            ...seccionesCurriculoExportables(datos),
            settings: sanearSettingsExportables(datos.settings)
        };
    }

    function construirPayloadSincronizacionDrive(estado, fechaIso) {
        const datos = estado || {};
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
            pendingTasks: Array.isArray(datos.pendingTasks) ? datos.pendingTasks : [],
            gradeConfigs: datos.gradeConfigs || {},
            gradeActivities: datos.gradeActivities || [],
            gradeValues: datos.gradeValues || {},
            ...seccionesCurriculoExportables(datos),
            settings: sanearSettingsExportables(datos.settings, SETTINGS_CLAVES_DRIVE)
        };
    }

    const CLAVES_STORAGE_PERSISTENCIA = [
        'aulahub_schedule',
        'aulahub_settings',
        'aulahub_overrides',
        'aulahub_overrides_date',
        'edupaje_tasks',
        'edupaje_pending_tasks',
        'edupaje_session_logs',
        'edupaje_rosters',
        'edupaje_appointments',
        'edupaje_calendar',
        'edupaje_grade_configs',
        'edupaje_grade_activities',
        'edupaje_grade_values',
        'edupaje_curriculum_library',
        'edupaje_curriculum_assignments',
        'edupaje_curriculum_progress',
        'edupaje_curriculum_frameworks',
        'aulahub_theme',
        'edupaje_notified_sessions'
    ];
    const CLAVE_LOCK_RESTAURACION = 'edupaje_restore_lock';

    function clonarJSONSeguro(valor, valorPorDefecto = null) {
        if (valor === undefined) return valorPorDefecto;
        try {
            return JSON.parse(JSON.stringify(valor));
        } catch (_) {
            return valorPorDefecto;
        }
    }

    function construirMapaPersistencia(estado, opciones = {}) {
        const datos = esObjetoPlano(estado) ? estado : {};
        const ajustes = esObjetoPlano(datos.settings) ? datos.settings : {};
        const todayKey = typeof opciones.todayKey === 'string' && opciones.todayKey ? opciones.todayKey : '';
        const groupsSubView = ['list', 'grades', 'diary', 'seating'].includes(opciones.groupsSubView)
            ? opciones.groupsSubView
            : 'list';
        const settingsParaGuardar = { ...ajustes, groupsSubView };
        const overridesDate = typeof datos.overridesDate === 'string' && datos.overridesDate ? datos.overridesDate : todayKey;
        const notified = esObjetoPlano(datos.notifiedSessions) ? datos.notifiedSessions : {};
        const curriculo = normalizarSeccionesCurriculo(datos);
        return {
            'aulahub_schedule': JSON.stringify(Array.isArray(datos.schedule) ? datos.schedule : []),
            'aulahub_settings': JSON.stringify(settingsParaGuardar),
            'aulahub_overrides': JSON.stringify(esObjetoPlano(datos.overrides) ? datos.overrides : {}),
            'aulahub_overrides_date': overridesDate || '',
            'edupaje_tasks': JSON.stringify(esObjetoPlano(datos.tasks) ? datos.tasks : {}),
            'edupaje_pending_tasks': JSON.stringify(esListaTareasPendientesValida(datos.pendingTasks) ? datos.pendingTasks : []),
            'edupaje_session_logs': JSON.stringify(esObjetoPlano(datos.sessionLogs) ? datos.sessionLogs : {}),
            'edupaje_rosters': JSON.stringify(esObjetoPlano(datos.rosters) ? datos.rosters : {}),
            'edupaje_appointments': JSON.stringify(Array.isArray(datos.appointments) ? datos.appointments : []),
            'edupaje_calendar': JSON.stringify(Array.isArray(datos.calendarEvents) ? datos.calendarEvents : []),
            'edupaje_grade_configs': JSON.stringify(esObjetoPlano(datos.gradeConfigs) ? datos.gradeConfigs : {}),
            'edupaje_grade_activities': JSON.stringify(Array.isArray(datos.gradeActivities) ? datos.gradeActivities : []),
            'edupaje_grade_values': JSON.stringify(esObjetoPlano(datos.gradeValues) ? datos.gradeValues : {}),
            'edupaje_curriculum_library': JSON.stringify(curriculo.curriculumLibrary),
            'edupaje_curriculum_assignments': JSON.stringify(curriculo.curriculumAssignments),
            'edupaje_curriculum_progress': JSON.stringify(curriculo.curriculumProgress),
            'edupaje_curriculum_frameworks': JSON.stringify(curriculo.curriculumFrameworks),
            'aulahub_theme': typeof ajustes.theme === 'string' ? ajustes.theme : 'light',
            'edupaje_notified_sessions': JSON.stringify({
                date: todayKey,
                keys: esObjetoPlano(notified) ? notified : {}
            })
        };
    }

    function capturarSnapshotStorage(storage, claves = CLAVES_STORAGE_PERSISTENCIA) {
        const snapshot = {};
        (Array.isArray(claves) ? claves : []).forEach(clave => {
            try {
                snapshot[clave] = storage && typeof storage.getItem === 'function' ? storage.getItem(clave) : null;
            } catch (_) {
                snapshot[clave] = null;
            }
        });
        return snapshot;
    }

    function restaurarSnapshotStorage(storage, snapshot, claves = CLAVES_STORAGE_PERSISTENCIA) {
        const errores = [];
        (Array.isArray(claves) ? claves : []).forEach(clave => {
            try {
                if (!storage) return;
                const valor = snapshot && Object.prototype.hasOwnProperty.call(snapshot, clave) ? snapshot[clave] : null;
                if (valor === null || valor === undefined) {
                    if (typeof storage.removeItem === 'function') storage.removeItem(clave);
                } else if (typeof storage.setItem === 'function') {
                    storage.setItem(clave, valor);
                }
            } catch (error) {
                errores.push({ clave, error });
            }
        });
        return { ok: errores.length === 0, errores };
    }

    function persistirMapaStorageSeguro(storage, mapa, opciones = {}) {
        const claves = Array.isArray(opciones.claves) ? opciones.claves : Object.keys(mapa || {});
        const claveLock = typeof opciones.claveLock === 'string' && opciones.claveLock ? opciones.claveLock : CLAVE_LOCK_RESTAURACION;
        const snapshotPrevio = opciones.snapshotPrevio || capturarSnapshotStorage(storage, claves);
        const resultado = {
            ok: false,
            fase: 'inicio',
            error: null,
            rollback: 'no_necesario',
            claveFallida: null,
            snapshotPrevio
        };

        if (!storage || typeof storage.setItem !== 'function') {
            resultado.fase = 'storage_no_disponible';
            resultado.error = new Error('Storage no disponible');
            return resultado;
        }

        try {
            storage.setItem(claveLock, String(Date.now()));
        } catch (error) {
            resultado.fase = 'lock';
            resultado.error = error;
            return resultado;
        }

        try {
            for (const clave of claves) {
                const valor = mapa && Object.prototype.hasOwnProperty.call(mapa, clave) ? mapa[clave] : '';
                storage.setItem(clave, typeof valor === 'string' ? valor : JSON.stringify(valor));
            }
            try { if (typeof storage.removeItem === 'function') storage.removeItem(claveLock); } catch (_) {}
            resultado.ok = true;
            resultado.fase = 'ok';
            return resultado;
        } catch (error) {
            resultado.fase = 'escritura';
            resultado.error = error;
            resultado.claveFallida = null;
            const rollback = restaurarSnapshotStorage(storage, snapshotPrevio, claves);
            resultado.rollback = rollback.ok ? 'ok' : 'fallido';
            try { if (typeof storage.removeItem === 'function') storage.removeItem(claveLock); } catch (_) {}
            return resultado;
        }
    }

    const api = {
        esObjetoPlano,
        esTextoSimple,
        esHoraValida,
        esFechaISOValida,
        esFranjaValida,
        esTareaValida,
        esTareaPendienteValida,
        esListaTareasPendientesValida,
        esEntradaLogValida,
        esAlumnoValido,
        esEntradaBitacoraAlumnoValida,
        esEntradaHistorialGrupoValida,
        esSettingsValidos,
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
        esMapaCurriculumLibraryValido,
        esMapaAsignacionesCurriculoValido,
        esMapaProgresoCurriculoValido,
        esMarcoCurricularValido,
        esMapaMarcosCurricularesValido,
        SCHEMA_VERSION_ACTUAL,
        CLAVES_STORAGE_PERSISTENCIA,
        CLAVE_LOCK_RESTAURACION,
        SETTINGS_CLAVES_EXPORTABLES,
        SETTINGS_CLAVES_DRIVE,
        sanearSettingsExportables,
        combinarSettingsRestaurados,
        prepararCopiaParaValidar,
        validarCopiaSeguridad,
        describirCopiaSeguridad,
        normalizarSeccionesCalificaciones,
        normalizarSeccionesCurriculo,
        construirPayloadExportacion,
        construirPayloadSincronizacionDrive,
        clonarJSONSeguro,
        construirMapaPersistencia,
        capturarSnapshotStorage,
        restaurarSnapshotStorage,
        persistirMapaStorageSeguro
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.BackupUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
