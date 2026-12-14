const jwt = require("jsonwebtoken");
const { events } = require("../events");

function attachChat(io) {
  // Authenticate each Socket.IO connection with a JWT.
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication required"));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (_error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const username = socket.user.username || "User";
    console.log(`User connected: ${username}`);

    socket.on("join_room", (roomName) => {
      const room = String(roomName || "general").trim().slice(0, 40);
      socket.join(room);
      socket.emit("system_message", `Joined room: ${room}`);
    });

    socket.on("chat_message", (payload) => {
      const room = String((payload && payload.room) || "general").trim().slice(0, 40);
      const message = String((payload && payload.message) || "").trim().slice(0, 1000);
      if (!message) return;

      const chatMessage = {
        username,
        room,
        message,
        sentAt: new Date().toISOString()
      };
      io.to(room).emit("chat_message", chatMessage);
      events.emit("chat:message", { username, room });
    });

    socket.on("disconnect", () => console.log(`User disconnected: ${username}`));
  });
}

module.exports = { attachChat };
