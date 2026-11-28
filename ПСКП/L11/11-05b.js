const { Client } = require("rpc-websockets");
const client = new Client("ws://localhost:4000/rpc");
const calls = [
  ["square", 3],
  ["square", 5, 4],
  ["sum", 2],
  ["sum", 2, 4, 6, 8, 10],
  ["mul", 3],
  ["mul", 3, 5, 7, 9, 11, 13],
  ["fib", 1],
  ["fib", 2],
  ["fib", 7],
  ["fact", 0],
  ["fact", 5],
  ["fact", 10],
];
client.on("open", async () => {
  await client.login({ username: "student", password: "pskp" });
  const results = await Promise.all(
    calls.map(async ([method, ...args]) => {
      try {
        return [method, args, await client.call(method, args)];
      } catch (error) {
        return [method, args, error.message];
      }
    }),
  );
  for (const [method, args, result] of results)
    console.log(`${method}(${args.join(", ")}) =`, result);
  client.close();
});
client.on("error", console.error);
