# Mod Manager - Profiles, Backups, and Verification

## File Structure

```
ElectronApp/
├── renderer/
│   ├── pages/
│   │   └── modmanager.html          # Main mod manager page
│   ├── scripts/
│   │   ├── modmanager.js            # Main mod manager logic
│   │   ├── mod-profiles.js          # Mod profile management (ModProfileManager)
│   │   ├── backup-manager.js        # Backup and restore system (BackupManager)
│   │   └── mod-verification.js      # Mod verification system (ModVerification)
│   └── styles/
│       └── modmanager.css           # Mod manager styles
```

---

## Mod Manager HTML Structure

### Profiles Modal

```html
<!-- Mod Profiles Modal -->
<div class="modal-overlay" id="profiles-modal">
    <div class="modal modal-large">
        <div class="modal-header">
            <h3>Mod Profiles</h3>
            <button class="modal-close" id="close-profiles-modal">×</button>
        </div>
        <div class="modal-body">
            <div class="profiles-toolbar">
                <button class="btn btn-primary" id="create-profile-btn">+ Create Profile</button>
                <button class="btn btn-outline" id="import-profile-btn">📥 Import</button>
                <button class="btn btn-outline" id="export-profile-btn">📤 Export</button>
            </div>
            <div class="profiles-list" id="profiles-list">
                <!-- Profiles will be added here -->
            </div>
        </div>
    </div>
</div>
```

### Backup/Restore Modal

```html
<!-- Backup/Restore Modal -->
<div class="modal-overlay" id="backup-modal">
    <div class="modal modal-large">
        <div class="modal-header">
            <h3>Backup & Restore</h3>
            <button class="modal-close" id="close-backup-modal">×</button>
        </div>
        <div class="modal-body">
            <div class="backup-toolbar">
                <button class="btn btn-primary" id="create-backup-btn">💾 Create Backup</button>
                <button class="btn btn-outline" id="refresh-backups-btn">🔄 Refresh</button>
            </div>
            <div class="backups-list" id="backups-list">
                <!-- Backups will be added here -->
            </div>
        </div>
    </div>
</div>
```

### Progress Overlay

```html
<!-- Progress Overlay -->
<div class="progress-overlay" id="progress-overlay" style="display: none;">
    <div class="progress-content">
        <div class="progress-spinner"></div>
        <h3 id="progress-title">Processing...</h3>
        <p id="progress-message">Please wait...</p>
        <div class="progress-bar-container">
            <div class="progress-bar" id="progress-bar"></div>
        </div>
        <div class="progress-details" id="progress-details"></div>
    </div>
</div>
```

### Header Buttons

```html
<div class="header-right">
    <button class="btn btn-outline" id="profiles-btn" title="Mod Profiles">📋 Profiles</button>
    <button class="btn btn-outline" id="settings-btn" title="Settings">⚙️ Settings</button>
    <button class="btn btn-outline" id="backup-btn" title="Backup/Restore">💾 Backup</button>
    <button class="btn btn-primary" id="launch-game-btn">🚀 Launch Castle Story</button>
</div>
```

### Verify Button

```html
<button class="btn btn-outline" id="verify-mods-btn" title="Verify all mods">✓ Verify</button>
```

### Launch Options (Verify and Backup checkboxes)

```html
<!-- Mod Options -->
<div class="option-group">
    <label class="option-label">Mod Options:</label>
    <label class="checkbox-label">
        <input type="checkbox" id="verify-before-launch" checked>
        <span class="checkmark"></span>
        Verify Mods Before Launch
    </label>
    <label class="checkbox-label">
        <input type="checkbox" id="auto-backup" checked>
        <span class="checkmark"></span>
        Auto Backup Before Launch
    </label>
</div>
```

---

## Mod Manager JavaScript - Profiles System

### Profile Manager Initialization (from ModManager constructor)

```javascript
// Initialize Mod Profile Manager
if (window.ModProfileManager) {
    this.profiles = new window.ModProfileManager();
    window.modProfileManager = this.profiles;
} else {
    this.profiles = {
        getAllProfiles: () => [],
        getProfile: () => null,
        createProfile: () => ({ success: false, error: 'ModProfileManager not loaded' }),
        deleteProfile: () => false,
        setCurrentProfile: () => false,
        getCurrentProfile: () => null
    };
}
```

### Profile Event Listeners (from setupEventListeners)

