# TODO/01_MAIN_APP.md

## Main Application Code Extraction

This document contains the extracted main application code from `cursor_main.md` for the YoJa Game Launcher project.

---

## File Structure

```
ElectronApp/
├── package.json           # Main package configuration
└── main/
    ├── main.js            # Electron main process entry point
    └── windows.js         # Window management (NOTE: Implementation not found in cursor_main.md)
```

---

## 1. package.json

**Location**: Root directory

```json
{
  "name": "yoja-game-launcher",
  "version": "2.0.0",
  "description": "YoJa Game Launcher - A universal modding and multiplayer enhancement tool with support for multiple games",
  "main": "main/main.js",
  "homepage": "https://github.com/CrudePixels/CastleStory-Modding-Tool",
  "scripts": {
    "start": "electron .",
    "dev": "electron . --dev",
    "build": "electron-builder",
    "build-win": "electron-builder --win --config.win.sign=null",
    "build-portable": "electron-builder --win portable --config.win.sign=null",
    "dist": "npm run build",
    "pack": "electron-builder --dir --config.win.sign=null",
    "postinstall": "electron-builder install-app-deps"
  },
  "keywords": [
    "castle-story",
    "modding",
    "lua",
    "multiplayer",
    "lan",
    "game-tools"
  ],
  "author": "CrudePixels",
  "license": "MIT",
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.6.4",
    "electron-packager": "^17.1.2"
  },
  "dependencies": {
    "monaco-editor": "^0.45.0",
    "ws": "^8.14.2"
  },
  "build": {
    "appId": "com.yoja.gamelauncher",
    "productName": "YoJa Game Launcher",
    "directories": {
      "output": "dist"
    },
    "forceCodeSigning": false,
    "files": [
      "main/**/*",
      "renderer/**/*",
      "utils/**/*",
      "config/**/*",
      "assets/**/*",
      "Components/**/*",
      "node_modules/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": [
            "x64"
          ]
        },
        {
          "target": "portable",
          "arch": [
            "x64"
          ]
        }
      ],
      "icon": "assets/icon.ico",
      "requestedExecutionLevel": "asInvoker",
      "sign": null,
      "signingHashAlgorithms": []
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    },
    "portable": {
      "artifactName": "CastleStoryModdingTool_v${version}_Portable.exe"
    }
  }
}
```

---

## 2. main/main.js

**Location**: `main/main.js`

**Note**: This file is very large. Key sections are extracted below. The complete implementation includes IPC handlers, system tray, menu system, game launching, and process management.

### Imports and Initial Setup

```javascript
const { app, Menu, Tray, ipcMain, dialog, shell, BrowserWindow, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { createWindow, closeAllWindows, getWindow } = require('./windows');
const { 
  LANServer, 
  LANClient, 
  RelayServer, 
  RelayClient, 
  getPublicIP, 
  generateRoomCode,
  CONNECTION_MODE,
  RELAY_PORT 
} = require('./lan-networking');
const { getGamesList, getGameProfile } = require('./game-profiles');

let serverProcesses = {
  lanServer: null,
  lanClient: null,
  multiplayerServer: null
};

// Native LAN instances
let lanServerInstance = null;
let lanClientInstance = null;
let relayServerInstance = null;
let relayClientInstance = null;

// System tray
let tray = null;
let isQuitting = false;
```

### App Initialization

```javascript
// App initialization
app.whenReady().then(() => {
  createWindow('launcher');
  createMenu();
  createSystemTray();

  app.on('activate', () => {
    if (require('electron').BrowserWindow.getAllWindows().length === 0) {
      createWindow('launcher');
    }
  });
});
```

### System Tray

