const test = require('node:test');
const assert = require('node:assert/strict');
const BackupUtils = require('../backup-utils.js');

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

test('describe una copia válida con conteos', () => {
    assert.equal(BackupUtils.describirCopiaSeguridad(copiaValida()), '1 franjas, 1 grupos, 1 citas, 1 eventos');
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

test('construye payload de Drive con solo ajustes de sync', () => {
    const estado = copiaValida();
    const payload = BackupUtils.construirPayloadSincronizacionDrive(estado, '2026-12-21T10:00:00.000Z');
    assert.equal(payload.version, '2.1');
    assert.equal(payload.syncedAt, '2026-12-21T10:00:00.000Z');
    assert.deepEqual(payload.settings, {
        plumierUrl: 'https://x',
        redarUrl: 'https://y',
        classroomUrl: undefined,
        theme: 'dark'
    });
    assert.equal(payload.exportedAt, undefined);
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
