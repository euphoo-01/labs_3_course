const WebSocket = require("ws");

const client = new WebSocket(
  process.env.WS_URL || "ws://localhost:3000/notify",
);
client.on("open", () =>
  console.log("Подписка на изменения резервных копий активна"),
);
client.on("message", (message) => console.log(message.toString()));
client.on("error", (error) => console.error(error.message));