```javascript
// System Tray
function createSystemTray() {
  try {
    // Try to load custom icon
    const iconPath = path.join(__dirname, '..', 'renderer', 'images', 'tray-icon.png');
    if (fs.existsSync(iconPath)) {
      tray = new Tray(iconPath);
    } else {
      // Create a simple colored icon as fallback
      const iconData = nativeImage.createFromDataURL(
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAbwAAAG8B8aLcQwAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABSSURBVDiN7dKxDQAgCATA/zNcxYZFWMANHMENHMENXMUBbI1a2KF5OeaQiIhIGYBWuqMbMLoDsCvdgKQFcDsDsMsBpA8A6wKQfgDYPQD4DwAewAH2sxgHs8CjJgAAAABJRU5ErkJggg=='
      );
      tray = new Tray(iconData);
    }
  } catch (e) {
    console.error('Failed to create tray icon:', e);
    return; // Exit early if tray creation fails
  }

  if (!tray) {
    console.error('Tray is null after creation');
    return;
  }

  tray.setToolTip('YoJa Game Launcher');
  
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: 'Show Launcher', 
      click: () => {
        const launcher = getWindow('launcher');
        if (launcher && !launcher.isDestroyed()) {
          launcher.show();
          launcher.focus();
        } else {
          createWindow('launcher');
        }
      }
    },
    { 
      label: 'LAN Server', 
      click: () => {
        const server = getWindow('lanServer');
        if (server && !server.isDestroyed()) {
          server.show();
          server.focus();
        } else {
          createWindow('lanServer');
        }
      }
    },
    { 
      label: 'LAN Client', 
      click: () => {
        const client = getWindow('lanClient');
        if (client && !client.isDestroyed()) {
          client.show();
          client.focus();
        } else {
          createWindow('lanClient');
        }
      }
    },
    { type: 'separator' },
    { 
      label: 'Quit', 
      click: () => {
        isQuitting = true;
        // Clean up tray
        if (tray) {
          tray.destroy();
          tray = null;
        }
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
  
  tray.on('click', () => {
    const launcher = getWindow('launcher');
    if (launcher && !launcher.isDestroyed()) {
      if (launcher.isVisible()) {
        launcher.hide();
      } else {
        launcher.show();
        launcher.focus();
      }
    } else {
      createWindow('launcher');
    }
  });
}

app.on('window-all-closed', (event) => {
  // Don't quit if system tray is active - just hide windows
  if (tray && !isQuitting) {
    // On Windows/Linux, hide windows instead of quitting
    if (process.platform !== 'darwin') {
      event.preventDefault();
      // Windows are already closed, tray will keep app running
      return;
    }
  }
  
  // Quit if tray doesn't exist or we're explicitly quitting
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
```

### Application Menu

```javascript
// Application menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Editor',
          accelerator: 'CmdOrCtrl+E',
          click: () => createWindow('editor')
        },
        {
          label: 'Open Mod Manager',
          accelerator: 'CmdOrCtrl+M',
          click: () => createWindow('modManager')
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => app.quit()
        }
      ]
    },
    {
      label: 'Tools',
      submenu: [
        {
          label: 'Memory Patch Editor',
          click: () => createWindow('memoryPatch')
        },
        {
          label: 'Team Manager',
          click: () => createWindow('teamManager')
        },
        { type: 'separator' },
        {
          label: 'LAN Server',
          click: () => createWindow('lanServer')
        },
        {
          label: 'LAN Client',
          click: () => createWindow('lanClient')
        },
        { type: 'separator' },
        {
          label: 'Log Viewer',
          click: () => createWindow('logViewer')
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Developer Tools',
          accelerator: process.platform === 'darwin' ? 'Alt+Cmd+I' : 'Ctrl+Shift+I',
          click: (item, focusedWindow) => {
            if (focusedWindow) {
              focusedWindow.webContents.toggleDevTools();
            }
          }
        },
        { type: 'separator' },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: (item, focusedWindow) => {
            if (focusedWindow) {
              focusedWindow.reload();
            }
          }
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            const mainWindow = require('./windows').getWindow('launcher') || BrowserWindow.getAllWindows()[0];
            if (mainWindow) {
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'About YoJa Game Launcher',
                message: 'YoJa Game Launcher v2.0.0',
                detail: 'A universal modding and multiplayer enhancement tool with support for multiple games.\n\nBuilt with Electron for cross-platform compatibility.'
              });
            }
          }
        },
        {
          label: 'GitHub Repository',
          click: () => {
            shell.openExternal('https://github.com/CrudePixels/CastleStory-Modding-Tool');
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}
```

---

## 3. IPC Handlers

The main.js file contains extensive IPC handlers. Key handlers are organized by category:

### IPC Handlers - Game Profiles

