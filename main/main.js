const { app, Menu, Tray, ipcMain, dialog, shell, BrowserWindow, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { createWindow, closeAllWindows, getWindow } = require('./windows');
const { getGamesList, getGameProfile } = require('./game-profiles');

// LAN networking - will be created in Phase 6
let LANServer, LANClient, RelayServer, RelayClient, getPublicIP, generateRoomCode, CONNECTION_MODE, RELAY_PORT;
try {
  const lanNetworking = require('./lan-networking');
  LANServer = lanNetworking.LANServer;
  LANClient = lanNetworking.LANClient;
  RelayServer = lanNetworking.RelayServer;
  RelayClient = lanNetworking.RelayClient;
  getPublicIP = lanNetworking.getPublicIP;
  generateRoomCode = lanNetworking.generateRoomCode;
  CONNECTION_MODE = lanNetworking.CONNECTION_MODE;
  RELAY_PORT = lanNetworking.RELAY_PORT;
} catch (error) {
  console.warn('LAN networking module not yet available:', error.message);
}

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

// Helper function to compare version strings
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

// Helper function to find Steam executable
function findSteamExecutable() {
  const possiblePaths = [
    'C:\\Program Files (x86)\\Steam\\steam.exe',
    'C:\\Program Files\\Steam\\steam.exe',
    'D:\\Steam\\steam.exe',
    path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Steam', 'steam.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Steam', 'steam.exe')
  ];
  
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

// Helper function to launch game via Steam
async function launchViaSteam(gameId, steamPath, gamePath = null) {
  const steamDir = path.dirname(steamPath);
  
  try {
    const steamUrl = `steam://run/${gameId}`;
    shell.openExternal(steamUrl);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true, method: 'steam-url' };
  } catch (error) {
    console.warn('Steam URL launch failed, trying command line:', error);
  }
  
  const steamRunning = isSteamRunning();
  
  if (!steamRunning) {
    console.log('Steam is not running, starting it first...');
    spawn(steamPath, [], { 
      cwd: steamDir,
      detached: true,
      stdio: 'ignore'
    });
    
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  spawn(steamPath, ['-applaunch', gameId], { 
    cwd: steamDir,
    detached: true,
    stdio: 'ignore',
    shell: false
  });
  
  return { success: true, method: 'steam-cli' };
}

// System Tray
function createSystemTray() {
  try {
    const iconPath = path.join(__dirname, '..', 'renderer', 'images', 'tray-icon.png');
    if (fs.existsSync(iconPath)) {
      tray = new Tray(iconPath);
    } else {
      const iconData = nativeImage.createFromDataURL(
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAbwAAAG8B8aLcQwAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABSSURBVDiN7dKxDQAgCATA/zNcxYZFWMANHMENHMENXMUBbI1a2KF5OeaQiIhIGYBWuqMbMLoDsCvdgKQFcDsDsMsBpA8A6wKQfgDYPQD4DwAewAH2sxgHs8CjJgAAAABJRU5ErkJggg=='
      );
      tray = new Tray(iconData);
    }
  } catch (e) {
    console.error('Failed to create tray icon:', e);
    return;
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
            const mainWindow = getWindow('launcher') || BrowserWindow.getAllWindows()[0];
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

// IPC Handlers - DevTools
ipcMain.on('toggle-devtools', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) {
    window.webContents.toggleDevTools();
  }
});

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

// IPC Handlers - External URLs
ipcMain.handle('open-external', async (event, url) => {
  try {
    await shell.openExternal(url);
    return true;
  } catch (error) {
    console.error('Error opening external URL:', error);
    return false;
  }
});

ipcMain.handle('check-github-version', async () => {
  try {
    const https = require('https');
    const GITHUB_REPO = 'CrudePixels/YoJa-Game-Launcher';
    const VERSION_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
    
    return new Promise((resolve) => {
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
              const latestVersion = release.tag_name.replace(/^v/, '');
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
    const logDir = path.join(__dirname, '..', 'logs');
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

// IPC Handlers - Dialogs
ipcMain.handle('open-folder-dialog', async (event, title) => {
  const mainWindow = getWindow('launcher') || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showOpenDialog(mainWindow || null, {
    title: title || 'Select Folder',
    properties: ['openDirectory']
  });
  return result;
});

ipcMain.handle('open-file-dialog', async (event, title, filters) => {
  const mainWindow = getWindow('launcher') || BrowserWindow.getAllWindows()[0];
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
  if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
    return { success: true, filePath: result.filePaths[0], filePaths: result.filePaths };
  }
  return { success: false, canceled: true };
});

ipcMain.handle('save-file-dialog', async () => {
  const mainWindow = getWindow('launcher') || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showSaveDialog(mainWindow || null, {
    filters: [
      { name: 'Lua Files', extensions: ['lua'] },
      { name: 'JSON Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  return result;
});

// IPC Handlers - Game Launch
ipcMain.handle('launch-castle-story', async (event, gamePath) => {
  try {
    const gameId = '230190';
    const steamPath = findSteamExecutable();
    
    if (!steamPath) {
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

// IPC Handlers - Mod Management
ipcMain.handle('scan-mods-directory', async (event, modsPath) => {
  try {
    if (!modsPath) {
      const possiblePaths = [];
      
      if (app.isPackaged) {
        possiblePaths.push(path.join(path.dirname(process.execPath), 'Components/Mods'));
        possiblePaths.push(path.join(app.getAppPath(), 'Components/Mods'));
      } else {
        possiblePaths.push(path.join(__dirname, '../Components/Mods'));
      }
      
      possiblePaths.push(path.join(process.cwd(), 'Components/Mods'));
      if (process.cwd() !== __dirname) {
        possiblePaths.push(path.join(process.cwd(), '../Components/Mods'));
      }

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

// IPC Handlers - Status Checking
ipcMain.handle('check-steam-status', async () => {
  try {
    const steamPath = findSteamExecutable();
    const isRunning = isSteamRunning();
    
    return {
      success: true,
      installed: !!steamPath,
      running: isRunning,
      path: steamPath || null
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-game-installation', async (event, gameId) => {
  try {
    const gameProfile = getGameProfile(gameId);
    if (!gameProfile.success) {
      return { success: false, error: 'Game profile not found' };
    }
    
    const profile = gameProfile.profile;
    const executable = profile.executable;
    
    // Check common paths
    const possiblePaths = [];
    
    if (executable.path) {
      possiblePaths.push(executable.path);
    }
    
    if (executable.autoDetect && executable.commonPaths) {
      possiblePaths.push(...executable.commonPaths);
    }
    
    // Check Steam library paths
    const steamPath = findSteamExecutable();
    if (steamPath && profile.integrations?.steam?.appId) {
      const steamDir = path.dirname(steamPath);
      const commonPaths = [
        path.join(steamDir, 'steamapps', 'common'),
        path.join(path.dirname(steamDir), 'steamapps', 'common')
      ];
      
      for (const commonPath of commonPaths) {
        if (fs.existsSync(commonPath)) {
          const gameDirs = fs.readdirSync(commonPath, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => path.join(commonPath, dirent.name));
          
          for (const gameDir of gameDirs) {
            const exePath = path.join(gameDir, executable.name);
            if (fs.existsSync(exePath)) {
              possiblePaths.push(gameDir);
            }
          }
        }
      }
    }
    
    // Find first valid path
    for (const testPath of possiblePaths) {
      const exePath = path.join(testPath, executable.name);
      if (fs.existsSync(exePath)) {
        return {
          success: true,
          installed: true,
          path: testPath,
          executablePath: exePath
        };
      }
    }
    
    return {
      success: true,
      installed: false,
      path: null,
      executablePath: null
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('auto-detect-directories', async (event, gameId) => {
  try {
    const results = {
      gamePath: null,
      steamPath: null
    };
    
    // Auto-detect Steam
    const steamPath = findSteamExecutable();
    if (steamPath) {
      results.steamPath = path.dirname(steamPath);
    }
    
    // Auto-detect game
    if (gameId) {
      const gameProfile = getGameProfile(gameId);
      if (gameProfile.success) {
        const profile = gameProfile.profile;
        const executable = profile.executable;
        
        // Check common paths
        const possiblePaths = [];
        
        if (executable.path) {
          possiblePaths.push(executable.path);
        }
        
        if (executable.autoDetect && executable.commonPaths) {
          possiblePaths.push(...executable.commonPaths);
        }
        
        // Check Steam library paths
        if (steamPath && profile.integrations?.steam?.appId) {
          const steamDir = path.dirname(steamPath);
          const commonPaths = [
            path.join(steamDir, 'steamapps', 'common'),
            path.join(path.dirname(steamDir), 'steamapps', 'common')
          ];
          
          for (const commonPath of commonPaths) {
            if (fs.existsSync(commonPath)) {
              const gameDirs = fs.readdirSync(commonPath, { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => path.join(commonPath, dirent.name));
              
              for (const gameDir of gameDirs) {
                const exePath = path.join(gameDir, executable.name);
                if (fs.existsSync(exePath)) {
                  possiblePaths.push(gameDir);
                }
              }
            }
          }
        }
        
        // Find first valid path
        for (const testPath of possiblePaths) {
          const exePath = path.join(testPath, executable.name);
          if (fs.existsSync(exePath)) {
            results.gamePath = testPath;
            break;
          }
        }
      }
    }
    
    return { success: true, ...results };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// IPC Handler - Save launcher settings
ipcMain.handle('save-launcher-settings', async (event, settings) => {
  try {
    const launcherConfigPath = path.join(__dirname, '..', 'config', 'launcher.json');
    let config = { version: '2.0.0', settings: {}, paths: {}, integrations: {} };
    
    if (fs.existsSync(launcherConfigPath)) {
      const content = fs.readFileSync(launcherConfigPath, 'utf8');
      config = JSON.parse(content);
    }
    
    // Merge settings
    if (settings.paths) {
      config.paths = { ...config.paths, ...settings.paths };
    }
    if (settings.integrations) {
      config.integrations = { ...config.integrations, ...settings.integrations };
    }
    if (settings.settings) {
      config.settings = { ...config.settings, ...settings.settings };
    }
    
    // Ensure config directory exists
    const configDir = path.dirname(launcherConfigPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    fs.writeFileSync(launcherConfigPath, JSON.stringify(config, null, 2), 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// IPC Handler - Load launcher settings
ipcMain.handle('load-launcher-settings', async () => {
  try {
    const launcherConfigPath = path.join(__dirname, '..', 'config', 'launcher.json');
    
    if (!fs.existsSync(launcherConfigPath)) {
      return { success: true, settings: {} };
    }
    
    const content = fs.readFileSync(launcherConfigPath, 'utf8');
    const config = JSON.parse(content);
    
    return { success: true, settings: config };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// App initialization
app.whenReady().then(() => {
  createWindow('launcher');
  createMenu();
  createSystemTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow('launcher');
    }
  });
});

app.on('window-all-closed', (event) => {
  if (tray && !isQuitting) {
    if (process.platform !== 'darwin') {
      event.preventDefault();
      return;
    }
  }
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Cleanup on app quit
app.on('before-quit', async (event) => {
  if (!isQuitting && tray) {
    event.preventDefault();
    
    BrowserWindow.getAllWindows().forEach(window => {
      if (!window.isDestroyed()) {
        window.hide();
      }
    });
    return;
  }

  if (tray) {
    try {
      tray.destroy();
      tray = null;
    } catch (error) {
      console.error('Error destroying tray:', error);
    }
  }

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
