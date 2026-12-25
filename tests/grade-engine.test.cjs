const test = require('node:test');
const assert = require('node:assert/strict');
const GradeEngine = require('../grade-engine.js');

function configurar(overrides) {
    return GradeEngine.normalizarConfig(Object.assign(GradeEngine.crearConfigPorDefecto(), overrides));
}

function actividad(periodId, kind, id, extra) {
    return Object.assign({ id, periodId, kind, date: '2026-12-10', weight: 1 }, extra || {});
}

function calcular(config, activities, valoresAlumno) {
    return GradeEngine.calcularResultados({
        config,
        activities,
        values: { 'alu-demo': valoresAlumno },
        studentId: 'alu-demo'
    });
}

function nota(resultado, config) {
    return GradeEngine.redondear(resultado, config);
}

test('1. Calcula la media de varios exámenes', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'ex-1'),
        actividad('E1', 'exam', 'ex-2')
    ], { 'ex-1': { value: 6 }, 'ex-2': { value: 8 } });
    assert.equal(nota(resultado.E1.original, config), 7);
});

test('2. Calcula la media de varias tareas numéricas con pesos', () => {
    const config = configurar({
        taskMode: 'numeric',
        weights: { exams: 0, tasks: 1, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const resultado = calcular(config, [
        actividad('E1', 'task', 'ta-1', { weight: 1 }),
        actividad('E1', 'task', 'ta-2', { weight: 3 })
    ], { 'ta-1': { value: 6 }, 'ta-2': { value: 8 } });
    assert.equal(nota(resultado.E1.original, config), 7.5);
});

test('3. Pondera exámenes y tareas según la configuración', () => {
    const config = configurar({ weights: { exams: 0.7, tasks: 0.3, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'ex-1'),
        actividad('E1', 'task', 'ta-1', { taskMode: 'numeric' })
    ], { 'ex-1': { value: 7 }, 'ta-1': { value: 9 } });
    assert.equal(nota(resultado.E1.original, config), 7.6);
});

test('4. Aplica ponderaciones distintas según el grupo', () => {
    const grupoA = configurar({ weights: { exams: 0.7, tasks: 0.3, periods: { E1: 1, E2: 1, E3: 1 } } });
    const grupoB = configurar({ weights: { exams: 0.2, tasks: 0.8, periods: { E1: 1, E2: 1, E3: 1 } } });
    const activities = [
        actividad('E1', 'exam', 'ex-1'),
        actividad('E1', 'task', 'ta-1', { taskMode: 'numeric' })
    ];
    const valores = { 'ex-1': { value: 7 }, 'ta-1': { value: 9 } };
    assert.equal(nota(calcular(grupoA, activities, valores).E1.original, grupoA), 7.6);
    assert.equal(nota(calcular(grupoB, activities, valores).E1.original, grupoB), 8.6);
});

test('5. Calcula tareas numéricas sin peso individual', () => {
    const config = configurar({
        taskMode: 'numeric',
        weights: { exams: 0, tasks: 1, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const resultado = calcular(config, [
        actividad('E1', 'task', 'ta-1'),
        actividad('E1', 'task', 'ta-2')
    ], { 'ta-1': { value: 5 }, 'ta-2': { value: 10 } });
    assert.equal(nota(resultado.E1.original, config), 7.5);
});

test('6. Calcula tareas binarias hechas y no hechas', () => {
    const config = configurar({
        taskMode: 'binary',
        taskForgiveness: { E1: 0, E2: 0, E3: 0 },
        weights: { exams: 0, tasks: 1, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const resultado = calcular(config, [
        actividad('E1', 'task', 't1'), actividad('E1', 'task', 't2'),
        actividad('E1', 'task', 't3'), actividad('E1', 'task', 't4'),
        actividad('E1', 'task', 't5')
    ], {
        t1: { state: 'done' }, t2: { state: 'done' }, t3: { state: 'done' },
        t4: { state: 'done' }, t5: { state: 'notDone' }
    });
    assert.equal(nota(resultado.E1.original, config), 8);
});

test('7. Aplica el margen de tareas no realizadas', () => {
    const config = configurar({
        taskMode: 'binary',
        taskForgiveness: { E1: 2, E2: 2, E3: 2 },
        weights: { exams: 0, tasks: 1, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const actividades = Array.from({ length: 10 }, (_, i) => actividad('E1', 'task', `t${i + 1}`));
    const valores = {};
    for (let i = 0; i < 10; i++) valores[`t${i + 1}`] = { state: i < 3 ? 'notDone' : 'done' };
    const resultado = calcular(config, actividades, valores);
    assert.equal(resultado.E1.tareas.penalizables, 1);
    assert.equal(nota(resultado.E1.original, config), 9);
});

test('8. Las tareas pendientes no cuentan como cero', () => {
    const config = configurar({
        taskMode: 'binary',
        taskForgiveness: { E1: 2, E2: 2, E3: 2 },
        weights: { exams: 0, tasks: 1, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const actividades = Array.from({ length: 10 }, (_, i) => actividad('E1', 'task', `t${i + 1}`));
    const valores = {};
    for (let i = 0; i < 10; i++) valores[`t${i + 1}`] = { state: i === 0 ? 'notDone' : (i < 3 ? 'pending' : 'done') };
    const resultado = calcular(config, actividades, valores);
    assert.equal(resultado.E1.tareas.consideradas, 8);
    assert.equal(nota(resultado.E1.original, config), 10);
});

test('9. Calcula una evaluación sin exámenes', () => {
    const config = configurar({
        taskMode: 'binary',
        taskForgiveness: { E1: 0, E2: 0, E3: 0 },
        weights: { exams: 0.7, tasks: 0.3, periods: { E1: 1, E2: 1, E3: 1 } }
    });
    const resultado = calcular(config, [
        actividad('E1', 'task', 't1'), actividad('E1', 'task', 't2')
    ], { t1: { state: 'done' }, t2: { state: 'notDone' } });
    assert.equal(nota(resultado.E1.original, config), 5);
    assert.equal(resultado.E1.estadoOriginal, 'incompleta');
});

test('10. Calcula una evaluación sin tareas', () => {
    const config = configurar({ weights: { exams: 0.7, tasks: 0.3, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [actividad('E1', 'exam', 'ex-1')], { 'ex-1': { value: 9 } });
    assert.equal(nota(resultado.E1.original, config), 9);
    assert.equal(resultado.E1.estadoOriginal, 'incompleta');
});

test('11. La recuperación mejora una nota suspensa', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'ex-1'), actividad('R1', 'exam', 'rec-1')
    ], { 'ex-1': { value: 3 }, 'rec-1': { value: 7 } });
    assert.equal(nota(resultado.E1.definitiva, config), 7);
});

test('12. La recuperación mejora una nota aprobada', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'ex-1'), actividad('R1', 'exam', 'rec-1')
    ], { 'ex-1': { value: 8 }, 'rec-1': { value: 9 } });
    assert.equal(nota(resultado.E1.definitiva, config), 9);
});

test('13. La recuperación que no mejora no empeora la nota', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'ex-1'), actividad('R1', 'exam', 'rec-1')
    ], { 'ex-1': { value: 9 }, 'rec-1': { value: 7 } });
    assert.equal(nota(resultado.E1.definitiva, config), 9);
    assert.equal(resultado.E1.recuperacionAplicada, false);
});

test('14. Sin recuperación se conserva la nota original', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [actividad('E1', 'exam', 'ex-1')], { 'ex-1': { value: 6 } });
    assert.equal(nota(resultado.E1.definitiva, config), 6);
    assert.equal(resultado.E1.recuperacion.valor, null);
});

test('15. Calcula la nota final con ponderaciones diferentes', () => {
    const config = configurar({
        weights: { exams: 1, tasks: 0, periods: { E1: 0.2, E2: 0.3, E3: 0.5 } }
    });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'e1'), actividad('E2', 'exam', 'e2'), actividad('E3', 'exam', 'e3')
    ], { e1: { value: 8 }, e2: { value: 6 }, e3: { value: 9 } });
    assert.equal(nota(resultado.FCalculada, config), 7.9);
});

