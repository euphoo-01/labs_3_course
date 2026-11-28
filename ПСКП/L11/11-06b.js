const WebSocket = require("ws");
const socket = new WebSocket("ws://localhost:4000/events");
socket.on("message", (data) => {
  if (JSON.parse(data.toString()).event === "B") console.log("Событие B");
});
socket.on("error", console.error);
