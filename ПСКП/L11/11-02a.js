const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const filename = process.argv[2] || "example.txt";
const socket = new WebSocket("ws://localhost:4000/download");
let receivedName = filename;
socket.on("open", () => socket.send(JSON.stringify({ filename })));
socket.on("message", (data, isBinary) => {
  if (!isBinary) {
    const message = JSON.parse(data.toString());
    if (message.error) {
      console.error(message.error);
      return socket.close();
    }
    receivedName = message.filename;
    return;
  }
  fs.writeFileSync(path.join(__dirname, receivedName), data);
  console.log(`Файл сохранён: ${receivedName}`);
  socket.close();
});
socket.on("error", console.error);