```javascript
// Profile modal handlers
const closeProfilesModal = document.getElementById('close-profiles-modal');
if (closeProfilesModal) {
    closeProfilesModal.addEventListener('click', () => this.hideProfilesModal());
}

const createProfileBtn = document.getElementById('create-profile-btn');
if (createProfileBtn) {
    createProfileBtn.addEventListener('click', () => this.createProfile());
}

// Profile import/export buttons
const importProfileBtn = document.getElementById('import-profile-btn');
if (importProfileBtn) {
    importProfileBtn.addEventListener('click', () => this.importProfile());
}

const exportProfileBtn = document.getElementById('export-profile-btn');
if (exportProfileBtn) {
    exportProfileBtn.addEventListener('click', () => this.exportCurrentProfile());
}
```

### Profile Methods (from ModManager class)

```javascript
// Mod Profiles
showProfilesModal() {
    const modal = document.getElementById('profiles-modal');
    if (!modal) {
        this.createProfilesModal();
        return;
    }
    modal.classList.add('show');
    this.loadProfilesList();
}

hideProfilesModal() {
    const modal = document.getElementById('profiles-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

createProfilesModal() {
    const modal = document.createElement('div');
    modal.id = 'profiles-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal" style="max-width: 700px;">
            <div class="modal-header">
                <h3>Mod Profiles</h3>
                <button class="modal-close" id="close-profiles-modal">×</button>
            </div>
            <div class="modal-body">
                <div class="profiles-toolbar">
                    <button class="btn btn-primary" id="create-profile-btn">+ Create Profile</button>
                    <button class="btn btn-outline" id="import-profile-btn">Import</button>
                    <button class="btn btn-outline" id="export-profile-btn">Export</button>
                </div>
                <div class="profiles-list" id="profiles-list">
                    <!-- Profiles will be loaded here -->
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Event listeners
    document.getElementById('close-profiles-modal').addEventListener('click', () => this.hideProfilesModal());
    document.getElementById('create-profile-btn').addEventListener('click', () => this.createNewProfile());
    document.getElementById('import-profile-btn').addEventListener('click', () => this.importProfile());
    document.getElementById('export-profile-btn').addEventListener('click', () => this.exportCurrentProfile());

    this.loadProfilesList();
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

    list.innerHTML = profiles.map(profile => `
        <div class="profile-item ${currentProfile && currentProfile.name === profile.name ? 'active' : ''}">
            <div class="profile-info">
                <h4>${profile.name}</h4>
                <p>${profile.mods.length} mods • Created: ${new Date(profile.createdAt).toLocaleDateString()}</p>
            </div>
            <div class="profile-actions">
                <button class="btn btn-sm btn-primary" onclick="window.modManager.loadProfile('${profile.name}')">Load</button>
                <button class="btn btn-sm btn-outline" onclick="window.modManager.saveToProfile('${profile.name}')">Save</button>
                <button class="btn btn-sm btn-outline" onclick="window.modManager.deleteProfile('${profile.name}')">Delete</button>
            </div>
        </div>
    `).join('');
}

createNewProfile() {
    const name = prompt('Enter profile name:');
    if (!name) return;

    const enabledMods = this.activeMods.filter(m => m.enabled).map(m => m.name);
    const settings = this.getGameSettings();

    const result = this.profiles.createProfile(name, enabledMods, settings);
    if (result.success) {
        this.showNotification('Profile created successfully', 'success');
        this.loadProfilesList();
    } else {
        this.showNotification(`Failed to create profile: ${result.error}`, 'error');
    }
}

loadProfile(name) {
    const profile = this.profiles.getProfile(name);
    if (!profile) {
        this.showNotification('Profile not found', 'error');
        return;
    }

    // Load mods from profile
    this.allMods.forEach(mod => {
        mod.enabled = profile.mods.includes(mod.name);
    });
    this.activeMods = this.allMods.filter(m => m.enabled);

    // Load settings from profile
    if (profile.settings) {
        this.loadGameSettingsFromProfile(profile.settings);
    }

    // Set as current profile
    this.profiles.setCurrentProfile(name);

    this.renderMods();
    this.showNotification(`Profile "${name}" loaded`, 'success');
    this.hideProfilesModal();
}

saveToProfile(name) {
    const profile = this.profiles.getProfile(name);
    if (!profile) {
        this.showNotification('Profile not found', 'error');
        return;
    }

    const enabledMods = this.activeMods.filter(m => m.enabled).map(m => m.name);
    const settings = this.getGameSettings();

    const result = this.profiles.updateProfile(name, enabledMods, settings);
    if (result.success) {
        this.showNotification('Profile saved successfully', 'success');
        this.loadProfilesList();
    } else {
        this.showNotification(`Failed to save profile: ${result.error}`, 'error');
    }
}

deleteProfile(name) {
    if (!confirm(`Are you sure you want to delete profile "${name}"?`)) return;

    const result = this.profiles.deleteProfile(name);
    if (result.success) {
        this.showNotification('Profile deleted', 'success');
        this.loadProfilesList();
    } else {
        this.showNotification(`Failed to delete profile: ${result.error}`, 'error');
    }
}

importProfile() {
    // Create file input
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
                this.showNotification('Profile imported successfully', 'success');
                this.loadProfilesList();
            } else {
                this.showNotification(`Failed to import profile: ${result.error}`, 'error');
            }
        } catch (error) {
            this.showNotification(`Error reading file: ${error.message}`, 'error');
        }
    };
    input.click();
}

exportCurrentProfile() {
    const currentProfile = this.profiles.getCurrentProfile();
    if (!currentProfile) {
        this.showNotification('No profile is currently loaded', 'warning');
        return;
    }

    const result = this.profiles.exportProfile(currentProfile.name);
    if (result.success) {
        // Download file
        const blob = new Blob([result.data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('Profile exported successfully', 'success');
    } else {
        this.showNotification(`Failed to export profile: ${result.error}`, 'error');
    }
}

loadGameSettingsFromProfile(settings) {
    // Apply settings from profile to UI
    if (settings.gamePath) {
        this.gamePath = settings.gamePath;
        document.getElementById('game-path').value = settings.gamePath;
    }
    if (settings.steamPath) {
        this.steamPath = settings.steamPath;
        document.getElementById('steam-path').value = settings.steamPath;
    }
    // Apply other settings...
}
```

