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
    // Extend the playable world and prepare the adjacent Grozny 3D zone.
    html = html.replace('new THREE.PerspectiveCamera(62,1,1,700)', 'new THREE.PerspectiveCamera(62,1,1,12000)');
    html = html.replace('S.fog=new THREE.Fog(0xe8b48c,60,360);', 'S.fog=new THREE.Fog(0xe8b48c,900,8500);');
    html = html.replace('new THREE.PlaneGeometry(5200,4400).rotateX(-PI/2)', 'new THREE.PlaneGeometry(11000,6200).rotateX(-PI/2)');
    html = html.replace('gnd.position.set(1400,0,1100)', 'gnd.position.set(3800,0,1100)');
    html = html.replace('const poly=(P_,x,z)=>', 'const GROZNY_BND=[[2450,500],[7100,500],[7100,1700],[2450,1700]];\nconst MAP_BOUNDS=[...BND,...GROZNY_BND,[4100,-400],[7100,-400],[7100,2600],[4100,2600]];\nconst poly=(P_,x,z)=>');\n    html = html.replace('const inside=(x,z)=>poly(BND,x,z),wood=(x,z)=>poly(WOOD,x,z);', 'const inside=(x,z)=>poly(BND,x,z)||poly(GROZNY_BND,x,z),wood=(x,z)=>poly(WOOD,x,z);');
    html = html.replace('BND.forEach(q=>{a=Math.min(a,q[0]);', 'MAP_BOUNDS.forEach(q=>{a=Math.min(a,q[0]);');
    html = html.replace(\"gnd.renderOrder=-10;gnd.material.depthWrite=false;\", \"gnd.renderOrder=-10;gnd.material.depthWrite=false;\nconst groznyRoad=new THREE.Mesh(new THREE.PlaneGeometry(1304,24).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x34363b,roughness:1}));groznyRoad.position.set(3448,.08,1100);groznyRoad.receiveShadow=true;S.add(groznyRoad);const groznyRoadLine=new THREE.Mesh(new THREE.PlaneGeometry(1304,.35).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0xd9d2b5}));groznyRoadLine.position.set(3448,.105,1100);S.add(groznyRoadLine);\");
    html = html.replace(\"x.fillStyle='#1d2330';x.fillRect(0,0,W,H);x.lineCap=x.lineJoin='round';\", \"x.fillStyle='#1d2330';x.fillRect(0,0,W,H);x.lineCap=x.lineJoin='round';{const a=TT([4100,-400]),b=TT([7100,2600]),l=Math.min(a[0],b[0]),t=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);x.fillStyle='#555f6d';x.fillRect(l,t,w,h);x.strokeStyle='#9aa8bb';x.lineWidth=Math.max(1,2*k);x.strokeRect(l,t,w,h);x.strokeStyle='#747f8e';x.lineWidth=Math.max(1,1.2*k);for(let q=1;q<7;q++){x.beginPath();x.moveTo(l+w*q/7,t);x.lineTo(l+w*q/7,t+h);x.stroke()}for(let q=1;q<6;q++){x.beginPath();x.moveTo(l,t+h*q/6);x.lineTo(l+w,t+h*q/6);x.stroke()}x.fillStyle='#fff';x.font='bold '+Math.max(11,Math.min(22,16*MV.s))+'px Arial';x.textAlign='center';x.fillText('ГРОЗНЫЙ',l+w/2,t+h/2)}{const a=TT([2790,1100]),b=TT([4100,1100]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.strokeStyle='#d5c8a2';x.lineWidth=Math.max(2,13*k);x.stroke()}\");
    html = html.replace(\"x.fillText('Двигай пальцем, масштаб — двумя пальцами',16,54);\", \"x.fillText('Двигай пальцем, масштаб — двумя пальцами',16,54);x.font='9px Arial';x.fillStyle='#9aa3b5';x.fillText('3D: TerraPrinter · Map data © OpenStreetMap contributors · Elevation: Copernicus DEM GLO-30 / Mapzen',16,H-12);\");
    html = html.replace('let last=performance.now();', \"(async()=>{try{const response=await fetch('/assets/grozny.glb.gz',{cache:'force-cache'});if(!response.ok)throw new Error('Не найден /assets/grozny.glb.gz');if(typeof DecompressionStream==='undefined')throw new Error('Нет поддержки gzip');const compressed=await response.arrayBuffer();const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));const glb=await new Response(stream).arrayBuffer();new THREE.GLTFLoader().parse(glb,'',gltf=>{const city=gltf.scene;const bounds=new THREE.Box3().setFromObject(city),size=bounds.getSize(new THREE.Vector3());const scale=2500/Math.max(size.x,size.z,1);city.scale.setScalar(scale);city.updateMatrixWorld(true);const scaled=new THREE.Box3().setFromObject(city),center=scaled.getCenter(new THREE.Vector3());city.position.set(5600-center.x,-scaled.min.y-.12,1100-center.z);city.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.frustumCulled=true}});S.add(city);console.info('Grozny 3D city loaded',size,scale)},error=>console.error('Grozny GLB parse error',error))}catch(error){console.warn('Grozny city model not loaded:',error)}})();\nlet last=performance.now();\");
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
    html = html.replace("let last=performance.now();", bridge + "\nlet last=performance.now();");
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
