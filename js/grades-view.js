        function obtenerConfigCalificacionesPorDefecto() {
            if (window.GradeEngine && typeof GradeEngine.crearConfigPorDefecto === 'function') {
                return GradeEngine.crearConfigPorDefecto();
            }
            return {
                id: 'cfg-default', name: 'Evaluación general', level: '', subject: '',
                scale: { min: 0, max: 10 }, decimals: 2, rounding: 'halfUp',
                weights: { exams: 0.7, tasks: 0.3, periods: { E1: 0.3333, E2: 0.3333, E3: 0.3334 } },
                taskMode: 'binary', taskForgiveness: { E1: 2, E2: 2, E3: 2 },
                recoveryRules: {
                    R1: { kind: 'partialRecovery', target: 'E1', policy: 'max' },
                    R2: { kind: 'partialRecovery', target: 'E2', policy: 'max' },
                    R3: { kind: 'partialRecovery', target: 'E3', policy: 'max' },
                    RF: { kind: 'finalRecovery', target: 'F', policy: 'max' }
                },
                incompletePolicy: 'renormalizeAndMarkIncomplete'
            };
        }
        function normalizarConfigCalificaciones(config) {
            if (window.GradeEngine && typeof GradeEngine.normalizarConfig === 'function') {
                return GradeEngine.normalizarConfig(config);
            }
            return Object.assign(obtenerConfigCalificacionesPorDefecto(), esObjetoPlano(config) ? config : {});
        }
        function ensureGradeConfigForGroup(groupKey) {
            if (!esObjetoPlano(state.gradeConfigs)) state.gradeConfigs = {};
            const key = String(groupKey || '').toLowerCase();
            if (!state.gradeConfigs[key]) {
                state.gradeConfigs[key] = normalizarConfigCalificaciones({ id: `cfg-${key}`, name: `Criterios ${key}` });
            } else {
                state.gradeConfigs[key] = normalizarConfigCalificaciones(state.gradeConfigs[key]);
            }
            return state.gradeConfigs[key];
        }
        function getGradeConfigForGroup(groupKey) {
            return ensureGradeConfigForGroup(groupKey);
        }
        function migrateAllGradeData() {
            const grupoKeysValidos = getAllTeachingGroups().map(g => g.key);
            const saneado = GradeIntegrity.saneizarDatosCalificaciones({
                gradeConfigs: state.gradeConfigs,
                gradeActivities: state.gradeActivities,
                gradeValues: state.gradeValues
            }, grupoKeysValidos, { generarId: generarIdUnico });
            state.gradeConfigs = saneado.gradeConfigs;
            state.gradeActivities = saneado.gradeActivities;
            state.gradeValues = saneado.gradeValues;

            Object.keys(state.rosters || {}).forEach(groupKey => ensureGradeConfigForGroup(groupKey));
        }
        function getGroupGradeActivities(groupKey) {
            const key = String(groupKey || '').toLowerCase();
            return (state.gradeActivities || []).filter(act => act.groupKey === key);
        }
        function getStudentGradeValue(studentId, activityId) {
            return state.gradeValues?.[studentId]?.[activityId] || null;
        }
        function setStudentGradeValue(studentId, activityId, patch) {
            if (!esObjetoPlano(state.gradeValues)) state.gradeValues = {};
            if (!esObjetoPlano(state.gradeValues[studentId])) state.gradeValues[studentId] = {};
            const actual = state.gradeValues[studentId][activityId] || {};
            const siguiente = Object.assign({}, actual, patch, { updatedAt: new Date().toISOString() });
            if (siguiente.value === null || siguiente.value === undefined || siguiente.value === '') delete siguiente.value;
            if (!siguiente.state) delete siguiente.state;
            const tieneContenido = Object.keys(siguiente).some(k => k !== 'updatedAt');
            if (!tieneContenido) delete state.gradeValues[studentId][activityId];
            else state.gradeValues[studentId][activityId] = siguiente;
            if (Object.keys(state.gradeValues[studentId]).length === 0) delete state.gradeValues[studentId];
        }
        function formatGradeValue(valor, config) {
            if (!esNumeroSeguro(valor)) return '—';
            const cfg = normalizarConfigCalificaciones(config);
            const redondeado = (window.GradeEngine && GradeEngine.redondear) ? GradeEngine.redondear(valor, cfg) : valor;
            return Number(redondeado).toFixed(cfg.decimals).replace('.', ',');
        }
        function formatEstadoCalificaciones(estado) {
            const incompleta = estado === 'incompleta';
            const clases = incompleta
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300';
            return `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${clases}">${incompleta ? 'incompleta' : 'completa'}</span>`;
        }
        function calcularResultadosAlumno(groupKey, studentId) {
            const config = getGradeConfigForGroup(groupKey);
            const activities = getGroupGradeActivities(groupKey);
            if (window.GradeEngine && typeof GradeEngine.calcularResultados === 'function') {
                return GradeEngine.calcularResultados({ config, activities, values: state.gradeValues || {}, studentId });
            }
            return null;
        }
        function openGradeConfigModal(groupKey) {
            const key = String(groupKey || '').toLowerCase();
            const roster = state.rosters[key];
            const config = getGradeConfigForGroup(key);
            document.getElementById('grade-config-group-key').value = key;
            document.getElementById('grade-config-group-label').textContent = roster?.label || key;
            document.getElementById('grade-config-exams-weight').value = Math.round(config.weights.exams * 100);
            document.getElementById('grade-config-tasks-weight').value = Math.round(config.weights.tasks * 100);
            document.getElementById('grade-config-p1').value = +(config.weights.periods.E1 * 100).toFixed(2);
            document.getElementById('grade-config-p2').value = +(config.weights.periods.E2 * 100).toFixed(2);
            document.getElementById('grade-config-p3').value = +(config.weights.periods.E3 * 100).toFixed(2);
            document.getElementById('grade-config-task-mode').value = config.taskMode || 'binary';
            document.getElementById('grade-config-rounding').value = config.rounding || 'halfUp';
            document.getElementById('grade-config-decimals').value = config.decimals ?? 2;
            document.getElementById('grade-config-f1').value = config.taskForgiveness.E1 ?? 2;
            document.getElementById('grade-config-f2').value = config.taskForgiveness.E2 ?? 2;
            document.getElementById('grade-config-f3').value = config.taskForgiveness.E3 ?? 2;
            actualizarTotalesConfigCalificaciones();
            openModal('modal-grade-config');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function contarNotasPuestasActividad(activityId, studentIds) {
            const ids = Array.isArray(studentIds) ? studentIds : [];
            return ids.reduce((acc, sid) => {
                const entrada = getStudentGradeValue(sid, activityId);
                if (!entrada) return acc;
                const tieneNumero = entrada.value !== null && entrada.value !== undefined && entrada.value !== '';
                const tieneEstado = entrada.state && entrada.state !== 'pending';
                return acc + ((tieneNumero || tieneEstado) ? 1 : 0);
            }, 0);
        }
        function renderGradesTableForGroup(groupKey, students) {
            const config = getGradeConfigForGroup(groupKey);
            const activities = getGroupGradeActivities(groupKey);
            const listaAlumnos = Array.isArray(students) ? students : [];
            const studentIds = listaAlumnos.map(s => s.id);
            const periodView = (['E1', 'E2', 'E3'].includes(state.selectedGradePeriodView)) ? state.selectedGradePeriodView : 'summary';
            state.selectedGradePeriodView = periodView;
            const periodoKey = (p) => `E${String(p || '').match(/[123]/)?.[0] || '1'}`;
            const recoveryByPeriod = { E1: 'R1', E2: 'R2', E3: 'R3' };

            const actividadesOrdenadas = activities.slice().sort((a, b) => {
                const ordenPeriodo = { E1: 1, R1: 2, E2: 3, R2: 4, E3: 5, R3: 6, RF: 7 };
                const pa = ordenPeriodo[a.periodId] || 99;
                const pb = ordenPeriodo[b.periodId] || 99;
                if (pa !== pb) return pa - pb;
                const da = a.date || '';
                const db = b.date || '';
                if (da !== db) return da.localeCompare(db);
                return (a.title || '').localeCompare(b.title || '', 'es');
            });

            const groupInfo = getAllTeachingGroups().find(g => g.key === groupKey);
            const groupSubjects = groupInfo ? groupInfo.subjects : [];
            const activeSubjFilter = (groupSubjects.length > 1 && groupSubjects.includes(state.selectedGradeSubjectFilter))
                ? state.selectedGradeSubjectFilter
                : 'all';

            const actividadesFiltradas = activeSubjFilter === 'all'
                ? actividadesOrdenadas
                : actividadesOrdenadas.filter(a => !a.subject || a.subject === activeSubjFilter);
            const actividadesPorPeriodo = periodView === 'summary'
                ? actividadesFiltradas
                : actividadesFiltradas.filter(a => periodoKey(a.periodId) === periodView);

            const filtroAsignaturasHtml = groupSubjects.length > 1 ? `
                <div class="flex flex-wrap items-center gap-1.5 mb-2">
                    <button type="button" onclick="state.selectedGradeSubjectFilter='all'; renderGroupsView();" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${activeSubjFilter === 'all' ? 'bg-[#0F172A] dark:bg-[#23272F] text-white' : 'bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-400'}">Todas</button>
                    ${groupSubjects.map(subj => `
                        <button type="button" onclick="state.selectedGradeSubjectFilter=${valorJSParaAtributo(subj)}; renderGroupsView();" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${activeSubjFilter === subj ? 'bg-[#2563EB] text-white' : 'bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-400'}">${escapeHTML(subj)}</button>
                    `).join('')}
                </div>
            ` : '';

            const actividadesContenidoHtml = actividadesPorPeriodo.length === 0
                ? `<p class="text-[11px] text-[#475569] dark:text-gray-400">${periodView === 'summary' ? 'No hay actividades para este filtro.' : `No hay actividades en ${periodView}.`}</p>`
                : `
                    <div class="space-y-1.5">
                        ${actividadesPorPeriodo.map(act => {
                            const puestas = contarNotasPuestasActividad(act.id, studentIds);
                            const total = studentIds.length;
                            const completa = total > 0 && puestas >= total;
                            const badgeClase = completa
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300';
                            const tipoClase = act.kind === 'exam' ? 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]' : 'bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300';
                            return `
                                <div class="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl px-2.5 py-2 flex items-center gap-2">
                                    <button type="button" onclick="openGradeEntryModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(act.id)})" class="flex-1 min-w-0 text-left focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg">
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${tipoClase}">${act.kind === 'exam' ? 'Examen' : 'Tarea'}</span>
                                            <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-300">${escapeHTML(getPeriodLabel(act.periodId))}</span>
                                            ${act.date ? `<span class="text-[10px] text-[#475569] dark:text-gray-400">${escapeHTML(formatViewingDate(act.date))}</span>` : ''}
                                            <span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${badgeClase}">${puestas}/${total} notas</span>
                                        </div>
                                        <p class="text-xs font-semibold text-[#0F172A] dark:text-white mt-1 truncate">${escapeHTML(act.title || 'Actividad')}</p>
                                    </button>
                                    <div class="flex items-center gap-1 shrink-0">
                                        <button type="button" onclick="openGradeEntryModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(act.id)})" class="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60">Poner notas</button>
                                        <button type="button" onclick="openGroupGradeActivityModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(act.id)})" aria-label="Editar actividad: ${escapeHTML(act.title || 'Actividad')}" title="Editar actividad" class="text-slate-400 hover:text-[#2563EB] dark:hover:text-[#60A5FA] p-1.5 shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500/30 rounded">
                                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                                        </button>
                                        <button type="button" onclick="deleteGradeActivity(${valorJSParaAtributo(act.id)})" aria-label="Eliminar actividad: ${escapeHTML(act.title || 'Actividad')}" title="Eliminar actividad" class="text-slate-400 hover:text-red-500 p-1.5 shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500/30 rounded">
                                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;

            const listaActividadesHtml = actividadesOrdenadas.length === 0
                ? `
                    <div class="bg-violet-50/60 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/50 rounded-xl p-4 space-y-3">
                        <div>
                            <p class="text-xs font-semibold text-violet-800 dark:text-violet-300">No hay actividades de evaluación en este grupo.</p>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-1">Crea la primera actividad y luego podrás poner las notas de todo el alumnado desde aquí.</p>
                        </div>
                        <button type="button" onclick="openGroupGradeActivityModal(${valorJSParaAtributo(groupKey)})" class="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white inline-flex items-center gap-1.5">
                            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                            <span>Nueva actividad</span>
                        </button>
                    </div>
                `
                : `
                    <details class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3" ${actividadesOrdenadas.length === 0 ? 'open' : ''}>
                        <summary class="cursor-pointer list-none flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200 block">Actividades del grupo${periodView !== 'summary' ? ` · ${periodView}` : ''}</span>
                                <p class="text-[10px] text-[#475569] dark:text-gray-400">Pulsa una actividad para poner o revisar las notas de todo el alumnado.</p>
                            </div>
                            <span class="text-[10px] text-[#475569] dark:text-gray-400">${actividadesPorPeriodo.length} actividades</span>
                        </summary>
                        <div class="mt-2 space-y-2">
                            ${actividadesContenidoHtml}
                        </div>
                    </details>
                `;

            const filas = listaAlumnos.map((stu, index) => {
                const resultado = calcularResultadosAlumno(groupKey, stu.id) || {};
                const fmt = (valor) => formatGradeValue(valor, config);
                return { stu, index, r: resultado, fmt, estado: formatEstadoCalificaciones(resultado.estadoGeneral) };
            });
            const notaClase = (valor) => (esNumeroSeguro(valor) && valor < 5 ? 'text-rose-600 dark:text-rose-400' : '');
            const filasTabla = filas.map(({ stu, index, r, fmt, estado }) => `
                <tr class="border-t border-[#E2E8F0] dark:border-[#1E222A]">
                    <th scope="row" class="px-2 py-2 text-xs text-[#0F172A] dark:text-white whitespace-nowrap sticky left-0 bg-white dark:bg-[#111317] font-medium text-left">
                        <button type="button" onclick="openStudentProfileModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(stu.id)}, 'grades')" class="hover:text-[#2563EB] dark:hover:text-[#60A5FA] text-left focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded">${index + 1}. ${escapeHTML(stu.name || 'Alumno')}</button>
                    </th>
                    <td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(r.E1?.definitiva)}">${fmt(r.E1?.definitiva)}</td>
                    <td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(r.E2?.definitiva)}">${fmt(r.E2?.definitiva)}</td>
                    <td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(r.E3?.definitiva)}">${fmt(r.E3?.definitiva)}</td>
                    <td class="px-2 py-2 text-xs text-center tabular-nums font-semibold ${notaClase(r.FCalculada)}">${fmt(r.FCalculada)}</td>
                    <td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(r.RF?.valor)}">${fmt(r.RF?.valor)}</td>
                    <td class="px-2 py-2 text-xs text-center tabular-nums font-bold ${notaClase(r.FDefinitiva) || 'text-[#2563EB] dark:text-[#60A5FA]'}">${fmt(r.FDefinitiva)}</td>
                    <td class="px-2 py-2 text-center">${estado}</td>
                </tr>
            `).join('');
            const celulaMovil = (etiqueta, valor, extraClases = '', clickable = '') => `
                <div class="rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] px-2 py-1.5">
                    ${clickable ? `<button type="button" onclick="${clickable}" class="w-full text-left"><div class="text-[9px] font-semibold text-[#2563EB] dark:text-[#60A5FA] underline decoration-dotted">${etiqueta}</div>` : `<div class="text-[9px] font-semibold text-[#475569] dark:text-gray-400">${etiqueta}</div>`}
                    <div class="text-xs font-semibold text-[#0F172A] dark:text-white tabular-nums ${extraClases}">${valor}</div>
                    ${clickable ? `</button>` : ''}
                </div>
            `;
            const tarjetasMovil = filas.map(({ stu, index, r, fmt, estado }) => `
                <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5">
                    <div class="flex items-start justify-between gap-2">
                        <button type="button" onclick="openStudentProfileModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(stu.id)}, 'grades')" class="min-w-0 text-left text-xs font-semibold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded">
                            <span class="text-[10px] font-mono text-slate-400 dark:text-gray-500">${index + 1}.</span> ${escapeHTML(stu.name || 'Alumno')}
                        </button>
                        ${estado}
                    </div>
                    <div class="grid grid-cols-3 gap-1.5 mt-2">
                        ${celulaMovil('E1 def.', fmt(r.E1?.definitiva), notaClase(r.E1?.definitiva), `state.selectedGradePeriodView='E1'; renderGroupsView();`)}
                        ${celulaMovil('E2 def.', fmt(r.E2?.definitiva), notaClase(r.E2?.definitiva), `state.selectedGradePeriodView='E2'; renderGroupsView();`)}
                        ${celulaMovil('E3 def.', fmt(r.E3?.definitiva), notaClase(r.E3?.definitiva), `state.selectedGradePeriodView='E3'; renderGroupsView();`)}
                        ${celulaMovil('F calc.', fmt(r.FCalculada), `font-semibold ${notaClase(r.FCalculada)}`)}
                        ${celulaMovil('RF', fmt(r.RF?.valor), notaClase(r.RF?.valor))}
                    </div>
                    <div class="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/50 px-2 py-1.5">
                        <span class="text-[10px] font-semibold text-[#1E40AF] dark:text-blue-200">F definitiva</span>
                        <span class="text-sm font-bold ${notaClase(r.FDefinitiva) || 'text-[#2563EB] dark:text-[#60A5FA]'} tabular-nums">${fmt(r.FDefinitiva)}</span>
                    </div>
                </div>
            `).join('');

            const cabeceraPeriodoBtn = (label, periodo) => `
                <th scope="col" class="px-2 py-2 text-[10px] font-bold text-center">
                    <button type="button" onclick="state.selectedGradePeriodView='${periodo}'; renderGroupsView();" class="text-[#2563EB] dark:text-[#60A5FA] hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded">${label}</button>
                </th>`;

            const resumenHtml = `
                <div>
                    <div class="flex items-center justify-between gap-2 mb-2">
                        <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200">Resumen del alumnado</span>
                        <span class="text-[10px] text-[#475569] dark:text-gray-400">Pulsa E1/E2/E3 para ver el desglose.</span>
                    </div>
                    <div class="hidden md:block overflow-x-auto border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl">
                        <table class="w-full min-w-[620px] text-left">
                            <caption class="sr-only">Calificaciones del grupo ${escapeHTML(state.rosters[groupKey]?.label || groupKey)}</caption>
                            <thead class="bg-[#F8FAFC] dark:bg-[#090A0C]">
                                <tr>
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 sticky left-0 bg-[#F8FAFC] dark:bg-[#090A0C]">Alumno/a</th>
                                    ${cabeceraPeriodoBtn('E1 def.', 'E1')}
                                    ${cabeceraPeriodoBtn('E2 def.', 'E2')}
                                    ${cabeceraPeriodoBtn('E3 def.', 'E3')}
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">F calc.</th>
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">RF</th>
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">F def.</th>
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">Estado</th>
                                </tr>
                            </thead>
                            <tbody>${filasTabla || '<tr><td colspan="8" class="px-3 py-4 text-xs text-center text-[#475569] dark:text-gray-400">No hay alumnado.</td></tr>'}</tbody>
                        </table>
                    </div>
                    <div class="md:hidden space-y-1.5">
                        ${tarjetasMovil || '<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-4">No hay alumnado.</p>'}
                    </div>
                </div>
            `;

            const periodo = periodView !== 'summary' ? periodView : null;
            const actividadesPeriodo = periodo ? actividadesOrdenadas.filter(a => periodoKey(a.periodId) === periodo && (activeSubjFilter === 'all' || !a.subject || a.subject === activeSubjFilter)) : [];
            const recuperacionId = periodo ? recoveryByPeriod[periodo] : null;
            const actividadRec = recuperacionId ? actividadesOrdenadas.find(a => a.periodId === recuperacionId && (activeSubjFilter === 'all' || !a.subject || a.subject === activeSubjFilter)) : null;
            const fmtNotaActividad = (entrada, act) => {
                if (!entrada) return '—';
                if (act && act.kind === 'task' && (act.taskMode || config.taskMode) === 'binary') {
                    if (entrada.state === 'done') return 'Hecha';
                    if (entrada.state === 'notDone') return 'No hecha';
                    return '—';
                }
                return formatGradeValue(entrada.value, config);
            };
            const detalleHtml = periodo ? `
                <div>
                    <div class="flex items-center justify-between gap-2 mb-2">
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="state.selectedGradePeriodView='summary'; renderGroupsView();" class="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline">← Volver al resumen</button>
                            <span class="text-xs font-semibold text-[#0F172A] dark:text-gray-200">Desglose ${periodo}</span>
                        </div>
                        <span class="text-[10px] text-[#475569] dark:text-gray-400">${actividadesPeriodo.length} act. + ${recuperacionId} + def.</span>
                    </div>
                    <div class="hidden md:block overflow-x-auto border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl">
                        <table class="w-full min-w-[520px] text-left">
                            <caption class="sr-only">Desglose ${periodo} del grupo ${escapeHTML(state.rosters[groupKey]?.label || groupKey)}</caption>
                            <thead class="bg-[#F8FAFC] dark:bg-[#090A0C]">
                                <tr>
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 sticky left-0 bg-[#F8FAFC] dark:bg-[#090A0C]">Alumno/a</th>
                                    ${actividadesPeriodo.map(act => `
                                        <th scope="col" class="px-2 py-2 text-[10px] font-bold text-center">
                                            <button type="button" onclick="openGradeEntryModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(act.id)})" class="text-[#2563EB] dark:text-[#60A5FA] hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded" title="Poner notas: ${escapeHTML(act.title || 'Actividad')}">${escapeHTML((act.title || 'Act.').slice(0, 18))}</button>
                                        </th>`).join('')}
                                    ${actividadRec ? `<th scope="col" class="px-2 py-2 text-[10px] font-bold text-center"><button type="button" onclick="openGradeEntryModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(actividadRec.id)})" class="text-[#2563EB] dark:text-[#60A5FA] hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded">${recuperacionId}</button></th>` : `<th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">${recuperacionId}</th>`}
                                    <th scope="col" class="px-2 py-2 text-[10px] font-bold text-[#475569] dark:text-gray-400 text-center">${periodo} def.</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${filas.map(({ stu, index, r, fmt }) => `
                                    <tr class="border-t border-[#E2E8F0] dark:border-[#1E222A]">
                                        <th scope="row" class="px-2 py-2 text-xs text-[#0F172A] dark:text-white whitespace-nowrap sticky left-0 bg-white dark:bg-[#111317] font-medium text-left">
                                            <button type="button" onclick="openStudentProfileModal(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(stu.id)}, 'grades')" class="hover:text-[#2563EB] dark:hover:text-[#60A5FA] text-left focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded">${index + 1}. ${escapeHTML(stu.name || 'Alumno')}</button>
                                        </th>
                                        ${actividadesPeriodo.map(act => {
                                            const entrada = getStudentGradeValue(stu.id, act.id);
                                            const num = entrada && esNumeroSeguro(Number(entrada.value)) ? Number(entrada.value) : null;
                                            return `<td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(num)}">${escapeHTML(fmtNotaActividad(entrada, act))}</td>`;
                                        }).join('')}
                                        ${(() => { const v = r[periodo]?.recuperacion; return `<td class="px-2 py-2 text-xs text-center tabular-nums ${notaClase(v)}">${fmt(v)}</td>`; })()}
                                        ${(() => { const v = r[periodo]?.definitiva; return `<td class="px-2 py-2 text-xs text-center tabular-nums font-semibold ${notaClase(v)}">${fmt(v)}</td>`; })()}
                                    </tr>`).join('') || `<tr><td colspan="${actividadesPeriodo.length + 3}" class="px-3 py-4 text-xs text-center text-[#475569] dark:text-gray-400">No hay alumnado.</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                    <div class="md:hidden space-y-1.5">
                        ${filas.map(({ stu, index, r, fmt }) => `
                            <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-2.5">
                                <div class="text-xs font-semibold text-[#0F172A] dark:text-white mb-1.5"><span class="text-[10px] font-mono text-slate-400 dark:text-gray-500">${index + 1}.</span> ${escapeHTML(stu.name || 'Alumno')}</div>
                                <div class="grid grid-cols-2 gap-1.5">
                                    ${actividadesPeriodo.map(act => {
                                        const entrada = getStudentGradeValue(stu.id, act.id);
                                        const num = entrada && esNumeroSeguro(Number(entrada.value)) ? Number(entrada.value) : null;
                                        return celulaMovil((act.title || 'Act.').slice(0, 14), escapeHTML(fmtNotaActividad(entrada, act)), notaClase(num));
                                    }).join('')}
                                    ${celulaMovil(recuperacionId, fmt(r[periodo]?.recuperacion), notaClase(r[periodo]?.recuperacion))}
                                    ${celulaMovil(`${periodo} def.`, fmt(r[periodo]?.definitiva), `font-semibold ${notaClase(r[periodo]?.definitiva)}`)}
                                </div>
                            </div>`).join('') || '<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-4">No hay alumnado.</p>'}
                    </div>
                </div>
            ` : '';

            return `
                <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl overflow-hidden">
                    <div class="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E222A] flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h4 class="text-sm font-bold text-[#0F172A] dark:text-white">Calificaciones del grupo</h4>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400">Exámenes ${Math.round(config.weights.exams * 100)}% · Tareas ${Math.round(config.weights.tasks * 100)}% · Margen ${config.taskForgiveness.E1}/${config.taskForgiveness.E2}/${config.taskForgiveness.E3}</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-[10px] text-[#475569] dark:text-gray-400 mr-1">${activities.length} actividades</span>
                            <button type="button" onclick="openGradeConfigModal(${valorJSParaAtributo(groupKey)})" title="Criterios" aria-label="Criterios" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-lg bg-slate-100 dark:bg-[#1A1D24] hover:bg-slate-200 dark:hover:bg-[#20242E] border border-[#E2E8F0] dark:border-[#262B36] text-[11px] font-semibold text-[#0F172A] dark:text-white flex items-center gap-1">
                                <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
                                <span class="hidden sm:inline">Criterios</span>
                            </button>
                            <button type="button" onclick="openGroupGradeActivityModal(${valorJSParaAtributo(groupKey)})" title="Nueva actividad" aria-label="Nueva actividad" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-lg bg-[#2563EB] hover:bg-blue-700 text-[11px] font-semibold text-white flex items-center gap-1">
                                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                                <span class="hidden sm:inline">Nueva actividad</span>
                            </button>
                            <button type="button" onclick="exportGroupGradesCSV()" title="Exportar notas (CSV)" aria-label="Exportar notas (CSV)" class="min-w-8 p-2 sm:px-2.5 sm:py-1.5 justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-[11px] font-semibold inline-flex items-center gap-1">
                                <i data-lucide="download" class="w-3.5 h-3.5"></i>
                                <span class="hidden sm:inline">Exportar notas (CSV)</span>
                            </button>
                        </div>
                    </div>
                    <div class="p-3 sm:p-4 space-y-3">
                        ${filtroAsignaturasHtml}
                        ${resumenHtml}
                        ${detalleHtml}
                        ${listaActividadesHtml}
                    </div>
                </div>
            `;
        }
        function actualizarControlesNuevaActividad() {
            const periodo = document.getElementById('new-grade-period');
            const tipo = document.getElementById('new-grade-kind');
            const modalidad = document.getElementById('new-grade-task-mode');
            const ayuda = document.getElementById('new-grade-mode-help');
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
        function actualizarEstadoGuardadoNotasGrupo() {
            const dirty = Array.from(document.querySelectorAll('#grade-entry-body [data-grade-entry-control]'))
                .filter(el => String(el.value) !== (el.dataset.original || ''));
            const chip = document.getElementById('grade-entry-dirty');
            const count = document.getElementById('grade-entry-count');
            if (chip) chip.classList.toggle('hidden', dirty.length === 0);
            if (count) count.textContent = dirty.length > 0 ? `${dirty.length} cambio${dirty.length === 1 ? '' : 's'} pendiente${dirty.length === 1 ? '' : 's'}` : 'Sin cambios pendientes';
        }
        function renderGradeEntryModal() {
            if (!state.activeGradeEntry) return;
            const { groupKey, activityId } = state.activeGradeEntry;
            const actividad = (state.gradeActivities || []).find(a => a.id === activityId && a.groupKey === groupKey);
            const roster = state.rosters[groupKey];
            if (!actividad || !roster) {
                state.activeGradeEntry = null;
                closeModal('modal-grade-entry');
                return;
            }
            const config = getGradeConfigForGroup(groupKey);
            const estudiantes = getSortedStudentsCopy(roster.students || []);
            const esBinaria = actividad.kind === 'task' && (actividad.taskMode || config.taskMode) === 'binary';
            const subtitle = document.getElementById('grade-entry-subtitle');
            if (subtitle) subtitle.textContent = `${actividad.title || 'Actividad'} · ${roster.label || groupKey}`;
            const meta = document.getElementById('grade-entry-meta');
            if (meta) {
                const tipoClase = actividad.kind === 'exam' ? 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]' : 'bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300';
                meta.innerHTML = `
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${tipoClase}">${actividad.kind === 'exam' ? 'Examen' : 'Tarea'}</span>
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-[#1A1D24] text-[#475569] dark:text-gray-300">${escapeHTML(getPeriodLabel(actividad.periodId))}</span>
                        ${actividad.date ? `<span class="text-[10px] text-[#475569] dark:text-gray-400">${escapeHTML(formatViewingDate(actividad.date))}</span>` : ''}
                        <span class="text-[10px] text-[#475569] dark:text-gray-400">${estudiantes.length} alumnos</span>
                    </div>
                `;
            }
            const body = document.getElementById('grade-entry-body');
            if (!body) return;
            if (estudiantes.length === 0) {
                body.innerHTML = `<p class="text-xs text-center text-[#475569] dark:text-gray-400 py-6">No hay alumnado en este grupo.</p>`;
                actualizarEstadoGuardadoNotasGrupo();
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return;
            }

            body.innerHTML = estudiantes.map((stu, index) => {
                const entrada = getStudentGradeValue(stu.id, activityId) || {};
                const valor = entrada.value ?? '';
                const estado = entrada.state || 'pending';
                const control = esBinaria
                    ? `
                        <select data-grade-entry-control="1" data-student-id="${escapeHTML(String(stu.id))}" data-original="${escapeHTML(estado)}" aria-label="Calificación de ${escapeHTML(stu.name || 'Alumno')}" onchange="marcarNotaGrupoSinGuardar(this)" class="w-full sm:w-44 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-2 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                            <option value="pending" ${estado === 'pending' ? 'selected' : ''}>Pendiente</option>
                            <option value="done" ${estado === 'done' ? 'selected' : ''}>Hecha</option>
                            <option value="notDone" ${estado === 'notDone' ? 'selected' : ''}>No hecha</option>
                        </select>
                    `
                    : `
                        <input type="number" min="${config.scale.min}" max="${config.scale.max}" step="0.01" inputmode="decimal" data-grade-entry-control="1" data-student-id="${escapeHTML(String(stu.id))}" data-original="${escapeHTML(String(valor))}" value="${escapeHTML(String(valor))}" aria-label="Nota de ${escapeHTML(stu.name || 'Alumno')}" placeholder="—" oninput="marcarNotaGrupoSinGuardar(this)" class="w-full sm:w-32 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-2 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20">
                    `;
                return `
                    <div data-grade-entry-student="${escapeHTML(String(stu.id))}" class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="text-[11px] font-mono text-slate-400 dark:text-gray-500 w-5 shrink-0 text-right">${index + 1}.</span>
                                <span class="text-xs font-semibold text-[#0F172A] dark:text-white truncate">${escapeHTML(stu.name || 'Alumno sin nombre')}</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-2 pl-7 sm:pl-0">
                            ${control}
                            <span data-grade-entry-dirty class="hidden px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 whitespace-nowrap">Sin guardar</span>
                        </div>
                    </div>
                `;
            }).join('');

            actualizarEstadoGuardadoNotasGrupo();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        function saveAllGradeEntries() {
            if (!state.activeGradeEntry) return;
            const { groupKey, activityId } = state.activeGradeEntry;
            const actividad = (state.gradeActivities || []).find(a => a.id === activityId && a.groupKey === groupKey);
            if (!actividad) {
                showToast('No se encontró la actividad');
                return;
            }
            const config = getGradeConfigForGroup(groupKey);
            const esBinaria = actividad.kind === 'task' && (actividad.taskMode || config.taskMode) === 'binary';
            const controles = Array.from(document.querySelectorAll('#grade-entry-body [data-grade-entry-control]'));
            const cambios = controles.filter(el => String(el.value) !== (el.dataset.original || ''));
            if (cambios.length === 0) {
                showToast('No hay cambios que guardar');
                return;
            }

            // Validar primero para no mutar el estado si hay algún valor inválido.
            const parsed = [];
            for (const control of cambios) {
                const studentId = control.dataset.studentId;
                if (!studentId) continue;
                if (esBinaria) {
                    parsed.push({ studentId, kind: 'binary', state: control.value || 'pending' });
                } else {
                    const raw = String(control.value ?? '').trim();
                    if (raw === '') {
                        parsed.push({ studentId, kind: 'numeric', empty: true });
                    } else {
                        const numero = Number(raw.replace(',', '.'));
                        if (!Number.isFinite(numero) || numero < config.scale.min || numero > config.scale.max) {
                            showToast(`La nota debe estar entre ${config.scale.min} y ${config.scale.max} (${raw})`);
                            control.focus();
                            return;
                        }
                        parsed.push({ studentId, kind: 'numeric', value: numero });
                    }
                }
            }

            parsed.forEach(item => {
                if (item.kind === 'binary') {
                    setStudentGradeValue(item.studentId, activityId, { state: item.state, value: null });
                } else if (item.empty) {
                    setStudentGradeValue(item.studentId, activityId, { value: null, state: undefined });
                } else {
                    setStudentGradeValue(item.studentId, activityId, { value: item.value, state: undefined });
                }
            });

            saveToStorage();
            renderGradeEntryModal();
            renderGroupsView();
            if (state.activeStudentProfile) renderStudentProfileModal();
            const guardados = parsed.length;
            showToast(guardados === 1 ? '1 calificación guardada' : `${guardados} calificaciones guardadas`);
        }
        function deleteGradeActivity(activityId) {
            const actividad = (state.gradeActivities || []).find(a => a.id === activityId);
            const titulo = actividad && actividad.title ? actividad.title : 'esta actividad';
            if (!confirm(`¿Eliminar «${titulo}»? Se borrarán también sus calificaciones.`)) return;
            state.gradeActivities = (state.gradeActivities || []).filter(a => a.id !== activityId);
            Object.keys(state.gradeValues || {}).forEach(studentId => {
                if (state.gradeValues[studentId] && Object.prototype.hasOwnProperty.call(state.gradeValues[studentId], activityId)) {
                    delete state.gradeValues[studentId][activityId];
                    if (Object.keys(state.gradeValues[studentId]).length === 0) delete state.gradeValues[studentId];
                }
            });
            saveToStorage();
            if (state.activeGradeEntry && state.activeGradeEntry.activityId === activityId) {
                state.activeGradeEntry = null;
                closeModal('modal-grade-entry');
            }
            if (state.editingGradeActivityId === activityId) {
                state.editingGradeActivityId = null;
                closeModal('modal-grade-activity');
            }
            renderStudentProfileModal();
            renderGroupsView();
            showToast('Actividad eliminada');
        }