---

## Mod Manager JavaScript - Backup System

### Backup Manager Initialization (from ModManager constructor)

```javascript
// Initialize Backup Manager
if (window.BackupManager) {
    this.backup = new window.BackupManager();
    window.backupManager = this.backup;
} else {
    this.backup = {
        getAllBackups: () => [],
        createBackup: async () => ({ success: false, error: 'BackupManager not loaded' }),
        restoreBackup: async () => ({ success: false, error: 'BackupManager not loaded' }),
        deleteBackup: () => false
    };
}
```

### Backup Event Listeners (from setupEventListeners)

```javascript
// Backup modal handlers
const closeBackupModal = document.getElementById('close-backup-modal');
if (closeBackupModal) {
    closeBackupModal.addEventListener('click', () => this.hideBackupModal());
}

const createBackupBtn = document.getElementById('create-backup-btn');
if (createBackupBtn) {
    createBackupBtn.addEventListener('click', () => this.createBackup());
}

const refreshBackupsBtn = document.getElementById('refresh-backups-btn');
if (refreshBackupsBtn) {
    refreshBackupsBtn.addEventListener('click', () => this.renderBackups());
}
```

### Backup Methods (from ModManager class)

```javascript
// Backup/Restore
showBackupModal() {
    const modal = document.getElementById('backup-modal');
    if (!modal) {
        this.createBackupModal();
        return;
    }
    modal.classList.add('show');
    this.loadBackupsList();
}

hideBackupModal() {
    const modal = document.getElementById('backup-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

createBackupModal() {
    const modal = document.createElement('div');
    modal.id = 'backup-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal" style="max-width: 800px;">
            <div class="modal-header">
                <h3>Backup & Restore</h3>
                <button class="modal-close" id="close-backup-modal">×</button>
            </div>
            <div class="modal-body">
                <div class="backup-toolbar">
                    <button class="btn btn-primary" id="create-backup-btn">+ Create Backup</button>
                </div>
                <div class="backups-list" id="backups-list">
                    <!-- Backups will be loaded here -->
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Event listeners
    document.getElementById('close-backup-modal').addEventListener('click', () => this.hideBackupModal());
    document.getElementById('create-backup-btn').addEventListener('click', () => this.createNewBackup());

    this.loadBackupsList();
}

loadBackupsList() {
    const list = document.getElementById('backups-list');
    if (!list) return;

    const backups = this.backup.getAllBackups();

    if (backups.length === 0) {
        list.innerHTML = '<div class="no-backups">No backups created yet. Click "Create Backup" to create your first backup.</div>';
        return;
    }

    list.innerHTML = backups.map(backup => `
        <div class="backup-item">
            <div class="backup-info">
                <h4>${backup.name}</h4>
                <p>${backup.mods.length} mods • ${this.backup.formatDate(backup.createdAt)}</p>
            </div>
            <div class="backup-actions">
                <button class="btn btn-sm btn-primary" onclick="window.modManager.restoreBackup('${backup.id}')">Restore</button>
                <button class="btn btn-sm btn-outline" onclick="window.modManager.deleteBackup('${backup.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

