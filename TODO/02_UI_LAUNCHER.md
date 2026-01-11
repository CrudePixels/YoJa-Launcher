# TODO/02_UI_LAUNCHER.md

## Launcher UI Component - Code Extraction

**Source Files**: `cursor_main.md`, `cursor_ui.md`

This file contains the extracted code for the Launcher UI component, including HTML structure, CSS styling, JavaScript functionality, and theme configuration.

---

## File Structure

```
ElectronApp/
├── renderer/
│   ├── pages/
│   │   └── launcher.html          # Main launcher page
│   ├── scripts/
│   │   ├── launcher.js            # Launcher application logic
│   │   ├── game-manager.js        # Game selection and management
│   │   └── toast.js               # Toast notification system
│   └── styles/
│       ├── theme.css              # YoJa theme (base styles)
│       ├── launcher.css           # Launcher-specific styles
│       └── toast.css              # Toast notification styles
```

---

## 1. HTML - renderer/pages/launcher.html

Complete HTML structure for the launcher page:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>YoJa Game Launcher</title>
    <link rel="stylesheet" href="../styles/theme.css">
    <link rel="stylesheet" href="../styles/launcher.css">
    <link rel="stylesheet" href="../styles/toast.css">
</head>
<body>
    <div class="app-container">
        <!-- Header -->
        <header class="app-header">
            <div class="header-content">
                <div class="logo-section">
                    <div class="yoja-logo" id="yoja-logo">YoJa</div>
                    <h1 class="app-title">YoJa Game Launcher</h1>
                </div>
                <!-- Game Selector -->
                <div class="game-selector-section">
                    <label for="game-select" class="game-select-label">Game:</label>
                    <select id="game-select" class="game-select" title="Select active game">
                        <option value="">Loading games...</option>
                    </select>
                </div>
                <button class="version-info version-btn" id="version-btn" title="Check for updates (click to check GitHub)">
                    <span class="version-label">Version:</span>
                    <span class="version-number" id="version">1.6.0</span>
                    <span class="version-status" id="version-status" title="Update status"></span>
                    <span class="version-check-icon" id="version-check-icon">↻</span>
                </button>
            </div>
        </header>

        <!-- Main Content -->
        <main class="main-content">
            <!-- Game Selection Section (Alternative layout) -->
            <div class="game-selection-section">
                <h2>Pick the current Game</h2>
                <div class="game-selection-info">
                    <p>The user will select the game from steam, epic, GOG, the users PC, or whereever, the app will grab a image of it and a description so its clear what is currently selected.</p>
                </div>
                <div class="game-selector-card" id="game-selector-card">
                    <div class="game-selector-content">
                        <div class="game-selector-image" id="game-image-container">
                            <div class="game-image-placeholder" id="game-image-placeholder">🎮</div>
                            <img id="game-image" style="display: none;" alt="Game image">
                        </div>
                        <div class="game-selector-details">
                            <select id="game-select-large" class="game-select-large" title="Select active game">
                                <option value="">Loading games...</option>
                            </select>
                            <p class="game-description" id="game-description">Select a game to view details</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="welcome-section">
                <h2>Welcome to YoJa Game Launcher</h2>
                <p>A comprehensive modding and multiplayer enhancement tool</p>
            </div>

            <!-- Quick Actions -->
            <div class="quick-actions">
                <div class="action-grid">
                    <button class="action-card primary" id="play-game-btn">
                        <div class="action-icon" id="play-game-icon">🎮</div>
                        <h3 id="play-game-title">Play Game</h3>
                        <p id="play-game-description">Launch game with custom mods and settings</p>
                    </button>

                    <button class="action-card" id="mod-manager-btn">
                        <div class="action-icon">⚙️</div>
                        <h3>Mod Manager</h3>
                        <p>Manage mods, profiles, backups, and game settings</p>
                    </button>

                    <button class="action-card" id="editor-btn">
                        <div class="action-icon">📝</div>
                        <h3>Editor</h3>
                        <p>Lua Editor, Memory Patcher, and Team Manager - All in one</p>
                    </button>

                    <button class="action-card" id="lan-multiplayer-btn">
                        <div class="action-icon">🌐</div>
                        <h3>LAN Multiplayer</h3>
                        <p>Host or join local multiplayer games</p>
                        <span class="status-badge" id="lan-status">Ready</span>
                    </button>
                </div>
            </div>

            <!-- Status Section -->
            <div class="status-section">
                <div class="status-card">
                    <h3>System Status</h3>
                    <div class="status-items">
                        <div class="status-item">
                            <span class="status-label" id="game-status-label">Game:</span>
                            <span class="status-value" id="game-status">Not Detected</span>
                        </div>
                        <div class="status-item">
                            <span class="status-label">Steam:</span>
                            <span class="status-value" id="steam-status">Not Detected</span>
                        </div>
                        <div class="status-item">
                            <span class="status-label">LAN:</span>
                            <span class="status-value" id="lan-status-display">Ready</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Directory Settings -->
            <div class="directory-settings">
                <div class="status-card">
                    <div class="section-header-row">
                        <h3>Directory Settings</h3>
                        <button class="btn-icon" id="auto-detect-btn" title="Auto-detect directories">🔍</button>
                    </div>
                    <div class="directory-items">
                        <div class="directory-item">
                            <div class="directory-label-row">
                                <label class="directory-label">Game Directory:</label>
                                <button class="directory-select-btn" id="select-game-dir-btn">Browse</button>
                            </div>
                            <div class="directory-path" id="game-dir-path" title="Game installation directory">
                                <span class="directory-path-text">Not set</span>
                                <button class="directory-clear-btn" id="clear-game-dir-btn" title="Clear">×</button>
                            </div>
                        </div>
                        <div class="directory-item">
                            <div class="directory-label-row">
                                <label class="directory-label">Steam Directory:</label>
                                <button class="directory-select-btn" id="select-steam-dir-btn">Browse</button>
                            </div>
                            <div class="directory-path" id="steam-dir-path" title="Steam installation directory">
                                <span class="directory-path-text">Not set</span>
                                <button class="directory-clear-btn" id="clear-steam-dir-btn" title="Clear">×</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <!-- Footer -->
        <footer class="app-footer">
            <div class="footer-content">
                <p>This launcher will automatically check for updates and keep your modding tool up-to-date.</p>
                <div class="footer-links">
                    <a href="https://yoja.info" id="yoja-link" target="_blank">Yoja.info</a>
                    <a href="#" id="github-link">GitHub</a>
                    <a href="#" id="help-link">Help</a>
                    <a href="#" id="about-link">About</a>
                </div>
            </div>
        </footer>
    </div>

    <!-- LAN Multiplayer Modal -->
    <div class="modal-overlay hidden" id="lan-modal">
        <div class="modal-box lan-choice-modal">
            <div class="modal-header">
                <h2>🌐 LAN Multiplayer</h2>
                <button class="modal-close" id="lan-modal-close">×</button>
            </div>
            <div class="modal-body">
                <p>Choose how you want to play:</p>
                <div class="lan-choice-grid">
                    <button class="lan-choice-card" id="lan-host-btn">
                        <div class="choice-icon">🖥️</div>
                        <h3>Host Server</h3>
                        <p>Start a LAN server for others to join</p>
                    </button>
                    <button class="lan-choice-card" id="lan-join-btn">
                        <div class="choice-icon">🔗</div>
                        <h3>Join Server</h3>
                        <p>Connect to an existing LAN server</p>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Loading Overlay -->
    <div class="loading-overlay" id="loading-overlay">
        <div class="loading-spinner"></div>
        <p>Loading...</p>
    </div>

    <!-- Scripts -->
    <script>
        console.log('Launcher HTML loaded');
        console.log('Scripts directory check:', typeof require !== 'undefined' ? 'require available' : 'require NOT available');
    </script>
    <script src="../scripts/toast.js"></script>
    <script src="../scripts/keyboard-shortcuts.js"></script>
    <script src="../scripts/game-manager.js"></script>
    <script src="../scripts/launcher.js"></script>
    <script>
        console.log('All Launcher scripts loaded');
        // Visual indicator
        setTimeout(() => {
            if (typeof window.launcherApp === 'undefined') {
                console.error('LauncherApp class not initialized!');
                const errorDiv = document.createElement('div');
                errorDiv.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; background: red; color: white; padding: 20px; z-index: 10000; text-align: center;';
                errorDiv.innerHTML = '<h2>⚠️ Launcher Failed to Initialize</h2><p>Check the console (F12) for error details.</p>';
                document.body.appendChild(errorDiv);
            } else {
                console.log('LauncherApp initialized successfully');
            }
        }, 1000);
    </script>
