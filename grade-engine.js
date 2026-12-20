/*
 * Motor de cálculo de calificaciones de EduPaje.
 * Funciones puras: no lee DOM, no guarda datos y no depende de la interfaz.
 */
(function (global) {
    'use strict';

    const PERIODOS_DEFECTO = ['E1', 'E2', 'E3'];
    const RECUPERACIONES_DEFECTO = ['R1', 'R2', 'R3', 'RF'];
    const REDONDEOS_PERMITIDOS = ['halfUp', 'halfEven', 'floor', 'ceil'];
    const MODOS_TAREA_PERMITIDOS = ['numeric', 'binary'];
    const POLITICAS_RECUPERACION_PERMITIDAS = ['max', 'keepOriginal'];

    function crearConfigPorDefecto() {
        return {
            id: 'cfg-default',
            name: 'Evaluación general',
            level: '',
            subject: '',
            scale: { min: 0, max: 10 },
            decimals: 2,
            rounding: 'halfUp',
            weights: {
                exams: 0.7,
                tasks: 0.3,
                periods: { E1: 0.3333, E2: 0.3333, E3: 0.3334 }
            },
            taskMode: 'binary',
            taskForgiveness: { E1: 2, E2: 2, E3: 2 },
            recoveryRules: {
                R1: { kind: 'partialRecovery', target: 'E1', policy: 'max' },
                R2: { kind: 'partialRecovery', target: 'E2', policy: 'max' },
                R3: { kind: 'partialRecovery', target: 'E3', policy: 'max' },
                RF: { kind: 'finalRecovery', target: 'F', policy: 'max' }
            },
            incompletePolicy: 'renormalizeAndMarkIncomplete'
        };
    }

    function copiar(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function esNumero(valor) {
        return typeof valor === 'number' && Number.isFinite(valor);
    }

    function numeroSeguro(valor, fallback) {
        return esNumero(valor) ? valor : fallback;
    }

    function normalizarPesosPeriodo(valores) {
        const base = crearConfigPorDefecto().weights.periods;
        const resultado = {};
        const fuente = valores && typeof valores === 'object' ? valores : base;
        PERIODOS_DEFECTO.forEach(id => {
            resultado[id] = Math.max(0, numeroSeguro(fuente[id], base[id]));
        });
        Object.keys(fuente).forEach(id => {
            if (!PERIODOS_DEFECTO.includes(id)) resultado[id] = Math.max(0, numeroSeguro(fuente[id], 0));
        });
        const total = Object.values(resultado).reduce((suma, peso) => suma + peso, 0);
        if (total <= 0) return copiar(base);
        Object.keys(resultado).forEach(id => { resultado[id] = resultado[id] / total; });
        return resultado;
    }

    function normalizarReglasRecuperacion(reglas) {
        const base = crearConfigPorDefecto().recoveryRules;
        const resultado = copiar(base);
        if (!reglas || typeof reglas !== 'object') return resultado;
        Object.keys(reglas).forEach(id => {
            const regla = reglas[id];
            if (!regla || typeof regla !== 'object') return;
            const kind = ['partialRecovery', 'finalRecovery'].includes(regla.kind) ? regla.kind : 'partialRecovery';
            const target = typeof regla.target === 'string' && regla.target.trim() ? regla.target.trim() : (base[id] ? base[id].target : '');
            if (!target) return;
            const policy = POLITICAS_RECUPERACION_PERMITIDAS.includes(regla.policy) ? regla.policy : 'max';
            resultado[id] = { kind, target, policy };
        });
        RECUPERACIONES_DEFECTO.forEach(id => {
            if (!resultado[id]) resultado[id] = copiar(base[id]);
        });
        return resultado;
    }

    function normalizarConfig(config) {
        const base = crearConfigPorDefecto();
        if (!config || typeof config !== 'object') return base;
        const min = numeroSeguro(config.scale && config.scale.min, base.scale.min);
        const max = numeroSeguro(config.scale && config.scale.max, base.scale.max);
        const escala = max > min ? { min, max } : copiar(base.scale);

        const pesoExamenes = Math.max(0, numeroSeguro(config.weights && config.weights.exams, base.weights.exams));
        const pesoTareas = Math.max(0, numeroSeguro(config.weights && config.weights.tasks, base.weights.tasks));
        const totalPesos = pesoExamenes + pesoTareas;
        const pesosCategoria = totalPesos > 0
            ? { exams: pesoExamenes / totalPesos, tasks: pesoTareas / totalPesos }
            : copiar(base.weights);

        const decimales = Math.min(4, Math.max(0, Math.round(numeroSeguro(config.decimals, base.decimals))));
        const rounding = REDONDEOS_PERMITIDOS.includes(config.rounding) ? config.rounding : base.rounding;
        const taskMode = MODOS_TAREA_PERMITIDOS.includes(config.taskMode) ? config.taskMode : base.taskMode;
        const perdon = {};
        PERIODOS_DEFECTO.forEach(id => {
            perdon[id] = Math.max(0, Math.round(numeroSeguro(config.taskForgiveness && config.taskForgiveness[id], base.taskForgiveness[id])));
        });
        if (config.taskForgiveness && typeof config.taskForgiveness === 'object') {
            Object.keys(config.taskForgiveness).forEach(id => {
                if (!PERIODOS_DEFECTO.includes(id)) perdon[id] = Math.max(0, Math.round(numeroSeguro(config.taskForgiveness[id], 0)));
            });
        }

        return {
            id: typeof config.id === 'string' && config.id.trim() ? config.id : base.id,
            name: typeof config.name === 'string' && config.name.trim() ? config.name : base.name,
            level: typeof config.level === 'string' ? config.level : base.level,
            subject: typeof config.subject === 'string' ? config.subject : base.subject,
            scale: escala,
            decimals: decimales,
            rounding,
            weights: {
                exams: pesosCategoria.exams,
                tasks: pesosCategoria.tasks,
                periods: normalizarPesosPeriodo(config.weights && config.weights.periods)
            },
            taskMode,
            taskForgiveness: perdon,
            recoveryRules: normalizarReglasRecuperacion(config.recoveryRules),
            incompletePolicy: typeof config.incompletePolicy === 'string' && config.incompletePolicy.trim()
                ? config.incompletePolicy
                : base.incompletePolicy
        };
    }

    function redondear(valor, config) {
        if (!esNumero(valor)) return null;
        const cfg = normalizarConfig(config);
        const factor = Math.pow(10, cfg.decimals);
        const escalado = valor * factor;
        const signo = escalado < 0 ? -1 : 1;
        const absoluto = Math.abs(escalado);
        const epsilon = 1e-10;
        let resultado;

        if (cfg.rounding === 'floor') {
            resultado = Math.floor(absoluto);
        } else if (cfg.rounding === 'ceil') {
            resultado = Math.ceil(absoluto);
        } else if (cfg.rounding === 'halfEven') {
            const entero = Math.floor(absoluto);
            const resto = absoluto - entero;
            if (resto > 0.5 + epsilon) resultado = entero + 1;
            else if (resto < 0.5 - epsilon) resultado = entero;
            else resultado = entero % 2 === 0 ? entero : entero + 1;
        } else {
            resultado = Math.floor(absoluto + 0.5 + epsilon);
        }
        return (signo * resultado) / factor;
    }

    function mediaPonderada(valores) {
        if (!Array.isArray(valores)) return null;
        let suma = 0;
        let pesos = 0;
        valores.forEach(item => {
            if (!item || !esNumero(item.value)) return;
            const peso = esNumero(item.weight) && item.weight > 0 ? item.weight : 1;
            suma += item.value * peso;
            pesos += peso;
        });
        return pesos > 0 ? suma / pesos : null;
    }

    function entradaValor(mapaValores, actividadId) {
        if (!mapaValores || typeof mapaValores !== 'object') return null;
        const entrada = mapaValores[actividadId];
        return entrada && typeof entrada === 'object' ? entrada : null;
    }

    function valorNumericoEntrada(entrada) {
        if (!entrada || entrada.state === 'pending') return null;
        return esNumero(entrada.value) ? entrada.value : null;
    }

    function actividadesPeriodo(activities, periodId, kind) {
        if (!Array.isArray(activities)) return [];
        return activities.filter(actividad => actividad
            && actividad.periodId === periodId
            && (!kind || actividad.kind === kind));
    }

    function calcularExamenes(periodId, activities, mapaValores, config) {
        const examenes = actividadesPeriodo(activities, periodId, 'exam');
        const valores = examenes.map(actividad => ({
            value: valorNumericoEntrada(entradaValor(mapaValores, actividad.id)),
            weight: 1
        }));
        const media = mediaPonderada(valores);
        return { media, cantidad: valores.filter(v => v.value !== null).length };
    }

    function calcularTareas(periodId, activities, mapaValores, config, modo) {
        const tareas = actividadesPeriodo(activities, periodId, 'task');
        const numericas = [];
        const binarias = [];

        tareas.forEach(actividad => {
            const modoActividad = MODOS_TAREA_PERMITIDOS.includes(actividad.taskMode)
                ? actividad.taskMode
                : (MODOS_TAREA_PERMITIDOS.includes(modo) ? modo : config.taskMode);
            if (modoActividad === 'numeric') numericas.push(actividad);
            else binarias.push(actividad);
        });

        const items = [];
        let numericasConsideradas = 0;

        numericas.forEach(actividad => {
            const entrada = entradaValor(mapaValores, actividad.id);
            const valor = valorNumericoEntrada(entrada);
            if (valor === null) return;
            numericasConsideradas += 1;
            items.push({
                value: valor,
                weight: esNumero(actividad.weight) && actividad.weight > 0 ? actividad.weight : 1
            });
        });

        const estados = [];
        binarias.forEach(actividad => {
            const entrada = entradaValor(mapaValores, actividad.id);
            if (!entrada || !['done', 'notDone'].includes(entrada.state)) return;
            estados.push({ id: actividad.id, state: entrada.state });
        });
        const binariasConsideradas = estados.length;
        const noHechas = estados.filter(item => item.state === 'notDone').length;
        const perdon = Math.max(0, numeroSeguro(config.taskForgiveness[periodId], 0));
        const penalizables = Math.max(0, noHechas - perdon);

        if (binariasConsideradas > 0) {
            const rango = config.scale.max - config.scale.min;
            const mediaBinaria = config.scale.min + rango * (binariasConsideradas - penalizables) / binariasConsideradas;
            items.push({ value: mediaBinaria, weight: binariasConsideradas });
        }

        const media = mediaPonderada(items);
        const modoResultado = numericas.length > 0 && binarias.length > 0
            ? 'mixed'
            : (numericas.length > 0 ? 'numeric' : 'binary');

        return {
            media,
            modo: modoResultado,
            consideradas: numericasConsideradas + binariasConsideradas,
            noHechas,
            perdon,
            penalizables
        };
    }

    function combinarCategorias(examenes, tareas, config) {
        if (examenes === null && tareas === null) return { valor: null, estado: 'sinNotas' };
        if (examenes === null) return { valor: tareas, estado: 'incompleta' };
        if (tareas === null) return { valor: examenes, estado: 'incompleta' };
        const valor = examenes * config.weights.exams + tareas * config.weights.tasks;
        return { valor, estado: 'completa' };
    }

    function calcularEvaluacion(periodId, activities, mapaValores, config) {
        const examenes = calcularExamenes(periodId, activities, mapaValores, config);
        const tareas = calcularTareas(periodId, activities, mapaValores, config, config.taskMode);
        const combinacion = combinarCategorias(examenes.media, tareas.media, config);
        return {
            periodId,
            mediaExamenes: examenes.media,
            cantidadExamenes: examenes.cantidad,
            mediaTareas: tareas.media,
            tareas,
            original: combinacion.valor,
            estadoOriginal: combinacion.estado
        };
    }

    function calcularRecuperacion(periodId, activities, mapaValores, config) {
        const candidatas = actividadesPeriodo(activities, periodId, 'exam').slice().sort((a, b) => {
            const fechaA = typeof a.date === 'string' ? a.date : '';
            const fechaB = typeof b.date === 'string' ? b.date : '';
            return fechaB.localeCompare(fechaA);
        });
        if (candidatas.length === 0) return { valor: null, actividadId: null, estado: 'sinNotas' };
        const actividad = candidatas[0];
        const valor = valorNumericoEntrada(entradaValor(mapaValores, actividad.id));
        return {
            valor,
            actividadId: actividad.id,
            estado: valor === null ? 'sinNota' : 'conNota'
        };
    }

    function aplicarPolitica(original, recuperacion, politica) {
        if (recuperacion === null) return { valor: original, aplicada: false };
        if (politica === 'keepOriginal') return { valor: original, aplicada: false };
        if (original === null) return { valor: recuperacion, aplicada: true };
        return {
            valor: Math.max(original, recuperacion),
            aplicada: recuperacion > original
        };
    }

    function obtenerReglasPorObjetivo(config, target, kind) {
        return Object.keys(config.recoveryRules)
            .filter(id => config.recoveryRules[id].target === target && (!kind || config.recoveryRules[id].kind === kind))
            .sort()
            .map(id => Object.assign({ id }, config.recoveryRules[id]));
    }

    function calcularResultados(opciones) {
        const config = normalizarConfig(opciones && opciones.config);
        const activities = opciones && Array.isArray(opciones.activities) ? opciones.activities : [];
        const valoresGenerales = opciones && opciones.values && typeof opciones.values === 'object' ? opciones.values : {};
        const studentId = opciones && opciones.studentId;
        const mapaValores = Object.prototype.hasOwnProperty.call(valoresGenerales, studentId) && valoresGenerales[studentId] && typeof valoresGenerales[studentId] === 'object'
            ? valoresGenerales[studentId]
            : {};

        const resultado = {};
        const periodos = Object.keys(config.weights.periods).filter(id => PERIODOS_DEFECTO.includes(id));
        const periodosCalculados = periodos.length > 0 ? periodos : PERIODOS_DEFECTO;

        periodosCalculados.forEach(periodId => {
            const evaluacion = calcularEvaluacion(periodId, activities, mapaValores, config);
            const reglas = obtenerReglasPorObjetivo(config, periodId, 'partialRecovery');
            const regla = reglas.length > 0 ? reglas[0] : null;
            const recuperacion = regla
                ? calcularRecuperacion(regla.id, activities, mapaValores, config)
                : { valor: null, actividadId: null, estado: 'sinRegla' };
            const definitiva = aplicarPolitica(evaluacion.original, recuperacion.valor, regla ? regla.policy : 'keepOriginal');
            const estado = evaluacion.estadoOriginal === 'sinNotas' && recuperacion.valor !== null
                ? 'incompleta'
                : evaluacion.estadoOriginal;
            resultado[periodId] = Object.assign({}, evaluacion, {
                recuperacion,
                reglaRecuperacion: regla,
                definitiva: definitiva.valor,
                recuperacionAplicada: definitiva.aplicada,
                definitivaRedondeada: redondear(definitiva.valor, config),
                estadoDefinitiva: estado
            });
        });

        const valoresDefinitivos = periodosCalculados.map(id => ({ value: resultado[id].definitiva, weight: config.weights.periods[id] }));
        const faltanDefinitivas = valoresDefinitivos.some(item => item.value === null);
        const fCalculada = faltanDefinitivas ? null : mediaPonderada(valoresDefinitivos);

        const reglasFinales = obtenerReglasPorObjetivo(config, 'F', 'finalRecovery');
        const reglaFinal = reglasFinales.length > 0 ? reglasFinales[0] : null;
        const rf = reglaFinal
            ? calcularRecuperacion(reglaFinal.id, activities, mapaValores, config)
            : { valor: null, actividadId: null, estado: 'sinRegla' };
        const aplicacionFinal = aplicarPolitica(fCalculada, rf.valor, reglaFinal ? reglaFinal.policy : 'keepOriginal');

        resultado.FCalculada = fCalculada;
        resultado.FCalculadaRedondeada = redondear(fCalculada, config);
        resultado.RF = rf;
        resultado.FDefinitiva = aplicacionFinal.valor;
        resultado.FDefinitivaRedondeada = redondear(aplicacionFinal.valor, config);
        resultado.recuperacionFinalAplicada = aplicacionFinal.aplicada;
        resultado.estadoGeneral = faltanDefinitivas
            ? 'incompleta'
            : (Object.keys(resultado).some(id => PERIODOS_DEFECTO.includes(id) && resultado[id].estadoDefinitiva === 'incompleta')
                ? 'incompleta'
                : 'completa');

        return resultado;
    }

    const api = {
        PERIODOS_DEFECTO,
        RECUPERACIONES_DEFECTO,
        crearConfigPorDefecto,
        normalizarConfig,
        redondear,
        mediaPonderada,
        calcularResultados,
        aplicarPolitica
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (global) global.GradeEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
