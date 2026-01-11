// Game Manager - Handles game selection and profile management
const { ipcRenderer } = require('electron');

class GameManager {
    constructor() {
        this.games = [];
        this.currentGame = null;
        this.gameProfile = null;
        this.gameSettings = {};
        this.init();
    }

    async init() {
        await this.loadGames();
        if (this.games.length > 0) {
            this.setActiveGame(this.games[0].id);
        }
    }

    async loadGames() {
        try {
            if (typeof require === 'undefined' || !require('electron')) {
                console.warn('Electron IPC not available');
                return;
            }

            const result = await ipcRenderer.invoke('get-games-list');
            
            if (result.success) {
                this.games = result.games;
                await this.updateGameSelects();
            } else {
                console.error('Failed to load games:', result.error);
                if (window.toastManager) {
                    window.toastManager.error(`Failed to load games: ${result.error}`);
                }
            }
        } catch (error) {
            console.error('Error loading games:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error loading games: ${error.message}`);
            }
        }
    }

    async setActiveGame(gameId) {
        try {
            if (typeof require === 'undefined' || !require('electron')) {
                console.warn('Electron IPC not available');
                return;
            }

            const result = await ipcRenderer.invoke('load-game-profile', gameId);
            
            if (result.success) {
                this.currentGame = gameId;
                this.gameProfile = result.profile;
                
                // Load game-specific settings
                await this.loadGameSettings(gameId);
                
                this.updateGameDisplay();
                
                // Dispatch event for other components
                window.dispatchEvent(new CustomEvent('game-changed', { 
                    detail: { gameId, profile: result.profile } 
                }));
            } else {
                console.error('Failed to load game profile:', result.error);
                if (window.toastManager) {
                    window.toastManager.error(`Failed to load game profile: ${result.error}`);
                }
            }
        } catch (error) {
            console.error('Error setting active game:', error);
            if (window.toastManager) {
                window.toastManager.error(`Error setting active game: ${error.message}`);
            }
        }
    }

    async updateGameSelects() {
        const gameSelect = document.getElementById('game-select');
        const gameSelectLarge = document.getElementById('game-select-large');
        
        // Load game profiles to get display names
        const gameOptions = [];
        for (const game of this.games) {
            try {
                const result = await ipcRenderer.invoke('load-game-profile', game.id);
                if (result.success) {
                    gameOptions.push({
                        id: game.id,
                        displayName: result.profile.displayName || game.id
                    });
                } else {
                    gameOptions.push({
                        id: game.id,
                        displayName: game.id
                    });
                }
            } catch (error) {
                console.error(`Error loading profile for ${game.id}:`, error);
                gameOptions.push({
                    id: game.id,
                    displayName: game.id
                });
            }
        }
        
        if (gameSelect) {
            // Remove existing change listener if any
            const newSelect = gameSelect.cloneNode(true);
            gameSelect.parentNode.replaceChild(newSelect, gameSelect);
            const finalSelect = document.getElementById('game-select');
            
            finalSelect.innerHTML = '';
            gameOptions.forEach(game => {
                const option = document.createElement('option');
                option.value = game.id;
                option.textContent = game.displayName;
                finalSelect.appendChild(option);
            });
            if (this.currentGame) {
                finalSelect.value = this.currentGame;
            }
            
            // Add event listener
            finalSelect.addEventListener('change', (e) => {
                this.setActiveGame(e.target.value);
            });
        }
        
        if (gameSelectLarge) {
            // Remove existing change listener if any
            const newSelectLarge = gameSelectLarge.cloneNode(true);
            gameSelectLarge.parentNode.replaceChild(newSelectLarge, gameSelectLarge);
            const finalSelectLarge = document.getElementById('game-select-large');
            
            finalSelectLarge.innerHTML = '';
            gameOptions.forEach(game => {
                const option = document.createElement('option');
                option.value = game.id;
                option.textContent = game.displayName;
                finalSelectLarge.appendChild(option);
            });
            if (this.currentGame) {
                finalSelectLarge.value = this.currentGame;
            }
            
            // Add event listener
            finalSelectLarge.addEventListener('change', (e) => {
                this.setActiveGame(e.target.value);
            });
        }
    }

    updateGameDisplay() {
        if (!this.gameProfile) return;

        // Update description
        const descriptionEl = document.getElementById('game-description');
        if (descriptionEl) {
            descriptionEl.textContent = this.gameProfile.description || 'Select a game to view details';
        }

        // Update game image/icon
        this.updateGameImage();

        // Update play button
        const playTitleEl = document.getElementById('play-game-title');
        if (playTitleEl && this.gameProfile.displayName) {
            playTitleEl.textContent = `Play ${this.gameProfile.displayName}`;
        }

        const playDescriptionEl = document.getElementById('play-game-description');
        if (playDescriptionEl && this.gameProfile.description) {
            playDescriptionEl.textContent = `Launch ${this.gameProfile.displayName} with custom mods and settings`;
        }
    }

    updateGameImage() {
        const imageContainer = document.getElementById('game-image-container');
        const placeholder = document.getElementById('game-image-placeholder');
        const image = document.getElementById('game-image');
        
        if (!imageContainer || !placeholder) return;

        const metadata = this.gameProfile?.metadata;
        
        // Try to load image from URL or local path
        if (metadata?.imageUrl) {
            if (image) {
                image.src = metadata.imageUrl;
                image.style.display = 'block';
                placeholder.style.display = 'none';
                image.onerror = () => {
                    // Fallback to icon if image fails to load
                    image.style.display = 'none';
                    placeholder.style.display = 'block';
                    if (metadata.icon) {
                        placeholder.textContent = metadata.icon;
                    }
                };
            }
        } else if (metadata?.icon) {
            // Use emoji/icon as placeholder
            placeholder.textContent = metadata.icon;
            placeholder.style.display = 'block';
            if (image) {
                image.style.display = 'none';
            }
        } else {
            // Default icon
            placeholder.textContent = '🎮';
            placeholder.style.display = 'block';
            if (image) {
                image.style.display = 'none';
            }
        }
    }

    async loadGameSettings(gameId) {
        try {
            // Load game-specific settings from user data
            // This could be extended to load from a settings file
            // For now, we'll use the profile settings as defaults
            if (this.gameProfile?.settings) {
                this.gameSettings[gameId] = { ...this.gameProfile.settings };
            }
        } catch (error) {
            console.error(`Error loading settings for game ${gameId}:`, error);
        }
    }

    getGameSettings(gameId = null) {
        const targetGameId = gameId || this.currentGame;
        if (!targetGameId) return {};
        return this.gameSettings[targetGameId] || {};
    }

    async saveGameSettings(gameId, settings) {
        try {
            if (!this.gameSettings[gameId]) {
                this.gameSettings[gameId] = {};
            }
            this.gameSettings[gameId] = { ...this.gameSettings[gameId], ...settings };
            
            // In the future, this could save to a file via IPC
            // For now, we'll just store in memory
            return true;
        } catch (error) {
            console.error(`Error saving settings for game ${gameId}:`, error);
            return false;
        }
    }

    getCurrentGame() {
        return this.currentGame;
    }

    getCurrentGameProfile() {
        return this.gameProfile;
    }
}

// Initialize global game manager
if (typeof window !== 'undefined') {
    window.gameManager = new GameManager();
    window.GameManager = GameManager;
}
