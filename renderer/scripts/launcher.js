// Launcher Application Logic
const { ipcRenderer } = require('electron');

class LauncherApp {
    constructor() {
        this.gamePath = null;
        this.steamPath = null;
        this.version = '2.0.0';
        this.statusCheckInterval = null;
        this.init();
    }

    async init() {
        console.log('Initializing LauncherApp...');
        await this.loadVersion();
        await this.loadSettings();
        this.setupEventListeners();
        this.updateVersionDisplay();
        await this.updateStatus();
        this.startStatusMonitoring();
        console.log('LauncherApp initialized');
    }

    async loadVersion() {
        try {
            this.version = await ipcRenderer.invoke('get-app-version') || '2.0.0';
        } catch (error) {
            console.error('Error loading version:', error);
        }
    }

    setupEventListeners() {
        // Version check button
        const versionBtn = document.getElementById('version-btn');
        if (versionBtn) {
            versionBtn.addEventListener('click', () => this.checkForUpdates());
        }

        // Quick action buttons
        const playBtn = document.getElementById('play-game-btn');
        if (playBtn) {
            playBtn.addEventListener('click', () => this.launchGame());
        }

        const modManagerBtn = document.getElementById('mod-manager-btn');
        if (modManagerBtn) {
            modManagerBtn.addEventListener('click', () => {
                ipcRenderer.invoke('open-mod-manager');
            });
        }

        const editorBtn = document.getElementById('editor-btn');
        if (editorBtn) {
            editorBtn.addEventListener('click', () => {
                ipcRenderer.invoke('open-editor');
            });
        }

        const lanMultiplayerBtn = document.getElementById('lan-multiplayer-btn');
        if (lanMultiplayerBtn) {
            lanMultiplayerBtn.addEventListener('click', () => {
                this.showLANModal();
            });
        }

        // LAN Modal
        const lanModal = document.getElementById('lan-modal');
        const lanModalClose = document.getElementById('lan-modal-close');
        if (lanModalClose) {
            lanModalClose.addEventListener('click', () => {
                if (lanModal) lanModal.classList.add('hidden');
            });
        }

        // Close modal on overlay click
        if (lanModal) {
            lanModal.addEventListener('click', (e) => {
                if (e.target === lanModal) {
                    lanModal.classList.add('hidden');
                }
            });
        }

        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && lanModal && !lanModal.classList.contains('hidden')) {
                lanModal.classList.add('hidden');
            }
        });

        const lanHostBtn = document.getElementById('lan-host-btn');
        if (lanHostBtn) {
            lanHostBtn.addEventListener('click', () => {
                ipcRenderer.invoke('open-lan-server');
                if (lanModal) lanModal.classList.add('hidden');
            });
        }

        const lanJoinBtn = document.getElementById('lan-join-btn');
        if (lanJoinBtn) {
            lanJoinBtn.addEventListener('click', () => {
                ipcRenderer.invoke('open-lan-client');
                if (lanModal) lanModal.classList.add('hidden');
            });
        }

        // Directory selection
        const selectGameDirBtn = document.getElementById('select-game-dir-btn');
        if (selectGameDirBtn) {
            selectGameDirBtn.addEventListener('click', () => this.selectGameDirectory());
        }

        const selectSteamDirBtn = document.getElementById('select-steam-dir-btn');
        if (selectSteamDirBtn) {
            selectSteamDirBtn.addEventListener('click', () => this.selectSteamDirectory());
        }

        const clearGameDirBtn = document.getElementById('clear-game-dir-btn');
        if (clearGameDirBtn) {
            clearGameDirBtn.addEventListener('click', () => this.clearGameDirectory());
        }

        const clearSteamDirBtn = document.getElementById('clear-steam-dir-btn');
        if (clearSteamDirBtn) {
            clearSteamDirBtn.addEventListener('click', () => this.clearSteamDirectory());
        }

        // Auto-detect button
        const autoDetectBtn = document.getElementById('auto-detect-btn');
        if (autoDetectBtn) {
            autoDetectBtn.addEventListener('click', () => this.autoDetectDirectories());
        }

        // Footer links
        const githubLink = document.getElementById('github-link');
        if (githubLink) {
            githubLink.addEventListener('click', (e) => {
                e.preventDefault();
                ipcRenderer.invoke('open-external', 'https://github.com/CrudePixels/CastleStory-Modding-Tool');
            });
        }

        const aboutLink = document.getElementById('about-link');
        if (aboutLink) {
            aboutLink.addEventListener('click', (e) => {
                e.preventDefault();
                // About dialog would be handled by main process menu
            });
        }

        // Listen for game changes
        window.addEventListener('game-changed', (e) => {
            this.onGameChanged(e.detail.gameId, e.detail.profile);
        });
    }

    updateVersionDisplay() {
        const versionEl = document.getElementById('version');
        if (versionEl) {
            versionEl.textContent = this.version;
        }
    }

    async checkForUpdates() {
        const versionStatusEl = document.getElementById('version-status');
        const versionBtn = document.getElementById('version-btn');
        
        if (versionStatusEl) {
            versionStatusEl.textContent = 'Checking...';
        }

        try {
            const result = await ipcRenderer.invoke('check-github-version');
            
            if (result.success && result.isUpdateAvailable) {
                if (versionStatusEl) {
                    versionStatusEl.textContent = 'Update available!';
                    versionStatusEl.className = 'version-status update-available';
                }
                if (versionBtn) {
                    versionBtn.classList.add('has-update');
                }
                if (window.toastManager) {
                    window.toastManager.info(`Update available: ${result.latestVersion}`);
                }
                // Open download link on click
                versionBtn.addEventListener('click', () => {
                    ipcRenderer.invoke('open-external', result.downloadUrl);
                }, { once: true });
            } else {
                if (versionStatusEl) {
                    versionStatusEl.textContent = 'Up to date';
                    versionStatusEl.className = 'version-status up-to-date';
                }
                if (versionBtn) {
                    versionBtn.classList.remove('has-update');
                }
            }
        } catch (error) {
            console.error('Error checking for updates:', error);
            if (versionStatusEl) {
                versionStatusEl.textContent = 'Check failed';
                versionStatusEl.className = 'version-status check-failed';
            }
        }
    }

    async launchGame() {
        if (!window.gameManager) {
            if (window.toastManager) {
                window.toastManager.error('Game manager not initialized');
            }
            return;
        }

        const gameId = window.gameManager.getCurrentGame();
        if (!gameId) {
            if (window.toastManager) {
                window.toastManager.warning('Please select a game first');
            }
            return;
        }

        const gameProfile = window.gameManager.getCurrentGameProfile();
        if (!gameProfile) {
            if (window.toastManager) {
                window.toastManager.error('Game profile not loaded');
            }
            return;
        }

        // Use game path from profile or stored path
        const gamePath = this.gamePath || (gameProfile.executable?.path || null);

        // Show loading overlay
        this.showLoading('Launching game...');

        try {
            // For now, use the existing launch handler
            // In the future, this could be made generic for any game
            const result = await ipcRenderer.invoke('launch-castle-story', gamePath);
            
            this.hideLoading();
            
            if (result.success) {
                if (window.toastManager) {
                    window.toastManager.success(result.message || 'Game launched successfully');
                }
            } else {
                if (window.toastManager) {
                    window.toastManager.error(result.error || 'Failed to launch game');
                }
            }
        } catch (error) {
            this.hideLoading();
            console.error('Error launching game:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error launching game: ${error.message}`);
            }
        }
    }

    showLANModal() {
        const modal = document.getElementById('lan-modal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    async selectGameDirectory() {
        try {
            const result = await ipcRenderer.invoke('open-folder-dialog', 'Select Game Directory');
            if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
                this.gamePath = result.filePaths[0];
                this.updateGameDirectoryDisplay();
                await this.saveSettings();
                
                // Update status after setting path
                await this.updateStatus();
            }
        } catch (error) {
            console.error('Error selecting game directory:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error selecting directory: ${error.message}`);
            }
        }
    }

    async selectSteamDirectory() {
        try {
            const result = await ipcRenderer.invoke('open-folder-dialog', 'Select Steam Directory');
            if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
                this.steamPath = result.filePaths[0];
                this.updateSteamDirectoryDisplay();
                await this.saveSettings();
                
                // Update status after setting path
                await this.updateStatus();
            }
        } catch (error) {
            console.error('Error selecting Steam directory:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error selecting directory: ${error.message}`);
            }
        }
    }

    async clearGameDirectory() {
        this.gamePath = null;
        this.updateGameDirectoryDisplay();
        await this.saveSettings();
        await this.updateStatus();
    }

    async clearSteamDirectory() {
        this.steamPath = null;
        this.updateSteamDirectoryDisplay();
        await this.saveSettings();
        await this.updateStatus();
    }

    updateGameDirectoryDisplay() {
        const pathEl = document.querySelector('#game-dir-path .directory-path-text');
        if (pathEl) {
            pathEl.textContent = this.gamePath || 'Not set';
        }
    }

    updateSteamDirectoryDisplay() {
        const pathEl = document.querySelector('#steam-dir-path .directory-path-text');
        if (pathEl) {
            pathEl.textContent = this.steamPath || 'Not set';
        }
    }

    async loadSettings() {
        try {
            const result = await ipcRenderer.invoke('load-launcher-settings');
            if (result.success && result.settings) {
                const settings = result.settings;
                
                // Load paths
                if (settings.paths) {
                    // Paths are stored in config, but we'll use integrations for Steam
                }
                
                if (settings.integrations?.steam?.path) {
                    this.steamPath = settings.integrations.steam.path;
                    this.updateSteamDirectoryDisplay();
                }
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async saveSettings() {
        try {
            await ipcRenderer.invoke('save-launcher-settings', {
                paths: {
                    gamePath: this.gamePath
                },
                integrations: {
                    steam: {
                        enabled: true,
                        path: this.steamPath
                    }
                }
            });
        } catch (error) {
            console.error('Error saving settings:', error);
        }
    }

    async autoDetectDirectories() {
        const gameId = window.gameManager?.getCurrentGame();
        
        if (window.toastManager) {
            window.toastManager.info('Auto-detecting directories...');
        }

        try {
            const result = await ipcRenderer.invoke('auto-detect-directories', gameId);
            
            if (result.success) {
                let detected = false;
                
                if (result.gamePath) {
                    this.gamePath = result.gamePath;
                    this.updateGameDirectoryDisplay();
                    detected = true;
                }
                
                if (result.steamPath) {
                    this.steamPath = result.steamPath;
                    this.updateSteamDirectoryDisplay();
                    detected = true;
                }
                
                if (detected) {
                    await this.saveSettings();
                    if (window.toastManager) {
                        window.toastManager.success('Directories auto-detected successfully');
                    }
                } else {
                    if (window.toastManager) {
                        window.toastManager.warning('Could not auto-detect directories. Please set them manually.');
                    }
                }
            } else {
                if (window.toastManager) {
                    window.toastManager.error(result.error || 'Auto-detection failed');
                }
            }
        } catch (error) {
            console.error('Error auto-detecting directories:', error);
            if (window.toastManager) {
                window.toastManager.error(`Auto-detection error: ${error.message}`);
            }
        }
    }

    async updateStatus() {
        // Update Steam status
        try {
            const steamStatus = await ipcRenderer.invoke('check-steam-status');
            const steamStatusEl = document.getElementById('steam-status');
            
            if (steamStatusEl) {
                if (steamStatus.success && steamStatus.installed) {
                    steamStatusEl.textContent = steamStatus.running ? 'Running' : 'Installed';
                    steamStatusEl.className = 'status-value ' + (steamStatus.running ? 'detected' : 'not-detected');
                } else {
                    steamStatusEl.textContent = 'Not Detected';
                    steamStatusEl.className = 'status-value not-detected';
                }
            }
        } catch (error) {
            console.error('Error checking Steam status:', error);
        }

        // Update game status
        const gameId = window.gameManager?.getCurrentGame();
        if (gameId) {
            try {
                const gameStatus = await ipcRenderer.invoke('check-game-installation', gameId);
                const gameStatusEl = document.getElementById('game-status');
                
                if (gameStatusEl) {
                    if (gameStatus.success && gameStatus.installed) {
                        gameStatusEl.textContent = 'Installed';
                        gameStatusEl.className = 'status-value detected';
                        // Update game path if detected
                        if (gameStatus.path && !this.gamePath) {
                            this.gamePath = gameStatus.path;
                            this.updateGameDirectoryDisplay();
                        }
                    } else {
                        gameStatusEl.textContent = 'Not Detected';
                        gameStatusEl.className = 'status-value not-detected';
                    }
                }
            } catch (error) {
                console.error('Error checking game status:', error);
            }
        } else {
            const gameStatusEl = document.getElementById('game-status');
            if (gameStatusEl) {
                gameStatusEl.textContent = 'Not Selected';
                gameStatusEl.className = 'status-value not-detected';
            }
        }
    }

    startStatusMonitoring() {
        // Update status every 30 seconds
        this.statusCheckInterval = setInterval(() => {
            this.updateStatus();
        }, 30000);
    }

    stopStatusMonitoring() {
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
            this.statusCheckInterval = null;
        }
    }

    onGameChanged(gameId, profile) {
        // Update status when game changes
        this.updateStatus();
        
        // Auto-detect game path if not set
        if (!this.gamePath && profile?.executable?.autoDetect) {
            // Trigger auto-detection after a short delay
            setTimeout(() => {
                this.autoDetectDirectories();
            }, 500);
        }
    }

    showLoading(message = 'Loading...') {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            const messageEl = overlay.querySelector('p');
            if (messageEl) {
                messageEl.textContent = message;
            }
            overlay.classList.add('show');
        }
    }

    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.classList.remove('show');
        }
    }
}

// Initialize launcher app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.launcherApp = new LauncherApp();
    });
} else {
    window.launcherApp = new LauncherApp();
}
