// LAN Networking Module
// Core networking classes for LAN, Direct IP, and Relay connections

const dgram = require('dgram');
const net = require('net');
const http = require('http');
const https = require('https');
const { EventEmitter } = require('events');
const os = require('os');

// Constants
const DISCOVERY_PORT = 47777;
const SERVER_PORT = 47778;
const RELAY_PORT = 47779;
const PROTOCOL_VERSION = '1.0.0';

const CONNECTION_MODE = {
  LAN: 'lan',
  DIRECT_IP: 'direct_ip',
  ROOM_CODE: 'room_code'
};

// Helper function to generate room code
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Helper function to get public IP using STUN
function getPublicIP() {
  return new Promise((resolve, reject) => {
    const stunServers = [
      { host: 'stun.l.google.com', port: 19302 },
      { host: 'stun1.l.google.com', port: 19302 },
      { host: 'stun.stunprotocol.org', port: 3478 }
    ];

    let attempts = 0;
    const maxAttempts = stunServers.length;

    function tryServer() {
      if (attempts >= maxAttempts) {
        // Fallback to HTTPS service
        https.get('https://api.ipify.org?format=json', (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              resolve(result.ip);
            } catch (error) {
              reject(new Error('Failed to get public IP'));
            }
          });
        }).on('error', reject);
        return;
      }

      const server = stunServers[attempts];
      attempts++;

      const socket = dgram.createSocket('udp4');
      const message = Buffer.from([
        0x00, 0x01, // Message Type: Binding Request
        0x00, 0x00, // Message Length
        0x21, 0x12, 0xA4, 0x42, // Magic Cookie
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 // Transaction ID
      ]);

      socket.send(message, server.port, server.host, (error) => {
        if (error) {
          socket.close();
          tryServer();
          return;
        }
      });

      socket.on('message', (response) => {
        try {
          // Parse STUN response (simplified)
          if (response.length >= 20) {
            const type = response.readUInt16BE(0);
            if (type === 0x0101) { // Binding Response
              let offset = 20;
              while (offset < response.length - 4) {
                const attrType = response.readUInt16BE(offset);
                const attrLength = response.readUInt16BE(offset + 2);
                if (attrType === 0x0001) { // Mapped-Address
                  const port = response.readUInt16BE(offset + 6);
                  const ip = `${response[offset + 8]}.${response[offset + 9]}.${response[offset + 10]}.${response[offset + 11]}`;
                  socket.close();
                  resolve(ip);
                  return;
                } else if (attrType === 0x0020) { // XOR-Mapped-Address
                  const port = response.readUInt16BE(offset + 6) ^ 0x2112;
                  const ipBytes = [
                    response[offset + 8] ^ 0x21,
                    response[offset + 9] ^ 0x12,
                    response[offset + 10] ^ 0xA4,
                    response[offset + 11] ^ 0x42
                  ];
                  const ip = `${ipBytes[0]}.${ipBytes[1]}.${ipBytes[2]}.${ipBytes[3]}`;
                  socket.close();
                  resolve(ip);
                  return;
                }
                offset += 4 + attrLength + (attrLength % 4 ? 4 - (attrLength % 4) : 0);
              }
            }
          }
          socket.close();
          tryServer();
        } catch (error) {
          socket.close();
          tryServer();
        }
      });

      socket.on('error', () => {
        socket.close();
        tryServer();
      });

      setTimeout(() => {
        socket.close();
        tryServer();
      }, 2000);
    }

    tryServer();
  });
}

// STUN Client class
class STUNClient extends EventEmitter {
  constructor() {
    super();
  }

  async getPublicIP() {
    return await getPublicIP();
  }
}

// LAN Server class
class LANServer extends EventEmitter {
  constructor(options = {}) {
    super();
    this.port = options.port || SERVER_PORT;
    this.discoveryPort = options.discoveryPort || DISCOVERY_PORT;
    this.serverName = options.serverName || 'LAN Server';
    this.maxPlayers = options.maxPlayers || 8;
    this.password = options.password || null;
    
    this.tcpServer = null;
    this.udpSocket = null;
    this.clients = new Map();
    this.bannedIPs = new Set();
    this.whitelist = options.whitelist || new Set();
    this.isRunning = false;
    this.stats = {
      totalConnections: 0,
      startTime: null,
      bytesReceived: 0,
      bytesSent: 0
    };
    
    this.serverInfo = {
      name: this.serverName,
      version: PROTOCOL_VERSION,
      maxPlayers: this.maxPlayers,
      hasPassword: !!this.password,
      playerCount: 0
    };
  }

