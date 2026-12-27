const test = require('node:test');
const assert = require('node:assert/strict');
const PendingTaskUtils = require('../pending-task-utils.js');

function tarea(id, description, dueDate = '', done = false, createdAt = '') {
    return { id, description, dueDate, done, createdAt };
}

test('normaliza tareas válidas y descarta las inválidas', () => {
    const entrada = [
        tarea('t1', '  Revisar actas  ', '2026-12-30', false, '2026-12-20T09:00:00.000Z'),
        { id: 't2', description: 'Sin fecha', done: false },
        { id: 't3', description: '   ', dueDate: '' },
        { id: 't4', description: 'Fecha mal formada', dueDate: '30/12/2026' },
        { id: '', description: 'Sin id' },
        { id: 't5', description: 'Estado no booleano', done: 'sí' }
    ];
    assert.deepEqual(PendingTaskUtils.normalizarListaTareasPendientes(entrada), [
        { id: 't1', description: 'Revisar actas', dueDate: '2026-12-30', done: false, createdAt: '2026-12-20T09:00:00.000Z' },
        { id: 't2', description: 'Sin fecha', dueDate: '', done: false, createdAt: '' }
    ]);
    assert.deepEqual(PendingTaskUtils.normalizarListaTareasPendientes(null), []);
});

test('ordena por fecha límite y coloca las tareas sin fecha al final', () => {
    const lista = [
        tarea('sin-fecha-1', 'Sin fecha 1'),
        tarea('tardia', 'Tardía', '2027-01-10'),
        tarea('sin-fecha-2', 'Sin fecha 2'),
        tarea('pronta', 'Pronta', '2026-12-28'),
        tarea('media', 'Media', '2026-12-30')
    ];
    assert.deepEqual(PendingTaskUtils.ordenarTareasPendientes(lista).map(t => t.id), [
        'pronta', 'media', 'tardia', 'sin-fecha-1', 'sin-fecha-2'
    ]);
    assert.deepEqual(lista.map(t => t.id), [
        'sin-fecha-1', 'tardia', 'sin-fecha-2', 'pronta', 'media'
    ]);
});

test('desempata por fecha de creación y después por id sin mutar el original', () => {
    const lista = [
        tarea('b', 'Tarea B', '', false, '2026-12-20T10:00:00.000Z'),
        tarea('a', 'Tarea A', '', false, '2026-12-21T10:00:00.000Z'),
        tarea('c', 'Tarea C', '', false, '2026-12-20T10:00:00.000Z')
    ];
    assert.deepEqual(PendingTaskUtils.ordenarTareasPendientes(lista).map(t => t.id), ['b', 'c', 'a']);
});

test('filtra pendientes, completadas y todas, con valor por defecto pendientes', () => {
    const lista = [
        tarea('p1', 'Pendiente con fecha', '2026-12-28'),
        tarea('c1', 'Completada', '2026-12-20', true),
        tarea('p2', 'Pendiente sin fecha')
    ];
    assert.deepEqual(PendingTaskUtils.filtrarTareasPendientes(lista, 'pending').map(t => t.id), ['p1', 'p2']);
    assert.deepEqual(PendingTaskUtils.filtrarTareasPendientes(lista, 'completed').map(t => t.id), ['c1']);
    assert.deepEqual(PendingTaskUtils.filtrarTareasPendientes(lista, 'all').map(t => t.id), ['c1', 'p1', 'p2']);
    assert.deepEqual(PendingTaskUtils.filtrarTareasPendientes(lista, 'desconocido').map(t => t.id), ['p1', 'p2']);
    assert.equal(PendingTaskUtils.filtroValido('desconocido'), 'pending');
});

test('cuenta solo las tareas pendientes', () => {
    const lista = [
        tarea('p1', 'Pendiente 1'),
        tarea('c1', 'Completada', '', true),
        tarea('p2', 'Pendiente 2', '2026-12-30')
    ];
    assert.equal(PendingTaskUtils.contarTareasPendientes(lista), 2);
    assert.equal(PendingTaskUtils.contarTareasPendientes([]), 0);
    assert.equal(PendingTaskUtils.contarTareasPendientes(null), 0);
});

test('marca como vencidas solo las pendientes con fecha anterior a hoy', () => {
    const todayIso = '2026-12-27';
    assert.equal(PendingTaskUtils.esTareaVencida(tarea('a', 'A', '2026-12-26'), todayIso), true);
    assert.equal(PendingTaskUtils.esTareaVencida(tarea('b', 'B', '2026-12-27'), todayIso), false);
    assert.equal(PendingTaskUtils.esTareaVencida(tarea('c', 'C', '2026-12-28'), todayIso), false);
    assert.equal(PendingTaskUtils.esTareaVencida(tarea('d', 'D'), todayIso), false);
    assert.equal(PendingTaskUtils.esTareaVencida(tarea('e', 'E', '2026-12-26', true), todayIso), false);
});
