        document.addEventListener('DOMContentLoaded', () => {
            registerServiceWorker();
            setupInstallPrompt();
            loadFromStorage();
            const fotosListas = initPhotosFromIndexedDB();
            Promise.resolve(fotosListas)
                .then(() => limpiarFotosHuerfanas())
                .catch(() => {});
            applyTheme(state.settings.theme);
            applySidebarCollapsedState();
            aplicarModoRelojMovil();
            syncRealTimeDayIfNeeded(true);
            updateRealDateText();
            updateUI(true);

            // (sin forzar cambio de vista al redimensionar; Semana/Currículo son accesibles también en móvil)

            document.addEventListener('click', (event) => {
                if (state.groupsImportMenuOpen) {
                    const menu = document.getElementById('groups-import-menu');
                    const btn = document.getElementById('btn-groups-import-menu');
                    if (menu && !menu.contains(event.target) && btn && !btn.contains(event.target)) {
                        toggleGroupsImportMenu(false);
                    }
                }
                if (state.groupsExportMenuOpen) {
                    const menu = document.getElementById('groups-export-menu');
                    const btn = document.getElementById('btn-groups-export-menu');
                    if (menu && !menu.contains(event.target) && btn && !btn.contains(event.target)) {
                        toggleGroupsExportMenu(false);
                    }
                }
                if (state.moreViewsMenuOpen) {
                    const menu = document.getElementById('more-views-menu');
                    const btn = document.getElementById('btn-view-more');
                    if (menu && !menu.contains(event.target) && btn && !btn.contains(event.target)) {
                        toggleMoreViewsMenu(false);
                    }
                }
            });

            document.addEventListener('keydown', (event) => {
                if (event.key !== 'Escape') return;
                if (state.groupsImportMenuOpen) toggleGroupsImportMenu(false);
                if (state.groupsExportMenuOpen) toggleGroupsExportMenu(false);
                if (state.moreViewsMenuOpen) toggleMoreViewsMenu(false);
            });

            setInterval(() => {
                if (!state.isDemoMode) {
                    const now = new Date();
                    const minuteKey = `${now.toDateString()}-${now.getHours()}:${now.getMinutes()}`;
                    if (minuteKey !== state.lastRenderedMinuteKey) {
                        checkDailyOverrideExpiration();
                        syncRealTimeDayIfNeeded(false);
                        updateRealDateText();
                        updateUI(true);
                        checkUpcomingNotifications();
                    }
                }
            }, 5000);
        });