  async start() {
    if (this.isRunning) {
      throw new Error('Server is already running');
    }

    return new Promise((resolve, reject) => {
      // Start TCP server
      this.tcpServer = net.createServer((socket) => {
        this.handleClientConnection(socket);
      });

      this.tcpServer.on('error', (error) => {
        this.emit('error', error);
      });

      this.tcpServer.listen(this.port, () => {
        this.isRunning = true;
        this.stats.startTime = Date.now();
        
        // Start UDP discovery
        this.startDiscovery();
        
        this.emit('started', { port: this.port });
        resolve({ port: this.port });
      });

      this.tcpServer.once('error', reject);
    });
  }

  startDiscovery() {
    this.udpSocket = dgram.createSocket('udp4');

    this.udpSocket.on('message', (msg, rinfo) => {
      try {
        const request = JSON.parse(msg.toString());
        if (request.type === 'DISCOVERY_REQUEST') {
          const response = {
            type: 'DISCOVERY_RESPONSE',
            serverInfo: {
              ...this.serverInfo,
              playerCount: this.clients.size
            },
            address: rinfo.address
          };
          const responseBuffer = Buffer.from(JSON.stringify(response));
          this.udpSocket.send(responseBuffer, rinfo.port, rinfo.address);
        }
      } catch (error) {
        // Ignore malformed requests
      }
    });

    this.udpSocket.bind(this.discoveryPort, () => {
      this.udpSocket.setBroadcast(true);
    });

    // Broadcast server info periodically
    this.discoveryInterval = setInterval(() => {
      this.broadcastDiscovery();
    }, 5000);
  }

  broadcastDiscovery() {
    if (!this.udpSocket) return;

    const interfaces = os.networkInterfaces();
    Object.keys(interfaces).forEach((interfaceName) => {
      interfaces[interfaceName].forEach((iface) => {
        if (iface.family === 'IPv4' && !iface.internal) {
          const broadcastAddress = this.getBroadcastAddress(iface.address, iface.netmask);
          const message = {
            type: 'SERVER_ANNOUNCEMENT',
            serverInfo: {
              ...this.serverInfo,
              playerCount: this.clients.size
            }
          };
          const buffer = Buffer.from(JSON.stringify(message));
          this.udpSocket.send(buffer, this.discoveryPort, broadcastAddress);
        }
      });
    });
  }

  getBroadcastAddress(ip, netmask) {
    const ipParts = ip.split('.').map(Number);
    const maskParts = netmask.split('.').map(Number);
    const broadcast = ipParts.map((part, i) => part | (~maskParts[i] & 0xFF));
    return broadcast.join('.');
  }

  handleClientConnection(socket) {
    const clientId = `${socket.remoteAddress}:${socket.remotePort}`;
    
    // Check if banned
    if (this.bannedIPs.has(socket.remoteAddress)) {
      socket.end();
      return;
    }

    // Check whitelist
    if (this.whitelist.size > 0 && !this.whitelist.has(socket.remoteAddress)) {
      socket.end();
      return;
    }

    // Check max players
    if (this.clients.size >= this.maxPlayers) {
      socket.write(JSON.stringify({ type: 'ERROR', message: 'Server is full' }) + '\n');
      socket.end();
      return;
    }

    const client = {
      id: clientId,
      socket: socket,
      address: socket.remoteAddress,
      port: socket.remotePort,
      playerName: null,
      connected: false,
      lastPing: Date.now(),
      bytesReceived: 0,
      bytesSent: 0
    };

    this.clients.set(clientId, client);
    this.stats.totalConnections++;

    socket.on('data', (data) => {
      client.bytesReceived += data.length;
      this.stats.bytesReceived += data.length;
      this.handleClientMessage(client, data);
    });

    socket.on('close', () => {
      this.handleClientDisconnection(clientId);
    });

    socket.on('error', (error) => {
      this.emit('error', error);
      this.handleClientDisconnection(clientId);
    });

    // Send welcome message
    socket.write(JSON.stringify({
      type: 'WELCOME',
      serverInfo: this.serverInfo,
      protocolVersion: PROTOCOL_VERSION
    }) + '\n');
  }

  handleClientMessage(client, data) {
    const messages = data.toString().split('\n').filter(msg => msg.trim());
    
    messages.forEach((messageStr) => {
      try {
        const message = JSON.parse(messageStr);
        this.processMessage(client, message);
      } catch (error) {
        this.emit('log', { level: 'warn', message: `Invalid message from ${client.id}: ${error.message}` });
      }
    });
  }

