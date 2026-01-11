# TODO/04_EDITOR.md - Universal Editor Implementation

## Overview

This document contains the extracted editor code from `cursor_editor.md`. The Universal Editor is a powerful code editor built with Monaco Editor, supporting multiple file types, modes (Code, Memory, Hex, Plugins), and game-specific features.

## File Structure

```
ElectronApp/
├── renderer/
│   ├── pages/
│   │   └── editor.html          # Main editor HTML structure
│   ├── scripts/
│   │   └── editor.js            # UniversalEditor class implementation
│   └── styles/
│       └── editor.css           # Editor styling (extracted from cursor_editor.md)
```

---

## Dependencies

### npm Packages
- `monaco-editor@0.45.0` (loaded via CDN)

### Required Scripts (load before editor.js)
- `error-handler.js`
- `toast.js`
- `progress.js`
- `keyboard-shortcuts.js`
- `game-manager.js`
- `universal-parser.js`
- `memory-injector.js`
- `easy-mode-parser.js`

---

## Implementation Details

### Key Features

1. **Monaco Editor Integration** - Full-featured code editor with syntax highlighting
2. **Multi-Mode Support** - Code, Memory, Hex, and Plugins modes
3. **Easy/Advanced Mode Toggle** - Form-based editing vs code editing
4. **File Operations** - Open, save, save as, new file
5. **File Browser** - Sidebar file explorer with breadcrumb navigation
6. **Search & Replace** - In-editor find/replace widget (VS Code style)
7. **Code Validation** - Syntax validation for Lua, JSON, CSV
8. **Command Palette** - Ctrl+Shift+P for quick actions
9. **Terminal Panel** - Integrated terminal/console
10. **Code Outline** - Symbol navigation
11. **Problems Panel** - Error/warning display
12. **Search in Files** - File-wide search
13. **Hex Editor** - Binary file editing
14. **Memory Editor** - Process attachment and memory editing

---

## Code Extraction

### editor.html

**Location in cursor_editor.md**: Lines 414089-415261

Complete HTML structure with:
- Modern header with file info and actions
- Compact toolbar with grouped buttons
- Sidebar with tabs (Explorer, Outline, Problems, Search)
- Main content area with editor panels (Code, Memory, Hex, Plugins)
- Status bar
- Multiple modals (Settings, Quick Open, Go to Line, Snippets, etc.)
- Terminal panel
- Command palette

