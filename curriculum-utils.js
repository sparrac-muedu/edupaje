/*
 * Utilidades puras de currículo LOMLOE para EduPaje.
 * No acceden a DOM, almacenamiento ni estado global de la app.
 * Formato pensado para fase A (seguimiento manual) y ampliable a fase B (vínculos).
 */
(function (global) {
    'use strict';

    const ESTADOS_SEGUIMIENTO = ['not_started', 'in_progress', 'done'];
    const ESTADO_SEGUIMIENTO_DEFECTO = 'not_started';

    function esObjetoPlano(valor) {
        return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
    }

    function texto(valor) {
        return typeof valor === 'string' ? valor.trim() : '';
    }

    function textoLargo(valor) {
        return typeof valor === 'string' ? valor.trim() : '';
    }

    function slug(valor) {
        return texto(valor)
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 80);
    }

    function uniq(arr) {
        const out = [];
        (Array.isArray(arr) ? arr : []).forEach(v => {
            const s = texto(v);
            if (s && !out.includes(s)) out.push(s);
        });
        return out;
    }

    function normalizarEstadoSeguimiento(valor) {
        return ESTADOS_SEGUIMIENTO.includes(valor) ? valor : ESTADO_SEGUIMIENTO_DEFECTO;
    }

    function normalizarEntradaSeguimiento(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const status = normalizarEstadoSeguimiento(src.status);
        const note = textoLargo(src.note);
        const updatedAt = texto(src.updatedAt);
        const entrada = { status };
        if (note) entrada.note = note.slice(0, 500);
        if (updatedAt) entrada.updatedAt = updatedAt;
        return entrada;
    }

    function normalizarMapaSeguimiento(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const out = {};
        Object.keys(src).forEach(id => {
            const key = texto(id);
            if (!key) return;
            out[key] = normalizarEntradaSeguimiento(src[id]);
        });
        return out;
    }

    function normalizarProgresoCurriculo(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        return {
            criteria: normalizarMapaSeguimiento(src.criteria),
            knowledge: normalizarMapaSeguimiento(src.knowledge)
        };
    }

    function normalizarProgresoGrupo(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const out = {};
        Object.keys(src).forEach(curriculumId => {
            const id = texto(curriculumId);
            if (!id) return;
            out[id] = normalizarProgresoCurriculo(src[id]);
        });
        return out;
    }

    function normalizarMapaProgreso(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const out = {};
        Object.keys(src).forEach(groupKey => {
            const key = texto(groupKey).toLowerCase();
            if (!key) return;
            out[key] = normalizarProgresoGrupo(src[groupKey]);
        });
        return out;
    }

    function normalizarAsignaciones(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const out = {};
        Object.keys(src).forEach(groupKey => {
            const key = texto(groupKey).toLowerCase();
            const curriculumId = texto(src[groupKey]);
            if (key && curriculumId) out[key] = curriculumId;
        });
        return out;
    }

    function etiquetaCurriculo(meta) {
        const m = esObjetoPlano(meta) ? meta : {};
        const partes = [texto(m.asignatura_nombre) || texto(m.asignatura), texto(m.curso) ? `${texto(m.curso)}º` : '', texto(m.comunidad), texto(m.etapa)].filter(Boolean);
        return partes.join(' · ') || 'Currículo importado';
    }

    function idCurriculo(meta, origen) {
        const m = esObjetoPlano(meta) ? meta : {};
        const base = [m.comunidad || 'estatal', m.etapa, m.asignatura, m.curso].map(slug).filter(Boolean).join('__');
        if (base) return base;
        const nombre = slug(origen && origen.fileName);
        return nombre || `curriculo-${Date.now()}`;
    }

    function normalizarCompetenciaClave(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        return { id, titulo: texto(src.titulo) || id, descripcion: textoLargo(src.descripcion) };
    }

    function normalizarDescriptor(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        return {
            id,
            competencia_id: texto(src.competencia_id),
            descripcion: textoLargo(src.descripcion)
        };
    }

    function normalizarCompetenciaEspecifica(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        return {
            id,
            descripcion: textoLargo(src.descripcion),
            descriptores_ids: uniq(src.descriptores_ids)
        };
    }

    function normalizarCriterio(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        const pesoNum = Number(src.peso);
        return {
            id,
            objetivo_id: texto(src.objetivo_id),
            descripcion: textoLargo(src.descripcion),
            peso: Number.isFinite(pesoNum) && pesoNum > 0 ? pesoNum : 1
        };
    }

    function normalizarBloque(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        return { id, titulo: texto(src.titulo) || id };
    }

    function normalizarSaber(item) {
        const src = esObjetoPlano(item) ? item : {};
        const id = texto(src.id);
        if (!id) return null;
        return {
            id,
            bloque_id: texto(src.bloque_id),
            descripcion: textoLargo(src.descripcion),
            criterios_ids: uniq(src.criterios_ids)
        };
    }

    function dedupePorId(items) {
        const out = [];
        const seen = new Set();
        (Array.isArray(items) ? items : []).forEach(item => {
            if (!item || !item.id || seen.has(item.id)) return;
            seen.add(item.id);
            out.push(item);
        });
        return out;
    }

    function detectarTipoCurriculo(obj) {
        const src = esObjetoPlano(obj) ? obj : {};
        const meta = esObjetoPlano(src.meta) ? src.meta : {};
        const tieneMateria = !!(meta.asignatura || meta.asignatura_nombre || Array.isArray(src.objetivos) || Array.isArray(src.criterios) || Array.isArray(src.saberes));
        const pareceEstatal = !meta.comunidad && Array.isArray(src.competencias) && Array.isArray(src.descriptores) && !Array.isArray(src.objetivos) && !Array.isArray(src.saberes);
        if (pareceEstatal) return 'state_framework';
        if (tieneMateria) return 'subject_curriculum';
        if (Array.isArray(src.competencias) || Array.isArray(src.descriptores)) return 'state_framework';
        return 'unknown';
    }

    function importarCurriculoMateria(obj, origen) {
        const src = esObjetoPlano(obj) ? obj : null;
        if (!src) return { ok: false, error: 'El archivo JSON no contiene un objeto válido.' };
        const tipo = detectarTipoCurriculo(src);
        if (tipo === 'state_framework') return { ok: false, error: 'Este JSON parece un marco estatal (competencias/descriptores), no un currículo de materia.' };
        const objetivos = dedupePorId((Array.isArray(src.objetivos) ? src.objetivos : []).map(normalizarCompetenciaEspecifica).filter(Boolean));
        const criterios = dedupePorId((Array.isArray(src.criterios) ? src.criterios : []).map(normalizarCriterio).filter(Boolean));
        const bloques = dedupePorId((Array.isArray(src.bloques) ? src.bloques : []).map(normalizarBloque).filter(Boolean));
        const saberes = dedupePorId((Array.isArray(src.saberes) ? src.saberes : []).map(normalizarSaber).filter(Boolean));
        if (objetivos.length === 0 && criterios.length === 0 && saberes.length === 0) {
            return { ok: false, error: 'El JSON no contiene competencias específicas, criterios ni saberes reconocibles.' };
        }
        const meta = esObjetoPlano(src.meta) ? { ...src.meta } : {};
        const curriculumId = idCurriculo(meta, origen);
        const curriculum = {
            id: curriculumId,
            type: 'subject',
            label: etiquetaCurriculo(meta),
            meta: {
                comunidad: texto(meta.comunidad),
                etapa: texto(meta.etapa),
                asignatura: texto(meta.asignatura),
                asignatura_nombre: texto(meta.asignatura_nombre),
                curso: texto(meta.curso),
                ciclo_origen: texto(meta.ciclo_origen),
                fuente: texto(meta.fuente),
                generado: texto(meta.generado),
                norma: texto(meta.norma)
            },
            source: {
                fileName: texto(origen && origen.fileName),
                importedAt: texto(origen && origen.importedAt) || new Date().toISOString()
            },
            keyCompetences: dedupePorId((Array.isArray(src.competencias) ? src.competencias : []).map(normalizarCompetenciaClave).filter(Boolean)),
            descriptors: dedupePorId((Array.isArray(src.descriptores) ? src.descriptores : []).map(normalizarDescriptor).filter(Boolean)),
            specificCompetences: objetivos,
            evaluationCriteria: criterios,
            knowledgeBlocks: bloques,
            basicKnowledge: saberes
        };
        return { ok: true, curriculum };
    }

    function importarMarcoEstatal(obj, origen) {
        const src = esObjetoPlano(obj) ? obj : null;
        if (!src) return { ok: false, error: 'El archivo JSON no contiene un objeto válido.' };
        const competencias = dedupePorId((Array.isArray(src.competencias) ? src.competencias : []).map(normalizarCompetenciaClave).filter(Boolean));
        const descriptores = dedupePorId((Array.isArray(src.descriptores) ? src.descriptores : []).map(normalizarDescriptor).filter(Boolean));
        if (competencias.length === 0 && descriptores.length === 0) {
            return { ok: false, error: 'El JSON estatal no contiene competencias ni descriptores reconocibles.' };
        }
        const meta = esObjetoPlano(src.meta) ? src.meta : {};
        return {
            ok: true,
            framework: {
                id: `estatal__${slug(meta.etapa) || 'marco'}`,
                type: 'state_framework',
                label: `Marco estatal · ${texto(meta.etapa) || 'etapa'}`,
                meta: {
                    etapa: texto(meta.etapa),
                    fuente: texto(meta.fuente),
                    norma: texto(meta.norma),
                    generado: texto(meta.generado)
                },
                source: {
                    fileName: texto(origen && origen.fileName),
                    importedAt: texto(origen && origen.importedAt) || new Date().toISOString()
                },
                keyCompetences: competencias,
                descriptors: descriptores
            }
        };
    }

    function fusionarMarcoEstatal(curriculum, framework) {
        const base = esObjetoPlano(curriculum) ? JSON.parse(JSON.stringify(curriculum)) : null;
        const marco = esObjetoPlano(framework) ? framework : null;
        if (!base) return base;
        if (!marco) return base;
        if ((!Array.isArray(base.keyCompetences) || base.keyCompetences.length === 0) && Array.isArray(marco.keyCompetences)) {
            base.keyCompetences = JSON.parse(JSON.stringify(marco.keyCompetences));
        }
        if ((!Array.isArray(base.descriptors) || base.descriptors.length === 0) && Array.isArray(marco.descriptors)) {
            base.descriptors = JSON.parse(JSON.stringify(marco.descriptors));
        }
        base.stateFramework = {
            id: texto(marco.id),
            label: texto(marco.label),
            etapa: texto(marco.meta && marco.meta.etapa),
            norma: texto(marco.meta && marco.meta.norma),
            fileName: texto(marco.source && marco.source.fileName)
        };
        return base;
    }

    function normalizarCurriculoImportado(curriculum) {
        const src = esObjetoPlano(curriculum) ? curriculum : null;
        if (!src) return null;
        const id = texto(src.id) || idCurriculo(src.meta, src.source);
        const normalized = {
            id,
            type: 'subject',
            label: texto(src.label) || etiquetaCurriculo(src.meta),
            meta: esObjetoPlano(src.meta) ? {
                comunidad: texto(src.meta.comunidad),
                etapa: texto(src.meta.etapa),
                asignatura: texto(src.meta.asignatura),
                asignatura_nombre: texto(src.meta.asignatura_nombre),
                curso: texto(src.meta.curso),
                ciclo_origen: texto(src.meta.ciclo_origen),
                fuente: texto(src.meta.fuente),
                generado: texto(src.meta.generado),
                norma: texto(src.meta.norma)
            } : {},
            source: esObjetoPlano(src.source) ? {
                fileName: texto(src.source.fileName),
                importedAt: texto(src.source.importedAt)
            } : { fileName: '', importedAt: '' },
            keyCompetences: dedupePorId((Array.isArray(src.keyCompetences) ? src.keyCompetences : []).map(normalizarCompetenciaClave).filter(Boolean)),
            descriptors: dedupePorId((Array.isArray(src.descriptors) ? src.descriptors : []).map(normalizarDescriptor).filter(Boolean)),
            specificCompetences: dedupePorId((Array.isArray(src.specificCompetences) ? src.specificCompetences : []).map(normalizarCompetenciaEspecifica).filter(Boolean)),
            evaluationCriteria: dedupePorId((Array.isArray(src.evaluationCriteria) ? src.evaluationCriteria : []).map(normalizarCriterio).filter(Boolean)),
            knowledgeBlocks: dedupePorId((Array.isArray(src.knowledgeBlocks) ? src.knowledgeBlocks : []).map(normalizarBloque).filter(Boolean)),
            basicKnowledge: dedupePorId((Array.isArray(src.basicKnowledge) ? src.basicKnowledge : []).map(normalizarSaber).filter(Boolean))
        };
        if (esObjetoPlano(src.stateFramework)) {
            normalized.stateFramework = {
                id: texto(src.stateFramework.id),
                label: texto(src.stateFramework.label),
                etapa: texto(src.stateFramework.etapa),
                norma: texto(src.stateFramework.norma),
                fileName: texto(src.stateFramework.fileName)
            };
        }
        if (normalized.specificCompetences.length === 0 && normalized.evaluationCriteria.length === 0 && normalized.basicKnowledge.length === 0) return null;
        return normalized;
    }

    function normalizarBiblioteca(valor) {
        const src = esObjetoPlano(valor) ? valor : {};
        const out = {};
        Object.keys(src).forEach(id => {
            const item = normalizarCurriculoImportado(src[id]);
            if (!item) return;
            out[item.id] = item;
        });
        return out;
    }

    function resolverCurriculoSesion(session, curriculumLibrary, curriculumAssignments, resolverGrupoKey) {
        const sesion = esObjetoPlano(session) ? session : {};
        const biblioteca = esObjetoPlano(curriculumLibrary) ? curriculumLibrary : {};
        const asignaciones = esObjetoPlano(curriculumAssignments) ? curriculumAssignments : {};

        let groupKey = '';
        if (sesion.group && typeof resolverGrupoKey === 'function') {
            groupKey = texto(resolverGrupoKey(sesion.group)).toLowerCase();
        }
        if (!groupKey && sesion.group) groupKey = String(sesion.group).trim().toLowerCase();

        const propioId = texto(sesion.curriculumId);
        if (propioId && biblioteca[propioId]) {
            return { curriculumId: propioId, curriculum: biblioteca[propioId], origen: 'session', groupKey };
        }

        const asignadoId = groupKey ? texto(asignaciones[groupKey]) : '';
        if (asignadoId && biblioteca[asignadoId]) {
            return { curriculumId: asignadoId, curriculum: biblioteca[asignadoId], origen: 'group', groupKey };
        }

        return { curriculumId: '', curriculum: null, origen: '', groupKey };
    }

    function resumenSeguimiento(curriculum, progress) {
        const cur = esObjetoPlano(curriculum) ? curriculum : {};
        const prog = normalizarProgresoCurriculo(progress);
        const contar = (items, mapa) => {
            const total = Array.isArray(items) ? items.length : 0;
            let done = 0;
            let inProgress = 0;
            (Array.isArray(items) ? items : []).forEach(item => {
                const st = normalizarEstadoSeguimiento((mapa[item.id] || {}).status);
                if (st === 'done') done += 1;
                else if (st === 'in_progress') inProgress += 1;
            });
            return { total, done, inProgress, notStarted: Math.max(0, total - done - inProgress) };
        };
        const criteria = contar(cur.evaluationCriteria, prog.criteria);
        const knowledge = contar(cur.basicKnowledge, prog.knowledge);
        return { criteria, knowledge };
    }

    const api = {
        ESTADOS_SEGUIMIENTO,
        ESTADO_SEGUIMIENTO_DEFECTO,
        esObjetoPlano,
        normalizarEstadoSeguimiento,
        normalizarProgresoCurriculo,
        normalizarProgresoGrupo,
        normalizarMapaProgreso,
        normalizarAsignaciones,
        normalizarBiblioteca,
        normalizarCurriculoImportado,
        detectarTipoCurriculo,
        importarCurriculoMateria,
        importarMarcoEstatal,
        fusionarMarcoEstatal,
        resolverCurriculoSesion,
        resumenSeguimiento
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    global.CurriculumUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
