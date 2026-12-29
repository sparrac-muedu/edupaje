const test = require('node:test');
const assert = require('node:assert/strict');
const BackupUtils = require('../backup-utils.js');
const CurriculumUtils = require('../curriculum-utils.js');

function copiaValida() {
    return {
        app: 'EduPaje',
        version: '2.1',
        schemaVersion: BackupUtils.SCHEMA_VERSION_ACTUAL,
        exportedAt: '2026-12-21T10:00:00.000Z',
        schedule: [
            { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: '1º ESO A', room: 'Aula 1' }
        ],
        tasks: {
            'slot-Lun-0815': [{ id: 'task-1', text: 'Revisar deberes', done: false, scope: 'slot', targetDate: null }]
        },
        sessionLogs: {
            'slot-Lun-0815': [{ id: 'log-1', text: 'Repaso', date: '2026-12-21', day: 'Lun', start: '08:15' }]
        },
        rosters: {
            '1º eso a': {
                label: '1º ESO A',
                students: [{ id: 'stu-1', name: 'Alumno Demo', daily: {}, homeworkDaily: {}, materialsDaily: {}, logs: [], groupHistory: [] }]
            }
        },
        appointments: [
            { id: 'apt-1', date: '2026-12-21', start: '10:00', end: '10:15', topic: 'Seguimiento', notes: '', done: false }
        ],
        calendarEvents: [
            { date: '2026-12-25', type: 'holiday', title: 'Navidad' }
        ],
        gradeConfigs: {
            '1º eso a': {
                id: 'cfg-1',
                scale: { min: 0, max: 10 },
                decimals: 2,
                rounding: 'halfUp',
                taskMode: 'numeric',
                weights: { exams: 80, tasks: 20, periods: { E1: 1, E2: 1, E3: 1 } },
                taskForgiveness: {},
                recoveryRules: {}
            }
        },
        gradeActivities: [
            { id: 'act-1', groupKey: '1º eso a', periodId: 'E1', kind: 'exam', title: 'Examen 1', date: '2026-12-10', weight: 1 }
        ],
        gradeValues: { 'stu-1': { 'act-1': { value: 7 } } },
        settings: { theme: 'dark', plumierUrl: 'https://x', redarUrl: 'https://y', sidebarCollapsed: false }
    };
}

test('acepta una copia v2.1 válida completa', () => {
    assert.equal(BackupUtils.validarCopiaSeguridad(copiaValida()), '');
});

test('acepta enlaces de Classroom por asignatura opcionales y rechaza tipos inválidos', () => {
    const copia = copiaValida();
    copia.rosters['1º eso a'].classroomUrlsBySubject = {
        'Matemáticas': 'https://classroom.google.com/c/DEMO123',
        'Tutoría': 'https://classroom.google.com/c/DEMO456'
    };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    copia.rosters['1º eso a'].classroomUrlsBySubject = { 'Matemáticas': 123 };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    copia.rosters['1º eso a'].classroomUrlsBySubject = [];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');
});

test('acepta una copia antigua compatible sin secciones de calificaciones', () => {
    const copia = copiaValida();
    delete copia.gradeConfigs;
    delete copia.gradeActivities;
    delete copia.gradeValues;
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');
});

test('rechaza JSON no objeto', () => {
    assert.equal(BackupUtils.validarCopiaSeguridad(null), 'el archivo no contiene un objeto JSON');
    assert.equal(BackupUtils.validarCopiaSeguridad([]), 'el archivo no contiene un objeto JSON');
});

test('rechaza una sección obligatoria ausente', () => {
    const copia = copiaValida();
    delete copia.rosters;
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'falta la sección rosters');
});

test('rechaza una sección obligatoria con estructura inválida', () => {
    const copia = copiaValida();
    copia.schedule = [{ id: 'slot-1', day: 'Sáb', start: '08:15', end: '09:10', type: 'class', title: 'X', group: 'G', room: 'A' }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'el horario no es válido');
});

