        function migrateStudentRecord(stu) {
            return StudentUtils.migrateStudentRecord(stu);
        }
        function migrateAllRostersData(rostersObj) {
            return StudentUtils.migrateAllRostersData(rostersObj);
        }
        function compareStudentsBySurname(a, b) {
            return StudentUtils.compareStudentsBySurname(a, b);
        }
        function getSortedStudentsCopy(students) {
            return StudentUtils.getSortedStudentsCopy(students);
        }
        function getStudentAttendanceStatus(stu, dateIso) {
            return StudentUtils.getStudentAttendanceStatus(stu, dateIso);
        }
        function getStudentHomeworkFlag(stu, dateIso) {
            return StudentUtils.getStudentHomeworkFlag(stu, dateIso);
        }
        function getStudentMaterialFlag(stu, dateIso) {
            return StudentUtils.getStudentMaterialFlag(stu, dateIso);
        }
        function updateStudentAttendanceOnly(stu, dateIso, newStatus) {
            if (!stu) return;
            migrateStudentRecord(stu);
            const target = (newStatus === 'F' || newStatus === 'R') ? newStatus : 'P';
            stu.daily[dateIso] = target;
            const dailyDates = Object.keys(stu.daily);
            stu.absences = dailyDates.filter(d => stu.daily[d] === 'F').length;
            stu.delays = dailyDates.filter(d => stu.daily[d] === 'R').length;
        }
        function toggleStudentHomeworkOnly(stu, dateIso) {
            if (!stu) return false;
            migrateStudentRecord(stu);
            const wasActive = getStudentHomeworkFlag(stu, dateIso);
            if (wasActive) {
                delete stu.homeworkDaily[dateIso];
            } else {
                stu.homeworkDaily[dateIso] = true;
            }
            stu.homeworkFails = Object.keys(stu.homeworkDaily).filter(d => Boolean(stu.homeworkDaily[d])).length;
            return !wasActive;
        }
        function toggleStudentMaterialOnly(stu, dateIso) {
            if (!stu) return false;
            migrateStudentRecord(stu);
            const wasActive = getStudentMaterialFlag(stu, dateIso);
            if (wasActive) {
                delete stu.materialsDaily[dateIso];
            } else {
                stu.materialsDaily[dateIso] = true;
            }
            stu.materialFails = Object.keys(stu.materialsDaily).filter(d => Boolean(stu.materialsDaily[d])).length;
            return !wasActive;
        }
        function getGroupRosterKey(session) {
            return String((session.group && session.group.trim()) ? session.group.trim() : (session.title || 'general')).toLowerCase();
        }
        function getGroupStudentCount(session) {
            const roster = state.rosters[getGroupRosterKey(session)];
            return (roster && Array.isArray(roster.students)) ? roster.students.length : 0;
        }
        function openRosterForSession(sessionId) {
            const session = state.schedule.find(s => s.id === sessionId);
            if (!session) return;
            const key = getGroupRosterKey(session);
            const label = (session.group && session.group.trim()) ? session.group.trim() : session.title;
            if (!state.rosters[key]) state.rosters[key] = { label, students: [] };
            state.activeRosterGroupKey = key;
            state.activeRosterDateIso = getDateForSelectedWeekday(session.day);
            state.rosterSearchQuery = '';
            state.rosterFilterMode = 'all';
            closeStudentNoteEditor();
            document.getElementById('roster-modal-title').textContent = `Alumnos · ${label}`;
            document.getElementById('roster-modal-subtitle').textContent = `${session.title} · ${session.day} ${session.start}`;
            document.getElementById('roster-date-indicator').textContent = `Sesión ${formatShortLogDate(state.activeRosterDateIso)}`;
            document.getElementById('roster-bulk-textarea').value = '';
            const searchInput = document.getElementById('roster-search-input');
            if (searchInput) searchInput.value = '';
            toggleRosterImportPanel(state.rosters[key].students.length === 0);
            renderRosterStudentsList();
            openModal('modal-roster');
        }
        function toggleRosterImportPanel(forceState) {
            const panel = document.getElementById('roster-import-panel');
            if (!panel) return;
            if (typeof forceState === 'boolean') panel.classList.toggle('hidden', !forceState);
            else panel.classList.toggle('hidden');
        }
        function crearAlumnoVacio(name) {
            return {
                id: `stu-${generarIdUnico()}`,
                name,
                positives: 0,
                absences: 0,
                delays: 0,
                homeworkFails: 0,
                materialFails: 0,
                note: '',
                daily: {},
                homeworkDaily: {},
                materialsDaily: {}
            };
        }
        function parsearNombresAlumnos(texto) {
            return String(texto || '').split(/\r?\n/).map(line => line.replace(/^\s*\d+[\.\-\)\s]+/, '').trim()).filter(Boolean);
        }
        function importStudentsFromText() {
            if (!state.activeRosterGroupKey) return;
            const textarea = document.getElementById('roster-bulk-textarea');
            const lines = parsearNombresAlumnos(textarea.value);
            if (lines.length === 0) { showToast('Pega al menos un nombre de alumno'); return; }
            const roster = state.rosters[state.activeRosterGroupKey];
            lines.forEach(name => {
                roster.students.push(crearAlumnoVacio(name));
            });
            roster.students.sort(compareStudentsBySurname);
            textarea.value = '';
            toggleRosterImportPanel(false);
            saveToStorage();
            renderRosterStudentsList();
            updateUI(true);
            showToast(`Añadidos ${lines.length} alumnos al grupo`);
        }
        function renderRosterStudentsList() {
            const listEl = document.getElementById('roster-students-list');
            const countBadge = document.getElementById('roster-count-badge');
            if (!listEl || !state.activeRosterGroupKey) return;
            const roster = state.rosters[state.activeRosterGroupKey];
            const students = roster ? getSortedStudentsCopy(roster.students) : [];
            const dateIso = state.activeRosterDateIso || getTodayDateKey();
            const query = (state.rosterSearchQuery || '').trim().toLowerCase();
            const filterMode = state.rosterFilterMode || 'all';
            const filteredStudents = students.filter(stu => {
                const name = String(stu.name || '').toLowerCase();
                const nre = String(stu.nre || '').toLowerCase();
                const note = String(stu.note || '').toLowerCase();
                const matchesQuery = !query || name.includes(query) || nre.includes(query) || note.includes(query);
                if (!matchesQuery) return false;
                const status = getStudentAttendanceStatus(stu, dateIso);
                const hasHomeworkFail = getStudentHomeworkFlag(stu, dateIso);
                const hasMaterialFail = getStudentMaterialFlag(stu, dateIso);
                const hasIncident = status === 'F' || status === 'R' || hasHomeworkFail || hasMaterialFail || (stu.absences || 0) > 0 || (stu.delays || 0) > 0 || (stu.homeworkFails || 0) > 0 || (stu.materialFails || 0) > 0;
                const hasNote = Boolean((stu.note || '').trim()) || (Array.isArray(stu.logs) && stu.logs.length > 0);
                const hasPositives = (stu.positives || 0) > 0;
                if (filterMode === 'incidents' && !hasIncident) return false;
                if (filterMode === 'notes' && !hasNote) return false;
                if (filterMode === 'positives' && !hasPositives) return false;
                return true;
            });

            const searchInput = document.getElementById('roster-search-input');
            if (searchInput && searchInput.value !== (state.rosterSearchQuery || '')) searchInput.value = state.rosterSearchQuery || '';
            const rosterFilterButtons = [
                { id: 'btn-roster-filter-all', mode: 'all', label: `Todos (${students.length})` },
                { id: 'btn-roster-filter-incidents', mode: 'incidents', label: 'Incidencias' },
                { id: 'btn-roster-filter-notes', mode: 'notes', label: 'Con nota' },
                { id: 'btn-roster-filter-positives', mode: 'positives', label: 'Positivos' }
            ];
            rosterFilterButtons.forEach(btn => {
                const el = document.getElementById(btn.id);
                if (!el) return;
                const active = filterMode === btn.mode;
                el.textContent = btn.label;
                el.className = `px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${active ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'text-[#475569] dark:text-gray-400'}`;
            });

            if (countBadge) countBadge.textContent = `${students.length} alum.`;
            if (students.length === 0) {
                listEl.innerHTML = `<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-6">Aún no has cargado alumnos en este grupo. Pega el listado arriba para empezar.</p>`;
                return;
            }
            if (filteredStudents.length === 0) {
                listEl.innerHTML = `<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-6">Ningún alumno coincide con el filtro actual.</p>`;
                return;
            }
            listEl.innerHTML = filteredStudents.map((stu) => {
                const idx = students.indexOf(stu);
                const status = getStudentAttendanceStatus(stu, dateIso);
                const hasHomeworkFail = getStudentHomeworkFlag(stu, dateIso);
                const hasMaterialFail = getStudentMaterialFlag(stu, dateIso);
                const btnStatus = (code, label, activeClasses, titleText) => `<button type="button" title="${titleText}" onclick="setStudentDailyStatus(${valorJSParaAtributo(stu.id)}, '${code}')" class="w-6 h-6 sm:w-5 sm:h-5 rounded text-[10px] sm:text-[9px] font-bold border transition-all leading-none flex items-center justify-center ${status === code ? activeClasses : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-slate-400'}">${label}</button>`;
                const btnHomework = `<button type="button" title="Sin deberes (independiente de asistencia y material)" onclick="toggleStudentDailyHomework(${valorJSParaAtributo(stu.id)})" class="roster-slash-btn w-6 h-6 sm:w-5 sm:h-5 rounded text-[10px] sm:text-[9px] font-bold border transition-all leading-none flex items-center justify-center ${hasHomeworkFail ? 'bg-purple-600 text-white border-purple-600 ring-1 ring-purple-400/50' : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-purple-400'}"><span class="roster-slash-letter">D</span></button>`;
                const btnMaterial = `<button type="button" title="Sin material (independiente de asistencia y deberes)" onclick="toggleStudentDailyMaterial(${valorJSParaAtributo(stu.id)})" class="roster-slash-btn w-6 h-6 sm:w-5 sm:h-5 rounded text-[10px] sm:text-[9px] font-bold border transition-all leading-none flex items-center justify-center ${hasMaterialFail ? 'bg-blue-600 text-white border-blue-600 ring-1 ring-blue-400/50' : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-blue-400'}"><span class="roster-slash-letter">M</span></button>`;
                const ptsLabel = stu.positives > 0 ? `+${stu.positives}` : `${stu.positives || 0}`;
                const statsTooltip = `Positivos: ${ptsLabel} | Faltas: ${stu.absences || 0} | Retrasos: ${stu.delays || 0} | Sin deberes: ${stu.homeworkFails || 0} | Sin material: ${stu.materialFails || 0}`;
                const cumpleHoy = esCumpleaniosHoy(stu.birthDate);
                const edadCumple = cumpleHoy ? calculateAgeFromIso(stu.birthDate) : null;
                const cumpleTitulo = cumpleHoy ? `Cumple años hoy${edadCumple !== null ? ` (${edadCumple} años)` : ''}` : '';
                return `
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-2 sm:px-2 sm:py-1.5 overflow-hidden">
                        <div class="roster-fila flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                            <div onclick="openStudentProfileModal(${valorJSParaAtributo(state.activeRosterGroupKey)}, ${valorJSParaAtributo(stu.id)})" title="Abrir ficha individual" class="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer hover:text-[#2563EB]">
                                <span class="text-[10px] font-mono text-slate-400 dark:text-gray-500 w-4 shrink-0 text-right">${idx + 1}.</span>
                                ${renderStudentAvatarHTML(stu, 'w-6 h-6 text-[9px] rounded-full')}
                                <span class="text-xs font-semibold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] truncate flex-1 min-w-0">${escapeHTML(stu.name || 'Alumno sin nombre')}</span>
                                ${cumpleHoy ? `<span title="${escapeHTML(cumpleTitulo)}" aria-label="${escapeHTML(cumpleTitulo)}" class="shrink-0 text-[11px] leading-none">🎂</span>` : ''}
                                <span title="${escapeHTML(statsTooltip)}" class="text-[9px] font-mono text-[#475569] dark:text-gray-400 shrink-0 hidden lg:inline">(${escapeHTML(ptsLabel)} · F:${stu.absences || 0} · D:${stu.homeworkFails || 0} · M:${stu.materialFails || 0})</span>
                            </div>
                            <div class="roster-acciones flex items-center justify-between sm:justify-end gap-1 shrink-0 pl-5 sm:pl-0">
                                <div class="flex items-center gap-1 sm:gap-0.5">
                                    ${btnStatus('P', 'P', 'bg-[#16A34A] text-white border-[#16A34A]', 'Presente')}
                                    ${btnStatus('F', 'F', 'bg-rose-600 text-white border-rose-600', 'Falta de asistencia')}
                                    ${btnStatus('R', 'R', 'bg-amber-500 text-white border-amber-500', 'Retraso')}
                                    <span class="w-px h-3.5 bg-[#E2E8F0] dark:bg-[#1E222A] mx-0.5"></span>
                                    ${btnHomework}
                                    ${btnMaterial}
                                </div>
                                <div class="flex items-center gap-1">
                                    <div class="flex items-center bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded overflow-hidden ml-0.5">
                                        <button type="button" onclick="adjustStudentPositive(${valorJSParaAtributo(stu.id)}, 1)" title="Sumar +1 positivo" class="px-1.5 py-1 sm:py-0.5 text-[10px] font-bold text-[#16A34A] dark:text-[#22C55E] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 leading-none">+1</button>
                                        <span title="${escapeHTML(statsTooltip)}" class="px-1 text-[10px] font-bold text-[#0F172A] dark:text-gray-200 tabular-nums leading-none">${escapeHTML(ptsLabel)}</span>
                                        <button type="button" onclick="adjustStudentPositive(${valorJSParaAtributo(stu.id)}, -1)" title="Restar -1" class="px-1.5 py-1 sm:py-0.5 text-[10px] font-bold text-[#475569] dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-[#1A1D24] leading-none">-</button>
                                    </div>
                                    <button type="button" onclick="editStudentNote(${valorJSParaAtributo(stu.id)})" title="${stu.note ? 'Nota: ' + escapeHTML(stu.note) : 'Añadir observación'}" class="w-6 h-6 sm:w-5 sm:h-5 rounded flex items-center justify-center text-[10px] ${stu.note ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300' : 'text-slate-400 hover:text-[#0F172A] dark:hover:text-white'}">
                                        <i data-lucide="message-square-plus" class="w-3.5 h-3.5 sm:w-3 sm:h-3"></i>
                                    </button>
                                    <button type="button" onclick="removeStudentFromRoster(${valorJSParaAtributo(stu.id)})" title="Eliminar alumno" class="w-6 h-6 sm:w-5 sm:h-5 rounded flex items-center justify-center text-slate-400 hover:text-red-500">
                                        <i data-lucide="x" class="w-3.5 h-3.5 sm:w-3 sm:h-3"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                        ${stu.note ? `<div class="pl-5 pt-0.5 text-[10px] text-amber-700 dark:text-amber-300 truncate">📝 ${escapeHTML(stu.note)}</div>` : ''}
                    </div>
                `;
            }).join('');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function setStudentDailyStatus(studentId, newStatus) {
            if (!state.activeRosterGroupKey) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.activeRosterDateIso || getTodayDateKey();
            updateStudentAttendanceOnly(stu, dateIso, newStatus);
            saveToStorage();
            renderRosterStudentsList();
        }
        function toggleStudentDailyHomework(studentId) {
            if (!state.activeRosterGroupKey) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.activeRosterDateIso || getTodayDateKey();
            toggleStudentHomeworkOnly(stu, dateIso);
            saveToStorage();
            renderRosterStudentsList();
        }
        function toggleStudentDailyMaterial(studentId) {
            if (!state.activeRosterGroupKey) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const dateIso = state.activeRosterDateIso || getTodayDateKey();
            toggleStudentMaterialOnly(stu, dateIso);
            saveToStorage();
            renderRosterStudentsList();
        }
        function adjustStudentPositive(studentId, delta) {
            if (!state.activeRosterGroupKey) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            stu.positives = (stu.positives || 0) + delta;
            saveToStorage();
            renderRosterStudentsList();
        }
        function editStudentNote(studentId) {
            if (!state.activeRosterGroupKey) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            state.editingNoteStudentId = studentId;
            const editor = document.getElementById('student-note-editor');
            const label = document.getElementById('student-note-editor-label');
            const input = document.getElementById('student-note-editor-input');
            if (editor && label && input) {
                label.textContent = `Observación · ${stu.name}`;
                input.value = stu.note || '';
                editor.classList.remove('hidden');
                input.focus();
            }
        }
        function saveStudentNoteEditor() {
            if (!state.activeRosterGroupKey || !state.editingNoteStudentId) return;
            const stu = state.rosters[state.activeRosterGroupKey]?.students.find(s => s.id === state.editingNoteStudentId);
            const input = document.getElementById('student-note-editor-input');
            if (stu && input) {
                stu.note = input.value.trim();
                saveToStorage();
                renderRosterStudentsList();
                showToast('Observación guardada');
            }
            closeStudentNoteEditor();
        }
        function closeStudentNoteEditor() {
            state.editingNoteStudentId = null;
            const editor = document.getElementById('student-note-editor');
            if (editor) editor.classList.add('hidden');
        }
        function removeStudentFromRoster(studentId) {
            if (!state.activeRosterGroupKey) return;
            const roster = state.rosters[state.activeRosterGroupKey];
            if (!roster) return;
            const alumno = roster.students.find(s => s.id === studentId);
            if (!alumno) return;
            if (!confirm(`¿Quitar a «${alumno.name}» del grupo? Se conservará su historial de calificaciones.`)) return;
            roster.students = roster.students.filter(s => s.id !== studentId);
            if (state.editingNoteStudentId === studentId) closeStudentNoteEditor();
            saveToStorage();
            renderRosterStudentsList();
            updateUI(true);
        }
        function construirTextoAusentes(roster, dateIso) {
            if (!roster) return '';
            const sorted = getSortedStudentsCopy(roster.students);
            const absents = sorted.filter(s => getStudentAttendanceStatus(s, dateIso) === 'F').map(s => s.name);
            const delays = sorted.filter(s => getStudentAttendanceStatus(s, dateIso) === 'R').map(s => s.name);
            if (absents.length === 0 && delays.length === 0) return '';
            const parts = [];
            if (absents.length > 0) parts.push(`Faltas (${roster.label} · ${formatShortLogDate(dateIso)}): ${absents.join('; ')}`);
            if (delays.length > 0) parts.push(`Retrasos: ${delays.join('; ')}`);
            return parts.join(' | ');
        }
        async function copyTodayAbsences() {
            if (!state.activeRosterGroupKey) return;
            const roster = state.rosters[state.activeRosterGroupKey];
            const dateIso = state.activeRosterDateIso || getTodayDateKey();
            const texto = construirTextoAusentes(roster, dateIso);
            if (!texto) { showToast('No hay faltas ni retrasos marcados en esta sesión'); return; }
            const copiado = await copiarAlPortapapeles(texto);
            showToast(copiado ? 'Lista de ausentes copiada al portapapeles' : 'No se pudo copiar la lista de ausentes');
        }
        function ensureJSZipLoaded() {
            if (typeof JSZip !== 'undefined') return Promise.resolve();
            if (jsZipLoadPromise) return jsZipLoadPromise;
            jsZipLoadPromise = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = './vendor/jszip-3.10.1.min.js';
                script.async = true;
                script.onload = () => resolve();
                script.onerror = () => { jsZipLoadPromise = null; reject(new Error('No se pudo cargar JSZip')); };
                document.head.appendChild(script);
            });
            return jsZipLoadPromise;
        }
        function descargarCSVAlumnos(roster, dateIso, incluirControlDiario = true) {
            if (!roster || roster.students.length === 0) { showToast('No hay alumnos para exportar'); return; }
            triggerDownload(StudentUtils.construirCSVAlumnos(roster, dateIso, incluirControlDiario), `edupaje_alumnos_${roster.label.replace(/[^a-zA-Z0-9_-]/g, '_')}_${dateIso}_${getExportTime()}.csv`, 'text/csv;charset=utf-8;');
            showToast('Listado del grupo exportado a CSV');
        }
        function exportGroupRosterCSV() {
            if (!state.activeRosterGroupKey) return;
            const roster = state.rosters[state.activeRosterGroupKey];
            descargarCSVAlumnos(roster, state.activeRosterDateIso || getTodayDateKey());
        }
        function toggleGroupsImportMenu(forceState) {
            const menu = document.getElementById('groups-import-menu');
            const btn = document.getElementById('btn-groups-import-menu');
            if (!menu || !btn) return;
            const willShow = typeof forceState === 'boolean' ? forceState : !state.groupsImportMenuOpen;
            state.groupsImportMenuOpen = willShow;
            menu.classList.toggle('hidden', !willShow);
            btn.setAttribute('aria-expanded', String(willShow));
            if (willShow) {
                toggleNewGroupPanel(false);
                toggleGroupsExportMenu(false);
                toggleClassroomMenu(false);
            }
        }
        function toggleGroupsExportMenu(forceState) {
            const willShow = typeof forceState === 'boolean' ? forceState : !state.groupsExportMenuOpen;
            state.groupsExportMenuOpen = willShow;
            const menu = document.getElementById('groups-export-menu');
            const btn = document.getElementById('btn-groups-export-menu');
            if (!menu || !btn) return;
            menu.classList.toggle('hidden', !willShow);
            btn.setAttribute('aria-expanded', String(willShow));
            if (willShow) {
                toggleGroupsImportMenu(false);
                toggleClassroomMenu(false);
            }
        }
        function toggleClassroomMenu(forceOpen) {
            const menu = document.getElementById('classroom-menu');
            const btn = document.getElementById('btn-classroom-menu');
            if (!menu) {
                state.classroomMenuOpen = false;
                return;
            }
            const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
            state.classroomMenuOpen = nextOpen;
            menu.classList.toggle('hidden', !nextOpen);
            if (btn) btn.setAttribute('aria-expanded', String(nextOpen));
            if (nextOpen) {
                toggleGroupsImportMenu(false);
                toggleGroupsExportMenu(false);
            }
        }
        function abrirClassroomAsignatura(groupKey, asignatura) {
            toggleClassroomMenu(false);
            abrirClassroomParaGrupo(groupKey, asignatura || '');
        }
        document.addEventListener('click', (event) => {
            if (!state.classroomMenuOpen) return;
            const menu = document.getElementById('classroom-menu');
            const btn = document.getElementById('btn-classroom-menu');
            if ((menu && menu.contains(event.target)) || (btn && btn.contains(event.target))) return;
            toggleClassroomMenu(false);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && state.classroomMenuOpen) toggleClassroomMenu(false);
        });
        function exportViewGroupCSV() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const roster = state.rosters[groupKey];
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            descargarCSVAlumnos(roster, dateIso, !esModoSoloListadoEnGrupos(dateIso));
        }
        function exportAppointmentsCSV() {
            const citas = Array.isArray(state.appointments) ? state.appointments : [];
            if (citas.length === 0) {
                showToast('No hay citas para exportar');
                return;
            }
            const csv = AppointmentUtils.construirCSVCitas(citas);
            triggerDownload(csv, `edupaje_citas_${getTodayDateKey()}_${getExportTime()}.csv`, 'text/csv;charset=utf-8;');
            showToast('Citas exportadas a CSV (todas)');
        }
        function exportViewGroupHistoryCSV() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const roster = state.rosters[groupKey];
            if (!roster || roster.students.length === 0) { showToast('No hay alumnos para exportar'); return; }
            const slug = roster.label.replace(/[^a-zA-Z0-9_-]/g, '_');
            triggerDownload(StudentUtils.construirCSVHistorialAlumnos(roster), `edupaje_historial_${slug}_${getTodayDateKey()}_${getExportTime()}.csv`, 'text/csv;charset=utf-8;');
            showToast('Historial del grupo exportado a CSV');
        }
        function exportGroupDataJSON() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const roster = state.rosters[groupKey];
            if (!roster) { showToast('No hay datos del grupo para exportar'); return; }

            const slug = (roster.label || groupKey).replace(/[^a-zA-Z0-9_-]/g, '_');
            const studentIds = new Set((roster.students || []).map(s => s.id));
            const groupLabelLower = String(roster.label || '').trim().toLowerCase();

            const groupGradeValues = {};
            Object.entries(state.gradeValues || {}).forEach(([studentId, actsMap]) => {
                if (studentIds.has(studentId)) {
                    groupGradeValues[studentId] = actsMap;
                }
            });

            const groupAppointments = (state.appointments || []).filter(appt => {
                if (appt.studentId && studentIds.has(appt.studentId)) return true;
                if (groupLabelLower && String(appt.group || '').trim().toLowerCase() === groupLabelLower) return true;
                return false;
            });

            const payload = {
                app: 'EduPaje',
                tipo: 'grupo',
                version: 2,
                exportedAt: new Date().toISOString(),
                groupKey,
                group: JSON.parse(JSON.stringify(roster)),
                gradeConfigs: state.gradeConfigs?.[groupKey] ? { [groupKey]: state.gradeConfigs[groupKey] } : {},
                gradeActivities: getGroupGradeActivities(groupKey),
                gradeValues: groupGradeValues,
                sessionLogs: {
                    [`log_group::${groupKey}`]: state.sessionLogs?.[`log_group::${groupKey}`] || []
                },
                tasks: {
                    [`group::${groupKey}`]: state.tasks?.[`group::${groupKey}`] || []
                },
                appointments: groupAppointments
            };

            triggerDownload(
                JSON.stringify(payload, null, 2),
                `edupaje_grupo_${slug}_${getTodayDateKey()}_${getExportTime()}.json`,
                'application/json'
            );
            showToast('Datos completos del grupo exportados a JSON');
        }
        function exportGroupGradesCSV() {
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey) return;
            const roster = state.rosters[groupKey];
            if (!roster || !(roster.students || []).length) {
                showToast('No hay alumnos en el grupo para exportar');
                return;
            }

            const groupInfo = getAllTeachingGroups().find(g => g.key === groupKey);
            const groupSubjects = groupInfo ? groupInfo.subjects : [];
            const activeSubjFilter = (groupSubjects.length > 1 && groupSubjects.includes(state.selectedGradeSubjectFilter))
                ? state.selectedGradeSubjectFilter
                : 'all';

            const actividades = getGroupGradeActivities(groupKey).filter(a =>
                activeSubjFilter === 'all' || !a.subject || a.subject === activeSubjFilter
            );

            const periodOrder = { E1: 1, R1: 2, E2: 3, R2: 4, E3: 5, R3: 6, RF: 7 };
            actividades.sort((a, b) => {
                const pa = periodOrder[a.periodId] || 99;
                const pb = periodOrder[b.periodId] || 99;
                if (pa !== pb) return pa - pb;
                return String(a.date || '').localeCompare(String(b.date || ''));
            });

            const csv = GradeEngine.construirCSVCalificacionesGrupo({
                alumnos: roster.students || [],
                actividadesColumnas: actividades,
                actividadesResumen: getGroupGradeActivities(groupKey),
                values: state.gradeValues || {},
                config: getGradeConfigForGroup(groupKey),
                mostrarAsignatura: activeSubjFilter === 'all'
            });

            const slug = (roster.label || groupKey).replace(/[^a-zA-Z0-9_-]/g, '_');
            const subjSlug = activeSubjFilter !== 'all' ? '_' + activeSubjFilter.replace(/[^a-zA-Z0-9_-]/g, '_') : '';

            triggerDownload(
                csv,
                `edupaje_notas_${slug}${subjSlug}_${getTodayDateKey()}_${getExportTime()}.csv`,
                'text/csv;charset=utf-8;'
            );
            showToast('Calificaciones exportadas a CSV');
        }
        function renderGroupsView() {
            const pillsEl = document.getElementById('groups-selector-pills');
            const panelEl = document.getElementById('groups-active-panel');
            const subtabsEl = document.getElementById('groups-subtabs');
            const activeActionsEl = document.getElementById('groups-header-active-actions');
            state.classroomMenuOpen = false;
            if (!pillsEl || !panelEl) return;

            const groups = getAllTeachingGroups();
            if (groups.length === 0) {
                if (subtabsEl) subtabsEl.innerHTML = '';
                if (activeActionsEl) activeActionsEl.innerHTML = '';
                pillsEl.innerHTML = `<span class="text-xs text-[#475569] dark:text-gray-400">No hay grupos configurados todavía.</span>`;
                panelEl.innerHTML = `
                    <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-8 text-center">
                        <p class="text-sm font-medium text-[#475569] dark:text-gray-400">Añade sesiones de clase en tu horario o crea un grupo nuevo arriba para gestionar tu alumnado.</p>
                        <div class="mt-3 flex items-center justify-center gap-2">
                            <button type="button" onclick="openModal('modal-schedule')" class="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold">Configurar horario</button>
                            <button type="button" onclick="toggleNewGroupPanel(true)" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1A1D24] text-[#0F172A] dark:text-white text-xs font-semibold">+ Nuevo grupo</button>
                        </div>
                    </div>
                `;
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return;
            }

            if (!state.selectedGroupViewKey || !groups.some(g => g.key === state.selectedGroupViewKey)) {
                const { minutes } = getCurrentMinutesAndTime();
                const realStatus = getRealTodayStatus(minutes);
                const activeClass = realStatus.activeSession && realStatus.activeSession.type === 'class'
                    ? getGroupRosterKey(realStatus.activeSession)
                    : null;
                state.selectedGroupViewKey = (activeClass && groups.some(g => g.key === activeClass))
                    ? activeClass
                    : groups[0].key;
            }

            pillsEl.innerHTML = groups.map(g => {
                const isSelected = g.key === state.selectedGroupViewKey;
                const countBadge = g.students.length > 0
                    ? `<span class="px-1.5 py-0.2 rounded-full text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]'}">${g.students.length}</span>`
                    : '';
                return `
                    <button type="button" onclick="selectGroupInView(${valorJSParaAtributo(g.key)})" class="px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1.5 border transition-all ${
                        isSelected
                            ? 'bg-[#0F172A] dark:bg-[#23272F] text-white border-[#0F172A] dark:border-[#3B82F6]/60 shadow-xs'
                            : 'bg-[#F8FAFC] dark:bg-[#090A0C] text-[#475569] dark:text-gray-300 border-[#E2E8F0] dark:border-[#1E222A] hover:text-[#0F172A] dark:hover:text-white'
                    }">
                        <span>${escapeHTML(getGroupDisplayLabel(g.key))}</span>
                        ${countBadge}
                    </button>
                `;
            }).join('');

            const currentGroup = groups.find(g => g.key === state.selectedGroupViewKey) || groups[0];
            const dateIso = state.groupsAttendanceDate || getTodayDateKey();
            const todayIso = getTodayDateKey();
            const diaNoLectivo = esDiaNoLectivo(dateIso);
            const motivoNoLectivo = diaNoLectivo ? getMotivoNoLectivo(dateIso) : '';
            const modoSoloListado = esModoSoloListadoEnGrupos(dateIso);

            const logBucketKey = `log_group::${currentGroup.key}`;
            const groupLogs = state.sessionLogs[logBucketKey] || [];
            const latestLog = groupLogs.length > 0 ? groupLogs[0] : null;

            const taskBucketKey = `group::${currentGroup.key}`;
            const groupTasks = (state.tasks[taskBucketKey] || []).filter(t => !t.done);

            const students = getSortedStudentsCopy(currentGroup.students);
            let countP = 0, countF = 0, countR = 0, countD = 0, countM = 0;
            students.forEach(s => {
                const st = getStudentAttendanceStatus(s, dateIso);
                if (st === 'F') countF++;
                else if (st === 'R') countR++;
                else countP++;
                if (getStudentHomeworkFlag(s, dateIso)) countD++;
                if (getStudentMaterialFlag(s, dateIso)) countM++;
            });

            const query = (state.groupsSearchQuery || '').trim().toLowerCase();
            const filterMode = state.groupsFilterMode || 'all';
            const filteredStudents = students.filter(s => {
                if (query && !s.name.toLowerCase().includes(query) && !(s.nre && String(s.nre).toLowerCase().includes(query)) && !(s.note && s.note.toLowerCase().includes(query))) {
                    return false;
                }
                const st = getStudentAttendanceStatus(s, dateIso);
                const hw = getStudentHomeworkFlag(s, dateIso);
                const mat = getStudentMaterialFlag(s, dateIso);
                if (filterMode === 'incidents') return st !== 'P' || hw || mat || (s.absences || 0) > 0 || (s.delays || 0) > 0 || (s.homeworkFails || 0) > 0 || (s.materialFails || 0) > 0;
                if (filterMode === 'notes') return Boolean(s.note && s.note.trim());
                if (filterMode === 'positives') return (s.positives || 0) > 0;
                return true;
            });

            const editingStudent = state.editingViewNoteStudentId
                ? students.find(s => s.id === state.editingViewNoteStudentId)
                : null;

            const studentsRowsHtml = students.length === 0
                ? `
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-dashed border-[#CBD5E1] dark:border-[#262B36] rounded-xl p-6 text-center space-y-2">
                        <p class="text-xs font-semibold text-[#0F172A] dark:text-white">Aún no hay alumnos cargados en ${escapeHTML(getGroupDisplayLabel(currentGroup.key))}</p>
                        <p class="text-[11px] text-[#475569] dark:text-gray-400">Usa <strong>"Cargar alumnado"</strong> arriba para cargar el alumnado y empezar a pasar lista.</p>
                    </div>
                `
                : (filteredStudents.length === 0
                    ? `<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-6">Ningún alumno coincide con el filtro actual.</p>`
                    : filteredStudents.map(stu => {
                        const globalIdx = students.indexOf(stu);
                        const status = getStudentAttendanceStatus(stu, dateIso);
                        const hasHomeworkFail = getStudentHomeworkFlag(stu, dateIso);
                        const hasMaterialFail = getStudentMaterialFlag(stu, dateIso);
                        const btnStatus = (code, label, activeClasses, titleText) => `<button type="button" title="${titleText}" onclick="setViewStudentDailyStatus(${valorJSParaAtributo(stu.id)}, '${code}')" class="w-7 h-7 sm:w-6 sm:h-6 rounded-md text-[10px] font-bold border transition-all leading-none flex items-center justify-center ${status === code ? activeClasses : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-slate-400'}">${label}</button>`;
                        const btnHomework = `<button type="button" title="Sin deberes (independiente de asistencia y material)" onclick="toggleViewStudentDailyHomework(${valorJSParaAtributo(stu.id)})" class="roster-slash-btn w-7 h-7 sm:w-6 sm:h-6 rounded-md text-[10px] font-bold border transition-all leading-none flex items-center justify-center ${hasHomeworkFail ? 'bg-purple-600 text-white border-purple-600 ring-1 ring-purple-400/50' : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-purple-400'}"><span class="roster-slash-letter">D</span></button>`;
                        const btnMaterial = `<button type="button" title="Sin material (independiente de asistencia y deberes)" onclick="toggleViewStudentDailyMaterial(${valorJSParaAtributo(stu.id)})" class="roster-slash-btn w-7 h-7 sm:w-6 sm:h-6 rounded-md text-[10px] font-bold border transition-all leading-none flex items-center justify-center ${hasMaterialFail ? 'bg-blue-600 text-white border-blue-600 ring-1 ring-blue-400/50' : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A] hover:border-blue-400'}"><span class="roster-slash-letter">M</span></button>`;
                        const ptsLabel = stu.positives > 0 ? `+${stu.positives}` : `${stu.positives || 0}`;
                        const statsTooltip = `Positivos: ${ptsLabel} | Faltas: ${stu.absences || 0} | Retrasos: ${stu.delays || 0} | Sin deberes: ${stu.homeworkFails || 0} | Sin material: ${stu.materialFails || 0}`;
                        const cumpleHoy = esCumpleaniosHoy(stu.birthDate);
                        const edadCumple = cumpleHoy ? calculateAgeFromIso(stu.birthDate) : null;
                        const cumpleTitulo = cumpleHoy ? `Cumple años hoy${edadCumple !== null ? ` (${edadCumple} años)` : ''}` : '';
                        const controlesDiariosHtml = modoSoloListado ? '' : `
                            <div class="flex items-center gap-1 sm:gap-0.5">
                                ${btnStatus('P', 'P', 'bg-[#16A34A] text-white border-[#16A34A]', 'Presente')}
                                ${btnStatus('F', 'F', 'bg-rose-600 text-white border-rose-600', 'Falta de asistencia')}
                                ${btnStatus('R', 'R', 'bg-amber-500 text-white border-amber-500', 'Retraso')}
                                <span class="w-px h-4 bg-[#E2E8F0] dark:bg-[#1E222A] mx-0.5"></span>
                                ${btnHomework}
                                ${btnMaterial}
                            </div>
                        `;

                        return `
                            <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl px-2.5 py-2 transition-colors overflow-hidden">
                                <div class="grupos-fila flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                    <div onclick="openStudentProfileModal(${valorJSParaAtributo(currentGroup.key)}, ${valorJSParaAtributo(stu.id)})" title="Pulsa para abrir ficha completa del alumno" class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group">
                                        <span class="text-[11px] font-mono text-slate-400 dark:text-gray-500 w-5 shrink-0 text-right">${globalIdx + 1}.</span>
                                        ${renderStudentAvatarHTML(stu, 'w-7 h-7 text-[10px] rounded-full')}
                                        <div class="min-w-0 flex-1">
                                            <div class="text-xs font-semibold text-[#0F172A] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors flex items-center gap-1.5 min-w-0">
                                                <span class="truncate flex-1 min-w-0">${escapeHTML(stu.name || 'Alumno sin nombre')}</span>
                                                ${cumpleHoy ? `<span title="${escapeHTML(cumpleTitulo)}" aria-label="${escapeHTML(cumpleTitulo)}" class="shrink-0 text-[11px] leading-none">🎂</span>` : ''}
                                                ${(stu.logs && stu.logs.length > 0) ? `<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] shrink-0">${stu.logs.length}</span>` : ''}
                                            </div>
                                            <div title="${escapeHTML(statsTooltip)}" class="text-[10px] font-mono text-[#475569] dark:text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                                <span>Pos: <strong class="text-[#16A34A] dark:text-[#22C55E]">${escapeHTML(ptsLabel)}</strong></span>
                                                <span>F: <strong>${stu.absences || 0}</strong></span>
                                                <span>R: <strong>${stu.delays || 0}</strong></span>
                                                <span>D: <strong class="text-purple-600 dark:text-purple-400">${stu.homeworkFails || 0}</strong></span>
                                                <span>M: <strong class="text-blue-600 dark:text-blue-400">${stu.materialFails || 0}</strong></span>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="grupos-acciones flex items-center ${modoSoloListado ? 'justify-end' : 'justify-between sm:justify-end'} gap-1 shrink-0 pl-7 sm:pl-0">
                                        ${controlesDiariosHtml}
                                        <div class="flex items-center gap-1">
                                            ${modoSoloListado ? '' : `
                                                <div class="flex items-center bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-md overflow-hidden ml-0.5">
                                                    <button type="button" onclick="adjustViewStudentPositive(${valorJSParaAtributo(stu.id)}, 1)" title="Sumar +1 positivo" class="px-1.5 py-1 text-[10px] font-bold text-[#16A34A] dark:text-[#22C55E] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 leading-none">+1</button>
                                                    <span title="${escapeHTML(statsTooltip)}" class="px-1 text-[10px] font-bold text-[#0F172A] dark:text-gray-200 tabular-nums leading-none">${escapeHTML(ptsLabel)}</span>
                                                    <button type="button" onclick="adjustViewStudentPositive(${valorJSParaAtributo(stu.id)}, -1)" title="Restar -1" class="px-1.5 py-1 text-[10px] font-bold text-[#475569] dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-[#1A1D24] leading-none">-</button>
                                                </div>
                                            `}
                                            <button type="button" onclick="editViewStudentNote(${valorJSParaAtributo(stu.id)})" title="${stu.note ? 'Editar observación' : 'Añadir observación'}" class="w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center ${stu.note ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300' : 'text-slate-400 hover:text-[#0F172A] dark:hover:text-white'}">
                                                <i data-lucide="message-square-plus" class="w-3.5 h-3.5"></i>
                                            </button>
                                            <button type="button" onclick="openAppointmentModal({ studentName: ${valorJSParaAtributo(stu.name)}, group: ${valorJSParaAtributo(currentGroup.label)} })" title="Agendar cita con la familia de ${escapeHTML(stu.name)}" class="w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50">
                                                <i data-lucide="calendar-plus" class="w-3.5 h-3.5"></i>
                                            </button>
                                            <button type="button" onclick="removeViewStudentFromRoster(${valorJSParaAtributo(stu.id)})" title="Eliminar alumno" class="w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-red-500">
                                                <i data-lucide="x" class="w-3.5 h-3.5"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                ${stu.note ? `<div class="pl-7 pt-1 text-[11px] text-amber-700 dark:text-amber-300 break-words">📝 ${escapeHTML(stu.note)}</div>` : ''}
                            </div>
                        `;
                    }).join(''));

            const subView = ['list', 'grades', 'diary', 'seating'].includes(state.groupsSubView) ? state.groupsSubView : 'list';
            state.groupsSubView = subView;
            const activitiesCount = getGroupGradeActivities(currentGroup.key).length;
            const pendingTasksCount = groupTasks.length;

            const subBtn = (id, label, shortLabel, icon, count, countKind) => {
                const active = subView === id;
                let badge = '';
                if (count !== null && count !== undefined) {
                    const inactiveBadge = countKind === 'grades'
                        ? 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
                        : 'bg-blue-100 dark:bg-blue-950 text-[#2563EB] dark:text-[#60A5FA]';
                    badge = `<span class="shrink-0 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : inactiveBadge}">${count}</span>`;
                }
                return `
                    <button type="button" onclick="setGroupsSubView('${id}')" id="btn-groups-sub-${id}" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}" class="w-full ${active
                        ? 'min-w-0 py-1.5 px-1.5 sm:px-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs'
                        : 'min-w-0 py-1.5 px-1.5 sm:px-2.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all flex items-center justify-center gap-1 sm:gap-1.5'}">
                        <i data-lucide="${icon}" class="w-3.5 h-3.5 shrink-0"></i>
                        <span class="hidden md:inline truncate">${label}</span>
                        <span class="hidden sm:inline md:hidden truncate">${shortLabel}</span>
                        ${badge}
                    </button>
                `;
            };

            const isToday = dateIso === todayIso;

            const panelList = `
                <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                    <div class="flex flex-wrap items-start justify-end sm:justify-between gap-3">
                        <div class="hidden sm:block">
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">${modoSoloListado ? 'Listado del grupo' : 'Listado y control diario'}</h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">${modoSoloListado ? 'Consulta el alumnado, notas y citas sin registrar asistencia ni positivos.' : 'Pasa lista y registra incidencias del día.'}</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <div class="flex items-center bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-0.5">
                                <button type="button" onclick="setGroupsOnlyListing(false)" ${diaNoLectivo && !state.groupsNonLectivoOverride ? 'disabled title="Día no lectivo"' : ''} class="px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${!modoSoloListado ? 'bg-[#2563EB] text-white' : 'text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white disabled:opacity-40'}">Control diario</button>
                                <button type="button" onclick="setGroupsOnlyListing(true)" class="px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${modoSoloListado ? 'bg-[#2563EB] text-white' : 'text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white'}">Solo listado</button>
                            </div>
                            <button type="button" onclick="openAppointmentModal({ group: ${valorJSParaAtributo(currentGroup.label)} })" title="Nueva cita" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/50 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                                <i data-lucide="calendar-plus" class="w-3.5 h-3.5"></i>
                                <span class="hidden sm:inline">+ Cita</span>
                            </button>
                            ${modoSoloListado ? '' : `
                                <button type="button" onclick="copyViewAbsences()" title="Copiar ausentes" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                                    <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                                    <span class="hidden sm:inline">Ausentes</span>
                                </button>
                            `}
                            <div class="relative">
                                <button type="button" id="btn-groups-export-menu" onclick="toggleGroupsExportMenu()" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/50 text-xs font-semibold text-[#16A34A] dark:text-[#22C55E] flex items-center gap-1">
                                    <i data-lucide="download" class="w-3.5 h-3.5"></i>
                                    <span class="hidden sm:inline">Exportar ▾</span>
                                </button>
                                <div id="groups-export-menu" class="${state.groupsExportMenuOpen ? '' : 'hidden'} absolute right-0 top-full mt-1.5 w-72 bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#262B36] rounded-xl p-1.5 shadow-xl z-30 space-y-0.5">
                                    <button type="button" onclick="elegirExportacionGrupos('dia')" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                        <i data-lucide="file-spreadsheet" class="w-4 h-4 text-[#16A34A] dark:text-[#22C55E] shrink-0 mt-0.5"></i>
                                        <span class="min-w-0">
                                            <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Listado del día (CSV)</span>
                                            <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Asistencia, deberes, materiales, acumulados y observaciones de ${escapeHTML(formatearFechaPlumier(dateIso))}</span>
                                        </span>
                                    </button>
                                    <button type="button" onclick="elegirExportacionGrupos('historial')" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                        <i data-lucide="history" class="w-4 h-4 text-[#16A34A] dark:text-[#22C55E] shrink-0 mt-0.5"></i>
                                        <span class="min-w-0">
                                            <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Historial de todas las fechas (CSV)</span>
                                            <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Una fila por alumno y fecha registrada, sin acumulados por fila</span>
                                        </span>
                                    </button>
                                    <button type="button" onclick="elegirExportacionGrupos('json')" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                        <i data-lucide="file-json" class="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5"></i>
                                        <span class="min-w-0">
                                            <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Datos del grupo (JSON)</span>
                                            <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Historial, bitácora y notas del grupo</span>
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Navegador Unificado de Tiempos -->
                    <div class="flex items-center justify-between gap-1 px-1.5 py-1 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A]">
                        <div class="flex items-center gap-0.5 shrink-0">
                            <button type="button" onclick="irDiaLectivoAnterior()" title="Lectivo anterior («)" aria-label="Lectivo anterior" class="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-gray-400 hover:bg-slate-200/60 dark:hover:bg-[#1E222A] hover:text-[#0F172A] dark:hover:text-white transition-colors">
                                <i data-lucide="chevrons-left" class="w-4 h-4"></i>
                            </button>
                            <button type="button" onclick="moverFechaGrupo(-1)" title="Día anterior (‹)" aria-label="Día anterior" class="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-gray-400 hover:bg-slate-200/60 dark:hover:bg-[#1E222A] hover:text-[#0F172A] dark:hover:text-white transition-colors">
                                <i data-lucide="chevron-left" class="w-4 h-4"></i>
                            </button>
                        </div>

                        <div class="relative flex items-center min-w-0">
                            <button type="button"
                                onclick="abrirSelectorFecha(this.parentElement.querySelector('input[type=date]'))"
                                title="Pulsa para elegir fecha en el calendario"
                                class="px-2 py-1 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-200/50 dark:hover:bg-[#1E222A] transition-colors flex items-center gap-1.5 cursor-pointer min-w-0">
                                <span class="truncate">${escapeHTML(formatDateWithRelative(dateIso))}</span>
                                <i data-lucide="calendar" class="w-3.5 h-3.5 opacity-60 shrink-0"></i>
                            </button>
                            <input type="date"
                                value="${escapeHTML(dateIso)}"
                                onchange="if (this.value) setGroupsAttendanceDate(this.value)"
                                aria-label="Elegir fecha"
                                class="sr-only pointer-events-none">
                        </div>

                        <div class="flex items-center gap-0.5 shrink-0">
                            <button type="button" onclick="moverFechaGrupo(1)" title="Día siguiente (›)" aria-label="Día siguiente" class="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-gray-400 hover:bg-slate-200/60 dark:hover:bg-[#1E222A] hover:text-[#0F172A] dark:hover:text-white transition-colors">
                                <i data-lucide="chevron-right" class="w-4 h-4"></i>
                            </button>
                            <button type="button" onclick="irProximoDiaLectivo()" title="Lectivo siguiente (»)" aria-label="Lectivo siguiente" class="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-gray-400 hover:bg-slate-200/60 dark:hover:bg-[#1E222A] hover:text-[#0F172A] dark:hover:text-white transition-colors">
                                <i data-lucide="chevrons-right" class="w-4 h-4"></i>
                            </button>
                            <span class="w-px h-4 bg-[#E2E8F0] dark:bg-[#1E222A] mx-0.5"></span>
                            <button type="button" onclick="setGroupsAttendanceDate(getTodayDateKey())" title="Ir a hoy (punto actual)" aria-label="Ir a hoy" class="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#2563EB] dark:text-[#60A5FA] hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors ${isToday ? 'opacity-40' : ''}">
                                <i data-lucide="locate-fixed" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>

                    ${diaNoLectivo ? `
                        <div class="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium">
    <i data-lucide="calendar-off" class="w-4 h-4 shrink-0"></i>
    <span class="truncate">${escapeHTML(motivoNoLectivo)} · No lectivo</span>
</div>
                    ` : `
                        ${modoSoloListado ? '' : `
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span class="text-[11px] font-bold text-[#0F172A] dark:text-white">Control diario:</span>
                                <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                                    <span title="Presentes" class="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] dark:text-[#22C55E]">P: ${countP}</span>
                                    <span title="Faltas" class="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">F: ${countF}</span>
                                    <span title="Retrasos" class="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">R: ${countR}</span>
                                    <span title="Sin deberes" class="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">D: ${countD}</span>
                                    <span title="Sin material" class="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">M: ${countM}</span>
                                </div>
                            </div>
                        `}
                    `}

                    ${students.length > 0 ? `
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div class="relative flex-1">
                                <input type="text" value="${escapeHTML(state.groupsSearchQuery || '')}" oninput="setGroupsSearchQuery(this.value)" placeholder="Buscar alumno/a, NRE o nota..." class="w-full bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl px-3 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                            <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
                                <button type="button" onclick="setGroupsFilterMode('all')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${filterMode === 'all' ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'text-[#475569] dark:text-gray-400'}">Todos (${students.length})</button>
                                <button type="button" onclick="setGroupsFilterMode('incidents')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${filterMode === 'incidents' ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'text-[#475569] dark:text-gray-400'}">Incidencias</button>
                                <button type="button" onclick="setGroupsFilterMode('notes')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${filterMode === 'notes' ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'text-[#475569] dark:text-gray-400'}">Con nota</button>
                                <button type="button" onclick="setGroupsFilterMode('positives')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${filterMode === 'positives' ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'text-[#475569] dark:text-gray-400'}">Positivos</button>
                            </div>
                        </div>
                    ` : ''}

                    ${editingStudent ? `
                        <div class="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 space-y-2">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-amber-800 dark:text-amber-300 truncate">Observación · ${escapeHTML(editingStudent.name)}</span>
                                <button type="button" onclick="cancelViewStudentNote()" class="text-amber-700 dark:text-amber-400 hover:opacity-75">
                                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                                </button>
                            </div>
                            <div class="flex gap-1.5">
                                <input type="text" id="view-student-note-input" value="${escapeHTML(editingStudent.note || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();saveViewStudentNote();}" placeholder="Ej. Sale 10 min antes / Adaptación / Trabaja muy bien" class="flex-1 bg-white dark:bg-[#121418] border border-amber-300 dark:border-amber-800 rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-amber-500">
                                <button type="button" onclick="saveViewStudentNote()" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white shrink-0">Guardar</button>
                            </div>
                        </div>
                    ` : ''}

                    <div class="space-y-1.5">
                        ${studentsRowsHtml}
                    </div>
                </div>
            `;

            const panelGrades = renderGradesTableForGroup(currentGroup.key, getSortedStudentsCopy(currentGroup.students));

            const panelDiary = `
                <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
                    <div class="hidden sm:block">
                        <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">Diario y recordatorios</h3>
                        <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Anota el avance del grupo y guarda recordatorios pendientes.</p>
                    </div>
                    <div class="grid grid-cols-1 gap-3">
                        <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 flex items-center gap-1.5">
                                    <i data-lucide="book-marked" class="w-3.5 h-3.5 text-[#16A34A] dark:text-[#22C55E]"></i>
                                    Diario del grupo
                                </span>
                                ${latestLog ? `<span class="text-[10px] font-semibold text-[#16A34A] dark:text-[#22C55E]">Última: ${escapeHTML(formatShortLogDate(latestLog.date))}</span>` : ''}
                            </div>
                            ${latestLog
                                ? `<p class="text-xs text-[#0F172A] dark:text-gray-200 bg-white dark:bg-[#121418] border border-emerald-200/80 dark:border-emerald-800/50 rounded-lg px-2.5 py-1.5">${escapeHTML(latestLog.text)}</p>`
                                : `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">Sin anotaciones recientes en el diario.</p>`
                            }
                            <div class="flex gap-1.5">
                                <input type="text" id="view-group-log-input" onkeydown="if(event.key==='Enter'){event.preventDefault();addQuickGroupLogFromView();}" placeholder="Anotar avance de hoy..." class="flex-1 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-emerald-600">
                                <button type="button" onclick="addQuickGroupLogFromView()" class="px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-xs font-semibold text-white shrink-0">Anotar</button>
                            </div>
                        </div>

                        <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                            <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 flex items-center gap-1.5">
                                <i data-lucide="check-square" class="w-3.5 h-3.5 text-[#2563EB] dark:text-[#3B82F6]"></i>
                                Recordatorios del grupo (${groupTasks.length})
                            </span>
                            ${groupTasks.length > 0 ? `
                                <div class="flex flex-wrap gap-1.5">
                                    ${groupTasks.map(t => `
                                        <button type="button" onclick="toggleSessionTask(${valorJSParaAtributo(taskBucketKey)}, ${valorJSParaAtributo(t.id)})" title="Pulsa para completar" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] border border-blue-200 dark:border-blue-800/60 hover:line-through">
                                            <i data-lucide="square" class="w-3 h-3 shrink-0"></i>
                                            <span class="truncate max-w-[200px]">${escapeHTML(t.text)}</span>
                                        </button>
                                    `).join('')}
                                </div>
                            ` : `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">No hay recordatorios pendientes para este grupo.</p>`}
                            <div class="flex gap-1.5">
                                <input type="text" id="view-group-task-input" onkeydown="if(event.key==='Enter'){event.preventDefault();addQuickGroupTaskFromView();}" placeholder="Nuevo recordatorio para el grupo..." class="flex-1 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                                <button type="button" onclick="addQuickGroupTaskFromView()" class="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white shrink-0">Añadir</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const panelSeating = subView === 'seating' ? `<div id="seating-panel-root">${renderSeatingPanel(currentGroup.key)}</div>` : '';

            const activePanel = subView === 'grades' ? panelGrades : (subView === 'diary' ? panelDiary : (subView === 'seating' ? panelSeating : panelList));
            const classroomLinks = Object.entries(obtenerMapaUrlsClassroomGrupo(currentGroup.key))
                .filter(([, url]) => typeof url === 'string' && url.trim())
                .map(([subject, url]) => ({ subject: String(subject || '').trim(), url }));
            const classroomCount = classroomLinks.length;
            const classroomAction = classroomCount > 1
                ? 'toggleClassroomMenu()'
                : `abrirClassroomParaGrupo(${valorJSParaAtributo(currentGroup.key)}${classroomCount === 1 ? `, ${valorJSParaAtributo(classroomLinks[0].subject)}` : ''})`;
            const classroomTitle = classroomCount > 1 ? 'Elegir enlace de Classroom' : 'Abrir Classroom';

            if (activeActionsEl) {
                activeActionsEl.innerHTML = `
                    <button type="button" onclick="openGroupScheduleModal(${valorJSParaAtributo(currentGroup.key)})" class="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#181B22] hover:bg-slate-100 dark:hover:bg-[#20242E] border border-[#E2E8F0] dark:border-[#262B36] text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5 transition-colors" title="Ver horario del grupo" aria-label="Ver horario del grupo">
                        <i data-lucide="calendar-days" class="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]"></i>
                        <span class="hidden sm:inline">Horario</span>
                    </button>
                    <div class="relative inline-flex">
                        <button type="button" onclick="${classroomAction}" ${classroomCount > 1 ? 'id="btn-classroom-menu" aria-haspopup="true" aria-expanded="false"' : ''} class="p-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/60 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors flex items-center gap-1.5" title="${classroomTitle}" aria-label="${classroomTitle}">
                            <i data-lucide="book-open" class="w-3.5 h-3.5"></i>
                            <span class="hidden sm:inline">Classroom</span>
                            ${classroomCount > 1 ? '<i data-lucide="chevron-down" class="w-3 h-3 opacity-70"></i>' : ''}
                        </button>
                        ${classroomCount > 1 ? `
                            <div id="classroom-menu" class="hidden absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#262B36] rounded-xl p-1.5 shadow-xl z-30 space-y-0.5">
                                ${classroomLinks.map(enlace => `
                                    <button type="button" onclick="abrirClassroomAsignatura(${valorJSParaAtributo(currentGroup.key)}, ${valorJSParaAtributo(enlace.subject)})" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-center gap-2">
                                        <i data-lucide="book-open" class="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"></i>
                                        <span class="min-w-0 text-xs font-semibold text-[#0F172A] dark:text-white truncate">${escapeHTML(enlace.subject)}</span>
                                    </button>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    ${(!currentGroup.fromSchedule && students.length === 0) ? `
                        <button type="button" onclick="deleteEmptyCustomGroup(${valorJSParaAtributo(currentGroup.key)})" class="text-[11px] text-rose-600 dark:text-rose-400 hover:underline">Eliminar grupo</button>
                    ` : ''}
                `;
            }
            if (subtabsEl) {
                subtabsEl.innerHTML = `
                    ${subBtn('list', 'Listado', 'Lista', 'users', null, null)}
                    ${subBtn('grades', 'Calificaciones', 'Notas', 'graduation-cap', activitiesCount, 'grades')}
                    ${subBtn('diary', 'Diario', 'Diario', 'book-marked', pendingTasksCount, 'diary')}
                    ${subBtn('seating', 'Plano', 'Plano', 'layout-grid', null, null)}
                `;
            }

            panelEl.innerHTML = activePanel;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function openGroupScheduleModal(groupKey) {
            const key = String(groupKey || '').toLowerCase();
            const groupLabel = typeof getGroupDisplayLabel === 'function'
                ? getGroupDisplayLabel(key)
                : (state.rosters?.[key]?.label || getAllTeachingGroups().find(g => g.key === key)?.label || key);
            const titulo = document.getElementById('group-schedule-modal-title');
            const body = document.getElementById('group-schedule-modal-body');
            if (titulo) titulo.textContent = `Horario · ${groupLabel}`;
            if (!body) return;

            const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
            const franjasMap = new Map();
            (state.schedule || []).forEach(s => {
                const idFranja = `${s.start}–${s.end}`;
                if (!franjasMap.has(idFranja)) franjasMap.set(idFranja, { start: s.start, end: s.end });
            });
            const franjas = Array.from(franjasMap.values())
                .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start) || timeToMinutes(a.end) - timeToMinutes(b.end));

            const cabecera = `
                <div class="grid grid-cols-5 gap-1 mb-1">
                    ${dias.map(dia => `
                        <div class="text-center text-[10px] font-bold text-[#475569] dark:text-gray-400 py-1">${escapeHTML(dia)}</div>
                    `).join('')}
                </div>
            `;
            const filas = franjas.length === 0
                ? `<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-6">No hay sesiones registradas en el horario.</p>`
                : franjas.map(franja => `
                    <div class="grid grid-cols-5 gap-1 mb-1">
                        ${dias.map(dia => {
                            const sesion = (state.schedule || []).find(s => s.day === dia && s.start === franja.start && s.end === franja.end);
                            const intervalo = `${escapeHTML(franja.start)}–${escapeHTML(franja.end)}`;
                            if (!sesion || getGroupRosterKey(sesion) !== key) {
                                return `<div class="rounded-lg border border-[#E2E8F0] dark:border-[#1E222A] bg-[#F8FAFC]/60 dark:bg-[#090A0C]/60 px-1 py-1.5 text-center opacity-45">
                                    <div class="text-[9px] text-[#475569] dark:text-gray-400 tabular-nums leading-tight">${intervalo}</div>
                                </div>`;
                            }
                            const nombreCompleto = sesion.title || '';
                            const siglas = nombreCompleto.slice(0, 3).toUpperCase();
                            const aula = sesion.room || '';
                            return `<div class="rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/50 px-1 py-1.5 text-center" title="${escapeHTML(nombreCompleto)}${aula ? ` · ${aula}` : ''}">
                                <div class="text-[9px] text-[#475569] dark:text-gray-400 tabular-nums leading-tight">${intervalo}</div>
                                <div class="text-[10px] font-bold text-[#0F172A] dark:text-white leading-tight truncate">${escapeHTML(siglas)}</div>
                                <div class="text-[9px] text-[#2563EB] dark:text-[#60A5FA] leading-tight truncate">${escapeHTML(aula)}</div>
                            </div>`;
                        }).join('')}
                    </div>
                `).join('');

            body.innerHTML = `<div class="overflow-x-auto"><div class="min-w-[360px]">${cabecera}${filas}</div></div>`;
            openModal('modal-group-schedule');
        }
