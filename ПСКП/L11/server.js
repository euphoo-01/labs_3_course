const fs = require("fs");
const path = require("path");
const http = require("http");
const readline = require("readline");
const WebSocket = require("ws");
const { Server: RpcServer } = require("rpc-websockets");

const root = __dirname;
const uploadDir = path.join(root, "upload");
const downloadDir = path.join(root, "download");
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(downloadDir, { recursive: true });

const httpServer = http.createServer();
const server = new WebSocket.Server({ noServer: true });
const rpc = new RpcServer({ noServer: true });
const broadcastClients = new Set();
const eventClients = new Set();
let messageNumber = 0;
let uploadNumber = 0;

httpServer.on("upgrade", (request, socket, head) => {
  const endpoint = new URL(request.url, "http://localhost").pathname;
  const target = endpoint === "/rpc" ? rpc.wss : server;
  target.handleUpgrade(request, socket, head, (webSocket) => target.emit("connection", webSocket, request));
});
httpServer.listen(4000, () => console.log("WS-сервер: ws://localhost:4000"));

function safeName(name) {
  const base = path.basename(String(name || "file"));
  return base.replace(/[^\p{L}\p{N}._-]/gu, "_") || "file";
}

function sendJson(socket, value) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value));
}

server.on("connection", (socket, request) => {
  const endpoint = new URL(request.url, "http://localhost").pathname;
  if (endpoint === "/upload") {
    let filename;
    socket.on("message", (data, isBinary) => {
      if (isBinary) {
        if (!filename) return socket.close(1008, "metadata required");
        const destination = path.join(uploadDir, `${Date.now()}-${++uploadNumber}-${filename}`);
        fs.writeFile(destination, data, (error) => {
          if (error) return socket.close(1011, "file write failed");
          sendJson(socket, { saved: path.basename(destination) });
        });
        return;
      }
      try {
        const metadata = JSON.parse(data.toString());
        filename = safeName(metadata.filename);
      } catch {
        socket.close(1008, "invalid metadata");
      }
    });
    return;
  }

  if (endpoint === "/download") {
    socket.on("message", async (data) => {
      let filename;
      try { filename = safeName(JSON.parse(data.toString()).filename); }
      catch { return sendJson(socket, { error: "Send {\"filename\":\"...\"}" }); }
      const filePath = path.join(downloadDir, filename);
      try {
        const content = await fs.promises.readFile(filePath);
        sendJson(socket, { filename });
        socket.send(content, { binary: true });
      } catch {
        sendJson(socket, { error: "File not found" });
      }
    });
    return;
  }

  if (endpoint === "/broadcast") {
    broadcastClients.add(socket);
    socket.isAlive = true;
    socket.on("pong", () => { socket.isAlive = true; });
    socket.on("close", () => broadcastClients.delete(socket));
    return;
  }

  if (endpoint === "/json") {
    socket.on("message", (data) => {
      try {
        const input = JSON.parse(data.toString());
        sendJson(socket, { server: ++messageNumber, client: input.client, timestamp: input.timestamp });
      } catch {
        sendJson(socket, { error: "Invalid JSON" });
      }
    });
    return;
  }

  if (endpoint === "/events") {
    eventClients.add(socket);
    socket.on("close", () => eventClients.delete(socket));
    return;
  }

  if (endpoint === "/notify") {
    socket.on("message", (data) => {
      const event = data.toString();
      if (["A", "B", "C"].includes(event)) console.log(`Уведомление ${event}`);
    });
    return;
  }

  socket.close(1008, "unknown endpoint");
});

const pingTimer = setInterval(() => {
  let alive = 0;
  for (const socket of broadcastClients) {
    if (socket.readyState !== WebSocket.OPEN) continue;
    if (!socket.isAlive) {
      socket.terminate();
      continue;
    }
    socket.isAlive = false;
    socket.ping();
    alive++;
  }
  console.log(`Работоспособных соединений: ${alive}`);
}, 5000);
server.on("close", () => clearInterval(pingTimer));
setInterval(() => {
  for (const socket of broadcastClients) {
    if (socket.readyState === WebSocket.OPEN) socket.send(`11-03-server: ${++messageNumber}`);
  }
}, 15000);

const input = readline.createInterface({ input: process.stdin, output: process.stdout });
input.on("line", (line) => {
  const event = line.trim().toUpperCase();
  if (!["A", "B", "C"].includes(event)) return;
  for (const socket of eventClients) sendJson(socket, { event });
});

rpc.register("square", (args) => args.length === 1
  ? Math.PI * args[0] ** 2
  : args[0] * args[1], "/rpc");
rpc.register("sum", (args) => args.reduce((total, value) => total + value, 0), "/rpc");
rpc.register("mul", (args) => args.reduce((total, value) => total * value, 1), "/rpc");
rpc.register("fib", ([n]) => {
  const values = [];
  for (let i = 0, a = 0, b = 1; i < n; i++) [values[i], a, b] = [a, b, a + b];
  return values;
}, "/rpc").protected();
rpc.register("fact", ([n]) => {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}, "/rpc").protected();
rpc.setAuth((credentials) => credentials?.username === "student" && credentials?.password === "pskp", "/rpc");

