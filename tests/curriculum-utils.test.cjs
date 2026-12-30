const test = require('node:test');
const assert = require('node:assert/strict');
const CurriculumUtils = require('../curriculum-utils.js');

function materiaEjemplo() {
    return {
        meta: { comunidad: 'Murcia', etapa: 'secundaria', asignatura: 'artes-escenicas-y-danza', asignatura_nombre: 'Artes Escénicas y Danza', curso: '1' },
        competencias: [{ id: 'CCL', titulo: 'CCL · Competencia en comunicación lingüística' }],
        descriptores: [{ id: 'CCL1', competencia_id: 'CCL', descripcion: 'Desc' }],
        objetivos: [{ id: 'CE1', descripcion: 'CE desc', descriptores_ids: ['CCL1'] }],
        criterios: [{ id: 'CE1.1', objetivo_id: 'CE1', descripcion: 'Crit desc', peso: 1 }],
        bloques: [{ id: 'B1', titulo: 'A. Lenguajes escénicos' }],
        saberes: [{ id: 'B1.1', bloque_id: 'B1', descripcion: 'Saber desc', criterios_ids: ['CE1.1'] }]
    };
}

test('importa currículo de materia y normaliza estructura', () => {
    const r = CurriculumUtils.importarCurriculoMateria(materiaEjemplo(), { fileName: 'artes.json', importedAt: '2026-01-01T00:00:00.000Z' });
    assert.equal(r.ok, true);
    const c = r.curriculum;
    assert.equal(c.id, 'murcia__secundaria__artes-escenicas-y-danza__1');
    assert.equal(c.specificCompetences[0].id, 'CE1');
    assert.equal(c.evaluationCriteria[0].objetivo_id, 'CE1');
    assert.equal(c.basicKnowledge[0].bloque_id, 'B1');
    assert.equal(c.source.fileName, 'artes.json');
});

test('detecta marco estatal y rechaza como materia', () => {
    const estatal = { meta: { etapa: 'secundaria' }, competencias: [{ id: 'CCL', titulo: 'CCL' }], descriptores: [{ id: 'CCL1', competencia_id: 'CCL', descripcion: 'd' }] };
    const r = CurriculumUtils.importarCurriculoMateria(estatal);
    assert.equal(r.ok, false);
    const e = CurriculumUtils.importarMarcoEstatal(estatal);
    assert.equal(e.ok, true);
    assert.equal(e.framework.keyCompetences.length, 1);
});

test('fusiona marco estatal en currículo sin sobreescribir datos propios', () => {
    const base = CurriculumUtils.importarCurriculoMateria(materiaEjemplo()).curriculum;
    base.keyCompetences = [];
    const marco = CurriculumUtils.importarMarcoEstatal({ meta: { etapa: 'secundaria', norma: 'RD 217/2022' }, competencias: [{ id: 'STEM', titulo: 'STEM' }], descriptores: [] }).framework;
    const fused = CurriculumUtils.fusionarMarcoEstatal(base, marco);
    assert.equal(fused.keyCompetences[0].id, 'STEM');
    assert.equal(fused.stateFramework.norma, 'RD 217/2022');
});

test('normaliza progreso y resumen por grupo/currículo', () => {
    const c = CurriculumUtils.importarCurriculoMateria(materiaEjemplo()).curriculum;
    const progreso = CurriculumUtils.normalizarMapaProgreso({
        '1º eso a': {
            [c.id]: { criteria: { 'CE1.1': { status: 'done', note: 'Hecho' } }, knowledge: { 'B1.1': { status: 'in_progress' } } }
        }
    });
    const resumen = CurriculumUtils.resumenSeguimiento(c, progreso['1º eso a'][c.id]);
    assert.equal(resumen.criteria.done, 1);
    assert.equal(resumen.knowledge.inProgress, 1);
    assert.equal(resumen.knowledge.notStarted, 0);
});

test('normaliza biblioteca y descarta entradas inválidas', () => {
    const c = CurriculumUtils.importarCurriculoMateria(materiaEjemplo()).curriculum;
    const lib = CurriculumUtils.normalizarBiblioteca({ [c.id]: c, malo: { id: 'x' } });
    assert.deepEqual(Object.keys(lib), [c.id]);
});

test('resolverCurriculoSesion prioriza session.curriculumId sobre la asignación del grupo', () => {
    const biblioteca = {
        cursoA: { id: 'cursoA', label: 'Materia A' },
        cursoB: { id: 'cursoB', label: 'Materia B' }
    };
    const asignaciones = { '1ºa': 'cursoA' };
    const sesion = { id: 's1', group: '1º ESO A', curriculumId: 'cursoB' };
    const r = CurriculumUtils.resolverCurriculoSesion(sesion, biblioteca, asignaciones, () => '1ºa');
    assert.equal(r.curriculumId, 'cursoB');
    assert.equal(r.origen, 'session');
    assert.equal(r.curriculum.label, 'Materia B');
    assert.equal(r.groupKey, '1ºa');
});

test('resolverCurriculoSesion usa el currículo del grupo si la sesión no tiene currículoId', () => {
    const biblioteca = { cursoA: { id: 'cursoA', label: 'Materia A' } };
    const r = CurriculumUtils.resolverCurriculoSesion({ id: 's1', group: '1º ESO A' }, biblioteca, { '1ºa': 'cursoA' }, () => '1ºa');
    assert.equal(r.curriculumId, 'cursoA');
    assert.equal(r.origen, 'group');
});

test('resolverCurriculoSesion ignora IDs inexistentes sin borrarlos', () => {
    const biblioteca = { cursoA: { id: 'cursoA', label: 'Materia A' } };
    const asignaciones = { '1ºa': 'cursoInexistente' };
    const sesionFallback = { id: 's1', group: '1º ESO A', curriculumId: 'borrado' };
    const r1 = CurriculumUtils.resolverCurriculoSesion(sesionFallback, { cursoA: biblioteca.cursoA }, { '1ºa': 'cursoA' }, () => '1ºa');
    assert.equal(r1.curriculumId, 'cursoA');
    assert.equal(r1.origen, 'group');
    assert.equal(sesionFallback.curriculumId, 'borrado');

    const r2 = CurriculumUtils.resolverCurriculoSesion(sesionFallback, biblioteca, asignaciones, () => '1ºa');
    assert.equal(r2.curriculum, null);
    assert.equal(r2.curriculumId, '');
    assert.equal(sesionFallback.curriculumId, 'borrado');
    assert.equal(asignaciones['1ºa'], 'cursoInexistente');
});
