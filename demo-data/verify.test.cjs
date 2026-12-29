/*
 * Verificación del conjunto de datos de demostración de EduPaje.
 * Se ejecuta con: node --test demo-data/verify.test.cjs
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');

const BackupUtils = require('../backup-utils.js');
const GradeEngine = require('../grade-engine.js');
const GradeIntegrity = require('../grade-integrity.js');
const PendingTaskUtils = require('../pending-task-utils.js');
const ScheduleUtils = require('../schedule-utils.js');
const StudentUtils = require('../student-utils.js');

const CARPETA = __dirname;
const RAIZ = path.resolve(CARPETA, '..');
const BACKUP_JSON = path.join(CARPETA, 'backup.json');
const ZIP_FOTOS = path.join(CARPETA, 'photos.zip');
const CARPETA_FOTOS = path.join(CARPETA, 'photos');

function cargarScriptsAplicacion(contexto) {
    const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
    let encontrados = 0;
    for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
        const srcMatch = m[1].match(/\bsrc=["']([^"']+)["']/);
        if (srcMatch) {
            const src = srcMatch[1];
            // Las utilidades puras y vendor ya se inyectan en el contexto; se cargan los módulos js/ en orden.
            if (!src.startsWith('./js/')) continue;
            const ruta = path.join(RAIZ, src);
            vm.runInContext(fs.readFileSync(ruta, 'utf8'), contexto, { filename: src });
            encontrados++;
        } else if (m[2].trim().length > 0) {
            vm.runInContext(m[2], contexto, { filename: 'index.html (script inline)' });
            encontrados++;
        }
    }
    assert.ok(encontrados > 0, 'No se encontraron scripts de aplicación en index.html');
}

function crearContextoAplicacion() {
    const almacen = new Map();
    const localStorage = {
        getItem: clave => (almacen.has(clave) ? almacen.get(clave) : null),
        setItem: (clave, valor) => { almacen.set(clave, String(valor)); },
        removeItem: clave => { almacen.delete(clave); },
        clear: () => { almacen.clear(); },
        key: idx => [...almacen.keys()][idx] ?? null,
        get length() { return almacen.size; }
    };

    const registro = { confirmaciones: [], toasts: [] };
    const contexto = {
        console,
        localStorage,
        BackupUtils,
        GradeEngine,
        GradeIntegrity,
        PendingTaskUtils,
        ScheduleUtils,
        AppointmentUtils: require('../appointment-utils.js'),
        StudentUtils,
        __registro: registro,
        confirm: mensaje => { registro.confirmaciones.push(mensaje); return true; },
        document: { addEventListener: () => {}, getElementById: () => null, querySelectorAll: () => [], body: {} },
        addEventListener: () => {},
        FileReader: class {
            readAsText(archivo) {
                this.result = archivo._texto;
                this.onload({ target: { result: this.result } });
            }
        }
    };
    contexto.window = contexto;

    vm.createContext(contexto);
    cargarScriptsAplicacion(contexto);
    // Las declaraciones de función de los scripts sustituyen a los stubs del contexto:
    // se reasignan tras cargar el script para aislar la lógica de importación del DOM.
    vm.runInContext(`
        showToast = mensaje => __registro.toasts.push(mensaje);
        updateSaveStatusUI = () => {};
        applyTheme = () => {};
        applySidebarCollapsedState = () => {};
        closeModal = () => {};
        updateUI = () => {};
    `, contexto);
    return { contexto, almacen, registro };
}

function tablaCrc32() {
    const tabla = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        tabla[n] = c >>> 0;
    }
    return tabla;
}

const TABLA_CRC = tablaCrc32();

function crc32(buffer) {
    let crc = 0xFFFFFFFF;
    for (const byte of buffer) crc = TABLA_CRC[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function leerZip(buffer) {
    let offsetEocd = -1;
    for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
        if (buffer.readUInt32LE(i) === 0x06054B50) { offsetEocd = i; break; }
    }
    assert.notEqual(offsetEocd, -1, 'No se encontró el registro EOF del ZIP');

    const entradas = buffer.readUInt16LE(offsetEocd + 10);
    const tamanoCentral = buffer.readUInt32LE(offsetEocd + 12);
    const offsetCentral = buffer.readUInt32LE(offsetEocd + 16);
    assert.equal(buffer.readUInt16LE(offsetEocd + 8), entradas, 'Recuento inconsistente en el ZIP');

    const resultados = new Map();
    let puntero = offsetCentral;
    for (let i = 0; i < entradas; i++) {
        assert.equal(buffer.readUInt32LE(puntero), 0x02014B50, 'Cabecera central inválida');
        const metodo = buffer.readUInt16LE(puntero + 10);
        const crcEsperado = buffer.readUInt32LE(puntero + 16);
        const tamComprimido = buffer.readUInt32LE(puntero + 20);
        const nombreLen = buffer.readUInt16LE(puntero + 28);
        const extraLen = buffer.readUInt16LE(puntero + 30);
        const comentarioLen = buffer.readUInt16LE(puntero + 32);
        const offsetLocal = buffer.readUInt32LE(puntero + 42);
        const nombre = buffer.toString('utf8', puntero + 46, puntero + 46 + nombreLen);

        assert.equal(buffer.readUInt32LE(offsetLocal), 0x04034B50, `Cabecera local inválida para ${nombre}`);
        const localNombreLen = buffer.readUInt16LE(offsetLocal + 26);
        const localExtraLen = buffer.readUInt16LE(offsetLocal + 28);
        const inicioDatos = offsetLocal + 30 + localNombreLen + localExtraLen;
        const comprimidos = buffer.subarray(inicioDatos, inicioDatos + tamComprimido);
        const datos = metodo === 0 ? comprimidos : zlib.inflateRawSync(comprimidos);
        assert.equal(crc32(datos), crcEsperado, `CRC inválido para ${nombre}`);
        assert.ok(!resultados.has(nombre), `Entrada duplicada en el ZIP: ${nombre}`);
        resultados.set(nombre, datos);

        puntero += 46 + nombreLen + extraLen + comentarioLen;
    }
    assert.equal(puntero, offsetCentral + tamanoCentral, 'El directorio central no coincide con el EOF');
    return resultados;
}

function dimensionesJpeg(buffer) {
    assert.ok(buffer.length > 4 && buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF, 'No es un JPEG válido');
    let i = 2;
    while (i + 9 < buffer.length) {
        if (buffer[i] !== 0xFF) { i++; continue; }
        const marcador = buffer[i + 1];
        if (marcador === 0xD9 || marcador === 0xDA) break;
        const longitud = buffer.readUInt16BE(i + 2);
        if ([0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF].includes(marcador)) {
            return { alto: buffer.readUInt16BE(i + 5), ancho: buffer.readUInt16BE(i + 7) };
        }
        i += 2 + longitud;
    }
    throw new Error('No se encontró el marcador SOF de dimensiones en el JPEG');
}

function nresDelBackup(datos) {
    return Object.values(datos.rosters).flatMap(grupo => grupo.students.map(stu => String(stu.nre).trim()));
}

test('backup.json se importa por el código real de validación e importación de la aplicación', () => {
    const texto = fs.readFileSync(BACKUP_JSON, 'utf8');
    const crudo = JSON.parse(texto);
    const { contexto, almacen, registro } = crearContextoAplicacion();

    const preparada = BackupUtils.prepararCopiaParaValidar(crudo);
    assert.equal(preparada.motivo, '', 'prepararCopiaParaValidar rechazó el backup');
    assert.equal(BackupUtils.validarCopiaSeguridad(preparada.datos), '', 'validarCopiaSeguridad rechazó el backup');

    contexto.importBackupJSON({ target: { files: [{ _texto: texto }], value: 'backup.json' } });

    assert.equal(registro.confirmaciones.length, 1, 'importBackupJSON no pidió confirmación');
    assert.ok(registro.confirmaciones[0].includes(BackupUtils.describirCopiaSeguridad(crudo)));
    assert.ok(!registro.toasts.some(t => t.includes('Importación rechazada')),
        `La importación fue rechazada: ${registro.toasts.join(' | ')}`);
    assert.equal(almacen.get('edupaje_rosters'), JSON.stringify(crudo.rosters), 'El alumnado guardado difiere del importado');

    // Las estructuras creadas dentro del VM pertenecen a otro realm: se copian al realm local
    // antes de compararlas con assert.deepEqual.
    const clonLocal = valor => JSON.parse(JSON.stringify(valor));
    const state = clonLocal(vm.runInContext('state', contexto));
    const grupoKeysValidos = clonLocal(vm.runInContext('getAllTeachingGroups().map(g => g.key)', contexto));
    assert.deepEqual(grupoKeysValidos.slice().sort(), Object.keys(crudo.rosters).slice().sort());

    // Integridad de calificaciones: el saneado de grade-integrity.js no elimina nada y es idempotente.
    const saneado = clonLocal(GradeIntegrity.saneizarDatosCalificaciones(state, grupoKeysValidos));
    const stateCalif = clonLocal({
        gradeActivities: state.gradeActivities,
        gradeValues: state.gradeValues,
        gradeConfigs: state.gradeConfigs
    });
    assert.deepEqual(saneado.gradeActivities, stateCalif.gradeActivities, 'Actividades alteradas por saneizarDatosCalificaciones');
    assert.deepEqual(saneado.gradeValues, stateCalif.gradeValues, 'Valores alteradas por saneizarDatosCalificaciones');
    assert.deepEqual(saneado.gradeConfigs, stateCalif.gradeConfigs, 'Configs alteradas por saneizarDatosCalificaciones');
    // Idempotencia del saneado.
    assert.deepEqual(clonLocal(GradeIntegrity.saneizarDatosCalificaciones(saneado, grupoKeysValidos)), saneado);

    const nres = [];
    Object.entries(state.rosters).forEach(([groupKey, roster]) => {
        assert.equal(roster.students.length, 8, `El grupo ${groupKey} no tiene 8 alumnos`);
        roster.students.forEach(stu => {
            assert.match(stu.nre, /^\d{7}$/, `NRE no ASCII de 7 dígitos: ${stu.nre}`);
            assert.ok(stu.name.trim().length > 3, `Nombre inválido: ${stu.name}`);
            assert.match(stu.birthDate, /^(19|20)\d{2}-\d{2}-\d{2}$/, `Fecha de nacimiento no plausible: ${stu.birthDate}`);
            assert.equal(stu.absences, Object.values(stu.daily).filter(v => v === 'F').length);
            assert.equal(stu.delays, Object.values(stu.daily).filter(v => v === 'R').length);
            nres.push(stu.nre);
            const resultado = GradeEngine.calcularResultados({
                config: state.gradeConfigs[groupKey],
                activities: state.gradeActivities.filter(a => a.groupKey === groupKey),
                values: state.gradeValues,
                studentId: stu.id
            });
            assert.equal(resultado.estadoGeneral, 'completa', `Calificaciones incompletas para ${stu.name}`);
        });
    });
    assert.equal(nres.length, 24);
    assert.equal(new Set(nres).size, 24, 'Hay NRE repetidos');
    assert.deepEqual(nres.slice().sort(), Array.from({ length: 24 }, (_, i) => String(9000001 + i)), 'Los NRE no son correlativos');

    // Horario sin solapamientos por día.
    const porDia = new Map();
    state.schedule.forEach(franja => {
        assert.ok(ScheduleUtils.timeToMinutes(franja.end) > ScheduleUtils.timeToMinutes(franja.start));
        const lista = porDia.get(franja.day) || [];
        lista.push(franja);
        porDia.set(franja.day, lista);
    });
    for (const [day, franjas] of porDia) {
        const ordenadas = franjas.slice().sort((a, b) => ScheduleUtils.timeToMinutes(a.start) - ScheduleUtils.timeToMinutes(b.start));
        for (let i = 1; i < ordenadas.length; i++) {
            assert.ok(ScheduleUtils.timeToMinutes(ordenadas[i - 1].end) <= ScheduleUtils.timeToMinutes(ordenadas[i].start),
                `Solapamiento de franjas el ${day}`);
        }
    }

    // Reconstrucción del payload exportado tras la importación (idempotencia de la migración).
    const reexportado = BackupUtils.construirPayloadExportacion(state, crudo.exportedAt);
    assert.equal(BackupUtils.validarCopiaSeguridad(reexportado), '');
    assert.deepEqual(reexportado, crudo, 'El backup importado y reexportado no coincide');
    assert.ok(Object.values(state.rosters).every(g => StudentUtils.getSortedStudentsCopy(g.students).length === 8));
});

test('photos.zip coincide 1:1 con los NRE del backup, sin faltantes ni huérfanos', () => {
    const crudo = JSON.parse(fs.readFileSync(BACKUP_JSON, 'utf8'));
    const entradas = leerZip(fs.readFileSync(ZIP_FOTOS));
    const nresBackup = nresDelBackup(crudo).sort();
    const nombresZip = [...entradas.keys()].sort();

    // Misma extracción de clave que handlePlumierPhotosZip (index.html).
    const regexImagen = /\.(jpe?g|png|webp)$/i;
    const clavesZip = nombresZip
        .filter(nombre => !nombre.endsWith('/') && regexImagen.test(nombre.split('/').pop()))
        .map(nombre => nombre.split('/').pop().replace(/\.[^.]+$/, '').trim())
        .sort();

    assert.deepEqual(clavesZip, nresBackup, 'Faltan fotos o hay fotos huérfanas respecto a los NRE');
    assert.deepEqual(nombresZip, nresBackup.map(nre => `${nre}.jpg`), 'El ZIP no contiene exactamente <NRE>.jpg en la raíz');

    for (const [nombre, datos] of entradas) {
        const { ancho, alto } = dimensionesJpeg(datos);
        assert.equal(ancho, 400, `Ancho inesperado en ${nombre}`);
        assert.equal(alto, 400, `Alto inesperado en ${nombre}`);
        const fotoCarpeta = fs.readFileSync(path.join(CARPETA_FOTOS, nombre));
        assert.deepEqual(datos, fotoCarpeta, `El contenido de ${nombre} en el ZIP difiere de photos/${nombre}`);
    }
});

test('README.md documenta procedencia y licencia de los 24 retratos', () => {
    const crudo = JSON.parse(fs.readFileSync(BACKUP_JSON, 'utf8'));
    const readme = fs.readFileSync(path.join(CARPETA, 'README.md'), 'utf8');
    for (const nre of nresDelBackup(crudo)) {
        assert.ok(readme.includes(`| ${nre} |`), `Falta entrada de procedencia para ${nre}`);
    }
    assert.equal((readme.match(/\| Public domain \|/g) || []).length, 24, 'No hay 24 licencias Public domain documentadas');
    assert.ok(readme.includes('Laura Bassi') && readme.includes('Voltaire'));
});
