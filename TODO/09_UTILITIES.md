# TODO/09_UTILITIES.md - Utility Functions

## Overview

This document contains all utility functions extracted from the transcripts for the Yoja Game Launcher project. These utilities provide common functionality used across the application.

## Directory Structure

```
ElectronApp/
└── utils/
    ├── window-state.js       # Window state persistence
    ├── data-manager.js       # Data management utilities
    └── file-utils.js         # File operation utilities (optional)
```

---

## utils/window-state.js

Window state persistence utility for saving and restoring window positions, sizes, and maximized state.

### Dependencies

```javascript
const fs = require('fs');
const path = require('path');
const { app } = require('electron');
```

### Implementation

```javascript
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const WINDOW_STATE_FILE = 'window-state.json';

/**
 * Get the path to the window state file
 * @returns {string} Path to window state file
 */
function getWindowStatePath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, WINDOW_STATE_FILE);
}

/**
 * Load saved window state for a specific window
 * @param {string} windowName - Name of the window (e.g., 'launcher', 'editor')
 * @returns {Object|null} Window state object with width, height, x, y, isMaximized, or null if not found
 */
function loadWindowState(windowName) {
  try {
    const statePath = getWindowStatePath();
    
    if (!fs.existsSync(statePath)) {
      return null;
    }
    
    const content = fs.readFileSync(statePath, 'utf8');
    const states = JSON.parse(content);
    
    return states[windowName] || null;
  } catch (error) {
    console.error(`Error loading window state for ${windowName}:`, error);
    return null;
  }
}

/**
 * Save window state for a specific window
 * @param {string} windowName - Name of the window
 * @param {Object} bounds - Window bounds from getBounds() { width, height, x, y }
 * @param {boolean} isMaximized - Whether the window is maximized
 */
function saveWindowState(windowName, bounds, isMaximized) {
  try {
    const statePath = getWindowStatePath();
    let states = {};
    
    // Load existing states
    if (fs.existsSync(statePath)) {
      try {
        const content = fs.readFileSync(statePath, 'utf8');
        states = JSON.parse(content);
      } catch (e) {
        console.warn('Error loading existing window states, starting fresh:', e);
        states = {};
      }
    }
    
    // Update state for this window
    states[windowName] = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized: isMaximized || false
    };
    
    // Save updated states
    fs.writeFileSync(statePath, JSON.stringify(states, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error saving window state for ${windowName}:`, error);
  }
}

module.exports = {
  loadWindowState,
  saveWindowState
};
```

### Usage Example

```javascript
const { loadWindowState, saveWindowState } = require('./utils/window-state');

// Load state when creating window
const savedState = loadWindowState('launcher');
const bounds = savedState || { width: 1200, height: 800 };

const window = new BrowserWindow({
  width: bounds.width,
  height: bounds.height,
  x: bounds.x,
  y: bounds.y
});

if (savedState?.isMaximized) {
  window.maximize();
}

// Save state when window is closed
window.on('close', () => {
  if (!window.isDestroyed()) {
    const currentBounds = window.getBounds();
    const isMaximized = window.isMaximized();
    saveWindowState('launcher', currentBounds, isMaximized);
  }
});
```

---

## utils/data-manager.js

Data management utilities for handling game-specific data directories, mod profiles, backups, and settings.

### Dependencies

```javascript
const fs = require('fs');
const path = require('path');
```

### Implementation

```javascript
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
```

### Usage Example

```javascript
const dataManager = require('./utils/data-manager');

// Ensure game data directory exists
const gameDataDir = dataManager.ensureGameDataDirectory('castle-story');

// Load mod profile
const profile = dataManager.loadModProfile('castle-story', 'default');

// Save mod profile
dataManager.saveModProfile('castle-story', 'default', {
    id: 'default',
    name: 'Default Profile',
    gameId: 'castle-story',
    enabledMods: ['mod1', 'mod2'],
    settings: {}
});

