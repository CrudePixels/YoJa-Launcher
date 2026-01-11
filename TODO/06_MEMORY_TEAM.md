# Memory Patch Editor & Team Manager

**Primary AI Responsibility**: Memory & Team Tools

## File Structure

```
renderer/
├── pages/
│   ├── memorypatch.html    # Memory Patch Editor UI (needs implementation)
│   └── teammanager.html    # Team Manager UI (needs implementation)
├── scripts/
│   ├── memorypatch.js      # Memory Patch Editor logic (needs implementation)
│   └── teammanager.js      # Team Manager logic (needs implementation)
└── styles/
    ├── memorypatch.css     # Memory Patch Editor styles (needs implementation)
    └── teammanager.css     # Team Manager styles (needs implementation)

main/
└── (IPC handlers in main.js)
```

---

## Code Blocks

### main/main.js - IPC Handlers

#### Window Opening IPC Handlers

```javascript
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
```

#### Menu Entries

```javascript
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
    // ... other menu items
  ]
}
```

---

### renderer/scripts/modmanager.js - Memory Patch Functionality

#### Memory Patch Integration Type

```javascript
const ModIntegrationType = {
    FileModification: 'FileModification',
    MemoryPatching: 'MemoryPatching',
    DLLInjection: 'DLLInjection',
    LuaInjection: 'LuaInjection',
    AssetReplacement: 'AssetReplacement',
    Framework: 'Framework'  // Framework/installation mods (like BepInEx)
};
```

#### Memory Patch Application Method

```javascript
async applyMemoryPatches(gameProcess, logFile) {
    try {
        const processName = gameProcess.name || gameProcess.processName || 'Castle Story';
        const processId = gameProcess.id || gameProcess.pid || 'unknown';
        
        const message = `\nApplying memory patches to process: ${processName} (PID: ${processId})`;
        if (logFile) {
            await this.appendToLogFile(logFile, message);
        }
        
        // Apply memory patches for multiplayer mod
        if (this.appliedMods.has('MultiplayerMod')) {
            const message2 = `\nMemory patching scheduled for MultiplayerMod`;
            if (logFile) {
                await this.appendToLogFile(logFile, message2);
            }
        }
    } catch (error) {
        const errorMessage = `\nError applying memory patches: ${error.message}`;
        if (logFile) {
            await this.appendToLogFile(logFile, errorMessage);
        }
    }
}
```

#### Memory Patches Status Update

```javascript
updateMemoryPatchesStatus(enabled) {
    const status = enabled ? 'Active' : 'Disabled';
    const patchesStatusEl = document.getElementById('patches-status');
    if (patchesStatusEl) {
        patchesStatusEl.textContent = status;
        patchesStatusEl.className = `status-value ${enabled ? 'active' : 'inactive'}`;
    }
}
```

#### Memory Patches Settings Handling

```javascript
// Event listener for memory patches checkbox
const enablePatchesCheck = document.getElementById('enable-memory-patches');
if (enablePatchesCheck) {
    enablePatchesCheck.addEventListener('change', (e) => {
        this.updateMemoryPatchesStatus(e.target.checked);
    });
}

// Getting game settings including memory patches
getGameSettings() {
    return {
        // ... other settings
        enableMemoryPatches: document.getElementById('enable-memory-patches')?.checked || false,
        // ... other settings
    };
}

// Loading game settings including memory patches
async loadGameSettings() {
    // ... code ...
    if (settings.enableMemoryPatches !== undefined && getEl('enable-memory-patches')) {
        getEl('enable-memory-patches').checked = settings.enableMemoryPatches;
    }
    // ... code ...
}

// Launch options including memory patches
const launchOptions = {
    // ... other options
    enableMemoryPatches: document.getElementById('enable-memory-patches')?.checked,
    // ... other options
};
```

---

### renderer/scripts/modmanager.js - Memory Patch Mod Template

#### Mod Template System

```javascript
templates = {
    // ... other templates
    memoryPatch: {
        name: 'Memory Patch Mod',
        description: 'Patches game memory at runtime',
        icon: '🔧',
        files: {
            'mod.json': (data) => JSON.stringify({
                name: data.name,
                version: data.version || '1.0.0',
                author: data.author || '',
                description: data.description || '',
                integrationType: 'MemoryPatching',
                features: ['Memory patching']
            }, null, 2),
            'patches.json': (data) => JSON.stringify({
                patches: []
            }, null, 2)
        },
        folders: []
    }
}
```