</body>
</html>
```

---

## 2. CSS Theme - renderer/styles/theme.css

YoJa unified theme with high-contrast black & white design:

```css
/* YoJa Game Launcher - Unified Theme */
/* Minimalist high-contrast theme inspired by yoja.info */

:root {
    /* Primary Colors - YoJa Theme (Deep Black & White) */
    --primary-color: #ffffff;
    --primary-dark: #ffffff;
    --primary-light: #ffffff;
    --primary-gradient: linear-gradient(135deg, #ffffff 0%, #f0f0f0 100%);
    
    /* Secondary Colors - Blue-Purple Glow (CRT aesthetic) */
    --secondary-color: #8b5cf6;
    --secondary-dark: #6d28d9;
    --secondary-light: #a78bfa;
    --glow-blue: #4f46e5;
    --glow-purple: #7c3aed;
    
    /* Accent Colors - Orange (TV button accent) */
    --accent-orange: #f97316;
    --accent-orange-dark: #ea580c;
    --accent-orange-light: #fb923c;
    --accent-success: #22c55e;
    --accent-warning: #fbbf24;
    --accent-error: #ef4444;
    --accent-info: #3b82f6;
    
    /* Background Colors - Deep Black */
    --bg-primary: #000000;
    --bg-secondary: #0a0a0a;
    --bg-tertiary: #111111;
    --bg-card: rgba(0, 0, 0, 0.8);
    --bg-card-hover: rgba(10, 10, 10, 0.95);
    --bg-overlay: rgba(0, 0, 0, 0.9);
    --bg-input: var(--bg-secondary);
    
    /* Text Colors - High Contrast White */
    --text-primary: #ffffff;
    --text-secondary: #e5e5e5;
    --text-tertiary: #a3a3a3;
    --text-muted: #737373;
    
    /* Border Colors - Subtle Grey/Silver */
    --border-primary: rgba(255, 255, 255, 0.15);
    --border-secondary: rgba(255, 255, 255, 0.25);
    --border-accent: rgba(139, 92, 246, 0.5);
    --border-glow: rgba(79, 70, 229, 0.4);
    
    /* Shadow Colors - CRT Glow Effects */
    --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.5);
    --shadow-md: 0 4px 8px rgba(0, 0, 0, 0.6);
    --shadow-lg: 0 8px 16px rgba(0, 0, 0, 0.7);
    --shadow-xl: 0 12px 24px rgba(0, 0, 0, 0.8);
    --shadow-glow: 0 0 20px rgba(139, 92, 246, 0.4), 0 0 40px rgba(79, 70, 229, 0.2);
    --shadow-glow-orange: 0 0 20px rgba(249, 115, 22, 0.5);
    
    /* Status Colors */
    --status-success: var(--accent-success);
    --status-warning: var(--accent-warning);
    --status-error: var(--accent-error);
    --status-info: var(--accent-info);
    
    /* Spacing */
    --spacing-xs: 0.25rem;
    --spacing-sm: 0.5rem;
    --spacing-md: 1rem;
    --spacing-lg: 1.5rem;
    --spacing-xl: 2rem;
    --spacing-2xl: 3rem;
    
    /* Border Radius */
    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;
    --radius-xl: 16px;
    --radius-full: 9999px;
    
    /* Transitions */
    --transition-fast: 0.15s ease;
    --transition-base: 0.3s ease;
    --transition-slow: 0.5s ease;
    --transition-normal: var(--transition-base);
    
    /* Typography */
    --font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
    --font-mono: 'Consolas', 'Monaco', 'Courier New', monospace;
    
    /* Z-Index Scale */
    --z-dropdown: 1000;
    --z-sticky: 1020;
    --z-fixed: 1030;
    --z-modal-backdrop: 1040;
    --z-modal: 1050;
    --z-popover: 1060;
    --z-tooltip: 1070;
}