```javascript
// IPC Handlers - Game Profiles
ipcMain.handle('get-games-list', async () => {
  try {
    return getGamesList();
  } catch (error) {
    return { success: false, error: error.message, games: [] };
  }
});

ipcMain.handle('load-game-profile', async (event, gameId) => {
  try {
    return getGameProfile(gameId);
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

### IPC Handlers - DevTools

```javascript
// IPC Handlers - DevTools
ipcMain.on('toggle-devtools', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) {
    window.webContents.toggleDevTools();
  }
});
```

### IPC Handlers - Window Management

```javascript
// IPC Handlers - Window Management
ipcMain.handle('open-editor', () => {
  console.log('IPC: open-editor called');
  try {
    createWindow('editor');
    console.log('Editor window created');
    return true;
  } catch (error) {
    console.error('Error creating editor window:', error);
    return false;
  }
});

ipcMain.handle('open-mod-manager', () => {
  console.log('IPC: open-mod-manager called');
  try {
    createWindow('modManager');
    console.log('Mod Manager window created');
    return true;
  } catch (error) {
    console.error('Error creating mod manager window:', error);
    return false;
  }
});

ipcMain.handle('open-log-viewer', () => {
  createWindow('logViewer');
  return true;
});

ipcMain.handle('open-memory-patch-editor', () => {
  console.log('IPC: open-memory-patch-editor called');
  try {
    createWindow('memoryPatch');
    console.log('Memory Patch Editor window created');
    return true;
  } catch (error) {
    console.error('Error creating memory patch editor window:', error);
    return false;
  }
});

ipcMain.handle('open-team-manager', () => {
  console.log('IPC: open-team-manager called');
  try {
    createWindow('teamManager');
    console.log('Team Manager window created');
    return true;
  } catch (error) {
    console.error('Error creating team manager window:', error);
    return false;
  }
});

ipcMain.handle('get-app-version', () => {
  try {
    const packageJson = require('../package.json');
    return packageJson.version || app.getVersion();
  } catch (error) {
    return app.getVersion();
  }
});
```

### IPC Handlers - External URLs

```javascript
// Open external URL
ipcMain.handle('open-external', async (event, url) => {
  try {
    await shell.openExternal(url);
    return true;
  } catch (error) {
    console.error('Error opening external URL:', error);
    return false;
  }
});

// Check for updates on GitHub
ipcMain.handle('check-github-version', async () => {
  try {
    const https = require('https');
    const GITHUB_REPO = 'CrudePixels/YoJa-Game-Launcher';
    const VERSION_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
    
    return new Promise((resolve, reject) => {
      const options = {
        headers: {
          'User-Agent': 'YoJa-Game-Launcher/2.0'
        }
      };
      
      https.get(VERSION_URL, options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            if (res.statusCode === 200) {
              const release = JSON.parse(data);
              const latestVersion = release.tag_name.replace(/^v/, ''); // Remove 'v' prefix if present
              const currentVersion = require('../package.json').version || app.getVersion();
              const downloadUrl = release.html_url;
              const releaseNotes = release.body || '';
              const isUpdateAvailable = compareVersions(latestVersion, currentVersion) > 0;
              
              resolve({
                success: true,
                currentVersion,
                latestVersion,
                isUpdateAvailable,
                downloadUrl,
                releaseNotes,
                releaseName: release.name || release.tag_name
              });
            } else if (res.statusCode === 404) {
              resolve({
                success: false,
                error: 'No releases found on GitHub'
              });
            } else {
              resolve({
                success: false,
                error: `GitHub API returned status ${res.statusCode}`
              });
            }
          } catch (error) {
            resolve({
              success: false,
              error: error.message
            });
          }
        });
      }).on('error', (error) => {
        resolve({
          success: false,
          error: error.message
        });
      });
    });
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

// Helper function to compare version strings (e.g., "1.6.0" vs "1.7.0")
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

### IPC Handlers - File System

