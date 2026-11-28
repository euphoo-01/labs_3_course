const WebSocket = require("ws");
const client = process.argv[2] || "client";
const socket = new WebSocket("ws://localhost:4000/json");
socket.on("open", () =>
  socket.send(JSON.stringify({ client, timestamp: Date.now() })),
);
socket.on("message", (message) => {
  console.log(message.toString());
  socket.close();
});
socket.on("error", console.error);
