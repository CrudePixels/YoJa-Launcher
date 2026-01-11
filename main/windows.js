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