```javascript
// IPC Handlers - File System
ipcMain.handle('check-path-exists', (event, filePath) => {
  return { exists: fs.existsSync(filePath) };
});

ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return { success: true, content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-file', async (event, filePath, content) => {
  try {
    if (fs.existsSync(filePath)) {
      const backupPath = filePath + '.bak';
      try {
        fs.copyFileSync(filePath, backupPath);
      } catch (backupError) {
        // Silently fail backup
      }
    }
    fs.writeFileSync(filePath, content, 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('append-to-file', async (event, filePath, content) => {
  try {
    // Create directory if it doesn't exist
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.appendFileSync(filePath, content, 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('create-directory', async (event, dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-user-data-path', async () => {
  try {
    return { success: true, path: app.getPath('userData') };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-log-files', async () => {
  try {
    const logDir = path.join(app.getPath('userData'), 'logs');
    if (!fs.existsSync(logDir)) {
      return { success: true, files: [] };
    }
    
    const logFiles = fs.readdirSync(logDir)
      .filter(f => f.endsWith('.log'))
      .map(file => {
        const filePath = path.join(logDir, file);
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          return {
            name: file,
            path: filePath,
            content: content
          };
        } catch (error) {
          console.error(`Error reading log file ${file}:`, error);
          return null;
        }
      })
      .filter(f => f !== null);
    
    return { success: true, files: logFiles };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-item-in-folder', async (event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return { success: false, error: 'File or folder does not exist' };
    }
    shell.showItemInFolder(path.resolve(filePath));
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-open-dialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), options);
    return result;
  } catch (error) {
    return { canceled: true, error: error.message };
  }
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  try {
    const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), options);
    return result;
  } catch (error) {
    return { canceled: true, error: error.message };
  }
});
```

### IPC Handlers - Dialogs

```javascript
// IPC Handlers - Dialogs
ipcMain.handle('open-folder-dialog', async (event, title) => {
  const mainWindow = require('./windows').getWindow('launcher') || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showOpenDialog(mainWindow || null, {
    title: title || 'Select Folder',
    properties: ['openDirectory']
  });
  return result;
});

ipcMain.handle('open-file-dialog', async (event, title, filters) => {
  const mainWindow = require('./windows').getWindow('launcher') || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showOpenDialog(mainWindow || null, {
    title: title || 'Select File',
    properties: ['openFile'],
    filters: filters || [
      { name: 'All Files', extensions: ['*'] },
      { name: 'DLL Files', extensions: ['dll'] },
      { name: 'Lua Files', extensions: ['lua'] },
      { name: 'JSON Files', extensions: ['json'] }
    ]
  });
  // Return format compatible with existing code
  if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
    return { success: true, filePath: result.filePaths[0], filePaths: result.filePaths };
  }
  return { success: false, canceled: true };
});

ipcMain.handle('save-file-dialog', async () => {
  const mainWindow = require('./windows').getWindow('launcher') || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showSaveDialog(mainWindow || null, {
    filters: [
      { name: 'Lua Files', extensions: ['lua'] },
      { name: 'JSON Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  return result;
});
```

### IPC Handlers - Game Launch

```javascript
// Helper function to find Steam executable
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

// Helper function to check if Steam process is running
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

// Helper function to launch game via Steam with better error handling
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

// IPC Handlers - Game Launch
ipcMain.handle('launch-castle-story', async (event, gamePath) => {
  try {
    const gameId = '230190';
    const steamPath = findSteamExecutable();
    
    if (!steamPath) {
      // If gamePath is provided and game exe exists, try launching directly
      if (gamePath) {
        const gameExe = path.join(gamePath, 'Castle Story.exe');
        if (fs.existsSync(gameExe)) {
          spawn(gameExe, [], { 
            cwd: gamePath,
            detached: true,
            stdio: 'ignore'
          });
          return { success: true, method: 'direct', message: 'Game launched directly. Make sure Steam is running for DRM validation if required.' };
        }
      }
      return { success: false, error: 'Steam not found and game executable not available' };
    }
    
    // Launch via Steam with better error handling
    const result = await launchViaSteam(gameId, steamPath, gamePath);
    
    if (result.success) {
      return { 
        success: true, 
        method: result.method || 'steam',
        message: 'Game launched via Steam. If you see a "No licenses" error, make sure you are logged into Steam and own the game on your account.'
      };
    }
    
    return result;
  } catch (error) {
    return { 
      success: false, 
      error: `Failed to launch game: ${error.message}. Make sure Steam is running and you are logged in.` 
    };
  }
});
```

