// Data Manager - Utility functions for managing user data
const fs = require('fs');
const path = require('path');

/**
 * Get game data directory path
 * @param {string} gameId - Game ID
 * @returns {string} Game data directory path
 */
function getGameDataDirectory(gameId) {
    const appPath = require('electron').app?.getPath('userData') || process.cwd();
    const dataPath = path.join(appPath, 'data', 'games', gameId);
    return dataPath;
}

/**
 * Ensure game data directory exists
 * @param {string} gameId - Game ID
 * @returns {string} Game data directory path
 */
function ensureGameDataDirectory(gameId) {
    const gameDataDir = getGameDataDirectory(gameId);
    const subdirs = ['profiles', 'mods', 'backups', 'settings', 'cache'];
    
    if (!fs.existsSync(gameDataDir)) {
        fs.mkdirSync(gameDataDir, { recursive: true });
    }
    
    // Ensure subdirectories exist
    for (const subdir of subdirs) {
        const subdirPath = path.join(gameDataDir, subdir);
        if (!fs.existsSync(subdirPath)) {
            fs.mkdirSync(subdirPath, { recursive: true });
        }
    }
    
    // Ensure latest backup directory exists
    const latestBackupDir = path.join(gameDataDir, 'backups', 'latest');
    if (!fs.existsSync(latestBackupDir)) {
        fs.mkdirSync(latestBackupDir, { recursive: true });
    }
    
    return gameDataDir;
}

/**
 * Get mod library directory path
 * @returns {string} Mod library directory path
 */
function getModLibraryDirectory() {
    const appPath = require('electron').app?.getPath('userData') || process.cwd();
    return path.join(appPath, 'data', 'mods');
}

/**
 * Ensure mod library directory exists
 * @returns {string} Mod library directory path
 */
function ensureModLibraryDirectory() {
    const modLibDir = getModLibraryDirectory();
    if (!fs.existsSync(modLibDir)) {
        fs.mkdirSync(modLibDir, { recursive: true });
    }
    return modLibDir;
}

/**
 * Get plugins directory path
 * @returns {string} Plugins directory path
 */
function getPluginsDirectory() {
    const appPath = require('electron').app?.getPath('userData') || process.cwd();
    return path.join(appPath, 'data', 'plugins');
}

/**
 * Ensure plugins directory exists
 * @returns {string} Plugins directory path
 */
function ensurePluginsDirectory() {
    const pluginsDir = getPluginsDirectory();
    if (!fs.existsSync(pluginsDir)) {
        fs.mkdirSync(pluginsDir, { recursive: true });
    }
    return pluginsDir;
}

/**
 * Get backup directory for a game
 * @param {string} gameId - Game ID
 * @param {boolean} latest - If true, return latest backup directory, otherwise timestamped
 * @returns {string} Backup directory path
 */
function getBackupDirectory(gameId, latest = false) {
    const gameDataDir = getGameDataDirectory(gameId);
    if (latest) {
        return path.join(gameDataDir, 'backups', 'latest');
    } else {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupDir = path.join(gameDataDir, 'backups', timestamp);
        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
        }
        return backupDir;
    }
}

/**
 * Get mod profile directory for a game
 * @param {string} gameId - Game ID
 * @returns {string} Mod profiles directory path
 */
function getProfilesDirectory(gameId) {
    const gameDataDir = getGameDataDirectory(gameId);
    return path.join(gameDataDir, 'profiles');
}

/**
 * Load mod profile
 * @param {string} gameId - Game ID
 * @param {string} profileId - Profile ID
 * @returns {Object|null} Profile object or null if not found
 */
function loadModProfile(gameId, profileId) {
    try {
        const profilesDir = getProfilesDirectory(gameId);
        const profilePath = path.join(profilesDir, `${profileId}.json`);
        
        if (!fs.existsSync(profilePath)) {
            return null;
        }
        
        const content = fs.readFileSync(profilePath, 'utf8');
        return JSON.parse(content);
    } catch (error) {
        console.error(`Error loading mod profile ${profileId} for game ${gameId}:`, error);
        return null;
    }
}

/**
 * Save mod profile
 * @param {string} gameId - Game ID
 * @param {string} profileId - Profile ID
 * @param {Object} profile - Profile object
 * @returns {boolean} Success status
 */
function saveModProfile(gameId, profileId, profile) {
    try {
        const profilesDir = getProfilesDirectory(gameId);
        
        // Ensure directory exists
        if (!fs.existsSync(profilesDir)) {
            fs.mkdirSync(profilesDir, { recursive: true });
        }
        
        const profilePath = path.join(profilesDir, `${profileId}.json`);
        
        // Update metadata
        profile.updatedAt = new Date().toISOString();
        if (!profile.createdAt) {
            profile.createdAt = profile.updatedAt;
        }
        
        fs.writeFileSync(profilePath, JSON.stringify(profile, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error(`Error saving mod profile ${profileId} for game ${gameId}:`, error);
        return false;
    }
}

/**
 * List mod profiles for a game
 * @param {string} gameId - Game ID
 * @returns {Array} Array of profile IDs
 */
function listModProfiles(gameId) {
    try {
        const profilesDir = getProfilesDirectory(gameId);
        
        if (!fs.existsSync(profilesDir)) {
            return [];
        }
        
        const files = fs.readdirSync(profilesDir);
        const profiles = files
            .filter(file => file.endsWith('.json'))
            .map(file => file.replace('.json', ''));
        
        return profiles;
    } catch (error) {
        console.error(`Error listing mod profiles for game ${gameId}:`, error);
        return [];
    }
}

/**
 * Delete mod profile
 * @param {string} gameId - Game ID
 * @param {string} profileId - Profile ID
 * @returns {boolean} Success status
 */
function deleteModProfile(gameId, profileId) {
    try {
        const profilesDir = getProfilesDirectory(gameId);
        const profilePath = path.join(profilesDir, `${profileId}.json`);
        
        if (fs.existsSync(profilePath)) {
            fs.unlinkSync(profilePath);
            return true;
        }
        
        return false;
    } catch (error) {
        console.error(`Error deleting mod profile ${profileId} for game ${gameId}:`, error);
        return false;
    }
}

module.exports = {
    getGameDataDirectory,
    ensureGameDataDirectory,
    getModLibraryDirectory,
    ensureModLibraryDirectory,
    getPluginsDirectory,
    ensurePluginsDirectory,
    getBackupDirectory,
    getProfilesDirectory,
    loadModProfile,
    saveModProfile,
    listModProfiles,
    deleteModProfile
};