test('rechaza calificaciones opcionales presentes pero inválidas', () => {
    const copia = copiaValida();
    copia.gradeActivities = [{ id: 'act-1', groupKey: '1º eso a', periodId: 'E1', kind: 'exam', title: 'X', date: '2026-12-10', weight: 0 }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las actividades de evaluación no son válidas');
});

function copiaConCurriculo() {
    const copia = copiaValida();
    const ejemploMateria = {
        meta: {
            comunidad: 'Murcia',
            etapa: 'Secundaria',
            asignatura: 'matematicas',
            asignatura_nombre: 'Matemáticas',
            curso: '1',
            fuente: 'EDUMind MiClase'
        },
        objetivos: [{ id: 'CE1', descripcion: 'Competencia específica demo' }],
        criterios: [{ id: 'CR1', objetivo_id: 'CE1', descripcion: 'Criterio demo', peso: 1 }],
        bloques: [{ id: 'B1', titulo: 'Bloque demo' }],
        saberes: [{ id: 'SB1', bloque_id: 'B1', descripcion: 'Saber demo', criterios_ids: ['CR1'] }]
    };
    const ejemploEstatal = {
        meta: { etapa: 'Secundaria', fuente: 'Ministerio' },
        competencias: [{ id: 'CCL', titulo: 'Comunicación lingüística', descripcion: 'Descriptor demo' }],
        descriptores: [{ id: 'D1', competencia_id: 'CCL', descripcion: 'Descriptor de etapa demo' }]
    };
    const curriculum = CurriculumUtils.importarCurriculoMateria(ejemploMateria).curriculum;
    const framework = CurriculumUtils.importarMarcoEstatal(ejemploEstatal).framework;
    copia.curriculumLibrary = { [curriculum.id]: curriculum };
    copia.curriculumFrameworks = { [framework.id]: framework };
    copia.curriculumAssignments = { '1º eso a': curriculum.id };
    copia.curriculumProgress = {
        '1º eso a': {
            [curriculum.id]: {
                criteria: { CR1: { status: 'in_progress', note: 'Nota demo', updatedAt: '2026-12-21T10:00:00.000Z' } },
                knowledge: { SB1: { status: 'done' } }
            }
        }
    };
    copia.settings = { ...copia.settings, curriculumSubView: 'criteria', curriculumSelectedGroupKey: '1º eso a' };
    return copia;
}

test('describe una copia válida con conteos', () => {
    assert.equal(BackupUtils.describirCopiaSeguridad(copiaValida()), '1 franjas, 1 grupos, 1 citas, 1 eventos, 0 tareas pendientes, 0 currículos');
    assert.equal(BackupUtils.describirCopiaSeguridad(copiaConCurriculo()), '1 franjas, 1 grupos, 1 citas, 1 eventos, 0 tareas pendientes, 1 currículos');
});

test('acepta secciones curriculares opcionales y rechaza entradas inválidas', () => {
    const copia = copiaConCurriculo();
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    copia.curriculumAssignments = { '1º eso a': '' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las asignaciones de currículo no son válidas');
    copia.curriculumAssignments = { '1º eso a': 'curriculo-demo' };

    copia.curriculumProgress = { '1º eso a': { 'curriculo-demo': { criteria: { CR1: { status: 'invalido' } } } } };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'el seguimiento curricular no es válido');
    copia.curriculumProgress = {};

    copia.curriculumLibrary = { 'curriculo-demo': { id: 'curriculo-demo', type: 'state_framework', specificCompetences: [{ id: 'CE1' }] } };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'la biblioteca de currículos no es válida');
    copia.curriculumLibrary = {};

    copia.curriculumFrameworks = { 'estatal-demo': { id: 'estatal-demo', type: 'state_framework' } };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los marcos curriculares no son válidos');
});

test('los payloads no añaden secciones curriculares vacías a copias sin currículo', () => {
    const estado = copiaValida();
    const payload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    for (const clave of ['curriculumLibrary', 'curriculumAssignments', 'curriculumProgress', 'curriculumFrameworks']) {
        assert.equal(Object.prototype.hasOwnProperty.call(payload, clave), false);
    }
});