### IPC Handlers - Mod Management

```javascript
// IPC Handler - Scan for mods in Components/Mods directory
ipcMain.handle('scan-mods-directory', async (event, modsPath) => {
  try {
    if (!modsPath) {
      // Try multiple possible paths for Components/Mods
      const possiblePaths = [];
      
      // 1. In packaged app - Components/Mods next to executable or in resources
      if (app.isPackaged) {
        // Portable/build output location
        possiblePaths.push(path.join(path.dirname(process.execPath), 'Components/Mods'));
        // Inside app.asar resources
        possiblePaths.push(path.join(app.getAppPath(), 'Components/Mods'));
      } else {
        // Development - in root directory
        possiblePaths.push(path.join(__dirname, '../Components/Mods'));
      }
      
      // 2. Relative to current working directory
      possiblePaths.push(path.join(process.cwd(), 'Components/Mods'));
      if (process.cwd() !== __dirname) {
        possiblePaths.push(path.join(process.cwd(), '../Components/Mods'));
      }
      
      // 3. Hardcoded development path (if exists)
      const devPath = 'D:\\MyProjects\\CASTLE STORY\\CastleStoryModdingTool\\Components\\Mods';
      if (fs.existsSync(devPath)) {
        possiblePaths.unshift(devPath); // Add to front for priority
      }

      // Find the first path that exists
      for (const testPath of possiblePaths) {
        try {
          if (fs.existsSync(testPath)) {
            modsPath = testPath;
            console.log(`Found mods directory at: ${modsPath}`);
            break;
          }
        } catch (e) {
          // Continue searching
        }
      }

      // If no path found, return empty array
      if (!modsPath || !fs.existsSync(modsPath)) {
        console.log('Mods directory not found, returning empty list');
        return { success: true, mods: [] };
      }
    }

    if (!fs.existsSync(modsPath)) {
      console.log(`Mods path does not exist: ${modsPath}`);
      return { success: true, mods: [] };
    }

    console.log(`Scanning mods directory: ${modsPath}`);
    const modDirs = fs.readdirSync(modsPath, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);

    console.log(`Found ${modDirs.length} mod directories:`, modDirs);

    const mods = [];

    for (const modDir of modDirs) {
      const modPath = path.join(modsPath, modDir);
      const modJsonPath = path.join(modPath, 'mod.json');

      if (fs.existsSync(modJsonPath)) {
        try {
          const modJsonContent = fs.readFileSync(modJsonPath, 'utf8');
          const modData = JSON.parse(modJsonContent);
          
          const modInfo = {
            name: modData.name || modDir,
            version: modData.version || '1.0.0',
            author: modData.author || 'Unknown',
            description: modData.description || '',
            modPath: modPath,
            configPath: modJsonPath,
            integrationType: modData.integrationType || 'FileModification',
            features: modData.features || [],
            settings: modData.settings || {},
            lastModified: fs.statSync(modPath).mtime.getTime(),
            dependencies: modData.dependencies || [],
            priority: modData.priority || 0
          };

          mods.push(modInfo);
          console.log(`Loaded mod: ${modInfo.name} from ${modPath}`);
        } catch (error) {
          console.error(`Error parsing mod.json for ${modDir}:`, error.message);
        }
      } else {
        console.log(`No mod.json found in ${modDir}`);
      }
    }

    // Sort by priority (higher first) then by name
    mods.sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return a.name.localeCompare(b.name);
    });

    console.log(`Successfully scanned ${mods.length} mods`);
    return { success: true, mods: mods };
  } catch (error) {
    console.error('Error scanning mods directory:', error);
    return { success: false, error: error.message, stack: error.stack };
  }
});

ipcMain.handle('list-directory', async (event, dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) {
      return { success: false, error: 'Directory does not exist' };
    }
    const items = fs.readdirSync(dirPath, { withFileTypes: true });
    const result = items.map(item => ({
      name: item.name,
      isDirectory: item.isDirectory(),
      path: path.join(dirPath, item.name)
    }));
    return { success: true, items: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

### Cleanup on App Quit

```javascript
// Cleanup on app quit - unified handler
app.on('before-quit', async (event) => {
  // If we're not explicitly quitting and tray exists, prevent quit and hide windows
  if (!isQuitting && tray) {
    event.preventDefault();
    
    // Hide all windows instead of closing
    BrowserWindow.getAllWindows().forEach(window => {
      if (!window.isDestroyed()) {
        window.hide();
      }
    });
    return;
  }

  // Clean up tray first
  if (tray) {
    try {
      tray.destroy();
      tray = null;
    } catch (error) {
      console.error('Error destroying tray:', error);
    }
  }

  // Stop all native LAN instances first
  if (lanServerInstance) {
    try {
      await lanServerInstance.stop();
      lanServerInstance = null;
    } catch (error) {
      console.error('Error stopping LAN server:', error);
    }
  }
  if (lanClientInstance) {
    try {
      lanClientInstance.disconnect();
      lanClientInstance = null;
    } catch (error) {
      console.error('Error disconnecting LAN client:', error);
    }
  }
  
  // Stop all spawned processes
  if (serverProcesses.lanServer && !serverProcesses.lanServer.killed) {
    try {
      serverProcesses.lanServer.kill();
      serverProcesses.lanServer = null;
    } catch (error) {
      console.error('Error killing LAN server process:', error);
    }
  }
  if (serverProcesses.lanClient && !serverProcesses.lanClient.killed) {
    try {
      serverProcesses.lanClient.kill();
      serverProcesses.lanClient = null;
    } catch (error) {
      console.error('Error killing LAN client process:', error);
    }
  }
  if (serverProcesses.multiplayerServer && !serverProcesses.multiplayerServer.killed) {
    try {
      serverProcesses.multiplayerServer.kill();
      serverProcesses.multiplayerServer = null;
    } catch (error) {
      console.error('Error killing multiplayer server process:', error);
    }
  }
  
  closeAllWindows();
});
```

**Note**: Additional IPC handlers exist for LAN networking, game settings, backups, and memory operations. These are extensive and may be covered in other TODO files. The handlers shown above represent the core main application functionality.

---

## 4. windows.js

**Location**: `main/windows.js`

**Source**: `cursor_build.md` (lines 530-871)

### Complete Implementation

```javascript
const { BrowserWindow } = require('electron');
const path = require('path');
const { loadWindowState, saveWindowState } = require('../utils/window-state');

