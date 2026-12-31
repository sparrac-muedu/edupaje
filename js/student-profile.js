        function ensureStudentLogsMigrated(stu) {
            if (!stu) return;
            if (!Array.isArray(stu.logs)) {
                stu.logs = [];
                if (stu.note && stu.note.trim()) {
                    stu.logs.push({
                        id: `stulog-init-${generarIdUnico()}`,
                        date: getTodayDateKey(),
                        type: 'general',
                        text: stu.note.trim()
                    });
                }
            }
        }
        function openStudentProfileModal(groupKey, studentId, initialTab = 'logs') {
            const roster = state.rosters[groupKey];
            const stu = roster?.students.find(s => s.id === studentId);
            if (!roster || !stu) return;
            ensureStudentLogsMigrated(stu);
            state.activeStudentProfile = { groupKey, studentId };
            state.studentProfileTab = initialTab || 'logs';
            renderStudentProfileModal();
            openModal('modal-student-profile');
        }
        function setStudentProfileTab(tab) {
            state.studentProfileTab = tab;
            renderStudentProfileModal();
        }
        function addStudentProfileLogEntry() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu) return;
            const textInput = document.getElementById('stu-profile-new-log');
            const typeSelect = document.getElementById('stu-profile-log-type');
            if (!textInput) return;
            const text = textInput.value.trim();
            if (!text) return;
            ensureStudentLogsMigrated(stu);
            stu.logs.unshift({
                id: `stulog-${generarIdUnico()}`,
                date: getTodayDateKey(),
                type: typeSelect ? typeSelect.value : 'general',
                text
            });
            textInput.value = '';
            saveToStorage();
            renderStudentProfileModal();
            updateUI(true);
            showToast('Anotación añadida a la bitácora');
        }
        function deleteStudentProfileLogEntry(logId) {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const stu = state.rosters[groupKey]?.students.find(s => s.id === studentId);
            if (!stu || !Array.isArray(stu.logs)) return;
            stu.logs = stu.logs.filter(l => l.id !== logId);
            saveToStorage();
            renderStudentProfileModal();
            updateUI(true);
        }
        function renderStudentProfileModal() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const roster = state.rosters[groupKey];
            const stu = roster?.students.find(s => s.id === studentId);
            if (!roster || !stu) return;
            ensureStudentLogsMigrated(stu);

            const nameEl = document.getElementById('stu-profile-name');
            const groupEl = document.getElementById('stu-profile-group');
            const statsEl = document.getElementById('stu-profile-stats');
            const bodyEl = document.getElementById('stu-profile-body');

            if (nameEl) nameEl.textContent = stu.name;
            if (groupEl) groupEl.textContent = roster.label || groupKey;

            const avatarEl = document.getElementById('stu-profile-avatar');
            if (avatarEl) {
                const photoUrl = stu.nre ? state.studentPhotosCache?.[String(stu.nre).trim()] : null;
                const safePhotoUrl = typeof photoUrl === 'string' && /^data:image\//i.test(photoUrl) ? escapeHTML(photoUrl) : '';
                if (safePhotoUrl) {
                    avatarEl.innerHTML = `<img src="${safePhotoUrl}" alt="${escapeHTML(stu.name)}" class="w-full h-full object-cover">`;
                } else {
                    avatarEl.textContent = getStudentInitials(stu.name);
                }
            }

            const metaBadgesEl = document.getElementById('stu-profile-meta-badges');
            if (metaBadgesEl) {
                const badges = [];
                if (stu.nre) {
                    badges.push(`<button type="button" onclick="avisarCopiaNRE(${valorJSParaAtributo(stu.nre)})" title="Pulsa para copiar NRE" class="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-slate-100 dark:bg-[#1A1D24] text-[#0F172A] dark:text-gray-200 border border-[#E2E8F0] dark:border-[#262B36] hover:border-[#2563EB]">NRE: ${escapeHTML(stu.nre)}</button>`);
                }
                if (stu.expediente) {
                    badges.push(`<span class="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-400">Exp: ${escapeHTML(stu.expediente)}</span>`);
                }
                if (stu.birthDate) {
                    const age = calculateAgeFromIso(stu.birthDate);
                    badges.push(`<span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-blue-50/80 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA]">🎂 ${escapeHTML(formatBirthDateDisplay(stu.birthDate))}${age !== null ? ` (${age} años)` : ''}</span>`);
                }
                metaBadgesEl.innerHTML = badges.join('');
            }

            const plumierBtn = document.getElementById('btn-stu-plumier-link');
            if (plumierBtn) {
                const cleanNre = String(stu.nre || '').trim();
                if (cleanNre) {
                    plumierBtn.href = `https://profesores.murciaeduca.es/GICWeb/fichaAlumno.ctrl?idAlumno=${encodeURIComponent(cleanNre)}`;
                    plumierBtn.classList.remove('hidden');
                    plumierBtn.classList.add('inline-flex');
                } else {
                    plumierBtn.classList.add('hidden');
                    plumierBtn.classList.remove('inline-flex');
                }
            }

            const ptsLabel = stu.positives > 0 ? `+${stu.positives}` : `${stu.positives || 0}`;
            if (statsEl) {
                statsEl.className = 'grid grid-cols-5 gap-1.5 mb-3 shrink-0';
                statsEl.innerHTML = `
                    <div class="bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 rounded-xl p-1.5 text-center">
                        <div class="text-sm font-bold text-[#16A34A] dark:text-[#22C55E] tabular-nums">${escapeHTML(ptsLabel)}</div>
                        <div class="text-[10px] font-medium text-[#475569] dark:text-gray-400">Positivos</div>
                    </div>
                    <div class="bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/50 rounded-xl p-1.5 text-center">
                        <div class="text-sm font-bold text-rose-600 dark:text-rose-400 tabular-nums">${stu.absences || 0}</div>
                        <div class="text-[10px] font-medium text-[#475569] dark:text-gray-400">Faltas</div>
                    </div>
                    <div class="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 rounded-xl p-1.5 text-center">
                        <div class="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">${stu.delays || 0}</div>
                        <div class="text-[10px] font-medium text-[#475569] dark:text-gray-400">Retrasos</div>
                    </div>
                    <div class="bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/50 rounded-xl p-1.5 text-center">
                        <div class="text-sm font-bold text-purple-600 dark:text-purple-400 tabular-nums">${stu.homeworkFails || 0}</div>
                        <div class="text-[10px] font-medium text-[#475569] dark:text-gray-400">Sin deberes</div>
                    </div>
                    <div class="bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/50 rounded-xl p-1.5 text-center">
                        <div class="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">${stu.materialFails || 0}</div>
                        <div class="text-[10px] font-medium text-[#475569] dark:text-gray-400">Sin material</div>
                    </div>
                `;
            }

            const tab = state.studentProfileTab || 'logs';
            ['logs', 'attendance', 'grades', 'families'].forEach(t => {
                const btn = document.getElementById(`btn-stu-tab-${t}`);
                if (!btn) return;
                const activa = t === tab;
                btn.className = activa
                    ? 'flex-1 min-w-max py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all'
                    : 'flex-1 min-w-max py-1.5 px-2 rounded-lg text-[11px] font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all';
                btn.setAttribute('aria-selected', String(activa));
                btn.tabIndex = activa ? 0 : -1;
            });
            if (bodyEl) bodyEl.setAttribute('aria-labelledby', `btn-stu-tab-${tab}`);

            if (!bodyEl) return;

            if (tab === 'logs') {
                const logTypeMeta = {
                    general: { label: 'Seguimiento', cls: 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]' },
                    incident: { label: 'Incidencia', cls: 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300' },
                    family: { label: 'Familia', cls: 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300' },
                    academic: { label: 'Académico', cls: 'bg-emerald-50 dark:bg-emerald-950/70 text-[#16A34A] dark:text-[#22C55E]' }
                };

                const logsHtml = stu.logs.length === 0
                    ? `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-4">Aún no hay anotaciones cronológicas en la bitácora de este alumno.</p>`
                    : stu.logs.map(item => {
                        const meta = logTypeMeta[item.type] || logTypeMeta.general;
                        return `
                            <div class="flex items-start justify-between gap-2 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-2">
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 mb-0.5">
                                        <span class="text-[10px] font-bold text-[#475569] dark:text-gray-400 tabular-nums">${escapeHTML(formatShortLogDate(item.date))}</span>
                                        <span class="px-1.5 py-0.2 rounded text-[10px] font-semibold ${meta.cls}">${meta.label}</span>
                                    </div>
                                    <p class="text-xs text-[#0F172A] dark:text-white break-words">${escapeHTML(item.text)}</p>
                                </div>
                                <button type="button" onclick="deleteStudentProfileLogEntry(${valorJSParaAtributo(item.id)})" title="Eliminar anotación" class="text-slate-400 hover:text-red-500 p-0.5 shrink-0">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                </button>
                            </div>
                        `;
                    }).join('');

                bodyEl.innerHTML = `
                    <!-- GESTIÓN DE GRUPO -->

                    <!-- DATOS PLUMIER, OBSERVACIÓN FIJA Y CONTACTO FAMILIAR -->
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2.5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200">Datos Plumier XXI y contacto</span>
                            ${stu.nre ? `<a href="https://profesores.murciaeduca.es/GICWeb/fichaAlumno.ctrl?idAlumno=${encodeURIComponent(stu.nre)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline flex items-center gap-1">Abrir ficha en Plumier ↗</a>` : ''}
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                            <div>
                                <label class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">NRE</label>
                                <input type="text" id="stu-profile-nre" value="${escapeHTML(stu.nre || '')}" placeholder="Ej. 1234567" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs font-mono text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                            <div>
                                <label class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Expediente</label>
                                <input type="text" id="stu-profile-expediente" value="${escapeHTML(stu.expediente || '')}" placeholder="Opcional" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs font-mono text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                            <div>
                                <label class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Fecha nac.</label>
                                <input type="date" id="stu-profile-birthdate" value="${escapeHTML(stu.birthDate || '')}" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                                <label class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Observación visible en lista</label>
                                <input type="text" id="stu-profile-fixed-note" value="${escapeHTML(stu.note || '')}" placeholder="Ej. Adaptación / Sale 10 min antes" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                            <div>
                                <label class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Contacto familia (Tel. / Email)</label>
                                <input type="text" id="stu-profile-family-contact" value="${escapeHTML(stu.familyContact || '')}" placeholder="Ej. Madre: 600 123 456" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            </div>
                        </div>
                        <div class="flex justify-end">
                            <button type="button" onclick="saveStudentProfileFixedData()" class="px-3 py-1 rounded-lg bg-slate-200 dark:bg-[#1E222A] hover:bg-slate-300 dark:hover:bg-[#282D37] text-[11px] font-semibold text-[#0F172A] dark:text-white">Guardar datos</button>
                        </div>
                    </div>

                    <!-- BITÁCORA CRONOLÓGICA DEL ALUMNO -->
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Bitácora cronológica (${stu.logs.length})</span>
                        <div class="flex flex-col sm:flex-row gap-1.5">
                            <select id="stu-profile-log-type" class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs text-[#0F172A] dark:text-white shrink-0">
                                <option value="general">Seguimiento</option>
                                <option value="academic">Académico</option>
                                <option value="incident">Incidencia</option>
                                <option value="family">Familia</option>
                            </select>
                            <input type="text" id="stu-profile-new-log" onkeydown="if(event.key==='Enter'){event.preventDefault();addStudentProfileLogEntry();}" placeholder="Nueva anotación en el historial del alumno..." class="flex-1 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                            <button type="button" onclick="addStudentProfileLogEntry()" class="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white shrink-0">Añadir</button>
                        </div>
                        <div class="space-y-1.5 pt-1">
                            ${logsHtml}
                        </div>
                    </div>
                    <!-- HISTORIAL DE GRUPOS -->
                    ${renderStudentGroupHistorySection(stu, groupKey, roster)}
                `;
            } else if (tab === 'grades') {
                const config = getGradeConfigForGroup(groupKey);
                const resultado = calcularResultadosAlumno(groupKey, stu.id) || {};
                const actividades = getGroupGradeActivities(groupKey)
                    .slice()
                    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.title || '').localeCompare(b.title || ''));
                const tarjetaPeriodo = (id) => {
                    const r = resultado[id];
                    if (!r) return '';
                    const recuperacion = r.recuperacion && r.recuperacion.valor !== null
                        ? `<div class="text-[10px] text-[#475569] dark:text-gray-400">Recuperación: <strong>${formatGradeValue(r.recuperacion.valor, config)}</strong></div>`
                        : '';
                    const recAplicada = r.recuperacionAplicada
                        ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">R aplicada</span>`
                        : '';
                    return `
                        <div class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5">
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <span class="text-[11px] font-bold text-[#0F172A] dark:text-white">${escapeHTML(getPeriodLabel(id))}</span>
                                <div class="flex flex-wrap items-center gap-1">${recAplicada}${formatEstadoCalificaciones(r.estadoDefinitiva)}</div>
                            </div>
                            <div class="text-lg font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">${formatGradeValue(r.definitiva, config)}</div>
                            <div class="text-[10px] text-[#475569] dark:text-gray-400">Exámenes: ${formatGradeValue(r.mediaExamenes, config)} · Tareas: ${formatGradeValue(r.mediaTareas, config)}</div>
                            ${recuperacion}
                        </div>
                    `;
                };

                const actividadesHtml = actividades.length === 0
                    ? `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-4">No hay actividades todavía. Crea un examen o una tarea para este grupo.</p>`
                    : actividades.map(act => {
                        const entrada = getStudentGradeValue(stu.id, act.id) || {};
                        const valor = entrada.value ?? '';
                        const estado = entrada.state || 'pending';
                        const esBinaria = act.kind === 'task' && (act.taskMode || config.taskMode) === 'binary';
                        const controlNota = esBinaria
                            ? `
                                <select data-grade-state="${escapeHTML(act.id)}" data-original="${escapeHTML(estado)}" aria-label="Estado de ${escapeHTML(act.title)}" onchange="marcarNotaSinGuardar(this)" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                                    <option value="pending" ${estado === 'pending' ? 'selected' : ''}>Pendiente</option>
                                    <option value="done" ${estado === 'done' ? 'selected' : ''}>Hecha</option>
                                    <option value="notDone" ${estado === 'notDone' ? 'selected' : ''}>No hecha</option>
                                </select>
                            `
                            : `
                                <input type="number" min="${config.scale.min}" max="${config.scale.max}" step="0.01" inputmode="decimal" data-grade-value="${escapeHTML(act.id)}" data-original="${escapeHTML(String(valor))}" value="${escapeHTML(String(valor))}" aria-label="Nota de ${escapeHTML(act.title)}" placeholder="—" oninput="marcarNotaSinGuardar(this)" onkeydown="if(event.key==='Enter'){event.preventDefault(); saveStudentGradeValueFromUI(${valorJSParaAtributo(stu.id)}, ${valorJSParaAtributo(act.id)});}" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                            `;
                        return `
                            <div data-grade-activity="${escapeHTML(act.id)}" class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5 space-y-2">
                                <div class="flex items-start justify-between gap-2">
                                    <div class="min-w-0">
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${act.kind === 'exam' ? 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]' : 'bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300'}">${act.kind === 'exam' ? 'Examen' : 'Tarea'}</span>
                                            <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-300">${escapeHTML(getPeriodLabel(act.periodId))}</span>
                                            ${act.date ? `<span class="text-[10px] text-[#475569] dark:text-gray-400">${escapeHTML(formatViewingDate(act.date))}</span>` : ''}
                                        </div>
                                        <p class="text-xs font-semibold text-[#0F172A] dark:text-white mt-1 break-words">${escapeHTML(act.title)}</p>
                                    </div>
                                    <button type="button" onclick="deleteGradeActivity(${valorJSParaAtributo(act.id)})" aria-label="Eliminar actividad: ${escapeHTML(act.title)}" title="Eliminar actividad" class="text-slate-400 hover:text-red-500 p-0.5 shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500/30 rounded">
                                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
                                    <label class="block">
                                        <span class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Calificación</span>
                                        ${controlNota}
                                    </label>
                                    <div class="flex items-center gap-1.5">
                                        <span data-grade-dirty class="hidden px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">Sin guardar</span>
                                        <button type="button" data-grade-save onclick="saveStudentGradeValueFromUI(${valorJSParaAtributo(stu.id)}, ${valorJSParaAtributo(act.id)})" class="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30">Guardar</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('');
                const rfAplicada = Boolean(resultado.recuperacionFinalAplicada);
                const insigniaRF = rfAplicada
                    ? '<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">RF aplicada</span>'
                    : '<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-300">RF no aplicada</span>';

                bodyEl.innerHTML = `
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-3">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Resumen de evaluación</span>
                                <p class="text-[11px] text-[#475569] dark:text-gray-400">Categorías: ${Math.round(config.weights.exams * 100)}% exámenes / ${Math.round(config.weights.tasks * 100)}% tareas. Redondeo: ${escapeHTML(config.rounding)} (${config.decimals} dec.).</p>
                            </div>
                            <button type="button" onclick="openGradeConfigModal(${valorJSParaAtributo(groupKey)})" class="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-[#1E222A] hover:bg-slate-300 dark:hover:bg-[#282D37] text-[11px] font-semibold text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">Criterios del grupo</button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            ${tarjetaPeriodo('E1')}
                            ${tarjetaPeriodo('E2')}
                            ${tarjetaPeriodo('E3')}
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5">
                                <div class="text-[10px] text-[#475569] dark:text-gray-400">Nota final calculada</div>
                                <div class="text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">${formatGradeValue(resultado.FCalculada, config)}</div>
                            </div>
                            <div class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5">
                                <div class="text-[10px] text-[#475569] dark:text-gray-400">Recuperación final (RF)</div>
                                <div class="text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">${formatGradeValue(resultado.RF?.valor, config)}</div>
                            </div>
                            <div class="bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/50 rounded-xl p-2.5 ring-1 ring-blue-200/70 dark:ring-blue-800/50">
                                <div class="flex flex-wrap items-center justify-between gap-1">
                                    <div class="text-[10px] font-semibold text-[#1E40AF] dark:text-blue-200">Nota final definitiva</div>
                                    ${formatEstadoCalificaciones(resultado.estadoGeneral)}
                                </div>
                                <div class="text-2xl font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums mt-0.5">${formatGradeValue(resultado.FDefinitiva, config)}</div>
                                <div class="mt-1">${insigniaRF}</div>
                            </div>
                        </div>
                        <p class="text-[11px] text-[#475569] dark:text-gray-400">RF solo mejora la nota final global; no modifica E1, E2 ni E3. Las tareas pendientes no cuentan como cero.</p>
                    </div>

                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Nueva actividad del grupo</span>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label class="block">
                                <span class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Periodo</span>
                                <select id="new-grade-period" onchange="actualizarControlesNuevaActividad()" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                                    <option value="E1">E1 · 1.ª evaluación</option>
                                    <option value="E2">E2 · 2.ª evaluación</option>
                                    <option value="E3">E3 · 3.ª evaluación</option>
                                    <option value="R1">R1 · Recuperación 1.ª</option>
                                    <option value="R2">R2 · Recuperación 2.ª</option>
                                    <option value="R3">R3 · Recuperación 3.ª</option>
                                    <option value="RF">RF · Recuperación final</option>
                                </select>
                            </label>
                            <label class="block">
                                <span class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Tipo</span>
                                <select id="new-grade-kind" onchange="actualizarControlesNuevaActividad()" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
                                    <option value="exam">Examen</option>
                                    <option value="task">Tarea</option>
                                </select>
                            </label>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label class="block">
                                <span class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Modalidad de tarea</span>
                                <select id="new-grade-task-mode" disabled class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
                                    <option value="binary">Hecha / no hecha</option>
                                    <option value="numeric">Numérica</option>
                                </select>
                            </label>
                            <label class="block">
                                <span class="text-[10px] text-[#475569] dark:text-gray-400 block mb-0.5">Fecha (opcional)</span>
                                <input type="date" id="new-grade-date" value="${escapeHTML(getTodayDateKey())}" class="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                            </label>
                        </div>
                        <p id="new-grade-mode-help" class="text-[10px] text-[#475569] dark:text-gray-400">La modalidad solo se usa cuando el tipo es Tarea.</p>
                        <div class="flex gap-2">
                            <input type="text" id="new-grade-title" placeholder="Ej. Examen tema 3 / Cuaderno / Recuperación E1" class="flex-1 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                            <button type="button" onclick="addGradeActivityForCurrentGroup()" class="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500/30">Añadir</button>
                        </div>
                        <p class="text-[10px] text-[#475569] dark:text-gray-400">La tarea binaria usa el margen configurado por evaluación.</p>
                    </div>

                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Actividades y calificaciones (${actividades.length})</span>
                            <span class="text-[10px] text-[#475569] dark:text-gray-400">Cambia una nota y pulsa Guardar</span>
                        </div>
                        <div class="space-y-2">${actividadesHtml}</div>
                    </div>
                `;
            } else if (tab === 'attendance') {
                migrateStudentRecord(stu);
                const allDates = new Set([
                    ...Object.keys(stu.daily || {}),
                    ...Object.keys(stu.homeworkDaily || {}),
                    ...Object.keys(stu.materialsDaily || {})
                ]);
                const incidentDates = Array.from(allDates)
                    .filter(iso => {
                        const att = getStudentAttendanceStatus(stu, iso);
                        const hw = getStudentHomeworkFlag(stu, iso);
                        const mat = getStudentMaterialFlag(stu, iso);
                        return att !== 'P' || hw || mat;
                    })
                    .sort((a, b) => b.localeCompare(a));

                const codeBadge = {
                    F: { label: 'Falta de asistencia', cls: 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300' },
                    R: { label: 'Retraso', cls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300' }
                };

                bodyEl.innerHTML = `
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Historial de faltas, retrasos, deberes y material</span>
                        ${incidentDates.length === 0
                            ? `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-5">Sin faltas, retrasos ni incidencias de deberes o material registradas por fecha.</p>`
                            : `<div class="space-y-1.5">${incidentDates.map(iso => {
                                const att = getStudentAttendanceStatus(stu, iso);
                                const hw = getStudentHomeworkFlag(stu, iso);
                                const mat = getStudentMaterialFlag(stu, iso);
                                const badges = [];
                                if (att !== 'P' && codeBadge[att]) {
                                    badges.push(`<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold ${codeBadge[att].cls}">${codeBadge[att].label}</span>`);
                                }
                                if (hw) {
                                    badges.push(`<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300">Sin deberes (D)</span>`);
                                }
                                if (mat) {
                                    badges.push(`<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300">Sin material (M)</span>`);
                                }
                                return `
                                    <div class="flex flex-wrap items-center justify-between gap-1.5 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-3 py-2">
                                        <span class="text-xs font-bold text-[#0F172A] dark:text-white tabular-nums">${escapeHTML(formatAppointmentFullDate(iso))}</span>
                                        <div class="flex flex-wrap items-center gap-1">${badges.join('')}</div>
                                    </div>
                                `;
                            }).join('')}</div>`
                        }
                    </div>
                `;
            } else if (tab === 'families') {
                const stuAppts = (state.appointments || [])
                    .filter(a => doesAppointmentBelongToStudent(a, stu))
                    .sort((a, b) => b.date.localeCompare(a.date));

                bodyEl.innerHTML = `
                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200">Entrevistas registradas (${stuAppts.length})</span>
                            <button type="button" onclick="openAppointmentFromStudentProfile()" class="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline">+ Agendar nueva</button>
                        </div>
                        ${stuAppts.length === 0
                            ? `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-5">No hay citas registradas con la familia de este alumno.</p>`
                            : `<div class="space-y-2">${stuAppts.map(a => `
                                <div onclick="closeModal('modal-student-profile'); openAppointmentModal({ id: ${valorJSParaAtributo(a.id)} })" class="bg-white dark:bg-[#121418] border border-amber-200/90 dark:border-amber-800/60 rounded-lg p-2.5 cursor-pointer hover:border-amber-400">
                                    <div class="flex items-center justify-between gap-2 mb-1">
                                        <span class="text-[11px] font-bold text-amber-800 dark:text-amber-300 tabular-nums">${escapeHTML(formatAppointmentFullDate(a.date))} · ${escapeHTML(a.start)}–${escapeHTML(a.end)}</span>
                                        <span class="text-[10px] font-semibold ${a.done ? 'text-[#16A34A]' : 'text-amber-600'}">${a.done ? 'Realizada' : 'Pendiente'}</span>
                                    </div>
                                    ${a.attendee ? `<div class="text-[11px] text-[#475569] dark:text-gray-400">Asistente: ${escapeHTML(a.attendee)}</div>` : ''}
                                    ${a.topic ? `<div class="text-xs font-semibold text-[#0F172A] dark:text-white mt-0.5">💬 ${escapeHTML(a.topic)}</div>` : ''}
                                    ${a.notes ? `<div class="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">✓ ${escapeHTML(a.notes)}</div>` : ''}
                                </div>
                            `).join('')}</div>`
                        }
                    </div>
                `;
            }

            if (tab === 'grades') actualizarControlesNuevaActividad();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function openPhotosDB() {
            return new Promise((resolve, reject) => {
                if (!('indexedDB' in window)) {
                    reject(new Error('IndexedDB no soportado'));
                    return;
                }
                const req = indexedDB.open(PHOTOS_DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(PHOTOS_STORE_NAME)) {
                        db.createObjectStore(PHOTOS_STORE_NAME);
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
        }
        async function initPhotosFromIndexedDB() {
            try {
                const db = await openPhotosDB();
                const tx = db.transaction(PHOTOS_STORE_NAME, 'readonly');
                const store = tx.objectStore(PHOTOS_STORE_NAME);
                const req = store.openCursor();
                const map = {};
                await new Promise((resolve, reject) => {
                    req.onsuccess = (e) => {
                        const cursor = e.target.result;
                        if (cursor) {
                            map[String(cursor.key)] = cursor.value;
                            cursor.continue();
                        } else {
                            state.studentPhotosCache = map;
                            updatePhotosSettingsBadge();
                            if (Object.keys(map).length > 0) updateUI(true);
                            resolve();
                        }
                    };
                    req.onerror = () => reject(req.error);
                    tx.onerror = () => reject(tx.error);
                });
            } catch (err) {
                console.warn('No se pudieron cargar fotos locales:', err);
            }
        }
        async function limpiarFotosHuerfanas() {
            const rosters = state.rosters;
            if (!rosters || typeof rosters !== 'object' || Object.keys(rosters).length === 0) {
                return { eliminadas: 0 };
            }
            const nresValidos = new Set();
            Object.values(rosters).forEach(roster => {
                const students = Array.isArray(roster?.students) ? roster.students : [];
                students.forEach(stu => {
                    const nre = stu && stu.nre != null ? String(stu.nre).trim() : '';
                    if (nre) nresValidos.add(nre);
                });
            });
            const db = await openPhotosDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
                const store = tx.objectStore(PHOTOS_STORE_NAME);
                const req = store.openCursor();
                let eliminadas = 0;
                req.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        const rawKey = String(cursor.key);
                        const key = rawKey.trim();
                        if (!nresValidos.has(key)) {
                            cursor.delete();
                            eliminadas++;
                            if (state.studentPhotosCache && Object.prototype.hasOwnProperty.call(state.studentPhotosCache, key)) {
                                delete state.studentPhotosCache[key];
                            }
                            if (rawKey !== key && state.studentPhotosCache && Object.prototype.hasOwnProperty.call(state.studentPhotosCache, rawKey)) {
                                delete state.studentPhotosCache[rawKey];
                            }
                        }
                        cursor.continue();
                    }
                };
                tx.oncomplete = () => {
                    if (eliminadas > 0) {
                        updatePhotosSettingsBadge();
                        updateUI(true);
                    }
                    resolve({ eliminadas });
                };
                tx.onerror = () => reject(tx.error || req.error);
                req.onerror = () => reject(req.error);
            });
        }
        function updatePhotosSettingsBadge() {
            const total = Object.keys(state.studentPhotosCache || {}).length;
            const texto = `${total} ${total === 1 ? 'foto' : 'fotos'}`;
            ['photos-count-badge', 'groups-import-photos-badge'].forEach(id => {
                const badge = document.getElementById(id);
                if (badge) badge.textContent = texto;
            });
        }
        function renderStudentAvatarHTML(stu, sizeClasses = 'w-7 h-7 text-[10px] rounded-full') {
            const nre = stu && stu.nre ? String(stu.nre).trim() : '';
            const photoUrl = nre ? state.studentPhotosCache?.[nre] : null;
            const safePhotoUrl = typeof photoUrl === 'string' && /^data:image\//i.test(photoUrl) ? escapeHTML(photoUrl) : '';
            if (safePhotoUrl) {
                return `<img src="${safePhotoUrl}" alt="${escapeHTML(stu.name)}" class="${sizeClasses} object-cover border border-[#E2E8F0] dark:border-[#262B36] shrink-0">`;
            }
            return `<span class="${sizeClasses} bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] border border-blue-200/80 dark:border-blue-800/50 font-bold flex items-center justify-center shrink-0">${escapeHTML(getStudentInitials(stu?.name))}</span>`;
        }
        function formatBirthDateDisplay(isoDate) {
            return StudentUtils.formatBirthDateDisplay(isoDate);
        }
        function formatIsoDateDDMMYYYY(isoDate) {
            return AppointmentUtils.formatIsoDateDDMMYYYY(isoDate);
        }
        function doesAppointmentBelongToStudent(appt, stu) {
            return AppointmentUtils.doesAppointmentBelongToStudent(appt, stu);
        }
        function findDuplicateStudentInRoster(targetRoster, stu) {
            return StudentUtils.findDuplicateStudentInRoster(targetRoster, stu);
        }
        function getAvailableTargetGroupsForTransfer(excludeGroupKey) {
            const groups = getAllTeachingGroups();
            return groups.filter(g => g.key !== excludeGroupKey);
        }
        function renderStudentGroupHistorySection(stu, groupKey, roster) {
            const history = Array.isArray(stu.groupHistory) ? stu.groupHistory : [];
            const lastEntry = history.length > 0 ? history[history.length - 1] : null;
            const canUndoLast = Boolean(
                lastEntry &&
                lastEntry.fromGroupKey &&
                lastEntry.fromGroupKey !== groupKey &&
                !lastEntry.undone
            );

            let historyRowsHtml = '';
            if (history.length === 0) {
                historyRowsHtml = `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">Grupo actual: <strong>${escapeHTML(roster.label || groupKey)}</strong>. Aún no se han registrado cambios de grupo.</p>`;
            } else {
                const items = [];
                if (stu.initialGroup && history[0] && history[0].fromGroupLabel) {
                    items.push(`
                        <div class="flex items-center gap-2 text-[11px] text-[#475569] dark:text-gray-400">
                            <span class="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
                            <span>Grupo inicial registrado: <strong class="text-[#0F172A] dark:text-gray-200">${escapeHTML(history[0].fromGroupLabel)}</strong></span>
                        </div>
                    `);
                }
                history.forEach(entry => {
                    const effDateStr = formatIsoDateDDMMYYYY(entry.effectiveDate);
                    const regDateStr = entry.recordedAt ? formatIsoDateDDMMYYYY(entry.recordedAt.slice(0, 10)) : '';
                    const isUndo = entry.type === 'undo';
                    const actionText = isUndo
                        ? `reversión de ${escapeHTML(entry.fromGroupLabel)} a ${escapeHTML(entry.toGroupLabel)}`
                        : `traslado de ${escapeHTML(entry.fromGroupLabel)} a ${escapeHTML(entry.toGroupLabel)}`;
                    const diffRegNote = (regDateStr && regDateStr !== effDateStr)
                        ? ` <span class="text-[10px] text-slate-400 dark:text-gray-500">(reg. ${escapeHTML(regDateStr)})</span>`
                        : '';
                    items.push(`
                        <div class="flex items-start gap-2 text-[11px] text-[#0F172A] dark:text-gray-200">
                            <span class="w-1.5 h-1.5 rounded-full ${isUndo ? 'bg-amber-500' : 'bg-[#2563EB]'} shrink-0 mt-1.5"></span>
                            <div class="min-w-0 flex-1">
                                <span class="font-bold tabular-nums">${escapeHTML(effDateStr)}:</span>
                                <span>${actionText}</span>${diffRegNote}
                            </div>
                        </div>
                    `);
                });
                historyRowsHtml = `<div class="space-y-1.5">${items.join('')}</div>`;
            }

            return `
                <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 flex items-center gap-1.5">
                            <i data-lucide="arrow-right-left" class="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]"></i>
                            <span>Historial de grupos</span>
                        </span>
                        <div class="flex flex-wrap items-center gap-1.5">
                            ${canUndoLast ? `
                                <button type="button" onclick="undoLastStudentGroupTransfer()" class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1 transition-colors">
                                    <i data-lucide="undo-2" class="w-3 h-3"></i>
                                    <span>Deshacer último cambio de grupo</span>
                                </button>
                            ` : ''}
                            <button type="button" onclick="openStudentGroupTransferModal()" class="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-2xs transition-colors">
                                <i data-lucide="arrow-right-left" class="w-3 h-3"></i>
                                <span>Cambiar de grupo</span>
                            </button>
                        </div>
                    </div>
                    ${historyRowsHtml}
                </div>
            `;
        }
        function populateTransferTargetSelect(excludeGroupKey, preselectKey = '') {
            const selectEl = document.getElementById('transfer-target-group');
            if (!selectEl) return;
            const availableGroups = getAvailableTargetGroupsForTransfer(excludeGroupKey);
            const options = [
                `<option value="">— Selecciona grupo de destino —</option>`,
                ...availableGroups.map(g =>
                    `<option value="${escapeHTML(g.key)}" ${g.key === preselectKey ? 'selected' : ''}>${escapeHTML(g.label)} (${g.students.length} alum.)</option>`
                ),
                `<option value="__NEW_GROUP__">+ Crear grupo nuevo...</option>`
            ];
            selectEl.innerHTML = options.join('');
            if (preselectKey && availableGroups.some(g => g.key === preselectKey)) {
                selectEl.value = preselectKey;
            }
        }
        function executeStudentGroupTransfer({ sourceGroupKey, targetGroupKey, studentId, effectiveDate, isUndo = false }) {
            if (!sourceGroupKey || !targetGroupKey || !studentId) {
                return { ok: false, error: 'Datos de traslado incompletos.' };
            }
            if (sourceGroupKey === targetGroupKey) {
                return { ok: false, error: 'El grupo de destino debe ser distinto al grupo actual.' };
            }

            const sourceRoster = state.rosters[sourceGroupKey];
            if (!sourceRoster || !Array.isArray(sourceRoster.students)) {
                return { ok: false, error: 'No se encontró el grupo de origen.' };
            }

            const studentIndex = sourceRoster.students.findIndex(s => s.id === studentId);
            if (studentIndex === -1) {
                return { ok: false, error: 'No se encontró el alumno en el grupo de origen.' };
            }

            const allGroups = getAllTeachingGroups();
            const targetGroupInfo = allGroups.find(g => g.key === targetGroupKey);
            const targetLabel = (state.rosters[targetGroupKey] && state.rosters[targetGroupKey].label)
                ? state.rosters[targetGroupKey].label
                : (targetGroupInfo ? targetGroupInfo.label : targetGroupKey);
            const targetRoster = ensureRosterBucket(targetGroupKey, targetLabel);

            const studentObj = sourceRoster.students[studentIndex];

            // Comprobación estricta de duplicados antes de tocar listas
            const duplicate = findDuplicateStudentInRoster(targetRoster, studentObj);
            if (duplicate) {
                return { ok: false, error: duplicate.reason };
            }

            const fromGroupLabel = sourceRoster.label || sourceGroupKey;
            const toGroupLabel = targetRoster.label || targetGroupKey;
            const effDate = effectiveDate || getTodayDateKey();
            const recordedAtIso = new Date().toISOString();
            const recordedDateIso = recordedAtIso.slice(0, 10);

            // Conservar íntegramente el objeto original del alumno con todas sus propiedades presentes y futuras
            ensureStudentLogsMigrated(studentObj);
            ensureStudentGroupHistory(studentObj, fromGroupLabel);

            const effDateFormatted = formatIsoDateDDMMYYYY(effDate);
            const regDateFormatted = formatIsoDateDDMMYYYY(recordedDateIso);
            const logText = isUndo
                ? (recordedDateIso !== effDate
                    ? `Reversión de cambio de grupo: ${fromGroupLabel} → ${toGroupLabel}. Fecha efectiva: ${effDateFormatted} (registrado el ${regDateFormatted}).`
                    : `Reversión de cambio de grupo: ${fromGroupLabel} → ${toGroupLabel}. Fecha efectiva: ${effDateFormatted}.`)
                : (recordedDateIso !== effDate
                    ? `Cambio de grupo: ${fromGroupLabel} → ${toGroupLabel}. Fecha efectiva: ${effDateFormatted} (registrado el ${regDateFormatted}).`
                    : `Cambio de grupo: ${fromGroupLabel} → ${toGroupLabel}. Fecha efectiva: ${effDateFormatted}.`);

            studentObj.logs.unshift({
                id: `stulog-${generarIdUnico()}`,
                date: recordedDateIso,
                effectiveDate: effDate,
                type: 'general',
                text: logText
            });

            if (isUndo && studentObj.groupHistory.length > 0) {
                studentObj.groupHistory[studentObj.groupHistory.length - 1].undone = true;
            }

            studentObj.groupHistory.push({
                id: `grphist-${generarIdUnico()}`,
                fromGroupKey: sourceGroupKey,
                fromGroupLabel,
                toGroupKey: targetGroupKey,
                toGroupLabel,
                effectiveDate: effDate,
                recordedAt: recordedAtIso,
                type: isUndo ? 'undo' : 'transfer'
            });

            // Operación atómica sobre el estado en memoria antes de persistir
            const nextSourceStudents = sourceRoster.students.filter((_, idx) => idx !== studentIndex);
            const nextTargetStudents = [...targetRoster.students, studentObj].sort(compareStudentsBySurname);

            sourceRoster.students = nextSourceStudents;
            targetRoster.students = nextTargetStudents;

            // Actualizar referencias externas de citas asociadas al alumno para mantener sincronizado el grupo actual sin perder citas previas
            (state.appointments || []).forEach(appt => {
                if (doesAppointmentBelongToStudent(appt, studentObj)) {
                    appt.studentId = studentObj.id;
                    if (studentObj.nre) appt.studentNre = String(studentObj.nre).trim();
                    appt.group = toGroupLabel;
                }
            });

            if (state.editingNoteStudentId === studentId && state.activeRosterGroupKey === sourceGroupKey) {
                closeStudentNoteEditor();
            }
            if (state.editingViewNoteStudentId === studentId && state.selectedGroupViewKey === sourceGroupKey) {
                state.editingViewNoteStudentId = null;
            }

            saveToStorage();

            return {
                ok: true,
                student: studentObj,
                fromGroupLabel,
                toGroupLabel,
                newGroupKey: targetGroupKey
            };
        }
        function confirmStudentGroupTransfer(event) {
            event.preventDefault();
            if (!state.activeStudentProfile) return;

            const selectEl = document.getElementById('transfer-target-group');
            const dateEl = document.getElementById('transfer-effective-date');
            if (!selectEl || !dateEl) return;

            let targetGroupKey = selectEl.value;
            if (targetGroupKey === '__NEW_GROUP__') {
                const newNameInput = document.getElementById('transfer-new-group-name');
                const newLabel = newNameInput ? newNameInput.value.trim() : '';
                if (!newLabel) {
                    showToast('Escribe el nombre del nuevo grupo o selecciona uno existente');
                    if (newNameInput) newNameInput.focus();
                    return;
                }
                targetGroupKey = newLabel.toLowerCase();
                ensureRosterBucket(targetGroupKey, newLabel);
            }

            if (!targetGroupKey) {
                showToast('Selecciona un grupo de destino');
                selectEl.focus();
                return;
            }

            const effectiveDate = dateEl.value || getTodayDateKey();
            const { groupKey, studentId } = state.activeStudentProfile;

            const result = executeStudentGroupTransfer({
                sourceGroupKey: groupKey,
                targetGroupKey,
                studentId,
                effectiveDate,
                isUndo: false
            });

            if (!result.ok) {
                const warnEl = document.getElementById('transfer-duplicate-warning');
                if (warnEl) {
                    warnEl.textContent = `⚠ ${result.error}`;
                    warnEl.classList.remove('hidden');
                }
                showToast(result.error);
                return;
            }

            state.activeStudentProfile = {
                groupKey: result.newGroupKey,
                studentId: result.student.id
            };

            closeModal('modal-student-transfer');
            renderStudentProfileModal();
            if (state.activeRosterGroupKey && document.getElementById('modal-roster') && !document.getElementById('modal-roster').classList.contains('hidden')) {
                renderRosterStudentsList();
            }
            updateUI(true);
            showToast(`Alumno trasladado de ${result.fromGroupLabel} a ${result.toGroupLabel}`);
        }
        function undoLastStudentGroupTransfer() {
            if (!state.activeStudentProfile) return;
            const { groupKey, studentId } = state.activeStudentProfile;
            const currentRoster = state.rosters[groupKey];
            const stu = currentRoster?.students.find(s => s.id === studentId);
            if (!currentRoster || !stu || !Array.isArray(stu.groupHistory) || stu.groupHistory.length === 0) {
                showToast('No hay ningún cambio de grupo que deshacer');
                return;
            }

            const lastEntry = stu.groupHistory[stu.groupHistory.length - 1];
            const targetPrevKey = lastEntry.fromGroupKey;
            const targetPrevLabel = lastEntry.fromGroupLabel || targetPrevKey;

            const allGroups = getAllTeachingGroups();
            const prevGroupExists = Boolean(state.rosters[targetPrevKey]) || allGroups.some(g => g.key === targetPrevKey);
            if (!prevGroupExists) {
                showToast(`El grupo anterior (${targetPrevLabel}) ya no está disponible. Usa "Cambiar de grupo" para trasladarlo manualmente.`);
                return;
            }

            if (state.rosters[targetPrevKey]) {
                const dupCheck = findDuplicateStudentInRoster(state.rosters[targetPrevKey], stu);
                if (dupCheck) {
                    showToast(`No se puede deshacer automáticamente: ${dupCheck.reason}`);
                    return;
                }
            }

            const confirmed = window.confirm(
                `¿Deshacer el último cambio de grupo de ${stu.name} y devolverlo de ${currentRoster.label || groupKey} a ${targetPrevLabel}?

Se conservarán todos sus datos y se registrará la reversión en la bitácora y el historial.`
            );
            if (!confirmed) return;

            const result = executeStudentGroupTransfer({
                sourceGroupKey: groupKey,
                targetGroupKey: targetPrevKey,
                studentId: stu.id,
                effectiveDate: getTodayDateKey(),
                isUndo: true
            });

            if (!result.ok) {
                showToast(result.error);
                return;
            }

            state.activeStudentProfile = {
                groupKey: result.newGroupKey,
                studentId: result.student.id
            };

            renderStudentProfileModal();
            if (state.activeRosterGroupKey && document.getElementById('modal-roster') && !document.getElementById('modal-roster').classList.contains('hidden')) {
                renderRosterStudentsList();
            }
            updateUI(true);
            showToast(`Traslado revertido: ${stu.name} vuelve a ${result.toGroupLabel}`);
        }
