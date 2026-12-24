const test = require('node:test');
const assert = require('node:assert/strict');
const StudentUtils = require('../student-utils.js');

function alumnoDemo(overrides = {}) {
    return {
        id: 'stu-1',
        name: 'García, Ana',
        nre: 'NRE-001',
        expediente: 'EXP-001',
        birthDate: '2012-03-05',
        positives: 1,
        absences: 0,
        delays: 0,
        homeworkFails: 0,
        materialFails: 0,
        note: '',
        daily: {},
        homeworkDaily: {},
        materialsDaily: {},
        ...overrides
    };
}

test('formatea fecha de Plumier y construye la URL con sesión', () => {
    assert.equal(StudentUtils.formatearFechaPlumier('2026-12-21'), '21/12/2026');
    assert.equal(StudentUtils.formatearFechaPlumier(''), '');
    assert.equal(
        StudentUtils.construirUrlPlumier('2026-12-21', 3, 'https://portal.demo/skips.ctrl'),
        'https://portal.demo/skips.ctrl?FechaSeleccionada=21%2F12%2F2026&sesionesSel=3'
    );
    assert.equal(
        StudentUtils.construirUrlPlumier('2026-12-21', 2, 'https://portal.demo/skips.ctrl?a=1'),
        'https://portal.demo/skips.ctrl?a=1&FechaSeleccionada=21%2F12%2F2026&sesionesSel=2'
    );
});

test('normaliza fechas de nacimiento de Plumier y calcula la edad', () => {
    assert.equal(StudentUtils.normalizePlumierBirthDate('05/03/2012'), '2012-03-05');
    assert.equal(StudentUtils.normalizePlumierBirthDate('5-3-2012'), '2012-03-05');
    assert.equal(StudentUtils.normalizePlumierBirthDate('2012-03-05'), '2012-03-05');
    assert.equal(StudentUtils.normalizePlumierBirthDate('fecha desconocida'), '');
    assert.equal(StudentUtils.formatBirthDateDisplay('2012-03-05'), '05/03/2012');
    const hoy = new Date(2026, 11, 22);
    assert.equal(StudentUtils.calculateAgeFromIso('2012-03-05', hoy), 14);
    assert.equal(StudentUtils.calculateAgeFromIso('2012-12-25', hoy), 13);
    assert.equal(StudentUtils.calculateAgeFromIso('', hoy), null);
});

test('extrae apellidos y nombre para ordenar alumnado', () => {
    assert.deepEqual(StudentUtils.extractStudentSortKey('García, Ana'), { surnames: 'García', given: 'Ana' });
    assert.deepEqual(StudentUtils.extractStudentSortKey('Ana María López Ruiz'), { surnames: 'López Ruiz', given: 'Ana María' });
    assert.deepEqual(StudentUtils.extractStudentSortKey('Sofía'), { surnames: 'Sofía', given: '' });
    assert.deepEqual(StudentUtils.extractStudentSortKey(''), { surnames: '', given: '' });
});

test('ordena por apellidos sin mutar la lista original', () => {
    const lista = [
        { name: 'López Ruiz, Ana' },
        { name: 'García, Bruno' },
        { name: 'García, Ana' }
    ];
    const ordenada = StudentUtils.getSortedStudentsCopy(lista);
    assert.deepEqual(ordenada.map(s => s.name), ['García, Ana', 'García, Bruno', 'López Ruiz, Ana']);
    assert.deepEqual(lista.map(s => s.name), ['López Ruiz, Ana', 'García, Bruno', 'García, Ana']);
    assert.deepEqual(StudentUtils.getSortedStudentsCopy(null), []);
});

test('obtiene iniciales del alumnado', () => {
    assert.equal(StudentUtils.getStudentInitials('García, Ana'), 'GA');
    assert.equal(StudentUtils.getStudentInitials('Ana María López'), 'AM');
    assert.equal(StudentUtils.getStudentInitials(''), '--');
});

test('lee asistencia y marcas heredadas de día anterior', () => {
    const stu = alumnoDemo({
        daily: { '2026-12-21': 'F', '2026-12-22': 'D' },
        homeworkDaily: { '2026-12-21': true },
        materialsDaily: { '2026-12-21': true }
    });
    assert.equal(StudentUtils.getStudentAttendanceStatus(stu, '2026-12-21'), 'F');
    assert.equal(StudentUtils.getStudentAttendanceStatus(stu, '2026-12-22'), 'P');
    assert.equal(StudentUtils.getStudentAttendanceStatus(stu, '2026-12-23'), 'P');
    assert.equal(StudentUtils.getStudentHomeworkFlag(stu, '2026-12-22'), true);
    assert.equal(StudentUtils.getStudentMaterialFlag(stu, '2026-12-22'), false);
    assert.equal(StudentUtils.getStudentMaterialFlag(stu, '2026-12-21'), true);
});

