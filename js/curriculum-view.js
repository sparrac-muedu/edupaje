        function getCurriculumSubView() {
            const view = state.settings && state.settings.curriculumSubView;
            return CURRICULUM_SUB_VIEWS.includes(view) ? view : 'competences';
        }
        function getCurriculumGroupOptions() {
            return getAllTeachingGroups().map(g => ({ key: g.key, label: g.label }));
        }
        function ensureCurriculumSelection() {
            const groups = getCurriculumGroupOptions();
            const validKeys = new Set(groups.map(g => g.key));
            if (!state.settings.curriculumSelectedGroupKey || !validKeys.has(state.settings.curriculumSelectedGroupKey)) {
                state.settings.curriculumSelectedGroupKey = groups[0]?.key || '';
            }
            const groupKey = state.settings.curriculumSelectedGroupKey;
            if (groupKey && state.curriculumAssignments[groupKey] && !state.curriculumLibrary[state.curriculumAssignments[groupKey]]) {
                delete state.curriculumAssignments[groupKey];
            }
        }
        function getSelectedCurriculumGroupKey() {
            ensureCurriculumSelection();
            return state.settings.curriculumSelectedGroupKey || '';
        }
        function getCurriculumForGroup(groupKey) {
            const key = String(groupKey || '').toLowerCase();
            const curriculumId = key ? state.curriculumAssignments[key] : '';
            return curriculumId ? (state.curriculumLibrary[curriculumId] || null) : null;
        }
        function getCurriculumProgressFor(groupKey, curriculumId) {
            const gk = String(groupKey || '').toLowerCase();
            const cid = String(curriculumId || '');
            const byGroup = (state.curriculumProgress && state.curriculumProgress[gk]) || {};
            const prog = byGroup[cid] || {};
            return (typeof CurriculumUtils !== 'undefined')
                ? CurriculumUtils.normalizarProgresoCurriculo(prog)
                : { criteria: prog.criteria || {}, knowledge: prog.knowledge || {} };
        }
        function setCurriculumGroup(groupKey) {
            state.settings.curriculumSelectedGroupKey = String(groupKey || '').toLowerCase();
            saveToStorage();
            renderCurriculumView();
        }
        function setCurriculumSubView(view) {
            state.settings.curriculumSubView = CURRICULUM_SUB_VIEWS.includes(view) ? view : 'competences';
            renderCurriculumView();
        }
        function setCurriculumFilter(value) {
            state.curriculumFilter = String(value || '');
            renderCurriculumView();
        }
        function assignCurriculumToSelectedGroup(curriculumId) {
            const groupKey = getSelectedCurriculumGroupKey();
            if (!groupKey) { showToast('Selecciona primero un grupo'); return; }
            const id = String(curriculumId || '');
            if (!id) {
                delete state.curriculumAssignments[groupKey];
                saveToStorage();
                renderCurriculumView();
                return;
            }
            if (!state.curriculumLibrary[id]) { showToast('El currículo seleccionado no existe'); return; }
            state.curriculumAssignments[groupKey] = id;
            saveToStorage();
            renderCurriculumView();
            showToast('Currículo asignado al grupo');
        }
        function removeCurriculumAssignmentForSelectedGroup() {
            const groupKey = getSelectedCurriculumGroupKey();
            if (!groupKey) return;
            if (!state.curriculumAssignments[groupKey]) { showToast('Este grupo no tiene currículo asignado'); return; }
            delete state.curriculumAssignments[groupKey];
            saveToStorage();
            renderCurriculumView();
            showToast('Asignación de currículo quitada');
        }
        async function leerJsonDesdeInputFile(file) {
            const text = await file.text();
            try { return JSON.parse(text); }
            catch (e) { throw new Error('El archivo no es un JSON válido'); }
        }
        async function handleCurriculumFileUpload(event) {
            const file = event.target.files && event.target.files[0];
            event.target.value = '';
            if (!file) return;
            try {
                const obj = await leerJsonDesdeInputFile(file);
                const result = CurriculumUtils.importarCurriculoMateria(obj, { fileName: file.name, importedAt: new Date().toISOString() });
                if (!result.ok) { showToast(result.error || 'No se pudo importar el currículo'); return; }
                const curriculum = result.curriculum;
                if (state.curriculumLibrary[curriculum.id]) {
                    const ok = confirm(`Ya existe un currículo importado con el mismo identificador (${curriculum.label}). ¿Quieres reemplazarlo? Se conservará el seguimiento existente.`);
                    if (!ok) return;
                }
                const framework = Object.values(state.curriculumFrameworks || {}).find(f => f && f.meta && f.meta.etapa && curriculum.meta && f.meta.etapa === curriculum.meta.etapa);
                state.curriculumLibrary[curriculum.id] = framework ? CurriculumUtils.fusionarMarcoEstatal(curriculum, framework) : curriculum;
                const groupKey = getSelectedCurriculumGroupKey();
                if (groupKey && !state.curriculumAssignments[groupKey]) state.curriculumAssignments[groupKey] = curriculum.id;
                saveToStorage();
                renderCurriculumView();
                showToast(`Currículo importado: ${curriculum.label}`);
            } catch (err) {
                console.error(err);
                showToast(err.message || 'Error al importar el currículo');
            }
        }
        async function handleCurriculumFrameworkUpload(event) {
            const file = event.target.files && event.target.files[0];
            event.target.value = '';
            if (!file) return;
            try {
                const obj = await leerJsonDesdeInputFile(file);
                const result = CurriculumUtils.importarMarcoEstatal(obj, { fileName: file.name, importedAt: new Date().toISOString() });
                if (!result.ok) { showToast(result.error || 'No se pudo importar el marco estatal'); return; }
                const framework = result.framework;
                if (!esObjetoPlano(state.curriculumFrameworks)) state.curriculumFrameworks = {};
                state.curriculumFrameworks[framework.id] = framework;
                Object.keys(state.curriculumLibrary || {}).forEach(id => {
                    const curr = state.curriculumLibrary[id];
                    if (curr && curr.meta && curr.meta.etapa === framework.meta.etapa) {
                        state.curriculumLibrary[id] = CurriculumUtils.fusionarMarcoEstatal(curr, framework);
                    }
                });
                saveToStorage();
                renderCurriculumView();
                showToast(`Marco estatal importado: ${framework.label}`);
            } catch (err) {
                console.error(err);
                showToast(err.message || 'Error al importar el marco estatal');
            }
        }
        function setCurriculumProgressStatus(groupKey, curriculumId, kind, itemId, status) {
            const gk = String(groupKey || '').toLowerCase();
            const cid = String(curriculumId || '');
            if (!gk || !cid || !state.curriculumLibrary[cid]) return;
            const validKind = kind === 'criteria' ? 'criteria' : kind === 'knowledge' ? 'knowledge' : '';
            if (!validKind) return;
            if (!state.curriculumProgress[gk]) state.curriculumProgress[gk] = {};
            if (!state.curriculumProgress[gk][cid]) state.curriculumProgress[gk][cid] = { criteria: {}, knowledge: {} };
            if (!state.curriculumProgress[gk][cid][validKind]) state.curriculumProgress[gk][cid][validKind] = {};
            const prev = state.curriculumProgress[gk][cid][validKind][itemId] || {};
            state.curriculumProgress[gk][cid][validKind][itemId] = {
                ...prev,
                status: CurriculumUtils.normalizarEstadoSeguimiento(status),
                updatedAt: new Date().toISOString()
            };
            saveToStorage();
            renderCurriculumView();
        }
        function setCurriculumProgressNote(groupKey, curriculumId, kind, itemId, note) {
            const gk = String(groupKey || '').toLowerCase();
            const cid = String(curriculumId || '');
            const validKind = kind === 'criteria' ? 'criteria' : kind === 'knowledge' ? 'knowledge' : '';
            if (!gk || !cid || !validKind || !state.curriculumLibrary[cid]) return;
            if (!state.curriculumProgress[gk]) state.curriculumProgress[gk] = {};
            if (!state.curriculumProgress[gk][cid]) state.curriculumProgress[gk][cid] = { criteria: {}, knowledge: {} };
            if (!state.curriculumProgress[gk][cid][validKind]) state.curriculumProgress[gk][cid][validKind] = {};
            const prev = state.curriculumProgress[gk][cid][validKind][itemId] || {};
            state.curriculumProgress[gk][cid][validKind][itemId] = {
                ...prev,
                status: CurriculumUtils.normalizarEstadoSeguimiento(prev.status),
                note: String(note || '').trim().slice(0, 500),
                updatedAt: new Date().toISOString()
            };
            saveToStorage();
            // No se vuelve a renderizar la vista para no perder el foco en el campo de nota.
        }
        function curriculumStatusClass(status) {
            if (status === 'done') return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60';
            if (status === 'in_progress') return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60';
            return 'bg-slate-50 dark:bg-[#16191D] text-[#475569] dark:text-gray-400 border-[#E2E8F0] dark:border-[#1E222A]';
        }
        function renderCurriculumView() {
            const container = document.getElementById('curriculum-container');
            if (!container) return;
            ensureCurriculumSelection();
            const groups = getCurriculumGroupOptions();
            const groupKey = getSelectedCurriculumGroupKey();
            const group = groups.find(g => g.key === groupKey) || null;
            const curriculum = getCurriculumForGroup(groupKey);
            const progress = curriculum ? getCurriculumProgressFor(groupKey, curriculum.id) : { criteria: {}, knowledge: {} };
            const subView = getCurriculumSubView();
            const filter = String(state.curriculumFilter || '').trim().toLowerCase();

            // Selects
            const groupSelect = document.getElementById('curriculum-group-select');
            if (groupSelect) {
                groupSelect.innerHTML = groups.length
                    ? groups.map(g => `<option value="${escapeHTML(g.key)}" ${g.key === groupKey ? 'selected' : ''}>${escapeHTML(g.label)}</option>`).join('')
                    : '<option value="">No hay grupos</option>';
            }
            const assignSelect = document.getElementById('curriculum-assigned-select');
            if (assignSelect) {
                const libraryItems = Object.values(state.curriculumLibrary || {}).filter(v => v && v.id && v.type === 'subject').sort((a,b)=> (a.label||'').localeCompare(b.label||'', 'es'));
                const currentId = groupKey ? (state.curriculumAssignments[groupKey] || '') : '';
                assignSelect.innerHTML = `<option value="">Sin currículo asignado</option>` + libraryItems.map(item => `<option value="${escapeHTML(item.id)}" ${item.id === currentId ? 'selected' : ''}>${escapeHTML(item.label || item.id)}</option>`).join('');
            }
            const statusEl = document.getElementById('curriculum-status');
            if (statusEl) {
                if (!groups.length) statusEl.textContent = 'Crea primero un grupo en la pestaña Grupos para asignarle un currículo.';
                else if (!curriculum) statusEl.textContent = 'No hay currículo asignado a este grupo. Importa un JSON de materia/CCAA y asígnalo.';
                else statusEl.textContent = `${curriculum.label}${curriculum.meta?.fuente ? ` · Fuente: ${curriculum.meta.fuente}` : ''}${curriculum.stateFramework?.label ? ` · ${curriculum.stateFramework.label}` : ''}`;
            }

            // Subtab buttons
            ['competences','criteria','knowledge','tracking'].forEach(key => {
                const btn = document.getElementById(`btn-curriculum-sub-${key}`);
                if (!btn) return;
                btn.className = key === subView
                    ? 'py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white transition-all flex items-center justify-center gap-1.5'
                    : 'py-1.5 px-2.5 rounded-lg text-xs font-semibold text-[#475569] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white transition-all flex items-center justify-center gap-1.5';
            });
            const filterWrap = document.getElementById('curriculum-filter-wrap');
            if (filterWrap) filterWrap.classList.toggle('hidden', subView === 'tracking');
            const filterInput = document.getElementById('curriculum-filter-input');
            if (filterInput && filterInput.value !== state.curriculumFilter) filterInput.value = state.curriculumFilter || '';

            const content = document.getElementById('curriculum-content');
            if (!content) return;
            if (!group) {
                content.innerHTML = `<div class="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] text-sm text-[#475569] dark:text-gray-400">No hay grupos disponibles. Crea un grupo en <strong>Grupos</strong> para usar el currículo.</div>`;
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return;
            }
            if (!curriculum) {
                content.innerHTML = `
                    <div class="p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#090A0C] border border-dashed border-[#CBD5E1] dark:border-[#2A2F3A] text-center">
                        <div class="mx-auto w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mb-3"><i data-lucide="book-marked" class="w-5 h-5"></i></div>
                        <p class="text-sm font-semibold text-[#0F172A] dark:text-white">Sin currículo asignado a ${escapeHTML(group.label)}</p>
                        <p class="text-xs text-[#475569] dark:text-gray-400 mt-1 max-w-xl mx-auto">Importa un archivo JSON local de EDUmind/MiClase (currículo de materia/CCAA). Opcionalmente importa también el marco estatal para ver competencias clave y descriptores.</p>
                    </div>`;
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return;
            }

            const match = (text) => !filter || String(text || '').toLowerCase().includes(filter);
            const renderStatusSelect = (kind, itemId, status) => `
                <select onchange="setCurriculumProgressStatus(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(curriculum.id)}, ${valorJSParaAtributo(kind)}, ${valorJSParaAtributo(itemId)}, this.value)" class="text-[11px] px-2 py-1.5 rounded-lg border ${curriculumStatusClass(status)} bg-white dark:bg-[#121418] focus:outline-none">
                    <option value="not_started" ${status==='not_started'?'selected':''}>No iniciado</option>
                    <option value="in_progress" ${status==='in_progress'?'selected':''}>En proceso</option>
                    <option value="done" ${status==='done'?'selected':''}>Trabajado</option>
                </select>`;

            if (subView === 'competences') {
                const ces = (curriculum.specificCompetences || []).filter(ce => match(`${ce.id} ${ce.descripcion}`));
                const keyComps = (curriculum.keyCompetences || []).filter(c => match(`${c.id} ${c.titulo} ${c.descripcion || ''}`));
                content.innerHTML = `
                    <div class="space-y-3">
                        <div>
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">Competencias específicas</h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Competencias específicas de la materia/curso (mapeadas desde los objetivos del JSON importado).</p>
                        </div>
                        ${ces.length ? ces.map(ce => `
                            <div class="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] bg-[#F8FAFC] dark:bg-[#090A0C]">
                                <div class="flex items-start gap-2">
                                    <span class="shrink-0 px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-bold">${escapeHTML(ce.id)}</span>
                                    <p class="text-sm text-[#0F172A] dark:text-gray-200 leading-relaxed">${escapeHTML(ce.descripcion || '')}</p>
                                </div>
                                ${(ce.descriptores_ids || []).length ? `<p class="mt-2 text-[11px] text-[#64748B] dark:text-gray-500">Descriptores: ${escapeHTML((ce.descriptores_ids||[]).join(', '))}</p>` : ''}
                            </div>`).join('') : `<p class="text-xs text-[#475569] dark:text-gray-400">No hay competencias específicas que coincidan con el filtro.</p>`}

                        <details class="rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] bg-white dark:bg-[#121418]">
                            <summary class="cursor-pointer px-3 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-white">Competencias clave y descriptores (referencia)</summary>
                            <div class="px-3 pb-3 space-y-2">
                                ${keyComps.length ? keyComps.map(c => `
                                    <div class="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A]">
                                        <div class="text-xs font-semibold text-[#0F172A] dark:text-gray-200">${escapeHTML(c.titulo || c.id)}</div>
                                        ${c.descripcion ? `<div class="text-[11px] text-[#475569] dark:text-gray-400 mt-1">${escapeHTML(c.descripcion)}</div>` : ''}
                                    </div>`).join('') : `<p class="text-xs text-[#475569] dark:text-gray-400">No hay competencias clave cargadas (puedes importar el marco estatal opcional).</p>`}
                            </div>
                        </details>
                    </div>`;
            } else if (subView === 'criteria') {
                const groupsByCe = (curriculum.specificCompetences || []).map(ce => {
                    const items = (curriculum.evaluationCriteria || []).filter(cr => cr.objetivo_id === ce.id).filter(cr => match(`${ce.id} ${ce.descripcion} ${cr.id} ${cr.descripcion}`));
                    return { ce, items };
                }).filter(g => g.items.length);
                const orphan = (curriculum.evaluationCriteria || []).filter(cr => !(curriculum.specificCompetences||[]).some(ce => ce.id === cr.objetivo_id)).filter(cr => match(`${cr.id} ${cr.descripcion}`));
                content.innerHTML = `
                    <div class="space-y-3">
                        <div>
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">Criterios de evaluación</h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Seguimiento manual por grupo. La vinculación con actividades/diario se añadirá en una fase posterior.</p>
                        </div>
                        ${groupsByCe.length ? groupsByCe.map(({ce, items}) => `
                            <div class="rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] overflow-hidden">
                                <div class="px-3 py-2 bg-slate-50 dark:bg-[#16191D] border-b border-[#E2E8F0] dark:border-[#1E222A]">
                                    <span class="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">${escapeHTML(ce.id)}</span>
                                    <span class="text-xs text-[#475569] dark:text-gray-400 ml-2">${escapeHTML(ce.descripcion || '')}</span>
                                </div>
                                <div class="divide-y divide-[#E2E8F0] dark:divide-[#1E222A]">
                                    ${items.map(cr => {
                                        const st = CurriculumUtils.normalizarEstadoSeguimiento((progress.criteria[cr.id]||{}).status);
                                        const note = (progress.criteria[cr.id]||{}).note || '';
                                        return `
                                        <div class="p-3 bg-white dark:bg-[#111317] space-y-2">
                                            <div class="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3">
                                                <div class="min-w-0 flex-1">
                                                    <div class="flex items-start gap-2">
                                                        <span class="shrink-0 text-[11px] font-bold text-[#0F172A] dark:text-gray-200">${escapeHTML(cr.id)}</span>
                                                        <p class="text-sm text-[#0F172A] dark:text-gray-200 leading-relaxed">${escapeHTML(cr.descripcion || '')}</p>
                                                    </div>
                                                </div>
                                                <div class="shrink-0">${renderStatusSelect('criteria', cr.id, st)}</div>
                                            </div>
                                            <input type="text" value="${escapeHTML(note)}" onchange="setCurriculumProgressNote(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(curriculum.id)}, 'criteria', ${valorJSParaAtributo(cr.id)}, this.value)" placeholder="Nota breve (opcional)" class="w-full bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-[11px] text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                                        </div>`;
                                    }).join('')}
                                </div>
                            </div>`).join('') : ''}
                        ${orphan.length ? `
                            <div class="rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] overflow-hidden">
                                <div class="px-3 py-2 bg-slate-50 dark:bg-[#16191D] border-b border-[#E2E8F0] dark:border-[#1E222A] text-xs font-semibold text-[#475569] dark:text-gray-400">Otros criterios</div>
                                <div class="divide-y divide-[#E2E8F0] dark:divide-[#1E222A]">${orphan.map(cr => {
                                    const st = CurriculumUtils.normalizarEstadoSeguimiento((progress.criteria[cr.id]||{}).status);
                                    const note = (progress.criteria[cr.id]||{}).note || '';
                                    return `<div class="p-3 bg-white dark:bg-[#111317] space-y-2"><div class="flex flex-col sm:flex-row sm:items-start gap-2"><div class="min-w-0 flex-1"><span class="text-[11px] font-bold text-[#0F172A] dark:text-gray-200 mr-2">${escapeHTML(cr.id)}</span><span class="text-sm text-[#0F172A] dark:text-gray-200">${escapeHTML(cr.descripcion||'')}</span></div><div class="shrink-0">${renderStatusSelect('criteria', cr.id, st)}</div></div><input type="text" value="${escapeHTML(note)}" onchange="setCurriculumProgressNote(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(curriculum.id)}, 'criteria', ${valorJSParaAtributo(cr.id)}, this.value)" placeholder="Nota breve (opcional)" class="w-full bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-[11px] text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]"></div>`;
                                }).join('')}</div>
                            </div>` : ''}
                        ${(!groupsByCe.length && !orphan.length) ? `<p class="text-xs text-[#475569] dark:text-gray-400">No hay criterios que coincidan con el filtro.</p>` : ''}
                    </div>`;
            } else if (subView === 'knowledge') {
                const blocks = (curriculum.knowledgeBlocks || []);
                const grouped = blocks.map(b => ({
                    block: b,
                    items: (curriculum.basicKnowledge || []).filter(s => s.bloque_id === b.id).filter(s => match(`${b.id} ${b.titulo} ${s.id} ${s.descripcion}`))
                })).filter(g => g.items.length);
                const orphan = (curriculum.basicKnowledge || []).filter(s => !blocks.some(b => b.id === s.bloque_id)).filter(s => match(`${s.id} ${s.descripcion}`));
                const renderSaber = (s) => {
                    const st = CurriculumUtils.normalizarEstadoSeguimiento((progress.knowledge[s.id]||{}).status);
                    const note = (progress.knowledge[s.id]||{}).note || '';
                    return `
                        <div class="p-3 bg-white dark:bg-[#111317] space-y-2">
                            <div class="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3">
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-start gap-2">
                                        <span class="shrink-0 text-[11px] font-bold text-[#0F172A] dark:text-gray-200">${escapeHTML(s.id)}</span>
                                        <p class="text-sm text-[#0F172A] dark:text-gray-200 leading-relaxed whitespace-pre-line">${escapeHTML(s.descripcion || '')}</p>
                                    </div>
                                </div>
                                <div class="shrink-0">${renderStatusSelect('knowledge', s.id, st)}</div>
                            </div>
                            <input type="text" value="${escapeHTML(note)}" onchange="setCurriculumProgressNote(${valorJSParaAtributo(groupKey)}, ${valorJSParaAtributo(curriculum.id)}, 'knowledge', ${valorJSParaAtributo(s.id)}, this.value)" placeholder="Nota breve (opcional)" class="w-full bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2.5 py-1.5 text-[11px] text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                        </div>`;
                };
                content.innerHTML = `
                    <div class="space-y-3">
                        <div>
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">Saberes básicos</h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Saberes básicos del currículo importado, agrupados por bloque.</p>
                        </div>
                        ${grouped.length ? grouped.map(({block, items}) => `
                            <div class="rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] overflow-hidden">
                                <div class="px-3 py-2 bg-slate-50 dark:bg-[#16191D] border-b border-[#E2E8F0] dark:border-[#1E222A]">
                                    <span class="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">${escapeHTML(block.id)}</span>
                                    <span class="text-xs text-[#475569] dark:text-gray-400 ml-2">${escapeHTML(block.titulo || '')}</span>
                                </div>
                                <div class="divide-y divide-[#E2E8F0] dark:divide-[#1E222A]">${items.map(renderSaber).join('')}</div>
                            </div>`).join('') : ''}
                        ${orphan.length ? `<div class="rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] overflow-hidden"><div class="px-3 py-2 bg-slate-50 dark:bg-[#16191D] border-b border-[#E2E8F0] dark:border-[#1E222A] text-xs font-semibold text-[#475569] dark:text-gray-400">Otros saberes</div><div class="divide-y divide-[#E2E8F0] dark:divide-[#1E222A]">${orphan.map(renderSaber).join('')}</div></div>` : ''}
                        ${(!grouped.length && !orphan.length) ? `<p class="text-xs text-[#475569] dark:text-gray-400">No hay saberes que coincidan con el filtro.</p>` : ''}
                    </div>`;
            } else {
                const summary = CurriculumUtils.resumenSeguimiento(curriculum, progress);
                const card = (title, s) => `
                    <div class="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E222A] bg-[#F8FAFC] dark:bg-[#090A0C]">
                        <div class="text-xs font-semibold text-[#475569] dark:text-gray-400">${title}</div>
                        <div class="mt-2 grid grid-cols-3 gap-2">
                            <div class="rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] p-2 text-center"><div class="text-lg font-bold text-emerald-600 dark:text-emerald-400">${s.done}</div><div class="text-[10px] text-[#64748B] dark:text-gray-500">Trabajado</div></div>
                            <div class="rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] p-2 text-center"><div class="text-lg font-bold text-amber-600 dark:text-amber-400">${s.inProgress}</div><div class="text-[10px] text-[#64748B] dark:text-gray-500">En proceso</div></div>
                            <div class="rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#1E222A] p-2 text-center"><div class="text-lg font-bold text-slate-500 dark:text-gray-400">${s.notStarted}</div><div class="text-[10px] text-[#64748B] dark:text-gray-500">No iniciado</div></div>
                        </div>
                        <div class="mt-2 text-[11px] text-[#64748B] dark:text-gray-500">Total: ${s.total}</div>
                    </div>`;
                content.innerHTML = `
                    <div class="space-y-3">
                        <div>
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white">Seguimiento del grupo</h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Resumen manual para ${escapeHTML(group.label)}. Base preparada para vincular evidencias (actividades/diario) en la fase B.</p>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            ${card('Criterios de evaluación', summary.criteria)}
                            ${card('Saberes básicos', summary.knowledge)}
                        </div>
                    </div>`;
            }
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function toggleCurriculumImportMenu() {
            const menu = document.getElementById('curriculum-import-menu');
            const btn = document.getElementById('btn-curriculum-import-menu');
            if (!menu || !btn) return;
            const estaOculto = menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !estaOculto);
            btn.setAttribute('aria-expanded', String(estaOculto));
        }
        
        function elegirImportacionCurriculo(tipo) {
            const menu = document.getElementById('curriculum-import-menu');
            const btn = document.getElementById('btn-curriculum-import-menu');
            if (menu) menu.classList.add('hidden');
            if (btn) btn.setAttribute('aria-expanded', 'false');
        
            const inputId = tipo === 'estatal'
                ? 'curriculum-framework-file-input'
                : 'curriculum-file-input';
            const input = document.getElementById(inputId);
            if (input) input.click();
        }