/* Base Styles */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: var(--font-family);
    background: var(--bg-primary);
    background-image: 
        radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.08) 0%, transparent 70%),
        radial-gradient(circle at 80% 20%, rgba(79, 70, 229, 0.06) 0%, transparent 70%),
        linear-gradient(180deg, var(--bg-primary) 0%, var(--bg-secondary) 100%);
    color: var(--text-primary);
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    overflow-x: hidden;
}

/* Scrollbar Styling */
::-webkit-scrollbar {
    width: 12px;
    height: 12px;
}

::-webkit-scrollbar-track {
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
}

::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: var(--radius-sm);
    border: 2px solid var(--bg-primary);
}

::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
    box-shadow: 0 0 10px rgba(139, 92, 246, 0.3);
}

/* Button Styles */
.btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-lg);
    border: none;
    border-radius: var(--radius-md);
    font-family: var(--font-family);
    font-size: 0.95rem;
    font-weight: 500;
    cursor: pointer;
    transition: all var(--transition-base);
    text-decoration: none;
    position: relative;
    overflow: hidden;
}

.btn::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0;
    height: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    transform: translate(-50%, -50%);
    transition: width 0.6s, height 0.6s;
}

.btn:hover::before {
    width: 300px;
    height: 300px;
}

.btn-primary {
    background: var(--text-primary);
    color: var(--bg-primary);
    box-shadow: var(--shadow-md);
    font-weight: 600;
    border: 2px solid var(--text-primary);
}

