const WebSocket = require("ws");
const socket = new WebSocket("ws://localhost:4000/broadcast");
socket.on("message", (message) => console.log(message.toString()));
socket.on("error", console.error);
socket.on("close", () => console.log("соединение закрыто"));