// List all profiles
const profileIds = dataManager.listModProfiles('castle-story');
```

---

## Helper Functions (Used in main.js)

These utility functions are used in the main process but are not in separate utility files. They are included here for reference.

### Version Comparison

```javascript
/**
 * Helper function to compare version strings (e.g., "1.6.0" vs "1.7.0")
 * @param {string} version1 - First version string
 * @param {string} version2 - Second version string
 * @returns {number} Returns 1 if version1 > version2, -1 if version1 < version2, 0 if equal
 */
function compareVersions(version1, version2) {
  const v1parts = version1.split('.').map(Number);
  const v2parts = version2.split('.').map(Number);
  
  for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
    const v1part = v1parts[i] || 0;
    const v2part = v2parts[i] || 0;
    
    if (v1part > v2part) return 1;
    if (v1part < v2part) return -1;
  }
  
  return 0;
}
```

### Steam Executable Finder

```javascript
/**
 * Helper function to find Steam executable
 * @returns {string|null} Path to Steam executable or null if not found
 */
function findSteamExecutable() {
  const possiblePaths = [
    'C:\\Program Files (x86)\\Steam\\steam.exe',
    'C:\\Program Files\\Steam\\steam.exe',
    'D:\\Steam\\steam.exe',
    path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Steam', 'steam.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Steam', 'steam.exe')
  ];
  
  // Check common Steam library locations
  const userProfile = process.env.USERPROFILE || process.env.HOME;
  if (userProfile) {
    possiblePaths.push(path.join(userProfile, 'Steam', 'steam.exe'));
  }
  
  for (const steamPath of possiblePaths) {
    if (fs.existsSync(steamPath)) {
      return steamPath;
    }
  }
  
  return null;
}
```

### Steam Process Checker

```javascript
/**
 * Helper function to check if Steam process is running
 * @returns {boolean} True if Steam is running, false otherwise
 */
function isSteamRunning() {
  try {
    const { execSync } = require('child_process');
    if (process.platform === 'win32') {
      const result = execSync('tasklist /FI "IMAGENAME eq Steam.exe" 2>nul', { encoding: 'utf8' });
      return result.includes('Steam.exe');
    }
    return false;
  } catch (error) {
    return false;
  }
}
```

### Steam Game Launcher

```javascript
/**
 * Helper function to launch game via Steam with better error handling
 * @param {string} gameId - Steam app ID
 * @param {string} steamPath - Path to Steam executable
 * @param {string|null} gamePath - Optional game installation path
 * @returns {Promise<Object>} Result object with success status and method used
 */
async function launchViaSteam(gameId, steamPath, gamePath = null) {
  const steamDir = path.dirname(steamPath);
  
  // First, try launching directly via Steam URL protocol (more reliable)
  try {
    const steamUrl = `steam://run/${gameId}`;
    shell.openExternal(steamUrl);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true, method: 'steam-url' };
  } catch (error) {
    console.warn('Steam URL launch failed, trying command line:', error);
  }
  
  // Fallback: Use Steam command line
  // Check if Steam is running first
  const steamRunning = isSteamRunning();
  
  if (!steamRunning) {
    // Start Steam first if not running
    console.log('Steam is not running, starting it first...');
    spawn(steamPath, [], { 
      cwd: steamDir,
      detached: true,
      stdio: 'ignore'
    });
    
    // Wait for Steam to start and authenticate (give it more time)
    console.log('Waiting for Steam to start...');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  // Now launch the game
  spawn(steamPath, ['-applaunch', gameId], { 
    cwd: steamDir,
    detached: true,
    stdio: 'ignore',
    shell: false
  });
  
  return { success: true, method: 'steam-cli' };
}
```

### Directory Size Calculator

```javascript
/**
 * Calculate the total size of a directory
 * @param {string} dirPath - Path to directory
 * @returns {number} Total size in bytes
 */
