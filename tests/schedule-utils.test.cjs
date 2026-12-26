const test = require('node:test');
const assert = require('node:assert/strict');
const ScheduleUtils = require('../schedule-utils.js');

test('convierte horas a minutos y viceversa', () => {
    assert.equal(ScheduleUtils.timeToMinutes('08:15'), 495);
    assert.equal(ScheduleUtils.timeToMinutes(''), 0);
    assert.equal(ScheduleUtils.minutesToTime(495), '08:15');
    assert.equal(ScheduleUtils.minutesToTime(60), '01:00');
});

test('normaliza días con acentos y abreviaturas', () => {
    assert.equal(ScheduleUtils.normalizeDay('LUNES'), 'Lun');
    assert.equal(ScheduleUtils.normalizeDay('Miércoles'), 'Mié');
    assert.equal(ScheduleUtils.normalizeDay('vie'), 'Vie');
    assert.equal(ScheduleUtils.normalizeDay('Sábado'), null);
    assert.equal(ScheduleUtils.normalizeDay(''), null);
});

test('normaliza tipos de franja', () => {
    assert.equal(ScheduleUtils.normalizeType('Guardia'), 'guard');
    assert.equal(ScheduleUtils.normalizeType('G'), 'guard');
    assert.equal(ScheduleUtils.normalizeType('Reunión de departamento'), 'meeting');
    assert.equal(ScheduleUtils.normalizeType('Tutoría'), 'meeting');
    assert.equal(ScheduleUtils.normalizeType('Recreo'), 'free');
    assert.equal(ScheduleUtils.normalizeType('Matemáticas'), 'class');
});

test('genera IDs deterministas y únicos para franjas', () => {
    assert.equal(ScheduleUtils.buildDeterministicSlotId('Lun', '08:15'), 'slot-Lun-0815');
    assert.equal(ScheduleUtils.buildDeterministicSlotId('Mar', '', 7), 'slot-Mar-7');
});

test('parsea CSV válido separado por comas', () => {
    const csv = [
        'Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula',
        'Lun,08:15,09:10,class,Matemáticas,1.º ESO A,Aula 1',
        'Mar,09:10,10:05,guard,Guardia,Guardia de aula,Pasillo 1'
    ].join('\n');
    const resultado = ScheduleUtils.parseHorarioCSV(csv);
    assert.deepEqual(resultado, [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: '1.º ESO A', room: 'Aula 1' },
        { id: 'slot-Mar-0910', day: 'Mar', start: '09:10', end: '10:05', type: 'guard', title: 'Guardia', group: 'Guardia de aula', room: 'Pasillo 1' }
    ]);
});

test('parsea CSV con punto y coma y evita IDs duplicados', () => {
    const csv = [
        'Dia;Inicio;Fin;Tipo;Materia;Grupo;Aula',
        'Lun;08:15;09:10;class;Matemáticas;1.º ESO A;Aula 1',
        'Lun;08:15;09:10;class;Lengua;1.º ESO A;Aula 2'
    ].join('\n');
    const resultado = ScheduleUtils.parseHorarioCSV(csv);
    assert.equal(resultado.length, 2);
    assert.equal(resultado[0].id, 'slot-Lun-0815');
    assert.equal(resultado[1].id, 'slot-Lun-0815-2');
});

test('ignora filas inválidas y rechaza CSV sin datos', () => {
    const csv = [
        'Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula',
        'Sáb,08:15,09:10,class,Actividad,Grupo,Aula',
        'Lun,,09:10,class,Sin inicio,Grupo,Aula',
        'Lun,08:15,09:10'
    ].join('\n');
    assert.deepEqual(ScheduleUtils.parseHorarioCSV(csv), []);
    assert.throws(() => ScheduleUtils.parseHorarioCSV('Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula'), /Archivo vacío/);
});

