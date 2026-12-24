/*
 * Utilidades puras de alumnado, CSV Plumier y migraciones de EduPaje.
 * No acceden a DOM ni al estado global de la app.
 * migrateStudentRecord y migrateAllRostersData transforman en lugar el objeto recibido,
 * igual que las funciones originales de index.html.
 */
(function (global) {
    'use strict';

    const CABECERA_CSV_ALUMNOS = 'Numero,NRE,Alumno,Asistencia_Fecha,Deberes_Fecha,Material_Fecha,Positivos,Faltas,Retrasos,SinDeberes,SinMaterial,Observaciones';
    const CABECERA_CSV_HISTORIAL_ALUMNOS = 'Numero,NRE,Alumno,Fecha,Asistencia,Deberes,Material,Observaciones';

    function formatearFechaPlumier(isoDate) {
        if (!isoDate || isoDate.length < 10) return '';
        const [anio, mes, dia] = isoDate.split('-').map(Number);
        return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio}`;
    }

    function construirUrlPlumier(isoDate, numeroSesion, baseUrl) {
        const base = baseUrl || 'https://profesores.murciaeduca.es/GICWeb/skips.ctrl';
        const separador = base.includes('?') ? '&' : '?';
        return `${base}${separador}FechaSeleccionada=${encodeURIComponent(formatearFechaPlumier(isoDate))}&sesionesSel=${encodeURIComponent(numeroSesion)}`;
    }

    function normalizePlumierBirthDate(raw) {
        const val = String(raw || '').trim();
        if (!val) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
        const m = val.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (m) {
            return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        }
        return '';
    }

    function formatBirthDateDisplay(isoDate) {
        if (!isoDate || isoDate.length < 10) return isoDate || '';
        return `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}/${isoDate.slice(0, 4)}`;
    }

    function calculateAgeFromIso(isoDate, hoy = new Date()) {
        if (!isoDate || isoDate.length < 10) return null;
        const [y, m, d] = isoDate.split('-').map(Number);
        if (!y || !m || !d) return null;
        let age = hoy.getFullYear() - y;
        const monthDiff = (hoy.getMonth() + 1) - m;
        if (monthDiff < 0 || (monthDiff === 0 && hoy.getDate() < d)) age--;
        return age >= 0 && age < 110 ? age : null;
    }

    function extractStudentSortKey(fullName) {
        const clean = String(fullName || '').trim();
        if (!clean) return { surnames: '', given: '' };
        if (clean.includes(',')) {
            const parts = clean.split(',');
            return {
                surnames: parts[0].trim(),
                given: parts.slice(1).join(',').trim()
            };
        }
        const tokens = clean.split(/\s+/);
        if (tokens.length === 1) {
            return { surnames: tokens[0], given: '' };
        }
        if (tokens.length === 2) {
            return { surnames: tokens[1], given: tokens[0] };
        }
        // Formato habitual sin coma: "Nombre Apellido1 Apellido2" (o "NombreCompuesto Apellido1 Apellido2")
        return {
            surnames: tokens.slice(-2).join(' '),
            given: tokens.slice(0, -2).join(' ')
        };
    }

    function compareStudentsBySurname(a, b) {
        const keyA = extractStudentSortKey(a && a.name);
        const keyB = extractStudentSortKey(b && b.name);
        const cmpSurname = keyA.surnames.localeCompare(keyB.surnames, 'es', { sensitivity: 'base' });
        if (cmpSurname !== 0) return cmpSurname;
        const cmpGiven = keyA.given.localeCompare(keyB.given, 'es', { sensitivity: 'base' });
        if (cmpGiven !== 0) return cmpGiven;
        return String(a && a.name || '').localeCompare(String(b && b.name || ''), 'es', { sensitivity: 'base' });
    }

    function getSortedStudentsCopy(students) {
        if (!Array.isArray(students)) return [];
        return [...students].sort(compareStudentsBySurname);
    }

    function getStudentInitials(name) {
        const clean = String(name || '').replace(/,/g, ' ').trim();
        if (!clean) return '--';
        const parts = clean.split(/\s+/);
        return parts.slice(0, 2).map(p => p[0]?.toUpperCase() || '').join('');
    }

    function getStudentAttendanceStatus(stu, dateIso) {
        if (!stu || !stu.daily) return 'P';
        const val = stu.daily[dateIso];
        if (val === 'F' || val === 'R' || val === 'P') return val;
        return 'P';
    }

    function getStudentHomeworkFlag(stu, dateIso) {
        if (!stu) return false;
        if (stu.homeworkDaily && Boolean(stu.homeworkDaily[dateIso])) return true;
        if (stu.daily && stu.daily[dateIso] === 'D') return true;
        return false;
    }

    function getStudentMaterialFlag(stu, dateIso) {
        if (!stu) return false;
        if (stu.materialsDaily && Boolean(stu.materialsDaily[dateIso])) return true;
        return false;
    }

    function construirCSVAlumnos(roster, dateIso, incluirControlDiario = true) {
        const estudiantes = getSortedStudentsCopy(roster && roster.students);
        const rows = estudiantes.map((s, idx) => {
            const att = incluirControlDiario ? getStudentAttendanceStatus(s, dateIso) : '';
            const hw = !incluirControlDiario ? '' : (getStudentHomeworkFlag(s, dateIso) ? 'D' : 'OK');
            const mat = !incluirControlDiario ? '' : (getStudentMaterialFlag(s, dateIso) ? 'M' : 'OK');
            return [idx + 1, s.nre || '', s.name, att, hw, mat, s.positives || 0, s.absences || 0, s.delays || 0, s.homeworkFails || 0, s.materialFails || 0, s.note || '']
                .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
        });
        return [CABECERA_CSV_ALUMNOS, ...rows].join('\n');
    }

    function construirCSVHistorialAlumnos(roster) {
        const estudiantes = getSortedStudentsCopy(roster && roster.students);
        const filas = [CABECERA_CSV_HISTORIAL_ALUMNOS];
        estudiantes.forEach((s, idx) => {
            const fechas = new Set([
                ...Object.keys(s.daily || {}),
                ...Object.keys(s.homeworkDaily || {}).filter(f => Boolean(s.homeworkDaily[f])),
                ...Object.keys(s.materialsDaily || {}).filter(f => Boolean(s.materialsDaily[f]))
            ]);
            [...fechas].sort().forEach(fecha => {
                const att = getStudentAttendanceStatus(s, fecha);
                const hw = getStudentHomeworkFlag(s, fecha) ? 'D' : 'OK';
                const mat = getStudentMaterialFlag(s, fecha) ? 'M' : 'OK';
                filas.push([idx + 1, s.nre || '', s.name, fecha, att, hw, mat, s.note || '']
                    .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
            });
        });
        return filas.join('\n');
    }

    function parseCSVPlumierAlumnado(texto) {
        const lines = String(texto || '').split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length < 2) throw new Error('Archivo CSV vacío');

        const sep = lines[0].includes(';') ? ';' : ',';
        const headers = lines[0].split(sep).map(h =>
            h.replace(/^"|"$/g, '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        );

        const idxNre = headers.findIndex(h => h === 'NRE');
        const idxExp = headers.findIndex(h => h.includes('EXPEDIENTE'));
        const idxAp1 = headers.findIndex(h => h === 'APELLIDO 1' || h === 'APELLIDO1');
        const idxAp2 = headers.findIndex(h => h === 'APELLIDO 2' || h === 'APELLIDO2');
        const idxNom = headers.findIndex(h => h === 'NOMBRE');
        const idxGrp = headers.findIndex(h => h === 'GRUPO');
        const idxNac = headers.findIndex(h => h.includes('NACIMIENTO'));

        if (idxNom === -1 || idxAp1 === -1) {
            throw new Error('Encabezados de Plumier no reconocidos');
        }

        const alumnos = [];
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(sep).map(c => c.replace(/^"|"$/g, '').trim());
            const nombre = cols[idxNom] || '';
            const ap1 = cols[idxAp1] || '';
            const ap2 = idxAp2 !== -1 ? (cols[idxAp2] || '') : '';
            if (!nombre && !ap1) continue;

            const surnames = [ap1, ap2].filter(Boolean).join(' ');
            const fullName = surnames ? `${surnames}, ${nombre}` : nombre;
            const nre = idxNre !== -1 ? (cols[idxNre] || '') : '';
            const expediente = idxExp !== -1 ? (cols[idxExp] || '') : '';
            const birthDate = idxNac !== -1 ? normalizePlumierBirthDate(cols[idxNac]) : '';
            const groupLabelRaw = (idxGrp !== -1 && cols[idxGrp]) ? cols[idxGrp] : '';

            alumnos.push({ fullName, nre, expediente, birthDate, groupLabelRaw });
        }
        return alumnos;
    }

    function migrateStudentRecord(stu) {
        if (!stu || typeof stu !== 'object') return stu;
        if (!stu.daily || typeof stu.daily !== 'object') stu.daily = {};
        if (!stu.homeworkDaily || typeof stu.homeworkDaily !== 'object') stu.homeworkDaily = {};
        if (!stu.materialsDaily || typeof stu.materialsDaily !== 'object') stu.materialsDaily = {};

        Object.keys(stu.daily).forEach(dateIso => {
            const val = stu.daily[dateIso];
            if (val === 'D') {
                stu.daily[dateIso] = 'P';
                stu.homeworkDaily[dateIso] = true;
            } else if (val !== 'P' && val !== 'F' && val !== 'R') {
                stu.daily[dateIso] = 'P';
            }
        });

        // Normalizar entradas falsas o nulas en homeworkDaily / materialsDaily para evitar duplicados o inconsistencias
        Object.keys(stu.homeworkDaily).forEach(dateIso => {
            if (!stu.homeworkDaily[dateIso]) delete stu.homeworkDaily[dateIso];
            else stu.homeworkDaily[dateIso] = true;
        });
        Object.keys(stu.materialsDaily).forEach(dateIso => {
            if (!stu.materialsDaily[dateIso]) delete stu.materialsDaily[dateIso];
            else stu.materialsDaily[dateIso] = true;
        });

        // Recalcular contadores desde los registros diarios si existen fechas registradas (idempotente y exacto)
        const dailyDates = Object.keys(stu.daily);
        const hwDates = Object.keys(stu.homeworkDaily);
        const matDates = Object.keys(stu.materialsDaily);

        if (dailyDates.length > 0) {
            stu.absences = dailyDates.filter(d => stu.daily[d] === 'F').length;
            stu.delays = dailyDates.filter(d => stu.daily[d] === 'R').length;
        } else {
            if (typeof stu.absences !== 'number') stu.absences = 0;
            if (typeof stu.delays !== 'number') stu.delays = 0;
        }

        if (hwDates.length > 0 || dailyDates.length > 0) {
            stu.homeworkFails = hwDates.length;
        } else if (typeof stu.homeworkFails !== 'number') {
            stu.homeworkFails = 0;
        }

        if (matDates.length > 0 || dailyDates.length > 0) {
            stu.materialFails = matDates.length;
        } else if (typeof stu.materialFails !== 'number') {
            stu.materialFails = 0;
        }

        if (typeof stu.positives !== 'number') stu.positives = 0;
        if (stu.groupHistory !== undefined && !Array.isArray(stu.groupHistory)) {
            stu.groupHistory = [];
        }
        return stu;
    }

    function migrateAllRostersData(rostersObj) {
        if (!rostersObj || typeof rostersObj !== 'object') return;
        Object.values(rostersObj).forEach(roster => {
            if (roster && Array.isArray(roster.students)) {
                roster.students.forEach(stu => migrateStudentRecord(stu));
            }
        });
    }

    function findDuplicateStudentInRoster(targetRoster, stu) {
        if (!targetRoster || !Array.isArray(targetRoster.students) || !stu) return null;
        const stuNre = String(stu.nre || '').trim().toLowerCase();
        const stuId = String(stu.id || '').trim();
        const stuExp = String(stu.expediente || '').trim().toLowerCase();
        const stuBirth = String(stu.birthDate || '').trim();
        const stuName = String(stu.name || '').trim().toLowerCase();

        // 1. Preferentemente por NRE cuando esté disponible
        if (stuNre) {
            const byNre = targetRoster.students.find(s => String(s.nre || '').trim().toLowerCase() === stuNre);
            if (byNre) return { reason: `Ya existe en el grupo de destino un alumno con el mismo NRE (${stu.nre}): ${byNre.name}.`, student: byNre };
        }

        // 2. Identificador interno exacto
        if (stuId) {
            const byId = targetRoster.students.find(s => String(s.id || '').trim() === stuId);
            if (byId) return { reason: `Este alumno ya se encuentra registrado en el grupo de destino (${byId.name}).`, student: byId };
        }

        // 3. Expediente (si ambos lo tienen)
        if (stuExp) {
            const byExp = targetRoster.students.find(s => String(s.expediente || '').trim().toLowerCase() === stuExp);
            if (byExp) return { reason: `Ya existe en el grupo de destino un alumno con el mismo número de expediente (${stu.expediente}): ${byExp.name}.`, student: byExp };
        }

        // 4. Coincidencia exacta de nombre + fecha de nacimiento (evita falsos positivos entre homónimos con distinta fecha de nacimiento)
        if (stuName && stuBirth) {
            const byNameAndBirth = targetRoster.students.find(s =>
                String(s.name || '').trim().toLowerCase() === stuName &&
                String(s.birthDate || '').trim() === stuBirth
            );
            if (byNameAndBirth) {
                return { reason: `Ya existe en el grupo de destino un alumno con el mismo nombre y fecha de nacimiento (${byNameAndBirth.name}).`, student: byNameAndBirth };
            }
        }

        // 5. Si ninguno tiene NRE, expediente ni fecha de nacimiento diferenciadora, comprobar homónimo exacto sin datos que los distingan
        if (!stuNre && !stuExp && stuName) {
            const sameNameCandidate = targetRoster.students.find(s => {
                if (String(s.name || '').trim().toLowerCase() !== stuName) return false;
                const candNre = String(s.nre || '').trim();
                const candExp = String(s.expediente || '').trim();
                const candBirth = String(s.birthDate || '').trim();
                if (candNre || candExp) return false;
                if (stuBirth && candBirth && stuBirth !== candBirth) return false;
                return true;
            });
            if (sameNameCandidate) {
                return { reason: `Posible duplicado: ya existe "${sameNameCandidate.name}" en el grupo de destino sin NRE/expediente diferenciador.`, student: sameNameCandidate };
            }
        }

        return null;
    }

    const api = {
        formatearFechaPlumier,
        construirUrlPlumier,
        normalizePlumierBirthDate,
        formatBirthDateDisplay,
        calculateAgeFromIso,
        extractStudentSortKey,
        compareStudentsBySurname,
        getSortedStudentsCopy,
        getStudentInitials,
        getStudentAttendanceStatus,
        getStudentHomeworkFlag,
        getStudentMaterialFlag,
        construirCSVAlumnos,
        construirCSVHistorialAlumnos,
        parseCSVPlumierAlumnado,
        migrateStudentRecord,
        migrateAllRostersData,
        findDuplicateStudentInRoster
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.StudentUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
