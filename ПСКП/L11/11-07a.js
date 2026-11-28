const readline = require("readline");
const WebSocket = require("ws");

const socket = new WebSocket("ws://localhost:4000/notify");
const input = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
socket.on("open", () => console.log("Введите A, B или C"));
input.on("line", (line) => {
  const event = line.trim().toUpperCase();
  if (["A", "B", "C"].includes(event) && socket.readyState === WebSocket.OPEN)
    socket.send(event);
});
socket.on("error", console.error);
