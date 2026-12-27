#!/usr/bin/env node
/*
 * Generador determinista del conjunto de datos de demostración de EduPaje.
 *
 * Crea:
 *   - backup.json   : copia de seguridad en el esquema v2 de la aplicación
 *   - photos/<NRE>.jpg : retratos de dominio público recortados a 400x400
 *   - photos.zip    : ZIP con las mismas fotos en la raíz (<NRE>.jpg)
 *   - README.md     : procedencia, licencias, sustituciones y modo de uso
 *
 * Sin dependencias npm: usa módulos de Node. Las fotos recortadas
 * (`photos/<NRE>.jpg`) se versionan con su SHA256 y se reutilizan sin red ni
 * ImageMagick. Para regenerarlas se usan descargas fijadas por URL + SHA256 de
 * Wikimedia Commons y ImageMagick (`magick`), con caché en .cache-fuentes/.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const BackupUtils = require('../backup-utils.js');
const GradeEngine = require('../grade-engine.js');
const GradeIntegrity = require('../grade-integrity.js');

const CARPETA = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(CARPETA, '.cache-fuentes');
const FOTOS = path.join(CARPETA, 'photos');
const SEMILLA = 20261223;
const EXPORTADO_EN = '2026-12-23T09:00:00.000Z';
const FECHA_ZIP = { anio: 2026, mes: 12, dia: 23, hora: 9, minuto: 0, segundo: 0 };
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const FECHAS_SEMANA = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'];

const GRUPOS = [
    {
        key: 'grupo a - letras',
        label: 'Grupo A - Letras',
        subject: 'Lengua Castellana y Literatura',
        room: 'Aula 1.1',
        nreInicio: 9000001
    },
    {
        key: 'grupo b - ciencias',
        label: 'Grupo B - Ciencias',
        subject: 'Matemáticas',
        room: 'Aula 2.1',
        nreInicio: 9000009
    },
    {
        key: 'grupo c - artes',
        label: 'Grupo C - Artes',
        subject: 'Historia del Arte',
        room: 'Aula 3.2',
        nreInicio: 9000017
    }
];

/* Retratos de Wikimedia Commons marcados como «Public domain» en la ficha del archivo.
 * Se prioriza el retrato realizado del natural o atribuido a la época del personaje. */
