const { Client } = require("rpc-websockets");
const client = new Client("ws://localhost:4000/rpc");
client.on("open", async () => {
  await client.login({ username: "student", password: "pskp" });
  try {
    const [circle, rectangle, product, fib, multiplier] = await Promise.all([
      client.call("square", [3]),
      client.call("square", [5, 4]),
      client.call("mul", [3, 5, 7, 9, 11, 13]),
      client.call("fib", [7]),
      client.call("mul", [2, 4, 6]),
    ]);
    const result = circle + rectangle + product + fib[6] * multiplier;
    console.log("Результат:", result);
  } catch (error) {
    console.error(error);
  }
  client.close();
});
client.on("error", console.error);
