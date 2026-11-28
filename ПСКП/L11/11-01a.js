const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const filePath = path.resolve(
  process.argv[2] || path.join(__dirname, "download", "example.txt"),
);
const socket = new WebSocket("ws://localhost:4000/upload");
socket.on("open", () => {
  socket.send(JSON.stringify({ filename: path.basename(filePath) }));
  socket.send(fs.readFileSync(filePath), { binary: true });
});
socket.on("message", (data) => {
  console.log(data.toString());
  socket.close();
});
socket.on("error", console.error);