.btn-primary:hover {
    background: var(--bg-secondary);
    color: var(--text-primary);
    transform: translateY(-2px);
    box-shadow: var(--shadow-lg), var(--shadow-glow);
    border-color: var(--glow-purple);
}

.btn-secondary {
    background: var(--bg-card);
    color: var(--text-primary);
    border: 1px solid var(--border-primary);
}

.btn-secondary:hover {
    background: var(--bg-secondary);
    border-color: var(--glow-purple);
    transform: translateY(-2px);
    box-shadow: 0 0 15px rgba(139, 92, 246, 0.3);
}

.btn-outline {
    background: transparent;
    color: var(--text-primary);
    border: 2px solid var(--text-primary);
}

.btn-outline:hover {
    background: var(--text-primary);
    color: var(--bg-primary);
    transform: translateY(-2px);
    box-shadow: var(--shadow-glow);
}

.btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none !important;
}

/* Card Styles */
.card {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-lg);
    padding: var(--spacing-lg);
    backdrop-filter: blur(10px);
    transition: all var(--transition-base);
}

.card:hover {
    background: var(--bg-card-hover);
    border-color: var(--border-accent);
    box-shadow: var(--shadow-lg);
    transform: translateY(-2px);
}

/* Input Styles */
input[type="text"],
input[type="number"],
input[type="email"],
input[type="password"],
textarea,
select {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-md);
    background: var(--bg-secondary);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    color: var(--text-primary);
    font-family: var(--font-family);
    font-size: 0.95rem;
    transition: all var(--transition-base);
}

input:focus,
textarea:focus,
select:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.1);
    background: var(--bg-tertiary);
}

/* Badge Styles */
.badge {
    display: inline-flex;
    align-items: center;
    padding: var(--spacing-xs) var(--spacing-sm);
    border-radius: var(--radius-full);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.badge-success {
    background: rgba(76, 175, 80, 0.2);
    color: var(--accent-success);
    border: 1px solid rgba(76, 175, 80, 0.3);
}

.badge-warning {
    background: rgba(255, 152, 0, 0.2);
    color: var(--accent-warning);
    border: 1px solid rgba(255, 152, 0, 0.3);
}

.badge-error {
    background: rgba(244, 67, 54, 0.2);
    color: var(--accent-error);
    border: 1px solid rgba(244, 67, 54, 0.3);
}

.badge-info {
    background: rgba(33, 150, 243, 0.2);
    color: var(--accent-info);
    border: 1px solid rgba(33, 150, 243, 0.3);
}

/* Modal Styles */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--bg-overlay);
    backdrop-filter: blur(5px);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
    animation: fadeIn var(--transition-base);
}

.modal-overlay.show {
    display: flex;
}