// Window configurations
const WINDOW_CONFIGS = {
  launcher: {
    defaultBounds: { width: 1200, height: 800 },
    minSize: { width: 800, height: 600 },
    htmlFile: 'launcher.html'
  },
  editor: {
    defaultBounds: { width: 1400, height: 900 },
    minSize: { width: 1000, height: 700 },
    htmlFile: 'editor.html'
  },
  modManager: {
    defaultBounds: { width: 1000, height: 800 },
    minSize: { width: 800, height: 600 },
    htmlFile: 'modmanager.html'
  },
  logViewer: {
    defaultBounds: { width: 900, height: 700 },
    minSize: { width: 700, height: 500 },
    htmlFile: 'logviewer.html'
  },
  lanServer: {
    defaultBounds: { width: 1100, height: 750 },
    minSize: { width: 900, height: 600 },
    htmlFile: 'lanserver.html'
  },
  lanClient: {
    defaultBounds: { width: 1000, height: 700 },
    minSize: { width: 800, height: 550 },
    htmlFile: 'lanclient.html'
  },
  memoryPatch: {
    defaultBounds: { width: 1200, height: 800 },
    minSize: { width: 900, height: 600 },
    htmlFile: 'memorypatch.html'
  },
  teamManager: {
    defaultBounds: { width: 1200, height: 800 },
    minSize: { width: 900, height: 600 },
    htmlFile: 'teammanager.html'
  }
};

// Store window references
const windows = {
  launcher: null,
  editor: null,
  modManager: null,
  logViewer: null,
  lanServer: null,
  lanClient: null,
  memoryPatch: null,
  teamManager: null
};

