        function changeCalendarMonth(delta) {
            const d = state.calendarViewDate;
            state.calendarViewDate = new Date(d.getFullYear(), d.getMonth() + delta, 1);
            renderCalendarModal();
        }
        function formatAppointmentFullDate(isoDate) {
            return AppointmentUtils.formatAppointmentFullDate(isoDate);
        }
        function setAgendaSubView(subView, shouldRender = true) {
            state.agendaSubView = subView;
            const panels = {
                calendar: document.getElementById('agenda-panel-calendar'),
                events: document.getElementById('agenda-panel-events'),
                appointments: document.getElementById('agenda-panel-appointments'),
                tasks: document.getElementById('agenda-panel-tasks')
            };
            Object.entries(panels).forEach(([key, el]) => {
                if (!el) return;
                el.classList.toggle('hidden', key !== subView);
            });
            ['calendar', 'events', 'appointments', 'tasks'].forEach(key => {
                const btn = document.getElementById(`btn-agenda-sub-${key}`);
                if (!btn) return;
                btn.className = key === subView
                    ? 'py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white transition-all flex items-center justify-center gap-1.5 shadow-2xs'
                    : 'py-1.5 px-2.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all flex items-center justify-center gap-1.5';
            });
            if (shouldRender) renderCalendarModal();
        }
        function setEventsListFilter(filter) {
            state.eventsListFilter = filter;
            renderAgendaEventsList();
        }
        function renderAgendaEventsList() {
            const eventsListEl = document.getElementById('calendar-month-events');
            const tabCountEl = document.getElementById('agenda-events-tab-count');
            const filter = state.eventsListFilter || 'upcoming';

            ['upcoming', 'month', 'all'].forEach(f => {
                const btn = document.getElementById(`btn-events-filter-${f}`);
                if (!btn) return;
                btn.className = f === filter
                    ? 'px-3 py-1 rounded-full text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all'
                    : 'px-3 py-1 rounded-full text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all';
            });

            const todayIso = getTodayDateKey();
            const d = state.calendarViewDate;
            const monthPrefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

            const upcomingCount = (state.calendarEvents || []).filter(e => e.date >= todayIso).length;
            if (tabCountEl) tabCountEl.textContent = upcomingCount;

            if (!eventsListEl) return;
            let items = (state.calendarEvents || []).map((ev, indice) => ({ ev, indice }));
            if (filter === 'upcoming') {
                items = items.filter(item => item.ev.date >= todayIso);
            } else if (filter === 'month') {
                items = items.filter(item => item.ev.date && item.ev.date.startsWith(monthPrefix));
            }
            items.sort((a, b) => a.ev.date.localeCompare(b.ev.date));

            if (items.length === 0) {
                eventsListEl.innerHTML = `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-4 bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl">Sin festivos ni eventos señalados en esta vista.</p>`;
                return;
            }

            const typeLabels = { holiday: 'No lectivo', eval: 'Evaluación', event: 'Evento' };
            eventsListEl.innerHTML = items.map(({ ev, indice }) => {
                const badgeColor = ev.type === 'holiday' ? 'bg-rose-500' : (ev.type === 'eval' ? 'bg-amber-500' : 'bg-[#2563EB]');
                const pillStyle = ev.type === 'holiday'
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                    : (ev.type === 'eval'
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA]');
                return `
                    <div onclick="openCalendarEventModal({ indice: ${indice} })" class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] cursor-pointer hover:border-[#2563EB]">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-2 h-2 rounded-full ${badgeColor} shrink-0"></span>
                            <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-1.5">
                                    <span class="text-xs font-bold text-[#0F172A] dark:text-white tabular-nums">${escapeHTML(formatAppointmentFullDate(ev.date))}</span>
                                    <span class="px-1.5 py-0.2 rounded text-[10px] font-semibold ${pillStyle}">${typeLabels[ev.type] || 'Evento'}</span>
                                </div>
                                <div class="text-xs text-[#475569] dark:text-gray-300 truncate mt-0.5">${escapeHTML(ev.title)}</div>
                                ${ev.notes ? `<div class="text-[11px] text-[#64748B] dark:text-gray-400 truncate mt-0.5">${escapeHTML(ev.notes)}</div>` : ''}
                            </div>
                        </div>
                        <button type="button" onclick="event.stopPropagation(); deleteCalendarEvent(${indice})" title="Eliminar fecha" class="p-1.5 text-slate-400 hover:text-red-500 shrink-0">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                `;
            }).join('');
        }
        function setAppointmentListFilter(filter) {
            state.appointmentListFilter = filter;
            renderUnifiedAppointmentsList();
        }
        function renderUnifiedAppointmentsList() {
            const listEl = document.getElementById('appointments-unified-list');
            const countEl = document.getElementById('appointments-list-count');
            const tabCountEl = document.getElementById('agenda-appts-tab-count');

            const todayIso = getTodayDateKey();
            const pendingCount = AppointmentUtils.contarCitasPendientes(state.appointments, todayIso);
            if (tabCountEl) tabCountEl.textContent = pendingCount;

            if (!listEl) return;

            const filter = state.appointmentListFilter || 'upcoming';
            ['upcoming', 'month', 'all'].forEach(f => {
                const btn = document.getElementById(`btn-appt-filter-${f}`);
                if (!btn) return;
                btn.className = f === filter
                    ? 'px-3 py-1 rounded-full text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all'
                    : 'px-3 py-1 rounded-full text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all';
            });

            const d = state.calendarViewDate;
            const monthPrefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

            const items = AppointmentUtils.filtrarCitas(state.appointments, filter, todayIso, monthPrefix);

            if (countEl) countEl.textContent = items.length;

            if (items.length === 0) {
                listEl.innerHTML = `<p class="text-xs text-center text-[#475569] dark:text-gray-500 py-5 bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl">No hay citas con familias en esta vista.</p>`;
                return;
            }

            listEl.innerHTML = items.map(appt => {
                const isPast = appt.date < todayIso;
                const details = [appt.group, appt.attendee, appt.room].filter(Boolean).join(' · ');
                return `
                    <div onclick="openAppointmentModal({ id: ${valorJSParaAtributo(appt.id)} })" class="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border ${appt.done ? 'border-[#E2E8F0] dark:border-[#1E222A] opacity-70' : 'border-amber-200/90 dark:border-amber-800/60 hover:border-amber-400'} cursor-pointer transition-all">
                        <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${isPast && !appt.done ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300' : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'} tabular-nums">
                                    ${escapeHTML(formatAppointmentFullDate(appt.date))} · ${escapeHTML(appt.start)}–${escapeHTML(appt.end)}
                                </span>
                                ${appt.done ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-[#16A34A] dark:text-[#22C55E]">Realizada</span>` : ''}
                            </div>
                            <div class="text-xs font-bold text-[#0F172A] dark:text-white ${appt.done ? 'line-through' : ''}">${escapeHTML(appt.studentName)}</div>
                            <div class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">${escapeHTML(details) || 'Entrevista familiar'}</div>
                            ${appt.topic ? `<div class="mt-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">💬 ${escapeHTML(appt.topic)}</div>` : ''}
                            ${appt.notes ? `<div class="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-300">✓ ${escapeHTML(appt.notes)}</div>` : ''}
                        </div>
                        <button type="button" onclick="event.stopPropagation(); toggleAppointmentDone(${valorJSParaAtributo(appt.id)})" title="Marcar cita como realizada" class="p-1.5 rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 shrink-0 transition-colors">
                            <i data-lucide="${appt.done ? 'check-circle-2' : 'circle'}" class="w-4 h-4"></i>
                        </button>
                    </div>
                `;
            }).join('');
        }
        function renderCalendarSelectedDaySummary() {
            const summaryEl = document.getElementById('calendar-selected-day-summary');
            if (!summaryEl) return;
            const iso = state.calendarSelectedDate || getTodayDateKey();
            const dayEvents = (state.calendarEvents || [])
                .map((ev, indice) => ({ ev, indice }))
                .filter(item => item.ev.date === iso);
            const dayAppts = getAppointmentsForDate(iso);

            const evHtml = dayEvents.length > 0
                ? `<div class="space-y-1">${dayEvents.map(({ ev, indice }) => `
                    <div class="flex items-center justify-between gap-2 text-xs bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5">
                        <div class="min-w-0 flex-1">
                            <div class="font-semibold text-[#0F172A] dark:text-white truncate">📌 ${escapeHTML(ev.title)}</div>
                            ${ev.notes ? `<div class="text-[11px] text-[#64748B] dark:text-gray-400 truncate mt-0.5">${escapeHTML(ev.notes)}</div>` : ''}
                        </div>
                        <button type="button" onclick="openCalendarEventModal({ indice: ${indice} })" class="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] shrink-0 hover:underline">Editar</button>
                    </div>`).join('')}</div>`
                : `<p class="text-[11px] text-[#475569] dark:text-gray-500 italic">Sin eventos escolares marcados este día.</p>`;

            const apptsHtml = dayAppts.length > 0
                ? `<div class="space-y-1">${dayAppts.map(a => `
                    <div onclick="openAppointmentModal({ id: ${valorJSParaAtributo(a.id)} })" class="flex items-center justify-between gap-2 text-xs bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg px-2.5 py-1.5 cursor-pointer hover:border-amber-400">
                        <span class="font-semibold text-[#0F172A] dark:text-white truncate">👤 ${escapeHTML(a.start)} · ${escapeHTML(a.studentName)} ${a.group ? '(' + escapeHTML(a.group) + ')' : ''}</span>
                        <span class="text-[10px] font-semibold text-amber-800 dark:text-amber-300 shrink-0">${a.done ? '✓' : 'Abrir'}</span>
                    </div>`).join('')}</div>`
                : '';

            summaryEl.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span class="text-xs font-bold text-[#0F172A] dark:text-white">${escapeHTML(formatAppointmentFullDate(iso))}</span>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="openCalendarEventModal({ date: ${valorJSParaAtributo(iso)} })" class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-semibold hover:opacity-90">+ Evento</button>
                        <button type="button" onclick="openAppointmentModal({ date: ${valorJSParaAtributo(iso)} })" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold">+ Cita</button>
                    </div>
                </div>
                <div class="space-y-1.5">
                    ${evHtml}
                    ${apptsHtml}
                </div>
            `;
        }
        function renderCalendarModal() {
            const d = state.calendarViewDate;
            const year = d.getFullYear();
            const month = d.getMonth();
            const labelEl = document.getElementById('calendar-month-label');
            if (labelEl) {
                const monthName = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
                labelEl.textContent = (monthName.charAt(0).toUpperCase() + monthName.slice(1)).replace(' De ', ' de ');
            }
            const gridEl = document.getElementById('calendar-days-grid');
            if (!gridEl) return;
            gridEl.innerHTML = '';
            const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const todayIso = getTodayDateKey();
            const selectedIso = state.calendarSelectedDate || todayIso;

            for (let i = 0; i < startOffset; i++) gridEl.appendChild(document.createElement('div'));
            for (let day = 1; day <= daysInMonth; day++) {
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const weekDay = new Date(year, month, day).getDay();
                const isWeekend = weekDay === 0 || weekDay === 6;
                const dayEvents = state.calendarEvents.filter(e => e.date === iso);
                const ev = dayEvents.find(e => e.type === 'holiday') || dayEvents.find(e => e.type === 'eval') || dayEvents[0];
                const indiceEvento = ev ? state.calendarEvents.indexOf(ev) : null;
                const dayAppts = getAppointmentsForDate(iso);

                let cellStyle = isWeekend
                    ? 'bg-slate-100/60 dark:bg-[#0D0F13] text-slate-400 dark:text-gray-600 border-transparent'
                    : 'bg-[#F8FAFC] dark:bg-[#090A0C] text-[#0F172A] dark:text-gray-200 border-[#E2E8F0] dark:border-[#1E222A]';
                if (ev) {
                    if (ev.type === 'holiday') cellStyle = 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold';
                    else if (ev.type === 'eval') cellStyle = 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-bold';
                    else cellStyle = 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] border-blue-300 dark:border-blue-800 font-bold';
                }
                if (iso === selectedIso) cellStyle += ' ring-2 ring-[#2563EB]';
                else if (iso === todayIso) cellStyle += ' ring-1 ring-emerald-500';

                const tooltipEventos = dayEvents.map(e => [e.title, e.notes].filter(Boolean).join(' · ')).join(' · ');
                const tooltipParts = [tooltipEventos, dayAppts.length > 0 ? `${dayAppts.length} cita(s) familia` : ''].filter(Boolean);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `h-9 rounded-lg border text-xs flex flex-col items-center justify-center relative transition-all hover:opacity-80 ${cellStyle}`;
                btn.title = tooltipParts.join(' · ') || iso;
                btn.onclick = () => {
                    state.calendarSelectedDate = iso;
                    renderCalendarModal();
                    if (indiceEvento === null) openCalendarEventModal({ date: iso });
                    else openCalendarEventModal({ indice: indiceEvento });
                };
                btn.innerHTML = `
                    <span>${day}</span>
                    ${dayAppts.length > 0 ? `<span class="w-1.5 h-1.5 rounded-full bg-[#D97706] dark:bg-[#F59E0B] mt-0.5"></span>` : ''}
                `;
                gridEl.appendChild(btn);
            }

            renderCalendarSelectedDaySummary();
            renderAgendaEventsList();
            renderUnifiedAppointmentsList();
            renderPendingTasks();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function openCalendarEventModal(options = {}) {
            const indice = Number.isInteger(options.indice) ? options.indice : null;
            const ev = indice !== null ? (state.calendarEvents || [])[indice] : null;
            const fecha = ev ? ev.date : (options.date || state.calendarSelectedDate || getTodayDateKey());
            const dateInput = document.getElementById('cal-event-date');
            const typeInput = document.getElementById('cal-event-type');
            const titleInput = document.getElementById('cal-event-title');
            const notesInput = document.getElementById('cal-event-notes');
            const indexInput = document.getElementById('cal-event-edit-index');
            const titleEl = document.getElementById('cal-event-modal-title');
            const deleteBtn = document.getElementById('btn-delete-cal-event');
            if (dateInput) dateInput.value = fecha;
            if (typeInput) typeInput.value = ev ? ev.type : 'event';
            if (titleInput) titleInput.value = ev ? ev.title : '';
            if (notesInput) notesInput.value = ev && ev.notes ? ev.notes : '';
            if (indexInput) indexInput.value = ev ? String(indice) : '';
            if (titleEl) titleEl.textContent = ev ? 'Editar evento' : 'Nuevo evento';
            if (deleteBtn) deleteBtn.classList.toggle('hidden', !ev);
            openModal('modal-calendar-event');
        }
        function saveCalendarEvent(e) {
            e.preventDefault();
            const date = document.getElementById('cal-event-date').value;
            const type = document.getElementById('cal-event-type').value;
            const title = document.getElementById('cal-event-title').value.trim();
            const notes = document.getElementById('cal-event-notes').value.trim();
            if (!date || !title) return;
            const raw = document.getElementById('cal-event-edit-index').value;
            const indiceEdicion = raw === '' ? null : Number(raw);
            const eventoEditado = Number.isInteger(indiceEdicion) ? state.calendarEvents[indiceEdicion] : null;
            const datosEvento = { date, type, title, ...(notes ? { notes } : {}) };
            if (eventoEditado && eventoEditado.date === date) {
                state.calendarEvents[indiceEdicion] = datosEvento;
            } else {
                state.calendarEvents.push(datosEvento);
            }
            closeModal('modal-calendar-event');
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast('Fecha guardada en el calendario');
        }
        function deleteCalendarEvent(indice) {
            if (!Number.isInteger(indice) || indice < 0 || indice >= (state.calendarEvents || []).length) return;
            state.calendarEvents.splice(indice, 1);
            closeModal('modal-calendar-event');
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast('Fecha eliminada');
        }
        function deleteCurrentCalendarEvent() {
            const raw = document.getElementById('cal-event-edit-index').value;
            deleteCalendarEvent(raw === '' ? null : Number(raw));
        }
        function loadDefaultSchoolCalendar() {
            state.calendarEvents = [...DEFAULT_SCHOOL_CALENDAR];
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast('Calendario escolar cargado');
        }
        function setPendingTasksFilter(filter) {
            state.taskListFilter = PendingTaskUtils.filtroValido(filter);
            renderPendingTasks();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function renderPendingTasks() {
            const countEl = document.getElementById('agenda-tasks-pending-count');
            const listCountEl = document.getElementById('tasks-list-count');
            const listEl = document.getElementById('pending-tasks-list');
            const filter = PendingTaskUtils.filtroValido(state.taskListFilter);

            ['pending', 'completed', 'all'].forEach(f => {
                const btn = document.getElementById(`btn-tasks-filter-${f}`);
                if (!btn) return;
                btn.className = f === filter
                    ? 'px-3 py-1 rounded-full text-xs font-semibold bg-[#0F172A] dark:bg-[#23272F] text-white transition-all'
                    : 'px-3 py-1 rounded-full text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all';
            });

            const pendientes = PendingTaskUtils.contarTareasPendientes(state.pendingTasks);
            if (countEl) countEl.textContent = String(pendientes);
            if (listCountEl) listCountEl.textContent = String(pendientes);
            if (!listEl) return;

            const tareas = PendingTaskUtils.filtrarTareasPendientes(state.pendingTasks, filter);
            if (tareas.length === 0) {
                const mensaje = filter === 'completed'
                    ? 'Todavía no hay tareas completadas'
                    : filter === 'pending'
                        ? 'No tienes tareas pendientes'
                        : 'Todavía no hay tareas. Pulsa «+ Nueva tarea» para añadir la primera.';
                listEl.innerHTML = `<div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-4 text-center text-xs text-[#475569] dark:text-gray-400">${mensaje}</div>`;
                return;
            }

            const todayIso = getTodayDateKey();
            listEl.innerHTML = tareas.map(tarea => {
                const vencida = PendingTaskUtils.esTareaVencida(tarea, todayIso);
                const done = tarea.done === true;
                const itemClass = vencida
                    ? 'bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60'
                    : 'bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A]';
                const textoClass = done
                    ? 'line-through text-[#64748B] dark:text-gray-500'
                    : 'text-[#0F172A] dark:text-white';
                const fechaHtml = tarea.dueDate
                    ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${vencida ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300' : 'bg-blue-50 dark:bg-blue-950 text-[#2563EB] dark:text-[#60A5FA]'}">
                            <i data-lucide="calendar" class="w-3 h-3"></i>
                            <span>${vencida ? 'Vencida · ' : ''}${escapeHTML(AppointmentUtils.formatIsoDateDDMMYYYY(tarea.dueDate))}</span>
                        </span>`
                    : '';
                return `
                    <div class="${itemClass} rounded-xl px-3 py-2.5 flex items-start gap-2.5">
                        <input type="checkbox" ${done ? 'checked' : ''} onchange="togglePendingTask(${valorJSParaAtributo(tarea.id)})" aria-label="Marcar tarea como completada" class="mt-0.5 shrink-0 cursor-pointer">
                        <div class="min-w-0 flex-1 space-y-1">
                            <p class="text-xs font-semibold leading-relaxed break-words ${textoClass}">${escapeHTML(tarea.description)}</p>
                            ${fechaHtml}
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openPendingTaskModal(${valorJSParaAtributo(tarea.id)})" title="Editar tarea" class="p-1.5 rounded-lg text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white bg-slate-100 dark:bg-[#1A1D24]">
                                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button" onclick="deletePendingTask(${valorJSParaAtributo(tarea.id)})" title="Eliminar tarea" class="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 bg-slate-100 dark:bg-[#1A1D24] hover:bg-rose-50 dark:hover:bg-rose-950/40">
                                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>`;
            }).join('');
        }
        function openPendingTaskModal(id = null) {
            const lista = Array.isArray(state.pendingTasks) ? state.pendingTasks : [];
            const tarea = id === null ? null : lista.find(item => item.id === id);
            const descInput = document.getElementById('pending-task-description');
            const dateInput = document.getElementById('pending-task-due-date');
            const editInput = document.getElementById('pending-task-edit-id');
            const titleEl = document.getElementById('pending-task-modal-title');
            const deleteBtn = document.getElementById('btn-delete-pending-task');
            if (descInput) descInput.value = tarea ? tarea.description : '';
            if (dateInput) dateInput.value = tarea ? (tarea.dueDate || '') : '';
            if (editInput) editInput.value = tarea ? tarea.id : '';
            if (titleEl) titleEl.textContent = tarea ? 'Editar tarea' : 'Nueva tarea';
            if (deleteBtn) deleteBtn.classList.toggle('hidden', !tarea);
            openModal('modal-pending-task');
            if (descInput) descInput.focus();
        }
        function savePendingTask(event) {
            event.preventDefault();
            const descripcion = document.getElementById('pending-task-description').value.trim();
            const fecha = document.getElementById('pending-task-due-date').value.trim();
            if (!descripcion) return;
            if (fecha && !esFechaISOValida(fecha)) {
                showToast('La fecha límite no es válida');
                return;
            }
            if (!Array.isArray(state.pendingTasks)) state.pendingTasks = [];
            const editId = document.getElementById('pending-task-edit-id').value;
            const tarea = editId ? state.pendingTasks.find(item => item.id === editId) : null;
            if (tarea) {
                tarea.description = descripcion;
                tarea.dueDate = fecha;
            } else {
                state.pendingTasks.push({
                    id: generarIdUnico(),
                    description: descripcion,
                    dueDate: fecha,
                    done: false,
                    createdAt: new Date().toISOString()
                });
            }
            closeModal('modal-pending-task');
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast(tarea ? 'Tarea actualizada' : 'Tarea añadida');
        }
        function togglePendingTask(id) {
            const tarea = (Array.isArray(state.pendingTasks) ? state.pendingTasks : []).find(item => item.id === id);
            if (!tarea) return;
            tarea.done = tarea.done !== true;
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast(tarea.done ? 'Tarea completada' : 'Tarea marcada como pendiente');
        }
        function deletePendingTask(id) {
            if (!Array.isArray(state.pendingTasks)) return;
            const indice = state.pendingTasks.findIndex(item => item.id === id);
            if (indice === -1) return;
            state.pendingTasks.splice(indice, 1);
            closeModal('modal-pending-task');
            saveToStorage();
            renderCalendarModal();
            updateUI(true);
            showToast('Tarea eliminada');
        }
        function deleteCurrentPendingTask() {
            const editId = document.getElementById('pending-task-edit-id').value;
            if (editId) deletePendingTask(editId);
        }
        function getAppointmentsForDate(dateIso) {
            return AppointmentUtils.getAppointmentsForDate(state.appointments, dateIso);
        }
        function createAppointmentCard(appt, isCurrent, controlesBloqueados = false) {
            const card = document.createElement('div');
            const borderAndBg = isCurrent
                ? 'bg-amber-50/90 dark:bg-amber-950/50 border-2 border-[#D97706] dark:border-[#F59E0B] shadow-md shadow-amber-500/10'
                : `bg-white dark:bg-[#111317] border border-amber-200/90 dark:border-amber-800/50 ${controlesBloqueados ? '' : 'hover:bg-amber-50/40 dark:hover:bg-[#16191F]'} shadow-2xs dark:shadow-none`;

            card.className = `rounded-2xl p-3.5 flex items-center justify-between gap-3 ${controlesBloqueados ? 'cursor-default' : 'cursor-pointer'} transition-all ${borderAndBg}`;
            if (!controlesBloqueados) card.onclick = () => openAppointmentModal({ id: appt.id });

            const details = [appt.group, appt.attendee, appt.room].filter(Boolean).join(' · ');
            const disabledAttr = controlesBloqueados ? ' disabled aria-disabled="true"' : '';
            const disabledClass = controlesBloqueados ? ' opacity-50 cursor-not-allowed pointer-events-none' : '';
            card.innerHTML = `
                <div class="flex items-center gap-3.5 min-w-0 flex-1">
                    <div class="flex flex-col text-left shrink-0 w-11 tabular-nums">
                        <span class="text-xs font-bold text-[#0F172A] dark:text-white leading-tight">${escapeHTML(appt.start)}</span>
                        <span class="text-[11px] text-[#475569] dark:text-gray-500 leading-tight mt-0.5">${escapeHTML(appt.end)}</span>
                    </div>
                    <div class="w-1 h-9 rounded-full bg-[#D97706] dark:bg-[#F59E0B] shrink-0"></div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2">
                            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 shrink-0">Cita familia</span>
                            <h2 class="text-sm font-bold text-[#0F172A] dark:text-white truncate ${appt.done ? 'line-through opacity-60' : ''}">${escapeHTML(appt.studentName)}</h2>
                        </div>
                        <p class="text-xs text-[#475569] dark:text-gray-400 truncate mt-0.5">${escapeHTML(details) || 'Entrevista familiar'}</p>
                        ${appt.topic ? `<div class="mt-1 text-[11px] font-medium text-amber-800 dark:text-amber-300 truncate">💬 ${escapeHTML(appt.topic)}</div>` : ''}
                        ${appt.notes ? `<div class="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 truncate">✓ ${escapeHTML(appt.notes)}</div>` : ''}
                    </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button"${disabledAttr} ${controlesBloqueados ? '' : `onclick="event.stopPropagation(); toggleAppointmentDone(${valorJSParaAtributo(appt.id)})"`} title="${controlesBloqueados ? 'Día no lectivo' : 'Marcar cita como realizada'}" class="p-1.5 rounded-lg text-amber-700 dark:text-amber-300 ${controlesBloqueados ? '' : 'hover:bg-amber-100 dark:hover:bg-amber-950/60'} transition-colors${disabledClass}">
                        <i data-lucide="${appt.done ? 'check-circle-2' : 'circle'}" class="w-4 h-4"></i>
                    </button>
                </div>
            `;
            return card;
        }
        function toggleAppointmentDone(apptId) {
            const appt = (state.appointments || []).find(a => a.id === apptId);
            if (!appt) return;
            appt.done = !appt.done;
            saveToStorage();
            updateUI(true);
            showToast(appt.done ? 'Cita marcada como realizada' : 'Cita marcada como pendiente');
        }
        function openAppointmentModal(options = {}) {
            const existing = options.id ? (state.appointments || []).find(a => a.id === options.id) : null;
            state.apptSelectedStudents = Array.isArray(existing?.studentRefs)
                ? existing.studentRefs
                    .map(ref => {
                        const roster = state.rosters?.[ref.groupKey];
                        const stu = roster?.students?.find(s => s.id === ref.studentId);
                        return stu
                            ? { groupKey: ref.groupKey, studentId: stu.id, name: stu.name, group: roster.label || ref.group || ref.groupKey, nre: stu.nre || ref.nre || '' }
                            : { groupKey: ref.groupKey, studentId: ref.studentId, name: ref.name || '', group: ref.group || ref.groupKey, nre: ref.nre || '' };
                    })
                    .filter(r => r.name)
                : [];
            document.getElementById('appt-edit-id').value = existing ? existing.id : '';
            document.getElementById('appt-modal-title').textContent = existing ? 'Editar cita con familia' : 'Nueva cita con familia';
            document.getElementById('appt-date').value = existing ? existing.date : (options.date || getDateForSelectedWeekday(state.selectedDay));
            document.getElementById('appt-start').value = existing ? existing.start : (options.start || '11:00');
            document.getElementById('appt-end').value = existing ? existing.end : (options.end || '11:20');
            document.getElementById('appt-student').value = state.apptSelectedStudents.length > 0 ? '' : (existing ? existing.studentName : (options.studentName || ''));
            document.getElementById('appt-group').value = existing ? existing.group : (options.group || '');
            document.getElementById('appt-attendee').value = existing ? existing.attendee : 'Madre / Padre';
            document.getElementById('appt-room').value = existing ? existing.room : (options.room || 'Sala de visitas');
            document.getElementById('appt-topic').value = existing ? existing.topic : '';
            document.getElementById('appt-notes').value = existing ? existing.notes : '';
            document.getElementById('appt-done').checked = existing ? Boolean(existing.done) : false;

            const delBtn = document.getElementById('btn-delete-appt');
            if (delBtn) delBtn.classList.toggle('hidden', !existing);
            cerrarSugerenciasAlumnoCita();
            cerrarMenuFichasCita();
            renderAppointmentStudentChips();
            actualizarBotonesCitaMulti();

            checkAppointmentOverlap();
            openModal('modal-appointment');
        }
        function checkAppointmentOverlap() {
            const warnEl = document.getElementById('appt-overlap-warning');
            if (!warnEl) return;
            const dateVal = document.getElementById('appt-date').value;
            const startVal = document.getElementById('appt-start').value;
            const endVal = document.getElementById('appt-end').value;
            const editId = document.getElementById('appt-edit-id').value;
            if (!dateVal || !startVal || !endVal) { warnEl.classList.add('hidden'); return; }

            const warnings = AppointmentUtils.detectarSolapesCita(
                { date: dateVal, start: startVal, end: endVal, editId },
                state.appointments,
                state.schedule
            );

            if (warnings.length > 0) {
                warnEl.textContent = `⚠ ${warnings.join(' · ')}`;
                warnEl.classList.remove('hidden');
            } else {
                warnEl.classList.add('hidden');
            }
        }
        function saveAppointment(event) {
            event.preventDefault();
            const editId = document.getElementById('appt-edit-id').value;
            const date = document.getElementById('appt-date').value;
            const start = document.getElementById('appt-start').value;
            const end = document.getElementById('appt-end').value;
            if (timeToMinutes(end) <= timeToMinutes(start)) {
                showToast('La hora de fin debe ser posterior a la de inicio');
                return;
            }
            const prevAppt = editId ? (state.appointments || []).find(a => a.id === editId) : null;
            const stuNameVal = document.getElementById('appt-student').value.trim();
            const grpVal = document.getElementById('appt-group').value.trim();
            const seleccionados = Array.isArray(state.apptSelectedStudents) ? state.apptSelectedStudents : [];
            const studentName = [...seleccionados.map(r => r.name), stuNameVal].filter(Boolean).join(', ');
            if (!studentName) {
                showToast('Indica el alumno/a o selecciónalo de la lista');
                return;
            }
            const primerRef = seleccionados.length > 0
                ? state.rosters?.[seleccionados[0].groupKey]?.students?.find(s => s.id === seleccionados[0].studentId)
                : null;
            const matchedStuRef = findStudentByNameAndGroup(seleccionados.length === 1 ? seleccionados[0].name : stuNameVal, grpVal);
            const matchedStuObj = matchedStuRef ? state.rosters[matchedStuRef.groupKey]?.students.find(s => s.id === matchedStuRef.studentId) : null;
            const refPrincipal = primerRef || matchedStuObj;

            const apptData = {
                ...(prevAppt || {}),
                id: editId || `appt-${date}-${start.replace(':', '')}-${generarIdUnico()}`,
                date,
                start,
                end,
                studentName,
                group: grpVal || (seleccionados[0]?.group || ''),
                studentId: refPrincipal ? refPrincipal.id : (prevAppt?.studentId || ''),
                studentNre: (refPrincipal && refPrincipal.nre) ? String(refPrincipal.nre).trim() : (prevAppt?.studentNre || ''),
                attendee: document.getElementById('appt-attendee').value.trim(),
                room: document.getElementById('appt-room').value.trim(),
                topic: document.getElementById('appt-topic').value.trim(),
                notes: document.getElementById('appt-notes').value.trim(),
                done: document.getElementById('appt-done').checked
            };
            if (seleccionados.length > 0) {
                apptData.studentRefs = seleccionados.map(r => ({
                    groupKey: r.groupKey,
                    studentId: r.studentId,
                    name: r.name,
                    group: r.group,
                    nre: r.nre || ''
                }));
            } else {
                delete apptData.studentRefs;
            }

            if (!Array.isArray(state.appointments)) state.appointments = [];
            if (editId) {
                const idx = state.appointments.findIndex(a => a.id === editId);
                if (idx !== -1) state.appointments[idx] = apptData;
            } else {
                state.appointments.push(apptData);
            }
            saveToStorage();
            closeModal('modal-appointment');
            updateUI(true);
            showToast(editId ? 'Cita actualizada' : 'Cita con familia agendada');
        }
