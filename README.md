# YoJa Game Launcher

A universal modding and multiplayer enhancement tool with support for multiple games.

## Features

- 🎮 Game launcher with multi-game support
- 🔧 Mod management system
- 📝 Built-in code editor (Monaco Editor)
- 🌐 LAN multiplayer support
- 👥 Team management
- 🎨 Customizable theme system

## Installation

### Development

1. Clone the repository:
```bash
git clone https://github.com/CrudePixels/YoJa-Launcher.git
cd YoJa-Launcher
```

2. Install dependencies:
```bash
npm install
```

3. Run in development mode:
```bash
npm run dev
```

### Build

Build for Windows:
```bash
npm run build-win
```

Build portable version:
```bash
npm run build-portable
```

## Technology Stack

- **Electron** - Cross-platform desktop framework
- **Monaco Editor** - Code editor component
- **WebSocket** - Real-time communication

## Project Structure

```
YoJa-Launcher/
├── main/           # Electron main process
├── renderer/       # UI renderer process
│   ├── pages/      # HTML pages
│   ├── scripts/    # JavaScript modules
│   └── styles/     # CSS stylesheets
├── config/         # Configuration files
├── utils/          # Utility functions
├── assets/         # Static assets
└── data/           # User data (mods, games, etc.)
```

## License

MIT License

## Author

CrudePixels
