import { FrameType, Player } from './common.mjs';

const SCALE = 50;
let w = 16*SCALE;
let h = 16*SCALE;

const FPS = 60;

const ctx = game.getContext("2d");

ctx.canvas.width = w;
ctx.canvas.height = h;

const keys = {
  w: false,
  a: false,
  s: false,
  d: false,
};

function clear() {
  ctx.fillStyle = "grey";
  ctx.fillRect(0, 0, w, h);
}

function point({x, y}) {
  const size = 20;
  x -= (size/2);
  y -= (size/2);
  ctx.fillRect(x, y, size, size);
}

function t({x, y}) {
  return {
    x: (x+1)*w/2,
    y: (y+1)*h/2,
  }
}

const players = new Map();
let player = null;

const SPEED = 0.5;
function updateScreen({x, y}) {
  clear();

  if (player) {
    const dt = 1 / FPS;

    if (keys.a) player.x -= SPEED * dt;
    if (keys.d) player.x += SPEED * dt;
    if (keys.w) player.y -= SPEED * dt;
    if (keys.s) player.y += SPEED * dt;

    players.set(player.id, player);

    const buf = new ArrayBuffer(24);
    const frame = new DataView(buf);
  
    if (ws.readyState == WebSocket.OPEN) { 
      frame.setUint32(0, FrameType.UPDATEPOS, true);
      frame.setUint32(4, player.id, true);
      frame.setFloat64(8, player.x, true);
      frame.setFloat64(16, player.y, true);
      ws.send(buf);
    } 
  }

  players.forEach((p) => {
    ctx.fillStyle = `#${(p.id).toString(16).substring(0, 6)}`;
    point(t({x: p.x, y: p.y}));
  });

  setTimeout(() => updateScreen({x, y}), 1000 / FPS);
}

const ws = new WebSocket(`wss://${location.host}/`);
ws.binaryType = "arraybuffer";

ws.addEventListener('open', (e) => {
  console.log("[+] connection enstablished");
});

ws.addEventListener('message', (e) => {
  if (!(e.data instanceof ArrayBuffer)) {
    console.error("Invalid message from server, expected binary data");
    return;
  }
  
  const data = new DataView(e.data);
  const msgType = data.getUint32(0, true);
  let msgPlayerId = data.getUint32(4, true);
    
  if (msgType == FrameType.REGISTER) {
    player = new Player(msgPlayerId, Math.random(), Math.random());
    players.set(player.id, player);
    updateScreen({x: player.x, y: player.y});
  }

  else if (msgType == FrameType.UPDATEPOS) {
    const px = data.getFloat64(8, true);
    const py = data.getFloat64(16, true);
    if (msgPlayerId === player.id) return; 
    players.set(msgPlayerId, new Player(msgPlayerId, px, py));
  }

  else if (msgType == FrameType.DISCONNECT) {
    players.delete(msgPlayerId);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key in keys) keys[e.key] = true;
});

document.addEventListener("keyup", (e) => {
  if (e.key in keys) keys[e.key] = false;
});
