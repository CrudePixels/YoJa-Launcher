// Mod Manager - Main Logic
const { ipcRenderer } = require('electron');

class ModManager {
    constructor() {
        this.allMods = [];
        this.activeMods = [];
        this.gamePath = null;
        
        // Initialize managers
        if (window.ModProfileManager) {
            this.profiles = window.modProfileManager || new window.ModProfileManager();
        } else {
            this.profiles = {
                getAllProfiles: () => [],
                getProfile: () => null,
                createProfile: () => ({ success: false, error: 'ModProfileManager not loaded' }),
                deleteProfile: () => ({ success: false, error: 'ModProfileManager not loaded' }),
                setCurrentProfile: () => false,
                getCurrentProfile: () => null
            };
        }
        
        if (window.BackupManager) {
            this.backup = window.backupManager || new window.BackupManager();
        } else {
            this.backup = {
                getAllBackups: () => [],
                createBackup: async () => ({ success: false, error: 'BackupManager not loaded' }),
                restoreBackup: async () => ({ success: false, error: 'BackupManager not loaded' }),
                deleteBackup: () => ({ success: false, error: 'BackupManager not loaded' })
            };
        }
        
        if (window.ModVerification) {
            this.verification = window.modVerification || new window.ModVerification();
        } else {
            this.verification = {
                verifyMod: async () => ({ verified: false, status: 'unknown', issues: [] }),
                getVerificationResult: () => null,
                verifyAllMods: async () => [],
                getVerificationSummary: () => ({ total: 0, verified: 0, warnings: 0, errors: 0 })
            };
        }
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadMods();
    }