.modal {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-xl);
    padding: var(--spacing-xl);
    max-width: 600px;
    width: 90%;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: var(--shadow-xl);
    animation: slideUp var(--transition-base);
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* Loading Spinner */
.spinner {
    width: 40px;
    height: 40px;
    border: 3px solid var(--border-primary);
    border-top-color: var(--primary-color);
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

/* Utility Classes */
.text-center { text-align: center; }
.text-left { text-align: left; }
.text-right { text-align: right; }

.mt-sm { margin-top: var(--spacing-sm); }
.mt-md { margin-top: var(--spacing-md); }
.mt-lg { margin-top: var(--spacing-lg); }

.mb-sm { margin-bottom: var(--spacing-sm); }
.mb-md { margin-bottom: var(--spacing-md); }
.mb-lg { margin-bottom: var(--spacing-lg); }

.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-center { justify-content: center; }
.gap-sm { gap: var(--spacing-sm); }
.gap-md { gap: var(--spacing-md); }
.gap-lg { gap: var(--spacing-lg); }
```

---

## 3. CSS Launcher Styles - renderer/styles/launcher.css

Launcher-specific styles that use theme.css for base styles:

```css
/* Launcher Specific Styles - Uses theme.css for base styles */

body {
    background: var(--bg-primary);
    background-image: 
        radial-gradient(circle at 20% 50%, rgba(74, 144, 226, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 80% 80%, rgba(123, 104, 238, 0.15) 0%, transparent 50%),
        linear-gradient(135deg, var(--bg-primary) 0%, var(--bg-secondary) 50%, var(--bg-tertiary) 100%);
}

.app-container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

/* Header Styles */
.app-header {
    background: var(--bg-card);
    backdrop-filter: blur(20px);
    border-bottom: 1px solid var(--border-primary);
    padding: var(--spacing-lg) var(--spacing-xl);
    box-shadow: var(--shadow-md);
}

.header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 1200px;
    margin: 0 auto;
}

.logo-section {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.yoja-logo {
    font-size: 1.8rem;
    font-weight: 700;
    background: var(--primary-gradient);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    letter-spacing: 2px;
    margin-right: 0.5rem;
}

.castle-icon,
#game-icon {
    font-size: 3rem;
    filter: drop-shadow(0 0 15px rgba(74, 144, 226, 0.5));
    animation: float 3s ease-in-out infinite;
}

.game-selector-section {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    margin-left: auto;
    margin-right: var(--spacing-lg);
}

.game-select-label {
    font-size: 0.9rem;
    color: var(--text-secondary);
    white-space: nowrap;
}

.game-select {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    padding: var(--spacing-xs) var(--spacing-md);
    color: var(--text-primary);
    font-size: 0.9rem;
    cursor: pointer;
    transition: all 0.2s ease;
    min-width: 180px;
    font-family: inherit;
}

.game-select:hover {
    background: var(--bg-card-hover);
    border-color: var(--color-primary);
}

.game-select:focus {
    outline: none;
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.2);
}

@keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-10px); }
}

.app-title {
    font-size: 2.2rem;
    font-weight: 400;
    text-shadow: var(--shadow-md);
    background: var(--primary-gradient);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

.version-info {
    background: var(--bg-card);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--radius-full);
    border: 1px solid var(--border-primary);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow-sm);
    font-size: 0.9rem;
    opacity: 0.9;
}

.version-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: var(--bg-card);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--radius-full);
    border: 1px solid var(--border-primary);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow-sm);
    font-size: 0.9rem;
    color: var(--text-primary);
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
    opacity: 0.9;
    user-select: none;
}

.version-btn:hover {
    background: var(--bg-card-hover);
    border-color: var(--color-primary);
    opacity: 1;
    transform: translateY(-1px);
    box-shadow: var(--shadow-md);
}

.version-btn:active {
    transform: translateY(0);
}

.version-btn.has-update {
    border-color: var(--status-warning);
    animation: pulse-border 2s ease-in-out infinite;
}

@keyframes pulse-border {
    0%, 100% { border-color: var(--status-warning); }
    50% { border-color: var(--status-info); }
}

.version-label {
    font-weight: 500;
}

.version-number {
    font-weight: 600;
    color: var(--color-primary-light);
}

.version-status {
    font-size: 0.85rem;
    font-weight: 500;
    margin-left: 0.25rem;
}

.version-status.update-available {
    color: var(--status-warning);
}

.version-status.up-to-date {
    color: var(--status-success);
}

.version-status.check-failed {
    color: var(--status-error);
}

.version-check-icon {
    font-size: 0.9rem;
    opacity: 0.7;
    transition: transform 0.2s ease;
}

.version-btn:hover .version-check-icon {
    opacity: 1;
    transform: rotate(90deg);
}

@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

/* Main Content */
.main-content {
    flex: 1;
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
    width: 100%;
}

.welcome-section {
    text-align: center;
    margin-bottom: 3rem;
}

.welcome-section h2 {
    font-size: 2.8rem;
    font-weight: 400;
    margin-bottom: var(--spacing-md);
    text-shadow: var(--shadow-md);
    background: var(--primary-gradient);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

.welcome-section p {
    font-size: 1.3rem;
    opacity: 0.9;
    max-width: 700px;
    margin: 0 auto;
    color: var(--text-secondary);
    line-height: 1.8;
}

/* Game Selection Section */
.game-selection-section {
    margin-bottom: 3rem;
}

.game-selection-info {
    margin-bottom: var(--spacing-lg);
    text-align: center;
}

.game-selector-card {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-xl);
    padding: var(--spacing-xl);
    backdrop-filter: blur(20px);
    box-shadow: var(--shadow-md);
}