test('construye CSV del grupo ordenado y escapando comillas', () => {
    const roster = {
        label: '1.º ESO A',
        students: [
            alumnoDemo({ name: 'López, "María"', nre: 'NRE-002', daily: { '2026-12-21': 'F' }, homeworkDaily: {}, materialsDaily: {} }),
            alumnoDemo({ name: 'García, Ana', daily: { '2026-12-21': 'D' }, homeworkDaily: {}, materialsDaily: {} })
        ]
    };
    const csv = StudentUtils.construirCSVAlumnos(roster, '2026-12-21').split('\n');
    assert.equal(csv.length, 3);
    assert.match(csv[0], /^Numero,NRE,Alumno,Asistencia_Fecha/);
    assert.match(csv[1], /"1","NRE-001","García, Ana","P","D","OK"/);
    assert.match(csv[2], /"2","NRE-002","López, ""María""","F"/);
});

test('construye CSV sin columnas del control diario cuando se solicita solo listado', () => {
    const roster = {
        label: '1.º ESO A',
        students: [alumnoDemo({ name: 'García, Ana', daily: { '2026-12-21': 'F' }, homeworkDaily: {}, materialsDaily: {} })]
    };
    const csv = StudentUtils.construirCSVAlumnos(roster, '2026-12-21', false).split('\n');
    assert.match(csv[1], /"1","NRE-001","García, Ana","","","","1","0","0","0","0",""/);
});

test('construye CSV de historial con la unión ordenada de fechas y sin filas vacías', () => {
    const roster = {
        label: '1.º ESO A',
        students: [
            alumnoDemo({
                id: 'stu-2',
                name: 'López, "María"',
                nre: 'NRE-002',
                note: 'Nota "importante"',
                daily: { '2026-12-21': 'R' },
                homeworkDaily: { '2026-12-21': false },
                materialsDaily: {}
            }),
            alumnoDemo({
                id: 'stu-1',
                name: 'García, Ana',
                daily: { '2026-12-22': 'F', '2026-12-21': 'D' },
                homeworkDaily: { '2026-12-21': true, '2026-12-23': true },
                materialsDaily: { '2026-12-22': true }
            })
        ]
    };
    const csv = StudentUtils.construirCSVHistorialAlumnos(roster).split('\n');
    assert.equal(csv[0], 'Numero,NRE,Alumno,Fecha,Asistencia,Deberes,Material,Observaciones');
    assert.equal(csv.length, 5);
    assert.equal(csv[1], '"1","NRE-001","García, Ana","2026-12-21","P","D","OK",""');
    assert.equal(csv[2], '"1","NRE-001","García, Ana","2026-12-22","F","OK","M",""');
    assert.equal(csv[3], '"1","NRE-001","García, Ana","2026-12-23","P","D","OK",""');
    assert.equal(csv[4], '"2","NRE-002","López, ""María""","2026-12-21","R","OK","OK","Nota ""importante"""');
});

test('el CSV de historial devuelve solo la cabecera si no hay alumnos ni registros', () => {
    const cabecera = 'Numero,NRE,Alumno,Fecha,Asistencia,Deberes,Material,Observaciones';
    assert.equal(StudentUtils.construirCSVHistorialAlumnos({ label: 'Vacío', students: [] }), cabecera);
    assert.equal(StudentUtils.construirCSVHistorialAlumnos(null), cabecera);
    assert.equal(StudentUtils.construirCSVHistorialAlumnos({
        label: 'Sin registros',
        students: [alumnoDemo({ daily: {}, homeworkDaily: {}, materialsDaily: {} })]
    }), cabecera);
});

test('parsea CSV de Plumier con cabeceras acentuadas', () => {
    const csv = [
        'NRE,Expediente,Apellido 1,Apellido 2,Nombre,Grupo,Fecha de Nacimiento',
        'NRE-001,EXP-001,García,Ruiz,Ana,1.º ESO A,05/03/2012',
        'NRE-002,EXP-002,López,,Bruno,,"2011-11-20"'
    ].join('\n');
    assert.deepEqual(StudentUtils.parseCSVPlumierAlumnado(csv), [
        { fullName: 'García Ruiz, Ana', nre: 'NRE-001', expediente: 'EXP-001', birthDate: '2012-03-05', groupLabelRaw: '1.º ESO A' },
        { fullName: 'López, Bruno', nre: 'NRE-002', expediente: 'EXP-002', birthDate: '2011-11-20', groupLabelRaw: '' }
    ]);
});

