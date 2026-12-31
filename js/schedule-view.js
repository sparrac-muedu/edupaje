        function toggleDemoMode() {
            state.isDemoMode = !state.isDemoMode;
            const demoControls = document.getElementById('demo-controls');
            const badgeModeText = document.getElementById('badge-mode-text');
            const badgeMode = document.getElementById('badge-mode');
            const badgeDot = document.getElementById('badge-mode-dot');

            if (state.isDemoMode) {
                demoControls.classList.remove('hidden');
                badgeModeText.textContent = `Demo · ${minutesToTime(state.demoMinutes)}`;
                badgeMode.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 dark:bg-blue-950/80 text-[#2563EB] dark:text-[#3B82F6] border border-blue-200 dark:border-blue-800/50 flex items-center gap-1.5 shrink-0 transition-all';
                badgeDot.className = 'w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]';
                showToast('Simulador horario activado');
            } else {
                demoControls.classList.add('hidden');
                badgeModeText.textContent = 'En vivo';
                badgeMode.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/80 text-[#16A34A] dark:text-[#22C55E] border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1.5 shrink-0 transition-all';
                badgeDot.className = 'w-1.5 h-1.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E] animate-pulse';
                syncRealTimeDayIfNeeded(true);
                updateRealDateText();
                showToast('Sincronizado con reloj real');
            }
            updateUI(true);
        }
        function onDemoSliderChange(val) {
            state.demoMinutes = parseInt(val, 10);
            document.getElementById('badge-mode-text').textContent = `Demo · ${minutesToTime(state.demoMinutes)}`;
            updateUI(true);
        }
        function setDemoMinutes(mins) {
            state.demoMinutes = mins;
            const slider = document.getElementById('demo-slider');
            if (slider) slider.value = mins;
            document.getElementById('badge-mode-text').textContent = `Demo · ${minutesToTime(mins)}`;
            updateUI(true);
        }
        function goToToday() {
            syncRealTimeDayIfNeeded(true);
            updateRealDateText();
            const diaReal = resolverDiaRealParaVista();
            showToast(diaReal.esFinDeSemana ? 'Fin de semana · mostrando el viernes de esta semana' : 'Vista de hoy');
            updateUI(true);
        }
        function goToNextSchoolDay() {
            const proximo = findNextSchoolDay();
            state.selectedDay = proximo.dayLabel;
            state.weekOffset = proximo.weekOffset;
            updateRealDateText();
            showToast('Vista del próximo día lectivo');
            updateUI(true);
        }
        function changeWeek(delta) {
            state.weekOffset = (state.weekOffset || 0) + delta;
            updateRealDateText();
            updateUI(true);
        }
        function createNowSeparator(timeStr) {
            const div = document.createElement('div');
            div.className = 'flex items-center gap-2.5 my-1 select-none';
            div.innerHTML = `
                <div class="h-[2px] flex-1 bg-[#16A34A] dark:bg-[#22C55E] rounded-full opacity-80"></div>
                <span class="px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wider bg-emerald-50 dark:bg-[#0B2918] text-[#16A34A] dark:text-[#22C55E] border border-emerald-200 dark:border-emerald-800/60 tabular-nums">
                    AHORA · ${escapeHTML(timeStr)}
                </span>
                <div class="h-[2px] flex-1 bg-[#16A34A] dark:bg-[#22C55E] rounded-full opacity-80"></div>
            `;
            return div;
        }
        function createSessionCard(session, isCurrent, embeddedAppointments = [], controlesBloqueados = false) {
            const card = document.createElement('div');
            const overrideText = state.overrides[session.id];
            const sessionTasks = getTasksForSession(session).filter(t => !t.done);
            const latestLog = getLatestLogForSession(session);
            const showLogSection = session.type === 'class' || session.type === 'meeting';
            const rosterCount = session.type === 'class' ? getGroupStudentCount(session) : 0;
            const canHostFamilyAppt = session.type === 'free' || session.type === 'meeting';
            const disabledAttr = controlesBloqueados ? ' disabled aria-disabled="true"' : '';
            const disabledClass = controlesBloqueados ? ' opacity-50 cursor-not-allowed pointer-events-none' : '';

            let barColor = 'bg-slate-400 dark:bg-[#6B7280]';
            let rightIcon = '';
            const hoverClass = controlesBloqueados ? '' : 'hover:bg-slate-50 dark:hover:bg-[#16191F]';

            if (session.type === 'class') {
                barColor = 'bg-[#2563EB] dark:bg-[#3B82F6]';
                rightIcon = ``;
            } else if (session.type === 'guard') {
                barColor = 'bg-[#16A34A] dark:bg-[#22C55E]';
                rightIcon = `<div class="flex items-center gap-1 text-[#16A34A] dark:text-[#22C55E]"><i data-lucide="shield-check" class="w-4 h-4"></i><i data-lucide="chevron-right" class="w-3.5 h-3.5 opacity-75"></i></div>`;
            } else if (session.type === 'meeting') {
                barColor = 'bg-[#7C3AED] dark:bg-[#8B5CF6]';
                rightIcon = `<i data-lucide="briefcase" class="w-4 h-4 text-[#7C3AED] dark:text-[#8B5CF6]"></i>`;
            } else {
                rightIcon = `<i data-lucide="coffee" class="w-4 h-4 text-slate-400 dark:text-gray-600"></i>`;
            }

            const borderAndBg = isCurrent
                ? 'bg-blue-50/70 dark:bg-[#162033] border-2 border-[#2563EB] dark:border-[#3B82F6] shadow-md shadow-blue-500/10'
                : `bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] ${hoverClass} shadow-2xs dark:shadow-none`;

            card.className = `rounded-2xl p-3.5 flex items-center justify-between gap-3 ${controlesBloqueados ? 'cursor-default' : 'cursor-pointer'} transition-all ${borderAndBg}`;
            if (!controlesBloqueados) card.onclick = () => handleSessionClick(session);

            const subtitleParts = [session.group, session.room].filter(Boolean).join(' · ');
            const latestLogHtml = (showLogSection && latestLog) ? `
                <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); openRoomOverride(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Pulsa para ver historial o registrar lo visto hoy'}" class="mt-1.5 w-full text-left flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 ${controlesBloqueados ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90'} transition-opacity${disabledClass}">
                    <i data-lucide="book-marked" class="w-3 h-3 shrink-0 text-[#16A34A] dark:text-[#22C55E]"></i>
                    <span class="font-semibold shrink-0">${escapeHTML(formatShortLogDate(latestLog.date))}:</span>
                    <span class="truncate">${escapeHTML(latestLog.text)}</span>
                </button>
            ` : '';
            const tasksHtml = sessionTasks.length > 0 ? `
                <div class="flex flex-wrap gap-1.5 mt-1.5">
                    ${sessionTasks.map(t => {
                        const scopeTag = t.scope === 'group'
                            ? `<span class="opacity-75 font-semibold">[${escapeHTML(t.groupKey)}]</span>`
                            : (t.scope === 'date' && t.targetDate ? `<span class="opacity-75 font-semibold">[${escapeHTML(t.targetDate.slice(8,10))}/${escapeHTML(t.targetDate.slice(5,7))}]</span>` : '');
                        return `
                            <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); toggleSessionTask(${valorJSParaAtributo(t.bucketKey)}, ${valorJSParaAtributo(t.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Pulsa para marcar como completada'}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] border border-blue-200 dark:border-blue-800/60 ${controlesBloqueados ? '' : 'hover:line-through'} transition-all${disabledClass}">
                                <i data-lucide="square" class="w-2.5 h-2.5 shrink-0"></i>
                                ${scopeTag}
                                <span class="truncate max-w-[190px]">${escapeHTML(t.text)}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            ` : '';

            const classroomBtnHtml = session.type === 'class' ? `
                <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); abrirClassroomParaSesion(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Abrir Classroom'}" aria-label="Abrir Classroom" class="min-w-8 min-h-8 inline-flex items-center justify-center p-1.5 rounded-lg text-amber-600 dark:text-amber-400 ${controlesBloqueados ? '' : 'hover:bg-amber-50 dark:hover:bg-amber-950/50'} transition-colors${disabledClass}">
                    <i data-lucide="book-open" class="w-4 h-4"></i>
                </button>
            ` : '';

            const rosterButtonHtml = session.type === 'class' ? `
                <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); openRosterForSession(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Listado de alumnos, faltas, deberes y positivos'}" class="min-h-11 px-2 py-2 rounded-lg text-xs font-semibold bg-blue-50/90 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] border border-blue-200/80 dark:border-blue-800/50 ${controlesBloqueados ? '' : 'hover:bg-blue-100 dark:hover:bg-blue-900/50'} transition-colors inline-flex items-center gap-1${disabledClass}">
                    <i data-lucide="clipboard-list" class="w-3 h-3"></i>
                    <span>${rosterCount > 0 ? rosterCount : 'Lista'}</span>
                </button>
            ` : '';

            const fechaSesionIso = getDateForSelectedWeekday(session.day);
            const numeroSesionPlumier = obtenerNumeroSesion(session);
            const enlacePlumierHtml = (session.type === 'class' || session.type === 'guard') && numeroSesionPlumier > 0 && !esFechaVistaNoLectiva(fechaSesionIso) ? `
                <a href="${escapeHTML(construirUrlPlumier(fechaSesionIso, numeroSesionPlumier))}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Abrir faltas en Plumier: ${escapeHTML(formatearFechaPlumier(fechaSesionIso))}, sesión ${numeroSesionPlumier}" aria-label="Pasar lista en Plumier XXI" class="min-w-8 min-h-8 inline-flex items-center justify-center p-1.5 rounded-lg text-[#2563EB] dark:text-[#3B82F6] hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors">
                    <i data-lucide="users" class="w-4 h-4"></i>
                </a>
            ` : '';

            const seatingBtnHtml = session.type === 'class' ? `
                <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); openSeatingModalForSession(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Plano del aula'}" aria-label="Plano del aula" class="min-w-8 min-h-8 inline-flex items-center justify-center p-1.5 rounded-lg text-[#2563EB] dark:text-[#60A5FA] ${controlesBloqueados ? '' : 'hover:bg-blue-50 dark:hover:bg-blue-950/50'} transition-colors${disabledClass}">
                    <i data-lucide="layout-grid" class="w-4 h-4"></i>
                </button>
            ` : '';

            const quickApptBtnHtml = canHostFamilyAppt ? `
                <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); openAppointmentForSlotId(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Agendar cita con familia en este tramo'}" class="min-h-11 px-2 py-2 rounded-lg text-xs font-semibold bg-amber-50/90 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50 ${controlesBloqueados ? '' : 'hover:bg-amber-100 dark:hover:bg-amber-900/50'} transition-colors inline-flex items-center gap-1${disabledClass}">
                    <i data-lucide="user-plus" class="w-3 h-3"></i>
                    <span>+ Cita</span>
                </button>
            ` : '';

            const embeddedApptsHtml = embeddedAppointments.length > 0 ? `
                <div class="mt-2 space-y-1.5">
                    ${embeddedAppointments.map(appt => `
                        <div ${controlesBloqueados ? 'aria-disabled="true"' : `onclick="event.stopPropagation(); openAppointmentModal({ id: ${valorJSParaAtributo(appt.id)} })"`} class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50/95 dark:bg-amber-950/55 border border-amber-200/90 dark:border-amber-800/60 ${controlesBloqueados ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:border-amber-400 cursor-pointer'} transition-colors">
                            <div class="min-w-0 flex items-center gap-1.5 text-[11px]">
                                <span class="font-bold text-amber-800 dark:text-amber-300 tabular-nums shrink-0">${escapeHTML(appt.start)}–${escapeHTML(appt.end)}</span>
                                <span class="font-semibold text-[#0F172A] dark:text-white truncate ${appt.done ? 'line-through opacity-60' : ''}">${escapeHTML(appt.studentName)}</span>
                                ${appt.group ? `<span class="text-[10px] text-amber-700 dark:text-amber-400 shrink-0">(${escapeHTML(appt.group)})</span>` : ''}
                            </div>
                            <span class="text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">${appt.done ? '✓' : 'Cita'}</span>
                        </div>
                    `).join('')}
                </div>
            ` : '';

            card.innerHTML = `
                <div class="flex items-center gap-2 min-w-0 flex-1">
                    <div class="flex flex-col text-left shrink-0 w-11 tabular-nums">
                        <span class="text-xs font-bold text-[#0F172A] dark:text-white leading-tight">${escapeHTML(session.start)}</span>
                        <span class="text-[11px] text-[#475569] dark:text-gray-500 leading-tight mt-0.5">${escapeHTML(session.end)}</span>
                    </div>
                    <div class="w-1 h-9 rounded-full ${barColor} shrink-0"></div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2">
                            <h2 class="text-sm font-bold text-[#0F172A] dark:text-white truncate">${escapeHTML(session.title)}</h2>
                        </div>
                        <p class="text-xs text-[#475569] dark:text-gray-400 truncate mt-0.5">${escapeHTML(subtitleParts) || 'Sin detalles'}</p>
                        ${latestLogHtml}
                        ${overrideText ? `
                            <div class="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
                                <i data-lucide="alert-circle" class="w-3 h-3 shrink-0"></i>
                                <span class="truncate">${escapeHTML(overrideText)}</span>
                            </div>
                        ` : ''}
                        ${embeddedApptsHtml}
                        ${tasksHtml}
                    </div>
                </div>
                <div class="flex items-center gap-0.5 shrink-0">
                    ${rosterButtonHtml}
                    ${seatingBtnHtml}
                    ${enlacePlumierHtml}
                    ${classroomBtnHtml}
                    ${quickApptBtnHtml}
                    <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); openRoomOverride(${valorJSParaAtributo(session.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Diario de aula, tareas o cambio puntual'}" aria-label="Diario de aula, tareas o cambio puntual" class="min-w-8 min-h-8 inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 dark:text-gray-500 ${controlesBloqueados ? '' : 'hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E222A]'} transition-colors relative${disabledClass}">
                        <i data-lucide="pencil" class="w-4 h-4"></i>
                        ${(sessionTasks.length > 0 || latestLog) ? `<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${sessionTasks.length > 0 ? 'bg-[#2563EB]' : 'bg-[#16A34A]'}"></span>` : ''}
                    </button>
                    ${rightIcon ? `<div class="pl-0.5">${rightIcon}</div>` : ''}
                </div>
            `;
            return card;
        }
        async function handleSessionClick(session) {
            const fechaSesionIso = session && session.day ? getDateForSelectedWeekday(session.day) : null;
            const diaNoLectivo = esFechaVistaNoLectiva(fechaSesionIso);
            if (session.type === 'class') {
                if (diaNoLectivo) {
                    showToast('Día no lectivo: no se abre Plumier XXI');
                    return;
                }
                const copyText = `${session.group || session.title}${session.room ? ' - ' + session.room : ''}`;
                setTimeout(() => { window.open(state.settings.plumierUrl, '_blank', 'noopener,noreferrer'); }, 350);
                const copiado = await copiarAlPortapapeles(copyText);
                showToast(copiado
                    ? `Copiado "${copyText}" · Abriendo Plumier XXI...`
                    : `No se pudo copiar "${copyText}" · Abriendo Plumier XXI...`);
            } else if (session.type === 'guard') {
                if (diaNoLectivo) {
                    showToast('Día no lectivo: no se abre Redar Guardias');
                    return;
                }
                showToast('Abriendo Redar Guardias...');
                setTimeout(() => { window.open(state.settings.redarUrl, '_blank', 'noopener,noreferrer'); }, 300);
            } else {
                openRoomOverride(session.id);
            }
        }
        function normalizarUrlExterna(url) {
            const limpia = String(url || '').trim();
            if (!limpia) return '';
            if (/^https?:\/\//i.test(limpia)) return limpia;
            return `https://${limpia}`;
        }
        function normalizarNombreAsignatura(valor) {
            return String(valor || '').trim().toLowerCase();
        }
        function obtenerMapaUrlsClassroomGrupo(groupKey) {
            if (!groupKey || !state.rosters || !state.rosters[groupKey]) return {};
            const mapa = state.rosters[groupKey].classroomUrlsBySubject;
            return (mapa && typeof mapa === 'object' && !Array.isArray(mapa)) ? mapa : {};
        }
        function obtenerUrlClassroomAsignatura(groupKey, subjectTitle) {
            const mapa = obtenerMapaUrlsClassroomGrupo(groupKey);
            const objetivo = normalizarNombreAsignatura(subjectTitle);
            if (!objetivo) return '';
            for (const [nombre, url] of Object.entries(mapa)) {
                if (normalizarNombreAsignatura(nombre) === objetivo && typeof url === 'string' && url.trim()) {
                    return url.trim();
                }
            }
            return '';
        }
        function obtenerUrlClassroomGlobal() {
            return normalizarUrlExterna(state.settings.classroomUrl || DEFAULT_SETTINGS.classroomUrl) || DEFAULT_SETTINGS.classroomUrl;
        }
        function resolverUrlClassroom(groupKey, subjectTitle) {
            return normalizarUrlExterna(obtenerUrlClassroomAsignatura(groupKey, subjectTitle))
                || obtenerUrlClassroomGlobal();
        }
        function abrirClassroomParaGrupo(groupKey, subjectTitle) {
            const url = resolverUrlClassroom(groupKey, subjectTitle);
            showToast('Abriendo Google Classroom...');
            window.open(url, '_blank', 'noopener,noreferrer');
        }
        function abrirClassroomParaSesion(sessionId) {
            const session = (state.schedule || []).find(s => s.id === sessionId);
            const groupKey = session && session.group ? encontrarClaveGrupoPorNombre(session.group) : null;
            abrirClassroomParaGrupo(groupKey, session ? session.title : '');
        }
        function openExternalPortal(portal) {
            if (portal === 'plumier') {
                showToast('Abriendo Plumier XXI (Faltas)...');
                window.open(state.settings.plumierUrl, '_blank', 'noopener,noreferrer');
            } else if (portal === 'redar') {
                showToast('Abriendo Redar...');
                window.open(state.settings.redarUrl, '_blank', 'noopener,noreferrer');
            } else if (portal === 'classroom') {
                abrirClassroomParaGrupo(state.selectedGroupViewKey, '');
            }
        }
        function getGroupTaskBucketKey(groupName) {
            return `group::${String(groupName || '').trim().toLowerCase()}`;
        }
        function getSessionLogBucketKey(session) {
            return (session.group && session.group.trim())
                ? `log_group::${session.group.trim().toLowerCase()}`
                : `log_slot::${session.id}`;
        }
        function getLatestLogForSession(session) {
            const list = state.sessionLogs[getSessionLogBucketKey(session)] || [];
            return list.length > 0 ? list[0] : null;
        }
        function esRecreo(session) {
            return /recreo|descanso/i.test(`${session.title || ''} ${session.group || ''}`);
        }
        function obtenerNumeroSesion(session) {
            if (!session || !session.day) return 0;
            const sesionesDelDia = state.schedule
                .filter(s => s.day === session.day && !esRecreo(s))
                .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
            return sesionesDelDia.findIndex(s => s.id === session.id) + 1;
        }
        function construirUrlPlumier(isoDate, numeroSesion) {
            return StudentUtils.construirUrlPlumier(isoDate, numeroSesion, state.settings.plumierUrl || DEFAULT_SETTINGS.plumierUrl);
        }
        function getTasksForSession(session, includeAllDatesInModal = false) {
            const results = [];
            const activeDateIso = getDateForSelectedWeekday(session.day);
            (state.tasks[session.id] || []).forEach(t => {
                if (t.scope === 'date') {
                    if (includeAllDatesInModal || t.targetDate === activeDateIso) {
                        results.push({ ...t, bucketKey: session.id, scope: 'date' });
                    }
                } else {
                    results.push({ ...t, bucketKey: session.id, scope: 'slot' });
                }
            });
            if (session.group && session.group.trim()) {
                const gKey = getGroupTaskBucketKey(session.group);
                (state.tasks[gKey] || []).forEach(t => {
                    results.push({ ...t, bucketKey: gKey, scope: 'group', groupKey: session.group.trim() });
                });
            }
            return results;
        }
        function toggleTaskDateInput() {
            const scope = document.getElementById('new-task-scope').value;
            const dateInput = document.getElementById('new-task-date');
            if (!dateInput) return;
            if (scope === 'date') {
                dateInput.classList.remove('hidden');
                if (!dateInput.value) {
                    const session = state.schedule.find(s => s.id === state.activeOverrideId);
                    dateInput.value = session ? getDateForSelectedWeekday(session.day) : getTodayDateKey();
                }
            } else {
                dateInput.classList.add('hidden');
            }
        }
        function openRoomOverride(sessionId) {
            const session = state.schedule.find(s => s.id === sessionId);
            if (!session) return;
            state.activeOverrideId = sessionId;
            document.getElementById('override-subtitle').textContent = `${session.title} · ${session.group || session.start}`;
            document.getElementById('override-input').value = state.overrides[sessionId] || '';
            document.getElementById('new-task-input').value = '';
            document.getElementById('new-log-input').value = '';

            const logSection = document.getElementById('session-log-section');
            const logBadge = document.getElementById('log-group-badge');
            if (session.type === 'class' || session.type === 'meeting') {
                logSection.classList.remove('hidden');
                logBadge.textContent = session.group && session.group.trim() ? session.group.trim() : session.title;
            } else {
                logSection.classList.add('hidden');
            }

            const scopeSelect = document.getElementById('new-task-scope');
            const groupOpt = scopeSelect.querySelector('option[value="group"]');
            if (session.group && session.group.trim()) {
                const nombreGrupo = session.group.trim();
                groupOpt.disabled = false;
                groupOpt.textContent = /^grupo\s/i.test(nombreGrupo) ? `Todo el ${nombreGrupo}` : `Todo el grupo (${nombreGrupo})`;
                scopeSelect.value = 'group';
            } else {
                groupOpt.disabled = true;
                groupOpt.textContent = 'Todo el grupo (sin grupo)';
                scopeSelect.value = 'slot';
            }
            document.getElementById('new-task-date').value = getDateForSelectedWeekday(session.day);
            toggleTaskDateInput();

            renderSlotAppointmentsSection(session);
            renderSessionLogsList();
            renderSessionTasksList();
            renderSessionCurriculumSection(session);
            openModal('modal-room-override');
        }
        function resolverCurriculoDeSesionActual(session) {
            if (typeof CurriculumUtils !== 'undefined' && typeof CurriculumUtils.resolverCurriculoSesion === 'function') {
                return CurriculumUtils.resolverCurriculoSesion(
                    session,
                    state.curriculumLibrary || {},
                    state.curriculumAssignments || {},
                    (nombre) => (typeof encontrarClaveGrupoPorNombre === 'function' ? encontrarClaveGrupoPorNombre(nombre) : nombre)
                );
            }
            return { curriculumId: '', curriculum: null, origen: '', groupKey: '' };
        }
        function renderSessionCurriculumSection(session, mantenerAbierto = false) {
            const sectionEl = document.getElementById('session-curriculum-section');
            const detailsEl = document.getElementById('session-curriculum-details');
            const contentEl = document.getElementById('session-curriculum-content');
            if (!sectionEl || !contentEl) return;
            if (!session) {
                sectionEl.classList.add('hidden');
                return;
            }
            sectionEl.classList.remove('hidden');
            const biblioteca = state.curriculumLibrary || {};
            const items = Object.values(biblioteca)
                .filter(c => c && c.id && c.type === 'subject')
                .sort((a, b) => String(a.label || a.id).localeCompare(String(b.label || b.id), 'es'));
            const resuelto = resolverCurriculoDeSesionActual(session);
            const valorSelect = (session.curriculumId && biblioteca[session.curriculumId]) ? session.curriculumId : '';
            if (detailsEl && !mantenerAbierto) detailsEl.open = Boolean(resuelto.curriculum);

            let resumenHtml = '';
            if (resuelto.curriculum) {
                const progress = (typeof getCurriculumProgressFor === 'function')
                    ? getCurriculumProgressFor(resuelto.groupKey, resuelto.curriculum.id)
                    : (((state.curriculumProgress || {})[resuelto.groupKey] || {})[resuelto.curriculum.id]);
                const resumen = CurriculumUtils.resumenSeguimiento(resuelto.curriculum, progress);
                const origenTexto = resuelto.origen === 'session' ? 'de la sesión' : 'del grupo';
                const partes = [];
                if (resumen.criteria.total > 0) partes.push(`Criterios: ${resumen.criteria.done}/${resumen.criteria.total} trabajados (${resumen.criteria.inProgress} en proceso)`);
                if (resumen.knowledge.total > 0) partes.push(`Saberes: ${resumen.knowledge.done}/${resumen.knowledge.total} trabajados (${resumen.knowledge.inProgress} en proceso)`);
                const progresoTexto = !resuelto.groupKey
                    ? 'Sin grupo asociado: el progreso se guarda por grupo en la pestaña Currículo.'
                    : (partes.length ? `${partes.join(' · ')}.` : 'Sin criterios ni saberes registrados en este currículo.');
                resumenHtml = `
                    <div class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg p-2.5 space-y-1.5">
                        <p class="text-xs font-semibold text-[#0F172A] dark:text-slate-100">${escapeHTML(resuelto.curriculum.label || resuelto.curriculum.id)}</p>
                        <p class="text-[11px] text-[#475569] dark:text-gray-400">Currículo ${origenTexto}. ${escapeHTML(progresoTexto)}</p>
                    </div>
                    <div>
                        <button type="button" onclick="irAlCurriculoDeSesion()" class="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline">Abrir en la vista Currículo</button>
                    </div>
                `;
            } else {
                resumenHtml = `<p class="text-[11px] text-[#475569] dark:text-gray-400">Ningún currículo vinculado todavía. Elige uno o asigna uno al grupo desde Currículo.</p>`;
            }

            contentEl.innerHTML = `
                <label class="block text-[11px] font-semibold text-[#475569] dark:text-gray-300">
                    Currículo de esta sesión
                    <select onchange="cambiarCurriculoDeSesion(this.value)" class="mt-1 w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                        <option value="" ${valorSelect === '' ? 'selected' : ''}>Ninguno (usar el del grupo)</option>
                        ${items.map(item => `<option value="${escapeHTML(item.id)}" ${item.id === valorSelect ? 'selected' : ''}>${escapeHTML(item.label || item.id)}</option>`).join('')}
                    </select>
                </label>
                ${items.length === 0 ? '<p class="text-[11px] text-[#64748B] dark:text-gray-500">No hay currículos importados en la biblioteca.</p>' : ''}
                ${resumenHtml}
            `;
        }
        function cambiarCurriculoDeSesion(curriculumId) {
            if (!state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const id = String(curriculumId || '').trim();
            if (id && state.curriculumLibrary && state.curriculumLibrary[id]) {
                session.curriculumId = id;
            } else {
                delete session.curriculumId;
            }
            saveToStorage();
            renderSessionCurriculumSection(session, true);
        }
        function irAlCurriculoDeSesion() {
            if (!state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const resuelto = resolverCurriculoDeSesionActual(session);
            if (!resuelto.curriculum) {
                showToast('No hay un currículo vinculado para abrir');
                return;
            }
            const groupKey = resuelto.groupKey || state.settings.curriculumSelectedGroupKey || '';
            if (groupKey) {
                state.settings.curriculumSelectedGroupKey = groupKey;
                if (resuelto.origen === 'session' && state.curriculumAssignments[groupKey] !== resuelto.curriculum.id) {
                    state.curriculumAssignments[groupKey] = resuelto.curriculum.id;
                }
                saveToStorage();
            }
            closeModal('modal-room-override');
            setLayoutView('curriculum');
        }
        function renderSessionLogsList() {
            const listEl = document.getElementById('session-logs-list');
            if (!listEl || !state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const bucketKey = getSessionLogBucketKey(session);
            const items = state.sessionLogs[bucketKey] || [];
            if (items.length === 0) {
                listEl.innerHTML = `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">Aún no hay entradas en el diario de este grupo.</p>`;
                return;
            }
            listEl.innerHTML = items.map((entry, idx) => `
                <div class="flex items-start justify-between gap-2 bg-white dark:bg-[#121418] border ${idx === 0 ? 'border-emerald-300 dark:border-emerald-800/70' : 'border-[#E2E8F0] dark:border-[#1E222A]'} rounded-lg px-2.5 py-1.5">
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 text-[10px] text-[#475569] dark:text-gray-400">
                            <span class="font-bold text-[#16A34A] dark:text-[#22C55E]">${escapeHTML(formatShortLogDate(entry.date))} (${escapeHTML(entry.day)})</span>
                            ${idx === 0 ? `<span class="px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950 text-[#16A34A] dark:text-[#22C55E] font-semibold">Última</span>` : ''}
                        </div>
                        <p class="text-xs text-[#0F172A] dark:text-white mt-0.5 break-words">${escapeHTML(entry.text)}</p>
                    </div>
                    <button type="button" onclick="deleteSessionLogEntry(${valorJSParaAtributo(bucketKey)}, ${valorJSParaAtributo(entry.id)})" title="Borrar entrada" class="text-slate-400 hover:text-red-500 p-0.5 shrink-0">
                        <i data-lucide="x" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            `).join('');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function addSessionLogEntry() {
            if (!state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const input = document.getElementById('new-log-input');
            const text = input.value.trim();
            if (!text) return;
            const bucketKey = getSessionLogBucketKey(session);
            if (!state.sessionLogs[bucketKey]) state.sessionLogs[bucketKey] = [];
            state.sessionLogs[bucketKey].unshift({
                id: `log-${generarIdUnico()}`,
                date: getDateForSelectedWeekday(session.day),
                day: session.day,
                start: session.start,
                text
            });
            input.value = '';
            saveToStorage();
            renderSessionLogsList();
            updateUI(true);
            showToast(`Registrado en diario de ${session.group || session.title}`);
        }
        function deleteSessionLogEntry(bucketKey, logId) {
            if (!state.sessionLogs[bucketKey]) return;
            state.sessionLogs[bucketKey] = state.sessionLogs[bucketKey].filter(l => l.id !== logId);
            saveToStorage();
            renderSessionLogsList();
            updateUI(true);
        }
        function renderSessionTasksList() {
            const listEl = document.getElementById('session-tasks-list');
            if (!listEl || !state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const tasks = getTasksForSession(session, true);
            if (tasks.length === 0) {
                listEl.innerHTML = `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">No hay recordatorios pendientes.</p>`;
                return;
            }
            listEl.innerHTML = tasks.map(t => {
                const badge = t.scope === 'group'
                    ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 dark:bg-blue-950 text-[#2563EB] dark:text-[#60A5FA]">Grupo ${escapeHTML(t.groupKey)}</span>`
                    : (t.scope === 'date' && t.targetDate
                        ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300">${escapeHTML(formatShortLogDate(t.targetDate))}</span>`
                        : `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-[#1E222A] text-[#475569] dark:text-gray-400">Franja</span>`);
                return `
                    <div class="flex items-center justify-between gap-2 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5">
                        <button type="button" onclick="toggleSessionTask(${valorJSParaAtributo(t.bucketKey)}, ${valorJSParaAtributo(t.id)})" class="flex items-center gap-2 min-w-0 flex-1 text-left">
                            <i data-lucide="${t.done ? 'check-square' : 'square'}" class="w-3.5 h-3.5 shrink-0 ${t.done ? 'text-[#16A34A]' : 'text-[#2563EB]'}"></i>
                            ${badge}
                            <span class="text-xs truncate ${t.done ? 'line-through text-slate-400 dark:text-gray-500' : 'text-[#0F172A] dark:text-white'}">${escapeHTML(t.text)}</span>
                        </button>
                        <button type="button" onclick="deleteSessionTask(${valorJSParaAtributo(t.bucketKey)}, ${valorJSParaAtributo(t.id)})" title="Eliminar recordatorio" class="text-slate-400 hover:text-red-500 p-0.5 shrink-0">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                `;
            }).join('');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function addSessionTask() {
            if (!state.activeOverrideId) return;
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const input = document.getElementById('new-task-input');
            const text = input.value.trim();
            if (!text) return;
            const scope = document.getElementById('new-task-scope').value;
            const targetDate = document.getElementById('new-task-date').value;
            let bucketKey = session.id;
            if (scope === 'group' && session.group && session.group.trim()) {
                bucketKey = getGroupTaskBucketKey(session.group);
            }
            if (!state.tasks[bucketKey]) state.tasks[bucketKey] = [];
            state.tasks[bucketKey].push({
                id: `task-${generarIdUnico()}`,
                text,
                done: false,
                scope,
                targetDate: scope === 'date' ? (targetDate || getDateForSelectedWeekday(session.day)) : null
            });
            input.value = '';
            saveToStorage();
            renderSessionTasksList();
            updateUI(true);
            showToast('Recordatorio añadido');
        }
        function toggleSessionTask(bucketKey, taskId) {
            const list = state.tasks[bucketKey];
            if (!list) return;
            const task = list.find(t => t.id === taskId);
            if (!task) return;
            task.done = !task.done;
            saveToStorage();
            renderSessionTasksList();
            updateUI(true);
            if (task.done) showToast('Recordatorio completado');
        }
        function deleteSessionTask(bucketKey, taskId) {
            if (!state.tasks[bucketKey]) return;
            state.tasks[bucketKey] = state.tasks[bucketKey].filter(t => t.id !== taskId);
            saveToStorage();
            renderSessionTasksList();
            updateUI(true);
        }
        function saveRoomOverride() {
            if (!state.activeOverrideId) return;
            const val = document.getElementById('override-input').value.trim();
            if (val) {
                state.overrides[state.activeOverrideId] = val;
                state.overridesDate = getTodayDateKey();
                showToast('Aviso guardado para hoy');
            } else {
                delete state.overrides[state.activeOverrideId];
            }
            saveToStorage();
            closeModal('modal-room-override');
            updateUI(true);
        }
        function clearRoomOverride() {
            if (!state.activeOverrideId) return;
            delete state.overrides[state.activeOverrideId];
            saveToStorage();
            closeModal('modal-room-override');
            updateUI(true);
            showToast('Aviso eliminado');
        }
        function clearAllOverridesToday() {
            state.overrides = {};
            state.overridesDate = getTodayDateKey();
            saveToStorage();
            closeModal('modal-room-override');
            updateUI(true);
            showToast('Todos los avisos de hoy limpios');
        }
        function renderModalSessionsList() {
            const listEl = document.getElementById('modal-sessions-list');
            const daySessions = state.schedule
                .filter(s => s.day === state.selectedDay)
                .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
            if (daySessions.length === 0) {
                listEl.innerHTML = `<p class="text-xs text-center text-gray-500 py-4">No hay sesiones en ${escapeHTML(state.selectedDay)}.</p>`;
                return;
            }
            listEl.innerHTML = daySessions.map(s => `
                <div class="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A]">
                    <div class="min-w-0 pr-2">
                        <div class="text-xs font-bold text-[#0F172A] dark:text-white truncate">${escapeHTML(s.start)}-${escapeHTML(s.end)} · ${escapeHTML(s.title)}</div>
                        <div class="text-[11px] text-[#475569] dark:text-gray-400 truncate">${escapeHTML([s.group, s.room].filter(Boolean).join(' · '))}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="editSession(${valorJSParaAtributo(s.id)})" class="p-1.5 rounded-lg text-[#2563EB] dark:text-[#3B82F6] hover:bg-blue-50 dark:hover:bg-blue-950/50">
                            <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" onclick="deleteSession(${valorJSParaAtributo(s.id)})" class="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function saveSession(e) {
            e.preventDefault();
            const existingId = document.getElementById('edit-session-id').value;
            const day = document.getElementById('sess-day').value;
            const start = document.getElementById('sess-start').value;
            const end = document.getElementById('sess-end').value;
            if (timeToMinutes(end) <= timeToMinutes(start)) {
                showToast('La hora de fin debe ser posterior a la de inicio');
                return;
            }
            const solapes = state.schedule
                .filter(s => s.id !== existingId && s.day === day)
                .filter(s => timeToMinutes(start) < timeToMinutes(s.end) && timeToMinutes(end) > timeToMinutes(s.start))
                .map(s => `${s.start}–${s.end} · ${s.title || s.group || s.type}`);
            if (solapes.length > 0) {
                showToast(`⚠ La franja solapa con: ${solapes.join(', ')}`);
                if (!confirm('La franja solapa con otra sesión del mismo día. ¿Guardar de todos modos?')) return;
            }
            const sessionData = {
                id: existingId || buildDeterministicSlotId(day, start, generarIdUnico()),
                day,
                start,
                end,
                type: document.getElementById('sess-type').value,
                title: document.getElementById('sess-title').value.trim(),
                group: document.getElementById('sess-group').value.trim(),
                room: document.getElementById('sess-room').value.trim()
            };
            if (existingId) {
                const idx = state.schedule.findIndex(s => s.id === existingId);
                if (idx !== -1) state.schedule[idx] = sessionData;
                showToast('Franja actualizada');
            } else {
                state.schedule.push(sessionData);
                showToast('Franja añadida');
            }
            state.selectedDay = sessionData.day;
            updateRealDateText();
            saveToStorage();
            resetSessionForm();
            renderModalSessionsList();
            updateUI(true);
        }
        function editSession(id) {
            const s = state.schedule.find(item => item.id === id);
            if (!s) return;
            document.getElementById('edit-session-id').value = s.id;
            document.getElementById('sess-day').value = s.day;
            document.getElementById('sess-start').value = s.start;
            document.getElementById('sess-end').value = s.end;
            document.getElementById('sess-type').value = s.type;
            document.getElementById('sess-title').value = s.title;
            document.getElementById('sess-group').value = s.group || '';
            document.getElementById('sess-room').value = s.room || '';
            document.getElementById('form-title').textContent = 'Editando franja';
            document.getElementById('btn-cancel-edit').classList.remove('hidden');
        }
        function deleteSession(id) {
            const sesion = state.schedule.find(s => s.id === id);
            if (!sesion) return;
            const bucketTareasFranja = sesion.id;
            const bucketTareasGrupo = getGroupTaskBucketKey(sesion.group);
            const bucketLogsFranja = getSessionLogBucketKey({ ...sesion, group: '' });
            if (bucketTareasFranja !== bucketTareasGrupo && Array.isArray(state.tasks[bucketTareasFranja])) {
                const tareasGrupo = state.tasks[bucketTareasFranja].filter(t => t && t.scope === 'group');
                if (tareasGrupo.length > 0) state.tasks[bucketTareasFranja] = tareasGrupo;
                else delete state.tasks[bucketTareasFranja];
            }
            if (state.sessionLogs[bucketLogsFranja]) delete state.sessionLogs[bucketLogsFranja];
            state.schedule = state.schedule.filter(s => s.id !== id);
            delete state.overrides[id];
            saveToStorage();
            renderModalSessionsList();
            updateUI(true);
            showToast('Franja eliminada');
        }
        function resetSessionForm() {
            document.getElementById('session-form').reset();
            document.getElementById('edit-session-id').value = '';
            document.getElementById('sess-day').value = state.selectedDay;
            document.getElementById('form-title').textContent = 'Nueva franja horaria';
            document.getElementById('btn-cancel-edit').classList.add('hidden');
        }
        function exportCSV() {
            triggerDownload(ScheduleUtils.construirCSVHorario(state.schedule), `edupaje_horario_${getTodayDateKey()}_${getExportTime()}.csv`, 'text/csv;charset=utf-8;');
            showToast('Horario exportado a CSV');
        }
        function handleCSVUpload(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const newSchedule = ScheduleUtils.parseHorarioCSV(e.target.result);
                    if (newSchedule.length > 0) {
                        const conciliacion = (ScheduleUtils && typeof ScheduleUtils.reconciliarHorarioImportado === 'function')
                            ? ScheduleUtils.reconciliarHorarioImportado(state.schedule, newSchedule, {
                                tasks: state.tasks,
                                sessionLogs: state.sessionLogs,
                                overrides: state.overrides
                            })
                            : { schedule: newSchedule, conservadas: 0, huerfanos: [] };

                        const huerfanos = Array.isArray(conciliacion.huerfanos) ? conciliacion.huerfanos : [];
                        if (huerfanos.length > 0) {
                            const detalle = huerfanos.slice(0, 4).map(h => {
                                const partes = [];
                                if (h.tareasFranjaPropias > 0) partes.push(`${h.tareasFranjaPropias} recordatorio(s)`);
                                if (h.logsFranja > 0) partes.push(`${h.logsFranja} entrada(s) de diario`);
                                if (h.tieneAviso) partes.push('aviso');
                                return `- ${h.day || ''} ${h.start || ''}-${h.end || ''} ${h.title || ''}${partes.length ? ` (${partes.join(', ')})` : ''}`.trim();
                            }).join('\n');
                            const extra = huerfanos.length > 4 ? `\n- … y ${huerfanos.length - 4} más` : '';
                            const ok = confirm(
                                `Al importar el CSV, ${huerfanos.length} franja(s) con datos asociados ya no están en el horario y quedarían desvinculadas.\n\n${detalle}${extra}\n\nAceptar: importar y eliminar esos datos huérfanos.\nCancelar: no importar (no se cambia nada).`
                            );
                            if (!ok) {
                                showToast('Importación cancelada; no se han cambiado los datos');
                                event.target.value = '';
                                return;
                            }
                            huerfanos.forEach(h => {
                                if (Array.isArray(state.tasks[h.id])) {
                                    const tareasGrupo = state.tasks[h.id].filter(t => t && t.scope === 'group');
                                    if (tareasGrupo.length > 0) state.tasks[h.id] = tareasGrupo;
                                    else delete state.tasks[h.id];
                                }
                                const bucketLog = `log_slot::${h.id}`;
                                if (state.sessionLogs[bucketLog]) delete state.sessionLogs[bucketLog];
                                if (state.overrides && Object.prototype.hasOwnProperty.call(state.overrides, h.id)) delete state.overrides[h.id];
                            });
                        }

                        state.schedule = conciliacion.schedule;
                        saveToStorage();
                        renderModalSessionsList();
                        updateUI(true);
                        const conservadas = Number(conciliacion.conservadas) || 0;
                        const sufijo = conservadas > 0 ? ` (${conservadas} conservaron sus datos)` : '';
                        const sufijoHuerfanos = huerfanos.length > 0 ? `; ${huerfanos.length} franja(s) huérfana(s) limpiadas` : '';
                        showToast(`Importadas ${newSchedule.length} franjas correctamente${sufijo}${sufijoHuerfanos}`);
                    } else {
                        showToast('No se encontraron filas válidas en el CSV');
                    }
                } catch (err) {
                    showToast('Error al leer el archivo CSV');
                }
                event.target.value = '';
            };
            reader.readAsText(file, 'UTF-8');
        }
        async function toggleNotifications(forceEnable = false) {
            if (!('Notification' in window)) {
                showToast('Tu navegador no soporta notificaciones');
                return;
            }
            if (state.settings.notificationsEnabled && !forceEnable) {
                state.settings.notificationsEnabled = false;
                saveToStorage();
                updateUI(true);
                showToast('Avisos desactivados');
                return;
            }
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                state.settings.notificationsEnabled = true;
                saveToStorage();
                updateUI(true);
                showToast('Avisos activados (5 min antes)');
            } else {
                showToast('Permiso de notificaciones denegado');
            }
        }
        function sendTestNotification() {
            if (!('Notification' in window) || Notification.permission !== 'granted') {
                toggleNotifications(true);
                return;
            }
            new Notification('EduPaje · Aviso de prueba', {
                body: 'Siguiente clase: Matemáticas (1.º ESO A · Aula 2.4) en 5 min.',
                icon: './icon-192.png'
            });
        }
        function renderDaySchedule(currentMinutes, timeStr) {
            const container = document.getElementById('schedule-container');
            const countdownEl = document.getElementById('next-event-countdown');
            if (!container) return;
            container.innerHTML = '';

            const todayIso = getTodayDateKey();
            const viewingDateIso = getDateForSelectedWeekday(state.selectedDay);
            const isCurrentWeek = (state.weekOffset || 0) === 0;
            const isViewingToday = isCurrentWeek && viewingDateIso === todayIso;
            const isSelectedDayToday = state.isDemoMode ? true : isViewingToday;
            
            const picker = document.getElementById('schedule-date-picker');
            if (picker) picker.value = viewingDateIso;
            actualizarBannerNoLectivoJornada(viewingDateIso);
            
            const viewedDayEvents = (state.calendarEvents || []).filter(ev => ev.date === viewingDateIso);
            const viewedCalEvent = viewedDayEvents[0];
            const viewedHoliday = viewedCalEvent && viewedCalEvent.type === 'holiday' ? viewedCalEvent : null;
            const diaNoLectivoEnVista = esFechaVistaNoLectiva(viewingDateIso);
            const diaReal = resolverDiaRealParaVista();
            const hoyNoLectivoEnVista = diaNoLectivoEnVista && isCurrentWeek && state.selectedDay === diaReal.dayLabel;
            const hoyNoLectivo = esDiaNoLectivo(todayIso);
            const ahora = new Date();
            const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
            const fechaProximoLectivo = hoyNoLectivo ? ahora : manana;
            const textoProximoLectivo = textoProximoDiaLectivo(fechaProximoLectivo);
            const tooltipProximoLectivo = tooltipProximoDiaLectivo(fechaProximoLectivo);
            const cuentaSesionesHoy = isSelectedDayToday && !diaNoLectivoEnVista;

if (isViewingToday && viewedCalEvent && !diaNoLectivoEnVista) {
                const infoBanner = document.createElement('div');
                infoBanner.className = 'bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 mb-1';
                infoBanner.innerHTML = `
                    <div class="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <i data-lucide="sparkles" class="w-4 h-4 text-amber-500 shrink-0"></i>
                        <span>Hoy en calendario: ${escapeHTML(viewedDayEvents.map(ev => ev.title).join(' · '))}</span>
                    </div>
                `;
                container.appendChild(infoBanner);
            }
            
            
if (isViewingToday && viewedCalEvent) {
                const infoBanner = document.createElement('div');
                infoBanner.className = 'bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 mb-1';
                infoBanner.innerHTML = `
                    <div class="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <i data-lucide="sparkles" class="w-4 h-4 text-amber-500 shrink-0"></i>
                        <span>Hoy en calendario: ${escapeHTML(viewedDayEvents.map(ev => ev.title).join(' · '))}</span>
                    </div>
                `;
                container.appendChild(infoBanner);
            }

            const selectedDateIso = viewingDateIso;
            const dayAppointments = getAppointmentsForDate(selectedDateIso);
            const daySessions = state.schedule
                .filter(s => s.day === state.selectedDay)
                .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

            const embeddedMap = {};
            const embeddedApptIds = new Set();
            daySessions.forEach(s => {
                if (s.type === 'free' || s.type === 'meeting') {
                    const sStart = timeToMinutes(s.start);
                    const sEnd = timeToMinutes(s.end);
                    const inside = dayAppointments.filter(a => {
                        if (embeddedApptIds.has(a.id)) return false;
                        const aStart = timeToMinutes(a.start);
                        const aEnd = timeToMinutes(a.end);
                        return aStart >= sStart && aEnd <= sEnd;
                    });
                    if (inside.length > 0) {
                        embeddedMap[s.id] = inside;
                        inside.forEach(a => embeddedApptIds.add(a.id));
                    }
                }
            });

            const standaloneAppointments = dayAppointments.filter(a => !embeddedApptIds.has(a.id));
            const timelineItems = [
                ...daySessions.map(s => ({ kind: 'session', start: s.start, end: s.end, data: s })),
                ...standaloneAppointments.map(a => ({ kind: 'appointment', start: a.start, end: a.end, data: a }))
            ].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

            const realStatus = state.isDemoMode ? null : getRealTodayStatus(currentMinutes);

            if (timelineItems.length === 0) {
                const avisoHtml = container.innerHTML;
                container.innerHTML = avisoHtml + `
                    <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-8 text-center">
                        <p class="text-sm font-medium text-[#475569] dark:text-gray-400">No hay clases ni citas registradas para el ${escapeHTML(DAY_NAMES_FULL[state.selectedDay])} ${escapeHTML(formatShortLogDate(viewingDateIso))}.</p>
                        <div class="mt-3 flex items-center justify-center gap-2">
                            <button ${diaNoLectivoEnVista ? 'disabled aria-disabled="true"' : 'onclick="openModal(\'modal-schedule\')"'} class="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold${diaNoLectivoEnVista ? ' opacity-50 cursor-not-allowed pointer-events-none' : ''}">Añadir franja</button>
                            <button ${diaNoLectivoEnVista ? 'disabled aria-disabled="true"' : 'onclick="openAppointmentModal()"'} class="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold${diaNoLectivoEnVista ? ' opacity-50 cursor-not-allowed pointer-events-none' : ''}">+ Cita familia</button>
                        </div>
                    </div>
                `;
                if (countdownEl) {
                    countdownEl.textContent = textoProximoLectivo;
                    countdownEl.title = tooltipProximoLectivo;
                }
                updateSidebarActiveSummary(
                    cuentaSesionesHoy && realStatus ? realStatus.activeSession : null,
                    cuentaSesionesHoy && realStatus ? realStatus.nextSession : null,
                    !isSelectedDayToday,
                    diaNoLectivoEnVista
                );
                return;
            }

            let activeSession = null;
            let nextSession = null;
            let separatorInserted = false;

            timelineItems.forEach((item) => {
                const startMins = timeToMinutes(item.start);
                const endMins = timeToMinutes(item.end);
                const isCurrent = cuentaSesionesHoy && currentMinutes >= startMins && currentMinutes < endMins;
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

                if (cuentaSesionesHoy) {
                    if (isCurrent) activeSession = summaryObj;
                    else if (startMins > currentMinutes && !nextSession) nextSession = summaryObj;

                    if (!separatorInserted && !activeSession && currentMinutes < startMins) {
                        container.appendChild(createNowSeparator(timeStr));
                        separatorInserted = true;
                    }
                }

                if (item.kind === 'session') {
                    container.appendChild(createSessionCard(item.data, isCurrent, embeddedMap[item.data.id] || [], diaNoLectivoEnVista));
                } else {
                    container.appendChild(createAppointmentCard(item.data, isCurrent, diaNoLectivoEnVista));
                }

                if (cuentaSesionesHoy && isCurrent && !separatorInserted) {
                    container.appendChild(createNowSeparator(timeStr));
                    separatorInserted = true;
                }
            });

            if (cuentaSesionesHoy && !separatorInserted && timelineItems.length > 0 && currentMinutes >= timeToMinutes(timelineItems[timelineItems.length - 1].end)) {
                container.appendChild(createNowSeparator(timeStr));
            }

            const effectiveActive = cuentaSesionesHoy ? activeSession : (isCurrentWeek && realStatus ? realStatus.activeSession : null);
            const effectiveNext = cuentaSesionesHoy ? nextSession : (isCurrentWeek && realStatus ? realStatus.nextSession : null);

            if (countdownEl) {
                if (effectiveActive) {
                    countdownEl.textContent = `Quedan ${timeToMinutes(effectiveActive.end) - currentMinutes} min`;
                    countdownEl.title = '';
                } else if (effectiveNext) {
                    countdownEl.textContent = `Siguiente en ${timeToMinutes(effectiveNext.start) - currentMinutes} min`;
                    countdownEl.title = '';
                } else {
                    countdownEl.textContent = textoProximoLectivo;
                    countdownEl.title = tooltipProximoLectivo;
                }
            }
            updateSidebarActiveSummary(effectiveActive, effectiveNext, !isSelectedDayToday, diaNoLectivoEnVista);
        }
        function updateSidebarActiveSummary(activeSession, nextSession, ocultarPorOtraFecha = false, diaNoLectivo = false) {
            const summaryEl = document.getElementById('sidebar-active-summary');
            if (!summaryEl) return;
            if (ocultarPorOtraFecha) {
                summaryEl.style.display = 'none';
                return;
            }
            summaryEl.style.display = '';
            const target = activeSession || nextSession;
            if (!target) {
                summaryEl.innerHTML = `<div class="text-xs text-[#475569] dark:text-gray-400 flex items-center gap-2"><i data-lucide="${diaNoLectivo ? 'calendar-off' : 'check-circle-2'}" class="w-4 h-4 ${diaNoLectivo ? 'text-rose-500' : 'text-[#16A34A] dark:text-[#22C55E]'}"></i><span>${diaNoLectivo ? 'Día no lectivo · sin sesiones' : 'Sin más sesiones pendientes hoy'}</span></div>`;
                return;
            }
            const isNow = Boolean(activeSession);
            const overrideText = state.overrides[target.id];
            const latestLog = (target.type === 'class' || target.type === 'meeting') ? getLatestLogForSession(target) : null;
            const portalBloqueado = diaNoLectivo && (target.type === 'class' || target.type === 'guard');
            const actionLabel = portalBloqueado ? 'Día no lectivo' : (target.type === 'class' ? 'Pasar falta en Plumier' : (target.type === 'guard' ? 'Abrir guardia en Redar' : (target.type === 'appointment' ? 'Abrir ficha de cita' : (target.type === 'meeting' ? 'Anotar orden del día / cita' : 'Añadir nota'))));
            const btnStyle = portalBloqueado ? 'bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-400 cursor-not-allowed' : (target.type === 'class' ? 'bg-[#2563EB] hover:bg-blue-700 text-white' : (target.type === 'guard' ? 'bg-[#16A34A] hover:bg-emerald-700 text-white' : (target.type === 'appointment' ? 'bg-amber-600 hover:bg-amber-700 text-white' : (target.type === 'meeting' ? 'bg-[#7C3AED] hover:bg-purple-700 text-white' : 'bg-slate-200 dark:bg-[#1E222A] text-[#0F172A] dark:text-white'))));

            summaryEl.innerHTML = `
                <div class="flex items-center justify-between mb-1.5">
                    <span class="text-[10px] font-bold uppercase tracking-wider ${isNow ? 'text-[#2563EB] dark:text-[#3B82F6]' : 'text-[#475569] dark:text-gray-400'}">
                        ${isNow ? 'En curso ahora' : 'Próxima franja'} · ${escapeHTML(target.start)} - ${escapeHTML(target.end)}
                    </span>
                </div>
                <div class="text-sm font-bold text-[#0F172A] dark:text-white">${escapeHTML(target.title)}</div>
                <div class="text-xs text-[#475569] dark:text-gray-400 mt-0.5">${escapeHTML([target.group, target.room].filter(Boolean).join(' · '))}</div>
                ${latestLog ? `<div class="mt-1.5 text-[11px] font-medium text-[#16A34A] dark:text-[#22C55E] truncate">📖 Última sesión (${escapeHTML(formatShortLogDate(latestLog.date))}): ${escapeHTML(latestLog.text)}</div>` : ''}
                ${overrideText ? `<div class="mt-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">⚠ ${escapeHTML(overrideText)}</div>` : ''}
                <div class="mt-3 flex gap-2">
                    <button id="sidebar-quick-action-btn" class="flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${btnStyle}">
                        <span>${actionLabel}</span>
                        <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                    </button>
                    ${target.type === 'class' ? `
                        <button type="button" onclick="openRosterForSession(${valorJSParaAtributo(target.id)})" title="Listado de alumnos" class="py-2 px-3 rounded-xl bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#23272F] text-xs font-semibold text-[#0F172A] dark:text-white flex items-center justify-center gap-1">
                            <i data-lucide="clipboard-list" class="w-3.5 h-3.5 text-[#2563EB]"></i>
                            <span>Lista</span>
                        </button>
                    ` : ''}
                </div>
            `;
            const quickBtn = document.getElementById('sidebar-quick-action-btn');
            if (quickBtn && !portalBloqueado) quickBtn.onclick = () => {
                if (target.type === 'appointment') openAppointmentModal({ id: target.id });
                else handleSessionClick(target);
            };
        }
        function renderWeekGrid(currentMinutes, timeStr) {
            const gridEl = document.getElementById('week-grid-container');
            if (!gridEl) return;
            gridEl.innerHTML = '';
            const dayMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie' };
            const realTodayName = dayMap[new Date().getDay()];

            ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].forEach(day => {
                const isSelectedDay = day === state.selectedDay;
                const isTodayCol = state.isDemoMode
                    ? isSelectedDay
                    : Boolean(realTodayName && (state.weekOffset || 0) === 0 && day === realTodayName);

                const col = document.createElement('div');
                col.className = `flex flex-col gap-2 rounded-2xl p-2.5 border transition-all ${
                    isTodayCol ? 'bg-blue-50/40 dark:bg-[#121620] border-[#2563EB]/40 dark:border-[#3B82F6]/40' : 'bg-white/60 dark:bg-[#111317]/60 border-[#E2E8F0] dark:border-[#1E222A]'
                }`;
                col.innerHTML = `
                    <div class="flex items-center justify-between px-1 pb-1 border-b border-[#E2E8F0] dark:border-[#1E222A]">
                        <span class="text-xs font-bold ${isTodayCol ? 'text-[#2563EB] dark:text-[#3B82F6]' : 'text-[#0F172A] dark:text-white'}">${escapeHTML(DAY_NAMES_FULL[day])}</span>
                        ${isTodayCol ? `<span class="text-[10px] font-bold text-[#16A34A] dark:text-[#22C55E] tabular-nums">${escapeHTML(timeStr)}</span>` : ''}
                    </div>
                `;
                const dayDateIso = getDateForSelectedWeekday(day);
                const dayAppts = getAppointmentsForDate(dayDateIso);
                const weekItems = [
                    ...state.schedule.filter(s => s.day === day).map(s => ({ kind: 'session', start: s.start, end: s.end, data: s })),
                    ...dayAppts.map(a => ({ kind: 'appointment', start: a.start, end: a.end, data: a }))
                ].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

                weekItems.forEach(wItem => {
                    if (wItem.kind === 'appointment') {
                        const a = wItem.data;
                        const isCurrent = isTodayCol && currentMinutes >= timeToMinutes(a.start) && currentMinutes < timeToMinutes(a.end);
                        const cell = document.createElement('div');
                        cell.className = `p-2 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                            isCurrent ? 'bg-amber-100/80 dark:bg-amber-950/60 border-amber-500 shadow-xs' : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 hover:border-amber-400'
                        }`;
                        cell.onclick = () => openAppointmentModal({ id: a.id });
                        cell.innerHTML = `
                            <div class="flex items-center justify-between text-[10px] text-amber-800 dark:text-amber-300 tabular-nums mb-0.5">
                                <span>${escapeHTML(a.start)} - ${escapeHTML(a.end)}</span>
                                <span class="w-2 h-2 rounded-full bg-[#D97706] dark:bg-[#F59E0B]"></span>
                            </div>
                            <div class="text-xs font-bold text-[#0F172A] dark:text-white truncate">Cita · ${escapeHTML(a.studentName)}</div>
                            <div class="text-[10px] text-amber-700 dark:text-amber-400 truncate">${escapeHTML([a.group, a.room].filter(Boolean).join(' · '))}</div>
                        `;
                        col.appendChild(cell);
                        return;
                    }
                    const s = wItem.data;
                    const isCurrent = isTodayCol && currentMinutes >= timeToMinutes(s.start) && currentMinutes < timeToMinutes(s.end);
                    const overrideText = state.overrides[s.id];
                    let dotColor = 'bg-slate-400';
                    if (s.type === 'class') dotColor = 'bg-[#2563EB] dark:bg-[#3B82F6]';
                    if (s.type === 'guard') dotColor = 'bg-[#16A34A] dark:bg-[#22C55E]';
                    if (s.type === 'meeting') dotColor = 'bg-[#7C3AED] dark:bg-[#8B5CF6]';
                    const cell = document.createElement('div');
                    cell.className = `p-2.5 rounded-xl border cursor-pointer transition-all min-h-[82px] flex flex-col justify-between ${
                        isCurrent ? 'bg-blue-50 dark:bg-[#162033] border-[#2563EB] dark:border-[#3B82F6] shadow-xs' : 'bg-white dark:bg-[#111317] border-[#E2E8F0] dark:border-[#1E222A] hover:border-slate-300 dark:hover:border-gray-700'
                    }`;
                    cell.onclick = () => handleSessionClick(s);
                    const subText = [s.group, s.room].filter(Boolean).join(' · ');
                    cell.innerHTML = `
                        <div>
                            <div class="flex items-center justify-between text-[10px] text-[#475569] dark:text-gray-400 tabular-nums mb-1">
                                <span>${escapeHTML(s.start)} - ${escapeHTML(s.end)}</span>
                                <span class="w-2 h-2 rounded-full ${dotColor}"></span>
                            </div>
                            <div class="text-xs font-bold text-[#0F172A] dark:text-white leading-snug truncate">${escapeHTML(s.title)}</div>
                            <div class="text-[11px] text-[#475569] dark:text-gray-400 truncate mt-0.5 min-h-[16px]">${escapeHTML(subText) || '&nbsp;'}</div>
                        </div>
                        ${overrideText ? `<div class="mt-1 text-[10px] font-medium text-amber-600 dark:text-amber-400 truncate">⚠ ${escapeHTML(overrideText)}</div>` : ''}
                    `;
                    col.appendChild(cell);
                });
                gridEl.appendChild(col);
            });
        }
        function renderSlotAppointmentsSection(session) {
            const section = document.getElementById('slot-appointments-section');
            const listEl = document.getElementById('slot-appointments-list');
            if (!section || !listEl) return;

            if (session.type !== 'free' && session.type !== 'meeting') {
                section.classList.add('hidden');
                return;
            }

            section.classList.remove('hidden');
            const dateIso = getDateForSelectedWeekday(session.day);
            const sStart = timeToMinutes(session.start);
            const sEnd = timeToMinutes(session.end);
            const appts = getAppointmentsForDate(dateIso).filter(a => {
                const aS = timeToMinutes(a.start);
                const aE = timeToMinutes(a.end);
                return aS < sEnd && aE > sStart;
            });

            if (appts.length === 0) {
                listEl.innerHTML = `<p class="text-[11px] text-amber-800/80 dark:text-amber-300/80">No hay familias citadas en este tramo (${escapeHTML(session.start)}–${escapeHTML(session.end)}).</p>`;
                return;
            }

            listEl.innerHTML = appts.map(a => `
                <div onclick="closeModal('modal-room-override'); openAppointmentModal({ id: ${valorJSParaAtributo(a.id)} })" class="flex items-center justify-between gap-2 bg-white dark:bg-[#121418] border border-amber-200 dark:border-amber-800/60 rounded-lg px-2.5 py-2 cursor-pointer hover:border-amber-400">
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-[#0F172A] dark:text-white truncate">${escapeHTML(a.start)}–${escapeHTML(a.end)} · ${escapeHTML(a.studentName)}</div>
                        <div class="text-[11px] text-[#475569] dark:text-gray-400 truncate">${escapeHTML([a.group, a.attendee, a.topic].filter(Boolean).join(' · '))}</div>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-amber-600 shrink-0"></i>
                </div>
            `).join('');
        }
        function openAppointmentForSlotId(sessionId) {
            state.activeOverrideId = sessionId;
            openAppointmentFromActiveSlot();
        }
        function openAppointmentFromActiveSlot() {
            const session = state.schedule.find(s => s.id === state.activeOverrideId);
            if (!session) return;
            const dateIso = getDateForSelectedWeekday(session.day);
            const horario = AppointmentUtils.proponerHorarioEnFranja(session, state.appointments, dateIso);

            closeModal('modal-room-override');
            openAppointmentModal({
                date: dateIso,
                start: horario.start,
                end: horario.end,
                room: horario.room
            });
        }

function actualizarBannerNoLectivoJornada(dateKey) {
    const banner = document.getElementById('schedule-status-banner');
    if (!banner) return;

    const d = new Date(dateKey + 'T12:00:00');
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;

    const events = Array.isArray(state.calendarEvents) ? state.calendarEvents : [];
    const holidayEvent = events.find(ev => ev.date === dateKey && ev.type === 'holiday');

    if (!holidayEvent && !isWeekend) {
        banner.className = 'hidden';
        banner.innerHTML = '';
        return;
    }

    const title = holidayEvent
        ? holidayEvent.title
        : (d.getDay() === 6 ? 'Sábado' : 'Domingo');

    banner.className = 'flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium';
    banner.innerHTML = `
        <i data-lucide="calendar-off" class="w-4 h-4 shrink-0"></i>
        <span class="truncate">${escapeHTML(title)} · No lectivo</span>
    `;

    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
        lucide.createIcons();
    }
}

function irAFechaEnJornada(dateKey) {
    if (!dateKey) return;
    const target = new Date(dateKey + 'T12:00:00');
    if (Number.isNaN(target.getTime())) return;

    const today = new Date(getTodayDateKey() + 'T12:00:00');
    const getMonday = (dt) => {
        const copy = new Date(dt);
        const day = copy.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        copy.setDate(copy.getDate() + diff);
        return copy;
    };

    state.weekOffset = Math.round((getMonday(target) - getMonday(today)) / (7 * 24 * 60 * 60 * 1000));

    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const targetDayName = dayNames[target.getDay()];
    if (targetDayName !== 'Dom' && targetDayName !== 'Sáb') {
        state.selectedDay = targetDayName;
    }

    if (typeof updateRealDateText === 'function') updateRealDateText();
    if (typeof updateUI === 'function') updateUI(true);
}

function irDiaLectivoAnteriorJornada() {
    const baseKey = getDateForSelectedWeekday(state.selectedDay);
    const d = new Date(baseKey + 'T12:00:00');

    for (let i = 1; i <= 60; i++) {
        d.setDate(d.getDate() - 1);
        const day = d.getDay();
        const key = d.toISOString().slice(0, 10);
        if (day !== 0 && day !== 6 && !esDiaNoLectivo(key)) {
            irAFechaEnJornada(key);
            return;
        }
    }
}