const RETRATOS = [
    { nre: '9000001', name: 'Miguel de Cervantes', file: 'Cervantes Jáuregui.jpg', author: 'Atribuido a Juan de Jáuregui', date: 'c. 1600', license: 'Public domain', sha256: '036607ce0973d4d8a2a33145a6c951aeaa56080ed5b564ac4fdd7ba01ef7099c', fotoSha256: '8e817fffd18022535efc95cf63a57fd0fdefc93a7f1392cc432c569543e5de02', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Cervantes_J%C3%A1uregui.jpg/960px-Cervantes_J%C3%A1uregui.jpg' },
    { nre: '9000002', name: 'William Shakespeare', file: 'William Shakespeare by John Taylor, edited.jpg', author: 'Atribuido a John Taylor', date: '1611', license: 'Public domain', sha256: '2947bbce6ddc40b39e014d318f8a9c7e79c066e1012f39d26177cc07f5d03cdf', fotoSha256: '326a28821d1f33146e8dc3684b15951b986264480ca0c394724f81534e76ac0b', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/William_Shakespeare_by_John_Taylor%2C_edited.jpg/960px-William_Shakespeare_by_John_Taylor%2C_edited.jpg' },
    { nre: '9000003', name: 'Francisco de Quevedo', file: 'Quevedo (copia de Velázquez).jpg', author: 'Atribuido a Juan van der Hamen (copia de Velázquez)', date: 'mediados s. XVII', license: 'Public domain', sha256: '91f63f7e57b2fe8eb9670c26d127d863f2c6d73912eaf2cdd145f27636f58487', fotoSha256: '5e66e1d6be58bc894b8ca8f7123420f022bb7d0a49dfd9b5c974790340e2a691', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Quevedo_%28copia_de_Vel%C3%A1zquez%29.jpg/960px-Quevedo_%28copia_de_Vel%C3%A1zquez%29.jpg' },
    { nre: '9000004', name: 'Voltaire', file: 'François-Marie Arouet, dit Voltaire (1694-1778) portrait (A).jpg', author: 'Según Maurice Quentin de La Tour', date: 'c. 1737 (original de 1736)', license: 'Public domain', sha256: '6bc21731d05d385416048be3c457b91b0ed6586a2193ce64375e15374cc1cea9', fotoSha256: '3c3924281d0a246e0fcba39a88f56553f149d13b293c032043a3d7da3236d1d8', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Fran%C3%A7ois-Marie_Arouet%2C_dit_Voltaire_%281694-1778%29_portrait_%28A%29.jpg/960px-Fran%C3%A7ois-Marie_Arouet%2C_dit_Voltaire_%281694-1778%29_portrait_%28A%29.jpg' },
    { nre: '9000005', name: 'Jane Austen', file: 'CassandraAusten-JaneAusten(c.1810) hires.jpg', author: 'Cassandra Austen', date: 'c. 1810', license: 'Public domain', sha256: '0c0d427384cd41ab572da10f1980c8f4b6c6ab8bcefd4251f28b00690c42325b', fotoSha256: '8d96ecc296ced1970a065396e8877685edd61caa3c09287ec695ae3cfc48f539', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/CassandraAusten-JaneAusten%28c.1810%29_hires.jpg/960px-CassandraAusten-JaneAusten%28c.1810%29_hires.jpg' },
    { nre: '9000006', name: 'Mary Shelley', file: 'Mary Wollstonecraft Shelley Rothwell.tif', author: 'Richard Rothwell', date: 'exhibido en 1840', license: 'Public domain', sha256: '902ddbea1d7e3924fb9d44f33d803b6711edb37e1955cc87a4cde905e9a59a86', fotoSha256: '9e7b05d527f2d08b1be9d96616133e3531fbbedf21843b60746e7e3e0e1295ff', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Mary_Wollstonecraft_Shelley_Rothwell.tif/lossy-page1-960px-Mary_Wollstonecraft_Shelley_Rothwell.tif.jpg' },
    { nre: '9000007', name: 'Francis Bacon', file: 'Somer Francis Bacon.jpg', author: 'Paul van Somer I', date: '1617', license: 'Public domain', sha256: '65ffc40f5175c54a14bd1277f613c809291a00719f8ac60834eb95e000d00d4b', fotoSha256: 'a01681af2876f4442ecab1eff1911d244bc3a408d30602177491173df852db12', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Somer_Francis_Bacon.jpg/960px-Somer_Francis_Bacon.jpg' },
    { nre: '9000008', name: 'Baruch Spinoza', file: 'Spinoza.jpg', author: 'Anónimo', date: '1665', license: 'Public domain', sha256: 'e258333faceb14a89b4e6e9b48136ddf193dffb039d83c4d688fd2bb4ba51ab4', fotoSha256: '2fa1aa2be584b6f78f340348b1aa02945af068433aba75a9e7783ae84777217c', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Spinoza.jpg/960px-Spinoza.jpg' },
    { nre: '9000009', name: 'Isaac Newton', file: 'Portrait of Sir Isaac Newton, 1689 (brightened).jpg', author: 'Godfrey Kneller', date: '1689', license: 'Public domain', sha256: 'cb18522dd66aeb9af4ea63355ac03def6907f396d516f71ea1b331c5b763bfc4', fotoSha256: 'd4bdde9d621df98bd76b19f1cd374aee988701934a702fc5654a5e35f28fcd4b', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Portrait_of_Sir_Isaac_Newton%2C_1689_%28brightened%29.jpg/960px-Portrait_of_Sir_Isaac_Newton%2C_1689_%28brightened%29.jpg' },
    { nre: '9000010', name: 'Leonhard Euler', file: 'Leonhard Euler - Jakob Emanuel Handmann (Kunstmuseum Basel).jpg', author: 'Jakob Emanuel Handmann', date: '1753', license: 'Public domain', sha256: 'b5175655ac288999d6b55572f9be638a1eb43b1a73120fb875a29003212221bb', fotoSha256: '5c073a3db30a9c5d05e53fc58d1fd7f7078b0db5bc7845560dda812907c20ab6', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Leonhard_Euler_-_Jakob_Emanuel_Handmann_%28Kunstmuseum_Basel%29.jpg/960px-Leonhard_Euler_-_Jakob_Emanuel_Handmann_%28Kunstmuseum_Basel%29.jpg' },
    { nre: '9000011', name: 'James Clerk Maxwell', file: 'James-Clerk-Maxwell-1831-1879.jpg', author: 'Fotógrafo desconocido (Smithsonian)', date: 'c. 1870', license: 'Public domain', sha256: '7aa7e7ff61c76817c97ccba07bfe9fa239380a7adb34e99e59f08b001215cf25', fotoSha256: '1636c38a86555975f3ff7cca44c41b6c6c0671fb16ef00410b4f98020fc5c13c', url: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/James-Clerk-Maxwell-1831-1879.jpg' },
    { nre: '9000012', name: 'Ada Lovelace', file: 'Ada Lovelace daguerreotype by Antoine Claudet 1843 - cropped.png', author: 'Antoine Claudet', date: 'c. 1843', license: 'Public domain', sha256: '79b218905e9acb10efc3a2e781261f7dccbb00466790761642e9e0b9dec50eb0', fotoSha256: '9e1f4ecec7794770129f6626a7dba86f26ac3f8f9134edc3e69a68ac2780ac05', url: 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ada_Lovelace_daguerreotype_by_Antoine_Claudet_1843_-_cropped.png' },
    { nre: '9000013', name: 'Marie Curie', file: 'Marie Curie c. 1920s.jpg', author: 'Henri Manuel', date: 'c. 1920', license: 'Public domain', sha256: 'e776f761207bee6092752f0445bd11eb41c5013c178332aa32812176ee0f3beb', fotoSha256: '0cb2dd23f4efddd906c036768f5746a7c61c12484387480862843b4c6bb9ac27', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Marie_Curie_c._1920s.jpg/960px-Marie_Curie_c._1920s.jpg' },
    { nre: '9000014', name: 'Laura Bassi', file: 'Carlo Vandi - Ritratto di Laura Bassi - Museo Europeo degli Studenti.png', author: 'Carlo Vandi', date: 'c. 1750', license: 'Public domain', sha256: 'a1bb92b9c1dfeae3164bb03c340c6259c0ff9435e5d3f719d2c2f735054df792', fotoSha256: '37a427272b375299341e0afb88e71130148d189d8ec48bbb06c1330955b76533', url: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Carlo_Vandi_-_Ritratto_di_Laura_Bassi_-_Museo_Europeo_degli_Studenti.png' },
    { nre: '9000015', name: 'Émilie du Châtelet', file: 'Emilie Chatelet portrait by Latour.jpg', author: 'Maurice Quentin de La Tour', date: 's. XVIII', license: 'Public domain', sha256: '85ec73d4047dc1b8b958aac648965d12aa1861acb68f295eb2a54583178dbc53', fotoSha256: 'ba65ef2435d7d687a18ff10244dbe1b4e8c0be5b317db1db0f925d32870326bc', url: 'https://upload.wikimedia.org/wikipedia/commons/b/ba/Emilie_Chatelet_portrait_by_Latour.jpg' },
    { nre: '9000016', name: 'Sofia Kovalévskaya', file: 'Sofja Wassiljewna Kowalewskaja 1.jpg', author: 'Desconocido', date: 'c. 1888', license: 'Public domain', sha256: '5241e396a8d2b158c4b8c310043cb0265d038615792e77f6af14bdfdc2962cd4', fotoSha256: '8d42189f15c27b878f1dc9418b8f710a849d8eda958e801738fed389aa8d704a', url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Sofja_Wassiljewna_Kowalewskaja_1.jpg' },
    { nre: '9000017', name: 'Diego Velázquez', file: 'Diego Velázquez Autorretrato 45 x 38 cm - Colección Real Academia de Bellas Artes de San Carlos - Museo de Bellas Artes de Valencia.jpg', author: 'Diego Velázquez', date: 'c. 1650', license: 'Public domain', sha256: 'c6284f217258877021e3fcd8be031c9bfea7da877061e912a4c9bea52887ca98', fotoSha256: 'e341434f9dbba0fe38d356e00d3c7782b2973f13b03efff5cdce4c516ea93175', url: 'https://upload.wikimedia.org/wikipedia/commons/6/6c/Diego_Vel%C3%A1zquez_Autorretrato_45_x_38_cm_-_Colecci%C3%B3n_Real_Academia_de_Bellas_Artes_de_San_Carlos_-_Museo_de_Bellas_Artes_de_Valencia.jpg' },
    { nre: '9000018', name: 'Francisco de Goya', file: 'Vicente López Portaña - el pintor Francisco de Goya.jpg', author: 'Vicente López Portaña', date: '1826', license: 'Public domain', sha256: '1e2daf8a40d02b21f86826c35e417b65cfb0a1a65e1a6f89a2fe6a1675b6ca27', fotoSha256: '2c6f9836ff50b7b23705c6382e93979fb5e1d2e691658cb6ca164332dac7e79e', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Vicente_L%C3%B3pez_Porta%C3%B1a_-_el_pintor_Francisco_de_Goya.jpg/960px-Vicente_L%C3%B3pez_Porta%C3%B1a_-_el_pintor_Francisco_de_Goya.jpg' },
    { nre: '9000019', name: 'Artemisia Gentileschi', file: 'Self-portrait as the Allegory of Painting (La Pittura) - Artemisia Gentileschi.jpg', author: 'Artemisia Gentileschi', date: '1638-1639', license: 'Public domain', sha256: 'f89d667b369c8859a45488c79943d8f2d43de33f5fd18f711119368edef66e65', fotoSha256: 'b7f0b341e3f5be452d2b61f840b558b09db13211bf6cc82b001ab613261c26a9', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Self-portrait_as_the_Allegory_of_Painting_%28La_Pittura%29_-_Artemisia_Gentileschi.jpg/960px-Self-portrait_as_the_Allegory_of_Painting_%28La_Pittura%29_-_Artemisia_Gentileschi.jpg' },
    { nre: '9000020', name: 'Rembrandt van Rijn', file: 'Rembrandt van Rijn - Self-Portrait - Google Art Project.jpg', author: 'Rembrandt', date: '1659', license: 'Public domain', sha256: '576c4daea509a98a0f9dcdd0d3952500f24f208b7ad96b6f35737d3be1d22aa5', fotoSha256: 'e5862a914639c87c914b823a21ca976cb694fd29112544cb994b5a203a279e55', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg/960px-Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg' },
    { nre: '9000021', name: 'Miguel Ángel Buonarroti', file: 'Michelangelo Daniele da Volterra (dettaglio).jpg', author: 'Atribuido a Daniele da Volterra', date: 'c. 1545', license: 'Public domain', sha256: 'f1050ce3cd1a69df7a9101bd08e93ae7ebe4eb8e8e6f3d5bf60823bca8557bf0', fotoSha256: 'feb2a4f8da772d93d1c8a1f439da89070a10bafa7e8f8dc4dd1c500a82679b37', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/Michelangelo_Daniele_da_Volterra_%28dettaglio%29.jpg/960px-Michelangelo_Daniele_da_Volterra_%28dettaglio%29.jpg' },
    { nre: '9000022', name: 'Wolfgang Amadeus Mozart', file: 'The Mozart Family - Wolfgang Amadeus Mozart headshot.jpg', author: 'Johann Nepomuk della Croce', date: 'c. 1780', license: 'Public domain', sha256: '81f7ea37b6592214f98558402b2cd03d4c1db0d41aa3804e4b0fc8aa651cf098', fotoSha256: 'c7cf507b4f54adfc8ff14f2543546180edd0f43545e411935e37e3fc9786c6a2', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/The_Mozart_Family_-_Wolfgang_Amadeus_Mozart_headshot.jpg/960px-The_Mozart_Family_-_Wolfgang_Amadeus_Mozart_headshot.jpg' },
    { nre: '9000023', name: 'Ludwig van Beethoven', file: "Joseph Karl Stieler's Beethoven mit dem Manuskript der Missa solemnis.jpg", author: 'Joseph Karl Stieler', date: '1820', license: 'Public domain', sha256: '2e6e31a0f63b69dede7f89e644a7f6e2b29c1a55538fc6177e2f5c482513aeb3', fotoSha256: '9efba67decc03d14e78906b5eb3de1e5cb31c629df4abe753538f862d7268521', url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Joseph_Karl_Stieler's_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg/960px-Joseph_Karl_Stieler's_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg" },
    { nre: '9000024', name: 'Johann Sebastian Bach', file: 'Johann Sebastian Bach.jpg', author: 'Elias Gottlob Haussmann', date: '1748', license: 'Public domain', sha256: '11883cf3ef5841686ec62b45806abb2eef2c983dc056c9a2df4fcc460163d516', fotoSha256: '64125d191a86fbc596facda2c8c2fe41b7a36e929fb200708b1ea3bbb541917b', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Johann_Sebastian_Bach.jpg/960px-Johann_Sebastian_Bach.jpg' }
];

function mulberry32(semilla) {
    let a = semilla >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function sha256(buffer) {
    return createHash('sha256').update(buffer).digest('hex');
}

function elegir(rng, opciones) {
    return opciones[Math.floor(rng() * opciones.length)];
}

function construirHorario() {
    const plantilla = [
        [
            { start: '08:15', end: '09:10', type: 'class', slot: 0, title: 'Lengua Castellana y Literatura', room: 'Aula 1.1' },
            { start: '09:10', end: '10:05', type: 'class', slot: 1, title: 'Matemáticas', room: 'Aula 2.1' },
            { start: '10:05', end: '10:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { start: '10:30', end: '11:25', type: 'class', slot: 2, title: 'Historia del Arte', room: 'Aula 3.2' },
            { start: '11:25', end: '12:20', type: 'meeting', title: 'Reunión de Departamento', group: 'Equipo Docente', room: 'Sala Prof.' }
        ],
        [
            { start: '08:15', end: '09:10', type: 'class', slot: 1, title: 'Física y Química', room: 'Laboratorio 1' },
            { start: '09:10', end: '10:05', type: 'class', slot: 2, title: 'Música', room: 'Aula de Música' },
            { start: '10:05', end: '10:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { start: '10:30', end: '11:25', type: 'class', slot: 0, title: 'Geografía', room: 'Aula 1.2' },
            { start: '11:25', end: '12:20', type: 'guard', title: 'Guardia', group: 'Guardia de biblioteca', room: 'Biblioteca' }
        ],
        [
            { start: '08:15', end: '09:10', type: 'class', slot: 2, title: 'Cultura Audiovisual', room: 'Aula 3.1' },
            { start: '09:10', end: '10:05', type: 'class', slot: 0, title: 'Filosofía', room: 'Aula 1.3' },
            { start: '10:05', end: '10:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { start: '10:30', end: '11:25', type: 'class', slot: 1, title: 'Matemáticas', room: 'Aula 2.1' },
            { start: '11:25', end: '12:20', type: 'meeting', title: 'Atención a Familias', group: 'Tutoría', room: 'Despacho 2' }
        ],
        [
            { start: '08:15', end: '09:10', type: 'class', slot: 0, title: 'Historia', room: 'Aula 1.1' },
            { start: '09:10', end: '10:05', type: 'class', slot: 2, title: 'Dibujo Artístico', room: 'Taller 2' },
            { start: '10:05', end: '10:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { start: '10:30', end: '11:25', type: 'class', slot: 1, title: 'Química', room: 'Laboratorio 1' },
            { start: '11:25', end: '12:20', type: 'guard', title: 'Guardia', group: 'Guardia de recreo', room: 'Patio Norte' }
        ],
        [
            { start: '08:15', end: '09:10', type: 'class', slot: 1, title: 'Biología', room: 'Laboratorio 2' },
            { start: '09:10', end: '10:05', type: 'class', slot: 0, title: 'Lengua Extranjera: Inglés', room: 'Aula 1.4' },
            { start: '10:05', end: '10:30', type: 'free', title: 'Recreo', group: 'Descanso', room: 'Patio' },
            { start: '10:30', end: '11:25', type: 'class', slot: 2, title: 'Diseño', room: 'Taller 1' },
            { start: '11:25', end: '12:20', type: 'free', title: 'Preparación de materiales', group: 'Depto. Letras', room: 'Sala Prof.' }
        ]
    ];

    return DIAS.flatMap((day, diaIdx) => plantilla[diaIdx].map(franja => {
        const grupo = franja.type === 'class' ? GRUPOS[franja.slot] : null;
        return {
            id: `slot-${day}-${franja.start.replace(':', '')}`,
            day,
            start: franja.start,
            end: franja.end,
            type: franja.type,
            title: franja.title,
            group: grupo ? grupo.label : franja.group,
            room: franja.room
        };
    }));
}

function construirAlumnos(grupo, rng) {
    return RETRATOS
        .filter(retrato => Number(retrato.nre) >= grupo.nreInicio && Number(retrato.nre) < grupo.nreInicio + 8)
        .map((retrato, idx) => {
            const nre = retrato.nre;
            const id = `stu-${nre}`;
            const anio = 2009 + Math.floor(rng() * 3);
            const mes = 1 + Math.floor(rng() * 12);
            const dia = 1 + Math.floor(rng() * 28);
            const birthDate = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

            const daily = {};
            const homeworkDaily = {};
            const materialsDaily = {};
            FECHAS_SEMANA.forEach(fecha => {
                const r = rng();
                daily[fecha] = r < 0.08 ? 'F' : (r < 0.16 ? 'R' : 'P');
                if (rng() < 0.22) homeworkDaily[fecha] = true;
                if (rng() < 0.12) materialsDaily[fecha] = true;
            });

            const notas = [
                'Participación activa en las actividades de aula.',
                'Entrega puntual de las tareas de la semana.',
                'Reforzar la expresión escrita en las próximas sesiones.',
                'Buena colaboración en los trabajos en pareja.'
            ];
            const logs = rng() < 0.35 ? [{
                id: `stulog-${nre}-1`,
                date: FECHAS_SEMANA[Math.floor(rng() * FECHAS_SEMANA.length)],
                type: 'general',
                text: elegir(rng, notas)
            }] : [];

            return {
                id,
                name: retrato.name,
                nre,
                expediente: `DEMO-2026-${String(idx + 1).padStart(3, '0')}`,
                birthDate,
                note: rng() < 0.3 ? elegir(rng, notas) : '',
                daily,
                homeworkDaily,
                materialsDaily,
                logs,
                groupHistory: [],
                initialGroup: grupo.label,
                positives: Math.floor(rng() * 5),
                absences: Object.values(daily).filter(v => v === 'F').length,
                delays: Object.values(daily).filter(v => v === 'R').length,
                homeworkFails: Object.keys(homeworkDaily).length,
                materialFails: Object.keys(materialsDaily).length
            };
        });
}

function construirActividadesYValores(rosters, rng) {
    const gradeActivities = [];
    const gradeValues = {};
    const periodos = ['E1', 'E2', 'E3'];
    const fechasPeriodo = { E1: '2026-10-20', E2: '2027-02-16', E3: '2027-05-18' };
    const fechasRecuperacion = { R1: '2026-12-11', R2: '2027-03-19', R3: '2027-06-04', RF: '2027-06-18' };
    const sufijos = ['A', 'B', 'C'];

    GRUPOS.forEach((grupo, gIdx) => {
        const alias = ['letras', 'ciencias', 'artes'][gIdx];
        periodos.forEach(periodId => {
            gradeActivities.push({
                id: `act-${alias}-${periodId}-ex1`,
                groupKey: grupo.key,
                subject: grupo.subject,
                periodId,
                kind: 'exam',
                title: `Examen de ${periodId} · ${grupo.subject}`,
                date: fechasPeriodo[periodId],
                weight: 1
            });
            sufijos.forEach((sufijo, tIdx) => {
                gradeActivities.push({
                    id: `act-${alias}-${periodId}-t${tIdx + 1}`,
                    groupKey: grupo.key,
                    subject: grupo.subject,
                    periodId,
                    kind: 'task',
                    taskMode: 'binary',
                    title: `Tarea ${sufijo} de ${periodId}`,
                    date: fechasPeriodo[periodId],
                    weight: 1
                });
            });
        });
        Object.entries(fechasRecuperacion).forEach(([periodId, fecha]) => {
            gradeActivities.push({
                id: `act-${alias}-${periodId}-ex1`,
                groupKey: grupo.key,
                subject: grupo.subject,
                periodId,
                kind: 'exam',
                title: `Recuperación ${periodId} · ${grupo.subject}`,
                date: fecha,
                weight: 1
            });
        });
    });

    const actividadesPorGrupo = new Map(GRUPOS.map(grupo => [
        grupo.key,
        gradeActivities.filter(act => act.groupKey === grupo.key)
    ]));

    Object.entries(rosters).forEach(([groupKey, roster]) => {
        const actividades = actividadesPorGrupo.get(groupKey) || [];
        roster.students.forEach(stu => {
            const mapa = {};
            actividades.forEach(act => {
                if (act.kind === 'exam') {
                    mapa[act.id] = {
                        value: Math.round((3 + rng() * 7) * 2) / 2,
                        updatedAt: EXPORTADO_EN
                    };
                } else {
                    mapa[act.id] = {
                        state: rng() < 0.28 ? 'notDone' : 'done',
                        updatedAt: EXPORTADO_EN
                    };
                }
            });
            gradeValues[stu.id] = mapa;
        });
    });

    return { gradeActivities, gradeValues };
}

function construirEstado() {
    const rng = mulberry32(SEMILLA);
    const schedule = construirHorario();

    const tasks = {};
    const sessionLogs = {};
    const textosTareas = [
        'Preparar la presentación de la semana',
        'Revisar el cuaderno de clase',
        'Traer material para el taller',
        'Leer el capítulo asignado',
        'Entregar la ficha de prácticas'
    ];
    const textosLogs = [
        'Se ha trabajado la unidad didáctica prevista sin incidencias.',
        'Se han revisado los ejemplos y se ha resuelto la actividad en grupo.',
        'Se ha realizado una prueba breve de seguimiento al inicio de la sesión.',
        'Se ha organizado la biblioteca de aula y se han repartido los materiales.'
    ];

    DIAS.forEach((day, idx) => {
        const fecha = FECHAS_SEMANA[idx];
        const clasePrincipal = schedule.find(s => s.day === day && s.type === 'class');
        const claseSecundaria = schedule.filter(s => s.day === day && s.type === 'class')[1];
        tasks[clasePrincipal.id] = [{
            id: `task-${day}-1`,
            text: textosTareas[idx],
            done: idx % 2 === 0,
            scope: 'slot',
            targetDate: null
        }];
        if (claseSecundaria) {
            tasks[claseSecundaria.id] = [{
                id: `task-${day}-2`,
                text: textosTareas[(idx + 2) % textosTareas.length],
                done: false,
                scope: 'date',
                targetDate: fecha
            }];
        }
        sessionLogs[clasePrincipal.id] = [{
            id: `log-${day}-1`,
            text: textosLogs[idx % textosLogs.length],
            date: fecha,
            day,
            start: clasePrincipal.start
        }];
    });

    const rosters = {};
    GRUPOS.forEach(grupo => {
        rosters[grupo.key] = { label: grupo.label, students: construirAlumnos(grupo, rng) };
    });

    const { gradeActivities, gradeValues } = construirActividadesYValores(rosters, rng);
    const gradeConfigs = {};
    GRUPOS.forEach(grupo => {
        gradeConfigs[grupo.key] = Object.assign(GradeEngine.crearConfigPorDefecto(), {
            id: `cfg-${grupo.key}`,
            name: `Criterios · ${grupo.label}`
        });
    });

    const alumnoReferencia = rosters[GRUPOS[0].key].students[0];
    const alumnoCiencias = rosters[GRUPOS[1].key].students[1];
    const alumnoArtes = rosters[GRUPOS[2].key].students[2];

    const appointments = [
        {
            id: 'appt-demo-1', date: '2026-12-14', start: '12:20', end: '12:50',
            studentName: alumnoReferencia.name, studentId: alumnoReferencia.id, studentNre: alumnoReferencia.nre,
            group: GRUPOS[0].label, attendee: 'Familia', room: 'Despacho 2',
            topic: 'Seguimiento de la primera evaluación', notes: 'Revisar entregas pendientes', done: false
        },
        {
            id: 'appt-demo-2', date: '2026-12-15', start: '12:20', end: '12:50',
            studentName: alumnoCiencias.name, studentId: alumnoCiencias.id, studentNre: alumnoCiencias.nre,
            group: GRUPOS[1].label, attendee: 'Tutoría', room: 'Aula 2.1',
            topic: 'Orientación sobre la recuperación', done: false
        },
        {
            id: 'appt-demo-3', date: '2026-12-16', start: '12:20', end: '13:00',
            studentName: alumnoArtes.name, studentId: alumnoArtes.id, studentNre: alumnoArtes.nre,
            group: GRUPOS[2].label, attendee: 'Familia', room: 'Sala Juntas',
            topic: 'Revisión del portafolio', notes: 'Traer trabajos del trimestre', done: true
        },
        {
            id: 'appt-demo-4', date: '2026-12-17', start: '12:20', end: '12:45',
            studentName: rosters[GRUPOS[0].key].students[3].name,
            studentId: rosters[GRUPOS[0].key].students[3].id,
            studentNre: rosters[GRUPOS[0].key].students[3].nre,
            group: GRUPOS[0].label, attendee: 'Orientación', room: 'Despacho 1',
            topic: 'Plan de lectura', done: false
        },
        {
            id: 'appt-demo-5', date: '2026-12-18', start: '12:20', end: '12:50',
            studentName: rosters[GRUPOS[1].key].students[4].name,
            studentId: rosters[GRUPOS[1].key].students[4].id,
            studentNre: rosters[GRUPOS[1].key].students[4].nre,
            group: GRUPOS[1].label, attendee: 'Familia', room: 'Despacho 2',
            topic: 'Seguimiento de asistencia', done: false
        }
    ];

    const calendarEvents = [
        { date: '2026-12-16', type: 'eval', title: 'Sesiones de evaluación · 1.ª evaluación', notes: 'Entrega de actas y calificaciones de E1' },
        { date: '2026-12-18', type: 'event', title: 'Consejo de clase de los tres grupos', notes: 'Reunión conjunta a la salida de la última sesión' },
        { date: '2026-12-23', type: 'holiday', title: 'Inicio de vacaciones de Navidad' },
        { date: '2027-01-07', type: 'event', title: 'Reanudación de clases', notes: 'Recuperación de la primera evaluación' },
        { date: '2027-03-17', type: 'eval', title: 'Sesiones de evaluación · 2.ª evaluación' },
        { date: '2027-06-22', type: 'eval', title: 'Evaluación final ordinaria', notes: 'Examen de recuperación final (RF)' }
    ];

    return {
        schedule,
        settings: {
            plumierUrl: 'https://profesores.murciaeduca.es/GICWeb/skips.ctrl',
            redarUrl: 'https://iesjuandelaciervatotana.redar.es/',
            classroomUrl: 'https://classroom.google.com/',
            notificationsEnabled: false,
            theme: 'dark',
            sidebarCollapsed: false,
            groupsSubView: 'list'
        },
        tasks,
        pendingTasks: [
            { id: 'task-pend-demo-1', description: 'Preparar las actas de la primera evaluación', dueDate: '2026-12-21', done: false, createdAt: '2026-12-14T09:00:00.000Z' },
            { id: 'task-pend-demo-2', description: 'Revisar el plan de lectura del grupo A', dueDate: '', done: false, createdAt: '2026-12-15T09:00:00.000Z' },
            { id: 'task-pend-demo-3', description: 'Actualizar el diario de sesiones', dueDate: '2026-12-18', done: true, createdAt: '2026-12-16T09:00:00.000Z' }
        ],
        sessionLogs,
        rosters,
        appointments,
        calendarEvents,
        gradeConfigs,
        gradeActivities,
        gradeValues
    };
}

function comprobarIntegridadCalificaciones(estado) {
    const grupoKeysValidos = GRUPOS.map(g => g.key);
    const saneado = GradeIntegrity.saneizarDatosCalificaciones(estado, grupoKeysValidos);
    if (saneado.gradeActivities.length !== estado.gradeActivities.length) {
        throw new Error('Algunas actividades no pasan el saneado de grade-integrity.js');
    }
    if (Object.keys(saneado.gradeConfigs).length !== GRUPOS.length) {
        throw new Error('Falta configuración de calificaciones para algún grupo');
    }
    Object.entries(estado.rosters).forEach(([groupKey, roster]) => {
        const actividades = saneado.gradeActivities.filter(a => a.groupKey === groupKey);
        roster.students.forEach(stu => {
            const resultado = GradeEngine.calcularResultados({
                config: estado.gradeConfigs[groupKey],
                activities: actividades,
                values: saneado.gradeValues,
                studentId: stu.id
            });
            if (resultado.estadoGeneral !== 'completa' || resultado.FDefinitivaRedondeada === null) {
                throw new Error(`Calificaciones incompletas para ${stu.name} (${stu.nre})`);
            }
        });
    });
}

async function esperar(ms) {
    return new Promise(resolver => setTimeout(resolver, ms));
}

async function obtenerFuente(retrato) {
    const destino = path.join(CACHE, `${retrato.nre}.bin`);
    try {
        const buffer = await readFile(destino);
        const hash = sha256(buffer);
        if (hash !== retrato.sha256) {
            throw new Error(`SHA256 inesperado en caché para ${retrato.nre} (${retrato.file}): ${hash}`);
        }
        return buffer;
    } catch (err) {
        if (!err || err.code !== 'ENOENT') throw err;
    }

    let ultimoError = '';
    for (let intento = 1; intento <= 4; intento++) {
        const respuesta = await fetch(retrato.url, {
            headers: { 'User-Agent': 'EduPajeDemoDataset/1.0 (https://github.com/sparrac-muedu/edupaje; educativo)' }
        });
        if (respuesta.ok) {
            const buffer = Buffer.from(await respuesta.arrayBuffer());
            const hash = sha256(buffer);
            if (hash !== retrato.sha256) {
                throw new Error(`SHA256 inesperado para ${retrato.nre} (${retrato.file}): ${hash}`);
            }
            await writeFile(destino, buffer);
            return buffer;
        }
        ultimoError = `HTTP ${respuesta.status}`;
        if (intento < 4) {
            const reintentar = Number(respuesta.headers.get('retry-after'));
            await esperar(Number.isFinite(reintentar) && reintentar > 0 ? Math.min(reintentar * 1000, 15000) : intento * 2000);
        }
    }
    throw new Error(`No se pudo descargar ${retrato.file}: ${ultimoError}. Sin red ni caché no se generan imágenes inventadas.`);
}

async function fotoEsValida(retrato) {
    try {
        const buffer = await readFile(path.join(FOTOS, `${retrato.nre}.jpg`));
        return sha256(buffer) === retrato.fotoSha256;
    } catch (_) {
        return false;
    }
}

async function recortarFoto(retrato, origen) {
    const destino = path.join(FOTOS, `${retrato.nre}.jpg`);
    const args = [
        origen,
        '-auto-orient',
        '-resize', '400x400^',
        '-gravity', 'north',
        '-extent', '400x400',
        '-colorspace', 'sRGB',
        '-quality', '88',
        '-strip',
        destino
    ];
    let ejecutado = false;
    for (const cmd of ['magick', 'convert']) {
        try {
            execFileSync(cmd, args, { stdio: 'pipe' });
            ejecutado = true;
            break;
        } catch (err) {
            if (err && err.code === 'ENOENT') continue;
            throw err;
        }
    }
    if (!ejecutado) {
        throw new Error('Para regenerar fotos se necesita ImageMagick (`magick` o `convert`) en el sistema');
    }
    const hash = sha256(await readFile(destino));
    if (hash !== retrato.fotoSha256) {
        console.warn(`Aviso: la foto regenerada ${retrato.nre}.jpg difiere de la versionada (${hash}); puede deberse a otra versión de ImageMagick.`);
    }
}

async function generarFotos() {
    await mkdir(FOTOS, { recursive: true });
    let regeneradas = 0;

    for (const retrato of RETRATOS) {
        if (await fotoEsValida(retrato)) continue;
        await mkdir(CACHE, { recursive: true });
        const origen = path.join(CACHE, `${retrato.nre}.bin`);
        await obtenerFuente(retrato);
        await recortarFoto(retrato, origen);
        regeneradas++;
    }
    if (regeneradas > 0) {
        console.log(`Regeneradas ${regeneradas} fotos desde ${CACHE}`);
    }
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

function dosTimeDate({ anio, mes, dia, hora, minuto, segundo }) {
    const tiempo = (hora << 11) | (minuto << 5) | Math.floor(segundo / 2);
    const fecha = ((anio - 1980) << 9) | (mes << 5) | dia;
    return { tiempo, fecha };
}

function crearZipDeterminista(entradas) {
    const { tiempo, fecha } = dosTimeDate(FECHA_ZIP);
    const locales = [];
    const centrales = [];
    let offset = 0;

    for (const { nombre, datos } of entradas) {
        const nombreBytes = Buffer.from(nombre, 'utf8');
        const comprimidos = deflateRawSync(datos, { level: 6 });
        const crc = crc32(datos);

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034B50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(0x0800, 6);
        local.writeUInt16LE(8, 8);
        local.writeUInt16LE(tiempo, 10);
        local.writeUInt16LE(fecha, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(comprimidos.length, 18);
        local.writeUInt32LE(datos.length, 22);
        local.writeUInt16LE(nombreBytes.length, 26);
        local.writeUInt16LE(0, 28);
        locales.push(local, nombreBytes, comprimidos);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014B50, 0);
        central.writeUInt16LE(20, 4);
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x0800, 8);
        central.writeUInt16LE(8, 10);
        central.writeUInt16LE(tiempo, 12);
        central.writeUInt16LE(fecha, 14);
        central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(comprimidos.length, 20);
        central.writeUInt32LE(datos.length, 24);
        central.writeUInt16LE(nombreBytes.length, 28);
        central.writeUInt16LE(0, 30);
        central.writeUInt16LE(0, 32);
        central.writeUInt16LE(0, 34);
        central.writeUInt16LE(0, 36);
        central.writeUInt32LE(0, 38);
        central.writeUInt32LE(offset, 42);
        centrales.push(central, nombreBytes);

        offset += local.length + nombreBytes.length + comprimidos.length;
    }

    const tamanoCentral = centrales.reduce((suma, b) => suma + b.length, 0);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054B50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entradas.length, 8);
    eocd.writeUInt16LE(entradas.length, 10);
    eocd.writeUInt32LE(tamanoCentral, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...locales, ...centrales, eocd]);
}

function generarReadme() {
    const filas = RETRATOS.map(retrato => {
        const grupo = GRUPOS.find(g => Number(retrato.nre) >= g.nreInicio && Number(retrato.nre) < g.nreInicio + 8);
        return `| ${retrato.nre} | ${retrato.name} | ${grupo.label} | \`${retrato.file}\` | ${retrato.author} | ${retrato.date} | ${retrato.license} | [Commons](${retrato.url}) | \`${retrato.sha256}\` |`;
    }).join('\n');

    return `# Datos de demostración de EduPaje

Conjunto de datos **ficticio y determinista** para probar de punta a punta la importación de una copia de seguridad JSON y la carga posterior de un ZIP de fotos por NRE.

> **Aviso importante:** los nombres corresponden a personajes históricos, pero todos los NRE, expedientes, fechas de nacimiento, notas, asistencia, tareas, citas y observaciones son **inventados**. No contiene ningún dato real de alumnado. No se añaden alumnos al estado inicial ni a los datos por defecto de la aplicación; este directorio queda fuera del bundle y del precacheo del service worker.

## Contenido

- \`backup.json\`: copia de seguridad con \`app: "EduPaje"\`, \`version: "2.1"\`, \`schemaVersion: 2\` y \`exportedAt\` fijo (\`${EXPORTADO_EN}\`). Incluye 25 franjas de horario (Lun–Vie sin solapamientos), 3 grupos de 8 alumnos (24 en total), tareas, tareas pendientes del docente, diario de sesiones, 5 citas, 6 eventos de calendario (con notas), configuración y actividades/valores de calificaciones E1–E3 y R1–RF.
- \`photos/<NRE>.jpg\`: 24 retratos recortados a 400×400 px (JPEG sRGB, sin metadatos), con nombre igual al NRE de cada alumno. Se versionan en el repositorio y su SHA256 queda fijado en \`generate.mjs\` (\`fotoSha256\`).
- \`photos.zip\`: las mismas 24 imágenes en la raíz del ZIP (\`<NRE>.jpg\`), con entradas y marcas de tiempo fijas. Es el archivo que se carga en la app desde *Fotos de Plumier (ZIP)*.
- \`generate.mjs\`: generador sin dependencias npm nuevas (Node), semilla fija \`${SEMILLA}\`, URLs y SHA256 verificados. Reutiliza las fotos versionadas sin red; para regenerarlas usa ImageMagick (\`magick\`/\`convert\`) y las fuentes de Wikimedia Commons.
- \`verify.test.cjs\`: pruebas que cargan \`backup.json\` por el código real de importación de \`index.html\` y abren \`photos.zip\` comprobando la correspondencia exacta NRE ↔ alumnos.

Los artefactos generados (\`backup.json\`, \`photos.zip\` y el bundle \`edupaje-demo-data.zip\`) se publican como assets en las releases de GitHub (workflow \`.github/workflows/demo-data-release.yml\`), además de poder generarse localmente.

## Cómo usarlo en la aplicación

1. Abre la app en un servidor estático (\`python3 -m http.server 8000\`).
2. En *Ajustes → Copias de seguridad*, importa \`demo-data/backup.json\` y confirma.
3. En *Fotos de Plumier (ZIP)*, selecciona \`demo-data/photos.zip\`. Las fotos se vinculan por coincidencia exacta de \`student.nre\` con el nombre de archivo (\`<NRE>.jpg\`).
4. Para volver a tus datos reales, importa tu propia copia de seguridad JSON (y, si procede, tu ZIP de fotos).

## Cómo regenerar y verificar

\`\`\`sh
node demo-data/generate.mjs
node --test demo-data/verify.test.cjs
node --test tests/*.test.cjs
\`\`\`

El primer comando reutiliza las fotos versionadas en \`demo-data/photos/\` tras comprobar su \`fotoSha256\`, por lo que no necesita red ni ImageMagick. Solo si falta o ha cambiado alguna foto intenta regenerarla: descarga el retrato original desde la URL fijada (si no está en \`demo-data/.cache-fuentes/\`), verifica su SHA256 y recorta a 400×400 con ImageMagick. Si no hay red y falta el archivo en la caché, el generador **se detiene** en lugar de inventar imágenes.

## Sustituciones y criterio de selección

- **Hipatia → Sophie Germain → Laura Bassi (\`9000014\`):** Hipatia no tiene retrato realizado del natural. Se propuso Sophie Germain, pero en Wikimedia Commons solo hay retratos conmemorativos póstumos (el de Berthe Chégaray es de 1896, 65 años después de su muerte) o de autor/fecha desconocidos. Se ha sustituido finalmente por **Laura Bassi**, científica y matemática del siglo XVIII, con retrato pintado del natural por Carlo Vandi (c. 1750).
- **Christopher Marlowe → Voltaire (\`9000004\`):** no existe retrato autentificado del natural de Marlowe; los que circulan son posteriores o atribuidos. Se sustituye por Voltaire, con retrato de la época según Maurice Quentin de La Tour (1736).
- Algunos retratos del grupo de Letras son **atribuidos o copias de época** (Cervantes atribuido a Juan de Jáuregui, Shakespeare atribuido a John Taylor, Quevedo copia de Velázquez); se ha priorizado en todos los casos la imagen más cercana al natural y marcada \`Public domain\` en Commons. No se ha usado ninguna imagen con licencia CC BY-SA.

## Procedencia y licencias de las imágenes

Todas las fuentes son archivos de [Wikimedia Commons](https://commons.wikimedia.org/) cuya ficha indica **Public domain** (dominio público). Se enlaza la miniatura exacta descargada y se registra el SHA256 del binario fuente para garantizar la reproducibilidad.

| NRE | Personaje | Grupo | Archivo en Commons | Autor | Fecha | Licencia | Fuente | SHA256 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${filas}
`;
}

async function main() {
    const estado = construirEstado();
    comprobarIntegridadCalificaciones(estado);
    const payload = BackupUtils.construirPayloadExportacion(estado, EXPORTADO_EN);
    const motivo = BackupUtils.validarCopiaSeguridad(payload);
    if (motivo) throw new Error(`Backup generado no válido: ${motivo}`);

    await generarFotos();

    const entradas = [];
    for (const retrato of RETRATOS) {
        const nombre = `${retrato.nre}.jpg`;
        entradas.push({ nombre, datos: await readFile(path.join(FOTOS, nombre)) });
    }
    const zip = crearZipDeterminista(entradas);

    await writeFile(path.join(CARPETA, 'backup.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8');
    await writeFile(path.join(CARPETA, 'photos.zip'), zip);
    await writeFile(path.join(CARPETA, 'README.md'), generarReadme(), 'utf8');

    const alumnos = Object.values(payload.rosters).reduce((suma, g) => suma + g.students.length, 0);
    console.log(`Generado: ${payload.schedule.length} franjas, ${Object.keys(payload.rosters).length} grupos, ${alumnos} alumnos, ${entradas.length} fotos 400x400, ZIP de ${zip.length} bytes.`);
}

main().catch(err => {
    console.error(err.stack || err);
    process.exitCode = 1;
});