.game-selector-content {
    display: flex;
    gap: var(--spacing-xl);
    align-items: center;
}

.game-selector-image {
    width: 120px;
    height: 120px;
    border-radius: var(--radius-lg);
    overflow: hidden;
    background: var(--bg-secondary);
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border-primary);
}

.game-image-placeholder {
    font-size: 4rem;
}

.game-selector-details {
    flex: 1;
}

.game-select-large {
    width: 100%;
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    padding: var(--spacing-md);
    color: var(--text-primary);
    font-size: 1.1rem;
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
}

.game-description {
    margin-top: var(--spacing-md);
    color: var(--text-secondary);
    font-size: 0.95rem;
}

/* Quick Actions */
.quick-actions {
    margin-bottom: 3rem;
}

.action-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.5rem;
    margin-top: 2rem;
}

.action-card {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-xl);
    padding: var(--spacing-xl);
    text-align: center;
    cursor: pointer;
    transition: all var(--transition-base);
    backdrop-filter: blur(20px);
    position: relative;
    overflow: hidden;
}

.action-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
    transition: left var(--transition-slow);
}

.action-card:hover::before {
    left: 100%;
}

.action-card:hover {
    background: var(--bg-card-hover);
    border-color: var(--border-accent);
    transform: translateY(-8px) scale(1.02);
    box-shadow: var(--shadow-xl), var(--shadow-glow);
}

.action-card.primary {
    background: var(--primary-gradient);
    border-color: var(--primary-light);
}

.action-card.primary:hover {
    background: linear-gradient(135deg, var(--primary-light) 0%, var(--primary-color) 100%);
    box-shadow: var(--shadow-xl), 0 0 30px rgba(74, 144, 226, 0.5);
}

.action-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
    filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.3));
}

.action-card h3 {
    font-size: 1.5rem;
    font-weight: 600;
    margin-bottom: var(--spacing-sm);
    color: var(--text-primary);
    text-shadow: var(--shadow-sm);
}

.action-card p {
    opacity: 0.85;
    line-height: 1.6;
    color: var(--text-secondary);
    font-size: 0.95rem;
}

.action-card {
    position: relative;
}