async createNewBackup() {
    const name = prompt('Enter backup name (optional):');
    const enabledMods = this.activeMods.filter(m => m.enabled);
    const settings = this.getGameSettings();

    this.showLoading('Creating backup...');
    const result = await this.backup.createBackup(name, this.gamePath, enabledMods, settings);
    this.hideLoading();

    if (result.success) {
        this.showNotification('Backup created successfully', 'success');
        this.loadBackupsList();
    } else {
        this.showNotification(`Failed to create backup: ${result.error}`, 'error');
    }
}

async restoreBackup(backupId) {
    if (!confirm('Are you sure you want to restore this backup? This will overwrite current mod configuration.')) return;

    this.showLoading('Restoring backup...');
    const result = await this.backup.restoreBackup(backupId);
    this.hideLoading();

    if (result.success) {
        this.showNotification('Backup restored successfully', 'success');
        await this.loadMods();
    } else {
        this.showNotification(`Failed to restore backup: ${result.error}`, 'error');
    }
}

async deleteBackup(backupId) {
    if (!confirm('Are you sure you want to delete this backup?')) return;

    const result = await this.backup.deleteBackup(backupId);
    if (result.success) {
        this.showNotification('Backup deleted', 'success');
        this.loadBackupsList();
    } else {
        this.showNotification(`Failed to delete backup: ${result.error}`, 'error');
    }
}

// Alternative renderBackups method (from earlier version)
async renderBackups() {
    const backupsList = document.getElementById('backups-list');
    if (!backupsList) return;

    const backups = this.backup.getAllBackups();

    if (backups.length === 0) {
        backupsList.innerHTML = '<div class="no-backups"><p>No backups created yet</p></div>';
        return;
    }

    backupsList.innerHTML = backups.map(backup => `
        <div class="backup-item">
            <div class="backup-info">
                <h4>${new Date(backup.timestamp).toLocaleString()}</h4>
                <p>${backup.description || 'No description'}</p>
                <small>${this.formatBytes(backup.size)} • ${backup.mods.length} mods</small>
            </div>
            <div class="backup-actions">
                <button class="btn btn-sm btn-primary" data-action="restore" data-backup-id="${backup.id}">Restore</button>
                <button class="btn btn-sm btn-danger" data-action="delete" data-backup-id="${backup.id}">Delete</button>
            </div>
        </div>
    `).join('');

    backupsList.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const action = e.target.dataset.action;
            const backupId = e.target.dataset.backupId;
            if (action === 'restore') {
                await this.restoreBackup(backupId);
            } else if (action === 'delete') {
                window.confirmAsync('Delete this backup?', 'Delete Backup', { confirmText: 'Delete', cancelText: 'Cancel' })
                    .then(confirmed => {
                        if (confirmed) {
                            this.backup.deleteBackup(backupId);
                            this.renderBackups();
                            if (window.toastManager) {
                                window.toastManager.success('Backup deleted');
                            }
                        }
                    });
            }
        });
    });
}

async createBackup() {
    if (!this.gamePath) {
        this.showNotification('Game path not set', 'error');
        return;
    }

    const description = prompt('Backup description (optional):') || '';
    this.showProgress('Creating Backup', 'Preparing backup...', 0);

    try {
        const backup = await this.backup.createBackup(this.gamePath, description);
        if (backup) {
            this.showNotification('Backup created successfully', 'success');
            this.renderBackups();
        } else {
            this.showNotification('Failed to create backup', 'error');
        }
    } catch (error) {
        this.showNotification(`Backup error: ${error.message}`, 'error');
    } finally {
        this.hideProgress();
    }
}

