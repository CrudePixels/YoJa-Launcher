// Mod Profile Manager
const { ipcRenderer } = require('electron');
const path = require('path');

class ModProfileManager {
    constructor(gameId = 'castle-story') {
        this.gameId = gameId;
        this.profiles = [];
        this.currentProfile = null;
        this.init();
    }

    async init() {
        await this.loadProfiles();
    }

    async loadProfiles() {
        try {
            const userDataPathResult = await ipcRenderer.invoke('get-user-data-path');
            if (!userDataPathResult.success) {
                console.error('Failed to get user data path');
                this.profiles = [];
                return;
            }

            const userDataPath = userDataPathResult.path;
            const profilesDir = path.join(userDataPath, 'data', 'games', this.gameId, 'profiles');
            
            // Ensure directory exists
            await ipcRenderer.invoke('create-directory', profilesDir);
            
            // List directory
            const result = await ipcRenderer.invoke('list-directory', profilesDir);
            if (result.success) {
                this.profiles = [];
                for (const item of result.items) {
                    if (!item.isDirectory && item.name.endsWith('.json')) {
                        try {
                            const filePath = item.path;
                            const fileContent = await ipcRenderer.invoke('read-file', filePath);
                            if (fileContent.success) {
                                const profile = JSON.parse(fileContent.content);
                                // Ensure profile has required fields
                                if (profile.id && profile.name) {
                                    this.profiles.push(profile);
                                }
                            }
                        } catch (error) {
                            console.error(`Error loading profile ${item.name}:`, error);
                        }
                    }
                }
                // Sort by updatedAt (newest first)
                this.profiles.sort((a, b) => {
                    const dateA = new Date(a.updatedAt || a.createdAt || 0);
                    const dateB = new Date(b.updatedAt || b.createdAt || 0);
                    return dateB - dateA;
                });
            }
        } catch (error) {
            console.error('Error loading profiles:', error);
            this.profiles = [];
        }
    }

    async saveProfile(profile) {
        try {
            const userDataPathResult = await ipcRenderer.invoke('get-user-data-path');
            if (!userDataPathResult.success) {
                return { success: false, error: 'Failed to get user data path' };
            }

            const userDataPath = userDataPathResult.path;
            const profilesDir = path.join(userDataPath, 'data', 'games', this.gameId, 'profiles');
            
            // Ensure directory exists
            await ipcRenderer.invoke('create-directory', profilesDir);
            
            const profileId = profile.id || profile.name.toLowerCase().replace(/\s+/g, '-');
            const filePath = path.join(profilesDir, `${profileId}.json`);
            
            // Update metadata
            profile.updatedAt = new Date().toISOString();
            if (!profile.createdAt) {
                profile.createdAt = profile.updatedAt;
            }
            profile.gameId = this.gameId;
            
            const writeResult = await ipcRenderer.invoke('write-file', filePath, JSON.stringify(profile, null, 2));
            if (!writeResult.success) {
                return { success: false, error: writeResult.error };
            }
            
            return { success: true };
        } catch (error) {
            console.error('Error saving profile:', error);
            return { success: false, error: error.message };
        }
    }

    getAllProfiles() {
        return [...this.profiles];
    }

    getProfile(name) {
        return this.profiles.find(p => p.name === name || p.id === name) || null;
    }

