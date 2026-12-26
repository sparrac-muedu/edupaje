# Configurar la sincronización con Google Drive

EduPaje guarda la copia de seguridad en la carpeta oculta `appDataFolder` de tu Google Drive. Para activarla, sigue estos pasos:

1. Abre EduPaje por HTTP(S) (`http://localhost:8000`, GitHub Pages…), nunca con `file://`.
2. En [Google Cloud Console](https://console.cloud.google.com/), crea un proyecto y habilita **Google Drive API**.
3. Configura la **pantalla de consentimiento OAuth** (externo o interno) y añade tu correo como usuario de prueba si la app está en publicación.
4. Crea una credencial de tipo **ID de cliente OAuth → Aplicación web**.
5. En *Orígenes autorizados de JavaScript*, añade exactamente `http://localhost:8000`, `http://127.0.0.1:8000` y `https://sparrac-muedu.github.io` (sin barra final). No hace falta *client secret*.
6. Copia el `….apps.googleusercontent.com` y pégalo en EduPaje → *Ajustes* → «Google OAuth Client ID» → **Guardar ID** → **Conectar con Google Drive**.
7. Usa **Subir ahora** o **Descargar copia**. El archivo `edupaje_sync.json` no aparece en «Mi unidad»: vive en `appDataFolder`.

> **Nota de privacidad:** El Client ID no es un secreto, pero debe ser el tuyo: se guarda solo en tu navegador y no debe escribirse en el repositorio.

## Problemas habituales

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `403 access_denied` | Falta un usuario de prueba o el ámbito no está aprobado | Añade tu correo en la pantalla de consentimiento |
| Error de origen no autorizado | Falta el origen exacto en la credencial | Añádelo con el mismo protocolo, dominio y puerto |
| «Conecta primero» al subir | El token ha caducado (~1 h) o has recargado la página | Pulsa de nuevo «Conectar con Google Drive» |
| «No hay ninguna copia guardada todavía» | Aún no se ha subido nada | Pulsa «Subir ahora» una vez |

---

[← Volver al README principal](../README.md)