test('16. La recuperación final mejora la nota global', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'e1'), actividad('E2', 'exam', 'e2'),
        actividad('E3', 'exam', 'e3'), actividad('RF', 'exam', 'rf')
    ], { e1: { value: 5 }, e2: { value: 6 }, e3: { value: 7 }, rf: { value: 8 } });
    assert.equal(nota(resultado.FCalculada, config), 6);
    assert.equal(nota(resultado.FDefinitiva, config), 8);
});

test('17. La recuperación final que no mejora se descarta', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'e1'), actividad('E2', 'exam', 'e2'),
        actividad('E3', 'exam', 'e3'), actividad('RF', 'exam', 'rf')
    ], { e1: { value: 5 }, e2: { value: 6 }, e3: { value: 7 }, rf: { value: 4 } });
    assert.equal(nota(resultado.FDefinitiva, config), 6);
    assert.equal(resultado.recuperacionFinalAplicada, false);
});

test('18. RF no modifica las calificaciones definitivas de E1, E2 ni E3', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const base = [
        actividad('E1', 'exam', 'e1'), actividad('E2', 'exam', 'e2'), actividad('E3', 'exam', 'e3')
    ];
    const valores = { e1: { value: 5 }, e2: { value: 6 }, e3: { value: 7 } };
    const sinRecuperacion = calcular(config, base, valores);
    const conRecuperacion = calcular(config, base.concat([actividad('RF', 'exam', 'rf')]), Object.assign({}, valores, { rf: { value: 10 } }));
    ['E1', 'E2', 'E3'].forEach(id => {
        assert.equal(conRecuperacion[id].definitiva, sinRecuperacion[id].definitiva);
    });
    assert.equal(nota(conRecuperacion.FDefinitiva, config), 10);
});