test('los payloads de exportación y Drive conservan el currículo y los marcos estatales', () => {
    const estado = copiaConCurriculo();
    const exportPayload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    const drivePayload = BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z');
    for (const payload of [exportPayload, drivePayload]) {
        assert.deepEqual(payload.curriculumLibrary, estado.curriculumLibrary);
        assert.deepEqual(payload.curriculumAssignments, estado.curriculumAssignments);
        assert.deepEqual(payload.curriculumProgress, estado.curriculumProgress);
        assert.deepEqual(payload.curriculumFrameworks, estado.curriculumFrameworks);
        assert.equal(payload.settings.curriculumSubView, 'criteria');
        assert.equal(payload.settings.curriculumSelectedGroupKey, '1º eso a');
    }
    const mapa = BackupUtils.construirMapaPersistencia(estado, { todayKey: '2026-12-21' });
    assert.deepEqual(JSON.parse(mapa['edupaje_curriculum_library']), estado.curriculumLibrary);
    assert.deepEqual(JSON.parse(mapa['edupaje_curriculum_assignments']), estado.curriculumAssignments);
    assert.deepEqual(JSON.parse(mapa['edupaje_curriculum_progress']), estado.curriculumProgress);
    assert.deepEqual(JSON.parse(mapa['edupaje_curriculum_frameworks']), estado.curriculumFrameworks);
    assert.equal(JSON.parse(mapa['aulahub_settings']).curriculumSubView, 'criteria');
});

test('construye payload de exportación con formato esperado', () => {
    const estado = copiaValida();
    const payload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(payload.app, 'EduPaje');
    assert.equal(payload.version, '2.1');
    assert.equal(payload.exportedAt, '2026-12-21T10:00:00.000Z');
    assert.deepEqual(payload.schedule, estado.schedule);
    assert.deepEqual(payload.settings, estado.settings);
    assert.deepEqual(payload.gradeValues, estado.gradeValues);
});

test('construye payload de Drive con ajustes no sensibles de sync (sin googleClientId)', () => {
    const estado = copiaValida();
    estado.settings = {
        ...estado.settings,
        googleClientId: 'cliente-local.apps.googleusercontent.com',
        notificationsEnabled: false,
        groupsSubView: 'grades'
    };
    const payload = BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(payload.version, '2.1');
    assert.equal(payload.syncedAt, '2026-12-21T10:00:00.000Z');
    assert.deepEqual(payload.settings, {
        plumierUrl: 'https://x',
        redarUrl: 'https://y',
        theme: 'dark',
        sidebarCollapsed: false,
        groupsSubView: 'grades',
        notificationsEnabled: false
    });
    assert.equal(Object.prototype.hasOwnProperty.call(payload.settings, 'googleClientId'), false);
    assert.equal(payload.exportedAt, undefined);
});

test('la exportación JSON excluye googleClientId pero conserva preferencias no sensibles', () => {
    const estado = copiaValida();
    estado.settings = {
        ...estado.settings,
        googleClientId: 'cliente-local.apps.googleusercontent.com',
        notificationsEnabled: true,
        groupsSubView: 'diary'
    };
    const payload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(Object.prototype.hasOwnProperty.call(payload.settings, 'googleClientId'), false);
    assert.equal(payload.settings.notificationsEnabled, true);
    assert.equal(payload.settings.groupsSubView, 'diary');
    assert.equal(payload.settings.sidebarCollapsed, false);
    assert.equal(payload.settings.theme, 'dark');
});

test('combinarSettingsRestaurados preserva googleClientId local e ignora el de la copia', () => {
    const porDefecto = { theme: 'light', plumierUrl: '', redarUrl: '', classroomUrl: '', sidebarCollapsed: false, googleClientId: '' };
    const locales = { ...porDefecto, googleClientId: 'local-id', theme: 'light' };
    const copia = { theme: 'dark', sidebarCollapsed: true, groupsSubView: 'grades', notificationsEnabled: false, googleClientId: 'copiado-no-debe-usarse' };
    const resultado = BackupUtils.combinarSettingsRestaurados(porDefecto, locales, copia);
    assert.equal(resultado.googleClientId, 'local-id');
    assert.equal(resultado.theme, 'dark');
    assert.equal(resultado.sidebarCollapsed, true);
    assert.equal(resultado.groupsSubView, 'grades');
    assert.equal(resultado.notificationsEnabled, false);
});

