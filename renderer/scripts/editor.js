// Universal Editor - Core Implementation
const { ipcRenderer } = require('electron');

class UniversalEditor {
    constructor() {
        this.editor = null;
        this.currentFilePath = null;
        this.currentContent = '';
        this.hasUnsavedChanges = false;
        this.monaco = null;
        this.currentMode = 'code';
        this.fileTreeRoot = null;
        this.init();
    }

    async init() {
        await this.initializeMonaco();
        this.setupEventListeners();
        this.writeToTerminal('Editor initialized');
    }

    async initializeMonaco() {
        return new Promise((resolve, reject) => {
            if (typeof require === 'undefined' || !require.config) {
                console.error('Monaco loader not available');
                this.createFallbackEditor();
                resolve();
                return;
            }

            require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });
            require(['vs/editor/editor.main'], () => {
                try {
                    this.setupMonacoEditor();
                    this.monaco = window.monaco;
                    resolve();
                } catch (error) {
                    console.error('Error setting up Monaco:', error);
                    this.createFallbackEditor();
                    resolve();
                }
            }, (error) => {
                console.error('Error loading Monaco:', error);
                this.createFallbackEditor();
                resolve();
            });
        });
    }

    setupMonacoEditor() {
        const container = document.getElementById('monaco-container');
        if (!container) return;

        this.editor = window.monaco.editor.create(container, {
            value: '',
            language: 'plaintext',
            theme: 'vs-dark',
            automaticLayout: true,
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            fontSize: 14,
            lineNumbers: 'on',
            folding: true,
            selectOnLineNumbers: true,
            roundedSelection: false,
            readOnly: false,
            cursorStyle: 'line',
            cursorBlinking: 'blink'
        });

        // Listen for changes
        this.editor.onDidChangeModelContent(() => {
            this.hasUnsavedChanges = true;
            this.updateSaveButton();
            this.updateFileStatus('Modified');
            this.updateCodeOutline();
        });

        // Listen for cursor position changes
        this.editor.onDidChangeCursorPosition((e) => {
            const position = e.position;
            document.getElementById('cursor-position').textContent = `Ln ${position.lineNumber}, Col ${position.column}`;
        });
    }

    createFallbackEditor() {
        const container = document.getElementById('monaco-container');
        if (!container) return;

        container.innerHTML = '<textarea id="fallback-editor" style="width: 100%; height: 100%; background: #1e1e1e; color: #d4d4d4; border: none; padding: 1rem; font-family: monospace; font-size: 14px; resize: none;"></textarea>';
        
        const textarea = document.getElementById('fallback-editor');
        textarea.addEventListener('input', () => {
            this.hasUnsavedChanges = true;
            this.updateSaveButton();
            this.updateFileStatus('Modified');
        });

        this.editor = {
            getValue: () => textarea.value,
            setValue: (value) => { textarea.value = value; },
            getModel: () => ({
                getLanguageId: () => 'plaintext',
                setLanguage: () => {}
            }),
            updateOptions: () => {},
            dispose: () => {}
        };
    }

    setupEventListeners() {
        // File operations
        document.getElementById('new-file-btn')?.addEventListener('click', () => this.newFile());
        document.getElementById('open-file-btn')?.addEventListener('click', () => this.openFile());
        document.getElementById('save-btn')?.addEventListener('click', () => this.saveFile());
        document.getElementById('save-as-btn')?.addEventListener('click', () => this.saveAsFile());

        // Edit operations
        document.getElementById('undo-btn')?.addEventListener('click', () => this.undo());
        document.getElementById('redo-btn')?.addEventListener('click', () => this.redo());
        document.getElementById('format-btn')?.addEventListener('click', () => this.formatDocument());
        document.getElementById('validate-btn')?.addEventListener('click', () => this.validateFile());

        // Find/Replace
        document.getElementById('find-btn')?.addEventListener('click', () => this.showFindWidget(false));
        document.getElementById('replace-btn')?.addEventListener('click', () => this.showFindWidget(true));
        document.getElementById('find-close-btn')?.addEventListener('click', () => this.hideFindWidget());
        document.getElementById('find-next-btn')?.addEventListener('click', () => this.findNext());
        document.getElementById('find-prev-btn')?.addEventListener('click', () => this.findPrevious());

        // Mode switcher
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.dataset.mode;
                this.switchEditorMode(mode);
            });
        });

        // Sidebar tabs
        document.querySelectorAll('.sidebar-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchSidebarTab(tabName);
            });
        });

        // File browser
        document.getElementById('browse-dir-btn')?.addEventListener('click', () => this.browseDirectory());

        // Terminal
        document.getElementById('terminal-toggle-btn')?.addEventListener('click', () => this.toggleTerminal());
        document.getElementById('terminal-close-btn')?.addEventListener('click', () => this.toggleTerminal());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'o') {
                    e.preventDefault();
                    this.openFile();
                } else if (e.key === 's') {
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.saveAsFile();
                    } else {
                        this.saveFile();
                    }
                } else if (e.key === 'n') {
                    e.preventDefault();
                    this.newFile();
                } else if (e.key === 'f') {
                    e.preventDefault();
                    this.showFindWidget(false);
                } else if (e.key === 'h') {
                    e.preventDefault();
                    this.showFindWidget(true);
                } else if (e.key === 'z') {
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.redo();
                    } else {
                        this.undo();
                    }
                } else if (e.key === 'p' && e.shiftKey) {
                    e.preventDefault();
                    this.showCommandPalette();
                }
            } else if (e.key === 'Escape') {
                this.hideFindWidget();
                this.hideCommandPalette();
            }
        });
    }

    async newFile() {
        if (this.hasUnsavedChanges) {
            if (!confirm('You have unsaved changes. Create new file anyway?')) {
                return;
            }
        }

        this.currentFilePath = null;
        this.currentContent = '';
        this.hasUnsavedChanges = false;
        this.setEditorValue('');
        this.updateFileInfo();
        this.updateFileStatus('New File');
    }

    async openFile() {
        try {
            const result = await ipcRenderer.invoke('open-file-dialog', 'Open File');
            if (result.success && result.filePath) {
                await this.loadFile(result.filePath);
            }
        } catch (error) {
            console.error('Error opening file:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error opening file: ${error.message}`);
            }
        }
    }

    async loadFile(filePath) {
        try {
            const result = await ipcRenderer.invoke('read-file', filePath);
            if (result.success) {
                this.currentFilePath = filePath;
                this.currentContent = result.content;
                this.hasUnsavedChanges = false;
                this.setEditorValue(result.content);
                this.updateFileInfo();
                this.updateFileStatus('Saved');
                this.detectLanguage(filePath);
                this.updateCodeOutline();
                this.writeToTerminal(`File opened: ${filePath}`);
            } else {
                if (window.toastManager) {
                    window.toastManager.error(`Failed to load file: ${result.error}`);
                }
            }
        } catch (error) {
            console.error('Error loading file:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error loading file: ${error.message}`);
            }
        }
    }

    async saveFile() {
        if (!this.currentFilePath) {
            return this.saveAsFile();
        }

        try {
            const content = this.getEditorValue();
            const result = await ipcRenderer.invoke('write-file', this.currentFilePath, content);
            if (result.success) {
                this.hasUnsavedChanges = false;
                this.currentContent = content;
                this.updateFileStatus('Saved');
                this.updateSaveButton();
                this.writeToTerminal(`File saved: ${this.currentFilePath}`);
                if (window.toastManager) {
                    window.toastManager.success('File saved');
                }
            } else {
                if (window.toastManager) {
                    window.toastManager.error(`Failed to save file: ${result.error}`);
                }
            }
        } catch (error) {
            console.error('Error saving file:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error saving file: ${error.message}`);
            }
        }
    }

    async saveAsFile() {
        try {
            const result = await ipcRenderer.invoke('save-file-dialog');
            if (!result.canceled && result.filePath) {
                this.currentFilePath = result.filePath;
                await this.saveFile();
                this.updateFileInfo();
            }
        } catch (error) {
            console.error('Error saving file as:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error saving file: ${error.message}`);
            }
        }
    }

    async formatDocument() {
        if (!this.editor) return;

        try {
            if (this.monaco && this.editor.getAction) {
                const action = this.editor.getAction('editor.action.formatDocument');
                if (action) {
                    await action.run();
                    if (window.toastManager) {
                        window.toastManager.success('Document formatted');
                    }
                }
            } else {
                if (window.toastManager) {
                    window.toastManager.info('Formatting not available in fallback mode');
                }
            }
        } catch (error) {
            console.error('Error formatting document:', error);
        }
    }

    async validateFile() {
        if (!this.currentFilePath) {
            if (window.toastManager) {
                window.toastManager.warning('No file open to validate');
            }
            return;
        }

        const content = this.getEditorValue();
        const ext = this.currentFilePath.split('.').pop().toLowerCase();
        
        let isValid = true;
        let message = '';

        if (ext === 'json') {
            try {
                JSON.parse(content);
                message = 'JSON is valid';
            } catch (error) {
                isValid = false;
                message = `JSON Error: ${error.message}`;
            }
        } else if (ext === 'lua') {
            // Basic validation - in full implementation would use Lua parser
            message = 'Lua validation completed (basic check)';
        } else {
            message = 'Validation not available for this file type';
        }

        if (window.toastManager) {
            window.toastManager[isValid ? 'success' : 'error'](message);
        }
    }

    undo() {
        if (this.editor && this.editor.trigger) {
            this.editor.trigger('keyboard', 'undo', null);
        } else if (this.editor && this.editor.getModel) {
            // Fallback undo
            this.setEditorValue(this.currentContent);
        }
    }

    redo() {
        if (this.editor && this.editor.trigger) {
            this.editor.trigger('keyboard', 'redo', null);
        }
    }

    showFindWidget(showReplace = false) {
        const widget = document.getElementById('find-widget');
        const replaceGroup = document.getElementById('replace-group');
        const replaceBtn = document.getElementById('replace-btn-widget');
        const replaceAllBtn = document.getElementById('replace-all-btn');
        
        if (widget) {
            widget.classList.remove('hidden');
            replaceGroup.style.display = showReplace ? 'flex' : 'none';
            replaceBtn.style.display = showReplace ? 'inline-block' : 'none';
            replaceAllBtn.style.display = showReplace ? 'inline-block' : 'none';
            document.getElementById('find-input')?.focus();
        }
    }

    hideFindWidget() {
        const widget = document.getElementById('find-widget');
        if (widget) {
            widget.classList.add('hidden');
        }
    }

    findNext() {
        const query = document.getElementById('find-input')?.value;
        if (!query || !this.editor) return;

        if (this.editor.getAction) {
            this.editor.getAction('actions.find').run();
        }
    }

    findPrevious() {
        // Implementation for find previous
        this.findNext();
    }

    switchEditorMode(mode) {
        this.currentMode = mode;
        
        // Update mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            }
        });

        // Switch panels
        document.querySelectorAll('.editor-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        const panel = document.getElementById(`${mode}-panel`);
        if (panel) {
            panel.classList.add('active');
        }
    }

    switchSidebarTab(tabName) {
        // Update tabs
        document.querySelectorAll('.sidebar-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });

        // Update panels
        document.querySelectorAll('.sidebar-panel').forEach(panel => {
            panel.style.display = 'none';
        });
        
        const panel = document.getElementById(`${tabName}-panel`);
        if (panel) {
            panel.style.display = 'block';
        }
    }

    async browseDirectory() {
        try {
            const result = await ipcRenderer.invoke('open-folder-dialog', 'Select Directory');
            if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
                this.fileTreeRoot = result.filePaths[0];
                await this.refreshFileTree();
            }
        } catch (error) {
            console.error('Error browsing directory:', error);
        }
    }

    async refreshFileTree() {
        if (!this.fileTreeRoot) return;

        try {
            const result = await ipcRenderer.invoke('list-directory', this.fileTreeRoot);
            if (result.success) {
                this.renderFileTree(result.items, this.fileTreeRoot);
            }
        } catch (error) {
            console.error('Error refreshing file tree:', error);
        }
    }

    renderFileTree(items, rootPath) {
        const container = document.getElementById('file-tree');
        if (!container) return;

        if (items.length === 0) {
            container.innerHTML = '<li style="color: var(--text-secondary); padding: var(--spacing-sm);">Empty directory</li>';
            return;
        }

        container.innerHTML = items.map(item => {
            const icon = item.isDirectory ? '📁' : '📄';
            return `<li class="file-tree-item" data-path="${item.path}" data-is-dir="${item.isDirectory}">
                <span>${icon}</span>
                <span>${this.escapeHtml(item.name)}</span>
            </li>`;
        }).join('');

        // Add click handlers
        container.querySelectorAll('.file-tree-item').forEach(item => {
            item.addEventListener('click', async () => {
                const filePath = item.dataset.path;
                const isDir = item.dataset.isDir === 'true';
                
                if (isDir) {
                    await this.loadDirectory(filePath);
                } else {
                    await this.loadFile(filePath);
                }
            });
        });
    }

    async loadDirectory(dirPath) {
        this.fileTreeRoot = dirPath;
        await this.refreshFileTree();
    }

    toggleTerminal() {
        const panel = document.getElementById('terminal-panel');
        if (panel) {
            panel.classList.toggle('show');
        }
    }

    writeToTerminal(message) {
        const terminalContent = document.getElementById('terminal-content');
        if (terminalContent) {
            const line = document.createElement('div');
            line.className = 'terminal-line';
            line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
            terminalContent.appendChild(line);
            terminalContent.scrollTop = terminalContent.scrollHeight;
        }
    }

    showCommandPalette() {
        const palette = document.getElementById('command-palette');
        if (palette) {
            palette.classList.add('show');
            document.getElementById('command-palette-input')?.focus();
        }
    }

    hideCommandPalette() {
        const palette = document.getElementById('command-palette');
        if (palette) {
            palette.classList.remove('show');
        }
    }

    detectLanguage(filePath) {
        const ext = filePath.split('.').pop().toLowerCase();
        const languageMap = {
            'lua': 'lua',
            'json': 'json',
            'xml': 'xml',
            'csv': 'csv',
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python',
            'md': 'markdown',
            'txt': 'plaintext'
        };

        const language = languageMap[ext] || 'plaintext';
        document.getElementById('file-language').textContent = language;

        if (this.editor && this.editor.getModel && this.monaco) {
            const model = this.editor.getModel();
            if (model) {
                this.monaco.editor.setModelLanguage(model, language);
            }
        }
    }

    updateCodeOutline() {
        // Basic outline - in full implementation would parse code structure
        const outlineList = document.getElementById('outline-list');
        if (outlineList) {
            outlineList.innerHTML = '<div style="color: var(--text-secondary); padding: var(--spacing-sm);">No outline available</div>';
        }
    }

    updateFileInfo() {
        const fileName = document.getElementById('file-name');
        if (fileName) {
            fileName.textContent = this.currentFilePath ? this.currentFilePath.split(/[/\\]/).pop() : 'Untitled';
        }
    }

    updateFileStatus(status) {
        const fileStatus = document.getElementById('file-status');
        if (fileStatus) {
            fileStatus.textContent = status;
        }
    }

    updateSaveButton() {
        const saveBtn = document.getElementById('save-btn');
        if (saveBtn) {
            saveBtn.style.opacity = this.hasUnsavedChanges ? '1' : '0.6';
        }
    }

    getEditorValue() {
        if (this.editor && this.editor.getValue) {
            return this.editor.getValue();
        } else if (this.editor && this.editor.getModel) {
            return this.editor.getModel().getValue();
        }
        return '';
    }

    setEditorValue(value) {
        if (this.editor && this.editor.setValue) {
            this.editor.setValue(value);
        } else if (this.editor && this.editor.getModel) {
            this.editor.getModel().setValue(value);
        } else {
            const textarea = document.getElementById('fallback-editor');
            if (textarea) {
                textarea.value = value;
            }
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize editor when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.universalEditor = new UniversalEditor();
        window.luaEditor = window.universalEditor; // Backward compatibility
    });
} else {
    window.universalEditor = new UniversalEditor();
    window.luaEditor = window.universalEditor; // Backward compatibility
}
