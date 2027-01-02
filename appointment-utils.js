/*
 * Utilidades puras de citas y agenda de EduPaje.
 * No acceden a DOM ni al estado global de la app.
 */
(function (global) {
    'use strict';

    const reloj = (typeof ScheduleUtils !== 'undefined') ? ScheduleUtils
        : (typeof require === 'function' ? require('./schedule-utils.js') : null);
    const DIAS_POR_SEMANA = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };

    function timeToMinutes(timeStr) {
        return reloj.timeToMinutes(timeStr);
    }

    function minutesToTime(totalMins) {
        return reloj.minutesToTime(totalMins);
    }

    function haySolapeIntervalos(inicioA, finA, inicioB, finB) {
        return inicioA < finB && finA > inicioB;
    }

    function ordenarCitas(items) {
        return [...(items || [])].sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return timeToMinutes(a.start) - timeToMinutes(b.start);
        });
    }

    function getAppointmentsForDate(appointments, dateIso) {
        return (appointments || [])
            .filter(a => a.date === dateIso)
            .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
    }

    function filtrarCitas(appointments, filtro, todayIso, monthPrefix) {
        let items = [...(appointments || [])];
        if (filtro === 'upcoming') {
            items = items.filter(a => !a.done || a.date >= todayIso);
        } else if (filtro === 'month') {
            items = items.filter(a => a.date && a.date.startsWith(monthPrefix));
        }
        return ordenarCitas(items);
    }

    function contarCitasPendientes(appointments, todayIso) {
        return (appointments || []).filter(a => !a.done || a.date >= todayIso).length;
    }

    function detectarSolapesCita(cita, appointments, schedule) {
        const sMin = timeToMinutes(cita.start);
        const eMin = timeToMinutes(cita.end);
        const dObj = new Date(`${cita.date}T12:00:00`);
        const weekday = DIAS_POR_SEMANA[dObj.getDay()];
        const warnings = [];

        if (weekday) {
            (schedule || [])
                .filter(s => s.day === weekday && (s.type === 'class' || s.type === 'guard'))
                .forEach(s => {
                    if (haySolapeIntervalos(sMin, eMin, timeToMinutes(s.start), timeToMinutes(s.end))) {
                        warnings.push(`Coincide con ${s.type === 'guard' ? 'guardia' : 'clase'}: ${s.title} (${s.start}–${s.end})`);
                    }
                });
        }

        getAppointmentsForDate(appointments, cita.date)
            .filter(a => a.id !== cita.editId)
            .forEach(a => {
                if (haySolapeIntervalos(sMin, eMin, timeToMinutes(a.start), timeToMinutes(a.end))) {
                    warnings.push(`Solapa con otra cita: ${a.studentName} (${a.start}–${a.end})`);
                }
            });

        return warnings;
    }

    function proponerHorarioEnFranja(session, appointments, dateIso) {
        const slotStart = timeToMinutes(session.start);
        const slotEnd = timeToMinutes(session.end);
        const existingInSlot = getAppointmentsForDate(appointments, dateIso).filter(a => {
            return timeToMinutes(a.start) < slotEnd && timeToMinutes(a.end) > slotStart;
        });

        let proposedStart = slotStart;
        existingInSlot.forEach(a => {
            const aE = timeToMinutes(a.end);
            if (aE > proposedStart && aE < slotEnd) proposedStart = aE;
        });
        const proposedEnd = Math.min(proposedStart + 20, slotEnd);

        return {
            start: minutesToTime(proposedStart),
            end: minutesToTime(proposedEnd > proposedStart ? proposedEnd : slotEnd),
            room: session.room || 'Sala de visitas'
        };
    }

    function doesAppointmentBelongToStudent(appt, stu) {
        if (!appt || !stu) return false;
        if (Array.isArray(appt.studentRefs) && appt.studentRefs.some(ref => {
            if (ref.studentId && stu.id && ref.studentId === stu.id) return true;
            const refNre = String(ref.nre || '').trim();
            const stuNre = String(stu.nre || '').trim();
            if (stuNre && refNre && refNre === stuNre) return true;
            return Boolean(ref.name && stu.name
                && String(ref.name).trim().toLowerCase() === stu.name.trim().toLowerCase());
        })) return true;
        if (appt.studentId && stu.id && appt.studentId === stu.id) return true;
        const stuNre = String(stu.nre || '').trim();
        const apptNre = String(appt.studentNre || '').trim();
        if (stuNre && apptNre) return stuNre === apptNre;
        return Boolean(
            appt.studentName &&
            stu.name &&
            appt.studentName.trim().toLowerCase() === stu.name.trim().toLowerCase()
        );
    }

    function formatAppointmentFullDate(isoDate) {
        if (!isoDate || isoDate.length < 10) return '';
        const [y, m, d] = isoDate.split('-').map(Number);
        const dt = new Date(y, m - 1, d);
        const str = dt.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function formatIsoDateDDMMYYYY(isoDate) {
        if (!isoDate || String(isoDate).length < 10) return String(isoDate || '');
        const clean = String(isoDate).slice(0, 10);
        return `${clean.slice(8, 10)}/${clean.slice(5, 7)}/${clean.slice(0, 4)}`;
    }

    function escapeCSVValor(valor) {
        const texto = String(valor ?? '').replace(/\r?\n/g, ' ').replace(/\r/g, ' ');
        return `"${texto.replace(/"/g, '""')}"`;
    }

    function construirCSVCitas(appointments) {
        const header = 'Fecha,Inicio,Fin,Alumno,Grupo,NRE,Asistente,Aula,Motivo,Notas,Realizada';
        const rows = ordenarCitas(appointments || []).map(a => [
            a.date || '',
            a.start || '',
            a.end || '',
            a.studentName || '',
            a.group || '',
            a.studentNre || '',
            a.attendee || '',
            a.room || '',
            a.topic || '',
            a.notes || '',
            a.done ? 'Sí' : 'No'
        ].map(escapeCSVValor).join(','));
        return [header, ...rows].join('\n');
    }

    const api = {
        timeToMinutes,
        minutesToTime,
        haySolapeIntervalos,
        ordenarCitas,
        getAppointmentsForDate,
        filtrarCitas,
        contarCitasPendientes,
        detectarSolapesCita,
        proponerHorarioEnFranja,
        doesAppointmentBelongToStudent,
        formatAppointmentFullDate,
        formatIsoDateDDMMYYYY,
        construirCSVCitas
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.AppointmentUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