**Note**: The complete HTML code is available in `cursor_editor.md` starting at line 414089. Extract the entire block from ````html` to ````.

### editor.js

**Location in cursor_editor.md**: Lines 415297-450682

Complete JavaScript implementation with `UniversalEditor` class containing:

#### Core Methods
- `constructor()` - Initialize editor state
- `async init()` - Initialize Monaco, parsers, event listeners
- `async initializeMonaco()` - Load Monaco Editor from CDN
- `loadMonacoEditor()` - Configure and load Monaco
- `setupEventListeners()` - Set up all UI event handlers
- `setupMonacoEditor()` - Configure Monaco editor instance

#### File Operations
- `async openFile()` - Open file dialog
- `async loadFile(filePath, addToTabs)` - Load file content
- `async saveFile()` - Save current file
- `async saveAsFile()` - Save file with new name
- `async newFile()` - Create new file
- `async formatDocument()` - Format code

#### Editor Modes
- `switchMode(mode)` - Switch between Easy/Advanced mode
- `switchEditorMode(mode)` - Switch between Code/Memory/Hex/Plugins
- `loadEasyModeContent()` - Load form-based editor

#### File Browser
- `browseGameDirectory()` - Select game directory
- `loadGameDirectory()` - Load saved directory
- `refreshFileTree()` - Refresh file tree
- `navigateToDirectory(path)` - Navigate to directory
- `renderFileTree()` - Render file tree UI

#### Search & Replace
- `showFindWidget(showReplace)` - Show in-editor find widget
- `hideFindWidget()` - Hide find widget
- `performFindInEditor(query)` - Find text in editor
- `findNextInEditor()` - Find next occurrence
- `findPreviousInEditor()` - Find previous occurrence
- `replaceInEditor()` - Replace current match
- `replaceAllInEditor()` - Replace all matches
- `toggleFindOption(option)` - Toggle find options (regex, case, word)

#### Command Palette
- `showCommandPalette()` - Show command palette
- `hideCommandPalette()` - Hide command palette
- `populateCommands()` - Populate command list
- `filterCommands(query)` - Filter commands
- `navigateCommands(direction)` - Navigate command list

#### Terminal/Console
- `toggleTerminal()` - Toggle terminal panel
- `clearTerminal()` - Clear terminal output
- `writeToTerminal(message, type)` - Write to terminal
- `executeTerminalCommand(command)` - Execute terminal command

#### Code Validation & Analysis
- `validateFile()` - Validate current file
- `validateFileEnhanced()` - Enhanced validation with problems panel
- `validateLuaSyntax(content)` - Lua syntax validation
- `validateCsv(content)` - CSV validation
- `calculateCodeStatistics()` - Calculate code stats

#### Code Outline
- `updateCodeOutline()` - Update symbol outline
- `generateCodeOutline()` - Generate outline from code

#### Problems Panel
- `addProblem(problem)` - Add problem to list
- `clearProblems()` - Clear all problems
- `filterProblems(severity)` - Filter problems by severity
- `updateProblemsDisplay()` - Update problems UI

#### Search in Files
- `searchInFiles()` - Search across files
- `performFileSearch(query, options)` - Execute file search

#### Hex Editor
- `loadHexEditor()` - Load binary file as hex
- `displayHexView(data, container)` - Display hex view
- `editHexByte(offset)` - Edit hex byte
- `updateHexByte(offset, value)` - Update hex byte value
- `async saveHexFile()` - Save hex file
- `gotoHexAddress()` - Navigate to hex address
- `async openBinaryFile()` - Open binary file

#### Memory Editor
- `async attachToProcess()` - Attach to process
- `async detachFromProcess()` - Detach from process
- `async loadProcessModules()` - Load process modules
- `async performMemorySearch()` - Search memory
- `parseHexPattern(patternStr)` - Parse hex pattern
- `async showNewMemoryPatchDialog()` - Show new patch dialog
- `async showNewMemoryMonitorDialog()` - Show monitor dialog
- `async showMemoryScanDialog()` - Show scan dialog
- `loadMemoryPatches()` - Load patches list
- `loadMemoryMonitors()` - Load monitors list
- `checkProcessStatus()` - Check process attachment status

#### Settings
- `loadSettings()` - Load editor settings
- `saveSettings()` - Save editor settings
- `showSettingsDialog()` - Show settings modal
- `hideSettingsDialog()` - Hide settings modal
- `saveSettingsFromDialog()` - Save settings from dialog
- `resetSettings()` - Reset to defaults
- `applySettings(settings)` - Apply settings to editor

#### UI Updates
- `updateFileInfo()` - Update file info display
- `updateSaveButton()` - Update save button state
- `updateStatusBar(position)` - Update status bar
- `updateFileStatus(status)` - Update file status
- `updateGameUI()` - Update game-specific UI

#### Keyboard Shortcuts
- `setupKeyboardShortcuts()` - Set up keyboard shortcuts
- `showShortcutsHelp()` - Show shortcuts help
- `hideShortcutsHelp()` - Hide shortcuts help

#### Quick Open
- `showQuickOpenDialog()` - Show quick open dialog
- `hideQuickOpenDialog()` - Hide quick open dialog
- `searchQuickOpen(query)` - Search files for quick open

#### Go to Line
- `showGotoLineDialog()` - Show go to line dialog
- `hideGotoLineDialog()` - Hide go to line dialog
- `executeGotoLine()` - Navigate to line

#### Snippets
- `showSnippetsDialog()` - Show snippets dialog
- `hideSnippetsDialog()` - Hide snippets dialog
- `loadSnippets()` - Load code snippets

#### Line Endings
- `showLineEndingDialog()` - Show line ending selector
- `hideLineEndingDialog()` - Hide line ending dialog
- `applyLineEnding()` - Apply line ending

#### Code Statistics
- `showCodeStatistics()` - Show code statistics modal
- `hideCodeStatistics()` - Hide statistics modal

#### Diff/Compare
- `async showDiffView(file1Path, file2Path)` - Show diff view
- `hideDiffView()` - Hide diff view
- `generateDiff(content1, content2)` - Generate diff

#### Zoom
- `zoomIn()` - Zoom in
- `zoomOut()` - Zoom out
- `zoomReset()` - Reset zoom
- `updateZoomLevel()` - Update zoom display

#### Word Wrap & Bracket Matching
- `toggleWordWrap()` - Toggle word wrap
- `toggleBracketMatching()` - Toggle bracket matching

#### Comments
- `toggleComment()` - Toggle line comment

#### Undo/Redo
- `undo()` - Undo last change
- `redo()` - Redo last change

#### Minimap
- `toggleMinimap()` - Toggle minimap

#### File Templates
- `showNewFileDialog()` - Show new file dialog
- `hideNewFileDialog()` - Hide new file dialog
- `async createFileFromTemplate(template)` - Create file from template

#### Recent Files
- `loadRecentFiles()` - Load recent files list
- `saveRecentFiles()` - Save recent files
- `addToRecentFiles(filePath)` - Add file to recent
- `showRecentFilesMenu()` - Show recent files menu
- `updateRecentFilesDisplay()` - Update recent files UI

#### File Watching
- `setupFileWatcher()` - Set up file watcher
- `setupFileWatcherForFile(filePath)` - Watch specific file
- `checkFileChanges()` - Check for external file changes

#### Auto-Save
- `setupAutoSave()` - Set up auto-save interval
- `clearAutoSave()` - Clear auto-save interval

#### Game Integration
- `onGameChanged(gameProfile)` - Handle game change
- `loadGamePlugins()` - Load game-specific plugins
- `updateGameUI()` - Update UI for current game

#### Language Detection
- `detectLanguage(filePath)` - Detect file language
- `changeFileType(type)` - Change file type manually

#### Sidebar
- `switchSidebarTab(tabName)` - Switch sidebar tab
- `toggleSidebar()` - Toggle sidebar visibility

#### Utility Methods
- `showNotification(message, type)` - Show notification
- `showLoading(message)` - Show loading overlay
- `hideLoading()` - Hide loading overlay
- `escapeHtml(text)` - Escape HTML
- `formatBytes(bytes)` - Format byte size
- `goBack()` - Go back to launcher

#### Fallback Editor
- `createFallbackEditor(container)` - Create fallback textarea editor

**Note**: The complete JavaScript code is available in `cursor_editor.md` starting at line 415297. The UniversalEditor class ends around line 450682. Extract the entire block from ````javascript` to ````.

