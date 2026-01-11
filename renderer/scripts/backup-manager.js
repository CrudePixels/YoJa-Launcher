// Backup Manager
const { ipcRenderer } = require('electron');
const path = require('path');

class BackupManager {
    constructor() {
        this.backups = [];
        this.init();
    }

    async init() {
        await this.loadBackups();
    }

    async loadBackups() {
        try {
            const userDataPath = await ipcRenderer.invoke('get-user-data-path');
            const backupsDir = path.join(userDataPath, 'backups');
            
            const result = await ipcRenderer.invoke('list-directory', backupsDir);
            if (result.success) {
                this.backups = [];
                for (const item of result.items) {
                    if (!item.isDirectory && item.name.endsWith('.json')) {
                        try {
                            const filePath = path.join(backupsDir, item.name);
                            const fileContent = await ipcRenderer.invoke('read-file', filePath);
                            if (fileContent.success) {
                                const backup = JSON.parse(fileContent.content);
                                backup.id = item.name.replace('.json', '');
                                this.backups.push(backup);
                            }
                        } catch (error) {
                            console.error(`Error loading backup ${item.name}:`, error);
                        }
                    }
                }
                // Sort by creation date, newest first
                this.backups.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
        } catch (error) {
            console.error('Error loading backups:', error);
            this.backups = [];
        }
    }

    async saveBackup(backup) {
        try {
            const userDataPath = await ipcRenderer.invoke('get-user-data-path');
            const backupsDir = path.join(userDataPath, 'backups');
            
            await ipcRenderer.invoke('create-directory', backupsDir);
            
            const filePath = path.join(backupsDir, `${backup.id}.json`);
            await ipcRenderer.invoke('write-file', filePath, JSON.stringify(backup, null, 2));
        } catch (error) {
            console.error('Error saving backup:', error);
            throw error;
        }
    }

    getAllBackups() {
        return [...this.backups];
    }

    async createBackup(name, gamePath, mods, settings) {
        const backupId = `backup_${Date.now()}`;
        const backup = {
            id: backupId,
            name: name || `Backup ${new Date().toLocaleString()}`,
            gamePath,
            mods: Array.isArray(mods) ? mods.map(m => ({ name: m.name || m, enabled: m.enabled !== false })) : [],
            settings: settings || {},
            createdAt: new Date().toISOString(),
            version: '1.0'
        };

        this.backups.unshift(backup); // Add to beginning
        await this.saveBackup(backup);
        
        return { success: true, backup };
    }

    async restoreBackup(backupId, gamePath) {
        const backup = this.backups.find(b => b.id === backupId);
        if (!backup) {
            return { success: false, error: 'Backup not found' };
        }

        // Return backup data for restoration
        return {
            success: true,
            backup: {
                mods: backup.mods || [],
                settings: backup.settings || {}
            }
        };
    }

    async deleteBackup(backupId) {
        const index = this.backups.findIndex(b => b.id === backupId);
        if (index === -1) {
            return { success: false, error: 'Backup not found' };
        }

        this.backups.splice(index, 1);
        
        // Delete file
        try {
            const userDataPath = await ipcRenderer.invoke('get-user-data-path');
            const filePath = path.join(userDataPath, 'backups', `${backupId}.json`);
            // Note: Would need delete-file IPC handler
        } catch (error) {
            console.error('Error deleting backup file:', error);
        }
        
        return { success: true };
    }

    formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString();
    }
}

// Initialize global backup manager
if (typeof window !== 'undefined') {
    window.BackupManager = BackupManager;
    window.backupManager = new BackupManager();
}