function createWindow(windowName, parent = null) {
  const config = WINDOW_CONFIGS[windowName];
  if (!config) {
    throw new Error(`Unknown window type: ${windowName}`);
  }

  // Check if window already exists
  if (windows[windowName] && !windows[windowName].isDestroyed()) {
    windows[windowName].focus();
    return windows[windowName];
  }

  // Load saved window state
  const savedState = loadWindowState(windowName);
  const bounds = savedState || config.defaultBounds;

  const windowOptions = {
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: config.minSize.width,
    minHeight: config.minSize.height,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
      webSecurity: false,
      devTools: true
    },
    parent: parent || undefined,
    show: false
  };

  // Create the window
  const window = new BrowserWindow(windowOptions);
  windows[windowName] = window;

  // Restore maximized state
  if (savedState?.isMaximized) {
    window.maximize();
  }

  // Load HTML file
  const htmlPath = path.join(__dirname, '../renderer/pages', config.htmlFile);
  console.log(`Loading HTML file: ${htmlPath}`);
  console.log(`File exists: ${require('fs').existsSync(htmlPath)}`);
  window.loadFile(htmlPath);

  // Show when ready
  window.once('ready-to-show', () => {
    window.show();
    console.log(`Window ${windowName} is ready and shown`);
    if (process.env.NODE_ENV === 'development' || process.argv.includes('--debug')) {
      window.webContents.openDevTools();
    }
  });

  // Error handling - single event listener for did-fail-load
  window.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error(`Window ${windowName} failed to load:`, errorCode, errorDescription, validatedURL);
    if (process.env.NODE_ENV === 'development' || process.argv.includes('--debug')) {
      window.webContents.openDevTools();
    }
  });

  // Save window state on close
  window.on('close', () => {
    if (window && !window.isDestroyed()) {
      // Always save window state
      const currentBounds = window.getBounds();
      const isMaximized = window.isMaximized();
      saveWindowState(windowName, currentBounds, isMaximized);
      // Note: System tray behavior (hiding instead of closing) is handled
      // in main.js's 'before-quit' event handler
    }
  });

  // Clean up reference when closed
  window.on('closed', () => {
    windows[windowName] = null;
  });

  return window;
}

function getWindow(windowName) {
  return windows[windowName];
}

function closeWindow(windowName) {
  if (windows[windowName] && !windows[windowName].isDestroyed()) {
    windows[windowName].close();
  }
}

function closeAllWindows() {
  Object.keys(windows).forEach(windowName => {
    closeWindow(windowName);
  });
}

module.exports = {
  createWindow,
  getWindow,
  closeWindow,
  closeAllWindows,
  windows
};
```

---

## Dependencies

### npm Dependencies
- `electron`: ^28.0.0
- `monaco-editor`: ^0.45.0
- `ws`: ^8.14.2

### npm Dev Dependencies
- `electron-builder`: ^24.6.4
- `electron-packager`: ^17.1.2

### Internal Dependencies (from main.js)
- `./windows` - Window management module
- `./lan-networking` - LAN networking utilities (LANServer, LANClient, RelayServer, RelayClient, etc.)
- `./game-profiles` - Game profile manager (getGamesList, getGameProfile)

---

## Integration Points

1. **Window Management**: Main.js uses `windows.js` for all window creation and management
2. **LAN Networking**: Uses `lan-networking.js` for multiplayer functionality
3. **Game Profiles**: Uses `game-profiles.js` for game-specific configuration
4. **System Tray**: Integrated with menu system and window management
5. **IPC Communication**: Extensive IPC handlers for renderer-main process communication

---

## Implementation Notes

1. **System Tray**: The application runs in the system tray on Windows/Linux, preventing automatic quit when all windows are closed
2. **Window Types**: Multiple window types are supported (launcher, editor, modManager, etc.)
3. **Steam Integration**: Game launching supports both Steam protocol URLs and command-line launching
4. **Process Management**: LAN server/client processes are spawned and managed by the main process
5. **Error Handling**: Most IPC handlers include try-catch blocks and return structured error responses
6. **Version Checking**: GitHub API integration for update checking
7. **File Operations**: Comprehensive file system operations with backup support

---

## Next Steps

1. Locate or implement `windows.js` based on usage patterns
2. Verify all IPC handlers are complete
3. Test system tray functionality
4. Test window creation and management
5. Verify game launching functionality
6. Test file operations and dialogs
