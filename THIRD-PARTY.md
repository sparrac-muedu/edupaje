# Componentes de terceros

EduPaje se distribuye bajo licencia MIT (ver [LICENSE](LICENSE)). Este documento
recoge el software de terceros incluido o mostrado por la aplicación, con su
licencia y las obligaciones que implica.

Las licencias completas de los componentes incluidos se conservan junto a su
código en `vendor/` y deben mantenerse al redistribuir EduPaje.

## Incluidos en el repositorio

## Componentes vendorizados

| Componente | Versión | Ubicación | Licencia | Obligaciones |
|---|---|---|---|---|
| [Lucide](https://lucide.dev/) | 3.10.1 | `vendor/` | ISC | Conservar copyright y permiso |
| [JSZip](https://stuk.github.io/jszip/) | 1.94.0 | `vendor/` | MIT o GPL-3.0 (doble) | Se usa bajo MIT; conservar aviso |
| [Tailwind CSS](https://tailwindcss.com/) | 3.4.17 | `vendor/tailwindcss-3.4.17.js` (licencia en `vendor/tailwindcss.LICENSE`) | MIT | Conservar aviso de copyright y texto de la licencia |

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