async restoreBackup(backupId) {
    const confirmed = await window.confirmAsync(
        'Restore this backup? This will overwrite current mods.',
        'Restore Backup',
        { confirmText: 'Restore', cancelText: 'Cancel' }
    );
    if (!confirmed) return;

    this.showProgress('Restoring Backup', 'Restoring files...', 0);

    try {
        const result = await this.backup.restoreBackup(backupId, this.gamePath);
        if (result.success) {
            this.showNotification('Backup restored successfully', 'success');
            await this.refreshMods();
        } else {
            this.showNotification(`Restore failed: ${result.error}`, 'error');
        }
    } catch (error) {
        this.showNotification(`Restore error: ${error.message}`, 'error');
    } finally {
        this.hideProgress();
    }
}
```

### Backup Integration in Launch

```javascript
// Enhanced launch with verification and backup
async launchGame() {
    if (!this.gamePath && !this.steamPath) {
        this.showNotification('Please set the Castle Story or Steam path first', 'error');
        return;
    }

    // Check if verification is enabled
    const verifyBeforeLaunch = document.getElementById('verify-before-launch')?.checked;
    if (verifyBeforeLaunch) {
        this.showProgress('Verifying Mods', 'Checking mods before launch...', 0);
        await this.verifyAllMods();
        this.hideProgress();
    }

    // Check if auto-backup is enabled
    const autoBackup = document.getElementById('auto-backup')?.checked;
    if (autoBackup) {
        this.showProgress('Creating Backup', 'Backing up before launch...', 0);
        await this.createBackup();
        this.hideProgress();
    }

    // ... rest of launch code
}
```

---

## Mod Manager JavaScript - Verification System

### Verification Manager Initialization (from ModManager constructor)

```javascript
// Initialize Mod Verification
if (window.ModVerification) {
    this.verification = new window.ModVerification();
    window.modVerification = this.verification;
} else {
    this.verification = {
        verifyMod: async () => ({ verified: false, status: 'unknown', issues: [] }),
        getVerificationResult: () => null,
        verifyAllMods: async () => [],
        getVerificationSummary: () => ({ total: 0, verified: 0, warnings: 0, errors: 0 })
    };
}
```

### Verification Event Listeners (from setupEventListeners)

```javascript
// Verify mods button
const verifyModsBtn = document.getElementById('verify-mods-btn');
if (verifyModsBtn) {
    verifyModsBtn.addEventListener('click', () => {
        this.verifyAllMods();
    });
}

// Verify before launch
const verifyBeforeLaunch = document.getElementById('verify-before-launch');
if (verifyBeforeLaunch) {
    verifyBeforeLaunch.addEventListener('change', (e) => {
        this.settings.set('launch.verifyMods', e.target.checked);
    });
}
```

### Verification Methods (from ModManager class)

```javascript
// Mod Verification
async verifyAllMods() {
    if (!this.gamePath) {
        this.showNotification('Please set the game path first', 'error');
        return;
    }

    this.showLoading('Verifying mods...');
    const enabledMods = this.activeMods.filter(m => m.enabled);
    const results = await this.verification.verifyAllMods(enabledMods, this.gamePath);
    this.hideLoading();

    const summary = this.verification.getVerificationSummary();
    this.showNotification(
        `Verification complete: ${summary.verified} verified, ${summary.warnings} warnings, ${summary.errors} errors`,
        summary.errors > 0 ? 'error' : summary.warnings > 0 ? 'warning' : 'success'
    );

    // Update mod status in UI
    results.forEach(result => {
        const mod = this.allMods.find(m => m.name === result.mod.name);
        if (mod) {
            mod.verificationStatus = result.status;
            mod.verificationIssues = result.issues;
            mod.verificationWarnings = result.warnings;
        }
    });

    this.renderMods();
}

async verifyMod(modId) {
    const mod = this.allMods.find(m => m.id === modId);
    if (!mod) return;

    if (!this.gamePath) {
        this.showNotification('Please set the game path first', 'error');
        return;
    }

    this.showLoading(`Verifying ${mod.name}...`);
    const result = await this.verification.verifyMod(mod, this.gamePath);
    this.hideLoading();

    mod.verificationStatus = result.status;
    mod.verificationIssues = result.issues;
    mod.verificationWarnings = result.warnings;

    this.renderMods();
    this.showNotification(
        `Verification ${result.verified ? 'passed' : 'failed'} for ${mod.name}`,
        result.verified ? 'success' : 'error'
    );
}

// Alternative verifyAllMods implementation (from earlier version)
async verifyAllMods() {
    this.showProgress('Verifying Mods', 'Checking mods...', 0);
    const total = this.activeMods.length;
    let verified = 0;

    for (let i = 0; i < this.activeMods.length; i++) {
        const mod = this.activeMods[i];
        this.updateProgress((i / total) * 100, `Verifying ${mod.name}...`);
        
        const result = await this.verification.verifyMod(mod, this.gamePath);
        this.verificationResults.set(mod.id, result);
        
        if (result.verified) verified++;
    }

    this.updateProgress(100, 'Verification complete');
    this.hideProgress();
    this.renderMods();
    this.showNotification(`Verified ${verified}/${total} mods`, verified === total ? 'success' : 'warning');
}
```

### Verification Context Menu Integration

```javascript
// Context menu item for verify
<div class="context-menu-item" data-action="verify">
    <span class="context-icon">✓</span>
    <span class="context-label">Verify</span>
