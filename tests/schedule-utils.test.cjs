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