test('combinarSettingsRestaurados para Drive conserva ajustes locales no presentes en sync', () => {
    const porDefecto = { theme: 'light', plumierUrl: '', redarUrl: '', classroomUrl: '', sidebarCollapsed: false, googleClientId: '' };
    const locales = { ...porDefecto, googleClientId: 'local-id', notificationsEnabled: true, groupsSubView: 'list' };
    const copiaDrive = { theme: 'dark', plumierUrl: 'https://p', sidebarCollapsed: true };
    const resultado = BackupUtils.combinarSettingsRestaurados(porDefecto, locales, copiaDrive, { clavesPermitidas: BackupUtils.SETTINGS_CLAVES_DRIVE });
    assert.equal(resultado.googleClientId, 'local-id');
    assert.equal(resultado.theme, 'dark');
    assert.equal(resultado.plumierUrl, 'https://p');
    assert.equal(resultado.sidebarCollapsed, true);
    assert.equal(resultado.notificationsEnabled, true);
    assert.equal(resultado.groupsSubView, 'list');
});

test('normaliza secciones de calificaciones ausentes o inválidas', () => {
    assert.deepEqual(BackupUtils.normalizarSeccionesCalificaciones({}), { gradeConfigs: {}, gradeActivities: [], gradeValues: {} });
    const normalizado = BackupUtils.normalizarSeccionesCalificaciones({ gradeConfigs: [], gradeActivities: {}, gradeValues: null });
    assert.deepEqual(normalizado, { gradeConfigs: {}, gradeActivities: [], gradeValues: {} });
});

test('prepara copia antigua sin schemaVersion como versión 1 y la migra a la actual', () => {
    const copia = copiaValida();
    delete copia.schemaVersion;
    const preparada = BackupUtils.prepararCopiaParaValidar(copia);
    assert.equal(preparada.motivo, '');
    assert.equal(preparada.datos.schemaVersion, BackupUtils.SCHEMA_VERSION_ACTUAL);
    assert.equal(BackupUtils.validarCopiaSeguridad(preparada.datos), '');
});

test('acepta copia con schemaVersion actual', () => {
    const copia = copiaValida();
    const preparada = BackupUtils.prepararCopiaParaValidar(copia);
    assert.equal(preparada.motivo, '');
    assert.equal(preparada.datos.schemaVersion, BackupUtils.SCHEMA_VERSION_ACTUAL);
    assert.equal(BackupUtils.validarCopiaSeguridad(preparada.datos), '');
});

test('rechaza copia con schemaVersion futura o inválida', () => {
    const futura = copiaValida();
    futura.schemaVersion = BackupUtils.SCHEMA_VERSION_ACTUAL + 1;
    assert.match(BackupUtils.prepararCopiaParaValidar(futura).motivo, /versión de esquema futura/);
    assert.match(BackupUtils.validarCopiaSeguridad(futura), /versión de esquema futura/);

    const invalida = copiaValida();
    invalida.schemaVersion = '2';
    assert.equal(BackupUtils.prepararCopiaParaValidar(invalida).motivo, 'la versión de esquema de la copia no es válida');
    assert.equal(BackupUtils.validarCopiaSeguridad(invalida), 'la versión de esquema de la copia no es válida');
});

test('los payloads incluyen schemaVersion actual sin alterar version 2.1', () => {
    const estado = copiaValida();
    const exportPayload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    const drivePayload = BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(exportPayload.version, '2.1');
    assert.equal(exportPayload.schemaVersion, BackupUtils.SCHEMA_VERSION_ACTUAL);
    assert.equal(drivePayload.version, '2.1');
    assert.equal(drivePayload.schemaVersion, BackupUtils.SCHEMA_VERSION_ACTUAL);
});

