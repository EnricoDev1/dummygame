import express from 'express';
import crypto from 'crypto';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { FrameType, Player } from './static/common.mjs';


const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

function genPlayerId() {
  return crypto.randomBytes(4).readUint32LE(0);
}

const players = new Map();

function broadcast(data) {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function parseFrame(data, id) {
  const msgType = data.readUint32LE(0);

  if (!Object.values(FrameType).includes(msgType)) {
    console.error("invalid message type received");
  }  
  
  const playerId = data.readUint32LE(4);
  if (playerId != id) return;

  if (msgType == FrameType.UPDATEPOS) {  
    const playerX = data.readDoubleLE(8);
    const playerY = data.readDoubleLE(16);
    broadcast(data);
    players.set(playerId, new Player(playerId, playerX, playerY));
  }
}

function sendPlayerId(ws, id) {
  const buf = Buffer.alloc(8);
  buf.writeUint32LE(FrameType.REGISTER, 0);
  buf.writeUint32LE(id, 4);
  ws.send(buf);
}

function sendPlayers(id) {
  players.forEach((p) => {
    if (p.id != id) {
      const buf = Buffer.alloc(24);
      buf.writeUint32LE(FrameType.UPDATEPOS, 0);
      buf.writeUint32LE(p.id, 4);
      buf.writeDoubleLE(p.x, 8);
      buf.writeDoubleLE(p.y, 16);
      broadcast(buf);
    }
  });
}

function sendPlayerDisconnect(ws, id) {
  const buf = Buffer.alloc(8);
  buf.writeUint32LE(FrameType.DISCONNECT, 0);
  buf.writeUint32LE(id, 4);
  broadcast(buf);
}

wss.on('connection', (ws) => {
  const playerId = genPlayerId();
  console.log(`[+] new client connected with id: ${playerId}`);
  
  sendPlayerId(ws, playerId);
  sendPlayers(playerId);

  ws.on('close', (code, reason) => {
    console.log(`[+] client ${playerId} disconnected`);
    sendPlayerDisconnect(ws, playerId);
    players.delete(playerId);
  });
  ws.on('message', (data) => parseFrame(data, playerId));
  ws.on('error', (e) => { console.error(e); });
});

app.use(express.static("./static"));

server.listen(3000, () => {
  console.log("Server listening on http://localhost:3000/")
}); 