### editor.css

**Location in cursor_editor.md**: Multiple CSS blocks at lines:
- 50950
- 66346
- 106237
- 169811
- 190635
- 190843
- 281678
- 332898
- 360451

**Note**: The latest complete CSS is likely at one of the later line numbers. Extract the CSS block that matches the latest HTML structure (around line 414089+). Look for CSS blocks that include styles for:
- `.editor-container`
- `.editor-header`
- `.toolbar`
- `.sidebar`
- `.monaco-editor`
- `.status-bar`
- `.modal-overlay`
- `.terminal-panel`
- `.find-replace-widget`
- `.command-palette`
- Editor mode buttons
- Memory editor styles
- Hex editor styles

---

## Integration Points

### IPC Channels Used

The editor uses the following IPC channels (implemented in main process):

- `open-file-dialog` - Open file dialog
- `save-file-dialog` - Save file dialog
- `read-file` - Read file content
- `write-file` - Write file content
- `write-file-binary` - Write binary file
- `get-file-info` - Get file information
- `list-directory` - List directory contents
- `show-launcher` - Show launcher window
- `toggle-devtools` - Toggle developer tools

### Window Communication

- Listens for `game-changed` event from game manager
- Dispatches `editor-initialized` event when ready

### Global Objects

- `window.universalEditor` - Main editor instance (also available as `window.luaEditor` for backward compatibility)
- `window.gameManager` - Game manager instance
- `window.toastManager` - Toast notification manager
- `window.progressManager` - Progress indicator manager

---

## Implementation Notes

1. **Monaco Loading**: Monaco Editor is loaded from CDN. If loading fails, a fallback textarea editor is created.

2. **Iframe Mode**: The editor supports iframe mode (check for parent window IPC).

3. **File Formats**: Supports Lua, JSON, XML, CSV, TXT, and binary files. Language is auto-detected from file extension.

4. **Multi-Tab Support**: The editor supports multiple open files with tabs (implementation in `openTabs` Map).

5. **Game-Specific Features**: Editor adapts to selected game profile for game-specific tools and editors.

6. **Memory Editor**: Requires MemoryInjector class for process attachment and memory operations.

7. **Hex Editor**: Supports binary file editing with hex view and ASCII view.

8. **Easy Mode**: Form-based editing using EasyModeParser for configuration files.

9. **Universal Parser**: Uses UniversalParser for parsing various file formats.

10. **Settings Persistence**: Editor settings are saved to localStorage.

---

## Next Steps

1. Extract complete HTML code from cursor_editor.md (lines 414089-415261)
2. Extract complete JavaScript code from cursor_editor.md (lines 415297-450682)
3. Extract complete CSS code from cursor_editor.md (find latest CSS block)
4. Verify all dependencies are listed
5. Test editor initialization
6. Verify IPC channel handlers exist in main process
7. Test file operations
8. Test Monaco Editor loading
9. Test all editor modes (Code, Memory, Hex, Plugins)
10. Test game integration

---

## Additional Files Referenced

The editor also references these files (may need to be extracted separately):

- `renderer/scripts/universal-parser.js` - Universal file parser
- `renderer/scripts/memory-injector.js` - Memory injection system
- `renderer/scripts/easy-mode-parser.js` - Easy mode form parser
- `renderer/scripts/game-manager.js` - Game management
- `renderer/scripts/keyboard-shortcuts.js` - Keyboard shortcuts
- `renderer/scripts/toast.js` - Toast notifications
- `renderer/scripts/progress.js` - Progress indicators
- `renderer/scripts/error-handler.js` - Error handling
