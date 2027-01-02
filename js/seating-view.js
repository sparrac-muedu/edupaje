        // ==================== DISTRIBUCIÓN DEL AULA (PLANO DE PUPITRES) ====================
        // Los datos opcionales viven en state.rosters[groupKey].seating:
        // { rows, cols, seats: { "fila-columna": studentId }, blocked: ["fila-columna"], flip: boolean }
        // No se modifica la estructura individual de cada alumno.

        const SEATING_MAX_ROWS = 12;
        const SEATING_MAX_COLS = 10;

        let seatingActiveGroupKey = null;
        let seatingSelection = null;
        let seatingConsultMode = false;
        let seatingAisleMode = false;
        let seatingLandscapeOpen = false;
        let seatingLandscapeConsultaAnterior = null;
        let seatingDimsPanelOpen = false;
        let seatingDimsDraftRows = null;
        let seatingDimsDraftCols = null;
        let seatingModeNoticeHidden = false;
        let seatingActionsMenuOpen = false;

        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            if (seatingActionsMenuOpen) {
                cerrarSeatingActionsMenu();
                return;
            }
            if (seatingLandscapeOpen) cerrarVistaApaisadaSeating();
            else if (seatingDimsPanelOpen) cerrarPanelDimensionesSeating();
        });

        function seatingCellKey(row, col) {
            return `${row}-${col}`;
        }

        function clampSeatingDimension(valor, minimo, maximo, porDefecto) {
            const numero = Number(valor);
            if (!Number.isFinite(numero)) return porDefecto;
            return Math.min(maximo, Math.max(minimo, Math.round(numero)));
        }

        function esClaveCeldaSeatingValida(clave, rows, cols) {
            if (typeof clave !== 'string') return false;
            const partes = /^(\d+)-(\d+)$/.exec(clave);
            if (!partes) return false;
            const fila = Number(partes[1]);
            const columna = Number(partes[2]);
            return fila >= 0 && fila < rows && columna >= 0 && columna < cols;
        }

        function ensureSeatingData(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            if (!roster) return null;
            const totalAlumnos = Array.isArray(roster.students) ? roster.students.length : 0;
            if (!roster.seating || typeof roster.seating !== 'object' || Array.isArray(roster.seating)) {
                roster.seating = {};
            }
            const seating = roster.seating;
            if (seating.rows === undefined) {
                seating.rows = Math.min(SEATING_MAX_ROWS, Math.max(5, Math.ceil(Math.max(totalAlumnos, 20) / 5)));
            }
            if (seating.cols === undefined) seating.cols = 5;
            seating.rows = clampSeatingDimension(seating.rows, 1, SEATING_MAX_ROWS, 6);
            seating.cols = clampSeatingDimension(seating.cols, 1, SEATING_MAX_COLS, 5);
            seating.flip = seating.flip === true;
            if (!Array.isArray(seating.blocked)) seating.blocked = [];
            if (!seating.seats || typeof seating.seats !== 'object' || Array.isArray(seating.seats)) seating.seats = {};
            sanitizarSeating(groupKey);
            return seating;
        }

        function sanitizarSeating(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            const seating = roster && roster.seating;
            if (!seating) return;
            const alumnosValidos = new Set((roster.students || []).map(stu => stu.id));
            seating.blocked = [...new Set(seating.blocked.filter(clave => esClaveCeldaSeatingValida(clave, seating.rows, seating.cols)))];
            const bloqueadas = new Set(seating.blocked);
            const asignados = new Set();
            Object.keys(seating.seats).forEach(clave => {
                const studentId = seating.seats[clave];
                if (!esClaveCeldaSeatingValida(clave, seating.rows, seating.cols)
                    || bloqueadas.has(clave)
                    || !alumnosValidos.has(studentId)
                    || asignados.has(studentId)) {
                    delete seating.seats[clave];
                } else {
                    asignados.add(studentId);
                }
            });
        }

        function obtenerAlumnoSeating(roster, studentId) {
            return (roster && roster.students || []).find(stu => stu.id === studentId) || null;
        }

        function obtenerAlumnosSinAsignarSeating(roster) {
            const asignados = new Set(Object.values((roster && roster.seating && roster.seating.seats) || {}));
            return getSortedStudentsCopy((roster && roster.students) || []).filter(stu => !asignados.has(stu.id));
        }

        function nombreCortoSeating(nombre) {
            const limpio = String(nombre || '').trim();
            if (!limpio) return 'Alumno';
            const partes = limpio.split(',').map(p => p.trim()).filter(Boolean);
            if (partes.length >= 2) {
                const apellido = partes[0].split(/\s+/)[0] || '';
                const nombrePila = partes[1].split(/\s+/)[0] || '';
                return `${apellido}${nombrePila ? `, ${nombrePila[0].toUpperCase()}.` : ''}`;
            }
            const tokens = limpio.split(/\s+/).filter(Boolean);
            if (tokens.length === 1) return tokens[0];
            return `${tokens[tokens.length - 1]}, ${tokens[0][0].toUpperCase()}.`;
        }

        function sanitizarNombreArchivoPlano(valor) {
            return String(valor || '')
                .trim()
                .toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '') || 'grupo';
        }

        function nombreArchivoPlano(groupKey, extension) {
            const roster = state.rosters && state.rosters[groupKey];
            const etiqueta = sanitizarNombreArchivoPlano((roster && roster.label) || groupKey || 'grupo');
            return `edupaje_plano_${etiqueta}_${getTodayDateKey()}_${getExportTime()}.${extension}`;
        }

        function normalizarNombreAlumnoSeating(nombre) {
            return String(nombre || '')
                .trim()
                .toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ');
        }

        function toggleSeatingActionsMenu(btn, forceState) {
            const container = btn ? btn.closest('[data-seating-actions]') : document.querySelector('[data-seating-actions]');
            if (!container) return;
            const menu = container.querySelector('[data-seating-actions-menu]');
            const toggleBtn = container.querySelector('[data-seating-actions-btn]');
            if (!menu || !toggleBtn) return;
            const willShow = typeof forceState === 'boolean' ? forceState : menu.classList.contains('hidden');
            seatingActionsMenuOpen = willShow;
            menu.classList.toggle('hidden', !willShow);
            toggleBtn.setAttribute('aria-expanded', String(willShow));
        }

        function cerrarSeatingActionsMenu() {
            seatingActionsMenuOpen = false;
            document.querySelectorAll('[data-seating-actions-menu]').forEach(menu => menu.classList.add('hidden'));
            document.querySelectorAll('[data-seating-actions-btn]').forEach(btn => btn.setAttribute('aria-expanded', 'false'));
        }

        function buildSeatingExportPayload(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating) return null;
            const seats = {};
            Object.keys(seating.seats || {}).sort().forEach(clave => {
                const studentId = seating.seats[clave];
                const stu = obtenerAlumnoSeating(roster, studentId);
                if (!stu) return;
                seats[clave] = { id: stu.id, name: stu.name || '' };
            });
            return {
                format: 'edupaje-seating-v1',
                version: 1,
                exportedAt: new Date().toISOString(),
                groupKey,
                groupLabel: roster.label || groupKey,
                rows: seating.rows,
                cols: seating.cols,
                flip: seating.flip === true,
                blocked: [...(seating.blocked || [])].sort(),
                seats
            };
        }

        function escaparCSVPlano(valor) {
            const texto = String(valor ?? '');
            if (/[;"\n\r]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
            return texto;
        }

        function obtenerOrdenSeatingVisual(seating) {
            const filas = Array.from({ length: seating.rows }, (_, i) => i);
            const columnas = Array.from({ length: seating.cols }, (_, i) => i);
            if (seating.flip) {
                filas.reverse();
                columnas.reverse();
            }
            return { filas, columnas };
        }

        function seatingToCSVMatrix(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating) return '\uFEFF';
            const { filas, columnas } = obtenerOrdenSeatingVisual(seating);
            const lineas = [];
            lineas.push(['Pizarra', seating.flip ? 'Abajo (vista invertida)' : 'Arriba (vista normal)'].map(escaparCSVPlano).join(';'));
            lineas.push(['Fila / Puesto', ...columnas.map(c => `Puesto ${c + 1}`)].map(escaparCSVPlano).join(';'));
            filas.forEach(r => {
                const fila = [`Fila ${r + 1}`];
                columnas.forEach(c => {
                    const clave = seatingCellKey(r, c);
                    if ((seating.blocked || []).includes(clave)) {
                        fila.push('PASILLO');
                        return;
                    }
                    const studentId = seating.seats && seating.seats[clave];
                    const stu = studentId ? obtenerAlumnoSeating(roster, studentId) : null;
                    fila.push(stu ? (stu.name || '') : 'LIBRE');
                });
                lineas.push(fila.map(escaparCSVPlano).join(';'));
            });
            return '\uFEFF' + lineas.join('\r\n');
        }

        function seatingToPlainText(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating) return '';
            const { filas, columnas } = obtenerOrdenSeatingVisual(seating);
            const lineas = [];
            lineas.push(`Plano del aula · ${roster.label || groupKey}`);
            lineas.push(`Pizarra: ${seating.flip ? 'abajo (vista invertida)' : 'arriba (vista normal)'}`);
            lineas.push('');
            filas.forEach(r => {
                const celdas = columnas.map(c => {
                    const clave = seatingCellKey(r, c);
                    if ((seating.blocked || []).includes(clave)) return 'PASILLO';
                    const studentId = seating.seats && seating.seats[clave];
                    const stu = studentId ? obtenerAlumnoSeating(roster, studentId) : null;
                    return stu ? (stu.name || 'Alumno') : 'LIBRE';
                });
                lineas.push(`Fila ${r + 1}: ${celdas.join(' | ')}`);
            });
            const sinAsignar = obtenerAlumnosSinAsignarSeating(roster);
            lineas.push('');
            lineas.push(`Sin asignar (${sinAsignar.length}): ${sinAsignar.length ? sinAsignar.map(s => s.name || 'Alumno').join(', ') : 'ninguno'}`);
            return lineas.join('\n');
        }

        function exportarPlanoJSON() {
            cerrarSeatingActionsMenu();
            const groupKey = state.selectedGroupViewKey;
            const payload = buildSeatingExportPayload(groupKey);
            if (!payload) { showToast('No hay un grupo activo para exportar'); return; }
            triggerDownload(JSON.stringify(payload, null, 2), nombreArchivoPlano(groupKey, 'json'), 'application/json');
            showToast('Plano exportado a JSON');
        }

        function exportarPlanoCSV() {
            cerrarSeatingActionsMenu();
            const groupKey = state.selectedGroupViewKey;
            if (!groupKey || !state.rosters[groupKey]) { showToast('No hay un grupo activo para exportar'); return; }
            const csv = seatingToCSVMatrix(groupKey);
            triggerDownload(csv, nombreArchivoPlano(groupKey, 'csv'), 'text/csv;charset=utf-8;');
            showToast('Plano exportado a CSV (Excel)');
        }

        async function copiarPlanoTexto() {
            cerrarSeatingActionsMenu();
            const groupKey = state.selectedGroupViewKey;
            const texto = seatingToPlainText(groupKey);
            if (!texto) { showToast('No hay un grupo activo para copiar'); return; }
            const ok = await copiarAlPortapapeles(texto);
            showToast(ok ? 'Plano copiado al portapapeles' : 'No se pudo copiar el plano');
        }

        function imprimirPlano() {
            cerrarSeatingActionsMenu();
            if (!state.selectedGroupViewKey) return;
            const html = renderSeatingPanel(state.selectedGroupViewKey);
            const modalBody = document.getElementById('modal-seating-body');
            if (modalBody) modalBody.innerHTML = html;
            if (typeof lucide !== 'undefined') lucide.createIcons();
            window.print();
        }

        function solicitarImportacionPlano(btn) {
            cerrarSeatingActionsMenu();
            const container = btn ? btn.closest('[data-seating-actions]') : document.querySelector('[data-seating-actions]');
            const input = container ? container.querySelector('[data-seating-import-input]') : null;
            if (input) input.click();
        }

        async function importarPlanoJSON(event) {
            const input = event && event.target;
            const file = input && input.files && input.files[0];
            if (input) input.value = '';
            cerrarSeatingActionsMenu();
            if (!file) return;
            const groupKey = state.selectedGroupViewKey;
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating) { showToast('No hay un grupo activo para importar'); return; }

            let datos;
            try {
                datos = JSON.parse(await file.text());
            } catch (e) {
                showToast('El archivo no es un JSON válido');
                return;
            }

            const origen = (datos && typeof datos === 'object' && !Array.isArray(datos)) ? datos : null;
            const plano = (origen && origen.seating && typeof origen.seating === 'object' && !Array.isArray(origen.seating)) ? origen.seating : origen;
            if (!plano || typeof plano !== 'object' || Array.isArray(plano)) {
                showToast('El archivo no contiene un plano válido');
                return;
            }
            const parecePlano = origen?.format === 'edupaje-seating-v1'
                || plano.rows !== undefined || plano.cols !== undefined || plano.seats !== undefined || plano.blocked !== undefined || plano.aisles !== undefined;
            if (!parecePlano) {
                showToast('El archivo no parece un plano de aula de EduPaje');
                return;
            }

            const confirmado = await showConfirmModal({
                title: 'Importar plano del aula',
                message: `Se sustituirá la distribución actual de «${roster.label || groupKey}» por la del archivo. Los alumnos que no existan en este grupo quedarán sin asignar.`,
                confirmText: 'Importar plano',
                cancelText: 'Cancelar',
                tone: 'warning'
            });
            if (!confirmado) return;

            const rows = clampSeatingDimension(plano.rows, 1, SEATING_MAX_ROWS, seating.rows);
            const cols = clampSeatingDimension(plano.cols, 1, SEATING_MAX_COLS, seating.cols);
            const blockedRaw = Array.isArray(plano.blocked) ? plano.blocked : (Array.isArray(plano.aisles) ? plano.aisles : []);
            const blocked = [...new Set(blockedRaw.filter(clave => esClaveCeldaSeatingValida(clave, rows, cols)))];
            const blockedSet = new Set(blocked);

            const alumnosPorId = new Map();
            const alumnosPorNombre = new Map();
            (roster.students || []).forEach(stu => {
                if (stu && stu.id) alumnosPorId.set(stu.id, stu.id);
                const nombreNorm = normalizarNombreAlumnoSeating(stu && stu.name);
                if (nombreNorm && !alumnosPorNombre.has(nombreNorm)) alumnosPorNombre.set(nombreNorm, stu.id);
            });

            const seatsRaw = (plano.seats && typeof plano.seats === 'object' && !Array.isArray(plano.seats)) ? plano.seats : {};
            const seats = {};
            const asignados = new Set();
            let omitidos = 0;

            Object.keys(seatsRaw).forEach(clave => {
                if (!esClaveCeldaSeatingValida(clave, rows, cols) || blockedSet.has(clave)) {
                    omitidos++;
                    return;
                }
                const valor = seatsRaw[clave];
                let studentId = '';
                let nombre = '';
                if (typeof valor === 'string') {
                    studentId = valor;
                } else if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
                    studentId = String(valor.id || '');
                    nombre = String(valor.name || '');
                }
                let idResuelto = studentId && alumnosPorId.has(studentId) ? studentId : '';
                if (!idResuelto && nombre) {
                    const porNombre = alumnosPorNombre.get(normalizarNombreAlumnoSeating(nombre));
                    if (porNombre) idResuelto = porNombre;
                }
                if (!idResuelto || asignados.has(idResuelto)) {
                    omitidos++;
                    return;
                }
                seats[clave] = idResuelto;
                asignados.add(idResuelto);
            });

            roster.seating = {
                rows,
                cols,
                flip: plano.flip === true,
                blocked,
                seats
            };
            sanitizarSeating(groupKey);
            seatingSelection = null;
            saveToStorage();
            renderSeatingView();

            const totalAsignados = Object.keys(roster.seating.seats || {}).length;
            const sinAsignar = Math.max(0, (roster.students || []).length - totalAsignados);
            const partes = [`${totalAsignados} alumno(s) colocado(s)`];
            if (sinAsignar > 0) partes.push(`${sinAsignar} sin asignar`);
            if (omitidos > 0) partes.push(`${omitidos} posición(es) omitida(s)`);
            showToast(`Plano importado: ${partes.join(', ')}`);
        }

        function descripcionSeleccionSeating(groupKey) {
            if (!seatingSelection) return '';
            const roster = state.rosters && state.rosters[groupKey];
            if (!roster || !roster.seating) return '';
            if (seatingSelection.kind === 'tray') {
                const stu = obtenerAlumnoSeating(roster, seatingSelection.studentId);
                return stu ? `${stu.name} (Sin asignar)` : 'Alumno sin asignar';
            }
            const studentId = roster.seating.seats[seatingSelection.key];
            const partes = seatingSelection.key.split('-');
            const ubicacion = `fila ${Number(partes[0]) + 1}, puesto ${Number(partes[1]) + 1}`;
            if (!studentId) return `Pupitre libre (${ubicacion})`;
            const stu = obtenerAlumnoSeating(roster, studentId);
            return stu ? `${stu.name} (${ubicacion})` : `Pupitre (${ubicacion})`;
        }

        function abrirPanelDimensionesSeating() {
            const seating = ensureSeatingData(state.selectedGroupViewKey);
            if (!seating) return;
            seatingDimsDraftRows = seating.rows;
            seatingDimsDraftCols = seating.cols;
            seatingDimsPanelOpen = true;
            cerrarSeatingActionsMenu();
            renderSeatingView();
        }

        function cerrarPanelDimensionesSeating() {
            seatingDimsPanelOpen = false;
            seatingDimsDraftRows = null;
            seatingDimsDraftCols = null;
            renderSeatingView();
        }

        function adjustSeatingDraftDimension(kind, delta) {
            const paso = Number(delta) || 0;
            if (kind === 'rows') {
                const base = Number.isFinite(seatingDimsDraftRows) ? seatingDimsDraftRows : (ensureSeatingData(state.selectedGroupViewKey)?.rows ?? 6);
                seatingDimsDraftRows = clampSeatingDimension(base + paso, 1, SEATING_MAX_ROWS, base);
            } else if (kind === 'cols') {
                const base = Number.isFinite(seatingDimsDraftCols) ? seatingDimsDraftCols : (ensureSeatingData(state.selectedGroupViewKey)?.cols ?? 5);
                seatingDimsDraftCols = clampSeatingDimension(base + paso, 1, SEATING_MAX_COLS, base);
            }
            renderSeatingView();
        }

        function aplicarDimensionesSeating() {
            const rows = Number.isFinite(seatingDimsDraftRows) ? seatingDimsDraftRows : null;
            const cols = Number.isFinite(seatingDimsDraftCols) ? seatingDimsDraftCols : null;
            seatingDimsPanelOpen = false;
            seatingDimsDraftRows = null;
            seatingDimsDraftCols = null;
            setSeatingDimensions(rows, cols);
        }

        function cerrarAvisoModoSeating() {
            seatingModeNoticeHidden = true;
            renderSeatingView();
        }

        function alternarModoSeating() {
            setSeatingConsultMode(!seatingConsultMode);
        }

        function renderSeatingDimensionStepperHTML(kind, label, valor, min, max, disabled) {
            const dimLabel = kind === 'rows' ? 'filas' : 'columnas';
            const wrap = disabled
                ? 'border-[#E2E8F0] dark:border-[#262B36] bg-slate-100 dark:bg-[#111317]'
                : 'border-[#E2E8F0] dark:border-[#262B36] bg-[#F8FAFC] dark:bg-[#181B22]';
            const numClass = disabled ? 'text-[#94A3B8] dark:text-gray-500' : 'text-[#0F172A] dark:text-white';
            return `
                <div class="flex items-center justify-between gap-3">
                    <span class="text-xs font-semibold text-[#475569] dark:text-gray-300">${label}</span>
                    <div class="inline-flex items-stretch rounded-xl border overflow-hidden ${wrap}">
                        <button type="button" onclick="adjustSeatingDraftDimension('${kind}', -1)" ${disabled || valor <= min ? 'disabled aria-disabled="true"' : ''} aria-label="Reducir ${dimLabel}" title="Reducir ${dimLabel}" class="p-2 sm:px-2.5 sm:py-1.5 inline-flex items-center justify-center text-[#475569] dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-[#20242E] hover:text-[#0F172A] dark:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none">
                            <i data-lucide="minus" class="w-3.5 h-3.5"></i>
                        </button>
                        <span class="min-w-10 px-1 inline-flex items-center justify-center text-xs font-semibold tabular-nums border-x border-[#E2E8F0] dark:border-[#262B36] ${numClass}" aria-label="Número de ${dimLabel}">${valor}</span>
                        <button type="button" onclick="adjustSeatingDraftDimension('${kind}', 1)" ${disabled || valor >= max ? 'disabled aria-disabled="true"' : ''} aria-label="Aumentar ${dimLabel}" title="Aumentar ${dimLabel}" class="p-2 sm:px-2.5 sm:py-1.5 inline-flex items-center justify-center text-[#475569] dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-[#20242E] hover:text-[#0F172A] dark:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none">
                            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
            `;
        }

        function renderSeatingDimensionsPanelHTML(seating, botonBase, botonInactivo) {
            if (!seatingDimsPanelOpen) return '';
            const draftRows = Number.isFinite(seatingDimsDraftRows) ? seatingDimsDraftRows : seating.rows;
            const draftCols = Number.isFinite(seatingDimsDraftCols) ? seatingDimsDraftCols : seating.cols;
            const total = draftRows * draftCols;
            const body = `
                <div class="flex items-center justify-between gap-3">
                    <h4 class="text-sm font-bold text-[#0F172A] dark:text-white">Tamaño del aula</h4>
                    <button type="button" onclick="cerrarPanelDimensionesSeating()" aria-label="Cerrar" title="Cerrar" class="p-1.5 rounded-lg text-[#475569] dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-[#20242E] hover:text-[#0F172A] dark:hover:text-white transition-colors">
                        <i data-lucide="x" class="w-4 h-4"></i>
                    </button>
                </div>
                <div class="space-y-3">
                    ${renderSeatingDimensionStepperHTML('rows', 'Filas', draftRows, 1, SEATING_MAX_ROWS, false)}
                    ${renderSeatingDimensionStepperHTML('cols', 'Columnas', draftCols, 1, SEATING_MAX_COLS, false)}
                </div>
                <p class="text-[11px] text-[#475569] dark:text-gray-400">Total: <strong class="text-[#0F172A] dark:text-gray-200">${total}</strong> pupitres (${draftRows} × ${draftCols})</p>
                <div class="flex items-center justify-end gap-2 pt-1">
                    <button type="button" onclick="cerrarPanelDimensionesSeating()" class="${botonBase} ${botonInactivo}">Cancelar</button>
                    <button type="button" onclick="aplicarDimensionesSeating()" class="${botonBase} bg-[#2563EB] hover:bg-blue-700 border-[#2563EB] text-white">Aplicar cambios</button>
                </div>
            `;
            return `
                <div class="fixed inset-0 z-40 sm:hidden" aria-hidden="false">
                    <button type="button" onclick="cerrarPanelDimensionesSeating()" class="absolute inset-0 bg-slate-900/40 dark:bg-black/50" aria-label="Cerrar panel de dimensiones" tabindex="-1"></button>
                    <div class="absolute inset-x-0 bottom-0 bg-white dark:bg-[#111317] border-t border-[#E2E8F0] dark:border-[#1E222A] rounded-t-2xl p-4 shadow-2xl space-y-4" role="dialog" aria-modal="true" aria-label="Tamaño del aula">
                        <div class="mx-auto mb-1 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600"></div>
                        ${body}
                    </div>
                </div>
                <div class="hidden sm:block fixed inset-0 z-40">
                    <button type="button" onclick="cerrarPanelDimensionesSeating()" class="absolute inset-0 bg-slate-900/20 dark:bg-black/35" aria-label="Cerrar panel de dimensiones" tabindex="-1"></button>
                    <div class="absolute left-1/2 top-1/2 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-4 shadow-2xl space-y-4" role="dialog" aria-modal="true" aria-label="Tamaño del aula">
                        ${body}
                    </div>
                </div>
            `;
        }

        function renderSeatingBarraPizarra(seating, botonBase, botonInactivo) {
            return `
                <div class="flex justify-center print:hidden">
                    <button type="button" onclick="flipSeatingPizarra()" aria-pressed="${seating.flip ? 'true' : 'false'}" title="Alternar posición de la pizarra" aria-label="Alternar posición de la pizarra" class="${botonBase} ${botonInactivo} tracking-[0.15em]">
                        <span>PIZARRA</span>
                        <i data-lucide="arrow-up-down" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            `;
        }

