const fs = require('fs');
const path = require('path');

/**
 * Get the games index file path
 * @returns {string} Path to games index file
 */
function getGamesIndexPath() {
  return path.join(__dirname, '../config/games/index.json');
}

/**
 * Get list of all games
 * @returns {Object} Object with success status and games array
 */
function getGamesList() {
  try {
    const indexPath = getGamesIndexPath();
    
    if (!fs.existsSync(indexPath)) {
      return { success: false, error: 'Games index not found', games: [] };
    }
    
    const content = fs.readFileSync(indexPath, 'utf8');
    const index = JSON.parse(content);
    
    // Filter only enabled games
    const enabledGames = index.games.filter(game => game.enabled);
    
    return { success: true, games: enabledGames };
  } catch (error) {
    console.error('Error loading games list:', error);
    return { success: false, error: error.message, games: [] };
  }
}

/**
 * Get game profile by ID
 * @param {string} gameId - Game ID
 * @returns {Object} Object with success status and game profile data
 */
function getGameProfile(gameId) {
  try {
    const indexPath = getGamesIndexPath();
    
    if (!fs.existsSync(indexPath)) {
      return { success: false, error: 'Games index not found' };
    }
    
    const content = fs.readFileSync(indexPath, 'utf8');
    const index = JSON.parse(content);
    
    // Find the game in the index
    const gameEntry = index.games.find(game => game.id === gameId);
    
    if (!gameEntry) {
      return { success: false, error: `Game ${gameId} not found` };
    }
    
    // Determine the profile path
    let profilePath;
    if (path.isAbsolute(gameEntry.profilePath)) {
      profilePath = gameEntry.profilePath;
    } else {
      // Relative to project root
      profilePath = path.join(__dirname, '..', gameEntry.profilePath);
    }
    
    // For user games, profilePath might be relative to data directory
    if (!fs.existsSync(profilePath) && gameEntry.source === 'user') {
      profilePath = path.join(__dirname, '..', 'data', 'games', gameId, 'game-profile.json');
    }
    
    if (!fs.existsSync(profilePath)) {
      return { success: false, error: `Game profile not found: ${profilePath}` };
    }
    
    const profileContent = fs.readFileSync(profilePath, 'utf8');
    const profile = JSON.parse(profileContent);
    
    return { success: true, profile: profile };
  } catch (error) {
    console.error(`Error loading game profile for ${gameId}:`, error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  getGamesList,
  getGameProfile
};
