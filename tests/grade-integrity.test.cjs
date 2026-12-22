const test = require('node:test');
const assert = require('node:assert/strict');
const GradeIntegrity = require('../grade-integrity.js');
const GradeEngine = require('../grade-engine.js');

function actividadDemo(id, groupKey, extra = {}) {
    return Object.assign({
        id,
        groupKey,
        subject: '',
        periodId: 'E1',
        kind: 'exam',
        title: 'Prueba de evaluación',
        date: '2026-12-10',
        weight: 1
    }, extra);
}

function datosDemo() {
    return {
        gradeConfigs: {
            '1a': GradeEngine.crearConfigPorDefecto(),
            '1b': GradeEngine.crearConfigPorDefecto(),
            'antiguo': GradeEngine.crearConfigPorDefecto()
        },
        gradeActivities: [
            actividadDemo('act-1', '1a'),
            actividadDemo('act-2', '1b', { kind: 'task', taskMode: 'numeric' })
        ],
        gradeValues: {
            'stu-a': { 'act-1': { value: 8, updatedAt: '2026-12-10T10:00:00.000Z' } },
            'stu-b': { 'act-2': { value: 6, state: 'done', updatedAt: '2026-12-10T10:00:00.000Z' } }
        }
    };
}

test('conserva datos válidos sin mutar el original y es idempotente', () => {
    const original = datosDemo();
    const copia = JSON.parse(JSON.stringify(original));
    const resultado = GradeIntegrity.saneizarDatosCalificaciones(original, ['1a', '1b']);

    assert.deepEqual(original, copia);
    assert.equal(resultado.gradeActivities.length, 2);
    assert.equal(resultado.gradeValues['stu-a']['act-1'].value, 8);
    assert.deepEqual(
        GradeIntegrity.saneizarDatosCalificaciones(resultado, ['1a', '1b']),
        resultado
    );
});

test('elimina actividades y configuraciones de grupos inexistentes', () => {
    const datos = datosDemo();
    datos.gradeActivities.push(actividadDemo('act-huerfana', 'grupo-borrado'));
    const resultado = GradeIntegrity.saneizarDatosCalificaciones(datos, ['1a', '1b']);

    assert.deepEqual(Object.keys(resultado.gradeConfigs), ['1a', '1b']);
    assert.equal(resultado.gradeActivities.some(a => a.id === 'act-huerfana'), false);
    assert.equal(resultado.gradeValues['act-huerfana'], undefined);
});

test('elimina valores referidos a actividades inexistentes pero conserva notas de alumnos ausentes', () => {
    const datos = datosDemo();
    datos.gradeValues['stu-a']['act-borrada'] = { value: 9 };
    datos.gradeValues['stu-quitado'] = { 'act-1': { value: 7 } };
    datos.gradeValues['stu-vacio'] = { 'act-borrada': { value: 5 } };
    const resultado = GradeIntegrity.saneizarDatosCalificaciones(datos, ['1a', '1b']);

    assert.equal(resultado.gradeValues['stu-a']['act-borrada'], undefined);
    assert.equal(resultado.gradeValues['stu-quitado']['act-1'].value, 7);
    assert.equal(resultado.gradeValues['stu-vacio'], undefined);
});

test('deduplica identificadores de actividad y asigna uno a actividades sin id', () => {
    const datos = datosDemo();
    datos.gradeActivities.push(actividadDemo('act-1', '1a', { title: 'Otra prueba' }));
    delete datos.gradeActivities[1].id;
    const resultado = GradeIntegrity.saneizarDatosCalificaciones(datos, ['1a', '1b'], {
        generarId: (intento) => `act-generada-${intento}`
    });

    assert.equal(resultado.gradeActivities.length, 2);
    assert.equal(resultado.gradeActivities[0].title, 'Prueba de evaluación');
    assert.equal(resultado.gradeActivities[1].id, 'act-generada-1');
});

test('normaliza formatos y descarta entradas inválidas', () => {
    const datos = {
        gradeConfigs: { ' 1A ': { scale: { min: 0, max: 10 } } },
        gradeActivities: [
            { id: 'act-x', groupKey: ' 1A ', periodId: ' e1 ', title: 'Examen', date: 'no-es-fecha', weight: -2 },
            { id: 'act-sin-titulo', groupKey: '1a', periodId: 'E1' }
        ],
        gradeValues: {
            'stu-a': {
                'act-x': { value: '9', state: 'invalido', updatedAt: 123, extra: 'ignorado' },
                'act-y': {}
            }
        }
    };
    const resultado = GradeIntegrity.saneizarDatosCalificaciones(datos, ['1a']);

    assert.deepEqual(Object.keys(resultado.gradeConfigs), ['1a']);
    assert.equal(resultado.gradeActivities.length, 1);
    assert.equal(resultado.gradeActivities[0].periodId, 'E1');
    assert.equal(resultado.gradeActivities[0].weight, 1);
    assert.equal(resultado.gradeActivities[0].date, '');
    assert.deepEqual(resultado.gradeValues, {});
});

test('limpiarActividadesPorGrupo elimina solo actividades, configs y valores de ese grupo', () => {
    const datos = datosDemo();
    const resultado = GradeIntegrity.limpiarActividadesPorGrupo(datos, '1a');

    assert.deepEqual(Object.keys(resultado.gradeConfigs), ['1b', 'antiguo']);
    assert.deepEqual(resultado.gradeActivities.map(a => a.id), ['act-2']);
    assert.equal(resultado.gradeValues['stu-a'], undefined);
    assert.equal(resultado.gradeValues['stu-b']['act-2'].value, 6);
});

test('normaliza la configuración con GradeEngine cuando está disponible', () => {
    const previo = globalThis.GradeEngine;
    globalThis.GradeEngine = GradeEngine;
    try {
        const resultado = GradeIntegrity.saneizarDatosCalificaciones({
            gradeConfigs: { '1a': { scale: { min: 0, max: 100 } } }
        }, ['1a']);
        assert.equal(resultado.gradeConfigs['1a'].scale.max, 100);
        assert.ok(resultado.gradeConfigs['1a'].weights && typeof resultado.gradeConfigs['1a'].weights === 'object');
    } finally {
        if (previo === undefined) delete globalThis.GradeEngine;
        else globalThis.GradeEngine = previo;
    }
});

test('acepta copias antiguas sin secciones de calificaciones', () => {
    const resultado = GradeIntegrity.saneizarDatosCalificaciones({}, ['1a']);

    assert.deepEqual(resultado, { gradeConfigs: {}, gradeActivities: [], gradeValues: {} });
});
