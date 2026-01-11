# TODO: Multiplayer System

**Primary AI Responsibility**: Multiplayer System

This document contains all multiplayer-related code extracted from cursor_server.md.

---

## File Structure

```
ElectronApp/
├── renderer/
│   ├── pages/
│   │   ├── lanserver.html          # Server host UI
│   │   ├── multiplayer.html        # Client/multiplayer browser (was lanclient.html)
│   │   └── multiplayer-hub.html    # Multiplayer hub window (Host/Join/Friends)
│   ├── scripts/
│   │   ├── lanserver.js            # Server UI logic
│   │   └── lanclient.js            # Client UI logic
│   └── styles/
│       ├── lan.css                 # LAN/Multiplayer styles
│       └── multiplayer-hub.css     # Hub styles
├── main/
│   └── lan-networking.js           # Core networking module (LANServer, LANClient, RelayServer, RelayClient, STUNClient)
└── Components/                      # C# .NET components
    ├── LANServer/                  # C# LAN/MP server
    ├── LANClient/                  # C# LAN/MP client  
    └── MultiplayerServer/          # C# Relay server
```

---

## Dependencies

### NPM Packages
- Node.js built-in modules: `dgram`, `net`, `https`, `http`, `events`, `os`
- Electron IPC for main/renderer communication

### C# Components
- Components/LANServer/ - C# server implementation
- Components/LANClient/ - C# client implementation
- Components/MultiplayerServer/ - C# relay server implementation

---

## Core Networking Module

### `main/lan-networking.js`

This is the core networking module that provides:
- STUNClient for NAT traversal and public IP discovery
- RelayServer and RelayClient for room code system
- LANServer for hosting game servers
- LANClient for connecting to servers

**Note**: Full implementation code should be extracted from cursor_server.md around lines 850-2700, 110646-115270. The module exports:
- `LANServer` class
- `LANClient` class
- `RelayServer` class
- `RelayClient` class
- `STUNClient` class
- `getPublicIP()` helper function
- `generateRoomCode()` helper function
- Constants: `DISCOVERY_PORT`, `SERVER_PORT`, `RELAY_PORT`, `PROTOCOL_VERSION`, `CONNECTION_MODE`

**Key Features**:
- LAN mode (local network discovery)
- Direct IP mode (requires port forwarding)
- Room Code mode (relay server, no port forwarding)
- STUN for public IP discovery
- UDP broadcast for server discovery
- TCP connections for game data
- Player management (kick, ban, whitelist)
- Chat system
- Ready check system
- Voting system
- AFK detection
- Spectator mode
- Ping measurement
- Match history

---

## HTML Pages

### `renderer/pages/lanserver.html`

Server host UI page. Contains:
- Server configuration panel
- Server running panel with player list and logs
- Internet sharing section (public IP, relay/room code)
- Admin controls
- Player management (kick, ban)
- Whitelist management

**Note**: Full HTML should be extracted from cursor_server.md starting around line 16-213, 26996-27354, etc.

---

### `renderer/pages/multiplayer.html` (was `lanclient.html`)

Client/multiplayer browser UI page. Contains:
- Connection panel with player name and settings
- Recent servers list
- Favorites list
- Friends list
- Server discovery section
- Connection mode tabs (LAN, Direct IP, Room Code)
- Connected panel with players list and chat
- Server info modal

**Note**: Full HTML should be extracted from cursor_server.md starting around line 216-431, 26442-26693, 37009-37291, etc.

---

### `renderer/pages/multiplayer-hub.html`

Multiplayer hub window with buttons for Host, Join, and Friends.

**Note**: Extract from cursor_server.md around line 37444-38035.

---

## JavaScript Files

### `renderer/scripts/lanserver.js`

Server UI script containing `LANServerUI` class.

**Key Methods**:
- `init()` - Initialize UI
- `startServer()` - Start the game server
- `stopServer()` - Stop the server
- `handleServerEvent()` - Handle server events from main process
- `updatePlayersList()` - Update player list display
- `sendBroadcast()` - Send broadcast message
- `refreshPublicIP()` - Get public IP address
- `toggleRelay()` - Start/stop relay server
- `applyPreset()` - Apply server preset configuration
- Player management (kick, ban, whitelist)
- Log management (export, clear)

**Note**: Full implementation should be extracted from cursor_server.md starting around line 27356-28256, 28258-31437, etc.

---

### `renderer/scripts/lanclient.js`

Client UI script containing `LANClientUI` class.