function renderSeatingCeldaHTML(groupKey, seating, fila, columna, opciones = {}) {
            const clave = seatingCellKey(fila, columna);
            const bloqueada = seating.blocked.includes(clave);
            const studentId = bloqueada ? null : (seating.seats[clave] || null);
            const stu = studentId ? obtenerAlumnoSeating(state.rosters[groupKey], studentId) : null;
            const seleccionada = Boolean(seatingSelection && seatingSelection.kind === 'seat' && seatingSelection.key === clave);
            const padding = opciones.compacta ? 'p-0' : 'p-1';
            const base = `h-16 sm:h-20 rounded-xl border transition-all flex flex-col items-center justify-center gap-0.5 ${padding} text-center`;

            if (bloqueada) {
                const tituloPasillo = seatingConsultMode ? 'Pasillo' : 'Pasillo · toca para quitar';
                const contenidoPasillo = opciones.compacta
                    ? ''
                    : '<span class="text-[9px] font-semibold uppercase tracking-wider">Pasillo</span>';
                return `
                    <button type="button" onclick="tapSeatingCell(${valorJSParaAtributo(clave)})" title="${tituloPasillo}" aria-label="Pasillo, fila ${fila + 1}, puesto ${columna + 1}" class="${base} border-dotted border-slate-200/70 dark:border-[#1E222A]/50 bg-slate-100/50 dark:bg-slate-800/30 text-slate-400/80 dark:text-slate-400/60 hover:border-amber-400 dark:hover:border-amber-400 cursor-pointer">
                        ${contenidoPasillo}
                    </button>
                `;
            }
            if (stu) {
                const estilo = seleccionada
                    ? 'ring-2 ring-[#2563EB] border-[#2563EB] bg-blue-50 dark:bg-blue-950/50'
                    : 'border-[#E2E8F0] dark:border-[#262B36] bg-[#F8FAFC] dark:bg-[#151920] hover:border-[#3B82F6]';
                return `
                    <button type="button" onclick="tapSeatingCell(${valorJSParaAtributo(clave)})" title="${escapeHTML(stu.name)}${seatingConsultMode ? ' · abrir ficha' : ' · toca para intercambiar'}" aria-label="${escapeHTML(stu.name)}, fila ${fila + 1}, puesto ${columna + 1}" class="${base} ${estilo} cursor-pointer">
                        ${renderStudentAvatarHTML(stu, 'w-7 h-7 text-[9px] rounded-full')}
                        <span class="w-full truncate text-[10px] font-semibold text-[#0F172A] dark:text-gray-100">${escapeHTML(nombreCortoSeating(stu.name))}</span>
                    </button>
                `;
            }
            const estiloLibre = seatingAisleMode
                ? 'border-dashed border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 hover:border-amber-500'
                : (seleccionada
                    ? 'ring-2 ring-[#2563EB] border-[#2563EB] bg-blue-50 dark:bg-blue-950/50 text-[#2563EB]'
                    : 'border-dashed border-[#CBD5E1]/60 dark:border-[#2B303A]/60 text-slate-400/60 dark:text-slate-500/70 hover:border-[#3B82F6]');
            const textoLibre = seatingAisleMode ? '+ Pasillo' : 'Libre';
            const contenidoLibre = opciones.compacta
                ? ''
                : `<span class="text-[11px] font-semibold">${textoLibre}</span>`;
            return `
                <button type="button" onclick="tapSeatingCell(${valorJSParaAtributo(clave)})" title="${seatingAisleMode ? 'Marcar como pasillo' : 'Pupitre libre'}" aria-label="Pupitre libre, fila ${fila + 1}, puesto ${columna + 1}" class="${base} ${estiloLibre} cursor-pointer">
                    ${contenidoLibre}
                </button>
            `;
        }        
        
        function renderSeatingGridHTML(groupKey, seating, opciones = {}) {
            const indicesColumnas = Array.from({ length: seating.cols }, (_, c) => c);
            let indicesFilas = Array.from({ length: seating.rows }, (_, r) => r);

            const filaTieneAlumno = (r) => indicesColumnas.some(c => {
                const clave = seatingCellKey(r, c);
                return !seating.blocked.includes(clave) && Boolean(seating.seats[clave]);
            });

            if (opciones.ocultarFilasVaciasAlFinal) {
                let ultimaFilaConAlumno = -1;
                indicesFilas.forEach(r => {
                    if (filaTieneAlumno(r)) ultimaFilaConAlumno = r;
                });
                if (ultimaFilaConAlumno >= 0) {
                    indicesFilas = indicesFilas.filter(r => r <= ultimaFilaConAlumno);
                }
            } else if (opciones.ocultarFilasVacias) {
                const filasConAlumnos = indicesFilas.filter(filaTieneAlumno);
                if (filasConAlumnos.length > 0) {
                    indicesFilas = filasConAlumnos;
                }
            }

            const columnasVacias = new Set();
            if (opciones.compactarColumnasVacias) {
                indicesColumnas.forEach(c => {
                    const tieneAlumno = indicesFilas.some(r => {
                        const clave = seatingCellKey(r, c);
                        return !seating.blocked.includes(clave) && Boolean(seating.seats[clave]);
                    });
                    if (!tieneAlumno) columnasVacias.add(c);
                });
            }

            if (seating.flip) {
                indicesFilas.reverse();
                indicesColumnas.reverse();
            }

            const gridTemplate = indicesColumnas
                .map(c => columnasVacias.has(c) ? 'minmax(2rem, max-content)' : 'minmax(76px, 1fr)')
                .join(' ');

            const cabeceraColumnas = `<span class="w-5 shrink-0"></span>`
                + indicesColumnas.map(c => `<span class="text-center text-[10px] font-semibold text-[#64748B] dark:text-gray-500">P${c + 1}</span>`).join('');

            const filasHtml = indicesFilas.map(r => {
                const celdas = indicesColumnas.map(c => renderSeatingCeldaHTML(groupKey, seating, r, c, {
                    compacta: columnasVacias.has(c)
                })).join('');
                return `
                    <div class="flex items-stretch gap-1.5">
                        <span class="w-5 shrink-0 flex items-center justify-center text-[10px] font-bold text-[#64748B] dark:text-gray-500">${r + 1}</span>
                        <div class="grid flex-1 gap-1.5" style="grid-template-columns: ${gridTemplate};">${celdas}</div>
                    </div>
                `;
            }).join('');

            return { cabeceraColumnas, filasHtml, gridTemplate };
        }

        function obtenerOpcionesGridSeating(modoConsulta) {
            return modoConsulta
                ? { ocultarFilasVaciasAlFinal: true, compactarColumnasVacias: true }
                : {};
        }

        function renderSeatingLandscapeOverlayHTML(seating, cabeceraColumnas, filasHtml, gridTemplate) {
            const botonBase = 'px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5';
            const botonInactivo = 'bg-[#F8FAFC] dark:bg-[#181B22] border-[#E2E8F0] dark:border-[#262B36] text-[#475569] dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-[#20242E] hover:text-[#0F172A] dark:hover:text-white';
            const pizarraHtml = renderSeatingBarraPizarra(seating, botonBase, botonInactivo);

            return `
                <div id="seating-landscape-overlay" class="fixed inset-0 z-50 bg-white dark:bg-[#111317]">
                    <div style="position: fixed; top: 50%; left: 50%; width: 100dvh; height: 100vw; transform: translate(-50%, -50%) rotate(90deg);" class="bg-white dark:bg-[#111317] flex flex-col overflow-hidden">
                        <div class="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#E2E8F0] dark:border-[#1E222A] shrink-0">
                            <span class="text-xs font-bold text-[#0F172A] dark:text-white">Plano del aula</span>
                            <button type="button" onclick="cerrarVistaApaisadaSeating()" title="Cerrar vista apaisada" aria-label="Cerrar vista apaisada" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1A1D24] text-xs font-semibold text-[#0F172A] dark:text-white">Cerrar</button>
                        </div>
                        <div class="overflow-x-auto overflow-y-auto p-2 flex-1">
                            <div class="min-w-max space-y-1.5">
                                ${seating.flip ? '' : pizarraHtml}
                                <div class="grid gap-1.5" style="grid-template-columns: 1.25rem ${gridTemplate};">${cabeceraColumnas}</div>
                                ${filasHtml}
                                ${seating.flip ? pizarraHtml : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        function renderSeatingPanel(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            if (!roster) return '';
            const seating = ensureSeatingData(groupKey);
            if (seatingActiveGroupKey !== groupKey) {
                seatingActiveGroupKey = groupKey;
                seatingSelection = null;
                seatingDimsPanelOpen = false;
                seatingDimsDraftRows = null;
                seatingDimsDraftCols = null;
                seatingModeNoticeHidden = false;
                cerrarSeatingActionsMenu();
            }
            if (seatingSelection && seatingSelection.kind === 'seat' && !esClaveCeldaSeatingValida(seatingSelection.key, seating.rows, seating.cols)) {
                seatingSelection = null;
            }
            if (seatingSelection && seatingSelection.kind === 'tray' && !obtenerAlumnoSeating(roster, seatingSelection.studentId)) {
                seatingSelection = null;
            }

            const sinAsignar = obtenerAlumnosSinAsignarSeating(roster);
            const celdasUtiles = seating.rows * seating.cols - seating.blocked.length;
            const asignados = Object.keys(seating.seats).length;
            const botonBase = 'p-2 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5';
            const botonInactivo = 'bg-[#F8FAFC] dark:bg-[#181B22] border-[#E2E8F0] dark:border-[#262B36] text-[#475569] dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-[#20242E] hover:text-[#0F172A] dark:hover:text-white';

            let estadoModo = '';
            let estadoDetalle = '';
            let estadoClase = 'text-[#475569] dark:text-gray-400';
            let estadoModoClase = 'text-[#475569] dark:text-gray-300';
            let avisoClase = 'border-slate-200/80 dark:border-[#262B36] bg-slate-50/70 dark:bg-[#181B22]/60';
            let avisoCerrarClase = 'text-[#475569] dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-[#20242E]';
            if (seatingConsultMode) {
                estadoModo = 'Modo vista:';
                estadoDetalle = 'toca un pupitre o alumno para ver su ficha.';
                estadoClase = 'text-emerald-700 dark:text-emerald-300';
                estadoModoClase = 'text-emerald-800 dark:text-emerald-200';
                avisoClase = 'border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25';
                avisoCerrarClase = 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40';
            } else if (seatingAisleMode) {
                estadoModo = 'Modo pasillos:';
                estadoDetalle = 'toca una celda para alternar.';
                estadoClase = 'text-amber-700 dark:text-amber-300';
                estadoModoClase = 'text-amber-800 dark:text-amber-200';
                avisoClase = 'border-amber-200/80 dark:border-amber-500/40 bg-amber-500/10 dark:bg-amber-950/25';
                avisoCerrarClase = 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 dark:hover:bg-amber-900/40';
            } else {
                estadoModo = 'Modo edición:';
                estadoDetalle = 'toca dos pupitres para moverlos.';
                estadoClase = 'text-[#2563EB] dark:text-[#60A5FA]';
                estadoModoClase = 'text-[#1D4ED8] dark:text-[#93C5FD]';
                avisoClase = 'border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25';
                avisoCerrarClase = 'text-[#2563EB] dark:text-[#60A5FA] hover:bg-blue-100 dark:hover:bg-blue-900/40';
            }
            const mostrarAvisoModo = !seatingModeNoticeHidden;

            const opcionesGrid = obtenerOpcionesGridSeating(seatingConsultMode);
            const { cabeceraColumnas, filasHtml, gridTemplate } = renderSeatingGridHTML(groupKey, seating, opcionesGrid);

            const pizarraHtml = renderSeatingBarraPizarra(seating, botonBase, botonInactivo);

            return `
                <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-3 sm:p-4 shadow-2xs space-y-2">
                    <div class="flex items-start justify-between gap-1.5 print:hidden">
                        <div class="flex flex-nowrap items-center gap-1 sm:gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar">
                            <span class="shrink-0 inline-flex items-center px-1.5 sm:px-2 py-2 sm:py-1.5 text-[11px] font-semibold rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap">${asignados}/${celdasUtiles}<span class="hidden md:inline">&nbsp;pupitres</span> · ${sinAsignar.length}<span class="hidden md:inline">&nbsp;sin asignar</span></span>
                            <button type="button" onclick="alternarModoSeating()" aria-pressed="${seatingConsultMode ? 'true' : 'false'}" title="${seatingConsultMode ? 'Pasar a modo edición' : 'Pasar a modo vista'}" aria-label="${seatingConsultMode ? 'Modo vista activo: cambiar a edición' : 'Modo edición activo: cambiar a vista'}" class="${botonBase} shrink-0 justify-center ${!seatingConsultMode ? 'bg-[#2563EB] hover:bg-blue-700 border-[#2563EB] text-white' : botonInactivo}">
                                <i data-lucide="${seatingConsultMode ? 'eye' : 'pencil'}" class="w-3.5 h-3.5"></i>
                                <span class="hidden md:inline">${seatingConsultMode ? 'Vista' : 'Edición'}</span>
                            </button>
                            <button type="button" onclick="abrirPanelDimensionesSeating()" ${seatingConsultMode ? 'disabled aria-disabled="true"' : ''} title="Cambiar filas y columnas" aria-label="Cambiar tamaño del aula: ${seating.rows} filas por ${seating.cols} columnas" aria-expanded="${seatingDimsPanelOpen ? 'true' : 'false'}" aria-haspopup="dialog" class="${botonBase} shrink-0 justify-center ${seatingConsultMode ? `${botonInactivo} opacity-60 cursor-not-allowed pointer-events-none` : botonInactivo}">
                                <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
                                <span class="tabular-nums">${seating.rows}×${seating.cols}</span>
                            </button>
                            <button type="button" onclick="autoFillSeatingAlphabetico()" ${seatingConsultMode ? 'disabled aria-disabled="true"' : ''} title="Rellenar alfabético" aria-label="Rellenar alfabético" class="${botonBase} shrink-0 justify-center ${seatingConsultMode ? `${botonInactivo} opacity-60 cursor-not-allowed pointer-events-none` : botonInactivo}">
                                <i data-lucide="arrow-down-a-z" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button" onclick="toggleSeatingPasillos()" ${seatingConsultMode ? 'disabled aria-disabled="true"' : ''} aria-pressed="${seatingAisleMode ? 'true' : 'false'}" title="Marcar pasillos" aria-label="Marcar pasillos" class="${botonBase} shrink-0 justify-center ${seatingConsultMode ? `${botonInactivo} opacity-60 cursor-not-allowed pointer-events-none` : (seatingAisleMode ? 'bg-amber-500 border-amber-500 text-white' : botonInactivo)}">
                                <i data-lucide="footprints" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button" onclick="abrirVistaApaisadaSeating({ consulta: true })" title="Vista apaisada" aria-label="Vista apaisada" class="${botonBase} shrink-0 justify-center ${botonInactivo}">
                                <i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                        <div class="relative shrink-0" data-seating-actions>
                            <button type="button" data-seating-actions-btn onclick="toggleSeatingActionsMenu(this)" aria-expanded="${seatingActionsMenuOpen ? 'true' : 'false'}" aria-haspopup="true" title="Imprimir o exportar plano" aria-label="Imprimir o exportar plano" class="${botonBase} ${botonInactivo}">
                                <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                                <span class="hidden sm:inline">Imprimir</span>
                                <i data-lucide="chevron-down" class="w-3 h-3 opacity-70"></i>
                            </button>
                            <div data-seating-actions-menu class="${seatingActionsMenuOpen ? '' : 'hidden'} absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#262B36] rounded-xl p-1.5 shadow-xl z-30 space-y-0.5">
                                <button type="button" onclick="imprimirPlano()" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                    <i data-lucide="printer" class="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5"></i>
                                    <span class="min-w-0">
                                        <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Imprimir / Guardar PDF</span>
                                        <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Diálogo de impresión del navegador</span>
                                    </span>
                                </button>
                                <div class="my-1 border-t border-[#E2E8F0] dark:border-[#262B36]"></div>
                                <button type="button" onclick="exportarPlanoJSON()" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                    <i data-lucide="file-json" class="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5"></i>
                                    <span class="min-w-0">
                                        <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Descargar plano (JSON)</span>
                                        <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Recomendado para importar</span>
                                    </span>
                                </button>
                                <button type="button" onclick="exportarPlanoCSV()" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                    <i data-lucide="file-spreadsheet" class="w-4 h-4 text-[#16A34A] dark:text-[#22C55E] shrink-0 mt-0.5"></i>
                                    <span class="min-w-0">
                                        <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Descargar plano (CSV Excel)</span>
                                        <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Matriz del aula</span>
                                    </span>
                                </button>
                                <button type="button" onclick="copiarPlanoTexto()" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                    <i data-lucide="copy" class="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5"></i>
                                    <span class="min-w-0">
                                        <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Copiar como texto</span>
                                        <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Para pegar en correo...</span>
                                    </span>
                                </button>
                                <div class="my-1 border-t border-[#E2E8F0] dark:border-[#262B36]"></div>
                                <button type="button" onclick="solicitarImportacionPlano(this)" class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1A1D24] flex items-start gap-2.5">
                                    <i data-lucide="upload" class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"></i>
                                    <span class="min-w-0">
                                        <span class="block text-xs font-semibold text-[#0F172A] dark:text-white">Importar plano (JSON)</span>
                                        <span class="block text-[10px] text-[#475569] dark:text-gray-400 leading-tight">Sustituye la distribución actual</span>
                                    </span>
                                </button>
                                <input type="file" data-seating-import-input accept=".json,application/json" class="hidden" onchange="importarPlanoJSON(event)">
                            </div>
                        </div>
                    </div>

                    ${mostrarAvisoModo ? `
                    <div class="flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] ${avisoClase} ${estadoClase}">
                        <span class="min-w-0 truncate"><strong class="${estadoModoClase}">${estadoModo}</strong> ${estadoDetalle}${seatingSelection ? ` · <strong class="${estadoModoClase}">Sel.:</strong> ${escapeHTML(descripcionSeleccionSeating(groupKey))}` : ''}</span>
                        <div class="flex items-center gap-1.5 shrink-0">
                            ${seatingSelection ? `<button type="button" onclick="cancelarSeleccionSeating()" class="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap">Cancelar</button>` : ''}
                            <button type="button" onclick="cerrarAvisoModoSeating()" aria-label="Cerrar aviso" title="Cerrar aviso" class="p-1 rounded-lg transition-colors ${avisoCerrarClase}">
                                <i data-lucide="x" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                    ` : (seatingSelection ? `
                    <div class="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-[#262B36] bg-slate-50/70 dark:bg-[#181B22]/60 px-2.5 py-1.5 text-[11px] ${estadoClase}">
                        <span class="min-w-0 truncate"><strong class="${estadoModoClase}">Seleccionado:</strong> ${escapeHTML(descripcionSeleccionSeating(groupKey))}.</span>
                        <button type="button" onclick="cancelarSeleccionSeating()" class="shrink-0 font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap">Cancelar</button>
                    </div>
                    ` : '')}

                    ${seating.flip ? '' : pizarraHtml}
                    <div class="relative">
                        <div class="overflow-x-auto pb-1">
                            <div class="min-w-max space-y-1.5">
                                <div class="grid gap-1.5" style="grid-template-columns: 1.25rem ${gridTemplate};">${cabeceraColumnas}</div>
                                ${filasHtml}
                            </div>
                        </div>
                        <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white dark:from-[#111317] to-transparent sm:hidden"></div>
                        <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-white dark:from-[#111317] to-transparent sm:hidden"></div>
                        <p class="sm:hidden mt-1 text-[10px] text-center text-slate-400/70 dark:text-gray-500/80">Desliza horizontalmente para ver todas las columnas →</p>
                    </div>
                    ${seating.flip ? pizarraHtml : ''}

                    <div class="bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-xl p-3 space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-bold text-[#0F172A] dark:text-white">Sin asignar</span>
                            <span class="text-[11px] text-[#475569] dark:text-gray-400">${sinAsignar.length} ${sinAsignar.length === 1 ? 'alumno' : 'alumnos'}</span>
                        </div>
                        ${sinAsignar.length === 0
                            ? `<p class="text-[11px] text-[#64748B] dark:text-gray-500">Todos los alumnos tienen pupitre asignado.</p>`
                            : `<div class="flex flex-wrap gap-1.5">${sinAsignar.map(stu => {
                                const seleccionado = Boolean(seatingSelection && seatingSelection.kind === 'tray' && seatingSelection.studentId === stu.id);
                                return `
                                    <button type="button" onclick="tapSeatingTray(${valorJSParaAtributo(stu.id)})" title="${escapeHTML(stu.name)}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs ${seleccionado ? 'ring-2 ring-[#2563EB] border-[#2563EB] bg-blue-50 dark:bg-blue-950/50' : 'bg-white dark:bg-[#121418] border-[#E2E8F0] dark:border-[#1E222A] hover:border-[#3B82F6]'} transition-all">
                                        ${renderStudentAvatarHTML(stu, 'w-5 h-5 text-[8px] rounded-full')}
                                        <span class="max-w-[130px] truncate font-semibold text-[#0F172A] dark:text-gray-100">${escapeHTML(nombreCortoSeating(stu.name))}</span>
                                    </button>
                                `;
                            }).join('')}</div>`}
                    </div>
                    ${renderSeatingDimensionsPanelHTML(seating, botonBase, botonInactivo)}
                </div>
            `;
        }

        function renderSeatingView() {
            if (!state.selectedGroupViewKey) return;
            const html = renderSeatingPanel(state.selectedGroupViewKey);

            const root = document.getElementById('seating-panel-root');
            if (root) root.innerHTML = html;

            const modal = document.getElementById('modal-seating');
            const modalBody = document.getElementById('modal-seating-body');
            if (modal && modalBody && !modal.classList.contains('hidden')) {
                modalBody.innerHTML = html;
            }

            refrescarOverlayApaisadoSeating();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function refrescarOverlayApaisadoSeating() {
            let root = document.getElementById('seating-landscape-overlay-root');
            if (!seatingLandscapeOpen) {
                if (root) root.innerHTML = '';
                return;
            }
            if (!root) {
                root = document.createElement('div');
                root.id = 'seating-landscape-overlay-root';
                document.body.appendChild(root);
            }
            const groupKey = state.selectedGroupViewKey;
            const seating = ensureSeatingData(groupKey);
            if (!seating) {
                root.innerHTML = '';
                return;
            }
            const { cabeceraColumnas, filasHtml, gridTemplate } = renderSeatingGridHTML(groupKey, seating, obtenerOpcionesGridSeating(seatingConsultMode));
            root.innerHTML = renderSeatingLandscapeOverlayHTML(seating, cabeceraColumnas, filasHtml, gridTemplate);
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function cancelarSeleccionSeating() {
            seatingSelection = null;
            renderSeatingView();
        }

        function abrirVistaApaisadaSeating(opciones = {}) {
            if (opciones.consulta) {
                if (!seatingLandscapeOpen) seatingLandscapeConsultaAnterior = seatingConsultMode;
                seatingConsultMode = true;
                seatingAisleMode = false;
                seatingSelection = null;
            }
            seatingLandscapeOpen = true;
            renderSeatingView();
        }

        function cerrarVistaApaisadaSeating() {
            if (!seatingLandscapeOpen) return;
            seatingLandscapeOpen = false;
            const root = document.getElementById('seating-landscape-overlay-root');
            if (root) root.innerHTML = '';
            if (seatingLandscapeConsultaAnterior !== null) {
                seatingConsultMode = seatingLandscapeConsultaAnterior;
                seatingLandscapeConsultaAnterior = null;
            }
            renderSeatingView();
        }

        function setSeatingConsultMode(activo) {
            const next = Boolean(activo);
            if (seatingConsultMode === next) return;
            seatingConsultMode = next;
            if (seatingConsultMode) seatingAisleMode = false;
            seatingSelection = null;
            seatingModeNoticeHidden = false;
            if (seatingConsultMode) {
                seatingDimsPanelOpen = false;
                seatingDimsDraftRows = null;
                seatingDimsDraftCols = null;
            }
            renderSeatingView();
        }

        function toggleSeatingPasillos() {
            seatingAisleMode = !seatingAisleMode;
            if (seatingAisleMode) seatingConsultMode = false;
            seatingSelection = null;
            seatingModeNoticeHidden = false;
            renderSeatingView();
        }

        function flipSeatingPizarra() {
            const groupKey = state.selectedGroupViewKey;
            const seating = ensureSeatingData(groupKey);
            if (!seating) return;
            seating.flip = !seating.flip;
            saveToStorage();
            renderSeatingView();
        }

        function setSeatingDimensions(rowsValue, colsValue) {
            const groupKey = state.selectedGroupViewKey;
            const seating = ensureSeatingData(groupKey);
            if (!seating) return;
            if (rowsValue !== null && rowsValue !== undefined) {
                seating.rows = clampSeatingDimension(rowsValue, 1, SEATING_MAX_ROWS, seating.rows);
            }
            if (colsValue !== null && colsValue !== undefined) {
                seating.cols = clampSeatingDimension(colsValue, 1, SEATING_MAX_COLS, seating.cols);
            }
            sanitizarSeating(groupKey);
            seatingSelection = null;
            saveToStorage();
            renderSeatingView();
        }

        function adjustSeatingDimension(kind, delta) {
            if (seatingConsultMode) return;
            const groupKey = state.selectedGroupViewKey;
            const seating = ensureSeatingData(groupKey);
            if (!seating) return;
            const paso = Number(delta) || 0;
            if (kind === 'rows') {
                setSeatingDimensions(seating.rows + paso, null);
                return;
            }
            if (kind === 'cols') {
                setSeatingDimensions(null, seating.cols + paso);
            }
        }

        function autoFillSeatingAlphabetico() {
            const groupKey = state.selectedGroupViewKey;
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating) return;
            const alumnos = getSortedStudentsCopy(roster.students || []);
            seating.seats = {};
            const bloqueadas = new Set(seating.blocked);
            let colocados = 0;
            for (let fila = 0; fila < seating.rows && colocados < alumnos.length; fila++) {
                for (let columna = 0; columna < seating.cols && colocados < alumnos.length; columna++) {
                    const clave = seatingCellKey(fila, columna);
                    if (bloqueadas.has(clave)) continue;
                    seating.seats[clave] = alumnos[colocados].id;
                    colocados++;
                }
            }
            seatingSelection = null;
            seatingAisleMode = false;
            saveToStorage();
            renderSeatingView();
            showToast(colocados === alumnos.length
                ? 'Pupitres rellenados por orden alfabético'
                : `Rellenados ${colocados} pupitres; ${alumnos.length - colocados} alumnos quedan sin asignar`);
        }

        function aplicarToqueSeating(groupKey, tocado) {
            const seating = ensureSeatingData(groupKey);
            if (!seating) return;
            if (!seatingSelection) {
                seatingSelection = tocado;
                renderSeatingView();
                return;
            }
            const previo = seatingSelection;
            seatingSelection = null;
            if (previo.kind === tocado.kind && previo.key === tocado.key) {
                renderSeatingView();
                return;
            }
            if (previo.kind === 'tray' && tocado.kind === 'tray') {
                renderSeatingView();
                return;
            }
            if (previo.kind === 'seat' && tocado.kind === 'seat') {
                const valorPrevio = seating.seats[previo.key] || null;
                const valorTocado = seating.seats[tocado.key] || null;
                if (!valorPrevio && !valorTocado) {
                    renderSeatingView();
                    return;
                }
                if (valorPrevio) seating.seats[tocado.key] = valorPrevio;
                else delete seating.seats[tocado.key];
                if (valorTocado) seating.seats[previo.key] = valorTocado;
                else delete seating.seats[previo.key];
            } else {
                const asiento = previo.kind === 'seat' ? previo : tocado;
                const bandeja = previo.kind === 'tray' ? previo : tocado;
                // El alumno de «Sin asignar» ocupa el pupitre; el ocupante anterior vuelve a la bandeja.
                seating.seats[asiento.key] = bandeja.studentId;
            }
            sanitizarSeating(groupKey);
            saveToStorage();
            renderSeatingView();
        }

        function tapSeatingCell(clave) {
            const groupKey = state.selectedGroupViewKey;
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating || !esClaveCeldaSeatingValida(clave, seating.rows, seating.cols)) return;

            if (seatingConsultMode) {
                const studentId = seating.seats[clave];
                if (studentId && obtenerAlumnoSeating(roster, studentId)) {
                    openStudentProfileModal(groupKey, studentId);
                } else {
                    showToast('Pupitre sin alumno asignado');
                }
                return;
            }
            if (seatingAisleMode) {
                const indice = seating.blocked.indexOf(clave);
                if (indice >= 0) {
                    seating.blocked.splice(indice, 1);
                } else {
                    seating.blocked.push(clave);
                    if (seating.seats[clave]) {
                        delete seating.seats[clave];
                        showToast('Alumno devuelto a «Sin asignar»');
                    }
                }
                seatingSelection = null;
                saveToStorage();
                renderSeatingView();
                return;
            }
            aplicarToqueSeating(groupKey, { kind: 'seat', key: clave, studentId: seating.seats[clave] || null });
        }

        function tapSeatingTray(studentId) {
            const groupKey = state.selectedGroupViewKey;
            const roster = state.rosters && state.rosters[groupKey];
            const seating = ensureSeatingData(groupKey);
            if (!roster || !seating || !obtenerAlumnoSeating(roster, studentId)) return;

            if (seatingConsultMode) {
                openStudentProfileModal(groupKey, studentId);
                return;
            }
            if (seatingAisleMode) {
                showToast('Desactiva «Marcar pasillos» para cambiar asientos');
                return;
            }
            aplicarToqueSeating(groupKey, { kind: 'tray', key: `tray:${studentId}`, studentId });
        }

        function openSeatingModalForSession(sessionId) {
            const session = (state.schedule || []).find(s => s.id === sessionId);
            if (!session || !session.group) {
                showToast('Esta sesión no tiene un grupo asignado');
                return;
            }
            const groupKey = typeof encontrarClaveGrupoPorNombre === 'function'
                ? encontrarClaveGrupoPorNombre(session.group)
                : session.group;
            if (!groupKey || !state.rosters || !state.rosters[groupKey]) {
                showToast(`No hay lista de alumnos para ${session.group}`);
                return;
            }

            seatingAisleMode = false;
            seatingSelection = null;
            seatingConsultMode = Object.keys(ensureSeatingData(groupKey).seats || {}).length > 0;
            cerrarSeatingActionsMenu();

            state.selectedGroupViewKey = groupKey;
            if (window.innerWidth < 640) {
                abrirVistaApaisadaSeating({ consulta: true });
                return;
            }
            const titleEl = document.getElementById('modal-seating-title');
            if (titleEl) {
                titleEl.innerHTML = `<i data-lucide="layout-grid" class="w-4 h-4 text-[#2563EB] dark:text-[#3B82F6]"></i><span>Plano del aula · ${escapeHTML(session.group)}</span>`;
            }
            openModal('modal-seating');
            renderSeatingView();
        }