  processMessage(client, message) {
    switch (message.type) {
      case 'JOIN':
        if (!client.connected) {
          client.playerName = message.playerName || 'Player';
          client.connected = true;
          this.emit('clientConnected', client);
          this.broadcast({ type: 'PLAYER_JOINED', player: { id: client.id, name: client.playerName } }, client.id);
        }
        break;

      case 'CHAT':
        this.broadcast({ type: 'CHAT', player: client.playerName, message: message.message }, client.id);
        this.emit('chat', { player: client.playerName, message: message.message });
        break;

      case 'PING':
        client.lastPing = Date.now();
        this.sendToClient(client, { type: 'PONG', timestamp: message.timestamp });
        break;

      case 'PLAYER_UPDATE':
        this.broadcast({ type: 'PLAYER_UPDATE', playerId: client.id, data: message.data }, client.id);
        break;

      default:
        this.emit('log', { level: 'debug', message: `Unknown message type: ${message.type}` });
    }
  }

  sendToClient(client, message) {
    if (client.socket && !client.socket.destroyed) {
      const data = JSON.stringify(message) + '\n';
      client.socket.write(data);
      client.bytesSent += data.length;
      this.stats.bytesSent += data.length;
    }
  }

  broadcast(message, excludeClientId = null) {
    this.clients.forEach((client, clientId) => {
      if (clientId !== excludeClientId && client.connected) {
        this.sendToClient(client, message);
      }
    });
  }

  handleClientDisconnection(clientId) {
    const client = this.clients.get(clientId);
    if (client) {
      this.clients.delete(clientId);
      if (client.connected) {
        this.broadcast({ type: 'PLAYER_LEFT', playerId: clientId });
        this.emit('clientDisconnected', client);
      }
    }
  }

  kickPlayer(clientId, reason = 'Kicked by server') {
    const client = this.clients.get(clientId);
    if (client) {
      this.sendToClient(client, { type: 'KICK', reason });
      client.socket.end();
      this.handleClientDisconnection(clientId);
      return true;
    }
    return false;
  }

  banIP(ip) {
    this.bannedIPs.add(ip);
    // Disconnect any clients with this IP
    this.clients.forEach((client, clientId) => {
      if (client.address === ip) {
        this.sendToClient(client, { type: 'BAN', reason: 'Banned by server' });
        client.socket.end();
        this.handleClientDisconnection(clientId);
      }
    });
  }

  getStats() {
    return {
      ...this.stats,
      isRunning: this.isRunning,
      playerCount: this.clients.size,
      maxPlayers: this.maxPlayers,
      uptime: this.stats.startTime ? Date.now() - this.stats.startTime : 0
    };
  }

  async stop() {
    if (!this.isRunning) {
      return;
    }

    return new Promise((resolve) => {
      // Disconnect all clients
      this.clients.forEach((client) => {
        this.sendToClient(client, { type: 'SERVER_SHUTDOWN' });
        client.socket.end();
      });
      this.clients.clear();

      // Stop discovery
      if (this.discoveryInterval) {
        clearInterval(this.discoveryInterval);
        this.discoveryInterval = null;
      }

      if (this.udpSocket) {
        this.udpSocket.close();
        this.udpSocket = null;
      }

      // Stop TCP server
      if (this.tcpServer) {
        this.tcpServer.close(() => {
          this.tcpServer = null;
          this.isRunning = false;
          this.emit('stopped');
          resolve();
        });
      } else {
        this.isRunning = false;
        this.emit('stopped');
        resolve();
      }
    });
  }
}

// LAN Client class
class LANClient extends EventEmitter {
  constructor(options = {}) {
    super();
    this.playerName = options.playerName || 'Player';
    this.socket = null;
    this.isConnected = false;
    this.serverInfo = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = options.maxReconnectAttempts || 5;
    this.reconnectDelay = options.reconnectDelay || 3000;
    this.pingInterval = null;
    this.lastPing = null;
  }