test('19. Cambiar ponderaciones actualiza los resultados sin tocar las notas', () => {
    const inicial = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const activities = [
        actividad('E1', 'exam', 'e1'), actividad('E1', 'task', 't1', { taskMode: 'numeric' })
    ];
    const valores = { e1: { value: 10 }, t1: { value: 0 } };
    assert.equal(nota(calcular(inicial, activities, valores).E1.original, inicial), 10);
    const cambiada = configurar({ weights: { exams: 0.5, tasks: 0.5, periods: { E1: 1, E2: 1, E3: 1 } } });
    assert.equal(nota(calcular(cambiada, activities, valores).E1.original, cambiada), 5);
});

test('20. Gestiona evaluaciones incompletas y distingue cero de sin nota', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const resultado = calcular(config, [
        actividad('E1', 'exam', 'e1'), actividad('E2', 'exam', 'e2'), actividad('E3', 'exam', 'e3')
    ], { e1: { value: 0 }, e2: {}, e3: { value: 6 }, e3b: { value: 9 } });
    assert.equal(nota(resultado.E1.definitiva, config), 0);
    assert.equal(resultado.E2.definitiva, null);
    assert.equal(resultado.FCalculada, null);
    assert.equal(resultado.estadoGeneral, 'incompleta');
});


test('CSV de calificaciones: columnas resumen rellenas, BOM y separador ;', () => {
    const config = configurar({
        weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } },
        taskMode: 'numeric'
    });
    const actividades = [
        actividad('E1', 'exam', 'ex-1', { title: 'Examen 1', date: '2026-10-01' }),
        actividad('E2', 'exam', 'ex-2', { title: 'Examen 2', date: '2026-11-01' }),
        actividad('E3', 'exam', 'ex-3', { title: 'Examen 3', date: '2026-12-01' })
    ];
    const csv = GradeEngine.construirCSVCalificacionesGrupo({
        alumnos: [{ id: 'alu-demo', name: 'Apellido, Nombre', nre: '1001' }],
        actividadesColumnas: actividades,
        actividadesResumen: actividades,
        values: { 'alu-demo': { 'ex-1': { value: 8 }, 'ex-2': { value: 6 }, 'ex-3': { value: 10 } } },
        config
    });
    assert.ok(csv.startsWith('\uFEFF'));
    const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
    assert.equal(lines[0], '"Alumno";"NRE";"E1 - Examen 1 (2026-10-01)";"E2 - Examen 2 (2026-11-01)";"E3 - Examen 3 (2026-12-01)";"E1";"R1";"E2";"R2";"E3";"R3";"RF";"Final"');
    assert.equal(lines[1], '"Apellido, Nombre";"1001";"8";"6";"10";"8,00";"";"6,00";"";"10,00";"";"";"8,00"');
});

test('CSV de calificaciones: el resumen usa todas las actividades aunque se filtren columnas', () => {
    const config = configurar({
        weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } },
        taskMode: 'numeric'
    });
    const ex1 = actividad('E1', 'exam', 'ex-1', { title: 'Mate', date: '2026-10-01', subject: 'Matemáticas' });
    const ex2 = actividad('E1', 'exam', 'ex-2', { title: 'Lengua', date: '2026-10-02', subject: 'Lengua' });
    const csv = GradeEngine.construirCSVCalificacionesGrupo({
        alumnos: [{ id: 'alu-demo', name: 'Alumno Demo', nre: '2002' }],
        actividadesColumnas: [ex1],
        actividadesResumen: [ex1, ex2],
        values: { 'alu-demo': { 'ex-1': { value: 10 }, 'ex-2': { value: 4 } } },
        config,
        mostrarAsignatura: false
    });
    const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
    // Solo una columna de actividad exportada (la filtrada)
    assert.equal(lines[0], '"Alumno";"NRE";"E1 - Mate (2026-10-01)";"E1";"R1";"E2";"R2";"E3";"R3";"RF";"Final"');
    // La nota de la columna es 10, pero el resumen E1 usa ambas (media 7)
    assert.equal(lines[1], '"Alumno Demo";"2002";"10";"7,00";"";"";"";"";"";"";""');
});

test('CSV de calificaciones: escapa comillas, punto y coma y saltos de línea', () => {
    const config = configurar({ weights: { exams: 1, tasks: 0, periods: { E1: 1, E2: 1, E3: 1 } } });
    const act = actividad('E1', 'exam', 'ex-1', { title: 'Examen "A;B"\nlinea', date: '2026-10-01' });
    const csv = GradeEngine.construirCSVCalificacionesGrupo({
        alumnos: [{ id: 'alu-demo', name: 'Ape;llido, "Nombre"', nre: '3003' }],
        actividadesColumnas: [act],
        actividadesResumen: [act],
        values: { 'alu-demo': { 'ex-1': { value: 5 } } },
        config
    });
    const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
    assert.equal(lines.length, 2);
    assert.ok(lines[0].includes('"E1 - Examen ""A;B"" linea (2026-10-01)"'));
    assert.ok(lines[1].startsWith('"Ape;llido, ""Nombre""";"3003";"5";'));
});