test('acepta tareas pendientes opcionales y rechaza entradas inválidas', () => {
    const copia = copiaValida();
    copia.pendingTasks = [
        { id: 'pt-1', description: 'Preparar acta', dueDate: '2026-12-30', done: false, createdAt: '2026-12-21T10:00:00.000Z' },
        { id: 'pt-2', description: 'Enviar correo', dueDate: '', done: true }
    ];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    copia.pendingTasks = [{ id: 'pt-1', description: '   ', dueDate: '', done: false }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las tareas pendientes no son válidas');

    copia.pendingTasks = [{ id: 'pt-1', description: 'Tarea', dueDate: '30/12/2026', done: false }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las tareas pendientes no son válidas');

    copia.pendingTasks = {};
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las tareas pendientes no son válidas');
});

test('los payloads de exportación y Drive conservan las tareas pendientes y admiten copias antiguas', () => {
    const estado = copiaValida();
    assert.deepEqual(BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z').pendingTasks, []);
    assert.deepEqual(BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z').pendingTasks, []);

    estado.pendingTasks = [
        { id: 'pt-1', description: 'Preparar acta', dueDate: '2026-12-30', done: false, createdAt: '2026-12-21T10:00:00.000Z' }
    ];
    assert.deepEqual(BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z').pendingTasks, estado.pendingTasks);
    assert.deepEqual(BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z').pendingTasks, estado.pendingTasks);
});

test('acepta notas opcionales en eventos y rechaza notas que no sean texto', () => {
    const copia = copiaValida();
    copia.calendarEvents = [
        { date: '2026-12-25', type: 'holiday', title: 'Navidad' },
        { date: '2026-12-25', type: 'event', title: 'Claustro', notes: 'Aula 2A · traer documentación' }
    ];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    copia.calendarEvents[1].notes = { detalle: 'no válido' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'el calendario no es válido');
});

test('los payloads conservan las notas de los eventos', () => {
    const estado = copiaValida();
    estado.calendarEvents[0].notes = 'Sin clase por festivo';
    const exportPayload = BackupUtils.construirPayloadExportacion(estado, '2026-12-21T10:00:00.000Z');
    const drivePayload = BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(exportPayload.calendarEvents[0].notes, 'Sin clase por festivo');
    assert.equal(drivePayload.calendarEvents[0].notes, 'Sin clase por festivo');
});

function crearStorageSimulado(valoresIniciales = {}, opciones = {}) {
    const datos = { ...valoresIniciales };
    const escrituras = [];
    let fallarEscrituras = false;
    return {
        datos,
        escrituras,
        getItem(clave) {
            return Object.prototype.hasOwnProperty.call(datos, clave) ? datos[clave] : null;
        },
        setItem(clave, valor) {
            const texto = String(valor);
            const esRestauracion = Object.prototype.hasOwnProperty.call(valoresIniciales, clave) && valoresIniciales[clave] === texto;
            if (clave === opciones.claveFallo) fallarEscrituras = true;
            escrituras.push({ clave, valor: texto });
            if (fallarEscrituras && (!esRestauracion || opciones.fallarRollback)) {
                const error = new Error('Cuota excedida');
                error.name = 'QuotaExceededError';
                throw error;
            }
            datos[clave] = texto;
        },
        removeItem(clave) {
            delete datos[clave];
        }
    };
}

test('construye el mapa de persistencia con todas las claves y sin mutar el estado', () => {
    const estado = copiaValida();
    estado.overrides = { 'slot-Lun-0815': 'Aviso' };
    estado.overridesDate = '2026-12-21';
    estado.notifiedSessions = { 'slot-Lun-0815': true };
    estado.groupsSubView = 'grades';
    const snapshotAntes = JSON.stringify(estado);
    const mapa = BackupUtils.construirMapaPersistencia(estado, { todayKey: '2026-12-21', groupsSubView: estado.groupsSubView });
    assert.deepEqual(Object.keys(mapa).sort(), BackupUtils.CLAVES_STORAGE_PERSISTENCIA.slice().sort());
    assert.deepEqual(JSON.parse(mapa['edupaje_rosters']), estado.rosters);
    assert.deepEqual(JSON.parse(mapa['edupaje_pending_tasks']), []);
    assert.equal(mapa['aulahub_overrides_date'], '2026-12-21');
    assert.equal(JSON.parse(mapa['aulahub_settings']).groupsSubView, 'grades');
    assert.equal(mapa['aulahub_theme'], 'dark');
    assert.equal(JSON.stringify(estado), snapshotAntes);
});

test('clona valores JSON sin compartir referencias', () => {
    const original = { a: [{ b: 1 }] };
    const clon = BackupUtils.clonarJSONSeguro(original);
    assert.deepEqual(clon, original);
    assert.notEqual(clon, original);
    assert.notEqual(clon.a, original.a);
    assert.equal(BackupUtils.clonarJSONSeguro(undefined, 'defecto'), 'defecto');
});

test('persiste todas las claves correctamente y limpia el lock', () => {
    const estado = copiaValida();
    const mapa = BackupUtils.construirMapaPersistencia(estado, { todayKey: '2026-12-21' });
    const storage = crearStorageSimulado();
    const resultado = BackupUtils.persistirMapaStorageSeguro(storage, mapa);
    assert.equal(resultado.ok, true);
    assert.equal(resultado.fase, 'ok');
    assert.equal(resultado.rollback, 'no_necesario');
    assert.equal(storage.getItem(BackupUtils.CLAVE_LOCK_RESTAURACION), null);
    BackupUtils.CLAVES_STORAGE_PERSISTENCIA.forEach(clave => {
        assert.equal(storage.getItem(clave), mapa[clave]);
    });
});

test('aborta sin tocar claves de datos si falla la escritura del lock', () => {
    const estado = copiaValida();
    const mapa = BackupUtils.construirMapaPersistencia(estado, { todayKey: '2026-12-21' });
    const storage = crearStorageSimulado({ 'edupaje_rosters': '{"previo":true}' }, { claveFallo: BackupUtils.CLAVE_LOCK_RESTAURACION });
    const resultado = BackupUtils.persistirMapaStorageSeguro(storage, mapa);
    assert.equal(resultado.ok, false);
    assert.equal(resultado.fase, 'lock');
    assert.equal(storage.getItem('edupaje_rosters'), '{"previo":true}');
    assert.equal(storage.escrituras.length, 1);
});

test('revierte las claves previas si falla una escritura intermedia', () => {
    const estadoPrevio = copiaValida();
    const mapaPrevio = BackupUtils.construirMapaPersistencia(estadoPrevio, { todayKey: '2026-12-21' });
    const estadoNuevo = copiaValida();
    estadoNuevo.schedule[0].title = 'Otra materia';
    const mapaNuevo = BackupUtils.construirMapaPersistencia(estadoNuevo, { todayKey: '2026-12-22' });
    const storage = crearStorageSimulado(mapaPrevio, { claveFallo: 'edupaje_rosters' });
    const resultado = BackupUtils.persistirMapaStorageSeguro(storage, mapaNuevo);
    assert.equal(resultado.ok, false);
    assert.equal(resultado.fase, 'escritura');
    assert.equal(resultado.rollback, 'ok');
    assert.equal(resultado.error.name, 'QuotaExceededError');
    BackupUtils.CLAVES_STORAGE_PERSISTENCIA.forEach(clave => {
        assert.equal(storage.getItem(clave), mapaPrevio[clave]);
    });
    assert.equal(storage.getItem(BackupUtils.CLAVE_LOCK_RESTAURACION), null);
});

test('informa rollback fallido cuando también falla la restauración previa', () => {
    const estadoPrevio = copiaValida();
    const mapaPrevio = BackupUtils.construirMapaPersistencia(estadoPrevio, { todayKey: '2026-12-21' });
    const estadoNuevo = copiaValida();
    estadoNuevo.schedule[0].title = 'Otra materia';
    const mapaNuevo = BackupUtils.construirMapaPersistencia(estadoNuevo, { todayKey: '2026-12-22' });
    const storage = crearStorageSimulado(mapaPrevio, { claveFallo: 'edupaje_rosters', fallarRollback: true });
    const resultado = BackupUtils.persistirMapaStorageSeguro(storage, mapaNuevo);
    assert.equal(resultado.ok, false);
    assert.equal(resultado.fase, 'escritura');
    assert.equal(resultado.rollback, 'fallido');
    assert.deepEqual(resultado.snapshotPrevio['edupaje_rosters'], mapaPrevio['edupaje_rosters']);
});

function primerAlumno(copia) {
    return copia.rosters['1º eso a'].students[0];
}

test('rechaza estados de asistencia incoherentes y claves de fecha inválidas', () => {
    const copia = copiaValida();
    primerAlumno(copia).daily = { '2026-12-21': 'X' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    copia.rosters['1º eso a'].students[0].daily = { 'no-fecha': 'P' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    copia.rosters['1º eso a'].students[0].daily = { '2026-12-21': 'D' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');
});

test('rechaza valores no booleanos en deberes y material diario, pero acepta falsy legado', () => {
    ['homeworkDaily', 'materialsDaily'].forEach(campo => {
        const copia = copiaValida();
        primerAlumno(copia)[campo] = { '2026-12-21': 'Sí' };
        assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

        copia.rosters['1º eso a'].students[0][campo] = { '2026-12-21': true, '2026-12-22': false, '2026-12-23': null };
        assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

        copia.rosters['1º eso a'].students[0][campo] = { 'fecha-mala': true };
        assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');
    });
});

test('valida la forma de la bitácora y del historial de grupo del alumno', () => {
    const copia = copiaValida();
    const alumno = primerAlumno(copia);
    alumno.logs = [{ id: 'stulog-1', date: '2026-12-21', type: 'general', text: 'Anotación', effectiveDate: '2026-12-20' }];
    alumno.groupHistory = [{
        id: 'grphist-1',
        fromGroupKey: '1º eso a',
        fromGroupLabel: '1º ESO A',
        toGroupKey: '1º eso b',
        toGroupLabel: '1º ESO B',
        effectiveDate: '2026-12-21',
        recordedAt: '2026-12-21T10:00:00.000Z',
        type: 'transfer',
        undone: false
    }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    alumno.logs = [{ id: 'stulog-1', date: '2026-12-21', text: 42 }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    alumno.logs = [];
    alumno.groupHistory = [{ fromGroupKey: 'a', toGroupKey: 'b', effectiveDate: 'no-fecha' }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    alumno.groupHistory = [{ fromGroupKey: 'a', toGroupKey: 'b', effectiveDate: '2026-12-21', type: 'otro' }];
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');
});

test('valida campos conocidos del alumno y tolera campos desconocidos', () => {
    const copia = copiaValida();
    const alumno = primerAlumno(copia);
    alumno.nre = '1234567';
    alumno.expediente = 'EXP-1';
    alumno.birthDate = '2010-05-12';
    alumno.note = 'Observación';
    alumno.initialGroup = '1º ESO A';
    alumno.positives = 2;
    alumno.campoFuturo = { detalle: 'se ignora' };
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    alumno.birthDate = '12/05/2010';
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');

    alumno.birthDate = '';
    alumno.positives = '2';
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'los grupos y el alumnado no son válidos');
});

test('valida tipos conocidos de preferencias sin rechazar ajustes desconocidos', () => {
    const copia = copiaValida();
    copia.settings.notificacionFutura = 'valor';
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), '');

    copia.settings.theme = 123;
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las preferencias no son válidas');

    copia.settings.theme = 'dark';
    copia.settings.sidebarCollapsed = 'sí';
    assert.equal(BackupUtils.validarCopiaSeguridad(copia), 'las preferencias no son válidas');
});

test('acepta copia antigua sin schemaVersion con registros legados y campos extra', () => {
    const copia = copiaValida();
    delete copia.schemaVersion;
    delete copia.gradeConfigs;
    delete copia.gradeActivities;
    delete copia.gradeValues;
    const alumno = primerAlumno(copia);
    alumno.daily = { '2026-12-21': 'D', '2026-12-22': 'P' };
    alumno.homeworkDaily = { '2026-12-22': false };
    alumno.materialsDaily = {};
    alumno.logs = [{ id: 'stulog-legado', date: '2026-12-21', type: 'general', text: 'Nota antigua' }];
    alumno.groupHistory = [{ fromGroupKey: 'antiguo', toGroupKey: '1º eso a', effectiveDate: '2026-12-21' }];
    alumno.campoAntiguo = true;
    const preparada = BackupUtils.prepararCopiaParaValidar(copia);
    assert.equal(preparada.motivo, '');
    assert.equal(BackupUtils.validarCopiaSeguridad(preparada.datos), '');
});