test('parsea CSV de Plumier con punto y coma, ignora filas vacías y rechaza cabeceras inválidas', () => {
    const csv = [
        'NRE;Apellido1;Nombre;Grupo',
        'NRE-003;Pérez;Carlos;2.º ESO B',
        ';;;',
        ''
    ].join('\n');
    assert.deepEqual(StudentUtils.parseCSVPlumierAlumnado(csv), [
        { fullName: 'Pérez, Carlos', nre: 'NRE-003', expediente: '', birthDate: '', groupLabelRaw: '2.º ESO B' }
    ]);
    assert.throws(
        () => StudentUtils.parseCSVPlumierAlumnado('NRE,Apellido1\nNRE-003,Pérez'),
        /Encabezados de Plumier no reconocidos/
    );
    assert.throws(() => StudentUtils.parseCSVPlumierAlumnado(''), /Archivo CSV vacío/);
});

test('migra un alumno antiguo y es idempotente', () => {
    const stu = {
        name: 'Demo, Alumno',
        daily: { '2026-12-21': 'D', '2026-12-22': 'F', '2026-12-23': 'R', '2026-12-24': 'X' },
        homeworkDaily: { '2026-12-21': true, '2026-12-22': false },
        materialsDaily: { '2026-12-21': 1 },
        groupHistory: 'invalido'
    };
    const migrado = StudentUtils.migrateStudentRecord(stu);
    assert.equal(migrado, stu);
    assert.equal(stu.daily['2026-12-21'], 'P');
    assert.equal(stu.daily['2026-12-24'], 'P');
    assert.deepEqual(stu.homeworkDaily, { '2026-12-21': true });
    assert.deepEqual(stu.materialsDaily, { '2026-12-21': true });
    assert.equal(stu.absences, 1);
    assert.equal(stu.delays, 1);
    assert.equal(stu.homeworkFails, 1);
    assert.equal(stu.materialFails, 1);
    assert.equal(stu.positives, 0);
    assert.deepEqual(stu.groupHistory, []);

    const copia = JSON.stringify(stu);
    StudentUtils.migrateStudentRecord(stu);
    assert.equal(JSON.stringify(stu), copia);
});

test('migra todos los grupos de alumnado', () => {
    const rosters = {
        '1.º eso a': { students: [alumnoDemo({ daily: { '2026-12-21': 'D' }, homeworkDaily: {}, materialsDaily: {} })] },
        '2.º eso b': { students: [alumnoDemo({ daily: {}, homeworkDaily: {}, materialsDaily: {} })] }
    };
    StudentUtils.migrateAllRostersData(rosters);
    assert.equal(rosters['1.º eso a'].students[0].daily['2026-12-21'], 'P');
    assert.equal(rosters['1.º eso a'].students[0].absences, 0);
    assert.equal(rosters['2.º eso b'].students[0].homeworkFails, 0);
});

test('detecta duplicados por NRE, id, expediente, nombre+nacimiento y homónimo sin datos', () => {
    const destino = {
        students: [alumnoDemo({ id: 'stu-1', name: 'García, Ana', nre: 'NRE-001', expediente: 'EXP-001', birthDate: '2012-03-05' })]
    };
    assert.match(StudentUtils.findDuplicateStudentInRoster(destino, { nre: 'nre-001' }).reason, /mismo NRE/);
    assert.match(StudentUtils.findDuplicateStudentInRoster(destino, { id: 'stu-1' }).reason, /ya se encuentra registrado/);
    assert.match(StudentUtils.findDuplicateStudentInRoster(destino, { expediente: 'exp-001' }).reason, /expediente/);
    assert.match(StudentUtils.findDuplicateStudentInRoster(destino, { name: 'garcía, ana', birthDate: '2012-03-05' }).reason, /mismo nombre y fecha/);
    assert.equal(StudentUtils.findDuplicateStudentInRoster(destino, { name: 'García, Ana', birthDate: '2013-01-01' }), null);
    assert.match(StudentUtils.findDuplicateStudentInRoster({ students: [{ name: 'Pérez, Luis' }] }, { name: 'Pérez, Luis' }).reason, /Posible duplicado/);
});
