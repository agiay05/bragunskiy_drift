const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, methods: ["GET", "POST"] },
  pingInterval: 25000,
  pingTimeout: 20000
});
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const ROOM = "bragunskiy-main";
const players = new Map();

app.get("/healthz", (_req, res) => res.json({ ok: true, players: players.size }));
app.get("/", (_req, res) => {
  const file = path.join(ROOT, "index.html");
  fs.readFile(file, "utf8", (err, html) => {
    if (err) return res.status(500).send("index.html not found");
    // Load Socket.IO before the game's main script.
    html = html.replace(
      '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
      '<script src="/socket.io/socket.io.js"></script><script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
    );
    // This bridge is inserted inside the game's main script, where P, S and car are in scope.
    const bridge = `
const onlineSocket = io();
const onlineRemote = new Map();
let onlineLastSend = 0;
function onlineMakeRemote(id, data) {
  if (onlineRemote.has(id) || !car || !car.g) return;
  const g = car.g.clone(true);
  g.visible = true;
  S.add(g);
  onlineRemote.set(id, { g, data });
}
function onlineRemoveRemote(id) {
  const item = onlineRemote.get(id);
  if (item) { S.remove(item.g); onlineRemote.delete(id); }
}
onlineSocket.on("connect", () => {});
onlineSocket.on("online:welcome", (list) => {
  list.forEach(p => { if (p.id !== onlineSocket.id) onlineMakeRemote(p.id, p); });
});
onlineSocket.on("online:joined", p => { if (p.id !== onlineSocket.id) onlineMakeRemote(p.id, p); });
onlineSocket.on("online:moved", p => {
  if (p.id === onlineSocket.id) return;
  onlineMakeRemote(p.id, p);
  const item = onlineRemote.get(p.id);
  if (item) item.data = p;
});
onlineSocket.on("online:left", id => onlineRemoveRemote(id));
function onlineTick(now) {
  if (onlineSocket.connected && mode === "play" && now - onlineLastSend > 65) {
    onlineLastSend = now;
    onlineSocket.emit("online:move", {
      x: P.x, z: P.z, y: P.y || 0, rotation: P.a,
      speed: Math.hypot(P.vx || 0, P.vz || 0),
      carIndex: cfg.car
    });
  }
  for (const item of onlineRemote.values()) {
    const d = item.data;
    item.g.position.set(d.x || 0, d.y || 0, d.z || 0);
    item.g.rotation.y = -(d.rotation || 0);
  }
}
`;
    html = html.replace("let last=performance.now();", bridge + "\\nlet last=performance.now();");
    html = html.replace("function loop(t){const dt=", "function loop(t){onlineTick(t);const dt=");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });
});
app.use(express.static(ROOT));

io.on("connection", socket => {
  socket.join(ROOM);
  const current = [...players.entries()].map(([id, p]) => ({ id, ...p }));
  socket.emit("online:welcome", current);
  const initial = { x: 0, z: 0, y: 0, rotation: 0, speed: 0, carIndex: 0 };
  players.set(socket.id, initial);
  socket.to(ROOM).emit("online:joined", { id: socket.id, ...initial });
  socket.on("online:move", raw => {
    if (!raw || typeof raw !== "object") return;
    const num = v => Number.isFinite(Number(v)) ? Math.max(-10000, Math.min(10000, Number(v))) : 0;
    const p = {
      x: num(raw.x), z: num(raw.z), y: Math.max(0, Math.min(20, num(raw.y))),
      rotation: num(raw.rotation), speed: Math.max(0, Math.min(300, num(raw.speed))),
      carIndex: Math.max(0, Math.min(100, Math.floor(num(raw.carIndex))))
    };
    players.set(socket.id, p);
    socket.to(ROOM).volatile.emit("online:moved", { id: socket.id, ...p });
  });
  socket.on("disconnect", () => {
    players.delete(socket.id);
    socket.to(ROOM).emit("online:left", socket.id);
  });
});
httpServer.listen(PORT, "0.0.0.0", () => console.log("Bragunskiy Drift online server listening on " + PORT));