**Key Methods**:
- `init()` - Initialize UI
- `discoverServers()` - Discover LAN servers
- `connectToServer()` - Connect to a server
- `disconnect()` - Disconnect from server
- `sendChat()` - Send chat message
- `handleServerEvent()` - Handle server events
- `updatePlayersList()` - Update player list
- `addToFavorites()` - Add server to favorites
- `addFriend()` - Add player to friends list
- Connection modes (LAN, Direct IP, Room Code)
- Friends management
- Recent servers management

**Note**: Full implementation should be extracted from cursor_server.md starting around line 31453-33222, 33208-34997, etc.

---

## Integration Points

### IPC Handlers (main/main.js)

The multiplayer system requires these IPC handlers:

**Server Handlers**:
- `lan-server-start` - Start LAN server
- `lan-server-stop` - Stop LAN server
- `lan-server-get-stats` - Get server statistics
- `lan-server-kick` - Kick a player
- `lan-server-ban` - Ban an IP address
- `lan-server-broadcast` - Send broadcast message
- `lan-server-start-ready-check` - Start ready check
- `relay-server-start` - Start relay server
- `relay-server-stop` - Stop relay server
- `generate-room-code` - Generate room code

**Client Handlers**:
- `lan-client-connect` - Connect to server
- `lan-client-disconnect` - Disconnect from server
- `lan-client-send-chat` - Send chat message
- `lan-client-discover` - Discover servers
- `get-public-ip` - Get public IP address
- `get-network-info` - Get network interface information

**Events** (ipcRenderer.on):
- `lan-server-event` - Server events (clientConnected, clientDisconnected, chat, etc.)
- `lan-server-log` - Server log entries
- `lan-client-event` - Client events (connected, disconnected, chat, playersList, etc.)

### Window Management (main/windows.js)

Multiplayer windows should be configured:
- `lanserver` - Server host window
- `multiplayer` - Client/multiplayer browser window (was `lanclient`)
- `multiplayer-hub` - Multiplayer hub window

---

## C# Components

**Note**: C# component code is not present in cursor_server.md. These components should be documented separately or extracted from other sources:

- `Components/LANServer/` - C# server implementation
- `Components/LANClient/` - C# client implementation  
- `Components/MultiplayerServer/` - C# relay server implementation

These components handle:
- Low-level network communication
- Game-specific protocol implementation
- Performance-critical networking operations

---

## Implementation Notes

1. **Connection Modes**:
   - **LAN**: Uses UDP broadcast on port 47777 for discovery, TCP on 47778 for connections
   - **Direct IP**: Requires port forwarding on port 47778
   - **Room Code**: Uses relay server on port 47779 (peer-hosted), no port forwarding needed

2. **NAT Traversal**:
   - STUN is used for public IP discovery only
   - Full NAT punchthrough (ICE/TURN) is not implemented
   - Direct IP mode requires manual port forwarding
   - Room Code mode works without port forwarding (relay handles it)

3. **Protocol**:
   - JSON-based message protocol over TCP
   - Newline-delimited JSON messages
   - UDP for server discovery only

4. **Room Code System**:
   - 6-character alphanumeric codes
   - Generated client-side or server-side
   - Relay server is peer-hosted (host runs it)
   - Clients need relay server address + room code

5. **Features**:
   - Player management (kick, ban, whitelist, roles)
   - Chat system with commands
   - Ready check system
   - Voting system (map/gamemode)
   - AFK detection
   - Spectator mode
   - Ping measurement
   - Friends system
   - Match history
   - Server rules
   - Invite codes

---

## Complete Code Blocks

Due to the large size of cursor_server.md (166,320 lines), full code blocks are referenced by line numbers. Extract:

1. **main/lan-networking.js**: Lines ~850-2700, ~110646-115270 (most complete version)
2. **renderer/pages/lanserver.html**: Lines ~16-213, ~26996-27354, ~27117-27354
3. **renderer/pages/multiplayer.html**: Lines ~216-431, ~26442-26693, ~37009-37291
4. **renderer/scripts/lanserver.js**: Lines ~27356-28256, ~28258-31437
5. **renderer/scripts/lanclient.js**: Lines ~31453-33222, ~33208-34997

The file contains many iterations and duplicates - use the most complete/recent versions.

---

## References

- Source transcript: `cursor_server.md` (166,320 lines)
- Plan reference: `yoja_launcher_restoration_plan_df7a6e24.plan.md`
- Related: TODO/02_UI_LAUNCHER.md (multiplayer hub integration)
