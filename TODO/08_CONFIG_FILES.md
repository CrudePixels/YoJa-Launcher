# Configuration Files - Yoja Game Launcher

This document contains all configuration file structures extracted from the transcripts.

## Table of Contents

1. [Launcher Configuration](#launcher-configuration)
2. [Game Index](#game-index)
3. [Game Profiles](#game-profiles)
4. [Mod Manifest](#mod-manifest)
5. [Mod Profiles](#mod-profiles)
6. [Plugin Manifest](#plugin-manifest)
7. [Window State](#window-state)
8. [Mod Registry Files](#mod-registry-files)
9. [Plugin Registry](#plugin-registry)

---

## Launcher Configuration

**File:** `config/launcher.json`

**Purpose:** Main launcher-wide settings and preferences

**Structure:**
```json
{
  "version": "2.0.0",
  "settings": {
    "theme": "yoja-dark",
    "branding": {
      "name": "Yoja Game Launcher",
      "icon": "tv-icon",
      "website": "https://yoja.info"
    },
    "autoCheckUpdates": true,
    "autoDetectGames": true,
    "startMinimized": false,
    "closeToTray": true
  },
  "paths": {
    "modLibrary": "data/mods",
    "gameData": "data/games",
    "backups": "data/backups"
  },
  "integrations": {
    "steam": {
      "enabled": true,
      "path": "C:\\Program Files (x86)\\Steam"
    }
  }
}
```

**Fields:**
- `version`: Launcher configuration version
- `settings.theme`: UI theme identifier (default: "yoja-dark")
- `settings.branding`: Branding configuration
  - `name`: Display name for the launcher
  - `icon`: Icon identifier (TV icon design from yoja.info)
  - `website`: Official website URL
- `settings.autoCheckUpdates`: Automatically check for updates on startup
- `settings.autoDetectGames`: Automatically detect installed games
- `settings.startMinimized`: Start launcher minimized to system tray
- `settings.closeToTray`: Close to system tray instead of quitting
- `paths.modLibrary`: Path to mod library directory
- `paths.gameData`: Path to game data directory
- `paths.backups`: Path to backups directory
- `integrations.steam`: Steam integration settings
  - `enabled`: Enable Steam integration
  - `path`: Path to Steam installation

---

## Game Index

**File:** `config/games/index.json`

**Purpose:** Registry of all available games in the launcher

**Structure:**
```json
{
  "games": [
    {
      "id": "castle-story",
      "profilePath": "config/games/castle-story.json",
      "enabled": true,
      "source": "builtin"
    },
    {
      "id": "example-game",
      "profilePath": "data/games/example-game/game-profile.json",
      "enabled": true,
      "source": "user"
    }
  ],
  "lastUpdated": "2024-01-01T00:00:00Z"
}
```

**Fields:**
- `games[]`: Array of game entries
  - `id`: Unique game identifier (used as directory name and internal reference)
  - `profilePath`: Relative path to the game profile JSON file
  - `enabled`: Whether this game is enabled/visible in the launcher
  - `source`: Source of the game profile ("builtin" for launcher-provided, "user" for user-created)
- `lastUpdated`: ISO 8601 timestamp of last update to the index

**Location Rules:**
- Built-in games: `config/games/[game-id].json`
- User games: `data/games/[game-id]/game-profile.json`

---

## Game Profiles

**File:** `config/games/[game-id].json` or `data/games/[game-id]/game-profile.json`

**Purpose:** Complete configuration for a specific game

**Structure:**
```json
{
  "id": "castle-story",
  "displayName": "Castle Story",
  "description": "A comprehensive modding and multiplayer enhancement tool for Castle Story",
  "version": "1.0.0",
  "executable": {
    "name": "CastleStory.exe",
    "path": "",
    "autoDetect": true,
    "commonPaths": [
      "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Castle Story",
      "C:\\Program Files\\Castle Story"
    ]
  },
  "metadata": {
    "imageUrl": null,
    "icon": "🏰",
    "website": "https://castlestory.net",
    "developer": "Sauropod Studio",
    "publisher": "Sauropod Studio"
  },
  "mods": {
    "directory": "data/games/castle-story/mods",
    "modTypes": ["DLLInjection", "FileCopy", "LuaScript"],
    "installPath": "game_directory"
  },
  "integrations": {
    "steam": {
      "appId": "227760",
      "enabled": true
    },
    "epic": {
      "enabled": false
    },
    "gog": {
      "enabled": false
    }
  },
  "features": {
    "multiplayer": true,
    "modManager": true,
    "editor": true,
    "memoryPatch": true,
    "teamManager": true
  },
  "settings": {
    "backupBeforeMod": true,
    "autoBackup": true,
    "backupLocation": "data/games/castle-story/backups"
  }
}
```

**Fields:**
- `id`: Unique game identifier (must match game entry in index.json)
- `displayName`: Human-readable game name
- `description`: Game description text
- `version`: Game profile version
- `executable`: Game executable configuration
  - `name`: Executable filename
  - `path`: Override path (empty for auto-detection)
  - `autoDetect`: Enable automatic path detection
  - `commonPaths`: Array of common installation paths to check
- `metadata`: Game metadata for display
  - `imageUrl`: URL or path to game image/icon
  - `icon`: Emoji or icon identifier as fallback
  - `website`: Official game website
  - `developer`: Developer name
  - `publisher`: Publisher name
- `mods`: Mod-related configuration
  - `directory`: Path to game-specific mod directory
  - `modTypes`: Array of supported mod types
  - `installPath`: Where mods should be installed ("game_directory" or "mod_directory")
- `integrations`: Game store integrations
  - `steam`: Steam integration settings
    - `appId`: Steam App ID
    - `enabled`: Enable Steam integration
  - `epic`: Epic Games integration (similar structure)
  - `gog`: GOG integration (similar structure)
- `features`: Feature flags for game-specific features
  - `multiplayer`: Enable multiplayer features
  - `modManager`: Enable mod manager
  - `editor`: Enable editor
  - `memoryPatch`: Enable memory patching
  - `teamManager`: Enable team manager
- `settings`: Game-specific settings
  - `backupBeforeMod`: Create backup before installing mods
  - `autoBackup`: Automatically create backups
  - `backupLocation`: Path to backup directory

---

## Mod Manifest

**File:** `data/mods/[mod-id]/mod.json`

**Purpose:** Metadata and configuration for a mod

**Structure:**
```json
{
  "id": "my-awesome-mod",
  "name": "My Awesome Mod",
  "version": "1.0.0",
  "author": "Your Name",
  "description": "An awesome mod that does things",
  "icon": "assets/icon.png",
  "gameIds": ["castle-story"],
  "modTypes": ["DLLInjection"],
  "dependencies": [],
  "incompatibilities": [],
  "installType": "copy",
  "files": [
    {
      "source": "files/plugin.dll",
      "destination": "BepInEx/plugins/plugin.dll",
      "gameId": "castle-story"
    }
  ],
  "config": {
    "defaultSettings": {},
    "configFile": "config/my-mod.json"
  },
  "scripts": {
    "install": "scripts/install.js",
    "uninstall": "scripts/uninstall.js",
    "update": "scripts/update.js"
  },
  "sourcePath": "C:\\Users\\wolf0\\OneDrive\\Desktop\\CASTLE STORY\\Modded Castle Story\\Castle Story"
}
```

**Fields:**
- `id`: Unique mod identifier (directory name)
- `name`: Human-readable mod name
- `version`: Mod version (semver recommended)
- `author`: Mod author name
- `description`: Mod description
- `icon`: Path to mod icon/image (relative to mod directory)
- `gameIds`: Array of compatible game IDs
- `modTypes`: Array of mod types this mod uses
  - `DLLInjection`: DLL injection mod
  - `FileCopy`: File copy mod
  - `LuaScript`: Lua script mod
- `dependencies`: Array of mod IDs this mod depends on
- `incompatibilities`: Array of mod IDs incompatible with this mod
- `installType`: Installation method
  - `copy`: Copy files to game directory
  - `symlink`: Create symbolic links
  - `inject`: DLL injection
- `files`: Array of file operations
  - `source`: Source path (relative to mod directory)
  - `destination`: Destination path (relative to game directory)
  - `gameId`: Game-specific destination (optional)
- `config`: Mod configuration settings
  - `defaultSettings`: Default configuration values
  - `configFile`: Path to mod config file (relative to mod directory)
- `scripts`: Installation/uninstallation scripts
  - `install`: Install script path
  - `uninstall`: Uninstall script path
  - `update`: Update script path
- `sourcePath`: (Optional) Source folder path for FileCopyMod type mods

---

## Mod Profiles

**File:** `data/games/[game-id]/profiles/[profile-name].json`

**Purpose:** Collections of enabled mods with their settings for a game

**Structure:**
```json
{
  "id": "multiplayer-profile",
  "name": "Multiplayer Setup",
  "gameId": "castle-story",
  "enabledMods": [
    {
      "modId": "multiplayer-mod",
      "version": "1.0.0",
      "enabled": true,
      "settings": {
        "maxPlayers": 32
      }
    }
  ],
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Fields:**
- `id`: Unique profile identifier
- `name`: Human-readable profile name
- `gameId`: Game this profile is for
- `enabledMods`: Array of mod entries
  - `modId`: Mod identifier
  - `version`: Mod version used in this profile
  - `enabled`: Whether mod is enabled in this profile
  - `settings`: Mod-specific settings/configuration
- `createdAt`: ISO 8601 timestamp of creation
- `updatedAt`: ISO 8601 timestamp of last update

**Default Profile:**
- Default profile is stored as `data/games/[game-id]/profiles/default.json`
- This profile is used when no specific profile is selected

---

## Plugin Manifest

**File:** `data/plugins/[plugin-id]/plugin.json`

**Purpose:** Metadata and configuration for launcher plugins

**Structure:**
```json
{
  "id": "plugin-template",
  "name": "Plugin Template",
  "version": "1.0.0",
  "description": "Template for creating launcher plugins",
  "type": "feature",
  "main": "main.js",
  "entryPoint": "PluginTemplate",
  "apiVersion": "1.0.0",
  "author": "Your Name",
  "license": "MIT",
  "permissions": [
    "file.read",
    "file.write"
  ],
  "dependencies": [],
  "ui": {
    "enabled": false,
    "path": "ui.html"
  },
  "metadata": {
    "repository": null,
    "issues": null
  }
}
```

**Fields:**
- `id`: Unique plugin identifier
- `name`: Human-readable plugin name
- `version`: Plugin version (semver recommended)
- `description`: Plugin description
- `type`: Plugin type
  - `game-detection`: Auto-detect games
  - `integration`: Integrate with game stores (Steam, Epic, GOG)
  - `mod-type`: Add new mod installation types
  - `feature`: Add new launcher features
- `main`: Path to main entry point file (relative to plugin directory)
- `entryPoint`: Exported class/function name from main file
- `apiVersion`: API version this plugin uses
- `author`: Plugin author name
- `license`: License identifier
- `permissions`: Array of required permissions
  - `game.detection`: Detect games
  - `game.launch`: Launch games
  - `mod.install`: Install mods
  - `file.read`: Read files
  - `file.write`: Write files
- `dependencies`: Array of other plugin IDs this depends on
- `ui`: UI configuration
  - `enabled`: Enable plugin UI
  - `path`: Path to UI HTML file (relative to plugin directory)
- `metadata`: Additional metadata
  - `repository`: Repository URL (GitHub, etc.)
  - `issues`: Issues tracker URL

**Plugin Structure:**
```
data/plugins/[plugin-id]/
├── plugin.json           # Plugin manifest (required)
├── main.js               # Plugin entry point (required)
├── README.md             # Plugin documentation
├── ui.html               # Plugin UI (optional)
└── styles.css            # Plugin styles (optional)
```

---

## Window State

**File:** `[userData]/window-state.json` (managed by Electron, typically in AppData)

**Purpose:** Persist window positions and sizes between sessions

**Structure:**
```json
{
  "launcher": {
    "x": 100,
    "y": 100,
    "width": 1200,
    "height": 800,
    "isMaximized": false
  },
  "editor": {
    "x": 200,
    "y": 200,
    "width": 1400,
    "height": 900,
    "isMaximized": false
  },
  "modManager": {
    "x": 150,
    "y": 150,
    "width": 1100,
    "height": 750,
    "isMaximized": false
  }
}
```

**Fields:**
- `[windowName]`: Window identifier (launcher, editor, modManager, etc.)
  - `x`: Window X position (pixels)
  - `y`: Window Y position (pixels)
  - `width`: Window width (pixels)
  - `height`: Window height (pixels)
  - `isMaximized`: Whether window was maximized

**Implementation:**
- Managed by `utils/window-state.js`
- Automatically saved on window close
- Automatically loaded on window creation
- Uses Electron's `app.getPath('userData')` for storage location

---

## Mod Registry Files

### Mod List

**File:** `data/games/[game-id]/mods/mod-list.json`

**Purpose:** Registry of all mods available for a game

**Structure:**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2024-01-01T00:00:00Z",
  "mods": [
    {
      "id": "mod-id",
      "name": "Mod Name",
      "version": "1.0.0",
      "path": "data/mods/mod-id",
      "enabled": false,
      "lastInstalled": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Fields:**
- `version`: Registry format version
- `lastUpdated`: ISO 8601 timestamp of last update
- `mods[]`: Array of mod entries
  - `id`: Mod identifier
  - `name`: Mod name
  - `version`: Mod version
  - `path`: Path to mod directory
  - `enabled`: Whether mod is currently enabled
  - `lastInstalled`: ISO 8601 timestamp of last installation

### Enabled Mods

**File:** `data/games/[game-id]/mods/enabled.json`

**Purpose:** Simple list of enabled mod IDs for quick reference

**Structure:**
```json
{
  "version": "1.0.0",
  "modIds": [
    "mod-id-1",
    "mod-id-2"
  ],
  "lastUpdated": "2024-01-01T00:00:00Z"
}
```

**Fields:**
- `version`: File format version
- `modIds`: Array of enabled mod IDs
- `lastUpdated`: ISO 8601 timestamp of last update

---

## Plugin Registry

**File:** `data/plugins/enabled.json`

**Purpose:** List of enabled plugins

**Structure:**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2024-01-01T00:00:00Z",
  "enabledPlugins": [
    "plugin-id-1",
    "plugin-id-2"
  ]
}
```

**Fields:**
- `version`: Registry format version
- `lastUpdated`: ISO 8601 timestamp of last update
- `enabledPlugins`: Array of enabled plugin IDs

---

## Configuration File Locations Summary

```
Yoja Launcher/
├── config/                          # Launcher configuration (version-controlled)
│   ├── launcher.json               # Main launcher settings
│   └── games/                      # Game profiles
│       ├── index.json              # Game registry
│       ├── castle-story.json       # Castle Story profile (builtin)
│       └── [game-id].json          # Other game profiles
│
├── data/                            # User data (runtime, user-specific)
│   ├── games/                      # Per-game data
│   │   └── [game-id]/
│   │       ├── profiles/           # Mod profiles
│   │       │   ├── default.json
│   │       │   └── [profile-name].json
│   │       ├── mods/               # Mod registry
│   │       │   ├── mod-list.json
│   │       │   └── enabled.json
│   │       └── settings/           # Game-specific settings
│   │           └── settings.json
│   │
│   ├── mods/                       # Mod library
│   │   └── [mod-id]/
│   │       └── mod.json            # Mod manifest
│   │
│   └── plugins/                    # Launcher plugins
│       ├── enabled.json            # Enabled plugins list
│       └── [plugin-id]/
│           └── plugin.json         # Plugin manifest
│
└── [userData]/                      # Electron user data directory
    └── window-state.json           # Window positions/sizes
```

---

## Notes

1. **Path Handling:**
   - All paths in config files should be relative to the launcher root when possible
   - Absolute paths are stored when user-specified or auto-detected
   - Path separators use forward slashes (/) for cross-platform compatibility

2. **Versioning:**
   - Configuration files include version fields for migration purposes
   - Version numbers follow semantic versioning (semver) where applicable

3. **Validation:**
   - All JSON files should be validated before loading
   - Missing required fields should be handled gracefully with defaults
   - Invalid entries should be logged and skipped

4. **Backup:**
   - Important config files (game profiles, mod manifests) should be backed up before modification
   - Backups stored in `data/backups/` with timestamps

5. **Branding:**
   - Always use "Yoja" (not "YoJa" or "YOJA") for branding consistency
   - TV icon design from yoja.info used throughout
   - Website: https://yoja.info

---

## References

- Launcher configuration structure defined in: `cursor_main.md`, `cursor_ui.md`, `cursor_build.md`
- Game profile structure defined in: `cursor_main.md`, `cursor_ui.md`, `cursor_build.md`
- Mod manifest structure defined in: `cursor_build.md`, `cursor_bugfixing.md`
- Plugin manifest structure defined in: `cursor_ui.md`
- Window state structure defined in: `cursor_build.md`
