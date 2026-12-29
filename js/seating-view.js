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

        function renderSeatingBarraPizarra(seating, botonBase, botonInactivo) {
            return `
                <div class="flex justify-center">
                    <button type="button" onclick="flipSeatingPizarra()" title="Alternar posición de la pizarra" aria-label="Alternar posición de la pizarra" class="${botonBase} ${botonInactivo} tracking-[0.15em]">
                        <span>PIZARRA</span>
                        <i data-lucide="arrow-up-down" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            `;
        }

        function renderSeatingCeldaHTML(groupKey, seating, fila, columna) {
            const clave = seatingCellKey(fila, columna);
            const bloqueada = seating.blocked.includes(clave);
            const studentId = bloqueada ? null : (seating.seats[clave] || null);
            const stu = studentId ? obtenerAlumnoSeating(state.rosters[groupKey], studentId) : null;
            const seleccionada = Boolean(seatingSelection && seatingSelection.kind === 'seat' && seatingSelection.key === clave);
            const base = 'h-16 sm:h-20 rounded-xl border transition-all flex flex-col items-center justify-center gap-0.5 p-1 text-center';

            if (bloqueada) {
                return `
                    <button type="button" onclick="tapSeatingCell(${valorJSParaAtributo(clave)})" title="Pasillo · toca para quitar" aria-label="Pasillo, fila ${fila + 1}, puesto ${columna + 1}" class="${base} border-dashed border-[#CBD5E1] dark:border-[#2B303A] bg-[#F1F5F9]/60 dark:bg-[#0B0E13] text-slate-400 dark:text-gray-600 hover:border-amber-400 cursor-pointer">
                        <span class="text-[9px] font-semibold uppercase tracking-wider">Pasillo</span>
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
                    : 'border-dashed border-[#CBD5E1] dark:border-[#2B303A] text-slate-400 dark:text-gray-500 hover:border-[#3B82F6]');
            return `
                <button type="button" onclick="tapSeatingCell(${valorJSParaAtributo(clave)})" title="${seatingAisleMode ? 'Marcar como pasillo' : 'Pupitre libre'}" aria-label="Pupitre libre, fila ${fila + 1}, puesto ${columna + 1}" class="${base} ${estiloLibre} cursor-pointer">
                    <span class="text-[10px] font-semibold">${seatingAisleMode ? '+ Pasillo' : 'Libre'}</span>
                </button>
            `;
        }

        function renderSeatingPanel(groupKey) {
            const roster = state.rosters && state.rosters[groupKey];
            if (!roster) return '';
            const seating = ensureSeatingData(groupKey);
            if (seatingActiveGroupKey !== groupKey) {
                seatingActiveGroupKey = groupKey;
                seatingSelection = null;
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
            const botonBase = 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all inline-flex items-center gap-1.5';
            const botonInactivo = 'bg-[#F8FAFC] dark:bg-[#090A0C] border-[#E2E8F0] dark:border-[#1E222A] text-[#475569] dark:text-gray-300 hover:text-[#0F172A] dark:hover:text-white';

            let estadoTexto = 'Toca dos pupitres (o un alumno de «Sin asignar») para intercambiarlos.';
            let estadoClase = 'text-[#475569] dark:text-gray-400';
            if (seatingConsultMode) {
                estadoTexto = 'Modo consulta: toca un pupitre o un alumno para abrir su ficha.';
                estadoClase = 'text-emerald-700 dark:text-emerald-300';
            } else if (seatingAisleMode) {
                estadoTexto = 'Marcar pasillos: toca una celda para añadir o quitar un pasillo. Si estaba ocupada, el alumno vuelve a «Sin asignar».';
                estadoClase = 'text-amber-700 dark:text-amber-300';
            } else if (seatingSelection) {
                estadoTexto = `Seleccionado: <strong>${escapeHTML(descripcionSeleccionSeating(groupKey))}</strong> · toca otro destino para intercambiar.`;
                estadoClase = 'text-[#2563EB] dark:text-[#60A5FA]';
            }

            const cabeceraColumnas = `<span class="w-5 shrink-0"></span>`
                + Array.from({ length: seating.cols }, (_, c) => `<span class="text-center text-[10px] font-semibold text-[#64748B] dark:text-gray-500">P${c + 1}</span>`).join('');
            const indicesFilas = Array.from({ length: seating.rows }, (_, r) => r);
            if (seating.flip) indicesFilas.reverse();

            const filasHtml = indicesFilas.map(r => {
                const celdas = Array.from({ length: seating.cols }, (_, c) => renderSeatingCeldaHTML(groupKey, seating, r, c)).join('');
                return `
                    <div class="flex items-stretch gap-1.5">
                        <span class="w-5 shrink-0 flex items-center justify-center text-[10px] font-bold text-[#64748B] dark:text-gray-500">${r + 1}</span>
                        <div class="grid flex-1 gap-1.5" style="grid-template-columns: repeat(${seating.cols}, minmax(76px, 1fr));">${celdas}</div>
                    </div>
                `;
            }).join('');
            const pizarraHtml = renderSeatingBarraPizarra(seating, botonBase, botonInactivo);

            return `
                <div class="bg-white dark:bg-[#111317] border border-[#E2E8F0] dark:border-[#1E222A] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h3 class="text-sm font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                                <i data-lucide="layout-grid" class="w-4 h-4 text-[#2563EB] dark:text-[#3B82F6]"></i>
                                <span>Plano del aula</span>
                            </h3>
                            <p class="text-[11px] text-[#475569] dark:text-gray-400 mt-0.5">Organiza los pupitres de ${escapeHTML(roster.label || groupKey)} sin modificar las fichas del alumnado.</p>
                        </div>
                        <span class="text-[11px] font-semibold px-2 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-[#60A5FA]">${asignados}/${celdasUtiles} pupitres · ${sinAsignar.length} sin asignar</span>
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                        <label class="flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-gray-300">
                            <span>Filas</span>
                            <input type="number" min="1" max="${SEATING_MAX_ROWS}" value="${seating.rows}" onchange="setSeatingDimensions(this.value, null)" aria-label="Número de filas" class="w-14 bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                        </label>
                        <label class="flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-gray-300">
                            <span>Columnas</span>
                            <input type="number" min="1" max="${SEATING_MAX_COLS}" value="${seating.cols}" onchange="setSeatingDimensions(null, this.value)" aria-label="Número de columnas" class="w-14 bg-[#F8FAFC] dark:bg-[#090A0C] border border-[#E2E8F0] dark:border-[#1E222A] rounded-lg px-2 py-1 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]">
                        </label>
                        <button type="button" onclick="autoFillSeatingAlphabetico()" class="${botonBase} bg-[#2563EB] hover:bg-blue-700 border-[#2563EB] text-white">
                            <i data-lucide="arrow-down-a-z" class="w-3.5 h-3.5"></i>
                            <span>Rellenar alfabético</span>
                        </button>
                        <button type="button" onclick="toggleSeatingPasillos()" class="${botonBase} ${seatingAisleMode ? 'bg-amber-500 border-amber-500 text-white' : botonInactivo}">
                            <i data-lucide="footprints" class="w-3.5 h-3.5"></i>
                            <span>Marcar pasillos</span>
                        </button>
                        <button type="button" onclick="toggleSeatingConsulta()" class="${botonBase} ${seatingConsultMode ? 'bg-[#16A34A] border-[#16A34A] text-white' : botonInactivo}">
                            <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                            <span>Modo consulta</span>
                        </button>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] ${estadoClase}">
                        <span>${estadoTexto}</span>
                        ${seatingSelection ? `<button type="button" onclick="cancelarSeleccionSeating()" class="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline">Cancelar selección</button>` : ''}
                    </div>

                    ${seating.flip ? '' : pizarraHtml}
                    <div class="overflow-x-auto pb-1">
                        <div class="min-w-max space-y-1.5">
                            <div class="grid gap-1.5" style="grid-template-columns: 1.25rem repeat(${seating.cols}, minmax(76px, 1fr));">${cabeceraColumnas}</div>
                            ${filasHtml}
                        </div>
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
        
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function cancelarSeleccionSeating() {
            seatingSelection = null;
            renderSeatingView();
        }

        function toggleSeatingConsulta() {
            seatingConsultMode = !seatingConsultMode;
            if (seatingConsultMode) seatingAisleMode = false;
            seatingSelection = null;
            renderSeatingView();
        }

        function toggleSeatingPasillos() {
            seatingAisleMode = !seatingAisleMode;
            if (seatingAisleMode) seatingConsultMode = false;
            seatingSelection = null;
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
        
            state.selectedGroupViewKey = groupKey;
            const titleEl = document.getElementById('modal-seating-title');
            if (titleEl) {
                titleEl.innerHTML = `<i data-lucide="layout-grid" class="w-4 h-4 text-[#2563EB] dark:text-[#3B82F6]"></i><span>Plano del aula · ${escapeHTML(session.group)}</span>`;
            }
            openModal('modal-seating');
            renderSeatingView();
        }
