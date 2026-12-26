const test = require('node:test');
const assert = require('node:assert/strict');
const AppointmentUtils = require('../appointment-utils.js');

function citasDemo() {
    return [
        { id: 'apt-1', date: '2026-12-21', start: '11:20', end: '11:40', studentName: 'Alumno Demo B', done: false },
        { id: 'apt-2', date: '2026-12-21', start: '11:00', end: '11:20', studentName: 'Alumno Demo A', done: true },
        { id: 'apt-3', date: '2026-12-22', start: '10:00', end: '10:20', studentName: 'Alumno Demo C', done: false },
        { id: 'apt-4', date: '2026-11-10', start: '09:00', end: '09:20', studentName: 'Alumno Demo D', done: true }
    ];
}

function scheduleDemo() {
    return [
        { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas' },
        { id: 'slot-Lun-0910', day: 'Lun', start: '09:10', end: '10:05', type: 'guard', title: 'Guardia' },
        { id: 'slot-Lun-1100', day: 'Lun', start: '11:00', end: '12:00', type: 'free', title: 'Tutorías' }
    ];
}

test('getAppointmentsForDate filtra por fecha y ordena por hora sin mutar el original', () => {
    const citas = citasDemo();
    const resultado = AppointmentUtils.getAppointmentsForDate(citas, '2026-12-21');
    assert.deepEqual(resultado.map(a => a.id), ['apt-2', 'apt-1']);
    assert.deepEqual(citas.map(a => a.id), ['apt-1', 'apt-2', 'apt-3', 'apt-4']);
});

test('ordenarCitas ordena por fecha y luego por hora de inicio', () => {
    const ids = AppointmentUtils.ordenarCitas(citasDemo()).map(a => a.id);
    assert.deepEqual(ids, ['apt-4', 'apt-2', 'apt-1', 'apt-3']);
});

test('filtrarCitas aplica upcoming, month y all', () => {
    const todayIso = '2026-12-21';
    assert.deepEqual(
        AppointmentUtils.filtrarCitas(citasDemo(), 'upcoming', todayIso, '2026-12').map(a => a.id),
        ['apt-2', 'apt-1', 'apt-3']
    );
    assert.deepEqual(
        AppointmentUtils.filtrarCitas(citasDemo(), 'month', todayIso, '2026-12').map(a => a.id),
        ['apt-2', 'apt-1', 'apt-3']
    );
    assert.deepEqual(
        AppointmentUtils.filtrarCitas(citasDemo(), 'month', todayIso, '2026-11').map(a => a.id),
        ['apt-4']
    );
    assert.equal(AppointmentUtils.filtrarCitas(citasDemo(), 'all', todayIso, '2026-12').length, 4);
});

test('contarCitasPendientes incluye citas futuras y no realizadas', () => {
    assert.equal(AppointmentUtils.contarCitasPendientes(citasDemo(), '2026-12-21'), 3);
    assert.equal(AppointmentUtils.contarCitasPendientes([], '2026-12-21'), 0);
});

test('haySolapeIntervalos respeta límites abiertos', () => {
    assert.equal(AppointmentUtils.haySolapeIntervalos(600, 620, 610, 630), true);
    assert.equal(AppointmentUtils.haySolapeIntervalos(600, 620, 620, 640), false);
});

test('detectarSolapesCita avisa de clase, guardia y cita solapada, ignorando la cita en edición', () => {
    const avisos = AppointmentUtils.detectarSolapesCita(
        { date: '2026-12-21', start: '08:30', end: '09:30', editId: 'apt-otra' },
        citasDemo(),
        scheduleDemo()
    );
    assert.deepEqual(avisos, [
        'Coincide con clase: Matemáticas (08:15–09:10)',
        'Coincide con guardia: Guardia (09:10–10:05)'
    ]);

    const avisosConCita = AppointmentUtils.detectarSolapesCita(
        { date: '2026-12-21', start: '11:10', end: '11:30', editId: 'apt-1' },
        citasDemo(),
        scheduleDemo()
    );
    assert.deepEqual(avisosConCita, ['Solapa con otra cita: Alumno Demo A (11:00–11:20)']);
});

test('proponerHorarioEnFranja busca el primer hueco libre dentro de la sesión', () => {
    const session = { id: 'slot-Lun-1100', day: 'Lun', start: '11:00', end: '12:00', room: 'Sala 2' };
    assert.deepEqual(
        AppointmentUtils.proponerHorarioEnFranja(session, [], '2026-12-21'),
        { start: '11:00', end: '11:20', room: 'Sala 2' }
    );
    assert.deepEqual(
        AppointmentUtils.proponerHorarioEnFranja(session, citasDemo().filter(a => a.id === 'apt-2'), '2026-12-21'),
        { start: '11:20', end: '11:40', room: 'Sala 2' }
    );
    assert.deepEqual(
        AppointmentUtils.proponerHorarioEnFranja(session, citasDemo(), '2026-12-21'),
        { start: '11:40', end: '12:00', room: 'Sala 2' }
    );
    assert.deepEqual(
        AppointmentUtils.proponerHorarioEnFranja({ day: 'Mar', start: '10:00', end: '10:15' }, [], '2026-12-22'),
        { start: '10:00', end: '10:15', room: 'Sala de visitas' }
    );
});

test('doesAppointmentBelongToStudent reconoce por id, NRE o nombre', () => {
    const stu = { id: 'stu-1', nre: ' NRE-01 ', name: 'Alumno Demo' };
    assert.equal(AppointmentUtils.doesAppointmentBelongToStudent({ studentId: 'stu-1' }, stu), true);
    assert.equal(AppointmentUtils.doesAppointmentBelongToStudent({ studentNre: 'NRE-01' }, stu), true);
    assert.equal(AppointmentUtils.doesAppointmentBelongToStudent({ studentName: '  alumno demo ' }, stu), true);
    assert.equal(AppointmentUtils.doesAppointmentBelongToStudent({ studentName: 'Otro Alumno' }, stu), false);
    assert.equal(AppointmentUtils.doesAppointmentBelongToStudent(null, stu), false);
});

test('formatea fechas de citas y fechas ISO en formato DD/MM/AAAA', () => {
    assert.equal(AppointmentUtils.formatIsoDateDDMMYYYY('2026-12-21'), '21/12/2026');
    assert.equal(AppointmentUtils.formatIsoDateDDMMYYYY('2026-12-21T10:00:00Z'), '21/12/2026');
    assert.equal(AppointmentUtils.formatIsoDateDDMMYYYY(''), '');
    assert.match(AppointmentUtils.formatAppointmentFullDate('2026-12-21'), /2026/);
    assert.equal(AppointmentUtils.formatAppointmentFullDate(''), '');
});

test('construirCSVCitas exporta todas las citas ordenadas con cabecera y columnas esperadas', () => {
    const citas = [
        { id: 'b', date: '2026-12-21', start: '11:20', end: '11:40', studentName: 'Alumno Dos', group: '1º ESO B', studentNre: '200', attendee: 'Padre', room: 'Sala 2', topic: 'Seguimiento', notes: 'Traer informes', done: false },
        { id: 'a', date: '2026-12-21', start: '11:00', end: '11:20', studentName: 'Alumno Uno', group: '1º ESO A', studentNre: '100', attendee: 'Madre', room: 'Sala 1', topic: 'Deberes', notes: 'Ok', done: true }
    ];
    const csv = AppointmentUtils.construirCSVCitas(citas);
    const lineas = csv.split('\n');
    assert.equal(lineas[0], 'Fecha,Inicio,Fin,Alumno,Grupo,NRE,Asistente,Aula,Motivo,Notas,Realizada');
    assert.equal(lineas.length, 3);
    assert.equal(lineas[1], '"2026-12-21","11:00","11:20","Alumno Uno","1º ESO A","100","Madre","Sala 1","Deberes","Ok","Sí"');
    assert.equal(lineas[2], '"2026-12-21","11:20","11:40","Alumno Dos","1º ESO B","200","Padre","Sala 2","Seguimiento","Traer informes","No"');
});

test('construirCSVCitas escapa comillas/comas y normaliza saltos de línea', () => {
    const csv = AppointmentUtils.construirCSVCitas([
        { date: '2026-12-21', start: '09:00', end: '09:20', studentName: 'Apellido, Nombre', group: '2º ESO A', studentNre: '300', attendee: 'Tutor "legal"', room: 'Sala 3', topic: 'Tema, con coma', notes: 'Línea 1\nLínea 2', done: false }
    ]);
    const lineas = csv.split('\n');
    assert.equal(lineas.length, 2);
    assert.match(lineas[1], /"Apellido, Nombre"/);
    assert.match(lineas[1], /"Tutor ""legal"""/);
    assert.match(lineas[1], /"Tema, con coma"/);
    assert.match(lineas[1], /"Línea 1 Línea 2"/);
});

test('construirCSVCitas devuelve solo cabecera para lista vacía', () => {
    assert.equal(
        AppointmentUtils.construirCSVCitas([]),
        'Fecha,Inicio,Fin,Alumno,Grupo,NRE,Asistente,Aula,Motivo,Notas,Realizada'
    );
});
