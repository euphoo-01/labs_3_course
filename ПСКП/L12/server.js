const fs = require("fs");
const path = require("path");
const http = require("http");
const WebSocket = require("ws");

const dataFile = path.join(__dirname, "StudentList.json");
const backupDir = path.join(__dirname, "backup");
const clients = new Set();
fs.mkdirSync(backupDir, { recursive: true });

const httpServer = http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const pathname = decodeURIComponent(url.pathname);
  const send = (status, value) => {
    response.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify(value));
  };
  const readStudents = async () =>
    JSON.parse(await fs.promises.readFile(dataFile, "utf8"));
  const readBody = () =>
    new Promise((resolve, reject) => {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", (chunk) => {
        body += chunk;
      });
      request.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          reject(new Error("Некорректный JSON"));
        }
      });
      request.on("error", reject);
    });
  const saveStudents = (students) =>
    fs.promises.writeFile(dataFile, `${JSON.stringify(students, null, 2)}\n`);

  try {
    if (pathname === "/backup" && request.method === "GET") {
      return send(
        200,
        (await fs.promises.readdir(backupDir)).filter((name) =>
          name.endsWith("_StudentList.json"),
        ),
      );
    }
    if (pathname === "/backup" && request.method === "POST") {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(now.getHours()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      const destination = path.join(backupDir, `${stamp}_StudentList.json`);
      await fs.promises.copyFile(dataFile, destination);
      return send(201, { filename: path.basename(destination) });
    }
    const backupDate = pathname.match(/^\/backup\/(\d{8})\/?$/);
    if (backupDate && request.method === "DELETE") {
      const [, value] = backupDate;
      const threshold = new Date(
        Number(value.slice(0, 4)),
        Number(value.slice(6, 8)) - 1,
        Number(value.slice(4, 6)),
      );
      if (Number.isNaN(threshold.getTime()))
        return send(400, { error: "Некорректная дата" });
      const files = (await fs.promises.readdir(backupDir)).filter((name) =>
        name.endsWith("_StudentList.json"),
      );
      const removed = [];
      for (const name of files) {
        const date = name.slice(0, 8);
        const created = new Date(
          Number(date.slice(0, 4)),
          Number(date.slice(4, 6)) - 1,
          Number(date.slice(6, 8)),
        );
        if (created < threshold) {
          await fs.promises.unlink(path.join(backupDir, name));
          removed.push(name);
        }
      }
      return send(200, removed);
    }
    if (pathname.startsWith("/backup/") && request.method === "DELETE")
      return send(400, { error: "Дата должна иметь формат yyyyddmm" });

    const students = await readStudents();
    if (pathname === "/" && request.method === "GET")
      return send(200, students);
    if (pathname === "/" && request.method === "POST") {
      const student = await readBody();
      if (student.id === undefined || student.id === null)
        return send(400, { error: "У студента должен быть id" });
      if (students.some((item) => String(item.id) === String(student.id)))
        return send(409, { error: "Студент с таким id уже существует" });
      students.push(student);
      await saveStudents(students);
      return send(201, student);
    }
    if (pathname === "/" && request.method === "PUT") {
      const student = await readBody();
      const index = students.findIndex(
        (item) => String(item.id) === String(student.id),
      );
      if (index < 0) return send(404, { error: "Студент не найден" });
      students[index] = student;
      await saveStudents(students);
      return send(200, student);
    }
    const studentId = pathname.match(/^\/(\d+)\/?$/);
    if (studentId && request.method === "GET") {
      const student = students.find((item) => String(item.id) === studentId[1]);
      return student
        ? send(200, student)
        : send(404, { error: "Студент не найден" });
    }
    if (studentId && request.method === "DELETE") {
      const index = students.findIndex(
        (item) => String(item.id) === studentId[1],
      );
      if (index < 0) return send(404, { error: "Студент не найден" });
      const [student] = students.splice(index, 1);
      await saveStudents(students);
      return send(200, student);
    }
    return send(404, { error: "Маршрут не найден" });
  } catch (error) {
    return send(error.message === "Некорректный JSON" ? 400 : 500, {
      error: error.message,
    });
  }
});

const wsServer = new WebSocket.Server({ server: httpServer, path: "/notify" });
wsServer.on("connection", (client) => {
  clients.add(client);
  client.on("close", () => clients.delete(client));
});
fs.watch(backupDir, (eventType, filename) => {
  if (!filename || !String(filename).endsWith("_StudentList.json")) return;
  const message = JSON.stringify({
    event: "backup-changed",
    filename: String(filename),
  });
  for (const client of clients)
    if (client.readyState === WebSocket.OPEN) client.send(message);
});

const port = Number(process.env.PORT || 3000);
httpServer.listen(port, () =>
  console.log(`HTTP-сервер: http://localhost:${port}`),
);
