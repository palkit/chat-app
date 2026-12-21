import { Server } from "socket.io";
import http from "http";
import express from "express";
import { frontendOrigins } from "./config.js";
import { verifySocketToken } from "./socketAuth.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: frontendOrigins,
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap[String(userId)] ? Array.from(userSocketMap[String(userId)]) : [];
}

// used to store online users
const userSocketMap = Object.create(null); // {userId: Set<socketId>}

io.use((socket, next) => {
  try {
    socket.data.userId = verifySocketToken(socket.handshake.auth?.token);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.data.userId;
  if (!userSocketMap[userId]) userSocketMap[userId] = new Set();
  userSocketMap[userId].add(socket.id);

  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    userSocketMap[userId]?.delete(socket.id);
    if (!userSocketMap[userId]?.size) delete userSocketMap[userId];
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { io, app, server };