#### Template Selection in UI

```html
<select id="new-mod-template">
    <option value="fileCopy">File Copy Mod</option>
    <option value="luaMod">Lua Script Mod</option>
    <option value="memoryPatch">Memory Patch Mod</option>
</select>
```

---

### renderer/pages/launcher.html - UI References

#### Editor Button Description

The memory patcher and team manager are referenced as part of the unified editor:

```html
<p>Lua Editor, Memory Patcher, and Team Manager - All in one</p>
```

And in descriptions:

```html
<p><strong>Editor:</strong> Unified editor for Lua files, memory patching, and team management. All editing tools in one place.</p>
```

---

## Dependencies

### NPM Packages
- `electron` - For IPC communication and window management
- Standard Node.js modules (no additional packages required for basic functionality)

### C# Components
- Memory injection system (needs C# component for actual memory patching)
- Process attachment utilities (needs C# component for process manipulation)

---

## Integration Points

### Main Process Integration
- **IPC Handlers**: `open-memory-patch-editor`, `open-team-manager` in `main/main.js`
- **Window Management**: Windows are created via `createWindow('memoryPatch')` and `createWindow('teamManager')`
- **Menu System**: Menu entries in Tools menu for accessing these windows

### Mod Manager Integration
- **Memory Patch Application**: `applyMemoryPatches()` method called during game launch
- **Settings Integration**: Memory patches can be enabled/disabled via settings
- **Mod Template System**: Memory patch mods can be created using the template system

### Game Launch Integration
- Memory patches are applied when launching games if enabled
- Integrated with mod system to apply memory patches for specific mods (e.g., MultiplayerMod)

---

## Implementation Notes

### Current Status
- **IPC handlers exist** for opening memory patch editor and team manager windows
- **Menu entries exist** for accessing these windows
- **Memory patch functionality** is partially implemented in the mod manager (application logic)
- **Window configuration** references exist (`createWindow('memoryPatch')`, `createWindow('teamManager')`)
- **HTML/CSS/JS files** for the actual windows are **NOT YET IMPLEMENTED** in the transcript

### Required Implementations

#### Memory Patch Editor (`renderer/pages/memorypatch.html`, `renderer/scripts/memorypatch.js`)
The memory patch editor should provide:
- Process selection/attachment interface
- Memory scanning and search functionality
- Patch creation and management
- Address/offset editing
- Byte/hex value editing
- Patch application and removal
- Save/load patch profiles

#### Team Manager (`renderer/pages/teammanager.html`, `renderer/scripts/teammanager.js`)
The team manager should provide:
- Team creation and management
- Player assignment to teams
- Team configuration (colors, names, etc.)
- Team data persistence
- Integration with multiplayer system

#### Window Configuration
Windows should be configured in `main/windows.js` (or equivalent) with:
- HTML path: `renderer/pages/memorypatch.html` / `renderer/pages/teammanager.html`
- Window dimensions and properties
- Preload scripts if needed

### Implementation Considerations

1. **Memory Patch Editor**:
   - Requires C# backend component for actual memory manipulation (process attachment, memory reading/writing)
   - Should integrate with the mod system's memory patch functionality
   - Needs to handle different architectures (x86, x64)
   - Should provide safety features (backup, verification)

2. **Team Manager**:
   - Should integrate with multiplayer/LAN systems
   - Team data should be persisted to configuration files
   - Should support game-specific team management features
   - May need integration with game-specific plugins

3. **Window Management**:
   - Windows should be managed consistently with other application windows
   - Window state should be saved/restored
   - Should handle multiple instances if needed

### Related Code Locations
- Memory patch application: `renderer/scripts/modmanager.js` - `applyMemoryPatches()` method
- Memory patch settings: `renderer/scripts/modmanager.js` - `updateMemoryPatchesStatus()`, `getGameSettings()`, `loadGameSettings()`
- IPC handlers: `main/main.js` - `open-memory-patch-editor`, `open-team-manager`
- Menu entries: `main/main.js` - Application menu template
- Mod template: `renderer/scripts/modmanager.js` - `templates.memoryPatch`