    setupEventListeners() {
        // Header buttons
        const profilesBtn = document.getElementById('profiles-btn');
        if (profilesBtn) {
            profilesBtn.addEventListener('click', () => this.showProfilesModal());
        }

        const backupBtn = document.getElementById('backup-btn');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => this.showBackupModal());
        }

        const verifyModsBtn = document.getElementById('verify-mods-btn');
        if (verifyModsBtn) {
            verifyModsBtn.addEventListener('click', () => this.verifyAllMods());
        }

        const launchGameBtn = document.getElementById('launch-game-btn');
        if (launchGameBtn) {
            launchGameBtn.addEventListener('click', () => this.launchGame());
        }

        // Profile modal handlers
        const closeProfilesModal = document.getElementById('close-profiles-modal');
        if (closeProfilesModal) {
            closeProfilesModal.addEventListener('click', () => this.hideProfilesModal());
        }

        const createProfileBtn = document.getElementById('create-profile-btn');
        if (createProfileBtn) {
            createProfileBtn.addEventListener('click', () => this.createNewProfile());
        }

        const importProfileBtn = document.getElementById('import-profile-btn');
        if (importProfileBtn) {
            importProfileBtn.addEventListener('click', () => this.importProfile());
        }

        const exportProfileBtn = document.getElementById('export-profile-btn');
        if (exportProfileBtn) {
            exportProfileBtn.addEventListener('click', () => this.exportCurrentProfile());
        }

        // Backup modal handlers
        const closeBackupModal = document.getElementById('close-backup-modal');
        if (closeBackupModal) {
            closeBackupModal.addEventListener('click', () => this.hideBackupModal());
        }

        const createBackupBtn = document.getElementById('create-backup-btn');
        if (createBackupBtn) {
            createBackupBtn.addEventListener('click', () => this.createNewBackup());
        }

        const refreshBackupsBtn = document.getElementById('refresh-backups-btn');
        if (refreshBackupsBtn) {
            refreshBackupsBtn.addEventListener('click', () => this.loadBackupsList());
        }

        // Modal overlay click to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                e.target.classList.add('hidden');
            }
        });
    }

    async loadMods() {
        try {
            this.showProgress('Loading Mods', 'Scanning mods directory...', 0);
            
            const result = await ipcRenderer.invoke('scan-mods-directory');
            if (result.success) {
                this.allMods = result.mods.map(mod => ({
                    ...mod,
                    id: mod.name,
                    enabled: false // Default to disabled
                }));
                this.activeMods = [...this.allMods];
                this.renderMods();
                
                if (window.toastManager) {
                    window.toastManager.success(`Loaded ${this.allMods.length} mods`);
                }
            } else {
                console.error('Failed to load mods:', result.error);
                if (window.toastManager) {
                    window.toastManager.error(`Failed to load mods: ${result.error}`);
                }
            }
        } catch (error) {
            console.error('Error loading mods:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error loading mods: ${error.message}`);
            }
        } finally {
            this.hideProgress();
        }
    }

    renderMods() {
        const modList = document.getElementById('mod-list');
        if (!modList) return;

        if (this.allMods.length === 0) {
            modList.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">No mods found. Place mods in the mods directory.</div>';
            return;
        }

        modList.innerHTML = this.allMods.map(mod => {
            const enabledClass = mod.enabled ? 'enabled' : '';
            const status = mod.verificationStatus || 'unknown';
            return `
                <div class="mod-card ${enabledClass}" data-mod-id="${mod.id}">
                    <div class="mod-card-header">
                        <h3 class="mod-card-title">${this.escapeHtml(mod.name)}</h3>
                        <label class="mod-card-toggle">
                            <input type="checkbox" ${mod.enabled ? 'checked' : ''} 
                                   onchange="window.modManager.toggleMod('${mod.id}')">
                            <span>Enabled</span>
                        </label>
                    </div>
                    <div class="mod-card-body">
                        <div class="mod-card-description">${this.escapeHtml(mod.description || 'No description')}</div>
                        <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.5rem;">
                            Version: ${mod.version || '1.0.0'} | Author: ${mod.author || 'Unknown'}
                        </div>
                        ${status !== 'unknown' ? `<div style="margin-top: 0.5rem;">Status: <span class="status-${status}">${status}</span></div>` : ''}
                    </div>
                    <div class="mod-card-footer">
                        <div class="mod-card-actions">
                            <button class="btn btn-sm btn-outline" onclick="window.modManager.verifyMod('${mod.id}')">Verify</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    toggleMod(modId) {
        const mod = this.allMods.find(m => m.id === modId);
        if (!mod) return;

        mod.enabled = !mod.enabled;
        this.renderMods();
        
        if (window.toastManager) {
            window.toastManager.info(`Mod "${mod.name}" ${mod.enabled ? 'enabled' : 'disabled'}`);
        }
    }

    async verifyMod(modId) {
        const mod = this.allMods.find(m => m.id === modId);
        if (!mod) return;

        if (!this.gamePath) {
            if (window.toastManager) {
                window.toastManager.warning('Please set the game path first');
            }
            return;
        }

        this.showProgress('Verifying Mod', `Verifying ${mod.name}...`, 0);
        const result = await this.verification.verifyMod(mod, this.gamePath);
        this.hideProgress();

        mod.verificationStatus = result.status;
        mod.verificationIssues = result.issues;
        
        this.renderMods();
        
        if (window.toastManager) {
            const message = result.verified ? `Verification passed for ${mod.name}` : `Verification failed for ${mod.name}`;
            window.toastManager[result.verified ? 'success' : 'error'](message);
        }
    }

    async verifyAllMods() {
        if (!this.gamePath) {
            if (window.toastManager) {
                window.toastManager.warning('Please set the game path first');
            }
            return;
        }

        this.showProgress('Verifying Mods', 'Checking mods...', 0);
        const enabledMods = this.allMods.filter(m => m.enabled);
        const results = await this.verification.verifyAllMods(enabledMods, this.gamePath);
        this.hideProgress();

        // Update mod statuses
        results.forEach(result => {
            const mod = this.allMods.find(m => m.id === (result.mod.id || result.mod.name));
            if (mod) {
                mod.verificationStatus = result.status;
                mod.verificationIssues = result.issues;
            }
        });

        this.renderMods();

        const summary = this.verification.getVerificationSummary();
        if (window.toastManager) {
            const message = `Verification complete: ${summary.verified} verified, ${summary.warnings} warnings, ${summary.errors} errors`;
            window.toastManager[summary.errors > 0 ? 'error' : summary.warnings > 0 ? 'warning' : 'success'](message);
        }
    }

    // Profile Methods
    showProfilesModal() {
        const modal = document.getElementById('profiles-modal');
        if (modal) {
            modal.classList.remove('hidden');
            this.loadProfilesList();
        }
    }

    hideProfilesModal() {
        const modal = document.getElementById('profiles-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    loadProfilesList() {
        const list = document.getElementById('profiles-list');
        if (!list) return;

        const profiles = this.profiles.getAllProfiles();
        const currentProfile = this.profiles.getCurrentProfile();

        if (profiles.length === 0) {
            list.innerHTML = '<div class="no-profiles">No profiles created yet. Click "Create Profile" to get started.</div>';
            return;
        }

        list.innerHTML = profiles.map(profile => {
            const activeClass = currentProfile && currentProfile.name === profile.name ? 'active' : '';
            return `
                <div class="profile-item ${activeClass}">
                    <div class="profile-info">
                        <h4>${this.escapeHtml(profile.name)}</h4>
                        <p>${profile.mods ? profile.mods.length : 0} mods • Created: ${new Date(profile.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div class="profile-actions">
                        <button class="btn btn-sm btn-primary" onclick="window.modManager.loadProfile('${this.escapeHtml(profile.name)}')">Load</button>
                        <button class="btn btn-sm btn-outline" onclick="window.modManager.saveToProfile('${this.escapeHtml(profile.name)}')">Save</button>
                        <button class="btn btn-sm btn-outline" onclick="window.modManager.deleteProfile('${this.escapeHtml(profile.name)}')">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    createNewProfile() {
        const name = prompt('Enter profile name:');
        if (!name) return;

        const enabledMods = this.allMods.filter(m => m.enabled).map(m => m.name);
        const settings = this.getGameSettings();

        const result = this.profiles.createProfile(name, enabledMods, settings);
        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Profile created successfully');
            }
            this.loadProfilesList();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to create profile: ${result.error}`);
            }
        }
    }

    loadProfile(name) {
        const profile = this.profiles.getProfile(name);
        if (!profile) {
            if (window.toastManager) {
                window.toastManager.error('Profile not found');
            }
            return;
        }

        // Load mods from profile
        this.allMods.forEach(mod => {
            mod.enabled = profile.mods && profile.mods.includes(mod.name);
        });

        // Load settings from profile
        if (profile.settings) {
            this.loadGameSettingsFromProfile(profile.settings);
        }

        // Set as current profile
        this.profiles.setCurrentProfile(name);

        this.renderMods();
        if (window.toastManager) {
            window.toastManager.success(`Profile "${name}" loaded`);
        }
        this.hideProfilesModal();
    }

    saveToProfile(name) {
        const profile = this.profiles.getProfile(name);
        if (!profile) {
            if (window.toastManager) {
                window.toastManager.error('Profile not found');
            }
            return;
        }

        const enabledMods = this.allMods.filter(m => m.enabled).map(m => m.name);
        const settings = this.getGameSettings();

        const result = this.profiles.updateProfile(name, enabledMods, settings);
        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Profile saved successfully');
            }
            this.loadProfilesList();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to save profile: ${result.error}`);
            }
        }
    }

    deleteProfile(name) {
        if (!confirm(`Are you sure you want to delete profile "${name}"?`)) return;

        const result = this.profiles.deleteProfile(name);
        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Profile deleted');
            }
            this.loadProfilesList();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to delete profile: ${result.error}`);
            }
        }
    }

    importProfile() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            try {
                const text = await file.text();
                const result = this.profiles.importProfile(text);
                if (result.success) {
                    if (window.toastManager) {
                        window.toastManager.success('Profile imported successfully');
                    }
                    this.loadProfilesList();
                } else {
                    if (window.toastManager) {
                        window.toastManager.error(`Failed to import profile: ${result.error}`);
                    }
                }
            } catch (error) {
                if (window.toastManager) {
                    window.toastManager.error(`Error reading file: ${error.message}`);
                }
            }
        };
        input.click();
    }

    exportCurrentProfile() {
        const currentProfile = this.profiles.getCurrentProfile();
        if (!currentProfile) {
            if (window.toastManager) {
                window.toastManager.warning('No profile is currently loaded');
            }
            return;
        }

        const result = this.profiles.exportProfile(currentProfile.name);
        if (result.success) {
            const blob = new Blob([result.data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = result.filename;
            a.click();
            URL.revokeObjectURL(url);
            if (window.toastManager) {
                window.toastManager.success('Profile exported successfully');
            }
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to export profile: ${result.error}`);
            }
        }
    }

    // Backup Methods
    showBackupModal() {
        const modal = document.getElementById('backup-modal');
        if (modal) {
            modal.classList.remove('hidden');
            this.loadBackupsList();
        }
    }

    hideBackupModal() {
        const modal = document.getElementById('backup-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    async loadBackupsList() {
        const list = document.getElementById('backups-list');
        if (!list) return;

        const backups = this.backup.getAllBackups();

        if (backups.length === 0) {
            list.innerHTML = '<div class="no-backups">No backups created yet. Click "Create Backup" to create your first backup.</div>';
            return;
        }

        list.innerHTML = backups.map(backup => {
            return `
                <div class="backup-item">
                    <div class="backup-info">
                        <h4>${this.escapeHtml(backup.name)}</h4>
                        <p>${backup.mods ? backup.mods.length : 0} mods • ${this.backup.formatDate(backup.createdAt)}</p>
                    </div>
                    <div class="backup-actions">
                        <button class="btn btn-sm btn-primary" onclick="window.modManager.restoreBackup('${backup.id}')">Restore</button>
                        <button class="btn btn-sm btn-outline" onclick="window.modManager.deleteBackupItem('${backup.id}')">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    async createNewBackup() {
        const name = prompt('Enter backup name (optional):');
        const enabledMods = this.allMods.filter(m => m.enabled);
        const settings = this.getGameSettings();

        this.showProgress('Creating Backup', 'Backing up...', 0);
        const result = await this.backup.createBackup(name, this.gamePath, enabledMods, settings);
        this.hideProgress();

        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Backup created successfully');
            }
            this.loadBackupsList();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to create backup: ${result.error}`);
            }
        }
    }

    async restoreBackup(backupId) {
        if (!confirm('Are you sure you want to restore this backup? This will overwrite current mod configuration.')) return;

        this.showProgress('Restoring Backup', 'Restoring...', 0);
        const result = await this.backup.restoreBackup(backupId, this.gamePath);
        this.hideProgress();

        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Backup restored successfully');
            }
            await this.loadMods();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to restore backup: ${result.error}`);
            }
        }
    }

    async deleteBackupItem(backupId) {
        if (!confirm('Are you sure you want to delete this backup?')) return;

        const result = await this.backup.deleteBackup(backupId);
        if (result.success) {
            if (window.toastManager) {
                window.toastManager.success('Backup deleted');
            }
            this.loadBackupsList();
        } else {
            if (window.toastManager) {
                window.toastManager.error(`Failed to delete backup: ${result.error}`);
            }
        }
    }

    // Launch Game
    async launchGame() {
        const verifyBeforeLaunch = document.getElementById('verify-before-launch')?.checked;
        if (verifyBeforeLaunch) {
            this.showProgress('Verifying Mods', 'Checking mods before launch...', 0);
            await this.verifyAllMods();
            this.hideProgress();
        }

        const autoBackup = document.getElementById('auto-backup')?.checked;
        if (autoBackup) {
            this.showProgress('Creating Backup', 'Backing up before launch...', 0);
            await this.createNewBackup();
            this.hideProgress();
        }

        // Launch game via IPC
        try {
            const result = await ipcRenderer.invoke('launch-castle-story', this.gamePath);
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
            console.error('Error launching game:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error launching game: ${error.message}`);
            }
        }
    }

    // Utility Methods
    getGameSettings() {
        return {
            gamePath: this.gamePath,
            verifyBeforeLaunch: document.getElementById('verify-before-launch')?.checked || false,
            autoBackup: document.getElementById('auto-backup')?.checked || false
        };
    }

    loadGameSettingsFromProfile(settings) {
        if (settings.gamePath) {
            this.gamePath = settings.gamePath;
        }
        if (settings.verifyBeforeLaunch !== undefined) {
            const checkbox = document.getElementById('verify-before-launch');
            if (checkbox) checkbox.checked = settings.verifyBeforeLaunch;
        }
        if (settings.autoBackup !== undefined) {
            const checkbox = document.getElementById('auto-backup');
            if (checkbox) checkbox.checked = settings.autoBackup;
        }
    }

    showProgress(title, message, percent) {
        const overlay = document.getElementById('progress-overlay');
        if (overlay) {
            const titleEl = document.getElementById('progress-title');
            const messageEl = document.getElementById('progress-message');
            const bar = document.getElementById('progress-bar');
            if (titleEl) titleEl.textContent = title;
            if (messageEl) messageEl.textContent = message;
            if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
            overlay.style.display = 'flex';
        }
    }

    hideProgress() {
        const overlay = document.getElementById('progress-overlay');
        if (overlay) overlay.style.display = 'none';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize mod manager when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.modManager = new ModManager();
    });
} else {
    window.modManager = new ModManager();
}
