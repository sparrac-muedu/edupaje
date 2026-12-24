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

    function parseHorarioCSV(texto) {
        const lines = String(texto || '').split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length < 2) throw new Error('Archivo vacío');
        const separator = lines[0].includes(';') ? ';' : ',';
        const newSchedule = [];
        const usedIds = new Set();
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(separator).map(c => c.replace(/^"|"$/g, '').trim());
            if (cols.length < 5) continue;
            const [dayRaw, start, end, typeRaw, title, group = '', room = ''] = cols;
            const dayNorm = normalizeDay(dayRaw);
            const typeNorm = normalizeType(typeRaw);
            if (dayNorm && start && end && title) {
                let slotId = buildDeterministicSlotId(dayNorm, start, i);
                if (usedIds.has(slotId)) slotId = `${slotId}-${i}`;
                usedIds.add(slotId);
                newSchedule.push({ id: slotId, day: dayNorm, start, end, type: typeNorm, title, group, room });
            }
        }
        return newSchedule;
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
        parseHorarioCSV
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.ScheduleUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