.action-card .status-badge {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 12px;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.status-badge.running {
    background: rgba(76, 175, 80, 0.2);
    color: var(--accent-success);
    border: 1px solid rgba(76, 175, 80, 0.3);
    box-shadow: 0 2px 8px rgba(76, 175, 80, 0.3);
}

.status-badge.stopped {
    background: rgba(117, 117, 117, 0.2);
    color: var(--text-secondary);
    border: 1px solid rgba(117, 117, 117, 0.3);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

/* Status Section */
.status-section {
    margin-bottom: 3rem;
}

.status-card {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-xl);
    padding: var(--spacing-xl);
    backdrop-filter: blur(20px);
    box-shadow: var(--shadow-md);
}

.status-card h3 {
    font-size: 1.5rem;
    margin-bottom: 1.5rem;
    font-weight: 500;
}

.status-items {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.status-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.status-item:last-child {
    border-bottom: none;
}

.status-label {
    font-weight: 500;
}

.status-value {
    padding: 0.25rem 0.75rem;
    border-radius: 15px;
    font-size: 0.9rem;
    font-weight: 500;
}

.status-value.detected,
.status-value.running {
    background: rgba(76, 175, 80, 0.3);
    color: #4CAF50;
    border: 1px solid rgba(76, 175, 80, 0.5);
}

.status-value.not-detected,
.status-value.stopped {
    background: rgba(244, 67, 54, 0.3);
    color: #f44336;
    border: 1px solid rgba(244, 67, 54, 0.5);
}

.status-value.error {
    background: rgba(244, 67, 54, 0.3);
    color: #f44336;
    border: 1px solid rgba(244, 67, 54, 0.5);
}

/* Directory Settings */
.directory-settings {
    margin-bottom: 3rem;
}

.section-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
}

.section-header-row h3 {
    margin: 0;
}

.directory-items {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.directory-item {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.directory-label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.directory-label {
    font-weight: 500;
    color: var(--text-primary);
}

.directory-select-btn {
    background: var(--primary-gradient);
    border: 1px solid var(--color-primary);
    border-radius: var(--radius-md);
    padding: 0.5rem 1rem;
    color: white;
    font-weight: 500;
    cursor: pointer;
    transition: all var(--transition-base);
    font-size: 0.9rem;
}

.directory-select-btn:hover {
    background: var(--color-primary-dark);
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
}

.directory-path {
    background: var(--bg-input);
    border: 1px solid var(--border-secondary);
    border-radius: var(--radius-md);
    padding: 0.75rem 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.5rem;
}

.directory-path-text {
    flex: 1;
    color: var(--text-secondary);
    font-size: 0.9rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.directory-path-text:not(:empty) {
    color: var(--text-primary);
}

.directory-clear-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    font-size: 1.5rem;
    line-height: 1;
    cursor: pointer;
    padding: 0;
    width: 1.5rem;
    height: 1.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: all var(--transition-base);
    opacity: 0.6;
}

.directory-clear-btn:hover {
    background: rgba(244, 67, 54, 0.2);
    color: var(--accent-error);
    opacity: 1;
    transform: scale(1.1);
}

.btn-icon {
    background: transparent;
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    padding: 0.5rem;
    font-size: 1.2rem;
    cursor: pointer;
    transition: all var(--transition-base);
    color: var(--text-secondary);
    width: 2.5rem;
    height: 2.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
}

.btn-icon:hover {
    background: var(--bg-card-hover);
    border-color: var(--color-primary);
    color: var(--color-primary-light);
    transform: translateY(-2px);
}

/* Footer */
.app-footer {
    background: var(--bg-card);
    border-top: 1px solid var(--border-primary);
    padding: var(--spacing-lg) var(--spacing-xl);
    margin-top: auto;
    backdrop-filter: blur(20px);
}

.footer-content {
    max-width: 1200px;
    margin: 0 auto;
    text-align: center;
}

.footer-content p {
    opacity: 0.8;
    margin-bottom: 1rem;
}

.footer-links {
    display: flex;
    justify-content: center;
    gap: 2rem;
}

.footer-links a {
    color: #ffffff;
    text-decoration: none;
    opacity: 0.8;
    transition: opacity 0.3s ease;
}

.footer-links a:hover {
    opacity: 1;
    text-decoration: underline;
}

/* Loading Overlay */
.loading-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: none;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    z-index: 1000;
}

.loading-overlay.show {
    display: flex;
}

.loading-spinner {
    width: 50px;
    height: 50px;
    border: 3px solid rgba(255, 255, 255, 0.3);
    border-top: 3px solid #ffffff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 1rem;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

/* LAN Multiplayer Modal */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    animation: fadeIn 0.2s ease-out;
}

.modal-overlay.hidden {
    display: none;
}

.modal-box {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xl), 0 0 40px rgba(74, 144, 226, 0.2);
    max-width: 500px;
    width: 90%;
    overflow: hidden;
    animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(30px) scale(0.95);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--spacing-lg) var(--spacing-xl);
    border-bottom: 1px solid var(--border-primary);
    background: linear-gradient(135deg, rgba(74, 144, 226, 0.1), transparent);
}

.modal-header h2 {
    margin: 0;
    font-size: 1.5rem;
    color: var(--text-primary);
}

.modal-close {
    background: transparent;
    border: none;
    font-size: 1.8rem;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 0;
    line-height: 1;
    transition: var(--transition-fast);
}

.modal-close:hover {
    color: var(--accent-error);
    transform: scale(1.1);
}

.modal-body {
    padding: var(--spacing-xl);
}

.modal-body > p {
    color: var(--text-secondary);
    margin-bottom: var(--spacing-lg);
    text-align: center;
}

.lan-choice-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-lg);
}

.lan-choice-card {
    background: var(--bg-secondary);
    border: 2px solid var(--border-primary);
    border-radius: var(--radius-lg);
    padding: var(--spacing-xl);
    text-align: center;
    cursor: pointer;
    transition: var(--transition-normal);
}

.lan-choice-card:hover {
    border-color: var(--accent-primary);
    background: linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(123, 104, 238, 0.1));
    transform: translateY(-4px);
    box-shadow: var(--shadow-lg), 0 0 20px rgba(74, 144, 226, 0.2);
}

.lan-choice-card .choice-icon {
    font-size: 3rem;
    margin-bottom: var(--spacing-md);
}

.lan-choice-card h3 {
    color: var(--text-primary);
    margin: 0 0 var(--spacing-sm) 0;
    font-size: 1.2rem;
}

.lan-choice-card p {
    color: var(--text-secondary);
    margin: 0;
    font-size: 0.85rem;
}