  async connect(address, port = SERVER_PORT) {
    if (this.isConnected) {
      throw new Error('Already connected');
    }

    return new Promise((resolve, reject) => {
      this.socket = net.createConnection(port, address);

      this.socket.on('connect', () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Send join message
        this.send({ type: 'JOIN', playerName: this.playerName });
        
        // Start ping interval
        this.startPingInterval();
        
        this.emit('connected', { address, port });
      });

      this.socket.on('data', (data) => {
        this.handleMessage(data);
      });

      this.socket.on('close', () => {
        this.handleDisconnection();
      });

      this.socket.on('error', (error) => {
        this.emit('error', error);
        reject(error);
      });

      this.socket.setTimeout(30000);
      this.socket.on('timeout', () => {
        this.socket.end();
      });
    });
  }

  handleMessage(data) {
    const messages = data.toString().split('\n').filter(msg => msg.trim());
    
    messages.forEach((messageStr) => {
      try {
        const message = JSON.parse(messageStr);
        this.processMessage(message);
      } catch (error) {
        this.emit('error', new Error(`Invalid message: ${error.message}`));
      }
    });
  }

  processMessage(message) {
    switch (message.type) {
      case 'WELCOME':
        this.serverInfo = message.serverInfo;
        this.emit('welcome', message);
        break;

      case 'PLAYER_JOINED':
      case 'PLAYER_LEFT':
      case 'PLAYER_UPDATE':
        this.emit('playerEvent', message);
        break;

      case 'CHAT':
        this.emit('chat', message);
        break;

      case 'PONG':
        if (message.timestamp) {
          this.lastPing = Date.now() - message.timestamp;
          this.emit('ping', this.lastPing);
        }
        break;

      case 'KICK':
      case 'BAN':
      case 'SERVER_SHUTDOWN':
        this.disconnect();
        this.emit('kicked', { reason: message.reason || 'Disconnected' });
        break;

      default:
        this.emit('message', message);
    }
  }

  startPingInterval() {
    this.pingInterval = setInterval(() => {
      if (this.isConnected) {
        this.send({ type: 'PING', timestamp: Date.now() });
      }
    }, 5000);
  }

  send(message) {
    if (this.socket && this.isConnected && !this.socket.destroyed) {
      const data = JSON.stringify(message) + '\n';
      this.socket.write(data);
    }
  }

  sendChat(message) {
    this.send({ type: 'CHAT', message });
  }

  handleDisconnection() {
    this.isConnected = false;
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    this.emit('disconnected');
  }

  disconnect() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    if (this.socket) {
      this.socket.end();
      this.socket = null;
    }

    this.isConnected = false;
    this.handleDisconnection();
  }
}

// Relay Server class
class RelayServer extends EventEmitter {
  constructor(options = {}) {
    super();
    this.port = options.port || RELAY_PORT;
    this.server = null;
    this.rooms = new Map();
    this.isRunning = false;
  }

  async start() {
    if (this.isRunning) {
      throw new Error('Relay server is already running');
    }

    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        this.handleRequest(req, res);
      });

      this.server.on('error', (error) => {
        this.emit('error', error);
      });

      this.server.listen(this.port, () => {
        this.isRunning = true;
        this.emit('started', { port: this.port });
        resolve({ port: this.port });
      });

      this.server.once('error', reject);
    });
  }

  handleRequest(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    const path = url.pathname;
    const roomCode = url.searchParams.get('room');

    if (path === '/register' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          const code = this.registerRoom(data);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, roomCode: code }));
        } catch (error) {
          res.writeHead(400);
          res.end(JSON.stringify({ success: false, error: error.message }));
        }
      });
    } else if (path === '/connect' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          const result = this.connectToRoom(roomCode, data);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        } catch (error) {
          res.writeHead(400);
          res.end(JSON.stringify({ success: false, error: error.message }));
        }
      });
    } else if (path === '/status' && roomCode) {
      const room = this.rooms.get(roomCode);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        exists: !!room,
        playerCount: room ? room.clients.length : 0
      }));
    } else {
      res.writeHead(404);
      res.end(JSON.stringify({ success: false, error: 'Not found' }));
    }
  }

  registerRoom(data) {
    const roomCode = generateRoomCode();
    const room = {
      code: roomCode,
      host: data.host,
      clients: [],
      createdAt: Date.now()
    };
    this.rooms.set(roomCode, room);
    
    // Cleanup room after 1 hour
    setTimeout(() => {
      this.rooms.delete(roomCode);
    }, 3600000);
    
    return roomCode;
  }

  connectToRoom(roomCode, clientData) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    room.clients.push(clientData);
    return {
      success: true,
      host: room.host,
      roomCode: roomCode
    };
  }

  async stop() {
    if (!this.isRunning) {
      return;
    }

    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.server = null;
          this.isRunning = false;
          this.rooms.clear();
          this.emit('stopped');
          resolve();
        });
      } else {
        this.isRunning = false;
        this.emit('stopped');
        resolve();
      }
    });
  }
}

// Relay Client class
class RelayClient extends EventEmitter {
  constructor(options = {}) {
    super();
    this.relayServerUrl = options.relayServerUrl || null;
    this.roomCode = options.roomCode || null;
  }

  async connectToRoom(relayServerUrl, roomCode) {
    this.relayServerUrl = relayServerUrl;
    this.roomCode = roomCode;

    return new Promise((resolve, reject) => {
      const url = new URL(`/status?room=${roomCode}`, relayServerUrl);
      https.get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            if (result.success && result.exists) {
              this.emit('roomFound', result);
              resolve(result);
            } else {
              reject(new Error('Room not found'));
            }
          } catch (error) {
            reject(error);
          }
        });
      }).on('error', reject);
    });
  }
}

module.exports = {
  LANServer,
  LANClient,
  RelayServer,
  RelayClient,
  STUNClient,
  getPublicIP,
  generateRoomCode,
  DISCOVERY_PORT,
  SERVER_PORT,
  RELAY_PORT,
  PROTOCOL_VERSION,
  CONNECTION_MODE
};
