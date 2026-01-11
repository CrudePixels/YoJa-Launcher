const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const WINDOW_STATE_FILE = 'window-state.json';

/**
 * Get the path to the window state file
 * @returns {string} Path to window state file
 */
function getWindowStatePath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, WINDOW_STATE_FILE);
}

/**
 * Load saved window state for a specific window
 * @param {string} windowName - Name of the window (e.g., 'launcher', 'editor')
 * @returns {Object|null} Window state object with width, height, x, y, isMaximized, or null if not found
 */
function loadWindowState(windowName) {
  try {
    const statePath = getWindowStatePath();
    
    if (!fs.existsSync(statePath)) {
      return null;
    }
    
    const content = fs.readFileSync(statePath, 'utf8');
    const states = JSON.parse(content);
    
    return states[windowName] || null;
  } catch (error) {
    console.error(`Error loading window state for ${windowName}:`, error);
    return null;
  }
}

/**
 * Save window state for a specific window
 * @param {string} windowName - Name of the window
 * @param {Object} bounds - Window bounds from getBounds() { width, height, x, y }
 * @param {boolean} isMaximized - Whether the window is maximized
 */
function saveWindowState(windowName, bounds, isMaximized) {
  try {
    const statePath = getWindowStatePath();
    let states = {};
    
    // Load existing states
    if (fs.existsSync(statePath)) {
      try {
        const content = fs.readFileSync(statePath, 'utf8');
        states = JSON.parse(content);
      } catch (e) {
        console.warn('Error loading existing window states, starting fresh:', e);
        states = {};
      }
    }
    
    // Update state for this window
    states[windowName] = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized: isMaximized || false
    };
    
    // Save updated states
    fs.writeFileSync(statePath, JSON.stringify(states, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error saving window state for ${windowName}:`, error);
  }
}

module.exports = {
  loadWindowState,
  saveWindowState
};