test('exporta CSV escapando comillas', () => {
    const csv = ScheduleUtils.construirCSVHorario([
        { day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas "A"', group: '1.º ESO A', room: 'Aula 1' }
    ]);
    assert.equal(csv, [
        'Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula',
        '"Lun","08:15","09:10","class","Matemáticas ""A""","1.º ESO A","Aula 1"'
    ].join('\n'));
});

test('parsea CSV con comas, comillas escapadas y saltos de línea dentro de campos (roundtrip)', () => {
    const original = [
        { day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas "A"', group: '1.º ESO A, B', room: 'Aula 1\nPlanta 2' }
    ];
    const csv = ScheduleUtils.construirCSVHorario(original);
    const resultado = ScheduleUtils.parseHorarioCSV(csv);
    assert.deepEqual(resultado, [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas "A"', group: '1.º ESO A, B', room: 'Aula 1\nPlanta 2' }
    ]);
});

test('parsea CSV con separador punto y coma y campos entrecomillados con coma', () => {
    const csv = [
        'Dia;Inicio;Fin;Tipo;Materia;Grupo;Aula',
        '"Lun";"08:15";"09:10";"class";"Lengua, comunicación";"1.º ESO A";"Aula 1"'
    ].join('\n');
    const resultado = ScheduleUtils.parseHorarioCSV(csv);
    assert.deepEqual(resultado, [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Lengua, comunicación', group: '1.º ESO A', room: 'Aula 1' }
    ]);
});

test('descarta franjas con horas inválidas o fin no posterior al inicio', () => {
    const csv = [
        'Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula',
        'Lun,10:00,09:00,class,Fin antes de inicio,1.º ESO A,Aula 1',
        'Mar,10:00,10:00,class,Fin igual a inicio,1.º ESO A,Aula 1',
        'Mié,25:00,10:00,class,Hora inválida,1.º ESO A,Aula 1',
        'Jue,9:05,10:00,class,Formato no estricto,1.º ESO A,Aula 1',
        'Vie,08:15,09:10,class,Válida,1.º ESO A,Aula 1'
    ].join('\n');
    const resultado = ScheduleUtils.parseHorarioCSV(csv);
    assert.deepEqual(resultado, [
        { id: 'slot-Vie-0815', day: 'Vie', start: '08:15', end: '09:10', type: 'class', title: 'Válida', group: '1.º ESO A', room: 'Aula 1' }
    ]);
});

test('calcula lunes y próximo día lectivo omitiendo fines de semana y festivos', () => {
    const miercoles = new Date(2026, 11, 23); // Miércoles 23 dic 2026
    assert.equal(ScheduleUtils.toDateKey(ScheduleUtils.getMondayOfDate(miercoles)), '2026-12-21');

    const calendarEvents = [{ date: '2026-12-24', type: 'holiday', title: 'Nochebuena' }];
    const hoyLectivo = ScheduleUtils.findNextSchoolDay(miercoles, calendarEvents);
    assert.equal(hoyLectivo.isoDate, '2026-12-23'); // El día de inicio ya es lectivo
    assert.equal(hoyLectivo.weekOffset, 0);

    const juevesFestivo = new Date(2026, 11, 24);
    const proximo = ScheduleUtils.findNextSchoolDay(juevesFestivo, calendarEvents);
    assert.equal(proximo.isoDate, '2026-12-25'); // Viernes (jueves es festivo)
    assert.equal(proximo.dayLabel, 'Vie');
    assert.equal(proximo.weekOffset, 0);

    const sabado = new Date(2026, 11, 26);
    const siguienteSemana = ScheduleUtils.findNextSchoolDay(sabado, calendarEvents);
    assert.equal(siguienteSemana.isoDate, '2026-12-28');
    assert.equal(siguienteSemana.dayLabel, 'Lun');
    assert.equal(siguienteSemana.weekOffset, 1);
});

test('cuenta días entre fechas ISO sin verse afectada por el horario de verano', () => {
    assert.equal(ScheduleUtils.contarDiasEntreFechas('2026-12-24', '2026-12-28'), 4);
    assert.equal(ScheduleUtils.contarDiasEntreFechas('2026-12-24', '2026-12-25'), 1);
    assert.equal(ScheduleUtils.contarDiasEntreFechas('2026-12-24', '2026-12-24'), 0);
    assert.equal(ScheduleUtils.contarDiasEntreFechas('2026-03-28', '2026-03-30'), 2);
    assert.equal(ScheduleUtils.contarDiasEntreFechas('2026-10-24', '2026-10-26'), 2);
});

test('reconciliarHorarioImportado conserva IDs y datos vinculados cuando la franja coincide', () => {
    const anterior = [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: '1º ESO A', room: 'Aula 1' }
    ];
    const importado = [
        { id: 'nuevo-1', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: '1º ESO A', room: 'Aula 9' }
    ];
    const resultado = ScheduleUtils.reconciliarHorarioImportado(anterior, importado, {
        tasks: { 'slot-Lun-0815': [{ id: 't1', scope: 'slot', text: 'x', done: false, targetDate: null }] },
        sessionLogs: { 'log_slot::slot-Lun-0815': [{ id: 'l1' }] },
        overrides: { 'slot-Lun-0815': 'Aviso' }
    });
    assert.equal(resultado.schedule[0].id, 'slot-Lun-0815');
    assert.equal(resultado.schedule[0].room, 'Aula 9');
    assert.equal(resultado.conservadas, 1);
    assert.deepEqual(resultado.huerfanos, []);
});

test('reconciliarHorarioImportado no conserva ID cuando cambia un campo clave', () => {
    const anterior = [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: '1º ESO A', room: 'Aula 1' }
    ];
    const importado = [
        { id: 'nuevo-1', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Lengua', group: '1º ESO A', room: 'Aula 1' }
    ];
    const resultado = ScheduleUtils.reconciliarHorarioImportado(anterior, importado, { tasks: {}, sessionLogs: {}, overrides: {} });
    assert.equal(resultado.schedule[0].id, 'nuevo-1');
    assert.equal(resultado.conservadas, 0);
});

test('reconciliarHorarioImportado detecta huérfanos con datos y no marca los sin datos', () => {
    const anterior = [
        { id: 'slot-a', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '1' },
        { id: 'slot-b', day: 'Mar', start: '08:15', end: '09:10', type: 'class', title: 'Len', group: 'A', room: '1' }
    ];
    const importado = [];
    const resultado = ScheduleUtils.reconciliarHorarioImportado(anterior, importado, {
        tasks: { 'slot-a': [{ id: 't1', scope: 'slot', text: 'x', done: false, targetDate: null }] },
        sessionLogs: { 'log_slot::slot-b': [] },
        overrides: {}
    });
    assert.equal(resultado.conservadas, 0);
    assert.equal(resultado.huerfanos.length, 1);
    assert.equal(resultado.huerfanos[0].id, 'slot-a');
    assert.equal(resultado.huerfanos[0].tieneDatos, true);
});

test('reconciliarHorarioImportado no trata como huérfano un bucket solo con tareas de grupo heredadas', () => {
    const anterior = [
        { id: 'slot-a', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '1' }
    ];
    const resultado = ScheduleUtils.reconciliarHorarioImportado(anterior, [], {
        tasks: { 'slot-a': [{ id: 't1', scope: 'group', text: 'x', done: false, targetDate: null }] },
        sessionLogs: {},
        overrides: {}
    });
    assert.deepEqual(resultado.huerfanos, []);
});

test('reconciliarHorarioImportado asigna coincidencias una sola vez ante duplicados', () => {
    const anterior = [
        { id: 'old-1', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '1' },
        { id: 'old-2', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '2' }
    ];
    const importado = [
        { id: 'new-1', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '1' },
        { id: 'new-2', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Mat', group: 'A', room: '2' }
    ];
    const resultado = ScheduleUtils.reconciliarHorarioImportado(anterior, importado, { tasks: {}, sessionLogs: {}, overrides: {} });
    assert.deepEqual(resultado.schedule.map(s => s.id), ['old-1', 'old-2']);
    assert.equal(resultado.conservadas, 2);
});