function getDirectorySize(dirPath) {
  let totalSize = 0;
  
  try {
    if (!fs.existsSync(dirPath)) {
      return 0;
    }
    
    const stats = fs.statSync(dirPath);
    
    if (stats.isFile()) {
      return stats.size;
    }
    
    if (stats.isDirectory()) {
      const files = fs.readdirSync(dirPath);
      
      for (const file of files) {
        const filePath = path.join(dirPath, file);
        totalSize += getDirectorySize(filePath);
      }
    }
  } catch (error) {
    console.error(`Error calculating directory size for ${dirPath}:`, error);
  }
  
  return totalSize;
}
```

### Generic Executable Finder

```javascript
/**
 * Helper function to find executable in Components directory
 * @param {string} componentName - Name of the component (e.g., 'LANServer')
 * @param {string} exeName - Name of the executable (e.g., 'LANServer.exe')
 * @returns {string|null} Path to executable or null if not found
 */
function findExecutable(componentName, exeName) {
  // Try different target frameworks
  const frameworks = ['net9.0-windows', 'net8.0', 'net8.0-windows', 'net7.0-windows', 'net6.0-windows'];
  const configs = ['Release', 'Debug'];
  
  const possiblePaths = [];
  
  // Generate paths for all framework/config combinations
  for (const framework of frameworks) {
    for (const config of configs) {
      possiblePaths.push(
        path.join(__dirname, '../Components', componentName, 'bin', config, framework, exeName),
        path.join(__dirname, '../Components', componentName, 'bin', config, exeName),
        path.join(process.cwd(), 'Components', componentName, 'bin', config, framework, exeName),
        path.join(process.cwd(), 'Components', componentName, 'bin', config, exeName)
      );
    }
  }
  
  for (const testPath of possiblePaths) {
    if (fs.existsSync(testPath)) {
      return testPath;
    }
  }
  
  return null;
}
```

---

## Integration Points

### Window State Management

- Used by: `main/windows.js`, window creation functions
- Files: All window types (launcher, editor, modManager, etc.)
- Purpose: Persist window positions and sizes across app restarts

### Data Manager

- Used by: IPC handlers in `main/main.js`
- IPC Handlers:
  - `save-game-settings`
  - `load-game-settings`
  - `get-mod-profiles`
  - `load-mod-profile`
  - `save-mod-profile`
  - `delete-mod-profile`
- Purpose: Manage game-specific data, mod profiles, backups

### Helper Functions

- Used by: Main process for game launching, version checking, process management
- Purpose: Provide common functionality for Steam integration, version comparison, file operations

---

## Dependencies

### Required npm packages

No additional packages required - all utilities use Node.js built-in modules:
- `fs` - File system operations
- `path` - Path manipulation
- `child_process` - Process execution (for helper functions)

### Electron APIs

- `app.getPath('userData')` - Get user data directory
- `shell.openExternal()` - Open external URLs (for Steam integration)
- `BrowserWindow` - Window management (for window state)

---

## Implementation Notes

1. **Window State**: Window state is stored in a single JSON file (`window-state.json`) in the user data directory. Each window's state is stored as a property with the window name as the key.

2. **Data Manager**: All game data is organized under `data/games/{gameId}/` with subdirectories for profiles, mods, backups, settings, and cache.

3. **Error Handling**: All utilities include try-catch blocks and return null/false on errors to prevent crashes. Errors are logged to console for debugging.

4. **Directory Creation**: All directory creation functions use `recursive: true` to ensure parent directories are created if needed.

5. **Path Handling**: All paths use `path.join()` for cross-platform compatibility, though the app is primarily Windows-focused.

6. **Steam Integration**: Steam helper functions handle Windows-specific paths and process checking. Steam URL protocol is preferred over command-line launching for better reliability.

---

## Testing Considerations

1. **Window State**: Test window state persistence across app restarts, multiple monitors, and different screen resolutions.

2. **Data Manager**: Test directory creation, file I/O, JSON parsing/stringifying, and error handling for missing files/directories.

3. **Helper Functions**: Test Steam detection on different Windows configurations, version comparison edge cases, and directory size calculation for large directories.

---

## Future Enhancements

1. **File Utils Module**: Consider extracting file operation utilities (read-file, write-file, check-path-exists) into a separate `file-utils.js` module.

2. **Logging Utility**: Create a centralized logging utility for consistent log formatting and file output.

3. **Error Handler**: Create a centralized error handling utility for consistent error reporting and user notifications.

4. **Path Utilities**: Extract path manipulation helpers into a separate module if more path utilities are needed.