</div>

// In handleContextMenuAction
case 'verify':
    await this.verifyMod(modId);
    break;
```

---

## Progress and Utility Methods

### Progress Tracking Methods

```javascript
// Progress tracking
showProgress(title, message, percent) {
    const overlay = document.getElementById('progress-overlay');
    if (overlay) {
        document.getElementById('progress-title').textContent = title;
        document.getElementById('progress-message').textContent = message;
        this.updateProgress(percent, message);
        overlay.style.display = 'flex';
    }
}

updateProgress(percent, message) {
    const bar = document.getElementById('progress-bar');
    const msg = document.getElementById('progress-message');
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    if (msg) msg.textContent = message;
}

hideProgress() {
    const overlay = document.getElementById('progress-overlay');
    if (overlay) overlay.style.display = 'none';
}

// Utility
formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
```

---

## Dependencies

The mod manager system depends on the following utility classes (expected to be in separate files):

1. **ModProfileManager** (`renderer/scripts/mod-profiles.js`)
   - `getAllProfiles()`
   - `getProfile(name)`
   - `createProfile(name, mods, settings)`
   - `updateProfile(name, mods, settings)`
   - `deleteProfile(name)`
   - `setCurrentProfile(name)`
   - `getCurrentProfile()`
   - `importProfile(jsonString)`
   - `exportProfile(name)`

2. **BackupManager** (`renderer/scripts/backup-manager.js`)
   - `getAllBackups()`
   - `createBackup(name, gamePath, mods, settings)`
   - `restoreBackup(backupId, gamePath?)`
   - `deleteBackup(backupId)`
   - `formatDate(timestamp)` (utility method)

3. **ModVerification** (`renderer/scripts/mod-verification.js`)
   - `verifyMod(mod, gamePath)`
   - `verifyAllMods(mods, gamePath)`
   - `getVerificationResult(modId)`
   - `getVerificationSummary()`

---

## Integration Points

1. **Settings Manager**: Used for storing preferences (verify before launch, auto backup)
2. **IPC Renderer**: Used for file system operations (backup creation/restoration may require file operations)
3. **Game Settings**: Profiles and backups can store/restore game settings alongside mod configurations
4. **Launch System**: Verification and backup can be triggered automatically before game launch

---

## Implementation Notes

1. **Profile System**:
   - Profiles store mod names (enabled mods list) and game settings
   - Profiles are stored locally (likely in localStorage or via IPC to main process)
   - Profiles support import/export as JSON files
   - Current profile is tracked and highlighted in the UI

2. **Backup System**:
   - Backups capture the current state of enabled mods and settings
   - Backups may store file-level backups (depends on BackupManager implementation)
   - Backup creation is async and shows progress
   - Restore operations overwrite current configuration

3. **Verification System**:
   - Verification checks mod integrity (depends on ModVerification implementation)
   - Results are stored per mod and displayed in UI
   - Verification can be run on individual mods or all mods
   - Verification summary provides counts of verified/warnings/errors

4. **Script Loading Order** (from modmanager.html):
   ```html
   <script src="../scripts/error-handler.js"></script>
   <script src="../scripts/settings-manager.js"></script>
   <script src="../scripts/mod-profiles.js"></script>
   <script src="../scripts/mod-verification.js"></script>
   <script src="../scripts/backup-manager.js"></script>
   <script src="../scripts/logviewer.js"></script>
   <script src="../scripts/toast.js"></script>
   <script src="../scripts/progress.js"></script>
   <script src="../scripts/mod-template.js"></script>
   <script src="../scripts/keyboard-shortcuts.js"></script>
   <script src="../scripts/preflight-checks.js"></script>
   <script src="../scripts/modmanager.js"></script>
   ```

5. **Modal Management**:
   - Modals can be created dynamically if they don't exist
   - Modal overlay click and Escape key close modals
   - Modal state is managed via CSS classes ('show' class)

6. **Error Handling**:
   - All async operations have try-catch blocks
   - User-friendly error messages via notifications
   - Fallback implementations if utility classes aren't loaded
