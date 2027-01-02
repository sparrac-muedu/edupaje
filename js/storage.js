        function prepararCopiaParaValidar(datos) {
            if (BackupUtilsRef) return BackupUtilsRef.prepararCopiaParaValidar(datos);
            return { datos, motivo: esObjetoPlano(datos) ? '' : 'el archivo no contiene un objeto JSON' };
        }
        function validarCopiaSeguridad(datos) {
            return BackupUtilsRef ? BackupUtilsRef.validarCopiaSeguridad(datos) : 'no se pudo validar la copia';
        }
        function describirCopiaSeguridad(datos) {
            return BackupUtilsRef ? BackupUtilsRef.describirCopiaSeguridad(datos) : 'copia';
        }
        function normalizarSeccionesCalificaciones(datos) {
            return BackupUtilsRef ? BackupUtilsRef.normalizarSeccionesCalificaciones(datos) : {
                gradeConfigs: esMapaConfigsCalificacionesValido(datos && datos.gradeConfigs) ? datos.gradeConfigs : {},
                gradeActivities: esListaActividadesCalificacionValida(datos && datos.gradeActivities) ? datos.gradeActivities : [],
                gradeValues: esMapaValoresCalificacionValido(datos && datos.gradeValues) ? datos.gradeValues : {}
            };
        }
        function normalizarSeccionesCurriculo(datos) {
            if (BackupUtilsRef && typeof BackupUtilsRef.normalizarSeccionesCurriculo === 'function') {
                return BackupUtilsRef.normalizarSeccionesCurriculo(datos);
            }
            return {
                curriculumLibrary: esObjetoPlano(datos && datos.curriculumLibrary) ? datos.curriculumLibrary : {},
                curriculumAssignments: esObjetoPlano(datos && datos.curriculumAssignments) ? datos.curriculumAssignments : {},
                curriculumProgress: esObjetoPlano(datos && datos.curriculumProgress) ? datos.curriculumProgress : {},
                curriculumFrameworks: esObjetoPlano(datos && datos.curriculumFrameworks) ? datos.curriculumFrameworks : {}
            };
        }
        function esScheduleCargable(valor) { return BackupUtilsRef ? BackupUtilsRef.esScheduleCargable(valor) : Array.isArray(valor); }
        function esMapaGruposCargable(valor) { return BackupUtilsRef ? BackupUtilsRef.esMapaGruposCargable(valor) : esObjetoPlano(valor); }
        function esListaActividadesCargable(valor) { return BackupUtilsRef ? BackupUtilsRef.esListaActividadesCargable(valor) : Array.isArray(valor); }
        function esMapaValoresCalificacionCargable(valor) { return BackupUtilsRef ? BackupUtilsRef.esMapaValoresCalificacionCargable(valor) : esObjetoPlano(valor); }
        function esMapaDeListas(valor, validadorItem) { return BackupUtilsRef ? BackupUtilsRef.esMapaDeListas(valor, validadorItem) : (esObjetoPlano(valor) && Object.values(valor).every(lista => Array.isArray(lista) && lista.every(validadorItem))); }
        function esMapaConfigsCalificacionesValido(valor) { return BackupUtilsRef ? BackupUtilsRef.esMapaConfigsCalificacionesValido(valor) : esObjetoPlano(valor); }
        function esListaActividadesCalificacionValida(valor) { return BackupUtilsRef ? BackupUtilsRef.esListaActividadesCalificacionValida(valor) : Array.isArray(valor); }
        function esMapaValoresCalificacionValido(valor) { return BackupUtilsRef ? BackupUtilsRef.esMapaValoresCalificacionValido(valor) : esObjetoPlano(valor); }
        function leerClaveStorage(clave, validador, valorPorDefecto, etiqueta) {
            try {
                const raw = localStorage.getItem(clave);
                if (raw === null) return valorPorDefecto;
                const valor = JSON.parse(raw);
                if (validador && !validador(valor)) throw new Error('estructura inesperada');
                return valor;
            } catch (e) {
                console.warn(`No se pudo leer ${etiqueta} (${clave}):`, e);
                showToast(`No se pudo leer ${etiqueta}; se conservan los datos anteriores`);
                return valorPorDefecto;
            }
        }
        function leerTextoStorage(clave, etiqueta) {
            try {
                return localStorage.getItem(clave);
            } catch (e) {
                console.warn(`No se pudo leer ${etiqueta} (${clave}):`, e);
                showToast(`No se pudo leer ${etiqueta}; se conservan los datos anteriores`);
                return null;
            }
        }
        function loadFromStorage() {
            const todayKey = getTodayDateKey();
            const avisosPrevios = esObjetoPlano(state.overrides) ? state.overrides : {};
            const notificacionesPrevias = esObjetoPlano(state.notifiedSessions) ? state.notifiedSessions : {};

            const esListaObjetos = valor => Array.isArray(valor) && valor.every(esObjetoPlano);
            state.schedule = leerClaveStorage('aulahub_schedule', esScheduleCargable, state.schedule.length ? state.schedule : [...DEFAULT_SCHEDULE], 'el horario');
            const ajustesGuardados = leerClaveStorage('aulahub_settings', esObjetoPlano, {}, 'las preferencias');
            state.settings = { ...DEFAULT_SETTINGS, ...ajustesGuardados };
            if (state.settings.curriculumSubView !== undefined && !['competences', 'criteria', 'knowledge', 'tracking'].includes(state.settings.curriculumSubView)) {
                delete state.settings.curriculumSubView;
            }
            if (state.settings.curriculumSelectedGroupKey !== undefined && typeof state.settings.curriculumSelectedGroupKey !== 'string') {
                delete state.settings.curriculumSelectedGroupKey;
            }
            state.tasks = leerClaveStorage('edupaje_tasks', valor => esMapaDeListas(valor, esObjetoPlano), state.tasks, 'los recordatorios');
            state.pendingTasks = PendingTaskUtils.normalizarListaTareasPendientes(
                leerClaveStorage('edupaje_pending_tasks', BackupUtils.esListaTareasPendientesValida, state.pendingTasks, 'las tareas pendientes')
            );
            state.sessionLogs = leerClaveStorage('edupaje_session_logs', valor => esMapaDeListas(valor, esObjetoPlano), state.sessionLogs, 'el diario de sesiones');
            state.rosters = leerClaveStorage('edupaje_rosters', esMapaGruposCargable, state.rosters, 'los grupos');
            migrateAllRostersData(state.rosters);
            state.appointments = leerClaveStorage('edupaje_appointments', esListaObjetos, state.appointments, 'las citas');
            state.calendarEvents = leerClaveStorage('edupaje_calendar', esListaObjetos, state.calendarEvents.length ? state.calendarEvents : [...DEFAULT_SCHOOL_CALENDAR], 'el calendario');
            state.gradeConfigs = leerClaveStorage('edupaje_grade_configs', esObjetoPlano, state.gradeConfigs, 'la configuración de calificaciones');
            state.gradeActivities = leerClaveStorage('edupaje_grade_activities', esListaActividadesCargable, state.gradeActivities, 'las actividades de evaluación');
            state.gradeValues = leerClaveStorage('edupaje_grade_values', esMapaValoresCalificacionCargable, state.gradeValues, 'las calificaciones');
            migrateAllGradeData();
            const curriculumLibrary = leerClaveStorage('edupaje_curriculum_library', (v) => !BackupUtilsRef || BackupUtilsRef.esMapaCurriculumLibraryValido(v), state.curriculumLibrary, 'la biblioteca de currículos');
            const curriculumAssignments = leerClaveStorage('edupaje_curriculum_assignments', (v) => !BackupUtilsRef || BackupUtilsRef.esMapaAsignacionesCurriculoValido(v), state.curriculumAssignments, 'las asignaciones de currículo');
            const curriculumProgress = leerClaveStorage('edupaje_curriculum_progress', (v) => !BackupUtilsRef || BackupUtilsRef.esMapaProgresoCurriculoValido(v), state.curriculumProgress, 'el seguimiento curricular');
            const curriculumFrameworks = leerClaveStorage('edupaje_curriculum_frameworks', (v) => !BackupUtilsRef || typeof BackupUtilsRef.esMapaMarcosCurricularesValido !== 'function' || BackupUtilsRef.esMapaMarcosCurricularesValido(v), state.curriculumFrameworks, 'los marcos curriculares');
            const currNorm = normalizarSeccionesCurriculo({ curriculumLibrary, curriculumAssignments, curriculumProgress, curriculumFrameworks });
            state.curriculumLibrary = currNorm.curriculumLibrary;
            state.curriculumAssignments = currNorm.curriculumAssignments;
            state.curriculumProgress = currNorm.curriculumProgress;
            state.curriculumFrameworks = currNorm.curriculumFrameworks || {};

            const notificacionesGuardadas = leerClaveStorage('edupaje_notified_sessions', esObjetoPlano, notificacionesPrevias, 'las sesiones notificadas');
            state.notifiedSessions = (notificacionesGuardadas && notificacionesGuardadas.date === todayKey && esObjetoPlano(notificacionesGuardadas.keys))
                ? notificacionesGuardadas.keys
                : {};

            const fechaAvisosGuardada = leerTextoStorage('aulahub_overrides_date', 'la fecha de avisos');
            state.overrides = fechaAvisosGuardada === todayKey
                ? leerClaveStorage('aulahub_overrides', esObjetoPlano, avisosPrevios, 'los avisos de aula')
                : avisosPrevios;
            state.overridesDate = todayKey;

            const temaGuardado = leerTextoStorage('aulahub_theme', 'el tema');
            if (temaGuardado && TEMAS.some(t => t.id === temaGuardado)) state.settings.theme = temaGuardado;
            state.settings.sidebarCollapsed = state.settings.sidebarCollapsed === true;
            state.groupsSubView = ['list', 'grades', 'diary', 'seating'].includes(state.settings.groupsSubView) ? state.settings.groupsSubView : (state.groupsSubView || 'list');
            const lastExportAt = leerTextoStorage('edupaje_last_export_at', 'la fecha de última copia');
            state.lastExportAt = lastExportAt || null;
            if (state.settings.plumierUrl === 'https://plumierxxi.murciaeduca.es/') state.settings.plumierUrl = DEFAULT_SETTINGS.plumierUrl;
            if (state.settings.redarUrl === 'https://redar.murciaeduca.es/') state.settings.redarUrl = DEFAULT_SETTINGS.redarUrl;
        }
        function formatearHoraGuardado(fechaIso) {
            if (!fechaIso) return 'sin confirmar';
            const fecha = new Date(fechaIso);
            if (Number.isNaN(fecha.getTime())) return 'sin confirmar';
            return fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        }
        function formatearFechaHoraCopia(fechaIso) {
            if (!fechaIso) return 'nunca';
            const fecha = new Date(fechaIso);
            if (Number.isNaN(fecha.getTime())) return 'nunca';
            const hoy = getTodayDateKey();
            const iso = fecha.toISOString().slice(0, 10);
            const hora = fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
            if (iso === hoy) return `hoy ${hora}`;
            const [y, m, d] = iso.split('-');
            return `${d}/${m}/${y} ${hora}`;
        }
        function marcarUltimaCopiaExportada() {
            state.lastExportAt = new Date().toISOString();
            try {
                localStorage.setItem('edupaje_last_export_at', state.lastExportAt);
            } catch (e) {
                // No bloquear la exportación si falla solo la marca local
            }
            updateSaveStatusUI();
        }
        function updateSaveStatusUI() {
            const el = document.getElementById('local-save-status');
            if (!el) return;
            const copiaTxt = `Última copia: ${formatearFechaHoraCopia(state.lastExportAt)}.`;
            if (state.lastSaveOk === false) {
                const hora = state.lastSavedAt ? ` (último guardado correcto: ${formatearHoraGuardado(state.lastSavedAt)})` : '';
                el.textContent = `Error al guardar${hora}. Los últimos cambios pueden no haberse guardado en este dispositivo. ${copiaTxt}`;
                el.className = 'text-[10px] leading-relaxed text-red-700 dark:text-red-300';
                return;
            }
            if (state.lastSavedAt) {
                el.textContent = `Guardado local: correcto (${formatearHoraGuardado(state.lastSavedAt)}). ${copiaTxt}`;
                el.className = 'text-[10px] leading-relaxed text-emerald-700 dark:text-emerald-300';
                return;
            }
            el.textContent = `Guardado local: pendiente de confirmar en este dispositivo. ${copiaTxt}`;
            el.className = 'text-[10px] leading-relaxed text-[#475569] dark:text-gray-400';
        }
        function clonarEstadoJSON(valor, valorPorDefecto = null) {
            if (BackupUtilsRef && typeof BackupUtilsRef.clonarJSONSeguro === 'function') {
                return BackupUtilsRef.clonarJSONSeguro(valor, valorPorDefecto);
            }
            if (valor === undefined) return valorPorDefecto;
            try { return JSON.parse(JSON.stringify(valor)); } catch (_) { return valorPorDefecto; }
        }
        function obtenerClavesPersistencia() {
            return BackupUtilsRef && Array.isArray(BackupUtilsRef.CLAVES_STORAGE_PERSISTENCIA)
                ? BackupUtilsRef.CLAVES_STORAGE_PERSISTENCIA.slice()
                : [
                    'aulahub_schedule', 'aulahub_settings', 'aulahub_overrides', 'aulahub_overrides_date',
                    'edupaje_tasks', 'edupaje_pending_tasks', 'edupaje_session_logs', 'edupaje_rosters', 'edupaje_appointments',
                    'edupaje_calendar', 'edupaje_grade_configs', 'edupaje_grade_activities', 'edupaje_grade_values',
                    'edupaje_curriculum_library', 'edupaje_curriculum_assignments', 'edupaje_curriculum_progress', 'edupaje_curriculum_frameworks',
                    'aulahub_theme', 'edupaje_notified_sessions'
                ];
        }
        function construirMapaPersistenciaActual(estadoBase = state) {
            if (BackupUtilsRef && typeof BackupUtilsRef.construirMapaPersistencia === 'function') {
                return BackupUtilsRef.construirMapaPersistencia(estadoBase, {
                    todayKey: getTodayDateKey(),
                    groupsSubView: estadoBase?.groupsSubView
                });
            }
            const e = estadoBase || {};
            return {
                'aulahub_schedule': JSON.stringify(Array.isArray(e.schedule) ? e.schedule : []),
                'aulahub_settings': JSON.stringify({ ...(e.settings || {}), groupsSubView: e.groupsSubView || 'list' }),
                'aulahub_overrides': JSON.stringify(e.overrides || {}),
                'aulahub_overrides_date': e.overridesDate || getTodayDateKey(),
                'edupaje_tasks': JSON.stringify(e.tasks || {}),
                'edupaje_pending_tasks': JSON.stringify(Array.isArray(e.pendingTasks) ? e.pendingTasks : []),
                'edupaje_session_logs': JSON.stringify(e.sessionLogs || {}),
                'edupaje_rosters': JSON.stringify(e.rosters || {}),
                'edupaje_appointments': JSON.stringify(e.appointments || []),
                'edupaje_calendar': JSON.stringify(e.calendarEvents || []),
                'edupaje_grade_configs': JSON.stringify(e.gradeConfigs || {}),
                'edupaje_grade_activities': JSON.stringify(e.gradeActivities || []),
                'edupaje_grade_values': JSON.stringify(e.gradeValues || {}),
                'aulahub_theme': e.settings?.theme || 'light',
                'edupaje_notified_sessions': JSON.stringify({ date: getTodayDateKey(), keys: e.notifiedSessions || {} })
            };
        }
        function esErrorCuotaStorage(error) {
            return Boolean(error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22));
        }
        function persistirMapaConSeguridad(mapa) {
            const claves = obtenerClavesPersistencia();
            const storage = (typeof localStorage !== 'undefined') ? localStorage : null;
            if (BackupUtilsRef && typeof BackupUtilsRef.capturarSnapshotStorage === 'function' && typeof BackupUtilsRef.persistirMapaStorageSeguro === 'function') {
                const snapshotPrevio = BackupUtilsRef.capturarSnapshotStorage(storage, claves);
                const resultado = BackupUtilsRef.persistirMapaStorageSeguro(storage, mapa, { claves, snapshotPrevio });
                return { ...resultado, snapshotPrevio };
            }
            const snapshotPrevio = {};
            claves.forEach(clave => { try { snapshotPrevio[clave] = storage ? storage.getItem(clave) : null; } catch (_) { snapshotPrevio[clave] = null; } });
            try {
                claves.forEach(clave => storage.setItem(clave, typeof mapa[clave] === 'string' ? mapa[clave] : JSON.stringify(mapa[clave])));
                return { ok: true, fase: 'ok', error: null, rollback: 'no_necesario', snapshotPrevio };
            } catch (error) {
                let rollback = 'ok';
                try {
                    claves.forEach(clave => {
                        const valor = snapshotPrevio[clave];
                        if (valor === null || valor === undefined) storage.removeItem(clave);
                        else storage.setItem(clave, valor);
                    });
                } catch (_) { rollback = 'fallido'; }
                return { ok: false, fase: 'escritura', error, rollback, snapshotPrevio };
            }
        }
        function descargarCopiaEmergencia(payload, motivo = 'restauracion') {
            try {
                const contenido = JSON.stringify(payload, null, 2);
                triggerDownload(contenido, `edupaje_emergencia_${motivo}_${getTodayDateKey()}_${getExportTime()}.json`, 'application/json');
                return true;
            } catch (e) {
                console.error('No se pudo generar la copia de emergencia:', e);
                return false;
            }
        }
        function guardarEstadoActualSeguro() {
            state.settings.groupsSubView = ['list', 'grades', 'diary', 'seating'].includes(state.groupsSubView) ? state.groupsSubView : 'list';
            const mapa = construirMapaPersistenciaActual(state);
            const resultado = persistirMapaConSeguridad(mapa);
            if (resultado.ok) {
                state.lastSaveOk = true;
                state.lastSavedAt = new Date().toISOString();
                state.localSaveErrorNotified = false;
                updateSaveStatusUI();
                return { ok: true };
            }

            console.error('Error guardando almacenamiento local:', resultado.error);
            state.lastSaveOk = false;
            updateSaveStatusUI();
            if (resultado.rollback === 'fallido') {
                const emergencia = construirPayloadExportacion();
                const descargada = descargarCopiaEmergencia(emergencia, 'guardado');
                showToast(descargada
                    ? 'Error grave al guardar y no se pudo revertir el almacenamiento. Se ha descargado una copia de emergencia.'
                    : 'Error grave al guardar y no se pudo revertir el almacenamiento. Exporta una copia manualmente.');
            } else if (!state.localSaveErrorNotified) {
                showToast(esErrorCuotaStorage(resultado.error)
                    ? 'No se pudo guardar: el almacenamiento local está lleno. Exporta una copia y libera espacio.'
                    : 'No se pudo guardar en este dispositivo. Comprueba el almacenamiento del navegador.');
                state.localSaveErrorNotified = true;
            }
            return resultado;
        }
        function saveToStorage() {
            return guardarEstadoActualSeguro().ok === true;
        }
        function obtenerDatosCopia() {
            return {
                schedule: state.schedule,
                tasks: state.tasks,
                pendingTasks: state.pendingTasks || [],
                sessionLogs: state.sessionLogs,
                rosters: state.rosters,
                appointments: state.appointments,
                calendarEvents: state.calendarEvents,
                gradeConfigs: state.gradeConfigs || {},
                gradeActivities: state.gradeActivities || [],
                gradeValues: state.gradeValues || {},
                curriculumLibrary: state.curriculumLibrary || {},
                curriculumAssignments: state.curriculumAssignments || {},
                curriculumProgress: state.curriculumProgress || {},
                curriculumFrameworks: state.curriculumFrameworks || {}
            };
        }
        function construirPayloadExportacion() {
            if (BackupUtilsRef) return BackupUtilsRef.construirPayloadExportacion({ ...obtenerDatosCopia(), settings: state.settings });
            return {
                app: 'EduPaje',
                version: '2.1',
                exportedAt: new Date().toISOString(),
                ...obtenerDatosCopia(),
                settings: state.settings
            };
        }
        function construirPayloadSincronizacionDrive() {
            if (BackupUtilsRef) return BackupUtilsRef.construirPayloadSincronizacionDrive({ ...obtenerDatosCopia(), settings: state.settings });
            return {
                app: 'EduPaje',
                version: '2.1',
                syncedAt: new Date().toISOString(),
                ...obtenerDatosCopia(),
                settings: {
                    plumierUrl: state.settings.plumierUrl,
                    redarUrl: state.settings.redarUrl,
                    classroomUrl: state.settings.classroomUrl,
                    theme: state.settings.theme
                }
            };
        }
        function construirEstadoRestaurado(datos, opciones = {}) {
            const estadoBase = opciones.estadoBase || state;
            const rosters = clonarEstadoJSON(datos?.rosters, {});
            migrateAllRostersData(rosters);
            const cal = normalizarSeccionesCalificaciones(datos || {});
            const curr = (BackupUtilsRef && typeof BackupUtilsRef.normalizarSeccionesCurriculo === 'function')
                ? BackupUtilsRef.normalizarSeccionesCurriculo(datos || {})
                : {
                    curriculumLibrary: esObjetoPlano(datos?.curriculumLibrary) ? datos.curriculumLibrary : {},
                    curriculumAssignments: esObjetoPlano(datos?.curriculumAssignments) ? datos.curriculumAssignments : {},
                    curriculumProgress: esObjetoPlano(datos?.curriculumProgress) ? datos.curriculumProgress : {}
                };
            const schedule = clonarEstadoJSON(datos?.schedule, []);
            const estadoTmp = {
                gradeConfigs: clonarEstadoJSON(cal.gradeConfigs, {}),
                gradeActivities: clonarEstadoJSON(cal.gradeActivities, []),
                gradeValues: clonarEstadoJSON(cal.gradeValues, {})
            };
            const gruposValidos = new Set(Object.keys(rosters || {}).map(k => String(k || '').toLowerCase()).filter(Boolean));
            (schedule || []).forEach(s => {
                if (s && s.type === 'class') {
                    const key = getGroupRosterKey(s);
                    if (key) gruposValidos.add(String(key).toLowerCase());
                }
            });
            const grupoKeysValidos = Array.from(gruposValidos);
            const saneado = GradeIntegrity.saneizarDatosCalificaciones(estadoTmp, grupoKeysValidos, { generarId: generarIdUnico });
            Object.keys(rosters || {}).forEach(groupKey => {
                const key = String(groupKey || '').toLowerCase();
                if (!saneado.gradeConfigs[key]) {
                    saneado.gradeConfigs[key] = normalizarConfigCalificaciones({ id: `cfg-${key}`, name: `Criterios ${key}` });
                }
            });
            return {
                schedule,
                tasks: clonarEstadoJSON(datos?.tasks, {}),
                pendingTasks: PendingTaskUtils.normalizarListaTareasPendientes(datos?.pendingTasks || []),
                sessionLogs: clonarEstadoJSON(datos?.sessionLogs, {}),
                rosters,
                appointments: clonarEstadoJSON(datos?.appointments, []),
                calendarEvents: clonarEstadoJSON(datos?.calendarEvents, []),
                gradeConfigs: saneado.gradeConfigs || {},
                gradeActivities: saneado.gradeActivities || [],
                gradeValues: saneado.gradeValues || {},
                curriculumLibrary: curr.curriculumLibrary || {},
                curriculumAssignments: curr.curriculumAssignments || {},
                curriculumProgress: curr.curriculumProgress || {},
                curriculumFrameworks: curr.curriculumFrameworks || {},
                settings: opciones.settings || clonarEstadoJSON(estadoBase.settings, { ...DEFAULT_SETTINGS }),
                overrides: clonarEstadoJSON(estadoBase.overrides, {}),
                overridesDate: typeof estadoBase.overridesDate === 'string' ? estadoBase.overridesDate : getTodayDateKey(),
                notifiedSessions: clonarEstadoJSON(estadoBase.notifiedSessions, {}),
                groupsSubView: opciones.groupsSubView || (['list', 'grades', 'diary', 'seating'].includes(estadoBase.groupsSubView) ? estadoBase.groupsSubView : 'list')
            };
        }
        function aplicarEstadoRestauradoEnMemoria(estadoRestaurado) {
            state.schedule = estadoRestaurado.schedule;
            state.tasks = estadoRestaurado.tasks;
            state.pendingTasks = estadoRestaurado.pendingTasks;
            state.sessionLogs = estadoRestaurado.sessionLogs;
            state.rosters = estadoRestaurado.rosters;
            state.appointments = estadoRestaurado.appointments;
            state.calendarEvents = estadoRestaurado.calendarEvents;
            state.gradeConfigs = estadoRestaurado.gradeConfigs;
            state.gradeActivities = estadoRestaurado.gradeActivities;
            state.gradeValues = estadoRestaurado.gradeValues;
            state.curriculumLibrary = estadoRestaurado.curriculumLibrary || {};
            state.curriculumAssignments = estadoRestaurado.curriculumAssignments || {};
            state.curriculumProgress = estadoRestaurado.curriculumProgress || {};
            state.curriculumFrameworks = estadoRestaurado.curriculumFrameworks || {};
            state.settings = estadoRestaurado.settings;
            state.groupsSubView = estadoRestaurado.groupsSubView;
        }
        function restaurarBackupSeguro(datos, opciones = {}) {
            const estadoBase = opciones.estadoBase || state;
            const snapshotEstado = {
                schedule: clonarEstadoJSON(estadoBase.schedule, []),
                tasks: clonarEstadoJSON(estadoBase.tasks, {}),
                pendingTasks: PendingTaskUtils.normalizarListaTareasPendientes(estadoBase.pendingTasks),
                sessionLogs: clonarEstadoJSON(estadoBase.sessionLogs, {}),
                rosters: clonarEstadoJSON(estadoBase.rosters, {}),
                appointments: clonarEstadoJSON(estadoBase.appointments, []),
                calendarEvents: clonarEstadoJSON(estadoBase.calendarEvents, []),
                gradeConfigs: clonarEstadoJSON(estadoBase.gradeConfigs, {}),
                gradeActivities: clonarEstadoJSON(estadoBase.gradeActivities, []),
                gradeValues: clonarEstadoJSON(estadoBase.gradeValues, {}),
                settings: clonarEstadoJSON(estadoBase.settings, { ...DEFAULT_SETTINGS }),
                overrides: clonarEstadoJSON(estadoBase.overrides, {}),
                overridesDate: estadoBase.overridesDate,
                notifiedSessions: clonarEstadoJSON(estadoBase.notifiedSessions, {}),
                groupsSubView: estadoBase.groupsSubView
            };
            const payloadEmergencia = (BackupUtilsRef && typeof BackupUtilsRef.construirPayloadExportacion === 'function')
                ? BackupUtilsRef.construirPayloadExportacion({ ...snapshotEstado, settings: snapshotEstado.settings })
                : construirPayloadExportacion();

            let estadoRestaurado;
            try {
                estadoRestaurado = construirEstadoRestaurado(datos, opciones);
            } catch (error) {
                return { ok: false, fase: 'preparacion', error, payloadEmergencia, rollback: 'no_necesario' };
            }

            const mapa = construirMapaPersistenciaActual(estadoRestaurado);
            const resultadoPersistencia = persistirMapaConSeguridad(mapa);
            if (!resultadoPersistencia.ok) {
                return { ...resultadoPersistencia, fase: resultadoPersistencia.fase || 'persistencia', payloadEmergencia };
            }

            aplicarEstadoRestauradoEnMemoria(estadoRestaurado);
            state.lastSaveOk = true;
            state.lastSavedAt = new Date().toISOString();
            state.localSaveErrorNotified = false;
            if (opciones.googleLastSync) state.googleLastSync = opciones.googleLastSync;
            updateSaveStatusUI();
            if (opciones.googleLastSync) updateGoogleDriveUI();
            return { ok: true, fase: 'ok', estadoRestaurado };
        }
        function exportBackupJSON() {
            const payload = construirPayloadExportacion();
            triggerDownload(JSON.stringify(payload, null, 2), `edupaje_backup_${getTodayDateKey()}_${getExportTime()}.json`, 'application/json');
            marcarUltimaCopiaExportada();
            showToast('Copia de seguridad JSON descargada');
        }
        function importBackupJSON(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    let datos;
                    try {
                        datos = JSON.parse(e.target.result);
                    } catch (parseError) {
                        throw new Error('el JSON está corrupto');
                    }
                    const preparada = prepararCopiaParaValidar(datos);
                    const motivo = preparada.motivo || validarCopiaSeguridad(preparada.datos);
                    if (motivo) throw new Error(motivo);
                    datos = preparada.datos;
                    const resumen = describirCopiaSeguridad(datos);
                    if (!confirm(`La copia contiene ${resumen}. Al restaurar se sustituirán horario, recordatorios, tareas pendientes, diarios, grupos, citas, calendario, calificaciones y currículo actuales. ¿Continuar?`)) {
                        showToast('Importación cancelada; no se han modificado los datos');
                        return;
                    }
                    const settingsRestaurados = (BackupUtilsRef && typeof BackupUtilsRef.combinarSettingsRestaurados === 'function')
                        ? BackupUtilsRef.combinarSettingsRestaurados(DEFAULT_SETTINGS, state.settings, datos.settings || {}, { clavesPermitidas: BackupUtilsRef.SETTINGS_CLAVES_EXPORTABLES || undefined })
                        : (datos.settings
                            ? { ...DEFAULT_SETTINGS, ...datos.settings, sidebarCollapsed: datos.settings.sidebarCollapsed === true }
                            : { ...DEFAULT_SETTINGS, ...state.settings });
                    const resultado = restaurarBackupSeguro(datos, { settings: settingsRestaurados });
                    if (!resultado.ok) {
                        if (resultado.rollback === 'fallido') {
                            const descargada = descargarCopiaEmergencia(resultado.payloadEmergencia || construirPayloadExportacion(), 'pre_restauracion');
                            showToast(descargada
                                ? 'No se pudo restaurar: falló el guardado y la reversión. Se descargó una copia de emergencia de tus datos anteriores.'
                                : 'No se pudo restaurar: falló el guardado y la reversión. Exporta una copia manual antes de continuar.');
                        } else {
                            showToast(esErrorCuotaStorage(resultado.error)
                                ? 'No se pudo restaurar: el almacenamiento local está lleno. No se han aplicado cambios.'
                                : 'No se pudo restaurar la copia. No se han aplicado cambios.');
                        }
                        return;
                    }
                    applyTheme(state.settings.theme);
                    applySidebarCollapsedState();
                    closeModal('modal-settings');
                    updateUI(true);
                    showToast('Copia de seguridad restaurada');
                } catch (err) {
                    showToast(`Importación rechazada: ${err.message || 'archivo JSON no válido'}`);
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsText(file, 'UTF-8');
        }
