const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const readme = fs.readFileSync('README.md', 'utf8');
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');

test('la versión de la app es única y coincide con la documentación y la caché', () => {
  const m = html.match(/const APP_VERSION\s*=\s*'([\d.]+)'/);
  assert.ok(m, 'APP_VERSION no encontrada en index.html');
  const ver = m[1];

  // ni literales sueltos en el HTML ni en los textos
  assert.strictEqual((html.match(/EduPaje v\d/g) || []).length, 0,
    'quedan literales "EduPaje vX" en index.html; usa APP_VERSION');
  assert.match(html, /paintAppVersion\(\)/, 'paintAppVersion no se llama al arrancar');

  // README: cabecera; CHANGELOG: entrada de la versión
  assert.ok(readme.includes(`EduPaje (v${ver} PWA)`), `README: la cabecera no dice v${ver}`);
  assert.ok(changelog.includes(`**v${ver}:**`) || changelog.includes(`## [${ver}]`),
    `CHANGELOG: falta la entrada de la versión v${ver}`);

  const sw = fs.readFileSync('sw.js', 'utf8');
  assert.ok(sw.includes(ver), `sw.js no usa la versión ${ver} en la caché`);
});