    async createProfile(name, mods, settings) {
        if (this.getProfile(name)) {
            return { success: false, error: 'Profile already exists' };
        }

        const profileId = name.toLowerCase().replace(/\s+/g, '-');
        const enabledMods = Array.isArray(mods) ? mods.map(modId => ({
            modId: typeof modId === 'string' ? modId : (modId.name || modId.id || modId),
            version: typeof modId === 'object' ? modId.version : '1.0.0',
            enabled: true,
            settings: typeof modId === 'object' ? modId.settings : {}
        })) : [];

        const profile = {
            id: profileId,
            name: name,
            gameId: this.gameId,
            enabledMods: enabledMods,
            settings: settings || {},
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const result = await this.saveProfile(profile);
        if (result.success) {
            this.profiles.push(profile);
        }
        
        return { success: result.success, profile: result.success ? profile : null, error: result.error };
    }

    async updateProfile(name, mods, settings) {
        const profile = this.getProfile(name);
        if (!profile) {
            return { success: false, error: 'Profile not found' };
        }

        const enabledMods = Array.isArray(mods) ? mods.map(modId => ({
            modId: typeof modId === 'string' ? modId : (modId.name || modId.id || modId),
            version: typeof modId === 'object' ? modId.version : '1.0.0',
            enabled: true,
            settings: typeof modId === 'object' ? modId.settings : {}
        })) : [];

        profile.enabledMods = enabledMods;
        profile.settings = settings || {};
        profile.updatedAt = new Date().toISOString();

        const result = await this.saveProfile(profile);
        
        return { success: result.success, profile: result.success ? profile : null, error: result.error };
    }

    async deleteProfile(name) {
        const profile = this.getProfile(name);
        if (!profile) {
            return { success: false, error: 'Profile not found' };
        }

        const index = this.profiles.findIndex(p => p.name === name || p.id === name);
        if (index === -1) {
            return { success: false, error: 'Profile not found in memory' };
        }

        this.profiles.splice(index, 1);
        
        // Delete file (Note: IPC handler for delete-file would be ideal, but we can work around it)
        try {
            const userDataPathResult = await ipcRenderer.invoke('get-user-data-path');
            if (userDataPathResult.success) {
                const userDataPath = userDataPathResult.path;
                const profileId = profile.id || profile.name.toLowerCase().replace(/\s+/g, '-');
                const filePath = path.join(userDataPath, 'data', 'games', this.gameId, 'profiles', `${profileId}.json`);
                // Note: Would need delete-file IPC handler, but for now we'll just remove from memory
                // The file will be overwritten on next save or could be manually deleted
                console.warn('File deletion not implemented - file remains on disk');
            }
        } catch (error) {
            console.error('Error deleting profile file:', error);
        }
        
        return { success: true };
    }

    setCurrentProfile(name) {
        if (name && !this.getProfile(name)) {
            return false;
        }
        this.currentProfile = name;
        return true;
    }

    getCurrentProfile() {
        if (!this.currentProfile) {
            return null;
        }
        return this.getProfile(this.currentProfile);
    }

    importProfile(jsonString) {
        try {
            const profile = JSON.parse(jsonString);
            if (!profile.name) {
                return { success: false, error: 'Invalid profile format: missing name' };
            }

            // Ensure gameId matches
            if (profile.gameId && profile.gameId !== this.gameId) {
                return { success: false, error: `Profile is for game "${profile.gameId}", but current game is "${this.gameId}"` };
            }

            // If profile with same name exists, update it; otherwise create new
            const existing = this.getProfile(profile.name);
            if (existing) {
                return this.updateProfile(profile.name, profile.enabledMods || [], profile.settings || {});
            } else {
                return this.createProfile(profile.name, profile.enabledMods || [], profile.settings || {});
            }
        } catch (error) {
            return { success: false, error: `Failed to parse profile: ${error.message}` };
        }
    }

    exportProfile(name) {
        const profile = this.getProfile(name);
        if (!profile) {
            return { success: false, error: 'Profile not found' };
        }

        const jsonString = JSON.stringify(profile, null, 2);
        const filename = `${profile.name}_profile_${new Date().toISOString().split('T')[0]}.json`;
        
        return { success: true, data: jsonString, filename };
    }

    setGameId(gameId) {
        this.gameId = gameId;
        this.profiles = [];
        this.currentProfile = null;
        this.init();
    }
}

// Initialize global profile manager
if (typeof window !== 'undefined') {
    window.ModProfileManager = ModProfileManager;
    // Default to castle-story, but can be changed
    window.modProfileManager = new ModProfileManager('castle-story');
}