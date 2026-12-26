/*
 * Utilidades puras de horario, CSV y fechas lectivas de EduPaje.
 * No acceden a DOM ni al estado global de la app.
 */
(function (global) {
    'use strict';

    const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

    function timeToMinutes(timeStr) {
        if (!timeStr) return 0;
        const [h, m] = timeStr.split(':').map(Number);
        return (h * 60) + (m || 0);
    }

    function minutesToTime(totalMins) {
        return `${String(Math.floor(totalMins / 60)).padStart(2, '0')}:${String(totalMins % 60).padStart(2, '0')}`;
    }

    function normalizeDay(d) {
        const lower = String(d || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (lower.startsWith('lun')) return 'Lun';
        if (lower.startsWith('mar')) return 'Mar';
        if (lower.startsWith('mie')) return 'Mié';
        if (lower.startsWith('jue')) return 'Jue';
        if (lower.startsWith('vie')) return 'Vie';
        return null;
    }

    function normalizeType(t) {
        const lower = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (lower.includes('guard') || lower === 'g') return 'guard';
        if (lower.includes('reun') || lower.includes('tutor') || lower.includes('dep') || lower.includes('fam') || lower === 'meeting') return 'meeting';
        if (lower.includes('lib') || lower.includes('rec') || lower === 'free') return 'free';
        return 'class';
    }

    function buildDeterministicSlotId(day, start, indexFallback = 0) {
        const cleanDay = String(day || 'Day').trim();
        const cleanStart = String(start || '').replace(/[^0-9]/g, '') || String(indexFallback);
        return `slot-${cleanDay}-${cleanStart}`;
    }

    function toDateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function getMondayOfDate(date) {
        const jsDay = date.getDay();
        const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
        return new Date(date.getFullYear(), date.getMonth(), date.getDate() + mondayOffset);
    }

    function findNextSchoolDay(fromDate = new Date(), calendarEvents = []) {
        const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
        const startMonday = getMondayOfDate(start);
        const festivos = new Set((calendarEvents || [])
            .filter(ev => ev && ev.type === 'holiday' && typeof ev.date === 'string')
            .map(ev => ev.date));

        for (let offset = 0; offset < 60; offset++) {
            const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
            const jsDay = candidate.getDay();
            if (jsDay === 0 || jsDay === 6 || festivos.has(toDateKey(candidate))) continue;
            const weeksDelta = Math.round((getMondayOfDate(candidate) - startMonday) / (7 * 24 * 60 * 60 * 1000));
            return { isoDate: toDateKey(candidate), dayLabel: DIAS_SEMANA[jsDay], weekOffset: weeksDelta };
        }

        return { isoDate: toDateKey(start), dayLabel: DIAS_SEMANA[start.getDay()] || 'Lun', weekOffset: 0 };
    }

    function contarDiasEntreFechas(isoA, isoB) {
        if (!isoA || !isoB) return 0;
        const [ay, am, ad] = String(isoA).split('-').map(Number);
        const [by, bm, bd] = String(isoB).split('-').map(Number);
        if (!ay || !am || !ad || !by || !bm || !bd) return 0;
        return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / (24 * 60 * 60 * 1000));
    }

    function construirCSVHorario(schedule) {
        const header = 'Dia,Inicio,Fin,Tipo,Materia,Grupo,Aula';
        const rows = (schedule || []).map(s =>
            [s.day, s.start, s.end, s.type, s.title, s.group || '', s.room || '']
                .map(v => `"${String(v).replace(/"/g, '""')}"`)
                .join(',')
        );
        return [header, ...rows].join('\n');
    }

    function esHoraValidaCSV(valor) {
        if (typeof valor !== 'string' || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(valor)) return false;
        return true;
    }

    function parsearFilasCSV(texto, separador) {
        const filas = [];
        let fila = [];
        let campo = '';
        let entreComillas = false;
        const src = String(texto || '');
        for (let i = 0; i < src.length; i++) {
            const ch = src[i];
            if (entreComillas) {
                if (ch === '"') {
                    if (src[i + 1] === '"') {
                        campo += '"';
                        i++;
                    } else {
                        entreComillas = false;
                    }
                } else {
                    campo += ch;
                }
                continue;
            }
            if (ch === '"') {
                entreComillas = true;
            } else if (ch === separador) {
                fila.push(campo);
                campo = '';
            } else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && src[i + 1] === '\n') i++;
                fila.push(campo);
                campo = '';
                const tieneContenido = fila.some(c => String(c).trim().length > 0);
                if (tieneContenido) filas.push(fila);
                fila = [];
            } else {
                campo += ch;
            }
        }
        if (entreComillas) {
            // CSV mal cerrado: se conserva el contenido leído hasta el final.
        }
        fila.push(campo);
        if (fila.some(c => String(c).trim().length > 0)) filas.push(fila);
        return filas;
    }

    function parseHorarioCSV(texto) {
        const src = String(texto || '');
        if (src.trim().length === 0) throw new Error('Archivo vacío');
        const primeraLinea = src.split(/\r?\n/).find(l => l.trim().length > 0) || '';
        const separator = primeraLinea.includes(';') ? ';' : ',';
        const filas = parsearFilasCSV(src, separator);
        if (filas.length < 2) throw new Error('Archivo vacío');

        const newSchedule = [];
        const usedIds = new Set();
        for (let i = 1; i < filas.length; i++) {
            const cols = filas[i].map(c => String(c ?? '').trim());
            if (cols.length < 5) continue;
            const [dayRaw, start, end, typeRaw, title, group = '', room = ''] = cols;
            const dayNorm = normalizeDay(dayRaw);
            const typeNorm = normalizeType(typeRaw);
            if (!dayNorm || !esHoraValidaCSV(start) || !esHoraValidaCSV(end) || !title) continue;
            if (timeToMinutes(end) <= timeToMinutes(start)) continue;
            let slotId = buildDeterministicSlotId(dayNorm, start, i);
            if (usedIds.has(slotId)) slotId = `${slotId}-${i}`;
            usedIds.add(slotId);
            newSchedule.push({ id: slotId, day: dayNorm, start, end, type: typeNorm, title, group, room });
        }
        return newSchedule;
    }

    function claveConciliacionFranja(slot) {
        const normalizar = (v) => String(v ?? '').trim().toLowerCase();
        return [
            normalizeDay(slot && slot.day) || normalizar(slot && slot.day),
            normalizar(slot && slot.start),
            normalizar(slot && slot.end),
            normalizeType(slot && slot.type),
            normalizar(slot && slot.title),
            normalizar(slot && slot.group)
        ].join('|');
    }

    function obtenerDatosAsociadosFranja(slotId, tareas = {}, logs = {}, avisos = {}, franja = null) {
        const id = String(slotId || '');
        const tareasFranja = Array.isArray(tareas[id]) ? tareas[id] : [];
        const tieneTareasFranja = tareasFranja.some(t => t && t.scope !== 'group');
        const tieneTareasGrupoEnBucket = tareasFranja.some(t => t && t.scope === 'group');
        const bucketLog = `log_slot::${id}`;
        const logsFranja = Array.isArray(logs[bucketLog]) ? logs[bucketLog] : [];
        const tieneAviso = Object.prototype.hasOwnProperty.call(avisos || {}, id) && String(avisos[id] || '').trim() !== '';
        // Nota: logs de grupo (log_group::...) no dependen del id de franja.
        return {
            tareasFranja: tareasFranja.length,
            tareasFranjaPropias: tareasFranja.filter(t => t && t.scope !== 'group').length,
            tieneTareasGrupoEnBucket,
            logsFranja: logsFranja.length,
            tieneAviso,
            tieneDatos: tieneTareasFranja || logsFranja.length > 0 || tieneAviso
        };
    }

    function reconciliarHorarioImportado(horarioAnterior = [], horarioImportado = [], datosAsociados = {}) {
        const anteriores = Array.isArray(horarioAnterior) ? horarioAnterior : [];
        const importadas = Array.isArray(horarioImportado) ? horarioImportado : [];
        const tareas = (datosAsociados && typeof datosAsociados === 'object') ? (datosAsociados.tasks || {}) : {};
        const logs = (datosAsociados && typeof datosAsociados === 'object') ? (datosAsociados.sessionLogs || {}) : {};
        const avisos = (datosAsociados && typeof datosAsociados === 'object') ? (datosAsociados.overrides || {}) : {};

        const indicesPorClave = new Map();
        anteriores.forEach((slot, index) => {
            const clave = claveConciliacionFranja(slot);
            if (!indicesPorClave.has(clave)) indicesPorClave.set(clave, []);
            indicesPorClave.get(clave).push(index);
        });
        const usados = new Set();
        let conservadas = 0;

        const schedule = importadas.map(slot => {
            const clave = claveConciliacionFranja(slot);
            const candidatos = indicesPorClave.get(clave) || [];
            const idx = candidatos.find(i => !usados.has(i));
            if (idx === undefined) return { ...slot };
            usados.add(idx);
            conservadas++;
            const anterior = anteriores[idx];
            return { ...slot, id: anterior.id };
        });

        const huerfanos = [];
        anteriores.forEach((slot, index) => {
            if (usados.has(index)) return;
            const asociados = obtenerDatosAsociadosFranja(slot.id, tareas, logs, avisos, slot);
            if (!asociados.tieneDatos) return;
            huerfanos.push({
                id: slot.id,
                day: slot.day,
                start: slot.start,
                end: slot.end,
                title: slot.title || '',
                group: slot.group || '',
                ...asociados
            });
        });

        return { schedule, conservadas, huerfanos };
    }

    const api = {
        timeToMinutes,
        minutesToTime,
        normalizeDay,
        normalizeType,
        buildDeterministicSlotId,
        toDateKey,
        getMondayOfDate,
        findNextSchoolDay,
        contarDiasEntreFechas,
        construirCSVHorario,
        parseHorarioCSV,
        claveConciliacionFranja,
        reconciliarHorarioImportado
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.ScheduleUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
