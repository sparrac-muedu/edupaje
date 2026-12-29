        function saveGoogleClientId() {
            const input = document.getElementById('setting-google-client-id');
            if (!input) return;
            state.settings.googleClientId = input.value.trim();
            state.googleTokenClient = null;
            saveToStorage();
            updateGoogleDriveUI();
            showToast(state.settings.googleClientId ? 'Google Client ID guardado' : 'Google Client ID borrado');
        }
        function updateGoogleDriveUI() {
            const badge = document.getElementById('gdrive-status-badge');
            const connectLabel = document.getElementById('btn-gdrive-connect-label');
            const actionsBox = document.getElementById('gdrive-sync-actions');
            const lastSyncEl = document.getElementById('gdrive-last-sync-info');
            if (!badge || !connectLabel || !actionsBox) return;
            const hasValidToken = Boolean(state.googleAccessToken && Date.now() < state.googleTokenExpiry);
            if (hasValidToken) {
                badge.textContent = 'Conectado';
                badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[#16A34A] dark:text-[#22C55E] font-medium';
                connectLabel.textContent = 'Cambiar cuenta o renovar sesión';
                actionsBox.classList.remove('hidden');
                actionsBox.classList.add('grid');
            } else {
                badge.textContent = state.settings.googleClientId ? 'Listo para conectar' : 'Sin Client ID';
                badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-gray-800 text-[#475569] dark:text-gray-400 font-medium';
                connectLabel.textContent = 'Conectar con Google Drive';
                actionsBox.classList.add('hidden');
                actionsBox.classList.remove('grid');
            }
            if (lastSyncEl) {
                if (state.googleLastSync) {
                    lastSyncEl.textContent = `Última sincronización: ${state.googleLastSync}`;
                    lastSyncEl.classList.remove('hidden');
                } else {
                    lastSyncEl.classList.add('hidden');
                }
            }
        }
        function ensureGoogleIdentityLoaded() {
            if (typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) return Promise.resolve();
            if (gisLoadPromise) return gisLoadPromise;
            gisLoadPromise = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://accounts.google.com/gsi/client';
                script.async = true;
                script.defer = true;
                script.onload = () => resolve();
                script.onerror = () => { gisLoadPromise = null; reject(new Error('No se pudo cargar Google Identity Services')); };
                document.head.appendChild(script);
            });
            return gisLoadPromise;
        }
        async function connectGoogleDrive() {
            const input = document.getElementById('setting-google-client-id');
            const clientId = (input && input.value.trim()) ? input.value.trim() : (state.settings.googleClientId || '');
            if (!clientId) { showToast('Pega primero tu Google Client ID en el campo superior'); if (input) input.focus(); return; }
            if (clientId !== state.settings.googleClientId) { state.settings.googleClientId = clientId; saveToStorage(); }
            try {
                await ensureGoogleIdentityLoaded();
            } catch (err) {
                showToast('No se pudo cargar la librería de Google (revisa la conexión)');
                return;
            }
            if (typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) { showToast('La librería de Google no está disponible ahora mismo'); return; }
            try {
                state.googleTokenClient = google.accounts.oauth2.initTokenClient({
                    client_id: clientId,
                    scope: GDRIVE_SCOPE,
                    callback: (tokenResponse) => {
                        if (tokenResponse.error) { showToast(`Error OAuth Google: ${tokenResponse.error}`); return; }
                        state.googleAccessToken = tokenResponse.access_token;
                        state.googleTokenExpiry = Date.now() + (Number(tokenResponse.expires_in || 3500) * 1000) - 30000;
                        updateGoogleDriveUI();
                        showToast('Conectado con Google Drive');
                    }
                });
                state.googleTokenClient.requestAccessToken({ prompt: 'consent' });
            } catch (err) {
                showToast('No se pudo abrir la ventana de Google');
            }
        }
        async function findGoogleDriveSyncFileId() {
            const query = encodeURIComponent(`name='${GDRIVE_SYNC_FILENAME}' and trashed=false`);
            const res = await fetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${query}&orderBy=modifiedTime%20desc&pageSize=1&fields=files(id,name,modifiedTime)`, {
                headers: { Authorization: `Bearer ${state.googleAccessToken}` }
            });
            if (!res.ok) throw new Error(`Error Drive API (${res.status})`);
            const data = await res.json();
            return (data.files && data.files.length > 0) ? data.files[0].id : null;
        }
        async function uploadToGoogleDrive(silent = false) {
            if (!state.googleAccessToken || Date.now() >= state.googleTokenExpiry) { if (!silent) showToast('Conecta primero con Google Drive'); return; }
            try {
                if (!silent) showToast('Subiendo copia a Google Drive...');
                const existingFileId = await findGoogleDriveSyncFileId();
                const payload = construirPayloadSincronizacionDrive();
                const metadata = existingFileId ? { name: GDRIVE_SYNC_FILENAME } : { name: GDRIVE_SYNC_FILENAME, parents: ['appDataFolder'] };
                const boundary = '-------edupaje_multipart_boundary';
                const multipartBody = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(payload)}\r\n--${boundary}--`;
                const uploadUrl = existingFileId
                    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart`
                    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;
                const res = await fetch(uploadUrl, {
                    method: existingFileId ? 'PATCH' : 'POST',
                    headers: { Authorization: `Bearer ${state.googleAccessToken}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
                    body: multipartBody
                });
                if (!res.ok) throw new Error(`Error subiendo (${res.status})`);
                state.googleLastSync = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
                marcarUltimaCopiaExportada();
                updateGoogleDriveUI();
                if (!silent) showToast('Datos subidos a Google Drive correctamente');
            } catch (err) {
                if (!silent) showToast(`No se pudo subir a Drive: ${err.message}`);
            }
        }
        async function downloadFromGoogleDrive() {
            if (!state.googleAccessToken || Date.now() >= state.googleTokenExpiry) { showToast('Conecta primero con Google Drive'); return; }
            try {
                showToast('Buscando copia en Google Drive...');
                const fileId = await findGoogleDriveSyncFileId();
                if (!fileId) { showToast('No hay ninguna copia guardada todavía en Drive'); return; }
                const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                    headers: { Authorization: `Bearer ${state.googleAccessToken}` }
                });
                if (!res.ok) throw new Error(`Error descargando (${res.status})`);
                const dataOriginal = await res.json();
                const preparada = prepararCopiaParaValidar(dataOriginal);
                const motivo = preparada.motivo || validarCopiaSeguridad(preparada.datos);
                if (motivo) {
                    showToast(`Descarga rechazada: ${motivo}`);
                    return;
                }
                const data = preparada.datos;
                const resumen = describirCopiaSeguridad(data);
                const fechaCopia = data.syncedAt ? ` (copia del ${String(data.syncedAt).slice(0, 10)})` : '';
                if (!confirm(`La copia de Google Drive contiene ${resumen}${fechaCopia}. Al restaurar se sustituirán horario, recordatorios, tareas pendientes, diarios, grupos, citas, calendario, calificaciones y currículo actuales. ¿Continuar?`)) {
                    showToast('Descarga cancelada; no se han modificado los datos');
                    return;
                }
                const settingsPrevios = state.settings;
                const settingsRestaurados = (BackupUtilsRef && typeof BackupUtilsRef.combinarSettingsRestaurados === 'function')
                    ? BackupUtilsRef.combinarSettingsRestaurados({ ...DEFAULT_SETTINGS, ...settingsPrevios }, settingsPrevios, data.settings || {}, { clavesPermitidas: BackupUtilsRef.SETTINGS_CLAVES_DRIVE || undefined })
                    : (() => {
                        const base = data.settings ? {
                            ...settingsPrevios,
                            plumierUrl: data.settings.plumierUrl || settingsPrevios.plumierUrl,
                            redarUrl: data.settings.redarUrl || settingsPrevios.redarUrl,
                            classroomUrl: data.settings.classroomUrl || settingsPrevios.classroomUrl || DEFAULT_SETTINGS.classroomUrl,
                            theme: data.settings.theme || settingsPrevios.theme
                        } : { ...DEFAULT_SETTINGS, ...settingsPrevios };
                        if (data.settings && Object.prototype.hasOwnProperty.call(data.settings, 'sidebarCollapsed')) {
                            base.sidebarCollapsed = data.settings.sidebarCollapsed === true;
                        }
                        return base;
                    })();
                const resultado = restaurarBackupSeguro(data, {
                    settings: settingsRestaurados,
                    googleLastSync: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                });
                if (!resultado.ok) {
                    if (resultado.rollback === 'fallido') {
                        const descargada = descargarCopiaEmergencia(resultado.payloadEmergencia || construirPayloadExportacion(), 'pre_descarga_drive');
                        showToast(descargada
                            ? 'No se pudo aplicar la copia de Drive: falló el guardado y la reversión. Se descargó una copia de emergencia de tus datos anteriores.'
                            : 'No se pudo aplicar la copia de Drive: falló el guardado y la reversión. Exporta una copia manual antes de continuar.');
                    } else {
                        showToast(esErrorCuotaStorage(resultado.error)
                            ? 'No se pudo aplicar la copia de Drive: el almacenamiento local está lleno. No se han aplicado cambios.'
                            : 'No se pudo aplicar la copia de Drive. No se han aplicado cambios.');
                    }
                    return;
                }
                applyTheme(state.settings.theme);
                applySidebarCollapsedState();
                updateUI(true);
                showToast('Copia descargada y aplicada desde Google Drive');
            } catch (err) {
                showToast(`No se pudo descargar de Drive: ${err.message}`);
            }
        }
