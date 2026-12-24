# Componentes de terceros

EduPaje se distribuye bajo licencia MIT (ver [LICENSE](LICENSE)). Este documento
recoge el software de terceros incluido o mostrado por la aplicación, con su
licencia y las obligaciones que implica.

Las licencias completas de los componentes incluidos se conservan junto a su
código en `vendor/` y deben mantenerse al redistribuir EduPaje.

## Incluidos en el repositorio

| Componente | Versión | Ubicación | Licencia | Obligaciones |
|---|---|---|---|---|
| [Lucide](https://lucide.dev/) | indicar (ver `vendor/`) | `vendor/` | ISC | Conservar copyright y permiso |
| [JSZip](https://stuk.github.io/jszip/) | indicar (ver `vendor/`) | `vendor/` | MIT o GPL-3.0 (doble) | Se usa bajo MIT; conservar aviso |

## Cargados desde CDN

| Componente | Versión | Uso | Licencia |
|---|---|---|---|
| [Tailwind CSS](https://tailwindcss.com/) | 3.4.17 | Hoja de estilos de `index.html` (CDN, fijada por versión) | MIT |

Al cargarse desde un CDN, el recurso no se distribuye con el proyecto y no se
copia ninguna licencia. Está previsto servirlo localmente desde `vendor/` para
completar el funcionamiento sin conexión.

## Bibliotecas integradas solo en tiempo de ejecución (no distribuidas)

| Componente | Uso | Licencia / términos |
|---|---|---|
| [Google Identity Services](https://developers.google.com/identity/oauth2/web/guides/overview) | Sincronización opcional con Google Drive | Términos de las API de Google (no es software libre) |

## Servicios externos referenciados

La aplicación enlaza o permite configurar direcciones de servicios de terceros
(Plumier XXI, Redar, Google Classroom), pero no incluye su código ni depende de
ellos para funcionar. Su uso se rige por sus propias condiciones.

## Mantenimiento

Al añadir o actualizar cualquier componente de `vendor/`, actualizar la fila
correspondiente, la versión y la copia de su licencia en la misma carpeta.
