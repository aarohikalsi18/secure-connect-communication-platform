require("dotenv").config();

const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const { MongoClient } = require("mongodb");
const authRoutes = require("./src/routes/authRoutes");
const noteRoutes = require("./src/routes/noteRoutes");
const { attachChat } = require("./src/socket/chat");
const { events } = require("./src/events");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static("public"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "Secure Connect API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

attachChat(io);

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error("Set MONGODB_URI and JWT_SECRET in your .env file");
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db(process.env.DB_NAME || "secure_connect");

  app.locals.db = db;
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("notes").createIndex({ ownerId: 1, createdAt: -1 });

  events.on("user:registered", ({ email }) => {
    console.log(`[event] New user registered: ${email}`);
  });
  events.on("chat:message", ({ username, room }) => {
    console.log(`[event] ${username} sent a message in ${room}`);
  });

  server.listen(PORT, () => {
    console.log(`Server listening at http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Startup failed:", error.message);
  process.exit(1);
});
