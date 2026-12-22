/*
 * Utilidades puras de integridad de calificaciones de EduPaje.
 * No acceden a DOM, almacenamiento ni estado global de la app.
 */
(function (global) {
    'use strict';

    const ESTADOS_VALIDOS = ['done', 'notDone', 'pending'];

    function esObjetoPlano(valor) {
        return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
    }

    function esTextoSimple(valor) {
        return typeof valor === 'string';
    }

    function esNumeroSeguro(valor) {
        return typeof valor === 'number' && Number.isFinite(valor);
    }

    function esFechaISOValida(valor) {
        return esTextoSimple(valor) && /^\d{4}-\d{2}-\d{2}$/.test(valor);
    }

    function normalizarClaveGrupo(valor) {
        return String(valor || '').trim().toLowerCase();
    }

    function normalizarConfig(config) {
        const engine = global && global.GradeEngine;
        if (engine && typeof engine.normalizarConfig === 'function') {
            return engine.normalizarConfig(config);
        }
        return esObjetoPlano(config) ? { ...config } : {};
    }

    function normalizarActividad(act) {
        if (!esObjetoPlano(act)) return null;
        const groupKey = normalizarClaveGrupo(act.groupKey);
        const periodId = String(act.periodId || '').trim().toUpperCase();
        if (!groupKey || !periodId || !esTextoSimple(act.title)) return null;
        const id = (esTextoSimple(act.id) && act.id.trim()) ? act.id : '';
        const kind = act.kind === 'task' ? 'task' : 'exam';
        const taskMode = ['numeric', 'binary'].includes(act.taskMode) ? act.taskMode : undefined;
        return {
            id,
            groupKey,
            subject: esTextoSimple(act.subject) ? act.subject.trim() : '',
            periodId,
            kind,
            taskMode,
            title: act.title,
            date: esFechaISOValida(act.date) ? act.date : '',
            weight: (esNumeroSeguro(act.weight) && act.weight > 0) ? act.weight : 1
        };
    }

    function limpiarEntradaValor(entrada) {
        if (!esObjetoPlano(entrada)) return null;
        const limpia = {};
        if (esNumeroSeguro(entrada.value)) limpia.value = entrada.value;
        if (ESTADOS_VALIDOS.includes(entrada.state)) limpia.state = entrada.state;
        if (esTextoSimple(entrada.updatedAt)) limpia.updatedAt = entrada.updatedAt;
        return Object.keys(limpia).length > 0 ? limpia : null;
    }

    function filtrarValoresPorActividades(gradeValues, idsValidos) {
        if (!esObjetoPlano(gradeValues)) return {};
        const resultado = {};
        Object.keys(gradeValues).forEach(studentId => {
            const mapa = gradeValues[studentId];
            if (!esObjetoPlano(mapa)) return;
            const limpio = {};
            Object.keys(mapa).forEach(activityId => {
                if (!idsValidos.has(activityId)) return;
                const entrada = limpiarEntradaValor(mapa[activityId]);
                if (entrada) limpio[activityId] = entrada;
            });
            if (Object.keys(limpio).length > 0) resultado[studentId] = limpio;
        });
        return resultado;
    }

    function crearConjuntoGrupos(grupoKeysValidos) {
        if (!Array.isArray(grupoKeysValidos)) return null;
        return new Set(grupoKeysValidos.map(normalizarClaveGrupo).filter(Boolean));
    }

    function resolverIdUnico(generarId) {
        let intentos = 0;
        return () => {
            intentos += 1;
            if (typeof generarId === 'function') return generarId(intentos);
            return `act-saneada-${intentos}`;
        };
    }

    /**
     * Sanea configs, actividades y valores de calificaciones sin mutar los originales.
     * Conserva valores de alumnos ausentes del alumnado actual (p. ej. tras quitarlos
     * del grupo) y elimina únicamente referencias a grupos o actividades inexistentes.
     *
     * @param {{gradeConfigs?: object, gradeActivities?: array, gradeValues?: object}} datos
     * @param {string[]|null} grupoKeysValidos Claves de grupo existentes; null desactiva el filtro.
     * @param {{generarId?: Function}} [opciones]
     */
    function saneizarDatosCalificaciones(datos, grupoKeysValidos, opciones = {}) {
        const origen = esObjetoPlano(datos) ? datos : {};
        const gruposValidos = crearConjuntoGrupos(grupoKeysValidos);
        const generarId = resolverIdUnico(opciones.generarId);

        const gradeConfigs = {};
        if (esObjetoPlano(origen.gradeConfigs)) {
            Object.keys(origen.gradeConfigs).forEach(key => {
                const normalizada = normalizarClaveGrupo(key);
                if (!normalizada) return;
                if (gruposValidos && !gruposValidos.has(normalizada)) return;
                gradeConfigs[normalizada] = normalizarConfig(origen.gradeConfigs[key]);
            });
        }

        const gradeActivities = [];
        const idsVistos = new Set();
        if (Array.isArray(origen.gradeActivities)) {
            origen.gradeActivities.forEach(act => {
                let normalizada = normalizarActividad(act);
                if (!normalizada) return;
                if (gruposValidos && !gruposValidos.has(normalizada.groupKey)) return;
                if (!normalizada.id) {
                    let candidato = generarId();
                    let intentos = 0;
                    while (idsVistos.has(String(candidato)) && intentos < 100) {
                        candidato = generarId();
                        intentos += 1;
                    }
                    normalizada = { ...normalizada, id: String(candidato) };
                }
                if (idsVistos.has(normalizada.id)) return;
                idsVistos.add(normalizada.id);
                gradeActivities.push(normalizada);
            });
        }

        const gradeValues = filtrarValoresPorActividades(origen.gradeValues, idsVistos);
        return { gradeConfigs, gradeActivities, gradeValues };
    }

    /**
     * Elimina actividades, configuración y valores asociados a un grupo borrado.
     */
    function limpiarActividadesPorGrupo(datos, groupKey) {
        const origen = esObjetoPlano(datos) ? datos : {};
        const clave = normalizarClaveGrupo(groupKey);
        const actividades = Array.isArray(origen.gradeActivities) ? origen.gradeActivities : [];
        const idsEliminados = new Set(
            actividades
                .filter(act => act && esTextoSimple(act.id) && normalizarClaveGrupo(act.groupKey) === clave)
                .map(act => act.id)
        );
        const gradeActivities = actividades.filter(act =>
            !(act && esTextoSimple(act.id) && normalizarClaveGrupo(act.groupKey) === clave)
        );
        const gradeConfigs = {};
        if (esObjetoPlano(origen.gradeConfigs)) {
            Object.keys(origen.gradeConfigs).forEach(key => {
                if (normalizarClaveGrupo(key) !== clave) gradeConfigs[key] = origen.gradeConfigs[key];
            });
        }
        const idsRestantes = new Set(
            gradeActivities.filter(act => act && esTextoSimple(act.id)).map(act => act.id)
        );
        const sinEliminadas = {};
        if (esObjetoPlano(origen.gradeValues)) {
            Object.keys(origen.gradeValues).forEach(studentId => {
                const mapa = origen.gradeValues[studentId];
                if (!esObjetoPlano(mapa)) return;
                const limpio = {};
                Object.keys(mapa).forEach(activityId => {
                    if (idsEliminados.has(activityId) || !idsRestantes.has(activityId)) return;
                    limpio[activityId] = mapa[activityId];
                });
                if (Object.keys(limpio).length > 0) sinEliminadas[studentId] = limpio;
            });
        }
        return { gradeConfigs, gradeActivities, gradeValues: sinEliminadas };
    }

    const api = {
        saneizarDatosCalificaciones,
        limpiarActividadesPorGrupo
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (global) global.GradeIntegrity = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
