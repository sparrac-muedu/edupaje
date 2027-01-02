        
        function paintAppVersion() {
            const label = document.getElementById('app-version-label');
            if (label) label.textContent = `EduPaje v${APP_VERSION} PWA`;
        }
        
        function escapeHTML(str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function valorJSParaAtributo(valor) {
            const json = JSON.stringify(valor === undefined ? null : valor)
                .replace(/\u2028/g, '\\u2028')
                .replace(/\u2029/g, '\\u2029');
            return escapeHTML(json);
        }

        function generarIdUnico() {
            if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
                return crypto.randomUUID();
            }
            return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        }

        function buildDeterministicSlotId(day, start, indexFallback = 0) {
            return ScheduleUtils.buildDeterministicSlotId(day, start, indexFallback);
        }

        const DEFAULT_SETTINGS = {
            plumierUrl: 'https://profesores.murciaeduca.es/GICWeb/skips.ctrl',
            redarUrl: 'https://iesjuandelaciervatotana.redar.es/',
            classroomUrl: 'https://classroom.google.com/',
            notificationsEnabled: false,
            theme: 'dark',
            sidebarCollapsed: false
        };

        const DEFAULT_SCHEDULE = [
            // LUNES
            { id: 'slot-Lun-0815', day: 'Lun', start: '08:15', end: '09:10', type: 'class', title: 'Matemáticas', group: 'E2B', room: 'A-12' },
            { id: 'slot-Lun-0910', day: 'Lun', start: '09:10', end: '10:05', type: 'class', title: 'Historia', group: 'E4C', room: 'B-08' },
            { id: 'slot-Lun-1005', day: 'Lun', start: '10:05', end: '10:25', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Lun-1025', day: 'Lun', start: '10:25', end: '11:20', type: 'class', title: 'Física', group: 'B1A', room: 'B-15' },
            { id: 'slot-Lun-1120', day: 'Lun', start: '11:20', end: '12:15', type: 'guard', title: 'Guardia', group: 'Guardia de aula', room: '' },
            { id: 'slot-Lun-1215', day: 'Lun', start: '12:15', end: '12:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Lun-1230', day: 'Lun', start: '12:30', end: '13:25', type: 'class', title: 'Literatura', group: 'E3D', room: 'A-06' },
            { id: 'slot-Lun-1325', day: 'Lun', start: '13:25', end: '14:20', type: 'free', title: 'Libre', group: '', room: '' },
            { id: 'slot-Lun-1420', day: 'Lun', start: '14:20', end: '15:15', type: 'free', title: 'Libre', group: '', room: '' },

            // MARTES
            { id: 'slot-Mar-0815', day: 'Mar', start: '08:15', end: '09:10', type: 'class', title: 'Historia', group: 'E4C', room: 'B-08' },
            { id: 'slot-Mar-0910', day: 'Mar', start: '09:10', end: '10:05', type: 'class', title: 'Física', group: 'B1A', room: 'B-15' },
            { id: 'slot-Mar-1005', day: 'Mar', start: '10:05', end: '10:25', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Mar-1025', day: 'Mar', start: '10:25', end: '11:20', type: 'class', title: 'Matemáticas', group: 'E2B', room: 'A-12' },
            { id: 'slot-Mar-1120', day: 'Mar', start: '11:20', end: '12:15', type: 'meeting', title: 'Reunión de departamento', group: 'Departamento docente', room: 'Sala de profesores' },
            { id: 'slot-Mar-1215', day: 'Mar', start: '12:15', end: '12:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Mar-1230', day: 'Mar', start: '12:30', end: '13:25', type: 'class', title: 'Literatura', group: 'E3D', room: 'A-06' },
            { id: 'slot-Mar-1325', day: 'Mar', start: '13:25', end: '14:20', type: 'free', title: 'Libre', group: '', room: '' },
            { id: 'slot-Mar-1420', day: 'Mar', start: '14:20', end: '15:15', type: 'free', title: 'Libre', group: '', room: '' },

            // MIÉRCOLES
            { id: 'slot-Mié-0815', day: 'Mié', start: '08:15', end: '09:10', type: 'free', title: 'Libre', group: '', room: '' },
            { id: 'slot-Mié-0910', day: 'Mié', start: '09:10', end: '10:05', type: 'meeting', title: 'Coordinación de tutorías', group: 'Equipo de tutores', room: 'Sala de reuniones' },
            { id: 'slot-Mié-1005', day: 'Mié', start: '10:05', end: '10:25', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Mié-1025', day: 'Mié', start: '10:25', end: '11:20', type: 'class', title: 'Literatura', group: 'E3D', room: 'A-06' },
            { id: 'slot-Mié-1120', day: 'Mié', start: '11:20', end: '12:15', type: 'class', title: 'Matemáticas', group: 'E2B', room: 'A-12' },
            { id: 'slot-Mié-1215', day: 'Mié', start: '12:15', end: '12:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Mié-1230', day: 'Mié', start: '12:30', end: '13:25', type: 'class', title: 'Física', group: 'B1A', room: 'B-15' },
            { id: 'slot-Mié-1325', day: 'Mié', start: '13:25', end: '14:20', type: 'class', title: 'Historia', group: 'E4C', room: 'B-08' },
            { id: 'slot-Mié-1420', day: 'Mié', start: '14:20', end: '15:15', type: 'free', title: 'Libre', group: '', room: '' },

            // JUEVES
            { id: 'slot-Jue-0815', day: 'Jue', start: '08:15', end: '09:10', type: 'class', title: 'Historia', group: 'E4C', room: 'B-08' },
            { id: 'slot-Jue-0910', day: 'Jue', start: '09:10', end: '10:05', type: 'guard', title: 'Guardia', group: 'Guardia de aula', room: '' },
            { id: 'slot-Jue-1005', day: 'Jue', start: '10:05', end: '10:25', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Jue-1025', day: 'Jue', start: '10:25', end: '11:20', type: 'class', title: 'Literatura', group: 'E3D', room: 'A-06' },
            { id: 'slot-Jue-1120', day: 'Jue', start: '11:20', end: '12:15', type: 'meeting', title: 'Reunión de equipo docente', group: 'Equipo docente E2B', room: 'Sala de reuniones' },
            { id: 'slot-Jue-1215', day: 'Jue', start: '12:15', end: '12:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Jue-1230', day: 'Jue', start: '12:30', end: '13:25', type: 'class', title: 'Tutoría', group: 'E2B', room: 'A-12' },
            { id: 'slot-Jue-1325', day: 'Jue', start: '13:25', end: '14:20', type: 'free', title: 'Libre', group: '', room: '' },
            { id: 'slot-Jue-1420', day: 'Jue', start: '14:20', end: '15:15', type: 'free', title: 'Libre', group: '', room: '' },

            // VIERNES
            { id: 'slot-Vie-0815', day: 'Vie', start: '08:15', end: '09:10', type: 'class', title: 'Literatura', group: 'E3D', room: 'A-06' },
            { id: 'slot-Vie-0910', day: 'Vie', start: '09:10', end: '10:05', type: 'meeting', title: 'Atención a familias', group: 'Tutoría E2B', room: 'Sala de reuniones' },
            { id: 'slot-Vie-1005', day: 'Vie', start: '10:05', end: '10:25', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Vie-1025', day: 'Vie', start: '10:25', end: '11:20', type: 'guard', title: 'Guardia', group: 'Guardia de aula', room: '' },
            { id: 'slot-Vie-1120', day: 'Vie', start: '11:20', end: '12:15', type: 'class', title: 'Matemáticas', group: 'E2B', room: 'A-12' },
            { id: 'slot-Vie-1215', day: 'Vie', start: '12:15', end: '12:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { id: 'slot-Vie-1230', day: 'Vie', start: '12:30', end: '13:25', type: 'meeting', title: 'Preparación de materiales', group: 'Departamento docente', room: 'Sala de profesores' },
            { id: 'slot-Vie-1325', day: 'Vie', start: '13:25', end: '14:20', type: 'class', title: 'Física', group: 'B1A', room: 'B-15' },
            { id: 'slot-Vie-1420', day: 'Vie', start: '14:20', end: '15:15', type: 'free', title: 'Libre', group: '', room: '' }
        ];

        const DEFAULT_SCHOOL_CALENDAR = [
            { date: '2026-10-12', type: 'holiday', title: 'Fiesta Nacional de España' },
            { date: '2026-11-02', type: 'holiday', title: 'Día no lectivo (Todos los Santos)' },
            { date: '2026-12-07', type: 'holiday', title: 'Día no lectivo · Puente Constitución' },
            { date: '2026-12-08', type: 'holiday', title: 'Inmaculada Concepción' },
            { date: '2026-12-16', type: 'eval', title: 'Sesiones 1.ª Evaluación' },
            { date: '2026-12-23', type: 'holiday', title: 'Inicio Vacaciones de Navidad' },
            { date: '2026-12-24', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2026-12-25', type: 'holiday', title: 'Navidad' },
            { date: '2026-12-28', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2026-12-29', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2026-12-30', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2026-12-31', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2027-01-01', type: 'holiday', title: 'Año Nuevo' },
            { date: '2027-01-04', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2027-01-05', type: 'holiday', title: 'Vacaciones de Navidad' },
            { date: '2027-01-06', type: 'holiday', title: 'Epifanía del Señor' },
            { date: '2027-03-17', type: 'eval', title: 'Sesiones 2.ª Evaluación' },
            { date: '2027-03-19', type: 'holiday', title: 'San José · Festivo escolar' },
            { date: '2027-03-22', type: 'holiday', title: 'Vacaciones Semana Santa' },
            { date: '2027-03-23', type: 'holiday', title: 'Vacaciones Semana Santa' },
            { date: '2027-03-24', type: 'holiday', title: 'Vacaciones Semana Santa' },
            { date: '2027-03-25', type: 'holiday', title: 'Jueves Santo' },
            { date: '2027-03-26', type: 'holiday', title: 'Viernes Santo' },
            { date: '2027-05-01', type: 'holiday', title: 'Fiesta del Trabajo' },
            { date: '2027-06-09', type: 'holiday', title: 'Día de la Región de Murcia' },
            { date: '2027-06-22', type: 'eval', title: 'Evaluación Final Ordinaria' }
        ];

        let state = {
            schedule: [],
            settings: { ...DEFAULT_SETTINGS },
            overrides: {},
            overridesDate: '',
            tasks: {},
            pendingTasks: [],
            sessionLogs: {},
            rosters: {},
            appointments: [],
            calendarEvents: [],
            gradeConfigs: {},
            gradeActivities: [],
            gradeValues: {},
            curriculumLibrary: {},
            curriculumAssignments: {},
            curriculumProgress: {},
            curriculumFrameworks: {},
            calendarViewDate: new Date(),
            selectedDay: 'Mar',
            weekOffset: 0,
            lastSyncedRealDay: null,
            lastRenderedMinuteKey: '',
            layoutView: 'day',
            agendaSubView: 'calendar',
            eventsListFilter: 'upcoming',
            calendarSelectedDate: '',
            appointmentListFilter: 'upcoming',
            taskListFilter: 'pending',
            activeStudentProfile: null,
            activeGradeEntry: null,
            editingGradeActivityId: null,
            studentProfileTab: 'logs',
            isDemoMode: false,
            demoMinutes: 637,
            lastSaveOk: true,
            lastSavedAt: null,
            lastExportAt: null,
            localSaveErrorNotified: false,
            activeOverrideId: null,
            activeRosterGroupKey: null,
            activeRosterDateIso: '',
            rosterSearchQuery: '',
            rosterFilterMode: 'all',
            editingNoteStudentId: null,
            selectedGroupViewKey: null,
            selectedGradeSubjectFilter: 'all',
            groupsAttendanceDate: '',
            groupsSearchQuery: '',
            groupsFilterMode: 'all',
            editingViewNoteStudentId: null,
            groupsSubView: 'list',
            groupsImportMenuOpen: false,
            groupsExportMenuOpen: false,
            classroomMenuOpen: false,
            apptSelectedStudents: [],
            apptSuggestionItems: [],
            apptSuggestionActive: -1,
            apptProfileMenuOpen: false,
            groupsOnlyListing: false,
            groupsNonLectivoOverride: false,
            curriculumFilter: '',
            moreViewsMenuOpen: false,
            themeMenuOpen: false,
            notifiedSessions: {},
            deferredInstallPrompt: null,
            waitingServiceWorker: null
        };

        const DAY_NAMES_FULL = {
            'Lun': 'LUNES',
            'Mar': 'MARTES',
            'Mié': 'MIÉRCOLES',
            'Jue': 'JUEVES',
            'Vie': 'VIERNES'
        };

        // ==================== CURRÍCULO (fase A, preparada para fase B) ====================
        const CURRICULUM_SUB_VIEWS = ['competences', 'criteria', 'knowledge', 'tracking'];



















        function registerServiceWorker() {
            if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
                navigator.serviceWorker.register('./sw.js')
                    .then((reg) => {
                        if (reg.waiting) showPWAUpdateBanner(reg.waiting);
                        reg.addEventListener('updatefound', () => {
                            const newWorker = reg.installing;
                            if (!newWorker) return;
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    showPWAUpdateBanner(newWorker);
                                }
                            });
                        });
                    })
                    .catch(err => console.warn('Aviso Service Worker:', err));

                let refreshing = false;
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                    if (refreshing) return;
                    refreshing = true;
                    window.location.reload();
                });
            }
        }

        function showPWAUpdateBanner(worker) {
            state.waitingServiceWorker = worker;
            const banner = document.getElementById('pwa-update-banner');
            if (banner) {
                banner.classList.remove('hidden');
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }
        }

        function applyPWAUpdate() {
            if (state.waitingServiceWorker) {
                state.waitingServiceWorker.postMessage({ type: 'SKIP_WAITING' });
            } else {
                window.location.reload();
            }
        }

        function setupInstallPrompt() {
            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                state.deferredInstallPrompt = e;
                const headerBtn = document.getElementById('btn-install-header');
                const modalCard = document.getElementById('pwa-install-card');
                if (headerBtn) {
                    headerBtn.classList.remove('hidden');
                    headerBtn.classList.add('inline-flex');
                }
                if (modalCard) modalCard.classList.remove('hidden');
            });

            window.addEventListener('appinstalled', () => {
                state.deferredInstallPrompt = null;
                const headerBtn = document.getElementById('btn-install-header');
                const modalCard = document.getElementById('pwa-install-card');
                if (headerBtn) headerBtn.classList.add('hidden');
                if (modalCard) modalCard.classList.add('hidden');
                showToast('EduPaje instalada correctamente');
            });
        }

        async function triggerPWAInstall() {
            if (!state.deferredInstallPrompt) {
                openModal('modal-settings');
                return;
            }
            state.deferredInstallPrompt.prompt();
            const { outcome } = await state.deferredInstallPrompt.userChoice;
            if (outcome === 'accepted') state.deferredInstallPrompt = null;
        }

        function getTodayDateKey() {
            const now = new Date();
            return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        }

        function toDateKey(date) {
            return ScheduleUtils.toDateKey(date);
        }

        function getMondayOfDate(date) {
            return ScheduleUtils.getMondayOfDate(date);
        }

        function esDiaNoLectivo(isoDate) {
            if (!isoDate) return false;
            const d = new Date(`${isoDate}T00:00:00`);
            const day = d.getDay();
            if (day === 0 || day === 6) return true;
            return (state.calendarEvents || []).some(ev => ev.date === isoDate && ev.type === 'holiday');
        }

        function getMotivoNoLectivo(isoDate) {
            if (!isoDate) return '';
            const festivo = (state.calendarEvents || []).find(ev => ev.date === isoDate && ev.type === 'holiday');
            if (festivo) return festivo.title;
            const day = new Date(`${isoDate}T00:00:00`).getDay();
            if (day === 6) return 'Sábado';
            if (day === 0) return 'Domingo';
            return '';
        }

        function abrirSelectorFecha(input) {
            if (!input) return;
            if (typeof input.showPicker === 'function') input.showPicker();
            else input.click();
        }

        function resolverDiaRealParaVista() {
            const dayMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };
            const jsDay = new Date().getDay();
            return { dayLabel: dayMap[jsDay] || 'Vie', weekOffset: 0, esFinDeSemana: !dayMap[jsDay] };
        }

        function esFechaVistaNoLectiva(isoDate) {
            if (esDiaNoLectivo(isoDate)) return true;
            const diaReal = resolverDiaRealParaVista();
            return diaReal.esFinDeSemana
                && (state.weekOffset || 0) === 0
                && state.selectedDay === diaReal.dayLabel
                && esDiaNoLectivo(getTodayDateKey());
        }

        function textoProximoDiaLectivo(fromDate = new Date()) {
            const proximo = findNextSchoolDay(fromDate);
            const dias = ScheduleUtils.contarDiasEntreFechas(getTodayDateKey(), proximo.isoDate);
            return `Lectivo: En ${dias} ${dias === 1 ? 'día' : 'días'}`;
        }

        function tooltipProximoDiaLectivo(fromDate = new Date()) {
            const proximo = findNextSchoolDay(fromDate);
            const [y, m, d] = proximo.isoDate.split('-').map(Number);
            const fecha = new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
            return `Próximo día lectivo: ${fecha}`;
        }

        function findNextSchoolDay(fromDate = new Date()) {
            return ScheduleUtils.findNextSchoolDay(fromDate, state.calendarEvents || []);
        }

        function moverFechaGrupo(delta) {
            const base = state.groupsAttendanceDate || getTodayDateKey();
            const d = new Date(`${base}T00:00:00`);
            d.setDate(d.getDate() + delta);
            setGroupsAttendanceDate(toDateKey(d));
        }

        function irProximoDiaLectivo() {
            const base = state.groupsAttendanceDate || getTodayDateKey();
            const d = new Date(`${base}T00:00:00`);
            d.setDate(d.getDate() + 1);
            const proximo = findNextSchoolDay(d);
            setGroupsAttendanceDate(proximo.isoDate);
        }

        function irDiaLectivoAnterior() {
            const base = state.groupsAttendanceDate || getTodayDateKey();
            const d = new Date(`${base}T00:00:00`);
            for (let i = 0; i < 60; i++) {
                d.setDate(d.getDate() - 1);
                const iso = toDateKey(d);
                if (!esDiaNoLectivo(iso)) {
                    setGroupsAttendanceDate(iso);
                    return;
                }
            }
        }
        
        function getDateForSelectedWeekday(dayLabel) {
            const targetIdxMap = { 'Lun': 1, 'Mar': 2, 'Mié': 3, 'Jue': 4, 'Vie': 5 };
            const targetIdx = targetIdxMap[dayLabel];
            const now = new Date();
            if (!targetIdx) return getTodayDateKey();
            const monday = getMondayOfDate(now);
            const targetDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + (targetIdx - 1) + (state.weekOffset || 0) * 7);
            return toDateKey(targetDate);
        }

        function formatViewingDate(isoDate) {
            const [y, m, d] = isoDate.split('-').map(Number);
            const texto = new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
            return texto.charAt(0).toUpperCase() + texto.slice(1);
        }

        function checkDailyOverrideExpiration() {
            const todayKey = getTodayDateKey();
            if (state.overridesDate && state.overridesDate !== todayKey) {
                state.overrides = {};
                state.overridesDate = todayKey;
                saveToStorage();
            }
        }

        const BackupUtilsRef = (typeof BackupUtils !== 'undefined') ? BackupUtils : null;
        function esObjetoPlano(valor) {
            return BackupUtilsRef ? BackupUtilsRef.esObjetoPlano(valor) : (typeof valor === 'object' && valor !== null && !Array.isArray(valor));
        }
        function esTextoSimple(valor) { return BackupUtilsRef ? BackupUtilsRef.esTextoSimple(valor) : typeof valor === 'string'; }
        function esNumeroSeguro(valor) { return typeof valor === 'number' && Number.isFinite(valor); }
        function esFechaISOValida(valor) { return esTextoSimple(valor) && /^\d{4}-\d{2}-\d{2}$/.test(valor); }
















        const TEMAS = [
            { id: 'light', etiqueta: 'Claro', icono: 'sun', colorMeta: '#F8FAFC' },
            { id: 'sepia', etiqueta: 'Papel', icono: 'scroll', colorMeta: '#F4EFE6' },
            { id: 'dim', etiqueta: 'Suave', icono: 'contrast', colorMeta: '#151C28' },
            { id: 'dark', etiqueta: 'Oscuro', icono: 'moon', colorMeta: '#090A0C' }
        ];

        function normalizarTema(tema) {
            return TEMAS.some(t => t.id === tema) ? tema : 'dark';
        }

        function toggleThemeMenu(forceOpen) {
            const menu = document.getElementById('theme-menu');
            const btn = document.getElementById('btn-theme');
            if (!menu) return;
            const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !nextOpen);
            if (btn) btn.setAttribute('aria-expanded', String(nextOpen));
            state.themeMenuOpen = nextOpen;
        }

        function actualizarSelectorTema(tema) {
            const info = TEMAS.find(t => t.id === tema) || TEMAS[3];
            const claseActiva = 'theme-option w-10 h-10 sm:w-full sm:h-auto flex items-center justify-center sm:justify-start gap-2 sm:px-3 sm:py-2 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-colors';
            const claseInactiva = 'theme-option w-10 h-10 sm:w-full sm:h-auto flex items-center justify-center sm:justify-start gap-2 sm:px-3 sm:py-2 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-[#1A1D24] transition-colors';
            document.querySelectorAll('[data-theme-option]').forEach(opcion => {
                const esActiva = opcion.dataset.themeOption === tema;
                opcion.className = esActiva ? claseActiva : claseInactiva;
                opcion.setAttribute('aria-checked', String(esActiva));
            });
            const icono = document.getElementById('theme-current-icon');
            if (icono) icono.setAttribute('data-lucide', info.icono);
            const btn = document.getElementById('btn-theme');
            if (btn) {
                btn.title = `Tema: ${info.etiqueta}`;
                btn.setAttribute('aria-label', `Elegir tema (actual: ${info.etiqueta})`);
            }
            if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') lucide.createIcons();
        }

        function applyTheme(tema) {
            const theme = normalizarTema(tema);
            const htmlEl = document.documentElement;
            const metaThemeColor = document.querySelector('meta[name="theme-color"]');
            const info = TEMAS.find(t => t.id === theme);
            htmlEl.setAttribute('data-theme', theme);
            htmlEl.classList.toggle('dark', theme === 'dark' || theme === 'dim');
            if (metaThemeColor) metaThemeColor.setAttribute('content', info.colorMeta);
            actualizarSelectorTema(theme);
        }

        function setTheme(tema) {
            const theme = normalizarTema(tema);
            state.settings.theme = theme;
            applyTheme(theme);
            toggleThemeMenu(false);
            saveToStorage();
            const info = TEMAS.find(t => t.id === theme);
            showToast(`Tema ${info.etiqueta} activado`);
        }

        function applySidebarCollapsedState() {
            const grid = document.getElementById('workspace-grid');
            const button = document.getElementById('btn-toggle-sidebar');
            const collapseIcon = document.getElementById('icon-sidebar-collapse');
            const expandIcon = document.getElementById('icon-sidebar-expand');
            const isCollapsed = Boolean(state.settings.sidebarCollapsed);

            if (grid) grid.classList.toggle('sidebar-collapsed', isCollapsed);
            if (collapseIcon) collapseIcon.classList.toggle('hidden', isCollapsed);
            if (expandIcon) expandIcon.classList.toggle('hidden', !isCollapsed);
            if (button) {
                const label = isCollapsed ? 'Mostrar panel izquierdo' : 'Contraer panel izquierdo';
                button.title = label;
                button.setAttribute('aria-label', label);
            }
        }

        function toggleLeftSidebar() {
            state.settings.sidebarCollapsed = !state.settings.sidebarCollapsed;
            saveToStorage();
            applySidebarCollapsedState();
            showToast(state.settings.sidebarCollapsed ? 'Panel izquierdo contraído' : 'Panel izquierdo mostrado');
        }

        const MOBILE_CLOCK_COLLAPSED_KEY = 'edupaje_mobile_clock_collapsed';

        function esRelojMovilColapsado() {
            try {
                return localStorage.getItem(MOBILE_CLOCK_COLLAPSED_KEY) === '1';
            } catch (e) {
                return false;
            }
        }

        function aplicarModoRelojMovil() {
            const colapsado = esRelojMovilColapsado();
            const fila = document.getElementById('mobile-clock-row');
            const marca = document.getElementById('mobile-brand-clock');
            const chevron = document.getElementById('mobile-clock-chevron');
            const boton = document.getElementById('btn-mobile-clock-toggle');
            if (fila) fila.classList.toggle('mobile-clock-collapsed', colapsado);
            if (marca) marca.classList.toggle('hidden', !colapsado);
            if (chevron) chevron.classList.toggle('mobile-clock-chevron-collapsed', colapsado);
            if (boton) {
                boton.classList.toggle('mobile-clock-collapsed', colapsado);
                const etiqueta = colapsado ? 'Mostrar reloj compacto' : 'Contraer reloj compacto';
                boton.title = etiqueta;
                boton.setAttribute('aria-label', etiqueta);
                boton.setAttribute('aria-expanded', colapsado ? 'false' : 'true');
            }
        }

        function toggleMobileClock() {
            if (window.innerWidth >= 768) return;
            const colapsado = !esRelojMovilColapsado();
            try {
                localStorage.setItem(MOBILE_CLOCK_COLLAPSED_KEY, colapsado ? '1' : '0');
            } catch (e) {
                // La preferencia es solo visual; no bloquear el cambio
            }
            aplicarModoRelojMovil();
        }

        function timeToMinutes(timeStr) {
            return ScheduleUtils.timeToMinutes(timeStr);
        }

        function minutesToTime(totalMins) {
            return ScheduleUtils.minutesToTime(totalMins);
        }

        function getCurrentMinutesAndTime() {
            if (state.isDemoMode) return { minutes: state.demoMinutes, timeStr: minutesToTime(state.demoMinutes) };
            const now = new Date();
            const mins = now.getHours() * 60 + now.getMinutes();
            return { minutes: mins, timeStr: minutesToTime(mins) };
        }

        function updateRealDateText() {
            const dateStr = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
            const el = document.getElementById('real-date-text');
            if (el) el.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        }

        function actualizarRelojMovil(timeStr) {
            const diasCortos = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            const mesesCortos = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
            const ahora = new Date();
            const fechaCorta = `${diasCortos[ahora.getDay()]}, ${ahora.getDate()} de ${meses[ahora.getMonth()]}`;
            const fechaMarca = `${diasCortos[ahora.getDay()]} ${ahora.getDate()} ${mesesCortos[ahora.getMonth()]}`;
            const modoTexto = state.isDemoMode ? 'Demo' : 'En vivo';
            const cuentaAtras = (document.getElementById('next-event-countdown')?.textContent || '')
                .replace(/^Lectivo:\s*/, '');
            const estadoClases = state.isDemoMode
                ? 'px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/80 text-[#2563EB] dark:text-[#3B82F6] border border-blue-200 dark:border-blue-800/50 flex items-center gap-1.5 shrink-0 tabular-nums'
                : 'px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/80 text-[#16A34A] dark:text-[#22C55E] border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1.5 shrink-0 tabular-nums';
            const pildoraClases = state.isDemoMode
                ? 'mt-1 inline-flex md:hidden items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/80 text-[#2563EB] dark:text-[#3B82F6] border border-blue-200 dark:border-blue-800/50 tabular-nums'
                : 'mt-1 inline-flex md:hidden items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/80 text-[#16A34A] dark:text-[#22C55E] border border-emerald-200 dark:border-emerald-800/50 tabular-nums';
            const puntoClases = state.isDemoMode
                ? 'w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]'
                : 'w-1.5 h-1.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E] animate-pulse';

            const setText = (id, texto) => {
                const el = document.getElementById(id);
                if (el) el.textContent = texto;
            };
            setText('mobile-clock-time', timeStr);
            setText('mobile-clock-date', fechaCorta);
            setText('mobile-clock-mode', modoTexto);
            setText('mobile-clock-countdown', cuentaAtras);
            setText('mobile-brand-date', fechaMarca);
            setText('mobile-brand-time', timeStr);
            setText('mobile-clock-pill-mode', modoTexto);

            const estado = document.getElementById('mobile-clock-status');
            if (estado) estado.className = estadoClases;
            const pildora = document.getElementById('mobile-clock-pill');
            if (pildora) pildora.className = pildoraClases;
            const punto = document.getElementById('mobile-clock-dot');
            if (punto) punto.className = puntoClases;
            const puntoPildora = document.getElementById('mobile-clock-pill-dot');
            if (puntoPildora) puntoPildora.className = puntoClases;

            const sidebar = document.getElementById('left-sidebar');
            if (sidebar) sidebar.classList.toggle('mobile-demo-visible', Boolean(state.isDemoMode));
            aplicarModoRelojMovil();
        }




        function syncRealTimeDayIfNeeded(force = false) {
            const dayMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };
            const currentRealDay = dayMap[new Date().getDay()] || null;
            if (force || state.lastSyncedRealDay !== currentRealDay) {
                const diaReal = resolverDiaRealParaVista();
                state.selectedDay = diaReal.dayLabel;
                state.weekOffset = diaReal.weekOffset;
                state.lastSyncedRealDay = currentRealDay;
            }
        }
















        async function copiarAlPortapapeles(texto) {
            if (navigator.clipboard?.writeText && window.isSecureContext) {
                try {
                    await navigator.clipboard.writeText(texto);
                    return true;
                } catch (_) {
                    // Si la API moderna falla, se intenta el método clásico.
                }
            }
            const activoPrevio = document.activeElement;
            const temporal = document.createElement('textarea');
            temporal.value = texto;
            temporal.setAttribute('readonly', '');
            temporal.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
            document.body.appendChild(temporal);
            try {
                temporal.select();
                return document.execCommand('copy');
            } catch (e) {
                console.warn('No se pudo copiar al portapapeles', e);
                return false;
            } finally {
                temporal.remove();
                if (activoPrevio && typeof activoPrevio.focus === 'function') activoPrevio.focus();
            }
        }

        async function avisarCopiaNRE(nre) {
            const copiado = await copiarAlPortapapeles(nre);
            showToast(copiado ? `NRE ${nre} copiado` : 'No se pudo copiar el NRE');
        }




        function formatShortLogDate(isoDate) {
            if (!isoDate || isoDate.length < 10) return '';
            return `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}`;
        }

        function formatearFechaPlumier(isoDate) {
            return StudentUtils.formatearFechaPlumier(isoDate);
        }























        function downloadCSVTemplate() {
            const csvContent = ScheduleUtils.construirCSVHorario(DEFAULT_SCHEDULE);

            triggerDownload(
                csvContent,
                'edupaje_horario_plantilla.csv',
                'text/csv;charset=utf-8;'
            );

            showToast('Plantilla CSV descargada');
        }











        function getExportTime() {
            const now = new Date();
            return String(now.getHours()).padStart(2, '0') +
                   String(now.getMinutes()).padStart(2, '0');
        }

        function triggerDownload(content, filename, mimeType) {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        }

        function saveSettings() {
            const pUrl = document.getElementById('setting-plumier-url').value.trim();
            const rUrl = document.getElementById('setting-redar-url').value.trim();
            const cUrl = document.getElementById('setting-classroom-url').value.trim();
            if (pUrl) state.settings.plumierUrl = pUrl;
            if (rUrl) state.settings.redarUrl = rUrl;
            if (cUrl) state.settings.classroomUrl = cUrl;
            saveToStorage();
            closeModal('modal-settings');
            showToast('Enlaces guardados');
        }



        function selectDay(day) {
            state.selectedDay = day;
            updateRealDateText();
            updateUI(true);
        }

        function toggleMoreViewsMenu(forceOpen) {
            const menu = document.getElementById('more-views-menu');
            const btn = document.getElementById('btn-view-more');
            if (!menu) return;
            const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !nextOpen);
            if (btn) btn.setAttribute('aria-expanded', String(nextOpen));
            state.moreViewsMenuOpen = nextOpen;
        }

        function selectMoreView(view) {
            toggleMoreViewsMenu(false);
            setLayoutView(view);
        }

        function setLayoutView(view, shouldUpdate = true) {
            state.layoutView = view;
            const btnDay = document.getElementById('btn-view-day');
            const btnWeek = document.getElementById('btn-view-week');
            const btnCalendar = document.getElementById('btn-view-calendar');
            const btnGroups = document.getElementById('btn-view-groups');
            const btnCurriculum = document.getElementById('btn-view-curriculum');
            const btnMore = document.getElementById('btn-view-more');
            const btnMoreWeek = document.getElementById('btn-view-more-week');
            const btnMoreCurriculum = document.getElementById('btn-view-more-curriculum');
            const dayControlsBar = document.getElementById('day-controls-bar');
            const dayNav = document.getElementById('day-selector-nav');
            const scheduleContainer = document.getElementById('schedule-container');
            const weekGridContainer = document.getElementById('week-grid-container');
            const calApptsContainer = document.getElementById('calendar-appointments-container');
            const groupsContainer = document.getElementById('groups-roster-container');
            const curriculumContainer = document.getElementById('curriculum-container');

            const activeMobileClass = 'flex-1 md:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all flex items-center justify-center gap-1.5';
            const inactiveMobileClass = 'flex-1 md:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all flex items-center justify-center gap-1.5';
            const activeWeekClass = 'hidden md:flex px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all items-center justify-center gap-1.5';
            const inactiveWeekClass = 'hidden md:flex px-3 py-1.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all items-center justify-center gap-1.5';
            const activeMoreClass = 'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all flex items-center justify-center gap-1.5';
            const inactiveMoreClass = 'px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all flex items-center justify-center gap-1.5';
            const activeMoreItemClass = 'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-colors';
            const inactiveMoreItemClass = 'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-[#191D24] transition-colors';

            if (btnDay) btnDay.className = view === 'day' ? activeMobileClass : inactiveMobileClass;
            if (btnWeek) btnWeek.className = view === 'week' ? activeWeekClass : inactiveWeekClass;
            if (btnCalendar) btnCalendar.className = view === 'calendar' ? activeMobileClass : inactiveMobileClass;
            if (btnGroups) btnGroups.className = view === 'groups' ? activeMobileClass : inactiveMobileClass;
            if (btnCurriculum) btnCurriculum.className = view === 'curriculum' ? activeWeekClass : inactiveWeekClass;
            if (btnMore) btnMore.className = (view === 'week' || view === 'curriculum') ? activeMoreClass : inactiveMoreClass;
            if (btnMoreWeek) btnMoreWeek.className = view === 'week' ? activeMoreItemClass : inactiveMoreItemClass;
            if (btnMoreCurriculum) btnMoreCurriculum.className = view === 'curriculum' ? activeMoreItemClass : inactiveMoreItemClass;

            scheduleContainer.classList.add('hidden');
            weekGridContainer.classList.add('hidden');
            weekGridContainer.classList.remove('grid');
            calApptsContainer.classList.add('hidden');
            calApptsContainer.classList.remove('flex');
            if (groupsContainer) {
                groupsContainer.classList.add('hidden');
                groupsContainer.classList.remove('flex');
            }
            if (curriculumContainer) {
                curriculumContainer.classList.add('hidden');
                curriculumContainer.classList.remove('flex');
            }

            if (view === 'week') {
                if (dayControlsBar) dayControlsBar.classList.remove('hidden');
                // En móvil se oculta el selector de día (la semana ya muestra Lun-Vie); en escritorio se mantiene invisible para conservar el espacio.
                if (dayNav) { dayNav.classList.add('hidden'); dayNav.classList.add('md:grid'); dayNav.classList.add('md:invisible'); }
                weekGridContainer.classList.remove('hidden');
                weekGridContainer.classList.add('grid');
            } else if (view === 'calendar') {
                if (dayControlsBar) dayControlsBar.classList.add('hidden');
                if (!state.calendarSelectedDate) state.calendarSelectedDate = getTodayDateKey();
                calApptsContainer.classList.remove('hidden');
                calApptsContainer.classList.add('flex');
                setAgendaSubView(state.agendaSubView || 'calendar', false);
                renderCalendarModal();
            } else if (view === 'groups') {
                if (dayControlsBar) dayControlsBar.classList.add('hidden');
                if (!state.groupsAttendanceDate) state.groupsAttendanceDate = getTodayDateKey();
                if (groupsContainer) {
                    groupsContainer.classList.remove('hidden');
                    groupsContainer.classList.add('flex');
                }
                renderGroupsView();
            } else if (view === 'curriculum') {
                if (dayControlsBar) dayControlsBar.classList.add('hidden');
                if (curriculumContainer) {
                    curriculumContainer.classList.remove('hidden');
                    curriculumContainer.classList.add('flex');
                }
                renderCurriculumView();
            } else {
                if (dayControlsBar) dayControlsBar.classList.remove('hidden');
                if (dayNav) dayNav.classList.remove('hidden', 'md:grid', 'md:invisible');
                scheduleContainer.classList.remove('hidden');
            }
            toggleMoreViewsMenu(false);
            if (shouldUpdate) updateUI(true);
        }

        function updateUI(force = false) {
            const now = new Date();
            const currentMinuteKey = `${now.toDateString()}-${now.getHours()}:${now.getMinutes()}`;
            if (!force && !state.isDemoMode && currentMinuteKey === state.lastRenderedMinuteKey) return;
            state.lastRenderedMinuteKey = currentMinuteKey;

            const { minutes, timeStr } = getCurrentMinutesAndTime();
            const clockEl = document.getElementById('clock-display');
            if (clockEl) clockEl.textContent = timeStr;

            document.querySelectorAll('.day-tab').forEach(btn => {
                const isSelected = btn.getAttribute('data-day') === state.selectedDay;
                btn.className = isSelected
                    ? 'day-tab py-2 px-3 rounded-full text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white shadow-sm transition-all'
                    : 'day-tab py-2 px-3 rounded-full text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all';
            });

            const viewingDateEl = document.getElementById('viewing-date-label');
            if (viewingDateEl) {
                const iso = getDateForSelectedWeekday(state.selectedDay);
                viewingDateEl.textContent = formatDateWithRelative(iso);
                viewingDateEl.classList.remove('hidden');
            }

            const hoyBtn = document.getElementById('btn-jornada-hoy');
            if (hoyBtn) {
                const isHoyEnVista = (state.weekOffset || 0) === 0
                    && getDateForSelectedWeekday(state.selectedDay) === getTodayDateKey();
                hoyBtn.classList.toggle('opacity-40', isHoyEnVista);
                if (isHoyEnVista) hoyBtn.setAttribute('aria-current', 'date');
                else hoyBtn.removeAttribute('aria-current');
            }



            const notifDot = document.getElementById('notif-dot');
            const notifBadge = document.getElementById('notif-status-badge');
            if (state.settings.notificationsEnabled) {
                if (notifDot) notifDot.classList.remove('hidden');
                if (notifBadge) {
                    notifBadge.textContent = 'Activo';
                    notifBadge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[#16A34A] dark:text-[#22C55E] font-medium';
                }
            } else {
                if (notifDot) notifDot.classList.add('hidden');
                if (notifBadge) {
                    notifBadge.textContent = 'Desactivado';
                    notifBadge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-gray-800 text-[#475569] dark:text-gray-400';
                }
            }

            renderDaySchedule(minutes, timeStr);
            actualizarRelojMovil(timeStr);
            if (state.layoutView === 'week') renderWeekGrid(minutes, timeStr);
            if (state.layoutView === 'calendar') renderCalendarModal();
            if (state.layoutView === 'groups') renderGroupsView();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function getRealTodayStatus(currentMinutes) {
            const dayMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };
            const realTodayName = dayMap[new Date().getDay()];
            if (!realTodayName || esDiaNoLectivo(getTodayDateKey())) return { activeSession: null, nextSession: null };

            const todayIso = getTodayDateKey();
            const todayItems = [
                ...state.schedule.filter(s => s.day === realTodayName).map(s => ({ kind: 'session', start: s.start, end: s.end, data: s })),
                ...getAppointmentsForDate(todayIso).map(a => ({ kind: 'appointment', start: a.start, end: a.end, data: a }))
            ].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

            let activeSession = null;
            let nextSession = null;
            todayItems.forEach(item => {
                const startMins = timeToMinutes(item.start);
                const endMins = timeToMinutes(item.end);
                const summaryObj = item.kind === 'session'
                    ? item.data
                    : {
                        id: item.data.id,
                        type: 'appointment',
                        start: item.data.start,
                        end: item.data.end,
                        title: `Cita · ${item.data.studentName}`,
                        group: item.data.group,
                        room: item.data.room
                    };
                if (currentMinutes >= startMins && currentMinutes < endMins) activeSession = summaryObj;
                else if (startMins > currentMinutes && !nextSession) nextSession = summaryObj;
            });
            return { activeSession, nextSession };
        }




        function checkUpcomingNotifications() {
            if (!state.settings.notificationsEnabled) return;
            if (!('Notification' in window) || Notification.permission !== 'granted') return;
            const dayMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };
            const realToday = dayMap[new Date().getDay()];
            if (!realToday) return;
            const { minutes } = getCurrentMinutesAndTime();
            state.schedule.filter(s => s.day === realToday).forEach(s => {
                const diff = timeToMinutes(s.start) - minutes;
                const key = `${s.day}-${s.id}`;
                if (diff === 5 && !state.notifiedSessions[key]) {
                    state.notifiedSessions[key] = true;
                    saveToStorage();
                    new Notification(`EduPaje · En 5 min: ${s.title}`, {
                        body: `${[s.group, s.room].filter(Boolean).join(' · ')}`,
                        icon: './icon-192.png'
                    });
                }
            });
            getAppointmentsForDate(getTodayDateKey()).forEach(a => {
                const diff = timeToMinutes(a.start) - minutes;
                const key = `appt-${a.id}`;
                if (diff === 5 && !state.notifiedSessions[key]) {
                    state.notifiedSessions[key] = true;
                    saveToStorage();
                    new Notification(`EduPaje · Cita familia en 5 min`, {
                        body: `${a.studentName}${a.group ? ' (' + a.group + ')' : ''}${a.room ? ' · ' + a.room : ''}`,
                        icon: './icon-192.png'
                    });
                }
            });
        }






















        function openModal(modalId) {
            if (modalId === 'modal-calendar') {
                setLayoutView('calendar');
                return;
            }
            const modal = document.getElementById(modalId);
            if (!modal) return;
            if (modalId === 'modal-schedule') {
                resetSessionForm();
                renderModalSessionsList();
            } else if (modalId === 'modal-settings') {
                document.getElementById('setting-plumier-url').value = state.settings.plumierUrl;
                document.getElementById('setting-redar-url').value = state.settings.redarUrl;
                document.getElementById('setting-classroom-url').value = state.settings.classroomUrl || DEFAULT_SETTINGS.classroomUrl;
                const gClientInput = document.getElementById('setting-google-client-id');
                if (gClientInput) gClientInput.value = state.settings.googleClientId || '';
                updateGoogleDriveUI();
                updatePhotosSettingsBadge();
                updateSaveStatusUI();
            }
            modal.classList.remove('hidden');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function closeModal(modalId) {
            const modal = document.getElementById(modalId);
            if (modal) modal.classList.add('hidden');
            if (modalId === 'modal-grade-activity') {
                state.editingGradeActivityId = null;
            }
        }

        function resetToDefaultData() {
            if (!confirm(
                '¿Restaurar el horario de ejemplo?\n\n' +
                'Se sustituirá el horario actual y se eliminarán ' +
                'sus modificaciones temporales.\n\n' +
                'Esta operación no se puede deshacer.'
            )) {
                return;
            }
        
            state.schedule = structuredClone(DEFAULT_SCHEDULE);
            state.overrides = {};
            state.overridesDate = getTodayDateKey();
        
            saveToStorage();
        
            closeModal('modal-schedule');
            updateUI(true);
        
            showToast('Horario de ejemplo restaurado');
        }

        function showToast(message) {
            const container = document.getElementById('toast-container');
            if (!container) return;
            container.innerHTML = `
                <div class="toast-enter bg-[#0F172A] dark:bg-[#1E222A] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl border border-slate-700 dark:border-gray-700 flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#3B82F6]"></span>
                    <span class="min-w-0 break-words">${escapeHTML(message)}</span>
                </div>
            `;
            clearTimeout(window._toastTimer);
            window._toastTimer = setTimeout(() => { container.innerHTML = ''; }, 3000);
        }








































        let jsZipLoadPromise = null;



        const GDRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
        const GDRIVE_SYNC_FILENAME = 'edupaje_sync.json';



        let gisLoadPromise = null;





        // ==========================================
        // MÓDULO DE CITAS CON FAMILIAS (v2.1)
        // ==========================================






        function normalizarBusquedaAlumno(valor) {
            return String(valor || '')
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .toLowerCase().trim();
        }

        function obtenerAlumnosCita() {
            const mapa = new Map();
            Object.entries(state.rosters || {}).forEach(([groupKey, roster]) => {
                (roster.students || []).forEach(stu => {
                    const key = `${groupKey}::${stu.id}`;
                    if (mapa.has(key) || !stu.name) return;
                    mapa.set(key, {
                        groupKey,
                        studentId: stu.id,
                        name: stu.name,
                        group: roster.label || groupKey,
                        nre: stu.nre || ''
                    });
                });
            });
            return Array.from(mapa.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
        }

        function cerrarSugerenciasAlumnoCita() {
            const box = document.getElementById('appt-student-suggestions');
            if (box) box.classList.add('hidden');
            state.apptSuggestionItems = [];
            state.apptSuggestionActive = -1;
        }

        function renderAppointmentStudentSuggestions(query) {
            const box = document.getElementById('appt-student-suggestions');
            if (!box) return;
            const clean = normalizarBusquedaAlumno(query);
            if (!clean) {
                cerrarSugerenciasAlumnoCita();
                return;
            }
            const terminos = clean.split(/\s+/).filter(Boolean);
            const seleccionados = new Set((state.apptSelectedStudents || []).map(r => `${r.groupKey}::${r.studentId}`));
            const items = obtenerAlumnosCita()
                .filter(op => !seleccionados.has(`${op.groupKey}::${op.studentId}`))
                .filter(op => {
                    const nombreNorm = normalizarBusquedaAlumno(op.name);
                    return terminos.every(t => nombreNorm.includes(t));
                })
                .slice(0, 8);
            state.apptSuggestionItems = items;
            state.apptSuggestionActive = -1;
            if (items.length === 0) {
                box.innerHTML = `<div class="px-2.5 py-2 text-[11px] text-[#475569] dark:text-gray-400">Sin coincidencias · puedes escribir el nombre libremente</div>`;
            } else {
                box.innerHTML = items.map((op, i) => `
                    <button type="button" data-appt-option-index="${i}" onclick="seleccionarAlumnoCita(${valorJSParaAtributo(op.groupKey)}, ${valorJSParaAtributo(op.studentId)})" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between gap-2">
                        <span class="min-w-0 text-xs font-semibold text-[#0F172A] dark:text-white truncate">${escapeHTML(op.name)}</span>
                        <span class="text-[10px] text-[#475569] dark:text-gray-400 shrink-0">${escapeHTML(op.group)}</span>
                    </button>
                `).join('');
            }
            box.classList.remove('hidden');
        }

        function onAppointmentStudentInput(nameVal) {
            renderAppointmentStudentSuggestions(nameVal);
        }

        function resaltarSugerenciaAlumnoCita() {
            const box = document.getElementById('appt-student-suggestions');
            if (!box) return;
            box.querySelectorAll('[data-appt-option-index]').forEach(btn => {
                const idx = Number(btn.getAttribute('data-appt-option-index'));
                btn.classList.toggle('bg-slate-100', idx === state.apptSuggestionActive);
            });
        }

        function onAppointmentStudentKeydown(event) {
            const box = document.getElementById('appt-student-suggestions');
            const items = state.apptSuggestionItems || [];
            if (event.key === 'Escape') {
                cerrarSugerenciasAlumnoCita();
                return;
            }
            if (!box || box.classList.contains('hidden') || items.length === 0) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (event.key === 'ArrowDown') {
                    state.apptSuggestionActive = (state.apptSuggestionActive + 1) % items.length;
                } else {
                    state.apptSuggestionActive = state.apptSuggestionActive <= 0 ? items.length - 1 : state.apptSuggestionActive - 1;
                }
                resaltarSugerenciaAlumnoCita();
            } else if (event.key === 'Enter' && state.apptSuggestionActive >= 0) {
                event.preventDefault();
                const item = items[state.apptSuggestionActive];
                seleccionarAlumnoCita(item.groupKey, item.studentId);
            }
        }

        function seleccionarAlumnoCita(groupKey, studentId) {
            const roster = state.rosters?.[groupKey];
            const stu = roster?.students?.find(s => s.id === studentId);
            if (!roster || !stu) return;
            const seleccionados = state.apptSelectedStudents || [];
            if (seleccionados.some(r => r.groupKey === groupKey && r.studentId === studentId)) {
                cerrarSugerenciasAlumnoCita();
                return;
            }
            seleccionados.push({ groupKey, studentId, name: stu.name, group: roster.label || groupKey, nre: stu.nre || '' });
            state.apptSelectedStudents = seleccionados;
            if (seleccionados.length === 1) {
                const groupInput = document.getElementById('appt-group');
                if (groupInput && !groupInput.value.trim()) groupInput.value = roster.label || groupKey;
            }
            const studentInput = document.getElementById('appt-student');
            if (studentInput) studentInput.value = '';
            cerrarSugerenciasAlumnoCita();
            renderAppointmentStudentChips();
            actualizarBotonesCitaMulti();
            if (studentInput) studentInput.focus();
        }

        function quitarAlumnoCita(groupKey, studentId) {
            state.apptSelectedStudents = (state.apptSelectedStudents || [])
                .filter(r => !(r.groupKey === groupKey && r.studentId === studentId));
            cerrarMenuFichasCita();
            renderAppointmentStudentChips();
            actualizarBotonesCitaMulti();
        }

        function renderAppointmentStudentChips() {
            const container = document.getElementById('appt-student-chips');
            if (!container) return;
            container.innerHTML = (state.apptSelectedStudents || []).map(r => `
                <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <span class="min-w-0 truncate">${escapeHTML(r.name)} · ${escapeHTML(r.group)}</span>
                    <button type="button" onclick="quitarAlumnoCita(${valorJSParaAtributo(r.groupKey)}, ${valorJSParaAtributo(r.studentId)})" title="Quitar ${escapeHTML(r.name)}" aria-label="Quitar ${escapeHTML(r.name)}" class="text-amber-600 dark:text-amber-400 hover:text-red-500 leading-none">×</button>
                </span>
            `).join('');
        }

        function actualizarBotonesCitaMulti() {
            const count = (state.apptSelectedStudents || []).length;
            const btnFicha = document.getElementById('appt-btn-ver-ficha');
            const btnVolcar = document.getElementById('appt-btn-volcar-acta');
            if (btnFicha) btnFicha.textContent = count > 1 ? 'Ver fichas' : 'Ver ficha';
            if (btnVolcar) btnVolcar.textContent = count > 1 ? 'Volcar acta a fichas' : 'Volcar acta a ficha del alumno';
            if (count <= 1) cerrarMenuFichasCita();
        }

        function cerrarMenuFichasCita() {
            const menu = document.getElementById('appt-profile-menu');
            const btn = document.getElementById('appt-btn-ver-ficha');
            if (menu) menu.classList.add('hidden');
            if (btn) btn.setAttribute('aria-expanded', 'false');
            state.apptProfileMenuOpen = false;
        }

        function abrirFichaAlumnoCita(groupKey, studentId) {
            cerrarMenuFichasCita();
            openStudentProfileModal(groupKey, studentId);
        }

        document.addEventListener('click', (event) => {
            const sugerencias = document.getElementById('appt-student-suggestions');
            const inputAlumno = document.getElementById('appt-student');
            if (sugerencias && !sugerencias.classList.contains('hidden') && inputAlumno
                && !sugerencias.contains(event.target) && !inputAlumno.contains(event.target)) {
                cerrarSugerenciasAlumnoCita();
            }
            const menuFichas = document.getElementById('appt-profile-menu');
            const btnFichas = document.getElementById('appt-btn-ver-ficha');
            if (state.apptProfileMenuOpen && menuFichas
                && !menuFichas.contains(event.target) && !(btnFichas && btnFichas.contains(event.target))) {
                cerrarMenuFichasCita();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                cerrarSugerenciasAlumnoCita();
                cerrarMenuFichasCita();
            }
        });




        function deleteCurrentAppointment() {
            const editId = document.getElementById('appt-edit-id').value;
            if (!editId) return;
            state.appointments = (state.appointments || []).filter(a => a.id !== editId);
            saveToStorage();
            closeModal('modal-appointment');
            updateUI(true);
            showToast('Cita eliminada');
        }

        function volcarActaAlumnoCita(stu, summary, stamp, dateVal) {
            ensureStudentLogsMigrated(stu);
            stu.logs.unshift({
                id: `stulog-${generarIdUnico()}`,
                date: dateVal,
                type: 'family',
                text: summary
            });
            stu.note = stu.note ? `${stu.note} | ${stamp}` : stamp;
        }

        function syncAppointmentNotesToStudent() {
            const studentName = document.getElementById('appt-student').value.trim();
            const groupName = document.getElementById('appt-group').value.trim();
            const dateVal = document.getElementById('appt-date').value || getTodayDateKey();
            const topic = document.getElementById('appt-topic').value.trim();
            const notes = document.getElementById('appt-notes').value.trim();
            const summary = [topic, notes].filter(Boolean).join(': ');
            const seleccionados = state.apptSelectedStudents || [];
            if ((seleccionados.length === 0 && !studentName) || !summary) {
                showToast('Escribe el motivo o acuerdos antes de volcar el acta');
                return;
            }
            const stamp = `[Cita ${formatShortLogDate(dateVal)}] ${summary}`;
            const volcados = [];
            if (seleccionados.length > 0) {
                seleccionados.forEach(ref => {
                    const stu = state.rosters?.[ref.groupKey]?.students?.find(s => s.id === ref.studentId);
                    if (stu) {
                        volcarActaAlumnoCita(stu, summary, stamp, dateVal);
                        volcados.push(stu.name);
                    }
                });
            } else {
                Object.values(state.rosters || {}).forEach(roster => {
                    if (groupName && roster.label && roster.label.toLowerCase() !== groupName.toLowerCase()) return;
                    const stu = (roster.students || []).find(s => s.name.toLowerCase() === studentName.toLowerCase());
                    if (stu) {
                        volcarActaAlumnoCita(stu, summary, stamp, dateVal);
                        volcados.push(stu.name);
                    }
                });
            }
            if (volcados.length > 0) {
                saveToStorage();
                updateUI(true);
                showToast(volcados.length === 1
                    ? `Acta guardada en la ficha de ${volcados[0]}`
                    : `Acta guardada en la ficha de ${volcados.length} alumnos`);
            } else {
                showToast('Alumno no encontrado en listas de clase (guarda el grupo primero)');
            }
        }

        // ==========================================
        // MÓDULO DE VISTA DEDICADA: GRUPOS Y ALUMNADO
        // ==========================================
        function getAllTeachingGroups() {
            const groupsMap = new Map();
            const dayOrder = { 'Lun': 1, 'Mar': 2, 'Mié': 3, 'Jue': 4, 'Vie': 5 };

            (state.schedule || []).forEach(s => {
                if (s.type !== 'class') return;
                const key = getGroupRosterKey(s);
                const label = (s.group && s.group.trim()) ? s.group.trim() : (s.title || 'Grupo');
                if (!groupsMap.has(key)) {
                    groupsMap.set(key, {
                        key,
                        label,
                        subjects: new Set(),
                        rooms: new Set(),
                        days: new Set(),
                        fromSchedule: true
                    });
                }
                const entry = groupsMap.get(key);
                if (s.title) entry.subjects.add(s.title.trim());
                if (s.room) entry.rooms.add(s.room.trim());
                if (s.day) entry.days.add(s.day);
            });

            Object.entries(state.rosters || {}).forEach(([key, roster]) => {
                if (!groupsMap.has(key)) {
                    groupsMap.set(key, {
                        key,
                        label: (roster && roster.label) ? roster.label : key,
                        subjects: new Set(),
                        rooms: new Set(),
                        days: new Set(),
                        fromSchedule: false
                    });
                }
            });

            return Array.from(groupsMap.values()).map(g => {
                const roster = state.rosters[g.key];
                const students = (roster && Array.isArray(roster.students)) ? roster.students : [];
                const sortedDays = Array.from(g.days).sort((a, b) => (dayOrder[a] || 9) - (dayOrder[b] || 9));
                return {
                    key: g.key,
                    label: (roster && roster.label) ? roster.label : g.label,
                    subjects: Array.from(g.subjects),
                    rooms: Array.from(g.rooms),
                    days: sortedDays,
                    fromSchedule: g.fromSchedule,
                    students
                };
            });
        }

        function ensureRosterBucket(groupKey, labelFallback) {
            if (!state.rosters[groupKey]) {
                state.rosters[groupKey] = { label: labelFallback || groupKey, students: [] };
            }
            return state.rosters[groupKey];
        }

        function encontrarClaveGrupoPorNombre(groupName) {
            const clean = String(groupName || '').trim().toLowerCase();
            if (!clean) return null;
            const groups = getAllTeachingGroups();
            const found = groups.find(g => String(g.label || '').trim().toLowerCase() === clean || String(g.key || '').trim().toLowerCase() === clean);
            return found ? found.key : null;
        }

/**
 * Devuelve el nombre visible de un grupo (alias si existe, o label/groupKey original).
 * No altera la clave interna groupKey.
 */
function getGroupDisplayLabel(groupKey) {
    if (!groupKey) return '';
    const key = String(groupKey).trim().toLowerCase();
    const roster = state.rosters?.[key];
    if (roster?.alias && roster.alias.trim()) {
        return roster.alias.trim();
    }
    if (roster?.label && roster.label.trim()) {
        return roster.label.trim();
    }
    const groups = typeof getAllTeachingGroups === 'function' ? getAllTeachingGroups() : [];
    const found = groups.find(g => g.key === key);
    return found?.label || groupKey;
}

/**
 * Abre el modal para editar alias, tutor/a y correo del grupo seleccionado.
 */
function openEditGroupModal(groupKey = state.selectedGroupViewKey) {
    if (!groupKey) return;
    const key = String(groupKey).trim().toLowerCase();
    const roster = state.rosters?.[key] || {};
    const groups = typeof getAllTeachingGroups === 'function' ? getAllTeachingGroups() : [];
    const found = groups.find(g => g.key === key);
    const originalLabel = roster.label || found?.label || key;

    const keyInput = document.getElementById('edit-group-key');
    const aliasInput = document.getElementById('edit-group-alias');
    const tutorNameInput = document.getElementById('edit-group-tutor-name');
    const tutorEmailInput = document.getElementById('edit-group-tutor-email');
    const hint = document.getElementById('edit-group-original-hint');

    if (keyInput) keyInput.value = key;
    if (aliasInput) {
        aliasInput.value = roster.alias || '';
        aliasInput.placeholder = originalLabel;
    }
    if (tutorNameInput) tutorNameInput.value = roster.tutorName || '';
    if (tutorEmailInput) tutorEmailInput.value = roster.tutorEmail || '';
    if (hint) hint.textContent = `Nombre original: ${originalLabel}`;

    openModal('modal-edit-group');
}

/**
 * Guarda alias, tutor/a y correo en state.rosters[groupKey] sin cambiar groupKey.
 */
function saveEditGroupModal(event) {
    if (event) event.preventDefault();
    const key = (document.getElementById('edit-group-key')?.value || '').trim().toLowerCase();
    if (!key) return;

    if (!state.rosters) state.rosters = {};
    if (!state.rosters[key]) {
        const groups = typeof getAllTeachingGroups === 'function' ? getAllTeachingGroups() : [];
        const found = groups.find(g => g.key === key);
        state.rosters[key] = {
            label: found?.label || key,
            students: [],
            seating: {}
        };
    }

    const alias = (document.getElementById('edit-group-alias')?.value || '').trim();
    const tutorName = (document.getElementById('edit-group-tutor-name')?.value || '').trim();
    const tutorEmail = (document.getElementById('edit-group-tutor-email')?.value || '').trim();

    if (alias) state.rosters[key].alias = alias;
    else delete state.rosters[key].alias;

    if (tutorName) state.rosters[key].tutorName = tutorName;
    else delete state.rosters[key].tutorName;

    if (tutorEmail) state.rosters[key].tutorEmail = tutorEmail;
    else delete state.rosters[key].tutorEmail;

    if (typeof saveToStorage === 'function') saveToStorage();
    closeModal('modal-edit-group');

    if (typeof renderGroupsView === 'function') renderGroupsView();
    if (typeof renderScheduleView === 'function') renderScheduleView();
    if (typeof showToast === 'function') showToast('Grupo actualizado');
}
        
        function selectGroupInView(groupKey) {
            state.selectedGroupViewKey = groupKey;
            state.editingViewNoteStudentId = null;
            toggleGroupsImportMenu(false);
            toggleGroupsExportMenu(false);
            if (!document.getElementById('view-roster-import-panel')?.classList.contains('hidden')) {
                toggleViewRosterImportPanel(false);
            }
            renderGroupsView();
        }


        function elegirImportacionGrupos(opcion) {
            toggleGroupsImportMenu(false);
            if (opcion === 'csv') {
                document.getElementById('groups-csv-file-input')?.click();
            } else if (opcion === 'fotos') {
                document.getElementById('groups-photos-file-input')?.click();
            } else if (opcion === 'pegar') {
                toggleViewRosterImportPanel(true);
            }
        }


        function elegirExportacionGrupos(opcion) {
            toggleGroupsExportMenu(false);
            if (opcion === 'dia') {
                exportViewGroupCSV();
            } else if (opcion === 'historial') {
                exportViewGroupHistoryCSV();
            } else if (opcion === 'json') {
                exportGroupDataJSON();
            }
        }

        function esModoSoloListadoEnGrupos(isoDate) {
            return Boolean(state.groupsOnlyListing) || (esDiaNoLectivo(isoDate) && !state.groupsNonLectivoOverride);
        }

        function setGroupsOnlyListing(activar) {
            state.groupsOnlyListing = Boolean(activar);
            renderGroupsView();
        }

        function activarControlDiaNoLectivo() {
            state.groupsNonLectivoOverride = true;
            state.groupsOnlyListing = false;
            renderGroupsView();
        }

        function toggleNewGroupPanel(forceState) {
            const form = document.getElementById('new-group-inline-form');
            const input = document.getElementById('new-group-name-input');
            if (!form) return;
            const willShow = typeof forceState === 'boolean' ? forceState : form.classList.contains('hidden');
            form.classList.toggle('hidden', !willShow);
            if (willShow) {
                toggleGroupsImportMenu(false);
                if (input) {
                    input.value = '';
                    input.focus();
                }
            }
        }

        function obtenerAsignaturasGrupo(groupKey) {
            const groups = getAllTeachingGroups();
            const g = groups.find(item => item.key === groupKey);
            return g && Array.isArray(g.subjects) ? g.subjects.slice().sort((a, b) => a.localeCompare(b, 'es')) : [];
        }

        function abrirModalClassroomGrupo(groupKey) {
            const groups = getAllTeachingGroups();
            const g = groups.find(item => item.key === groupKey);
            if (!g) return;
            state.selectedGroupViewKey = groupKey;
            const modal = document.getElementById('modal-group-classroom');
            const title = document.getElementById('group-classroom-modal-title');
            const subtitle = document.getElementById('group-classroom-modal-subtitle');
            const fields = document.getElementById('group-classroom-fields');
            if (!modal || !fields) return;
            const subjects = obtenerAsignaturasGrupo(groupKey);
            const mapa = obtenerMapaUrlsClassroomGrupo(groupKey);
            if (title) title.textContent = 'Enlaces de Classroom';
            if (subtitle) subtitle.textContent = `«${g.label}» · un enlace por asignatura`;

            if (subjects.length === 0) {
                fields.innerHTML = `<p class="text-xs text-[#475569] dark:text-gray-400">Este grupo no tiene asignaturas en el horario. Añade franjas de clase al horario para configurar enlaces por asignatura.</p>`;
            } else {
                fields.innerHTML = subjects.map(subject => {
                    const valor = obtenerUrlClassroomAsignatura(groupKey, subject);
                    return `
                        <div>
                            <label class="block text-[11px] text-[#475569] dark:text-gray-400 mb-1">${escapeHTML(subject)}</label>
                            <input type="url" data-classroom-subject="${escapeHTML(subject)}" value="${escapeHTML(valor)}" placeholder="https://classroom.google.com/c/..." class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-3 py-2 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#D97706]">
                        </div>
                    `;
                }).join('');
            }

            modal.classList.remove('hidden');
            if (typeof lucide !== 'undefined') lucide.createIcons();
            setTimeout(() => {
                const first = fields.querySelector('input[data-classroom-subject]');
                if (first) first.focus();
            }, 0);
        }

        function cerrarModalClassroomGrupo() {
            const modal = document.getElementById('modal-group-classroom');
            if (modal) modal.classList.add('hidden');
        }

        function guardarClassroomGrupoActual() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const groups = getAllTeachingGroups();
            const gInfo = groups.find(g => g.key === groupKey);
            const roster = ensureRosterBucket(groupKey, gInfo ? gInfo.label : groupKey);
            const fields = document.getElementById('group-classroom-fields');
            const inputs = fields ? Array.from(fields.querySelectorAll('input[data-classroom-subject]')) : [];
            const nuevoMapa = {};
            inputs.forEach(input => {
                const subject = String(input.getAttribute('data-classroom-subject') || '').trim();
                const url = normalizarUrlExterna(input.value);
                if (subject && url) nuevoMapa[subject] = url;
            });
            if (Object.keys(nuevoMapa).length > 0) {
                roster.classroomUrlsBySubject = nuevoMapa;
            } else {
                delete roster.classroomUrlsBySubject;
            }
            // limpiar campo antiguo no usado
            if (Object.prototype.hasOwnProperty.call(roster, 'classroomUrl')) delete roster.classroomUrl;
            saveToStorage();
            cerrarModalClassroomGrupo();
            renderGroupsView();
            showToast('Enlaces de Classroom guardados');
        }

        function createCustomGroupFromView(event) {
            event.preventDefault();
            const input = document.getElementById('new-group-name-input');
            if (!input) return;
            const label = input.value.trim();
            if (!label) return;
            const key = label.toLowerCase();
            if (!state.rosters[key]) {
                state.rosters[key] = { label, students: [] };
            }
            state.selectedGroupViewKey = key;
            toggleNewGroupPanel(false);
            saveToStorage();
            renderGroupsView();
            showToast(`Grupo "${label}" creado`);
        }

        function deleteEmptyCustomGroup(groupKey) {
            const groups = getAllTeachingGroups();
            const target = groups.find(g => g.key === groupKey);
            if (!target || target.fromSchedule || target.students.length > 0) return;
            delete state.rosters[groupKey];
            const limpio = GradeIntegrity.limpiarActividadesPorGrupo({
                gradeConfigs: state.gradeConfigs,
                gradeActivities: state.gradeActivities,
                gradeValues: state.gradeValues
            }, groupKey);
            state.gradeConfigs = limpio.gradeConfigs;
            state.gradeActivities = limpio.gradeActivities;
            state.gradeValues = limpio.gradeValues;
            if (state.selectedGroupViewKey === groupKey) state.selectedGroupViewKey = null;
            saveToStorage();
            renderGroupsView();
            showToast('Grupo vacío eliminado');
        }

        function setRosterSearchQuery(val) {
            state.rosterSearchQuery = val;
            renderRosterStudentsList();
        }

        function setRosterFilterMode(mode) {
            state.rosterFilterMode = mode;
            renderRosterStudentsList();
        }

        function setGroupsAttendanceDate(isoDate) {
            if (!isoDate) return;
            state.groupsAttendanceDate = isoDate;
            state.groupsNonLectivoOverride = false;
            renderGroupsView();
        }

        function setGroupsSearchQuery(val) {
            state.groupsSearchQuery = val;
            renderGroupsView();
        }

        function setGroupsFilterMode(mode) {
            state.groupsFilterMode = mode;
            renderGroupsView();
        }

        function toggleViewRosterImportPanel(forceState) {
            const panel = document.getElementById('view-roster-import-panel');
            const title = document.getElementById('view-roster-import-title');
            if (!panel) return;
            const willShow = typeof forceState === 'boolean' ? forceState : panel.classList.contains('hidden');
            if (willShow) {
                toggleGroupsImportMenu(false);
                toggleNewGroupPanel(false);
                const groups = getAllTeachingGroups();
                const selected = groups.find(g => g.key === state.selectedGroupViewKey);
                if (title) {
                    title.textContent = `Pega los nombres en «${selected ? selected.label : (state.selectedGroupViewKey || 'el grupo')}» (uno por línea, desde Plumier XXI)`;
                }
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }
            panel.classList.toggle('hidden', !willShow);
        }

        function importStudentsInGroupView() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const textarea = document.getElementById('view-roster-bulk-textarea');
            if (!textarea) return;
            const lines = parsearNombresAlumnos(textarea.value);
            if (lines.length === 0) {
                showToast('Pega al menos un nombre de alumno');
                return;
            }
            const groups = getAllTeachingGroups();
            const gInfo = groups.find(g => g.key === groupKey);
            const roster = ensureRosterBucket(groupKey, gInfo ? gInfo.label : groupKey);
            lines.forEach(name => {
                roster.students.push(crearAlumnoVacio(name));
            });
            roster.students.sort(compareStudentsBySurname);
            textarea.value = '';
            toggleViewRosterImportPanel(false);
            saveToStorage();
            updateUI(true);
            showToast(`Añadidos ${lines.length} alumnos a ${roster.label}`);
        }

        function setViewStudentDailyStatus(studentId, newStatus) {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            if (esModoSoloListadoEnGrupos(dateIso)) return;
            updateStudentAttendanceOnly(stu, dateIso, newStatus);
            saveToStorage();
            renderGroupsView();
        }

        function toggleViewStudentDailyHomework(studentId) {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            if (esModoSoloListadoEnGrupos(dateIso)) return;
            toggleStudentHomeworkOnly(stu, dateIso);
            saveToStorage();
            renderGroupsView();
        }

        function toggleViewStudentDailyMaterial(studentId) {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            if (esModoSoloListadoEnGrupos(dateIso)) return;
            toggleStudentMaterialOnly(stu, dateIso);
            saveToStorage();
            renderGroupsView();
        }

        function adjustViewStudentPositive(studentId, delta) {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            if (esModoSoloListadoEnGrupos(dateIso)) return;
            stu.positives = (stu.positives || 0) + delta;
            saveToStorage();
            renderGroupsView();
        }

        function editViewStudentNote(studentId) {
            state.editingViewNoteStudentId = studentId;
            renderGroupsView();
            const input = document.getElementById('view-student-note-input');
            if (input) input.focus();
        }

        function saveViewStudentNote() {
            const groupKey = state.selectedGroupViewKey;
            const studentId = state.editingViewNoteStudentId;
            if (!groupKey || !studentId) return;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            const input = document.getElementById('view-student-note-input');
            if (stu && input) {
                stu.note = input.value.trim();
                saveToStorage();
                showToast('Observación guardada');
            }
            state.editingViewNoteStudentId = null;
            renderGroupsView();
        }

        function cancelViewStudentNote() {
            state.editingViewNoteStudentId = null;
            renderGroupsView();
        }

        function removeViewStudentFromRoster(studentId) {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey || !state.rosters[groupKey]) return;
            const alumno = state.rosters[groupKey].students.find(s => s.id === studentId);
            if (!alumno) return;
            if (!confirm(`¿Quitar a «${alumno.name}» del grupo? Se conservará su historial de calificaciones.`)) return;
            state.rosters[groupKey].students = state.rosters[groupKey].students.filter(s => s.id !== studentId);
            if (state.editingViewNoteStudentId === studentId) state.editingViewNoteStudentId = null;
            saveToStorage();
            updateUI(true);
            showToast('Alumno eliminado del grupo');
        }

        async function copyViewAbsences() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const roster = state.rosters[groupKey];
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            if (esModoSoloListadoEnGrupos(dateIso)) return;
            const texto = construirTextoAusentes(roster, dateIso);
            if (!texto) {
                showToast('No hay faltas ni retrasos marcados en esta fecha');
                return;
            }
            const copiado = await copiarAlPortapapeles(texto);
            showToast(copiado ? 'Lista de ausentes copiada al portapapeles' : 'No se pudo copiar la lista de ausentes');
        }






        function addQuickGroupLogFromView() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const input = document.getElementById('view-group-log-input');
            if (!input) return;
            const text = input.value.trim();
            if (!text) return;
            const bucketKey = `log_group::${groupKey}`;
            if (!state.sessionLogs[bucketKey]) state.sessionLogs[bucketKey] = [];
            const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            const now = new Date();
            state.sessionLogs[bucketKey].unshift({
                id: `log-${generarIdUnico()}`,
                date: getTodayDateKey(),
                day: dayNames[now.getDay()] || 'Hoy',
                start: minutesToTime(now.getHours() * 60 + now.getMinutes()),
                text
            });
            input.value = '';
            saveToStorage();
            updateUI(true);
            showToast('Entrada añadida al diario del grupo');
        }

        function addQuickGroupTaskFromView() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const input = document.getElementById('view-group-task-input');
            if (!input) return;
            const text = input.value.trim();
            if (!text) return;
            const bucketKey = `group::${groupKey}`;
            if (!state.tasks[bucketKey]) state.tasks[bucketKey] = [];
            state.tasks[bucketKey].push({
                id: `task-${generarIdUnico()}`,
                text,
                done: false,
                scope: 'group',
                targetDate: null
            });
            input.value = '';
            saveToStorage();
            updateUI(true);
            showToast('Recordatorio añadido al grupo');
        }

        function setGroupsSubView(view) {
            const next = ['list', 'grades', 'diary', 'seating'].includes(view) ? view : 'list';
            state.groupsSubView = next;
            if (state.settings && typeof state.settings === 'object') state.settings.groupsSubView = next;
            saveToStorage();
            renderGroupsView();
        }

        function actualizarTotalesConfigCalificaciones() {
            const leerPeso = (id) => Math.max(0, Number(document.getElementById(id)?.value || 0));
            const totalCategorias = leerPeso('grade-config-exams-weight') + leerPeso('grade-config-tasks-weight');
            const totalEvaluaciones = leerPeso('grade-config-p1') + leerPeso('grade-config-p2') + leerPeso('grade-config-p3');
            const categoriaEl = document.getElementById('grade-config-cat-total');
            const evaluacionesEl = document.getElementById('grade-config-period-total');
            if (categoriaEl) {
                categoriaEl.textContent = `Exámenes + tareas: ${totalCategorias}%`;
                categoriaEl.className = `font-semibold ${totalCategorias > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`;
            }
            if (evaluacionesEl) {
                evaluacionesEl.textContent = `Evaluaciones: ${totalEvaluaciones}%`;
                evaluacionesEl.className = `font-semibold ${totalEvaluaciones > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`;
            }
        }


        function saveGradeConfigFromModal(event) {
            event.preventDefault();
            const key = document.getElementById('grade-config-group-key').value;
            if (!key) return;
            const exams = Math.max(0, Number(document.getElementById('grade-config-exams-weight').value || 0));
            const tasks = Math.max(0, Number(document.getElementById('grade-config-tasks-weight').value || 0));
            const p1 = Math.max(0, Number(document.getElementById('grade-config-p1').value || 0));
            const p2 = Math.max(0, Number(document.getElementById('grade-config-p2').value || 0));
            const p3 = Math.max(0, Number(document.getElementById('grade-config-p3').value || 0));
            const totalCat = exams + tasks;
            const totalPer = p1 + p2 + p3;
            if (totalCat <= 0 || totalPer <= 0) {
                showToast('Los pesos deben sumar más de 0');
                return;
            }
            const config = normalizarConfigCalificaciones({
                id: `cfg-${key}`,
                name: `Criterios ${state.rosters[key]?.label || key}`,
                scale: { min: 0, max: 10 },
                decimals: Math.min(4, Math.max(0, Math.round(Number(document.getElementById('grade-config-decimals').value || 2)))),
                rounding: document.getElementById('grade-config-rounding').value || 'halfUp',
                weights: {
                    exams: exams / totalCat,
                    tasks: tasks / totalCat,
                    periods: { E1: p1 / totalPer, E2: p2 / totalPer, E3: p3 / totalPer }
                },
                taskMode: document.getElementById('grade-config-task-mode').value || 'binary',
                taskForgiveness: {
                    E1: Math.max(0, Math.round(Number(document.getElementById('grade-config-f1').value || 0))),
                    E2: Math.max(0, Math.round(Number(document.getElementById('grade-config-f2').value || 0))),
                    E3: Math.max(0, Math.round(Number(document.getElementById('grade-config-f3').value || 0)))
                }
            });
            state.gradeConfigs[key] = config;
            saveToStorage();
            closeModal('modal-grade-config');
            renderGroupsView();
            if (state.activeStudentProfile) renderStudentProfileModal();
            showToast('Criterios de evaluación guardados');
        }

        function getPeriodLabel(periodId) {
            const labels = { E1: '1.ª evaluación', E2: '2.ª evaluación', E3: '3.ª evaluación', R1: 'Recup. 1.ª', R2: 'Recup. 2.ª', R3: 'Recup. 3.ª', RF: 'Recup. final' };
            return labels[periodId] || periodId;
        }





        // ==========================================
        // MÓDULO DE FICHA INDIVIDUAL DE ALUMNO (v2.3)
        // ==========================================

        function ensureStudentGroupHistory(stu, currentGroupLabel) {
            if (!stu || typeof stu !== 'object') return;
            if (!Array.isArray(stu.groupHistory)) {
                stu.groupHistory = [];
            }
            if (currentGroupLabel && !stu.initialGroup) {
                stu.initialGroup = currentGroupLabel;
            }
        }

        function findStudentByNameAndGroup(studentName, groupName) {
            const cleanName = String(studentName || '').trim().toLowerCase();
            if (!cleanName) return null;
            const cleanGroup = String(groupName || '').trim().toLowerCase();
            for (const [key, roster] of Object.entries(state.rosters || {})) {
                if (cleanGroup && roster.label && roster.label.toLowerCase() !== cleanGroup && key !== cleanGroup) continue;
                const stu = (roster.students || []).find(s => s.name.toLowerCase() === cleanName);
                if (stu) return { groupKey: key, studentId: stu.id };
            }
            for (const [key, roster] of Object.entries(state.rosters || {})) {
                const stu = (roster.students || []).find(s => s.name.toLowerCase() === cleanName);
                if (stu) return { groupKey: key, studentId: stu.id };
            }
            return null;
        }

        function openStudentProfileFromAppointmentModal() {
            const seleccionados = (state.apptSelectedStudents || []).map(ref => {
                const roster = state.rosters?.[ref.groupKey];
                const stu = roster?.students?.find(s => s.id === ref.studentId);
                return stu ? { groupKey: ref.groupKey, studentId: stu.id, name: stu.name, group: roster.label || ref.group || '' } : null;
            }).filter(Boolean);
            if (seleccionados.length > 1) {
                const menu = document.getElementById('appt-profile-menu');
                const btn = document.getElementById('appt-btn-ver-ficha');
                if (!menu) {
                    showToast('Alumno no registrado aún en los grupos');
                    return;
                }
                menu.innerHTML = seleccionados.map(op => `
                    <button type="button" onclick="abrirFichaAlumnoCita(${valorJSParaAtributo(op.groupKey)}, ${valorJSParaAtributo(op.studentId)})" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between gap-2">
                        <span class="min-w-0 text-xs font-semibold text-[#0F172A] dark:text-white truncate">${escapeHTML(op.name)}</span>
                        <span class="text-[10px] text-[#475569] dark:text-gray-400 shrink-0">${escapeHTML(op.group)}</span>
                    </button>
                `).join('');
                menu.classList.remove('hidden');
                btn?.setAttribute('aria-expanded', 'true');
                state.apptProfileMenuOpen = true;
                return;
            }
            if (seleccionados.length === 1) {
                abrirFichaAlumnoCita(seleccionados[0].groupKey, seleccionados[0].studentId);
                return;
            }
            const studentName = document.getElementById('appt-student')?.value || '';
            const groupName = document.getElementById('appt-group')?.value || '';
            const found = findStudentByNameAndGroup(studentName, groupName);
            if (!found) {
                showToast('Alumno no registrado aún en los grupos');
                return;
            }
            abrirFichaAlumnoCita(found.groupKey, found.studentId);
        }


        function openAppointmentFromStudentProfile() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const roster = state.rosters[groupKey];
            const stu = roster?.students.find(s => s.id === studentId);
            if (!roster || !stu) return;
            closeModal('modal-student-profile');
            openAppointmentModal({ studentName: stu.name, group: roster.label, studentId: stu.id, studentNre: stu.nre || '' });
        }


        function navegarSubpestanasFicha(event, actual) {
            const pestañas = ['logs', 'attendance', 'grades', 'families'];
            if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
            let indice = pestañas.indexOf(actual);
            if (indice < 0) return;
            if (event.key === 'ArrowRight') indice = (indice + 1) % pestañas.length;
            else if (event.key === 'ArrowLeft') indice = (indice - 1 + pestañas.length) % pestañas.length;
            else if (event.key === 'Home') indice = 0;
            else indice = pestañas.length - 1;
            event.preventDefault();
            setStudentProfileTab(pestañas[indice]);
            const destino = document.getElementById(`btn-stu-tab-${pestañas[indice]}`);
            if (destino) destino.focus();
        }


        function actualizarControlesNuevaActividadGrupo() {
            const periodo = document.getElementById('grp-grade-period');
            const tipo = document.getElementById('grp-grade-kind');
            const modalidad = document.getElementById('grp-grade-task-mode');
            const ayuda = document.getElementById('grp-grade-mode-help');
            if (!periodo || !tipo || !modalidad) return;
            const esRecuperacion = ['R1', 'R2', 'R3', 'RF'].includes(periodo.value);
            if (esRecuperacion && tipo.value !== 'exam') tipo.value = 'exam';
            tipo.disabled = esRecuperacion;
            modalidad.disabled = esRecuperacion || tipo.value !== 'task';
            if (ayuda) {
                ayuda.textContent = esRecuperacion
                    ? 'Las recuperaciones se guardan como exámenes; no usan modalidad de tarea.'
                    : (tipo.value === 'task'
                        ? 'La modalidad define cómo se introduce la calificación de cada alumno.'
                        : 'La modalidad solo se usa cuando el tipo es Tarea.');
            }
        }

        function openGroupGradeActivityModal(groupKey, activityId = null) {
            const key = String(groupKey || '').toLowerCase();
            if (!state.rosters[key]) {
                showToast('No se encontró el grupo');
                return;
            }
            const actividad = activityId
                ? (state.gradeActivities || []).find(a => a.id === activityId && a.groupKey === key)
                : null;
            if (activityId && !actividad) {
                showToast('No se encontró la actividad');
                return;
            }
            state.editingGradeActivityId = actividad ? actividad.id : null;

            const label = document.getElementById('grade-activity-group-label');
            if (label) label.textContent = state.rosters[key].label || key;
            const keyInput = document.getElementById('grp-grade-group-key');
            if (keyInput) keyInput.value = key;
            const form = document.getElementById('grade-activity-form');
            if (form) form.reset();

            const titleInput = document.getElementById('grp-grade-title');
            const dateInput = document.getElementById('grp-grade-date');
            const periodInput = document.getElementById('grp-grade-period');
            const kindInput = document.getElementById('grp-grade-kind');
            const modeInput = document.getElementById('grp-grade-task-mode');
            const modalTitle = document.getElementById('grade-activity-modal-title');
            const submitBtn = document.getElementById('grade-activity-submit-btn');

            if (actividad) {
                if (titleInput) titleInput.value = actividad.title || '';
                if (dateInput) dateInput.value = actividad.date || '';
                if (periodInput) periodInput.value = actividad.periodId || 'E1';
                if (kindInput) kindInput.value = actividad.kind || 'exam';
                if (modeInput) modeInput.value = actividad.taskMode || 'binary';
                if (modalTitle) modalTitle.textContent = 'Editar actividad';
                if (submitBtn) submitBtn.textContent = 'Guardar cambios';
            } else {
                if (dateInput) dateInput.value = getTodayDateKey();
                if (modalTitle) modalTitle.textContent = 'Nueva actividad del grupo';
                if (submitBtn) submitBtn.textContent = 'Crear actividad';
            }

            const groupInfo = getAllTeachingGroups().find(g => g.key === key);
            const subjects = groupInfo ? groupInfo.subjects : [];
            const subjWrap = document.getElementById('grp-grade-subject-wrap');
            const subjSelect = document.getElementById('grp-grade-subject');
            if (subjWrap && subjSelect) {
                if (subjects.length > 1) {
                    subjSelect.innerHTML = `<option value="">Sin especificar</option>` +
                        subjects.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('');
                    subjSelect.value = actividad?.subject || (state.selectedGradeSubjectFilter !== 'all' ? state.selectedGradeSubjectFilter : '');
                    subjWrap.classList.remove('hidden');
                } else {
                    subjSelect.innerHTML = subjects.length === 1
                        ? `<option value="${escapeHTML(subjects[0])}">${escapeHTML(subjects[0])}</option>`
                        : `<option value=""></option>`;
                    subjSelect.value = subjects[0] || '';
                    subjWrap.classList.add('hidden');
                }
            }

            actualizarControlesNuevaActividadGrupo();
            if (actividad && kindInput) {
                kindInput.disabled = true;
                if (modeInput) modeInput.disabled = true;
                const ayuda = document.getElementById('grp-grade-mode-help');
                if (ayuda) ayuda.textContent = 'El tipo y la modalidad no se pueden cambiar al editar para conservar las notas ya puestas.';
            }

            openModal('modal-grade-activity');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function saveGroupGradeActivityFromModal(event) {
            event.preventDefault();
            const key = (document.getElementById('grp-grade-group-key')?.value || '').trim().toLowerCase();
            if (!key || !state.rosters[key]) {
                showToast('No se encontró el grupo');
                return;
            }
            const periodId = document.getElementById('grp-grade-period')?.value || 'E1';
            const kind = document.getElementById('grp-grade-kind')?.value || 'exam';
            const taskMode = document.getElementById('grp-grade-task-mode')?.value || 'binary';
            const date = document.getElementById('grp-grade-date')?.value || '';
            const title = (document.getElementById('grp-grade-title')?.value || '').trim();
            const subject = (document.getElementById('grp-grade-subject')?.value || '').trim();
            if (!title) { showToast('Escribe un título para la actividad'); return; }
            const isRecovery = ['R1', 'R2', 'R3', 'RF'].includes(periodId);
            const editingId = state.editingGradeActivityId;
            const actividadExistente = editingId
                ? (state.gradeActivities || []).find(a => a.id === editingId && a.groupKey === key)
                : null;

            if (actividadExistente) {
                if (isRecovery && actividadExistente.kind !== 'exam') {
                    showToast('Las recuperaciones solo admiten examen');
                    return;
                }
                actividadExistente.title = title;
                actividadExistente.date = esFechaISOValida(date) ? date : '';
                actividadExistente.periodId = periodId;
                actividadExistente.subject = subject;
                saveToStorage();
                state.editingGradeActivityId = null;
                closeModal('modal-grade-activity');
                renderGroupsView();
                if (state.activeStudentProfile) renderStudentProfileModal();
                showToast('Actividad actualizada');
                return;
            }

            if (isRecovery && kind !== 'exam') {
                showToast('Las recuperaciones solo admiten examen');
                return;
            }
            if (!Array.isArray(state.gradeActivities)) state.gradeActivities = [];
            state.gradeActivities.push({
                id: generarIdUnico(),
                groupKey: key,
                subject,
                periodId,
                kind: isRecovery ? 'exam' : kind,
                taskMode: kind === 'task' ? taskMode : undefined,
                title,
                date: esFechaISOValida(date) ? date : '',
                weight: 1
            });
            saveToStorage();
            closeModal('modal-grade-activity');
            renderGroupsView();
            if (state.activeStudentProfile) renderStudentProfileModal();
            showToast('Actividad añadida');
        }

        function openGradeEntryModal(groupKey, activityId) {
            const key = String(groupKey || '').toLowerCase();
            const actividad = (state.gradeActivities || []).find(a => a.id === activityId && a.groupKey === key);
            if (!actividad || !state.rosters[key]) {
                showToast('No se encontró la actividad');
                return;
            }
            state.activeGradeEntry = { groupKey: key, activityId };
            renderGradeEntryModal();
            openModal('modal-grade-entry');
        }

        function marcarNotaGrupoSinGuardar(control) {
            const fila = control.closest('[data-grade-entry-student]');
            if (!fila) return;
            const cambiado = String(control.value) !== (control.dataset.original || '');
            const chip = fila.querySelector('[data-grade-entry-dirty]');
            if (chip) chip.classList.toggle('hidden', !cambiado);
            actualizarEstadoGuardadoNotasGrupo();
        }




        function marcarNotaSinGuardar(control) {
            const tarjeta = control.closest('[data-grade-activity]');
            if (!tarjeta) return;
            const cambiado = String(control.value) !== (control.dataset.original || '');
            const chip = tarjeta.querySelector('[data-grade-dirty]');
            const boton = tarjeta.querySelector('[data-grade-save]');
            if (chip) chip.classList.toggle('hidden', !cambiado);
            if (boton) boton.textContent = cambiado ? 'Guardar cambios' : 'Guardar';
        }

        function addGradeActivityForCurrentGroup() {
            if (!state.activeStudentProfile) return;
            const { groupKey } = state.activeStudentProfile;
            const periodId = document.getElementById('new-grade-period')?.value || 'E1';
            const kind = document.getElementById('new-grade-kind')?.value || 'exam';
            const taskMode = document.getElementById('new-grade-task-mode')?.value || 'binary';
            const date = document.getElementById('new-grade-date')?.value || '';
            const title = (document.getElementById('new-grade-title')?.value || '').trim();
            if (!title) { showToast('Escribe un título para la actividad'); return; }
            const isRecovery = ['R1', 'R2', 'R3', 'RF'].includes(periodId);
            if (isRecovery && kind !== 'exam') {
                showToast('Las recuperaciones solo admiten examen');
                return;
            }
            if (!Array.isArray(state.gradeActivities)) state.gradeActivities = [];
            state.gradeActivities.push({
                id: generarIdUnico(),
                groupKey: String(groupKey).toLowerCase(),
                subject: '',
                periodId,
                kind: isRecovery ? 'exam' : kind,
                taskMode: kind === 'task' ? taskMode : undefined,
                title,
                date: esFechaISOValida(date) ? date : '',
                weight: 1
            });
            saveToStorage();
            renderStudentProfileModal();
            renderGroupsView();
            showToast('Actividad añadida');
        }

        function saveStudentGradeValueFromUI(studentId, activityId) {
            const actividad = (state.gradeActivities || []).find(a => a.id === activityId);
            if (!actividad) return;
            const escapeSelector = (value) => {
                if (window.CSS && typeof CSS.escape === 'function') return CSS.escape(value);
                return String(value).replace(/["\\]/g, '\\$&');
            };
            if (actividad.kind === 'task' && (actividad.taskMode || getGradeConfigForGroup(actividad.groupKey).taskMode) === 'binary') {
                const select = document.querySelector(`[data-grade-state="${escapeSelector(activityId)}"]`);
                const stateValue = select ? select.value : 'pending';
                setStudentGradeValue(studentId, activityId, { state: stateValue, value: null });
            } else {
                const input = document.querySelector(`[data-grade-value="${escapeSelector(activityId)}"]`);
                const raw = input ? input.value.trim() : '';
                if (raw === '') {
                    setStudentGradeValue(studentId, activityId, { value: null, state: undefined });
                } else {
                    const numero = Number(raw.replace(',', '.'));
                    const config = getGradeConfigForGroup(actividad.groupKey);
                    if (!Number.isFinite(numero) || numero < config.scale.min || numero > config.scale.max) {
                        showToast(`La nota debe estar entre ${config.scale.min} y ${config.scale.max}`);
                        return;
                    }
                    setStudentGradeValue(studentId, activityId, { value: numero, state: undefined });
                }
            }
            saveToStorage();
            renderStudentProfileModal();
            renderGroupsView();
            showToast('Calificación guardada');
        }


        function saveStudentProfileFixedData() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const nreInput = document.getElementById('stu-profile-nre');
            const expInput = document.getElementById('stu-profile-expediente');
            const birthInput = document.getElementById('stu-profile-birthdate');
            const noteInput = document.getElementById('stu-profile-fixed-note');
            const contactInput = document.getElementById('stu-profile-family-contact');
            if (nreInput) stu.nre = nreInput.value.trim();
            if (expInput) stu.expediente = expInput.value.trim();
            if (birthInput) stu.birthDate = birthInput.value.trim();
            if (noteInput) stu.note = noteInput.value.trim();
            if (contactInput) stu.familyContact = contactInput.value.trim();
            saveToStorage();
            renderStudentProfileModal();
            updateUI(true);
            showToast('Datos administrativos y ficha guardados');
        }




        // ==========================================
        // MÓDULO PLUMIER XXI: CSV ALUMNADO Y FOTOS ZIP (v2.4)
        // ==========================================
        state.studentPhotosCache = {};
        const PHOTOS_DB_NAME = 'edupaje_photos_db';
        const PHOTOS_STORE_NAME = 'photos';




        async function clearAllStoredPhotos() {
            try {
                const db = await openPhotosDB();
                const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
                tx.objectStore(PHOTOS_STORE_NAME).clear();
                await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = rej; });
                state.studentPhotosCache = {};
                updatePhotosSettingsBadge();
                updateUI(true);
                if (state.activeStudentProfile) renderStudentProfileModal();
                showToast('Fotos locales eliminadas del dispositivo');
            } catch (e) {
                showToast('Error al borrar las fotos');
            }
        }

        function compressImageBlobToDataURL(blob, maxSize = 160) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                const url = URL.createObjectURL(blob);
                img.onload = () => {
                    URL.revokeObjectURL(url);
                    const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize));
                    const w = Math.max(1, Math.round((img.width || maxSize) * scale));
                    const h = Math.max(1, Math.round((img.height || maxSize) * scale));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', 0.78));
                };
                img.onerror = () => {
                    URL.revokeObjectURL(url);
                    reject(new Error('Imagen no válida'));
                };
                img.src = url;
            });
        }

        async function handlePlumierPhotosZip(event) {
            const file = event.target.files[0];
            if (!file) return;
            try {
                await ensureJSZipLoaded();
            } catch (err) {
                showToast('No se pudo cargar la librería ZIP (revisa la conexión la primera vez)');
                event.target.value = '';
                return;
            }
            try {
                showToast('Procesando ZIP de fotos de Plumier...');
                const zip = await JSZip.loadAsync(file);
                const entries = [];
                zip.forEach((relativePath, zipEntry) => {
                    if (zipEntry.dir) return;
                    const baseName = relativePath.split('/').pop();
                    if (/\.(jpe?g|png|webp)$/i.test(baseName)) {
                        const nreKey = baseName.replace(/\.[^.]+$/, '').trim();
                        if (nreKey) entries.push({ nreKey, zipEntry });
                    }
                });

                if (entries.length === 0) {
                    showToast('No se encontraron imágenes (NRE.jpg) dentro del ZIP');
                    event.target.value = '';
                    return;
                }

                const db = await openPhotosDB();
                let savedCount = 0;
                for (const item of entries) {
                    try {
                        const blob = await item.zipEntry.async('blob');
                        const dataUrl = await compressImageBlobToDataURL(blob, 160);
                        const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
                        tx.objectStore(PHOTOS_STORE_NAME).put(dataUrl, item.nreKey);
                        await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = rej; });
                        state.studentPhotosCache[item.nreKey] = dataUrl;
                        savedCount++;
                    } catch (e) {}
                }

                updatePhotosSettingsBadge();
                updateUI(true);
                if (state.activeStudentProfile) renderStudentProfileModal();
                showToast(`${savedCount} fotos vinculadas por NRE correctamente`);
            } catch (err) {
                console.error(err);
                showToast('No se pudo leer el archivo ZIP');
            }
            event.target.value = '';
        }

        function getStudentInitials(name) {
            return StudentUtils.getStudentInitials(name);
        }


        function normalizePlumierBirthDate(raw) {
            return StudentUtils.normalizePlumierBirthDate(raw);
        }


        function calculateAgeFromIso(isoDate) {
            return StudentUtils.calculateAgeFromIso(isoDate);
        }

        function esCumpleaniosHoy(isoDate, fechaRef = new Date()) {
            if (!isoDate || typeof isoDate !== 'string') return false;
            const partes = isoDate.split('-').map(Number);
            if (partes.length !== 3) return false;
            const [, mes, dia] = partes;
            if (!mes || !dia) return false;
            const ref = fechaRef instanceof Date ? fechaRef : new Date(fechaRef);
            if (Number.isNaN(ref.getTime())) return false;
            return ref.getMonth() + 1 === mes && ref.getDate() === dia;
        }

        function handlePlumierStudentsCSV(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const alumnos = StudentUtils.parseCSVPlumierAlumnado(e.target.result || '');

                    let addedCount = 0;
                    let updatedCount = 0;
                    let lastGroupKey = null;

                    alumnos.forEach(({ fullName, nre, expediente, birthDate, groupLabelRaw }) => {
                        const targetGroupLabel = groupLabelRaw || (state.selectedGroupViewKey && state.rosters[state.selectedGroupViewKey]?.label) || 'Grupo Plumier';
                        const groupKey = targetGroupLabel.toLowerCase();
                        const roster = ensureRosterBucket(groupKey, targetGroupLabel);
                        lastGroupKey = groupKey;

                        const existing = roster.students.find(s =>
                            (nre && s.nre && String(s.nre).trim() === nre) ||
                            s.name.toLowerCase() === fullName.toLowerCase()
                        );

                        if (existing) {
                            existing.name = fullName;
                            if (nre) existing.nre = nre;
                            if (expediente) existing.expediente = expediente;
                            if (birthDate) existing.birthDate = birthDate;
                            updatedCount++;
                        } else {
                            roster.students.push({
                                id: `stu-${generarIdUnico()}`,
                                name: fullName,
                                nre,
                                expediente,
                                birthDate,
                                positives: 0,
                                absences: 0,
                                delays: 0,
                                homeworkFails: 0,
                                materialFails: 0,
                                note: '',
                                daily: {},
                                homeworkDaily: {},
                                materialsDaily: {}
                            });
                            addedCount++;
                        }
                    });

                    Object.values(state.rosters || {}).forEach(r => {
                        if (r && Array.isArray(r.students)) {
                            r.students.sort(compareStudentsBySurname);
                        }
                    });

                    if (lastGroupKey && (!state.selectedGroupViewKey || !state.rosters[state.selectedGroupViewKey]?.students?.length)) {
                        state.selectedGroupViewKey = lastGroupKey;
                    }
                    saveToStorage();
                    updateUI(true);
                    showToast(`CSV Plumier: ${addedCount} nuevos, ${updatedCount} actualizados`);
                } catch (err) {
                    console.error(err);
                    showToast('Error al importar CSV de Plumier (revisa codificación o formato)');
                }
                event.target.value = '';
            };
            reader.readAsText(file, 'UTF-8');
        }

        // ==========================================
        // MÓDULO DE CAMBIO DE GRUPO DE UN ALUMNO (v2.5)
        // ==========================================






        function openStudentGroupTransferModal() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const roster = state.rosters[groupKey];
            const stu = roster?.students.find(s => s.id === studentId);
            if (!roster || !stu) return;

            document.getElementById('transfer-student-name').textContent = stu.name;
            document.getElementById('transfer-current-group').textContent = roster.label || groupKey;
            document.getElementById('transfer-effective-date').value = getTodayDateKey();

            const newGroupBox = document.getElementById('transfer-new-group-box');
            const newGroupInput = document.getElementById('transfer-new-group-name');
            const warnEl = document.getElementById('transfer-duplicate-warning');
            if (newGroupBox) newGroupBox.classList.add('hidden');
            if (newGroupInput) newGroupInput.value = '';
            if (warnEl) {
                warnEl.classList.add('hidden');
                warnEl.textContent = '';
            }

            populateTransferTargetSelect(groupKey);
            validateTransferTargetSelection();
            openModal('modal-student-transfer');
        }

        function toggleTransferNewGroupInput(forceState) {
            const box = document.getElementById('transfer-new-group-box');
            const input = document.getElementById('transfer-new-group-name');
            if (!box) return;
            const willShow = typeof forceState === 'boolean' ? forceState : box.classList.contains('hidden');
            box.classList.toggle('hidden', !willShow);
            if (willShow && input) {
                input.value = '';
                input.focus();
            }
        }

        function onTransferTargetGroupChange(val) {
            if (val === '__NEW_GROUP__') {
                toggleTransferNewGroupInput(true);
            } else {
                toggleTransferNewGroupInput(false);
            }
            validateTransferTargetSelection();
        }

        function createNewGroupDuringTransfer() {
            if (!state.activeStudentProfile) return;
            const { groupKey } = state.activeStudentProfile;
            const input = document.getElementById('transfer-new-group-name');
            if (!input) return;
            const label = input.value.trim();
            if (!label) {
                showToast('Introduce el nombre del nuevo grupo');
                input.focus();
                return;
            }
            const newKey = label.toLowerCase();
            if (newKey === groupKey) {
                showToast('El nuevo grupo coincide con el grupo actual del alumno');
                return;
            }
            ensureRosterBucket(newKey, label);
            saveToStorage();
            populateTransferTargetSelect(groupKey, newKey);
            toggleTransferNewGroupInput(false);
            validateTransferTargetSelection();
            if (state.layoutView === 'groups') renderGroupsView();
            showToast(`Grupo "${label}" creado y seleccionado`);
        }

        function validateTransferTargetSelection() {
            const warnEl = document.getElementById('transfer-duplicate-warning');
            const confirmBtn = document.getElementById('btn-confirm-transfer');
            const selectEl = document.getElementById('transfer-target-group');
            if (!warnEl || !confirmBtn || !selectEl || !state.activeStudentProfile) return true;

            const { groupKey, studentId } = state.activeStudentProfile;
            const sourceRoster = state.rosters[groupKey];
            const stu = sourceRoster?.students.find(s => s.id === studentId);
            const targetKey = selectEl.value;

            if (!stu || !targetKey || targetKey === '__NEW_GROUP__') {
                warnEl.classList.add('hidden');
                warnEl.textContent = '';
                confirmBtn.disabled = false;
                confirmBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                return true;
            }

            const targetRoster = state.rosters[targetKey];
            const dupCheck = targetRoster ? findDuplicateStudentInRoster(targetRoster, stu) : null;
            if (dupCheck) {
                warnEl.textContent = `⚠ Traslado bloqueado: ${dupCheck.reason}`;
                warnEl.classList.remove('hidden');
                confirmBtn.disabled = true;
                confirmBtn.classList.add('opacity-50', 'cursor-not-allowed');
                return false;
            }

            warnEl.classList.add('hidden');
            warnEl.textContent = '';
            confirmBtn.disabled = false;
            confirmBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            return true;
        }



function formatDateWithRelative(isoDate) {
    // isoDate en formato 'YYYY-MM-DD'
    const base = formatViewingDate(isoDate); // tu formato actual ej. "Jue 31 dic"
    const now = new Date();
    const todayISO = toDateKey(now);
    const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);

    if (isoDate === todayISO) return `Hoy · ${base}`;
    if (isoDate === toDateKey(tomorrow)) return `Mañana · ${base}`;
    if (isoDate === toDateKey(yesterday)) return `Ayer · ${base}`;
    return base;
}
