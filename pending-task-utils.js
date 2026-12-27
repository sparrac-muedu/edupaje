/*
 * Utilidades puras de tareas pendientes del docente de EduPaje.
 * No acceden a DOM, almacenamiento ni al estado global de la app.
 */
(function (global) {
    'use strict';

    const bup = (typeof BackupUtils !== 'undefined') ? BackupUtils
        : (typeof require === 'function' ? require('./backup-utils.js') : null);

    const FILTROS_VALIDOS = ['pending', 'completed', 'all'];

    function filtroValido(filtro) {
        return FILTROS_VALIDOS.includes(filtro) ? filtro : 'pending';
    }

    function normalizarTareaPendiente(tarea) {
        if (!bup || !bup.esTareaPendienteValida(tarea)) return null;
        return {
            id: tarea.id,
            description: tarea.description.trim(),
            dueDate: tarea.dueDate || '',
            done: tarea.done === true,
            createdAt: tarea.createdAt || ''
        };
    }

    function normalizarListaTareasPendientes(valor) {
        if (!Array.isArray(valor)) return [];
        return valor.map(normalizarTareaPendiente).filter(Boolean);
    }

    function ordenarTareasPendientes(tareas) {
        return [...(tareas || [])].sort((a, b) => {
            const fechaA = a.dueDate || '';
            const fechaB = b.dueDate || '';
            if (fechaA && fechaB && fechaA !== fechaB) return fechaA.localeCompare(fechaB);
            if (fechaA && !fechaB) return -1;
            if (!fechaA && fechaB) return 1;
            const creacionA = a.createdAt || '';
            const creacionB = b.createdAt || '';
            if (creacionA !== creacionB) return creacionA.localeCompare(creacionB);
            return String(a.id || '').localeCompare(String(b.id || ''));
        });
    }

    function filtrarTareasPendientes(tareas, filtro) {
        const lista = Array.isArray(tareas) ? tareas : [];
        const filtroEfectivo = filtroValido(filtro);
        let resultado;
        if (filtroEfectivo === 'pending') {
            resultado = lista.filter(tarea => !tarea.done);
        } else if (filtroEfectivo === 'completed') {
            resultado = lista.filter(tarea => tarea.done === true);
        } else {
            resultado = lista;
        }
        return ordenarTareasPendientes(resultado);
    }

    function contarTareasPendientes(tareas) {
        return (Array.isArray(tareas) ? tareas : []).filter(tarea => !tarea.done).length;
    }

    function esTareaVencida(tarea, todayIso) {
        return Boolean(tarea && !tarea.done && tarea.dueDate && todayIso && tarea.dueDate < todayIso);
    }

    const api = {
        FILTROS_VALIDOS,
        filtroValido,
        normalizarTareaPendiente,
        normalizarListaTareasPendientes,
        ordenarTareasPendientes,
        filtrarTareasPendientes,
        contarTareasPendientes,
        esTareaVencida
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.PendingTaskUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