/* Responsive Design */
@media (max-width: 768px) {
    .header-content {
        flex-direction: column;
        gap: 1rem;
        text-align: center;
    }
    
    .app-title {
        font-size: 1.5rem;
    }
    
    .main-content {
        padding: 1rem;
    }
    
    .action-grid {
        grid-template-columns: 1fr;
    }
    
    .welcome-section h2 {
        font-size: 2rem;
    }
    
    .footer-links {
        flex-direction: column;
        gap: 1rem;
    }

    .game-selector-content {
        flex-direction: column;
    }

    .lan-choice-grid {
        grid-template-columns: 1fr;
    }
}

/* Animations */
@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.action-card,
.status-card,
.directory-settings .status-card {
    animation: fadeIn 0.6s ease-out;
}

.action-card:nth-child(1) { animation-delay: 0.1s; }
.action-card:nth-child(2) { animation-delay: 0.2s; }
.action-card:nth-child(3) { animation-delay: 0.3s; }
.action-card:nth-child(4) { animation-delay: 0.4s; }
```

---

## 4. JavaScript Files

### Note on JavaScript Extraction

The JavaScript files (`launcher.js`, `game-manager.js`, `toast.js`) are embedded within the transcript files and may require additional targeted searches to extract complete implementations. The files are referenced in the HTML and should contain:

**renderer/scripts/launcher.js**:
- `LauncherApp` class initialization
- IPC handlers for game launching, directory selection
- Version checking functionality
- Window navigation and modal management
- Event handlers for UI interactions

**renderer/scripts/game-manager.js**:
- `GameManager` class for game selection
- Game detection (Steam, Epic, GOG, local)
- Game profile loading
- Game image and description handling
- Active game management

**renderer/scripts/toast.js**:
- Toast notification system
- Toast manager class
- Success, error, warning, info toast types
- Toast positioning and animation

### Toast CSS - renderer/styles/toast.css

Toast notification styles (referenced but may need extraction from transcripts):

```css
/* Toast Notification Styles */
/* Note: Complete toast.css may need additional extraction from transcripts */

.toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: var(--z-popover);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
}

.toast {
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    padding: var(--spacing-md) var(--spacing-lg);
    box-shadow: var(--shadow-lg);
    backdrop-filter: blur(10px);
    min-width: 300px;
    max-width: 400px;
    animation: slideInRight 0.3s ease-out;
}

@keyframes slideInRight {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}

.toast.success {
    border-left: 4px solid var(--accent-success);
}

.toast.error {
    border-left: 4px solid var(--accent-error);
}

.toast.warning {
    border-left: 4px solid var(--accent-warning);
}

.toast.info {
    border-left: 4px solid var(--accent-info);
}
```

---

## 5. Dependencies

### Required npm packages:
- None specific to launcher UI (uses Electron's built-in capabilities)

### CSS Dependencies:
- `theme.css` - Must be loaded before `launcher.css`

### JavaScript Dependencies:
- Electron IPC (`ipcRenderer`)
- Window management APIs
- File system access (via IPC)

---

## 6. Integration Points

### With Main Process (`main/main.js`):
- IPC handlers for game detection
- IPC handlers for directory selection
- IPC handlers for game launching
- IPC handlers for version checking
- Window creation and management

### With Other Components:
- **Mod Manager**: Opens via button click (`mod-manager-btn`)
- **Editor**: Opens via button click (`editor-btn`)
- **Multiplayer**: Opens LAN modal (`lan-multiplayer-btn`)
- **Game Manager**: Provides game selection dropdown

---

## 7. Implementation Notes

1. **Theme System**: The launcher uses the YoJa unified theme (`theme.css`) which provides CSS variables for colors, spacing, and other design tokens.

2. **Game Selection**: The launcher supports two layouts:
   - Header dropdown selector (compact)
   - Main content game selector card (detailed with image)

3. **Status Display**: Real-time status for game detection, Steam detection, and LAN readiness.

4. **Directory Management**: Allows users to set game and Steam directories with auto-detection support.

5. **Version Checking**: Built-in version checking with visual indicators for update availability.

6. **Responsive Design**: Mobile-friendly layout with breakpoints at 768px.

7. **Accessibility**: Keyboard navigation support, proper ARIA labels, and focus management.

---

## 8. Keyboard Shortcuts

Referenced in HTML but implementation in `keyboard-shortcuts.js` (needs extraction):
- General navigation shortcuts
- Quick action shortcuts
- Modal close (Escape key)

---

## Next Steps

1. Extract complete JavaScript implementations from transcripts
2. Extract complete `toast.css` if available
3. Verify all IPC channel names match main process handlers
4. Test integration with game manager and other components
5. Add keyboard shortcuts implementation
6. Verify responsive design on various screen sizes
